/**
 * UserInboxDO — one Durable Object per user.
 *
 * Holds the user's notification WebSocket(s) so access requests, approvals,
 * declines and role changes can be pushed instantly instead of polled.
 */
export class UserInboxDO {
  state: DurableObjectState;
  sessions: Set<WebSocket> = new Set();

  constructor(state: DurableObjectState, _env: any) {
    this.state = state;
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
      for (const ws of this.sessions) {
        if (ws.readyState !== WebSocket.OPEN) {
          this.sessions.delete(ws);
          continue;
        }
        try {
          ws.send(payload);
          delivered++;
        } catch {
          this.sessions.delete(ws);
        }
      }
      return Response.json({ ok: true, delivered });
    }

    const upgrade = request.headers.get('Upgrade');
    if (!upgrade || upgrade.toLowerCase() !== 'websocket') {
      return Response.json({ status: 'ok', connections: this.sessions.size });
    }

    const pair = new WebSocketPair();
    const client = pair[0];
    const server = pair[1];

    server.accept();
    this.sessions.add(server);

    const cleanup = () => {
      this.sessions.delete(server);
    };
    server.addEventListener('close', cleanup);
    server.addEventListener('error', cleanup);
    server.addEventListener('message', (event: MessageEvent) => {
      // Keepalive from the browser; the reply also proves the socket is alive.
      if (event.data === 'ping') {
        try {
          server.send(JSON.stringify({ type: 'pong' }));
        } catch {
          cleanup();
        }
      }
    });

    try {
      server.send(JSON.stringify({ type: 'hello' }));
    } catch {
      cleanup();
    }

    return new Response(null, {
      status: 101,
      webSocket: client,
    });
  }
}
