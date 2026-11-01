export type InboxEvent = {
  type:
    | 'access_request'
    | 'access_request_resolved'
    | 'access_request_update'
    | 'share_update';
  [key: string]: any;
};

/**
 * Push one real-time event to a user's inbox Durable Object.
 * Targets both userId and, if available in D1, the user's email, so even
 * if the browser socket connected with an alias or dev ID, it receives the event.
 * Best-effort: notifications must never break the HTTP request that caused them.
 */
export async function pushInboxEvent(env: any, userIdOrEmail: string, event: InboxEvent): Promise<boolean> {
  const namespace = env?.USER_INBOX;
  if (!namespace || !userIdOrEmail) return false;

  const targets = new Set<string>();
  targets.add(String(userIdOrEmail));

  if (env?.DB) {
    try {
      const row = await env.DB.prepare(
        'SELECT id, email FROM users WHERE id = ? OR LOWER(email) = LOWER(?)'
      ).bind(userIdOrEmail, userIdOrEmail).first();
      if (row?.id) targets.add(String(row.id));
      if (row?.email) targets.add(String(row.email).toLowerCase());
    } catch {}
  }

  let delivered = false;
  for (const target of targets) {
    try {
      const stub = namespace.get(namespace.idFromName(target));
      const res = await stub.fetch('https://user-inbox/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(event),
      });
      if (res.ok) delivered = true;
    } catch (err) {
      console.error('pushInboxEvent failed for target', target, err);
    }
  }
  return delivered;
}
