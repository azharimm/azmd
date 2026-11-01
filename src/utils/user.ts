import type { D1Database } from '@cloudflare/workers-types';

export async function ensureUser(
  db: D1Database,
  session: { userId?: string; email?: string; name?: string; avatar?: string; provider?: string }
): Promise<string | undefined> {
  if (!session || !session.email || session.provider === 'guest') {
    return session?.userId;
  }

  const existing = await db
    .prepare(`SELECT id, provider FROM users WHERE LOWER(email) = LOWER(?)`)
    .bind(session.email)
    .first<{ id: string; provider?: string }>();

  if (existing) {
    session.userId = existing.id;
    if (existing.provider === 'invited') {
      await db
        .prepare(`UPDATE users SET name = ?, avatar = ?, provider = ? WHERE id = ?`)
        .bind(session.name || '', session.avatar ?? '', session.provider || 'google', existing.id)
        .run();
    } else {
      await db
        .prepare(`UPDATE users SET name = ?, avatar = ? WHERE id = ?`)
        .bind(session.name || '', session.avatar ?? '', existing.id)
        .run();
    }
    return existing.id;
  } else {
    const newId = session.userId || `usr_${crypto.randomUUID().slice(0, 12)}`;
    session.userId = newId;
    await db
      .prepare(
        `INSERT INTO users (id, email, name, avatar, provider)
         VALUES (?, ?, ?, ?, ?)`
      )
      .bind(newId, session.email, session.name || '', session.avatar ?? '', session.provider || 'google')
      .run();
    return newId;
  }
}
