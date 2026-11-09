import * as Y from 'yjs';
import * as syncProtocol from 'y-protocols/sync';
import * as awarenessProtocol from 'y-protocols/awareness';
import * as encoding from 'lib0/encoding';
import * as decoding from 'lib0/decoding';

const messageSync = 0;
const messageAwareness = 1;

/**
 * DocumentRoomDO — Collaborative real-time Markdown editing room.
 *
 * Implements the Cloudflare WebSocket Hibernation API:
 * - Idle client connections hibernate in the Cloudflare edge runtime at ZERO compute cost (0 GB-s duration).
 * - Application-level heartbeat ping/pong is answered at edge without waking the DO instance.
 * - Yjs document state is persisted immediately in DO transactional SQLite/KV storage.
 * - Markdown plaintext updates to D1 are debounced via DO alarms so hibernation can occur uninhibited.
 */
export class DocumentRoomDO {
  state: any;
  env: any;
  docId: string | null = null;
  ydoc: Y.Doc;
  awareness: awarenessProtocol.Awareness;
  sessions: Map<WebSocket, Set<number>> = new Map(); // Fallback for non-hibernation environments
  isLoaded = false;
  saveTimer: any = null;

  constructor(state: any, env: any) {
    this.state = state;
    this.env = env;
    this.ydoc = new Y.Doc();
    this.awareness = new awarenessProtocol.Awareness(this.ydoc);

    // Auto-respond to client pings at the Cloudflare network layer without waking the DO
    try {
      const autoPair = (globalThis as any).WebSocketRequestResponsePair;
      if (typeof autoPair === 'function' && typeof this.state.setWebSocketAutoResponse === 'function') {
        this.state.setWebSocketAutoResponse(
          new autoPair('ping', 'pong')
        );
      }
    } catch {}

    // Restore state from DO storage if awakened by an incoming WebSocket message or alarm
    if (typeof this.state.blockConcurrencyWhile === 'function') {
      this.state.blockConcurrencyWhile(async () => {
        await this.initFromStorage();
      });
    }

    // Broadcast document updates to connected clients
    this.ydoc.on('update', (update: Uint8Array, origin: any) => {
      const encoder = encoding.createEncoder();
      encoding.writeVarUint(encoder, messageSync);
      syncProtocol.writeUpdate(encoder, update);
      const message = encoding.toUint8Array(encoder);

      const sockets = this.getActiveSockets();
      for (const ws of sockets) {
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

      const sockets = this.getActiveSockets();
      for (const ws of sockets) {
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

  private getActiveSockets(): WebSocket[] {
    if (typeof this.state.getWebSockets === 'function') {
      return this.state.getWebSockets();
    }
    return Array.from(this.sessions.keys());
  }

  async initFromStorage() {
    if (this.isLoaded) return;
    try {
      const storedDocId = await this.state.storage.get('doc_id');
      if (storedDocId && typeof storedDocId === 'string') {
        this.docId = storedDocId;
      }
      const savedState = await this.state.storage.get('yjs_state');
      if (savedState && savedState instanceof Uint8Array) {
        Y.applyUpdate(this.ydoc, savedState);
        this.isLoaded = true;
      }
    } catch (err) {
      console.error('Error in initFromStorage:', err);
    }
  }

  async loadDoc(docId: string) {
    if (this.isLoaded && this.docId === docId) return;
    this.docId = docId;
    try {
      await this.state.storage.put('doc_id', docId);
    } catch {}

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
        }

        // Load comments from D1 if any exist
        try {
          const ycomments = this.ydoc.getMap('comments');
          if (ycomments.size === 0) {
            const commentStmt = this.env.DB.prepare(
              'SELECT id, user_id, selected_text, rel_from, rel_to, status, created_at, updated_at FROM document_comments WHERE doc_id = ?'
            ).bind(docId);
            const commentRows = typeof (commentStmt as any)?.all === 'function' ? await (commentStmt as any).all() : null;

            if (commentRows && commentRows.results && commentRows.results.length > 0) {
              const commentIds = commentRows.results.map((r: any) => r.id);
              const placeholders = commentIds.map(() => '?').join(',');
              const msgStmt = this.env.DB.prepare(
                `SELECT id, comment_id, user_id, content, created_at FROM comment_messages WHERE comment_id IN (${placeholders}) ORDER BY created_at ASC`
              ).bind(...commentIds);
              const msgRows = typeof (msgStmt as any)?.all === 'function' ? await (msgStmt as any).all() : null;

              const msgMap = new Map<string, any[]>();
              for (const msg of (msgRows?.results || [])) {
                if (!msgMap.has(msg.comment_id)) msgMap.set(msg.comment_id, []);
                msgMap.get(msg.comment_id)!.push({
                  id: msg.id,
                  userId: msg.user_id,
                  content: msg.content,
                  createdAt: msg.created_at,
                });
              }

              for (const c of commentRows.results) {
                let parsedRelFrom: any = null;
                let parsedRelTo: any = null;
                try { parsedRelFrom = JSON.parse(c.rel_from); } catch {}
                try { parsedRelTo = JSON.parse(c.rel_to); } catch {}

                ycomments.set(c.id, {
                  id: c.id,
                  userId: c.user_id,
                  selectedText: c.selected_text,
                  relFrom: parsedRelFrom,
                  relTo: parsedRelTo,
                  status: c.status || 'open',
                  createdAt: c.created_at,
                  updatedAt: c.updated_at,
                  messages: msgMap.get(c.id) || [],
                });
              }
            }
          }
        } catch (e) {
          console.error('Error loading comments from D1 in DocumentRoomDO:', e);
        }

        // Load suggestions from D1 if any exist
        try {
          const ysuggestions = this.ydoc.getMap('suggestions');
          if (ysuggestions.size === 0) {
            const sugStmt = this.env.DB.prepare(
              'SELECT id, user_id, user_name, user_avatar, original_text, suggested_text, rel_from, rel_to, description, status, reviewed_by, reviewed_at, created_at, updated_at FROM document_suggestions WHERE doc_id = ?'
            ).bind(docId);
            const sugRows = typeof (sugStmt as any)?.all === 'function' ? await (sugStmt as any).all() : null;

            if (sugRows && sugRows.results && sugRows.results.length > 0) {
              for (const s of sugRows.results) {
                let parsedRelFrom: any = null;
                let parsedRelTo: any = null;
                try { parsedRelFrom = JSON.parse(s.rel_from); } catch {}
                try { parsedRelTo = JSON.parse(s.rel_to); } catch {}

                ysuggestions.set(s.id, {
                  id: s.id,
                  userId: s.user_id,
                  userName: s.user_name || 'Anonymous',
                  userAvatar: s.user_avatar || '',
                  originalText: s.original_text || '',
                  suggestedText: s.suggested_text || '',
                  relFrom: parsedRelFrom,
                  relTo: parsedRelTo,
                  description: s.description || '',
                  status: s.status || 'pending',
                  reviewedBy: s.reviewed_by || null,
                  reviewedAt: s.reviewed_at || null,
                  createdAt: s.created_at,
                  updatedAt: s.updated_at,
                });
              }
            }
          }
        } catch (e) {
          console.error('Error loading suggestions from D1 in DocumentRoomDO:', e);
        }

        await this.state.storage.put('yjs_state', Y.encodeStateAsUpdate(this.ydoc));
      }
    } catch (err) {
      console.error('Error loading doc in DocumentRoomDO:', err);
    }

    this.isLoaded = true;
  }

  scheduleSave() {
    // 1. Immediately persist binary Yjs state to fast transactional DO storage
    try {
      const stateUpdate = Y.encodeStateAsUpdate(this.ydoc);
      this.state.storage.put('yjs_state', stateUpdate);
    } catch (e) {
      console.error('Failed to put yjs_state in storage:', e);
    }

    // 2. Schedule D1 flush via DO alarm (allows DO to sleep until alarm triggers)
    if (typeof this.state.storage?.getAlarm === 'function' && typeof this.state.storage?.setAlarm === 'function') {
      this.state.storage.getAlarm().then((alarmTime: number | null) => {
        if (!alarmTime) {
          this.state.storage.setAlarm(Date.now() + 2000).catch(console.error);
        }
      }).catch(() => {
        this.fallbackScheduleSave();
      });
    } else {
      this.fallbackScheduleSave();
    }
  }

  private fallbackScheduleSave() {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      this.flushSave();
    }, 1500);
  }

