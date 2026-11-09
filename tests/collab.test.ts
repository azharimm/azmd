import { describe, expect, it } from 'bun:test';
import { Database } from 'bun:sqlite';
import fs from 'node:fs';
import * as Y from 'yjs';
import * as syncProtocol from 'y-protocols/sync';
import * as awarenessProtocol from 'y-protocols/awareness';
import * as encoding from 'lib0/encoding';
import * as decoding from 'lib0/decoding';
import { app } from '../src/index.js';
import { DocumentRoomDO } from '../src/durable-objects/DocumentRoomDO.js';

function createSqliteD1(sqlite: Database) {
  return {
    prepare(sql: string) {
      let boundParams: any[] = [];
      const obj = {
        bind(...params: any[]) {
          boundParams = params;
          return obj;
        },
        async first<T = any>() {
          const stmt = sqlite.query(sql);
          return (stmt.get(...boundParams) as T) || null;
        },
        async all<T = any>() {
          const stmt = sqlite.query(sql);
          return { results: stmt.all(...boundParams) as T[] };
        },
        async run() {
          const stmt = sqlite.query(sql);
          stmt.run(...boundParams);
          return { success: true };
        },
      };
      return obj;
    },
  };
}

describe('MarkSync Phase 3 — Real-time Engine (Durable Objects, Yjs & Presence)', () => {
  it('GET /assets/collab.bundle.js should serve the CodeMirror+Yjs bundle with immutable cache headers', async () => {
    const res = await app.request('/assets/collab.bundle.js');
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toContain('application/javascript');
    expect(res.headers.get('Cache-Control')).toContain('immutable');
    const content = await res.text();
    expect(content.length).toBeGreaterThan(100000); // ~600KB+ bundled
    expect(content).toContain('yCollab');
  });

  it('Yjs CRDT should synchronize concurrent edits between two simulated peers without divergence', () => {
    const doc1 = new Y.Doc();
    const doc2 = new Y.Doc();

    const text1 = doc1.getText('codemirror');
    const text2 = doc2.getText('codemirror');

    // 1. Initial content on peer 1
    text1.insert(0, '# Initial Title\n\n');

    // 2. Peer 2 syncs from peer 1
    const update1 = Y.encodeStateAsUpdate(doc1);
    Y.applyUpdate(doc2, update1);
    expect(text2.toString()).toBe('# Initial Title\n\n');

    // 3. Concurrent edits on both peers
    text1.insert(text1.length, 'Paragraph written by peer 1.\n');
    text2.insert(text2.length, 'Paragraph written by peer 2.\n');

    // 4. Cross-exchange updates
    const updatePeer1 = Y.encodeStateAsUpdate(doc1, Y.encodeStateVector(doc2));
    const updatePeer2 = Y.encodeStateAsUpdate(doc2, Y.encodeStateVector(doc1));

    Y.applyUpdate(doc2, updatePeer1);
    Y.applyUpdate(doc1, updatePeer2);

    // 5. Perfect convergence
    expect(text1.toString()).toBe(text2.toString());
    expect(text1.toString()).toContain('Paragraph written by peer 1.');
    expect(text1.toString()).toContain('Paragraph written by peer 2.');
  });

  it('Yjs Sync Protocol Step 1 & Step 2 exchange completes cleanly', () => {
    const serverDoc = new Y.Doc();
    serverDoc.getText('codemirror').insert(0, 'Hello from Cloudflare Durable Object');

    const clientDoc = new Y.Doc();

    // Client sends Step 1 (its state vector)
    const clientEncoder = encoding.createEncoder();
    syncProtocol.writeSyncStep1(clientEncoder, clientDoc);
    const clientStep1Msg = encoding.toUint8Array(clientEncoder);

    // Server reads client Step 1 and writes Step 2 (missing updates)
    const serverDecoder = decoding.createDecoder(clientStep1Msg);
    const msgType = decoding.readVarUint(serverDecoder);
    expect(msgType).toBe(0); // messageYjsSyncStep1 = 0
    const serverEncoder = encoding.createEncoder();
    syncProtocol.readSyncStep1(serverDecoder, serverEncoder, serverDoc);
    const serverStep2Msg = encoding.toUint8Array(serverEncoder);

    // Client reads Step 2 and applies updates
    const clientDecoder = decoding.createDecoder(serverStep2Msg);
    const respType = decoding.readVarUint(clientDecoder);
    expect(respType).toBe(1); // messageYjsSyncStep2 = 1
    syncProtocol.readSyncStep2(clientDecoder, clientDoc, 'server');

    expect(clientDoc.getText('codemirror').toString()).toBe('Hello from Cloudflare Durable Object');
  });

  it('Awareness protocol propagates multi-cursor and user metadata correctly', () => {
    const doc1 = new Y.Doc();
    const doc2 = new Y.Doc();

    const awareness1 = new awarenessProtocol.Awareness(doc1);
    const awareness2 = new awarenessProtocol.Awareness(doc2);

    let receivedUser: any = null;
    awareness2.on('change', () => {
      const states = awareness2.getStates();
      states.forEach((state) => {
        if (state.user) receivedUser = state.user;
      });
    });

    // Set local awareness on peer 1
    awareness1.setLocalStateField('user', {
      name: 'Alice Cooper',
      color: '#10b981',
      avatar: 'https://example.com/avatar.jpg',
    });
    awareness1.setLocalStateField('cursor', { anchor: 10, head: 15 });

    // Encode awareness update from peer 1 to peer 2
    const update = awarenessProtocol.encodeAwarenessUpdate(awareness1, [awareness1.clientID]);
    awarenessProtocol.applyAwarenessUpdate(awareness2, update, 'origin');

    expect(receivedUser).not.toBeNull();
    expect(receivedUser.name).toBe('Alice Cooper');
    expect(receivedUser.color).toBe('#10b981');
    expect(receivedUser.avatar).toBe('https://example.com/avatar.jpg');

    awareness1.destroy();
    awareness2.destroy();
  });

  it('DocumentRoomDO class exports constructor and handles document lifecycle methods', async () => {
    const mockStorageData = new Map<string, any>();
    const mockState = {
      storage: {
        get: async (key: string) => mockStorageData.get(key),
        put: async (key: string, val: any) => { mockStorageData.set(key, val); },
      },
    };
    const mockEnv = {
      DB: {
        prepare: () => ({
          bind: () => ({
            first: async () => ({ content: 'Initial DB markdown' }),
            run: async () => {},
          }),
        }),
      },
    };

    const roomDO = new DocumentRoomDO(mockState as any, mockEnv as any);
    await roomDO.loadDoc('test-doc-uuid');

    expect(roomDO.isLoaded).toBe(true);
    expect(roomDO.docId).toBe('test-doc-uuid');
    expect(roomDO.ydoc.getText('codemirror').toString()).toBe('Initial DB markdown');

    // Flush save updates mock storage
    await roomDO.flushSave();
    const savedState = mockStorageData.get('yjs_state');
    expect(savedState).toBeInstanceOf(Uint8Array);

    // Non-websocket request returns JSON document status
    const req = new Request('http://localhost/api/documents/test-doc-uuid/ws');
    const res = await roomDO.fetch(req);
    expect(res.status).toBe(200);
    const json = await res.json() as any;
    expect(json.status).toBe('ok');
    expect(json.docId).toBe('test-doc-uuid');
    expect(json.content).toBe('Initial DB markdown');

    // Test alarm() trigger flushes save
    roomDO.ydoc.getText('codemirror').insert(0, 'Alarm update ');
    await roomDO.alarm();
    const flushedState = mockStorageData.get('yjs_state');
    expect(flushedState).toBeInstanceOf(Uint8Array);

    // Test webSocketClose gracefully cleans up
    const mockWs = {
      close: () => {},
      deserializeAttachment: () => ({ clientIds: [999] }),
    };
    await roomDO.webSocketClose(mockWs as any, 1000, 'Normal', true);
  });

  it('Phase 4 Part 2: Inline comments synchronize across peers via Y.Map and maintain relative position tracking across text edits', () => {
    const doc1 = new Y.Doc();
    const doc2 = new Y.Doc();

    const ytext1 = doc1.getText('codemirror');
    const ytext2 = doc2.getText('codemirror');
    const ycomments1 = doc1.getMap('comments');
    const ycomments2 = doc2.getMap('comments');

    // 1. Initial shared text
    ytext1.insert(0, 'Hello world, this is an awesome feature in MarkSync!');
    Y.applyUpdate(doc2, Y.encodeStateAsUpdate(doc1));
    expect(ytext2.toString()).toBe(ytext1.toString());

    // 2. Peer 1 comments on 'awesome feature' (index 24 to 39)
    const startIdx = ytext1.toString().indexOf('awesome feature');
    const endIdx = startIdx + 'awesome feature'.length;
    const relFrom = Y.createRelativePositionFromTypeIndex(ytext1, startIdx);
    const relTo = Y.createRelativePositionFromTypeIndex(ytext1, endIdx);

    const commentId = 'c_peer1_comment';
    ycomments1.set(commentId, {
      id: commentId,
      selectedText: 'awesome feature',
      relFrom: JSON.parse(JSON.stringify(relFrom)),
      relTo: JSON.parse(JSON.stringify(relTo)),
      status: 'open',
      createdAt: new Date().toISOString(),
      messages: [
        {
          id: 'm_1',
          commentId,
          userId: 'usr_peer1',
          userName: 'Alice',
          content: 'Should we add tests for this feature?',
          createdAt: new Date().toISOString(),
        }
      ]
    });

    // 3. Sync doc1 update to doc2
    Y.applyUpdate(doc2, Y.encodeStateAsUpdate(doc1));

    // Verify Peer 2 receives the comment
    expect(ycomments2.has(commentId)).toBe(true);
    const receivedComment = ycomments2.get(commentId) as any;
    expect(receivedComment.selectedText).toBe('awesome feature');
    expect(receivedComment.messages.length).toBe(1);

    // Verify Peer 2 resolves relative positions back to exact index
    const resolvedFrom = Y.createAbsolutePositionFromRelativePosition(receivedComment.relFrom, doc2);
    const resolvedTo = Y.createAbsolutePositionFromRelativePosition(receivedComment.relTo, doc2);
    expect(resolvedFrom?.index).toBe(startIdx);
    expect(resolvedTo?.index).toBe(endIdx);

    // 4. Peer 2 prepends 15 characters to the document
    const prefix = 'Welcome! Today ';
    ytext2.insert(0, prefix);

    // Verify relative position automatically shifted forward by prefix length without updating comment object!
    const shiftedFrom = Y.createAbsolutePositionFromRelativePosition(receivedComment.relFrom, doc2);
    const shiftedTo = Y.createAbsolutePositionFromRelativePosition(receivedComment.relTo, doc2);
    expect(shiftedFrom?.index).toBe(startIdx + prefix.length);
    expect(shiftedTo?.index).toBe(endIdx + prefix.length);

    // Slice the updated text at the shifted range -> still exactly 'awesome feature'!
    const sliced = ytext2.toString().slice(shiftedFrom!.index, shiftedTo!.index);
    expect(sliced).toBe('awesome feature');

    // 5. Peer 2 replies and marks as resolved
    ycomments2.set(commentId, {
      ...receivedComment,
      status: 'resolved',
      messages: [
        ...receivedComment.messages,
        {
          id: 'm_2',
          commentId,
          userId: 'usr_peer2',
          userName: 'Bob',
          content: 'Yes, full suite added!',
          createdAt: new Date().toISOString(),
        }
      ]
    });

    // Sync back to doc1
    Y.applyUpdate(doc1, Y.encodeStateAsUpdate(doc2));

    const updatedCommentOnDoc1 = ycomments1.get(commentId) as any;
    expect(updatedCommentOnDoc1.status).toBe('resolved');
    expect(updatedCommentOnDoc1.messages.length).toBe(2);
    expect(updatedCommentOnDoc1.messages[1].content).toBe('Yes, full suite added!');
  });

  it('Phase 4 Part 3: Suggestions synchronize across peers via Y.Map and maintain relative positions across edits', () => {
    const doc1 = new Y.Doc();
    const doc2 = new Y.Doc();

    const ytext1 = doc1.getText('codemirror');
    const ytext2 = doc2.getText('codemirror');
    const ysuggestions1 = doc1.getMap('suggestions');
    const ysuggestions2 = doc2.getMap('suggestions');

    // 1. Initial document text
    ytext1.insert(0, 'The quick brown fox jumps over the lazy dog.');
    Y.applyUpdate(doc2, Y.encodeStateAsUpdate(doc1));
    expect(ytext2.toString()).toBe(ytext1.toString());

    // 2. Peer 2 proposes replacing 'brown fox' with 'emerald falcon'
    const target = 'brown fox';
    const startIdx = ytext2.toString().indexOf(target);
    const endIdx = startIdx + target.length;
    const relFrom = Y.createRelativePositionFromTypeIndex(ytext2, startIdx);
    const relTo = Y.createRelativePositionFromTypeIndex(ytext2, endIdx);

    const sugId = 'sug_test_falcon';
    ysuggestions2.set(sugId, {
      id: sugId,
      userId: 'usr_peer2',
      userName: 'Reviewer Bob',
      userAvatar: null,
      originalText: target,
      suggestedText: 'emerald falcon',
      description: 'More poetic language',
      relFrom: JSON.parse(JSON.stringify(relFrom)),
      relTo: JSON.parse(JSON.stringify(relTo)),
      status: 'pending',
      createdAt: Math.floor(Date.now() / 1000),
    });

    // 3. Sync from doc2 to doc1
    Y.applyUpdate(doc1, Y.encodeStateAsUpdate(doc2));

    expect(ysuggestions1.has(sugId)).toBe(true);
    const receivedSug = ysuggestions1.get(sugId) as any;
    expect(receivedSug.originalText).toBe('brown fox');
    expect(receivedSug.suggestedText).toBe('emerald falcon');
    expect(receivedSug.status).toBe('pending');

    // Verify relative positions resolve correctly on doc1
    const absFrom = Y.createAbsolutePositionFromRelativePosition(receivedSug.relFrom, doc1);
    const absTo = Y.createAbsolutePositionFromRelativePosition(receivedSug.relTo, doc1);
    expect(absFrom?.index).toBe(startIdx);
    expect(absTo?.index).toBe(endIdx);

    // 4. Peer 1 prepends text before the suggestion
    const prefix = 'Once upon a time, ';
    ytext1.insert(0, prefix);

    // Verify relative positions automatically track forward
    const shiftedFrom = Y.createAbsolutePositionFromRelativePosition(receivedSug.relFrom, doc1);
    const shiftedTo = Y.createAbsolutePositionFromRelativePosition(receivedSug.relTo, doc1);
    expect(shiftedFrom?.index).toBe(startIdx + prefix.length);
    expect(shiftedTo?.index).toBe(endIdx + prefix.length);
    expect(ytext1.toString().slice(shiftedFrom!.index, shiftedTo!.index)).toBe('brown fox');

    // 5. Peer 1 accepts suggestion atomically
    doc1.transact(() => {
      const curFrom = shiftedFrom!.index;
      const curTo = shiftedTo!.index;
      ytext1.delete(curFrom, curTo - curFrom);
      ytext1.insert(curFrom, receivedSug.suggestedText);

      ysuggestions1.set(sugId, {
        ...receivedSug,
        status: 'accepted',
        reviewedBy: 'usr_peer1',
        reviewedAt: Math.floor(Date.now() / 1000),
      });
    });

    // 6. Sync back to doc2
    Y.applyUpdate(doc2, Y.encodeStateAsUpdate(doc1));

    expect(ytext2.toString()).toBe('Once upon a time, The quick emerald falcon jumps over the lazy dog.');
    const finalSugDoc2 = ysuggestions2.get(sugId) as any;
    expect(finalSugDoc2.status).toBe('accepted');
    expect(finalSugDoc2.reviewedBy).toBe('usr_peer1');
  });

  it('Phase 5 Part 1: DocumentRoomDO writes auto versions and restores content', async () => {
    const sqlite = new Database(':memory:');
    sqlite.exec(fs.readFileSync('migrations/0001_initial.sql', 'utf8'));
    sqlite.exec(fs.readFileSync('migrations/0003_comments.sql', 'utf8'));
    sqlite.exec(fs.readFileSync('migrations/0004_suggestions.sql', 'utf8'));
    sqlite.exec(fs.readFileSync('migrations/0005_versions.sql', 'utf8'));
    sqlite.exec("INSERT INTO users (id, email, name, provider) VALUES ('usr_owner', 'owner@example.com', 'Owner', 'google')");
    sqlite.exec("INSERT INTO documents (id, owner_id, title, content) VALUES ('doc_versions', 'usr_owner', 'Versioned', 'Start')");

    const db = createSqliteD1(sqlite);
    const storageData = new Map<string, any>();
    const state = {
      storage: {
        get: async (key: string) => storageData.get(key),
        put: async (key: string, val: any) => { storageData.set(key, val); },
      },
    };

    const room = new DocumentRoomDO(state as any, { DB: db } as any);
    await room.loadDoc('doc_versions');
    expect(room.ydoc.getText('codemirror').toString()).toBe('Start');

    room.ydoc.getText('codemirror').insert(5, ' plus more');
    await room.flushSave();

    const versions = sqlite
      .query('SELECT * FROM document_versions WHERE doc_id = ? ORDER BY created_at ASC')
      .all('doc_versions') as any[];
    expect(versions.length).toBe(1);
    expect(versions[0].source).toBe('auto');
    expect(versions[0].content).toBe('Start plus more');
    expect(versions[0].user_name).toBe('Owner');

    // Identical content does not create duplicate snapshots
    await room.flushSave();
    const countRow = sqlite
      .query('SELECT COUNT(*) AS n FROM document_versions WHERE doc_id = ?')
      .get('doc_versions') as any;
    expect(countRow.n).toBe(1);

    // HTTP restore endpoint replaces the live Yjs text and D1 content
    const restoreRes = await room.fetch(new Request('https://document-room/restore?doc=doc_versions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: 'Restored content' }),
    }));
    expect(restoreRes.status).toBe(200);
    const restoreJson = await restoreRes.json() as any;
    expect(restoreJson.ok).toBe(true);
    expect(room.ydoc.getText('codemirror').toString()).toBe('Restored content');

    const docRow = sqlite.query('SELECT content FROM documents WHERE id = ?').get('doc_versions') as any;
    expect(docRow.content).toBe('Restored content');
  });
});
