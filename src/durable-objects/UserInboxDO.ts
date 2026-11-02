/**
 * UserInboxDO — one Durable Object per user.
 *
 * Uses Cloudflare WebSocket Hibernation API so the object is hibernated (evicted from memory)
 * while clients are idle. Zero compute duration (GB-seconds) is consumed during inactivity.
 */
export class UserInboxDO {
  state: DurableObjectState;
  sessions: Set<WebSocket> = new Set(); // Fallback for environments without Hibernation API

  constructor(state: DurableObjectState, _env: any) {
    this.state = state;

    // Intercept client "ping" heartbeats directly at the Cloudflare network layer.
    // Cloudflare returns {"type":"pong"} without waking this Durable Object from hibernation!
    try {
      const autoPair = (globalThis as any).WebSocketRequestResponsePair;
      if (typeof autoPair === 'function' && typeof (this.state as any).setWebSocketAutoResponse === 'function') {
        (this.state as any).setWebSocketAutoResponse(
          new autoPair('ping', JSON.stringify({ type: 'pong' }))
        );
      }
    } catch {
      // Ignore if not supported in local test mock
    }
  }

  private getActiveSockets(): WebSocket[] {
    if (typeof (this.state as any).getWebSockets === 'function') {
      return (this.state as any).getWebSockets();
    }
    return Array.from(this.sessions);
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    // Internal endpoint: other Workers routes push an event to this user.
    if (url.pathname.endsWith('/notify')) {
      if (request.method !== 'POST') {
        return new Response('Method not allowed', { status: 405 });
      }
      const event = await request.json().catch(() => null);
      if (!event || typeof event !== 'object') {
        return new Response('Bad request', { status: 400 });
      }
      const payload = JSON.stringify(event);
      let delivered = 0;
      const sockets = this.getActiveSockets();
      for (const ws of sockets) {
        if (ws.readyState !== WebSocket.OPEN) {
          this.sessions.delete(ws);
          continue;
        }
        try {
          ws.send(payload);
          delivered++;
        } catch {
          this.sessions.delete(ws);
          try { ws.close(1011, 'Failed to deliver'); } catch {}
        }
      }
      return Response.json({ ok: true, delivered });
    }

    const upgrade = request.headers.get('Upgrade');
    if (!upgrade || upgrade.toLowerCase() !== 'websocket') {
      const sockets = this.getActiveSockets();
      return Response.json({ status: 'ok', connections: sockets.length });
    }

    const pair = new WebSocketPair();
    const client = pair[0];
    const server = pair[1];

    if (typeof (this.state as any).acceptWebSocket === 'function') {
      (this.state as any).acceptWebSocket(server);
    } else {
      // Fallback for mock test environment
      server.accept();
      this.sessions.add(server);
      const cleanup = () => { this.sessions.delete(server); };
      server.addEventListener('close', cleanup);
      server.addEventListener('error', cleanup);
      server.addEventListener('message', (event: MessageEvent) => {
        if (event.data === 'ping') {
          try { server.send(JSON.stringify({ type: 'pong' })); } catch { cleanup(); }
        }
      });
    }

    try {
      server.send(JSON.stringify({ type: 'hello' }));
    } catch {
      try { server.close(); } catch {}
    }

    return new Response(null, {
      status: 101,
      webSocket: client,
    });
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer) {
    if (message === 'ping') {
      try {
        ws.send(JSON.stringify({ type: 'pong' }));
      } catch {
        try { ws.close(); } catch {}
      }
    }
  }

  async webSocketClose(ws: WebSocket, code: number, reason: string, _wasClean: boolean) {
    this.sessions.delete(ws);
    try {
      ws.close(code, reason);
    } catch {}
  }

  async webSocketError(ws: WebSocket, _error: unknown) {
    this.sessions.delete(ws);
    try {
      ws.close(1011, 'WebSocket error');
    } catch {}
  }
}