  async alarm() {
    await this.flushSave();
  }

  async flushSave() {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    if (!this.docId) return;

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

        // 2b. Periodic version snapshots (throttled and deduplicated)
        try {
          await this.maybeCreateAutoVersion(text);
        } catch (versionErr) {
          console.error('Error creating auto version in DocumentRoomDO:', versionErr);
        }

        // 3. Sync comments from Yjs ycomments map to D1
        try {
          const ycomments = this.ydoc.getMap('comments');
          const commentEntries = Array.from(ycomments.entries());
          const activeCommentIds = new Set<string>();

          for (const [id, rawC] of commentEntries) {
            if (!rawC || typeof rawC !== 'object') continue;
            const c = rawC as any;
            if (!c.userId || c.userId === 'usr_anonymous' || c.userId.startsWith('usr_guest_')) {
              ycomments.delete(id);
              continue;
            }
            activeCommentIds.add(id);
            const relFromStr = JSON.stringify(c.relFrom || null);
            const relToStr = JSON.stringify(c.relTo || null);

            await this.env.DB.prepare(`
              INSERT INTO document_comments (id, doc_id, user_id, selected_text, rel_from, rel_to, status, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
              ON CONFLICT(id) DO UPDATE SET
                status = excluded.status,
                updated_at = excluded.updated_at,
                rel_from = excluded.rel_from,
                rel_to = excluded.rel_to
            `).bind(
              id,
              this.docId,
              c.userId,
              c.selectedText || '',
              relFromStr,
              relToStr,
              c.status || 'open',
              c.createdAt || Math.floor(Date.now() / 1000),
              c.updatedAt || Math.floor(Date.now() / 1000)
            ).run();

            // Insert messages if any
            if (Array.isArray(c.messages)) {
              for (const m of c.messages) {
                if (!m || !m.id) continue;
                if (!m.userId || m.userId === 'usr_anonymous' || m.userId.startsWith('usr_guest_')) continue;
                await this.env.DB.prepare(`
                  INSERT OR IGNORE INTO comment_messages (id, comment_id, user_id, content, created_at)
                  VALUES (?, ?, ?, ?, ?)
                `).bind(
                  m.id,
                  id,
                  m.userId,
                  m.content || '',
                  m.createdAt || Math.floor(Date.now() / 1000)
                ).run();
              }
            }
          }

          // Delete comments in D1 that were deleted from Y.Map
          if (activeCommentIds.size > 0) {
            const idList = Array.from(activeCommentIds);
            const placeholders = idList.map(() => '?').join(',');
            await this.env.DB.prepare(
              `DELETE FROM document_comments WHERE doc_id = ? AND id NOT IN (${placeholders})`
            ).bind(this.docId, ...idList).run();
          } else {
            await this.env.DB.prepare(
              'DELETE FROM document_comments WHERE doc_id = ?'
            ).bind(this.docId).run();
          }
        } catch (commentErr) {
          console.error('Error syncing comments to D1 in DocumentRoomDO:', commentErr);
        }

        // 4. Sync suggestions from Yjs ysuggestions map to D1
        try {
          const ysuggestions = this.ydoc.getMap('suggestions');
          const suggestionEntries = Array.from(ysuggestions.entries());
          const activeSuggestionIds = new Set<string>();

          for (const [id, rawS] of suggestionEntries) {
            if (!rawS || typeof rawS !== 'object') continue;
            const s = rawS as any;
            if (!s.userId || s.userId === 'usr_anonymous' || s.userId.startsWith('usr_guest_')) {
              continue;
            }
            activeSuggestionIds.add(id);
            const relFromStr = JSON.stringify(s.relFrom || null);
            const relToStr = JSON.stringify(s.relTo || null);

            await this.env.DB.prepare(`
              INSERT INTO document_suggestions (
                id, doc_id, user_id, user_name, user_avatar,
                original_text, suggested_text, rel_from, rel_to,
                description, status, reviewed_by, reviewed_at,
                created_at, updated_at
              )
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
              ON CONFLICT(id) DO UPDATE SET
                status = excluded.status,
                reviewed_by = excluded.reviewed_by,
                reviewed_at = excluded.reviewed_at,
                updated_at = excluded.updated_at,
                rel_from = excluded.rel_from,
                rel_to = excluded.rel_to,
                suggested_text = excluded.suggested_text,
                description = excluded.description
            `).bind(
              id,
              this.docId,
              s.userId,
              s.userName || 'Anonymous',
              s.userAvatar || '',
              s.originalText || '',
              s.suggestedText || '',
              relFromStr,
              relToStr,
              s.description || '',
              s.status || 'pending',
              s.reviewedBy || null,
              s.reviewedAt || null,
              s.createdAt || Math.floor(Date.now() / 1000),
              s.updatedAt || Math.floor(Date.now() / 1000)
            ).run();
          }

          // Delete suggestions in D1 that were deleted from Y.Map
          if (activeSuggestionIds.size > 0) {
            const idList = Array.from(activeSuggestionIds);
            const placeholders = idList.map(() => '?').join(',');
            await this.env.DB.prepare(
              `DELETE FROM document_suggestions WHERE doc_id = ? AND id NOT IN (${placeholders})`
            ).bind(this.docId, ...idList).run();
          } else {
            await this.env.DB.prepare(
              'DELETE FROM document_suggestions WHERE doc_id = ?'
            ).bind(this.docId).run();
          }
        } catch (sugErr) {
          console.error('Error syncing suggestions to D1 in DocumentRoomDO:', sugErr);
        }
      }
    } catch (e) {
      console.error('Error flushing save in DocumentRoomDO:', e);
    }
  }

  private async getDocumentMeta(): Promise<{ ownerId: string; ownerName: string; ownerAvatar: string; title: string }> {
    try {
      const stmt = this.env.DB.prepare(
        `SELECT d.owner_id AS owner_id, d.title AS title,
                u.name AS owner_name, u.avatar AS owner_avatar
           FROM documents d
           LEFT JOIN users u ON u.id = d.owner_id
          WHERE d.id = ?`
      ).bind(this.docId);
      const row = typeof (stmt as any)?.first === 'function' ? await (stmt as any).first() : null;
      return {
        ownerId: row?.owner_id || '',
        ownerName: row?.owner_name || 'Autosave',
        ownerAvatar: row?.owner_avatar || '',
        title: row?.title || '',
      };
    } catch {
      return { ownerId: '', ownerName: 'Autosave', ownerAvatar: '', title: '' };
    }
  }

  /**
   * Persist an automatic snapshot at most once every 5 minutes, only when the
   * document text actually differs from the latest stored version.
   */
  private async maybeCreateAutoVersion(content: string) {
    if (!this.env.DB || !this.docId) return;
    const trimmed = content.trim();
    if (!trimmed) return;

    let latest: any = null;
    try {
      const stmt = this.env.DB.prepare(
        'SELECT content, created_at FROM document_versions WHERE doc_id = ? ORDER BY created_at DESC LIMIT 1'
      ).bind(this.docId);
      latest = typeof (stmt as any)?.first === 'function' ? await (stmt as any).first() : null;
    } catch {
      return;
    }

    if (latest && typeof latest.content === 'string' && latest.content === content) return;

    const now = Math.floor(Date.now() / 1000);
    const lastAt = latest && typeof latest.created_at === 'number' ? latest.created_at : 0;
    if (latest && now - lastAt < 300) return;

    const meta = await this.getDocumentMeta();
    const words = trimmed === '' ? 0 : trimmed.split(/\s+/).length;
    const versionId = crypto.randomUUID();

    await this.env.DB.prepare(
      `INSERT INTO document_versions (
        id, doc_id, user_id, user_name, user_avatar, title, content,
        word_count, char_count, source, label, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'auto', '', ?)`
    ).bind(
      versionId,
      this.docId,
      meta.ownerId,
      meta.ownerName,
      meta.ownerAvatar,
      meta.title,
      content,
      words,
      content.length,
      now
    ).run();

    // Keep the newest 100 versions per document.
    try {
      await this.env.DB.prepare(
        `DELETE FROM document_versions
          WHERE doc_id = ? AND id NOT IN (
            SELECT id FROM document_versions WHERE doc_id = ? ORDER BY created_at DESC LIMIT 100
          )`
      ).bind(this.docId, this.docId).run();
    } catch {}
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const pathParts = url.pathname.split('/');
    const wsIdx = pathParts.indexOf('ws');
    const docId: string = (wsIdx > 0 ? pathParts[wsIdx - 1] : url.searchParams.get('doc')) || 'default';
    const action = pathParts.filter(Boolean).pop();

    await this.loadDoc(docId);

    // HTTP control endpoint: replace the live document text with a stored version.
    if (request.method === 'POST' && action === 'restore') {
      try {
        const body: any = await request.json().catch(() => ({}));
        const content = typeof body?.content === 'string' ? body.content : '';
        const ytext = this.ydoc.getText('codemirror');
        this.ydoc.transact(() => {
          if (ytext.length > 0) ytext.delete(0, ytext.length);
          if (content.length > 0) ytext.insert(0, content);
        });
        await this.flushSave();
        return new Response(JSON.stringify({ ok: true, content: ytext.toString() }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      } catch (err) {
        console.error('Error restoring version in DocumentRoomDO:', err);
        return new Response(JSON.stringify({ ok: false, error: 'Restore failed' }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    }

    const upgradeHeader = request.headers.get('Upgrade');
    if (!upgradeHeader || upgradeHeader.toLowerCase() !== 'websocket') {
      const sockets = this.getActiveSockets();
      return new Response(JSON.stringify({
        status: 'ok',
        docId,
        content: this.ydoc.getText('codemirror').toString(),
        activeConnections: sockets.length,
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Cloudflare WebSocket pair
    const webSocketPair = new WebSocketPair();
    const client = webSocketPair[0];
    const server = webSocketPair[1];

    const clientIds = new Set<number>();
    this.sessions.set(server, clientIds);

    if (typeof this.state.acceptWebSocket === 'function') {
      this.state.acceptWebSocket(server);
      if (typeof (server as any).serializeAttachment === 'function') {
        (server as any).serializeAttachment({ clientIds: [] });
      }
    } else {
      // Test / non-CF fallback
      server.accept();
      server.addEventListener('message', async (event: MessageEvent) => {
        await this.webSocketMessage(server, event.data);
      });
      const cleanup = () => {
        this.webSocketClose(server, 1000, 'Closed', true);
      };
      server.addEventListener('close', cleanup);
      server.addEventListener('error', cleanup);
    }

    // 1. Send Step 1 Sync message to the new client
    const encoder = encoding.createEncoder();
    encoding.writeVarUint(encoder, messageSync);
    syncProtocol.writeSyncStep1(encoder, this.ydoc);
    server.send(encoding.toUint8Array(encoder));

    // 2. Send current awareness states to the new client, purging any orphaned states first
    const activeClientIds = new Set<number>();
    const sockets = this.getActiveSockets();
    for (const s of sockets) {
      const meta = typeof (s as any).deserializeAttachment === 'function'
        ? (s as any).deserializeAttachment()
        : null;
      if (meta?.clientIds) {
        for (const id of meta.clientIds) activeClientIds.add(id);
      }
    }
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

    return new Response(null, {
      status: 101,
      webSocket: client,
    });
  }

  async webSocketMessage(ws: WebSocket, message: ArrayBuffer | string) {
    try {
      const buffer = message instanceof ArrayBuffer
        ? new Uint8Array(message)
        : typeof message === 'string'
        ? new TextEncoder().encode(message)
        : new Uint8Array(message as any);

      if (buffer.length === 0) return;

      const decoder = decoding.createDecoder(buffer);
      const messageType = decoding.readVarUint(decoder);

      if (messageType === messageSync) {
        const replyEncoder = encoding.createEncoder();
        encoding.writeVarUint(replyEncoder, messageSync);
        syncProtocol.readSyncMessage(decoder, replyEncoder, this.ydoc, ws);

        if (encoding.length(replyEncoder) > 1) {
          ws.send(encoding.toUint8Array(replyEncoder));
        }
      } else if (messageType === messageAwareness) {
        const awarenessUpdate = decoding.readVarUint8Array(decoder);
        awarenessProtocol.applyAwarenessUpdate(this.awareness, awarenessUpdate, ws);

        // Track which clientIds belong to this websocket
        try {
          const awDecoder = decoding.createDecoder(awarenessUpdate);
          const len = decoding.readVarUint(awDecoder);
          const meta = (typeof (ws as any).deserializeAttachment === 'function'
            ? (ws as any).deserializeAttachment()
            : null) || { clientIds: [] };
          const idSet = new Set<number>(meta.clientIds || []);
          for (let i = 0; i < len; i++) {
            const clientID = decoding.readVarUint(awDecoder);
            decoding.readVarUint(awDecoder); // clock
            decoding.readVarString(awDecoder); // state json
            idSet.add(clientID);
          }
          if (typeof (ws as any).serializeAttachment === 'function') {
            (ws as any).serializeAttachment({ clientIds: Array.from(idSet) });
          }
          const sessionSet = this.sessions.get(ws);
          if (sessionSet) {
            for (const id of idSet) sessionSet.add(id);
          }
        } catch (e) {
          // ignore decode error on clientIds tracking
        }
      }
    } catch (err) {
      console.error('Error handling WebSocket message in DocumentRoomDO:', err);
    }
  }

  async webSocketClose(ws: WebSocket, code: number, reason: string, _wasClean: boolean) {
    this.sessions.delete(ws);
    const meta = typeof (ws as any).deserializeAttachment === 'function'
      ? (ws as any).deserializeAttachment()
      : null;
    const clientIds: number[] = meta?.clientIds || [];
    if (clientIds.length > 0) {
      awarenessProtocol.removeAwarenessStates(
        this.awareness,
        clientIds,
        ws
      );
    }

    const sockets = this.getActiveSockets();
    const remainingActiveClientIds = new Set<number>();
    for (const s of sockets) {
      const sMeta = typeof (s as any).deserializeAttachment === 'function'
        ? (s as any).deserializeAttachment()
        : null;
      if (sMeta?.clientIds) {
        for (const id of sMeta.clientIds) remainingActiveClientIds.add(id);
      }
    }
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
        ws
      );
    }

    if (sockets.length === 0) {
      await this.flushSave();
    }
    try {
      ws.close(code, reason);
    } catch {}
  }

  async webSocketError(ws: WebSocket, _error: unknown) {
    await this.webSocketClose(ws, 1011, 'WebSocket error', false);
  }
}
