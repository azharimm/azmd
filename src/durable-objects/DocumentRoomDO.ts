import * as Y from 'yjs';
import * as syncProtocol from 'y-protocols/sync';
import * as awarenessProtocol from 'y-protocols/awareness';
import * as encoding from 'lib0/encoding';
import * as decoding from 'lib0/decoding';

const messageSync = 0;
const messageAwareness = 1;

export class DocumentRoomDO {
  state: any;
  env: any;
  docId: string | null = null;
  ydoc: Y.Doc;
  awareness: awarenessProtocol.Awareness;
  sessions: Map<WebSocket, Set<number>> = new Map();
  isLoaded = false;
  saveTimer: any = null;

  constructor(state: any, env: any) {
    this.state = state;
    this.env = env;
    this.ydoc = new Y.Doc();
    this.awareness = new awarenessProtocol.Awareness(this.ydoc);

    // Broadcast document updates to connected clients
    this.ydoc.on('update', (update: Uint8Array, origin: any) => {
      const encoder = encoding.createEncoder();
      encoding.writeVarUint(encoder, messageSync);
      syncProtocol.writeUpdate(encoder, update);
      const message = encoding.toUint8Array(encoder);

      for (const [ws] of this.sessions) {
        if (ws !== origin && ws.readyState === WebSocket.OPEN) {
          try {
            ws.send(message);
          } catch (e) {
            console.error('Failed to send update to client:', e);
          }
        }
      }

      this.scheduleSave();
    });

    // Broadcast awareness updates to connected clients
    this.awareness.on('update', ({ added, updated, removed }: any, origin: any) => {
      const changedClients = added.concat(updated).concat(removed);
      if (changedClients.length === 0) return;

      const encoder = encoding.createEncoder();
      encoding.writeVarUint(encoder, messageAwareness);
      encoding.writeVarUint8Array(
        encoder,
        awarenessProtocol.encodeAwarenessUpdate(this.awareness, changedClients)
      );
      const message = encoding.toUint8Array(encoder);

      for (const [ws] of this.sessions) {
        if (ws !== origin && ws.readyState === WebSocket.OPEN) {
          try {
            ws.send(message);
          } catch (e) {
            console.error('Failed to send awareness to client:', e);
          }
        }
      }
    });
  }

  async loadDoc(docId: string) {
    if (this.isLoaded && this.docId === docId) return;
    this.docId = docId;

    try {
      // 1. Try loading from Durable Object storage
      const savedState = await this.state.storage.get('yjs_state');
      if (savedState && savedState instanceof Uint8Array) {
        Y.applyUpdate(this.ydoc, savedState);
        this.isLoaded = true;
        return;
      }

      // 2. Otherwise load initial document from D1
      if (this.env.DB) {
        const row = await this.env.DB.prepare(
          'SELECT content FROM documents WHERE id = ?'
        ).bind(docId).first();

        if (row && typeof row.content === 'string') {
          const ytext = this.ydoc.getText('codemirror');
          if (row.content.length > 0 && ytext.length === 0) {
            ytext.insert(0, row.content);
          }
          await this.state.storage.put('yjs_state', Y.encodeStateAsUpdate(this.ydoc));
        }
      }
    } catch (err) {
      console.error('Error loading doc in DocumentRoomDO:', err);
    }

    this.isLoaded = true;
  }

