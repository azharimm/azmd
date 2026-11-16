# MarkSync.md

> **Edge-Powered Real-Time Collaborative Markdown Editor**  
> Built with **Bun**, **Hono**, **CodeMirror 6**, **Yjs CRDT**, and **Cloudflare Workers & Durable Objects**.

[![TypeScript](https://img.shields.io/badge/TypeScript-5.0+-blue.svg)](https://www.typescriptlang.org/)
[![Bun](https://img.shields.io/badge/Bun-1.4+-black.svg)](https://bun.sh)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers%20%26%20D1-orange.svg)](https://workers.cloudflare.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

---

## ✨ Features

- **⚡ Real-Time Multiplayer Collaboration**: Conflict-free text synchronization powered by **Yjs** CRDT engine and binary WebSocket protocol.
- **👥 Multi-Cursor Presence & Awareness**: Live cursor tracking, collaborator line highlighting, and colored avatars with tooltip presence.
- **💤 Cloudflare WebSocket Hibernation**: Utilizes Cloudflare Durable Objects Hibernation API (`acceptWebSocket`, storage alarms, and network-level ping/pong auto-responses) ensuring **0 compute duration charges** when idle.
- **🔐 Flexible Access Control & Granular Link Sharing**:
  - **Private**: Accessible only by explicit collaborators.
  - **Viewer (Public)**: Read-only access for public visitors without edit permissions.
  - **Editor (Public)**: Open collaboration mode for public users.
- **🔔 Realtime Inbox & Access Requests**:
  - Request edit/view access directly from locked documents.
  - Owners receive instant push notifications via dedicated `UserInboxDO`.
  - Approve or decline requests with immediate live role upgrades.
- **📝 CodeMirror 6 Editor**:
  - GitLab-style formatting toolbar (Headings, Bold, Italic, Strikethrough, Code, Quotes, Tables, Task lists).
  - Synchronized dual-pane live Markdown preview.
  - Real-time word and character counters.
- **🌓 Light & Dark Theme**: Full theme switcher with persistent preference.
- **🔑 Authentication**:
  - Google OAuth 2.0 with HMAC-SHA256 signed HTTP-only session cookies.
  - Instant Dev-Login toggle for local development and testing.

---

## 🏗️ Architecture & Tech Stack

```
┌─────────────────────────────────────────────────────────────┐
│                      Client Browser                         │
│  - CodeMirror 6 Editor                                      │
│  - Yjs CRDT Provider (y-websocket binary sync)             │
│  - Awareness / Multi-cursor Protocol                         │
│  - Dual-pane Markdown Preview & Theme Switcher              │
└──────────────────────────────▲──────────────────────────────┘
                               │ WebSocket / HTTPS
┌──────────────────────────────▼──────────────────────────────┐
│             Cloudflare Workers Edge (Hono API)              │
│  - Google OAuth 2.0 & Session Validation                    │
│  - Document CRUD & Permission Gates                         │
│  - Access Request Workflows                                 │
└──────────────┬──────────────────────────────┬───────────────┘
               │                              │
┌──────────────▼─────────────┐ ┌──────────────▼───────────────┐
│     Durable Objects        │ │     Cloudflare D1            │
│  - DocumentRoomDO:         │ │     (Distributed SQLite)     │
│    • WebSocket Hibernation │ │  - users                     │
│    • In-memory Y.Doc state │ │  - documents                 │
│    • Transactional storage │ │  - document_collaborators    │
│    • Storage alarm flush   │ │  - document_access_requests  │
│  - UserInboxDO:            │ └──────────────────────────────┘
│    • Live push alerts      │
└────────────────────────────┘
```

- **Runtime & Backend**: [Bun](https://bun.sh) + [Hono](https://hono.dev) deployed to [Cloudflare Workers](https://workers.cloudflare.com/)
- **Stateful Compute**: [Cloudflare Durable Objects](https://developers.cloudflare.com/durable-objects/) with SQLite storage & WebSocket Hibernation API
- **Database**: [Cloudflare D1](https://developers.cloudflare.com/d1/) (Distributed SQLite)
- **Editor & CRDT**: [CodeMirror 6](https://codemirror.net/) & [Yjs](https://yjs.dev/) (`y-codemirror.next`, `y-protocols`)
- **Styling**: Tailwind CSS & Lucide Icons

---

## 📁 Project Structure

```
marksync-id/
├── migrations/                   # Cloudflare D1 SQLite database migrations
│   ├── 0001_initial.sql          # Users, documents & collaborator tables
│   └── 0002_access_requests.sql  # Access request management schema
├── public/                       # Static public assets
│   ├── collab.bundle.js          # Pre-bundled CodeMirror 6 + Yjs client
│   └── marksync-logo.svg         # SVG Brand Logo
├── src/
│   ├── client/                   # Browser client source
│   │   └── collab.ts             # CodeMirror 6 + Yjs CRDT bundle entry
│   ├── durable-objects/          # Cloudflare Durable Object classes
│   │   ├── DocumentRoomDO.ts     # Yjs collaborative room with Hibernation API
│   │   └── UserInboxDO.ts        # Per-user realtime notification inbox
│   ├── routes/                   # Hono route handlers
│   │   ├── auth.ts               # Google OAuth & session routes
│   │   ├── documents.ts          # Document CRUD, sharing & collab WS routes
│   │   └── notifications.ts      # User inbox WebSocket connection route
│   ├── templates/                # Server-rendered HTML templates
│   │   ├── appHtml.ts            # MarkSync collaborative workspace & dashboard
│   │   └── landingHtml.ts        # Landing page with editor preview mockup
│   ├── utils/                    # Shared utilities
│   │   ├── auth.ts               # Session verification & HMAC crypto
│   │   ├── notify.ts             # Cross-DO notification dispatch helper
│   │   └── user.ts               # User upsert & identity resolution
│   └── index.ts                  # Application entry point
├── tests/                        # Bun unit & integration test suites
│   ├── auth.test.ts              # Authentication & landing page tests
│   ├── collab.test.ts            # Yjs CRDT & DocumentRoomDO tests
│   └── share.test.ts             # Access control & notification tests
├── wrangler.jsonc                # Cloudflare Workers configuration
└── package.json
```

---

## 🚀 Getting Started

### Prerequisites

- [Bun](https://bun.sh) (v1.1 or higher)
- [Node.js](https://nodejs.org/) & [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/install-and-update/)
- Cloudflare Account (Free or Paid)

### 1. Installation

Clone repository and install dependencies:

```bash
git clone https://github.com/azharimm/marksync-id.git
cd marksync-id
bun install
```

### 2. Build Assets

Tailwind CSS is compiled ahead of time (no Play CDN at runtime), and the OG preview image is inlined into the Worker. Build both:

```bash
bun run build:assets
```

This writes `public/tailwind.css` plus the `src/generated/*` modules that the Worker imports. Re-run it after editing any template classes. `bun run build:og` re-renders `public/og-image.png` from `public/og-image.svg`.

Build the browser CodeMirror 6 and Yjs collaboration client:

```bash
bun run build:collab
```

### 3. Local Development

Start the local development server (configured on port `3001`):

```bash
PORT=3001 bun run dev
```

Open [http://localhost:3001](http://localhost:3001) in your browser.

> **Note**: For local testing without Google credentials, use the **Dev Login** button on the sign-in modal to immediately log in with simulated credentials.

### 4. Running Tests

Run the test suite with Bun:

```bash
bun test
```

Typecheck TypeScript files:

```bash
bun run typecheck
```

---

## ⚙️ Environment Variables & Secrets

Configure the following secrets via Cloudflare Dashboard or Wrangler:

| Variable | Description | Required |
| :--- | :--- | :---: |
| `SESSION_SECRET` | 32+ character random secret used for HMAC-SHA256 cookie signing | Yes |
| `GOOGLE_CLIENT_ID` | Google OAuth 2.0 Client ID from Google Cloud Console | For Prod OAuth |
| `GOOGLE_CLIENT_SECRET` | Google OAuth 2.0 Client Secret from Google Cloud Console | For Prod OAuth |

Set secrets for Cloudflare Workers:

```bash
npx wrangler secret put SESSION_SECRET
npx wrangler secret put GOOGLE_CLIENT_ID
npx wrangler secret put GOOGLE_CLIENT_SECRET
```

### Google Cloud OAuth Configuration

In the [Google Cloud Console](https://console.cloud.google.com/apis/credentials), add these **Authorized redirect URIs**:
- Production: `https://<your-worker-subdomain>.workers.dev/auth/google/callback`
- Local: `http://localhost:3001/auth/google/callback`

---

## 🗄️ Database Setup (Cloudflare D1)

Apply D1 database migrations:

```bash
# Local development database
npx wrangler d1 migrations apply marksync-id-db --local

# Production remote database
npx wrangler d1 migrations apply marksync-id-db --remote
```

---

## 🌐 Deployment

Deploy to Cloudflare Workers:

```bash
bun run deploy
```

This compiles the client bundle and uploads the Worker, Durable Objects, and D1 database bindings.

---

## 📄 License

This project is open-source under the [MIT License](LICENSE).