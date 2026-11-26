import type { UserSession } from "../utils/auth.js";
import { TAILWIND_CSS_VERSION } from "../generated/tailwindCss.js";

const SITE_URL = "https://marksync.my.id";

export type LegalPageType = "privacy" | "terms";

export function renderLegalHtml(page: LegalPageType, user?: UserSession | null): string {
  const isPrivacy = page === "privacy";
  const title = isPrivacy
    ? "Privacy Policy — MarkSync"
    : "Terms of Service — MarkSync";
  const pageHeading = isPrivacy ? "Privacy Policy" : "Terms of Service";
  const metaDescription = isPrivacy
    ? "Learn how MarkSync collects, uses, and safeguards your document data and personal information in our real-time Markdown collaboration platform."
    : "Review the Terms of Service for using MarkSync, our collaborative Markdown workspace, detailing user rights, acceptable use, and service policies.";
  const canonicalUrl = `${SITE_URL}/${isPrivacy ? "privacy" : "terms"}`;
  const effectiveDate = "November 26, 2026";

  const isLoggedIn = !!user;
  const userName = user?.name || "Collaborator";
  const userAvatar =
    user?.avatar ||
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=80&h=80&q=80";

  const navUserSlot = isLoggedIn
    ? `<a href="/app" class="flex items-center gap-2 group px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-xs font-semibold text-slate-200 transition-all">
        <img src="${userAvatar}" alt="${userName}" class="size-5 rounded-full object-cover border border-brand-500/50">
        <span>Workspace</span>
      </a>`
    : `<a href="/auth/google" class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-slate-950 text-xs font-bold transition-all shadow-md shadow-brand-500/20">
        <span>Sign In</span>
      </a>`;

  return `<!DOCTYPE html>
<html lang="en" class="scroll-smooth">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <meta name="description" content="${metaDescription}">
  <meta name="robots" content="index, follow">
  <meta name="theme-color" content="#10b981">
  <link rel="canonical" href="${canonicalUrl}">
  <link rel="icon" type="image/svg+xml" href="/marksync-logo.svg">
  <meta property="og:type" content="article">
  <meta property="og:site_name" content="MarkSync">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${metaDescription}">
  <meta property="og:url" content="${canonicalUrl}">
  <meta property="og:image" content="${SITE_URL}/og-image.png">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${title}">
  <meta name="twitter:description" content="${metaDescription}">
  <meta name="twitter:image" content="${SITE_URL}/og-image.png">

  <link rel="preload" href="/tailwind.css?v=${TAILWIND_CSS_VERSION}" as="style">
  <link rel="stylesheet" href="/tailwind.css?v=${TAILWIND_CSS_VERSION}">
  <script src="https://unpkg.com/lucide@latest"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">

  <style>
    /* Custom Scrollbar */
    .custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
    .custom-scrollbar::-webkit-scrollbar-thumb { background: #334155; border-radius: 4px; }
    .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }

    /* Light Mode Overrides */
    body.theme-light {
      background-color: #f8fafc !important;
      color: #0f172a !important;
    }
    body.theme-light header {
      background-color: rgba(255, 255, 255, 0.95) !important;
      border-color: #e2e8f0 !important;
    }
    body.theme-light .legal-card {
      background-color: #ffffff !important;
      border-color: #e2e8f0 !important;
      box-shadow: 0 4px 20px -2px rgba(0, 0, 0, 0.05) !important;
    }
    body.theme-light .legal-section {
      border-color: #f1f5f9 !important;
    }
    body.theme-light .legal-section h2 {
      color: #0f172a !important;
    }
    body.theme-light .legal-section h3 {
      color: #1e293b !important;
    }
    body.theme-light .legal-section p,
    body.theme-light .legal-section li {
      color: #334155 !important;
    }
    body.theme-light .legal-callout {
      background-color: #f0fdf4 !important;
      border-color: #bbf7d0 !important;
      color: #166534 !important;
    }
    body.theme-light .legal-tab-inactive {
      color: #64748b !important;
      background-color: #f1f5f9 !important;
    }
    body.theme-light .legal-tab-inactive:hover {
      color: #0f172a !important;
      background-color: #e2e8f0 !important;
    }
    body.theme-light #theme-btn {
      background-color: #ffffff !important;
      border-color: #cbd5e1 !important;
      color: #0f172a !important;
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05) !important;
    }
    body.theme-light #theme-btn:hover {
      background-color: #f1f5f9 !important;
    }
    body.theme-light footer {
      background-color: #f8fafc !important;
      border-color: #e2e8f0 !important;
    }
    body.theme-light footer a {
      color: #64748b !important;
    }
    body.theme-light footer a:hover {
      color: #0f172a !important;
    }
    body.theme-light footer span.text-white {
      color: #0f172a !important;
    }
  </style>
</head>
<body class="bg-slate-950 text-slate-100 font-sans antialiased selection:bg-brand-500 selection:text-white transition-colors duration-200 min-h-screen flex flex-col">

  <!-- ========================================================================= -->
  <!-- HEADER & NAVIGATION -->
  <!-- ========================================================================= -->
  <header class="sticky top-0 z-50 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
      <!-- Logo & Brand -->
      <a href="/" class="flex items-center gap-2.5 group shrink-0">
        <svg class="size-8 sm:size-9 shrink-0 shadow-lg shadow-brand-500/20 group-hover:scale-105 transition-transform" viewBox="0 0 48 48" fill="none">
          <defs>
            <linearGradient id="leg-logo-g1" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#10b981" />
              <stop offset="50%" stop-color="#059669" />
              <stop offset="100%" stop-color="#047857" />
            </linearGradient>
            <linearGradient id="leg-logo-g2" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="#34d399" />
              <stop offset="100%" stop-color="#38bdf8" />
            </linearGradient>
            <filter id="leg-logo-s" x="-10%" y="-10%" width="130%" height="130%">
              <feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#059669" flood-opacity="0.25" />
            </filter>
          </defs>
          <rect x="2" y="2" width="44" height="44" rx="12" fill="url(#leg-logo-g1)" filter="url(#leg-logo-s)" />
          <rect x="2.75" y="2.75" width="42.5" height="42.5" rx="11.25" stroke="#34d399" stroke-width="1.5" stroke-opacity="0.3" fill="none" />
          <path d="M12 14C12 12.8954 12.8954 12 14 12H30L36 18V34C36 35.1046 35.1046 36 34 36H14C12.8954 36 12 35.1046 12 34V14Z" fill="#064e3b" fill-opacity="0.45" />
          <path d="M15 32V20L20.5 25.5L24 22L27.5 25.5L33 20V32" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
          <circle cx="24" cy="14" r="2.75" fill="url(#leg-logo-g2)" stroke="#ffffff" stroke-width="1.5" />
          <path d="M21 34H27M27 34L25 32M27 34L25 36" stroke="url(#leg-logo-g2)" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        <div class="flex flex-col">
          <div class="flex items-center gap-1.5">
            <span class="font-bold text-base sm:text-lg tracking-tight font-mono text-white">MarkSync</span>
            <span class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-brand-500/10 text-brand-400 border border-brand-500/20">Legal</span>
          </div>
        </div>
      </a>

      <!-- Quick Switcher Tabs -->
      <nav class="flex items-center gap-1.5 bg-slate-900/80 border border-slate-800 p-1 rounded-xl text-xs font-semibold">
        <a href="/terms" class="px-3 py-1.5 rounded-lg transition-all ${
          !isPrivacy
            ? "bg-brand-500 text-slate-950 font-bold shadow-xs"
            : "text-slate-400 hover:text-slate-200 legal-tab-inactive"
        }">Terms of Service</a>
        <a href="/privacy" class="px-3 py-1.5 rounded-lg transition-all ${
          isPrivacy
            ? "bg-brand-500 text-slate-950 font-bold shadow-xs"
            : "text-slate-400 hover:text-slate-200 legal-tab-inactive"
        }">Privacy Policy</a>
      </nav>

      <!-- Right Actions (Theme toggle & Back/User link) -->
      <div class="flex items-center gap-2 sm:gap-3">
        <button id="theme-btn" onclick="toggleTheme()" class="p-2 rounded-xl border border-slate-800 bg-slate-900/80 text-slate-300 hover:text-white hover:bg-slate-800 transition-all flex items-center justify-center" title="Switch Light / Dark Mode">
          <i id="theme-icon" data-lucide="sun" class="size-4 text-amber-400"></i>
        </button>
        <a href="/" class="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-800 bg-slate-900/60 hover:bg-slate-800 text-xs text-slate-300 hover:text-white transition-all">
          <i data-lucide="home" class="size-3.5"></i>
          <span>Home</span>
        </a>
        ${navUserSlot}
      </div>
    </div>
  </header>

  <!-- ========================================================================= -->
  <!-- MAIN LEGAL CONTENT CONTAINER -->
  <!-- ========================================================================= -->
  <main class="flex-1 py-10 sm:py-16">
    <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
      
      <!-- Breadcrumb & Header Title -->
      <div class="mb-8 space-y-3">
        <div class="flex items-center gap-2 text-xs font-medium text-slate-400">
          <a href="/" class="hover:text-brand-400 transition-colors">Home</a>
          <i data-lucide="chevron-right" class="size-3 text-slate-600"></i>
          <span>Legal</span>
          <i data-lucide="chevron-right" class="size-3 text-slate-600"></i>
          <span class="text-brand-400 font-semibold">${pageHeading}</span>
        </div>
        <h1 class="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">${pageHeading}</h1>
        <p class="text-xs sm:text-sm text-slate-400 flex items-center gap-2">
          <i data-lucide="calendar" class="size-3.5 text-brand-400"></i>
          <span>Last revised: <strong>${effectiveDate}</strong></span>
          <span class="text-slate-600">·</span>
          <span>Effective: <strong>${effectiveDate}</strong></span>
        </p>
      </div>

      <!-- Legal Document Card -->
      <article class="legal-card rounded-2xl border border-slate-800/80 bg-slate-900/50 p-6 sm:p-10 text-slate-300 space-y-10 shadow-xl leading-relaxed text-sm">
        
        ${
          isPrivacy
            ? `
        <!-- SUMMARY CALLOUT -->
        <div class="legal-callout rounded-xl border border-brand-500/30 bg-brand-950/20 p-4 sm:p-5 flex gap-3 text-xs sm:text-sm text-brand-200">
          <i data-lucide="shield-check" class="size-5 shrink-0 text-brand-400 mt-0.5"></i>
          <div class="space-y-1">
            <p class="font-bold text-brand-300">Privacy Summary at a Glance</p>
            <p class="leading-relaxed">MarkSync is built on privacy-first collaboration. We collect only what is necessary to authenticate your account (via Google OAuth), sync your Markdown documents across collaborators in real time, and safeguard our services against unauthorized access. We never sell your data or use your private document text for third-party model training.</p>
          </div>
        </div>

        <!-- SECTION 1 -->
        <section class="legal-section space-y-3 border-b border-slate-800/60 pb-8">
          <h2 class="text-xl font-bold text-white flex items-center gap-2">
            <span class="font-mono text-brand-400 text-sm">01.</span>
            <span>Introduction & Scope</span>
          </h2>
          <p>Welcome to <strong>MarkSync</strong> ("we", "us", or "our"), accessible at <strong>marksync.my.id</strong>. MarkSync is a modern, real-time Markdown collaboration platform powered by Cloudflare Workers, Durable Objects, and Yjs CRDT technology.</p>
          <p>This Privacy Policy explains how we collect, store, process, and protect your information when you access or use our website, real-time collaboration services, APIs, and associated web tools (collectively, the "Services"). By accessing or using MarkSync, you acknowledge that you have read and understood this Privacy Policy.</p>
        </section>

        <!-- SECTION 2 -->
        <section class="legal-section space-y-4 border-b border-slate-800/60 pb-8">
          <h2 class="text-xl font-bold text-white flex items-center gap-2">
            <span class="font-mono text-brand-400 text-sm">02.</span>
            <span>Information We Collect</span>
          </h2>
          <p>We collect information in the following categories to deliver reliable and secure collaborative document editing:</p>
          
          <div class="space-y-3 pl-2 sm:pl-4">
            <div>
              <h3 class="font-semibold text-slate-100 flex items-center gap-2 text-sm">
                <i data-lucide="user-check" class="size-4 text-sky-400"></i>
                <span>A. Account & Authentication Information</span>
              </h3>
              <p class="mt-1 text-slate-400">When you sign in using Google OAuth 2.0, we receive your basic Google profile details: your unique user ID, full name, email address, and profile picture avatar. We do not receive, store, or have access to your Google password.</p>
            </div>

            <div>
              <h3 class="font-semibold text-slate-100 flex items-center gap-2 text-sm">
                <i data-lucide="file-text" class="size-4 text-emerald-400"></i>
                <span>B. Documents, Content & Collaboration Data</span>
              </h3>
              <p class="mt-1 text-slate-400">We store the Markdown documents you create or share, including document titles, content snapshots, suggested changes (diffs), inline comment threads, revision histories, and permissions lists (Owner, Editor, Viewer assignments).</p>
            </div>

            <div>
              <h3 class="font-semibold text-slate-100 flex items-center gap-2 text-sm">
                <i data-lucide="activity" class="size-4 text-amber-400"></i>
                <span>C. Technical & Security Logs</span>
              </h3>
              <p class="mt-1 text-slate-400">When you connect to MarkSync, our edge servers receive standard network transmission metadata: client IP address, browser user-agent, referrers, request timestamps, and transient connection tokens. IP addresses are utilized for rate-limiting, DDoS mitigation, and abuse prevention.</p>
            </div>

            <div>
              <h3 class="font-semibold text-slate-100 flex items-center gap-2 text-sm">
                <i data-lucide="cookie" class="size-4 text-purple-400"></i>
                <span>D. Cookies & Local Storage</span>
              </h3>
              <p class="mt-1 text-slate-400">We use an encrypted, HTTP-only session cookie (<code>marksync_session</code>) to maintain your login credentials. We also utilize browser <code>localStorage</code> exclusively to store user interface preferences (such as your chosen Light/Dark theme and editor layout settings). We do not use third-party advertising tracking cookies.</p>
            </div>
          </div>
        </section>

        <!-- SECTION 3 -->
        <section class="legal-section space-y-4 border-b border-slate-800/60 pb-8">
          <h2 class="text-xl font-bold text-white flex items-center gap-2">
            <span class="font-mono text-brand-400 text-sm">03.</span>
            <span>How We Use Your Information</span>
          </h2>
          <p>We process your data strictly for legitimate operational purposes:</p>
          <ul class="list-disc list-inside space-y-1.5 pl-2 text-slate-400">
            <li><strong class="text-slate-200">Real-Time Multiplayer Synchronization:</strong> Transmitting keystrokes, multi-cursor awareness, comments, and suggestions among authorized collaborators in the same document room.</li>
            <li><strong class="text-slate-200">Authentication & Access Governance:</strong> Verifying your identity and enforcing granular document permissions (Owner, Editor, Viewer, or Public access).</li>
            <li><strong class="text-slate-200">Security & Integrity:</strong> Detecting malicious requests, enforcing rate limits, mitigating automated brute-force attempts, and preventing service abuse.</li>
            <li><strong class="text-slate-200">Customer Support:</strong> Responding to user inquiries and providing assistance through our integrated support chat widget.</li>
          </ul>
        </section>

        <!-- SECTION 4 -->
        <section class="legal-section space-y-4 border-b border-slate-800/60 pb-8">
          <h2 class="text-xl font-bold text-white flex items-center gap-2">
            <span class="font-mono text-brand-400 text-sm">04.</span>
            <span>Data Storage, Security & Cloud Architecture</span>
          </h2>
          <p>MarkSync is architected on Cloudflare's global edge cloud infrastructure:</p>
          <ul class="list-disc list-inside space-y-1.5 pl-2 text-slate-400">
            <li><strong class="text-slate-200">Edge Execution:</strong> Server logic executes within Cloudflare Workers isolates with strict sandboxing.</li>
            <li><strong class="text-slate-200">Stateful Real-Time Rooms:</strong> Active document rooms are coordinated via Cloudflare Durable Objects maintaining in-memory CRDT state with transactional disk backups.</li>
            <li><strong class="text-slate-200">Relational Persistence:</strong> Document metadata, permissions, and version records reside in Cloudflare D1 (distributed SQL database).</li>
            <li><strong class="text-slate-200">Encryption in Transit:</strong> All data transmissions between your browser and MarkSync are encrypted using Transport Layer Security (TLS 1.3 / HTTPS) and secure WebSockets (WSS).</li>
          </ul>
        </section>

        <!-- SECTION 5 -->
        <section class="legal-section space-y-4 border-b border-slate-800/60 pb-8">
          <h2 class="text-xl font-bold text-white flex items-center gap-2">
            <span class="font-mono text-brand-400 text-sm">05.</span>
            <span>Third-Party Sub-Processors</span>
          </h2>
          <p>We engage trusted third-party cloud infrastructure providers strictly to support service delivery:</p>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div class="p-3 rounded-xl border border-slate-800 bg-slate-900/80 space-y-1">
              <p class="font-bold text-slate-100 text-xs">Cloudflare, Inc.</p>
              <p class="text-[11px] text-slate-400 leading-snug">Global edge network, Durable Objects, D1 database, DDoS protection and SSL.</p>
            </div>
            <div class="p-3 rounded-xl border border-slate-800 bg-slate-900/80 space-y-1">
              <p class="font-bold text-slate-100 text-xs">Google Identity (OAuth)</p>
              <p class="text-[11px] text-slate-400 leading-snug">Secure third-party single sign-on authentication and basic identity verification.</p>
            </div>
            <div class="p-3 rounded-xl border border-slate-800 bg-slate-900/80 space-y-1">
              <p class="font-bold text-slate-100 text-xs">Tanggap AI</p>
              <p class="text-[11px] text-slate-400 leading-snug">Interactive support chat widget (tanggapi.my.id) for customer inquiries.</p>
            </div>
          </div>
          <p class="text-xs text-slate-400 pt-1">We do not sell, rent, or lease your personal information or document content to data brokers, marketing networks, or advertising exchanges.</p>
        </section>

        <!-- SECTION 6 -->
        <section class="legal-section space-y-4 border-b border-slate-800/60 pb-8">
          <h2 class="text-xl font-bold text-white flex items-center gap-2">
            <span class="font-mono text-brand-400 text-sm">06.</span>
            <span>Data Retention, Export & Deletion</span>
          </h2>
          <p>You retain full control over your content on MarkSync:</p>
          <ul class="list-disc list-inside space-y-1.5 pl-2 text-slate-400">
            <li><strong class="text-slate-200">Export:</strong> You may export any of your documents, including prior snapshot versions, at any time as raw Markdown (<code>.md</code>) or formatted HTML (<code>.html</code>).</li>
            <li><strong class="text-slate-200">Document Deletion:</strong> When a document owner deletes a document, all associated document text, comments, suggestions, and version snapshots are purged from our primary database and active Durable Object storage.</li>
            <li><strong class="text-slate-200">Account Erasure:</strong> To delete your account and associated profile records, please contact us at <a href="mailto:privacy@marksync.my.id" class="text-brand-400 hover:underline">privacy@marksync.my.id</a>.</li>
          </ul>
        </section>

        <!-- SECTION 7 -->
        <section class="legal-section space-y-3 border-b border-slate-800/60 pb-8">
          <h2 class="text-xl font-bold text-white flex items-center gap-2">
            <span class="font-mono text-brand-400 text-sm">07.</span>
            <span>Your Privacy Rights</span>
          </h2>
          <p>Depending on your jurisdiction (such as GDPR in Europe or applicable local privacy laws), you have rights regarding your personal information, including the right to access, rectify, export, or request erasure of your personal data. We are dedicated to upholding these rights without unwarranted delay.</p>
        </section>

        <!-- SECTION 8 -->
        <section class="legal-section space-y-3">
          <h2 class="text-xl font-bold text-white flex items-center gap-2">
            <span class="font-mono text-brand-400 text-sm">08.</span>
            <span>Contact Information</span>
          </h2>
          <p>For any privacy-related questions, concerns, or requests regarding this Privacy Policy, please reach out to our team:</p>
          <div class="p-4 rounded-xl border border-slate-800 bg-slate-900/60 space-y-1 text-xs">
            <p><span class="font-semibold text-slate-300">Email:</span> <a href="mailto:privacy@marksync.my.id" class="text-brand-400 hover:underline">privacy@marksync.my.id</a> or <a href="mailto:support@marksync.my.id" class="text-brand-400 hover:underline">support@marksync.my.id</a></p>
            <p><span class="font-semibold text-slate-300">Website:</span> <a href="https://marksync.my.id" class="text-brand-400 hover:underline">https://marksync.my.id</a></p>
          </div>
        </section>
        `
            : `
        <!-- SUMMARY CALLOUT -->
        <div class="legal-callout rounded-xl border border-brand-500/30 bg-brand-950/20 p-4 sm:p-5 flex gap-3 text-xs sm:text-sm text-brand-200">
          <i data-lucide="scale" class="size-5 shrink-0 text-brand-400 mt-0.5"></i>
          <div class="space-y-1">
            <p class="font-bold text-brand-300">Terms Summary at a Glance</p>
            <p class="leading-relaxed">You own all rights to the Markdown documents and content you create on MarkSync. By using MarkSync, you agree to respect community safety, avoid abusive or malicious activities, and use our collaboration infrastructure in compliance with applicable laws.</p>
          </div>
        </div>

        <!-- SECTION 1 -->
        <section class="legal-section space-y-3 border-b border-slate-800/60 pb-8">
          <h2 class="text-xl font-bold text-white flex items-center gap-2">
            <span class="font-mono text-brand-400 text-sm">01.</span>
            <span>Acceptance of Terms</span>
          </h2>
          <p>These Terms of Service ("Terms") constitute a legally binding agreement between you ("User", "you", or "your") and <strong>MarkSync</strong> ("we", "us", or "our") governing your access to and use of <strong>marksync.my.id</strong> and our collaborative editing services.</p>
          <p>By creating an account, signing in with Google, or accessing any document hosted on MarkSync, you agree to be bound by these Terms. If you do not agree to these Terms, you must immediately discontinue use of the Services.</p>
        </section>

        <!-- SECTION 2 -->
        <section class="legal-section space-y-4 border-b border-slate-800/60 pb-8">
          <h2 class="text-xl font-bold text-white flex items-center gap-2">
            <span class="font-mono text-brand-400 text-sm">02.</span>
            <span>Service Description</span>
          </h2>
          <p>MarkSync provides an edge-native, real-time Markdown editing workspace featuring:</p>
          <ul class="list-disc list-inside space-y-1.5 pl-2 text-slate-400">
            <li><strong class="text-slate-200">Collaborative Editing:</strong> Simultaneous multiplayer editing powered by Conflict-free Replicated Data Types (Yjs CRDTs).</li>
            <li><strong class="text-slate-200">Suggestions & Review:</strong> Git-style track-changes, inline diff comparisons, and review workflows (Accept / Reject / Withdraw).</li>
            <li><strong class="text-slate-200">Inline Comments:</strong> Threaded commenting anchored directly to document text positions.</li>
            <li><strong class="text-slate-200">Version History & Snapshots:</strong> Automated and manual labeled checkpoints with one-click restore capabilities.</li>
            <li><strong class="text-slate-200">Document Export:</strong> Clean exports to Markdown (<code>.md</code>), self-contained styled HTML (<code>.html</code>), and print-ready PDF layouts.</li>
          </ul>
        </section>

        <!-- SECTION 3 -->
        <section class="legal-section space-y-3 border-b border-slate-800/60 pb-8">
          <h2 class="text-xl font-bold text-white flex items-center gap-2">
            <span class="font-mono text-brand-400 text-sm">03.</span>
            <span>User Accounts & Security</span>
          </h2>
          <p>Access to authenticated features requires signing in through Google Identity OAuth. You are responsible for maintaining the security of your Google account credentials and for all activities that occur under your session.</p>
          <p>You agree to notify us immediately if you discover any unauthorized use of your account or security breach relating to MarkSync.</p>
        </section>

        <!-- SECTION 4 -->
        <section class="legal-section space-y-4 border-b border-slate-800/60 pb-8">
          <h2 class="text-xl font-bold text-white flex items-center gap-2">
            <span class="font-mono text-brand-400 text-sm">04.</span>
            <span>Content Ownership & Intellectual Property</span>
          </h2>
          <p><strong class="text-slate-100">You retain 100% ownership of your content.</strong> MarkSync does not claim any intellectual property rights, copyright, or ownership in the Markdown documents, text, images, or files you create or upload to the platform.</p>
          <p>By using MarkSync, you grant us solely the limited, non-exclusive license to transmit, store, synchronize, display, and process your content as strictly necessary to operate the Services and provide real-time collaboration features to you and your chosen collaborators.</p>
        </section>

        <!-- SECTION 5 -->
        <section class="legal-section space-y-4 border-b border-slate-800/60 pb-8">
          <h2 class="text-xl font-bold text-white flex items-center gap-2">
            <span class="font-mono text-brand-400 text-sm">05.</span>
            <span>Sharing, Roles & Public Links</span>
          </h2>
          <p>MarkSync provides permission controls for documents:</p>
          <ul class="list-disc list-inside space-y-1.5 pl-2 text-slate-400">
            <li><strong class="text-slate-200">Owner:</strong> Has full administrative control, including permission management, document deletion, and version restoration.</li>
            <li><strong class="text-slate-200">Editor:</strong> Authorized to propose changes, make suggestions, add comments, and edit content according to document mode policies.</li>
            <li><strong class="text-slate-200">Viewer:</strong> Granted read-only inspection access with commenting permissions.</li>
            <li><strong class="text-slate-200">Public Link Access:</strong> If you explicitly mark a document as public, anyone with the link can view the document in read-only mode without signing in. You are solely responsible for ensuring public documents do not contain confidential or sensitive personal data.</li>
          </ul>
        </section>

        <!-- SECTION 6 -->
        <section class="legal-section space-y-3 border-b border-slate-800/60 pb-8">
          <h2 class="text-xl font-bold text-white flex items-center gap-2">
            <span class="font-mono text-brand-400 text-sm">06.</span>
            <span>Acceptable Use Policy</span>
          </h2>
          <p>You agree not to misuse MarkSync. Specifically, you may not:</p>
          <ul class="list-disc list-inside space-y-1.5 pl-2 text-slate-400">
            <li>Upload or publish unlawful, defamatory, harassing, or fraudulent content.</li>
            <li>Distribute malware, ransomware, phishing scripts, or harmful code via Markdown links or embedded HTML.</li>
            <li>Attempt to probe, scan, or breach our edge security, rate limit controls, or sandboxing mechanisms.</li>
            <li>Interfere with or overburden real-time WebSocket connections or Durable Object servers through denial-of-service (DDoS) tactics or automated bots.</li>
            <li>Reverse-engineer or exploit non-public APIs without authorization.</li>
          </ul>
        </section>

        <!-- SECTION 7 -->
        <section class="legal-section space-y-3 border-b border-slate-800/60 pb-8">
          <h2 class="text-xl font-bold text-white flex items-center gap-2">
            <span class="font-mono text-brand-400 text-sm">07.</span>
            <span>Service Availability & Modifications</span>
          </h2>
          <p>While we strive for 99.9% uptime, MarkSync is provided on an <strong>"AS IS"</strong> and <strong>"AS AVAILABLE"</strong> basis. We reserve the right to modify, upgrade, suspend, or discontinue parts of the Services at any time to improve system performance or security.</p>
          <p>We recommend regularly utilizing our Markdown and HTML export features to maintain local backups of critical documentation.</p>
        </section>

        <!-- SECTION 8 -->
        <section class="legal-section space-y-3 border-b border-slate-800/60 pb-8">
          <h2 class="text-xl font-bold text-white flex items-center gap-2">
            <span class="font-mono text-brand-400 text-sm">08.</span>
            <span>Disclaimers & Limitation of Liability</span>
          </h2>
          <p class="uppercase text-xs tracking-wider text-slate-400 font-mono">Disclaimer of Warranties</p>
          <p>To the maximum extent permitted by applicable law, MarkSync and its creators disclaim all warranties, whether express or implied, including warranties of merchantability, fitness for a particular purpose, and non-infringement.</p>
          <p class="uppercase text-xs tracking-wider text-slate-400 font-mono pt-2">Limitation of Liability</p>
          <p>In no event shall MarkSync, its operators, or affiliates be liable for any indirect, incidental, special, consequential, or punitive damages (including loss of data, profits, or goodwill) arising out of or connected with your use of the Services.</p>
        </section>

        <!-- SECTION 9 -->
        <section class="legal-section space-y-3">
          <h2 class="text-xl font-bold text-white flex items-center gap-2">
            <span class="font-mono text-brand-400 text-sm">09.</span>
            <span>Contact & Inquiries</span>
          </h2>
          <p>If you have any questions or feedback regarding these Terms of Service, please contact us:</p>
          <div class="p-4 rounded-xl border border-slate-800 bg-slate-900/60 space-y-1 text-xs">
            <p><span class="font-semibold text-slate-300">Email:</span> <a href="mailto:support@marksync.my.id" class="text-brand-400 hover:underline">support@marksync.my.id</a></p>
            <p><span class="font-semibold text-slate-300">Website:</span> <a href="https://marksync.my.id" class="text-brand-400 hover:underline">https://marksync.my.id</a></p>
          </div>
        </section>
        `
        }

      </article>

      <!-- Back to top and quick links -->
      <div class="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
        <a href="/" class="inline-flex items-center gap-1.5 hover:text-brand-400 transition-colors">
          <i data-lucide="arrow-left" class="size-3.5"></i>
          <span>Back to MarkSync Home</span>
        </a>
        <div class="flex items-center gap-4">
          <a href="/terms" class="hover:text-slate-300 transition-colors ${!isPrivacy ? "text-brand-400 font-semibold" : ""}">Terms of Service</a>
          <span>·</span>
          <a href="/privacy" class="hover:text-slate-300 transition-colors ${isPrivacy ? "text-brand-400 font-semibold" : ""}">Privacy Policy</a>
          <span>·</span>
          <a href="mailto:support@marksync.my.id" class="hover:text-slate-300 transition-colors">Support</a>
        </div>
      </div>

    </div>
  </main>

  <!-- ========================================================================= -->
  <!-- FOOTER -->
  <!-- ========================================================================= -->
  <footer class="border-t border-slate-900 bg-slate-950 py-8 text-xs text-slate-500 mt-auto">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
      <div class="flex items-center gap-2">
        <span class="font-mono font-bold text-white"># MarkSync.md</span>
        <span>— Real-time Markdown Collaboration Platform</span>
      </div>
      <div class="flex flex-wrap items-center justify-center gap-6">
        <a href="/" class="hover:text-slate-300 transition-colors">Home</a>
        <a href="${isLoggedIn ? "/app" : "/auth/google"}" class="hover:text-slate-300 transition-colors">Workspace</a>
        <a href="/terms" class="hover:text-slate-300 transition-colors">Terms of Service</a>
        <a href="/privacy" class="hover:text-slate-300 transition-colors">Privacy Policy</a>
      </div>
    </div>
  </footer>

  <script>
    lucide.createIcons();

    function updateThemeBtnIcon(isLight) {
      const btn = document.getElementById('theme-btn');
      if (btn) {
        btn.innerHTML = isLight
          ? '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="size-4 text-indigo-500"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>'
          : '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="size-4 text-amber-400"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>';
      }
    }

    function toggleTheme() {
      const isLight = document.body.classList.toggle('theme-light');
      localStorage.setItem('marksync_theme', isLight ? 'light' : 'dark');
      updateThemeBtnIcon(isLight);
    }

    (function initTheme() {
      const saved = localStorage.getItem('marksync_theme');
      if (saved === 'light') {
        document.body.classList.add('theme-light');
        updateThemeBtnIcon(true);
      }
    })();
  </script>
  <!-- Tanggap AI Support Widget -->
  <script
    src="https://tanggapi.my.id/widget.js"
    data-organization-id="org_ed23e8c8451b492f88c9"
    defer
  ></script>
</body>
</html>`;
}