  scheduleSave() {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      this.flushSave();
    }, 1500);
  }

  async flushSave() {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    if (!this.docId || !this.isLoaded) return;

    try {
      // 1. Save binary Yjs update to DO storage
      const stateUpdate = Y.encodeStateAsUpdate(this.ydoc);
      await this.state.storage.put('yjs_state', stateUpdate);

      // 2. Sync latest content and counts to D1
      if (this.env.DB) {
        const text = this.ydoc.getText('codemirror').toString();
        const trimmed = text.trim();
        const words = trimmed === '' ? 0 : trimmed.split(/\s+/).length;
        const chars = text.length;

        await this.env.DB.prepare(
          'UPDATE documents SET content = ?, word_count = ?, char_count = ?, updated_at = unixepoch() WHERE id = ?'
        ).bind(text, words, chars, this.docId).run();
      }
    } catch (e) {
      console.error('Error flushing save in DocumentRoomDO:', e);
    }
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const pathParts = url.pathname.split('/');
    const wsIdx = pathParts.indexOf('ws');
    const docId: string = (wsIdx > 0 ? pathParts[wsIdx - 1] : url.searchParams.get('doc')) || 'default';

    await this.loadDoc(docId);

    const upgradeHeader = request.headers.get('Upgrade');
    if (!upgradeHeader || upgradeHeader.toLowerCase() !== 'websocket') {
      return new Response(JSON.stringify({
        status: 'ok',
        docId,
        content: this.ydoc.getText('codemirror').toString(),
        activeConnections: this.sessions.size,
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Cloudflare WebSocket pair
    const webSocketPair = new WebSocketPair();
    const client = webSocketPair[0];
    const server = webSocketPair[1];

    server.accept();

    const clientIds = new Set<number>();
    this.sessions.set(server, clientIds);

    // 1. Send Step 1 Sync message to the new client
    const encoder = encoding.createEncoder();
    encoding.writeVarUint(encoder, messageSync);
    syncProtocol.writeSyncStep1(encoder, this.ydoc);
    server.send(encoding.toUint8Array(encoder));

    // 2. Send current awareness states to the new client, purging any orphaned states first
    const activeClientIds = new Set<number>();
    for (const ids of this.sessions.values()) {
      for (const id of ids) {
        activeClientIds.add(id);
      }
    }
    const currentAwClientIds = Array.from(this.awareness.getStates().keys());
    const orphanClientIds = currentAwClientIds.filter(id => !activeClientIds.has(id));
    if (orphanClientIds.length > 0) {
      awarenessProtocol.removeAwarenessStates(
        this.awareness,
        orphanClientIds,
        null
      );
    }

    const awarenessStates = this.awareness.getStates();
    if (awarenessStates.size > 0) {
      const awEncoder = encoding.createEncoder();
      encoding.writeVarUint(awEncoder, messageAwareness);
      encoding.writeVarUint8Array(
        awEncoder,
        awarenessProtocol.encodeAwarenessUpdate(
          this.awareness,
          Array.from(awarenessStates.keys())
        )
      );
      server.send(encoding.toUint8Array(awEncoder));
    }

    server.addEventListener('message', async (event: MessageEvent) => {
      try {
        const data = event.data;
        const buffer = data instanceof ArrayBuffer
          ? new Uint8Array(data)
          : typeof data === 'string'
          ? new TextEncoder().encode(data)
          : new Uint8Array(data);

        const decoder = decoding.createDecoder(buffer);
        const messageType = decoding.readVarUint(decoder);

        if (messageType === messageSync) {
          const replyEncoder = encoding.createEncoder();
          encoding.writeVarUint(replyEncoder, messageSync);
          syncProtocol.readSyncMessage(decoder, replyEncoder, this.ydoc, server);

          if (encoding.length(replyEncoder) > 1) {
            server.send(encoding.toUint8Array(replyEncoder));
          }
        } else if (messageType === messageAwareness) {
          const awarenessUpdate = decoding.readVarUint8Array(decoder);
          awarenessProtocol.applyAwarenessUpdate(this.awareness, awarenessUpdate, server);

          // Track which clientIds belong to this websocket
          try {
            const awDecoder = decoding.createDecoder(awarenessUpdate);
            const len = decoding.readVarUint(awDecoder);
            for (let i = 0; i < len; i++) {
              const clientID = decoding.readVarUint(awDecoder);
              decoding.readVarUint(awDecoder); // clock
              decoding.readVarString(awDecoder); // state json
              clientIds.add(clientID);
            }
          } catch (e) {
            // ignore decode error on clientIds tracking
          }
        }
      } catch (err) {
        console.error('Error handling WebSocket message in DocumentRoomDO:', err);
      }
    });

    const cleanup = () => {
      this.sessions.delete(server);
      if (clientIds.size > 0) {
        awarenessProtocol.removeAwarenessStates(
          this.awareness,
          Array.from(clientIds),
          server
        );
      }
      const remainingActiveClientIds = new Set<number>();
      for (const ids of this.sessions.values()) {
        for (const id of ids) {
          remainingActiveClientIds.add(id);
        }
      }
      const remainingOrphans = Array.from(this.awareness.getStates().keys()).filter(
        id => !remainingActiveClientIds.has(id)
      );
      if (remainingOrphans.length > 0) {
        awarenessProtocol.removeAwarenessStates(
          this.awareness,
          remainingOrphans,
          server
        );
      }
      if (this.sessions.size === 0) {
        this.flushSave();
      }
    };

    server.addEventListener('close', cleanup);
    server.addEventListener('error', cleanup);

    return new Response(null, {
      status: 101,
      webSocket: client,
    });
  }
}
