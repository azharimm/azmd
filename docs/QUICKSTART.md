# MarkSync Quickstart

MarkSync is a real-time Markdown workspace built on Cloudflare Workers, Durable Objects, D1, CodeMirror 6, and Yjs.

## Requirements

- Bun 1.4+
- Node.js 20+ (for Wrangler)
- A Cloudflare account (for deployment)

## Local development

```bash
bun install
npx wrangler d1 migrations apply marksync-id-db --local
npx wrangler dev --port 8799 --local
```

Open `http://localhost:8799` and use the dev login (Google OAuth is optional locally).

## Environment

| Variable | Purpose |
| --- | --- |
| `SESSION_SECRET` | HMAC key for signed session cookies (32+ chars) |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret |

Set production secrets with `npx wrangler secret put <NAME>`.

## Tests

```bash
bun test
bunx tsc --noEmit
```

The suite covers auth, sharing/permissions, comments, suggestions, version history, Durable Object snapshots/restore, export helpers, security headers, rate limiting, and multi-account E2E flows.

## Deploy

```bash
npx wrangler d1 migrations apply marksync-id-db --remote
bun run deploy
```

`bun run deploy` rebuilds the collaboration bundle and deploys the Worker.

## Core concepts

- **Roles**: owner, editor, viewer. Only the owner changes the document mode.
- **Modes**: Editing, Suggesting (reviewable diffs), Viewing (read-only with comments).
- **Inspector**: Comments, Suggestions, and History tabs in the right sidebar.
- **History**: automatic snapshots every ~5 minutes, manual checkpoints, preview/diff, owner-only restore with automatic backup.
- **Export**: Markdown, standalone HTML, Print / Save as PDF; per-version export from History.
- **Sharing**: private documents, public links, email invites, access requests.

## Launch checklist

- [ ] Configure OAuth secrets and verify Google sign-in.
- [ ] Apply D1 migrations to production.
- [ ] Deploy and check `/api/health`.
- [ ] Run a two-account QA pass: owner, editor, viewer.
- [ ] Verify share links, suggestions, comments, history, and export.
- [ ] Confirm security headers and rate limiting in production.
