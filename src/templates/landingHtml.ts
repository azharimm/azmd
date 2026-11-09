import type { UserSession } from "../utils/auth.js";

export function renderLandingHtml(user?: UserSession | null): string {
  const isLoggedIn = !!user;
  const userName = user?.name || "Collaborator";
  const userEmail = user?.email || "collab@marksync.md";
  const userAvatar = user?.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=80&h=80&q=80";

  // Desktop user action button in header
  const desktopUserSlot = isLoggedIn
    ? `<div class="flex items-center gap-2 pl-2 border-l border-slate-800">
        <a href="/app" class="flex items-center gap-2 group" title="${userName} (${userEmail})">
          <img src="${userAvatar}" alt="${userName}" class="size-8 rounded-full object-cover border border-brand-500/50 group-hover:ring-2 group-hover:ring-brand-400 transition-all">
          <span class="text-xs font-bold text-white hidden lg:inline max-w-[120px] truncate">${userName}</span>
        </a>
        <a href="/auth/logout" class="p-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors" title="Log Out">
          <i data-lucide="log-out" class="size-4"></i>
        </a>
      </div>`
    : `<a href="/auth/google" class="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs font-semibold text-slate-200 hover:text-white hover:border-slate-700 transition-all">
        <span>Sign In</span>
      </a>`;

  // Mobile user / CTA slot inside mobile drawer
  const mobileDrawerUserSlot = isLoggedIn
    ? `<div class="pt-3 border-t border-slate-800/80 space-y-3">
        <div class="flex items-center gap-2.5 px-1 py-1">
          <img src="${userAvatar}" alt="${userName}" class="size-9 rounded-full object-cover border border-brand-500/50">
          <div class="min-w-0 flex-1">
            <p class="text-xs font-bold text-white truncate">${userName}</p>
            <p class="text-[11px] text-slate-400 truncate">${userEmail}</p>
          </div>
        </div>
        <a href="/app" class="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-brand-500 hover:bg-brand-600 font-bold text-slate-950 text-sm transition-all shadow-lg shadow-brand-500/25">
          <i data-lucide="layout-dashboard" class="size-4"></i>
          <span>Open Workspace</span>
        </a>
        <a href="/auth/logout" class="w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-slate-900 hover:bg-rose-950/40 text-rose-400 text-xs font-semibold transition-colors border border-slate-800">
          <i data-lucide="log-out" class="size-3.5"></i>
          <span>Sign Out</span>
        </a>
      </div>`
    : `<div class="pt-3 border-t border-slate-800/80">
        <a href="/auth/google" class="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-brand-500 hover:bg-brand-600 font-bold text-slate-950 text-sm transition-all shadow-lg shadow-brand-500/25">
          <i data-lucide="pen-tool" class="size-4"></i>
          <span>Start Collaborating (Free)</span>
        </a>
      </div>`;

  const heroCtaUrl = isLoggedIn ? "/app" : "/auth/google";
  const heroCtaLabel = isLoggedIn ? "Open Workspace" : "Start Collaborating (Free)";
  const heroCtaIcon = isLoggedIn ? "layout-dashboard" : "pen-tool";

  return `<!DOCTYPE html>
<html lang="en" class="scroll-smooth">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>MarkSync — Real-Time Markdown Collaboration with Suggestions & Version History</title>
  <meta name="description" content="MarkSync is a real-time Markdown workspace with live multiplayer editing, Git-style suggestions, inline comments, version history, and one-click export.">
  <meta name="keywords" content="Markdown editor, real-time collaboration, suggestions, version history, document review, Yjs, Cloudflare Workers">
  <meta name="author" content="MarkSync">
  <meta name="robots" content="index, follow">
  <meta name="theme-color" content="#10b981">
  <link rel="canonical" href="https://marksync-id.azhari-marzan.workers.dev/">
  <link rel="icon" type="image/svg+xml" href="/marksync-logo.svg">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="MarkSync">
  <meta property="og:title" content="MarkSync — Real-Time Markdown Collaboration">
  <meta property="og:description" content="Live multiplayer editing, Git-style suggestions, inline comments, version history, and export in one Markdown workspace.">
  <meta property="og:url" content="https://marksync-id.azhari-marzan.workers.dev/">
  <meta property="og:image" content="https://marksync-id.azhari-marzan.workers.dev/og-image.svg">
  <meta property="og:image:type" content="image/svg+xml">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="MarkSync — Real-Time Markdown Collaboration">
  <meta name="twitter:description" content="Live multiplayer editing, Git-style suggestions, inline comments, version history, and export in one Markdown workspace.">
  <meta name="twitter:image" content="https://marksync-id.azhari-marzan.workers.dev/og-image.svg">
  <script type="application/ld+json">{"@context":"https://schema.org","@type":"SoftwareApplication","name":"MarkSync","applicationCategory":"BusinessApplication","operatingSystem":"Web","url":"https://marksync-id.azhari-marzan.workers.dev/","description":"Real-time Markdown workspace with Git-style suggestions, inline comments, version history, and export.","offers":{"@type":"Offer","price":"0","priceCurrency":"USD"}}</script>
  <script src="https://cdn.tailwindcss.com"></script>
  <script src="https://unpkg.com/lucide@latest"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">
  <script>
    tailwind.config = {
      theme: {
        extend: {
          fontFamily: {
            sans: ['Plus Jakarta Sans', 'sans-serif'],
            mono: ['JetBrains Mono', 'monospace'],
          },
          colors: {
            brand: {
              50: '#f0fdf4',
              100: '#dcfce7',
              500: '#10b981',
              600: '#059669',
              700: '#047857',
              800: '#065f46',
              900: '#064e3b',
            }
          }
        }
      }
    }
  </script>
  <style>
    .custom-scrollbar::-webkit-scrollbar { width: 5px; height: 5px; }
    .custom-scrollbar::-webkit-scrollbar-thumb { background: #334155; border-radius: 4px; }
    .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }

    /* LIGHT THEME OVERRIDES FOR LANDING */
    body.theme-light {
      background-color: #f8fafc !important;
      color: #0f172a !important;
    }
    body.theme-light header {
      background-color: rgba(255, 255, 255, 0.95) !important;
      border-color: #e2e8f0 !important;
    }
    body.theme-light #mobile-nav-menu {
      background-color: rgba(255, 255, 255, 0.98) !important;
      border-color: #e2e8f0 !important;
    }
    body.theme-light #mobile-nav-menu a {
      color: #334155 !important;
      border-color: #f1f5f9 !important;
    }
    body.theme-light #mobile-nav-menu a:hover {
      color: #0f172a !important;
    }
    body.theme-light #mobile-menu-btn {
      background-color: #ffffff !important;
      border-color: #cbd5e1 !important;
      color: #0f172a !important;
    }
    body.theme-light .text-white {
      color: #0f172a !important;
    }
    body.theme-light .text-slate-100 {
      color: #0f172a !important;
    }
    body.theme-light .text-slate-200 {
      color: #1e293b !important;
    }
    body.theme-light .text-slate-300 {
      color: #334155 !important;
    }
    body.theme-light .text-slate-400 {
      color: #64748b !important;
    }
    body.theme-light .bg-slate-950 {
      background-color: #ffffff !important;
    }
    body.theme-light .bg-slate-900,
    body.theme-light .bg-slate-900\\/50,
    body.theme-light .bg-slate-900\\/80,
    body.theme-light .bg-slate-900\\/40 {
      background-color: #f8fafc !important;
    }
    body.theme-light .border-slate-800,
    body.theme-light .border-slate-800\\/80,
    body.theme-light .border-slate-800\\/60,
    body.theme-light .border-slate-900 {
      border-color: #e2e8f0 !important;
    }
    body.theme-light .divide-slate-800\\/60 > :not([hidden]) ~ :not([hidden]) {
      border-color: #e2e8f0 !important;
    }
    body.theme-light footer {
      background-color: #f8fafc !important;
      border-color: #e2e8f0 !important;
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
    body.theme-light .custom-scrollbar::-webkit-scrollbar-thumb {
      background: #cbd5e1;
    }
  </style>
</head>
<body class="bg-slate-950 text-slate-100 font-sans antialiased selection:bg-brand-500 selection:text-white transition-colors duration-200 overflow-x-hidden">

  <!-- ========================================================================= -->
  <!-- NAVBAR -->
  <!-- ========================================================================= -->
  <header class="sticky top-0 z-50 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
      <!-- Logo -->
      <a href="/" class="flex items-center gap-2.5 group shrink-0">
        <svg class="size-8 sm:size-9 shrink-0 shadow-lg shadow-brand-500/20 group-hover:scale-105 transition-transform" viewBox="0 0 48 48" fill="none">
          <defs>
            <linearGradient id="land-logo-g1" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#10b981" />
              <stop offset="100%" stop-color="#047857" />
            </linearGradient>
            <linearGradient id="land-logo-g2" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="#34d399" />
              <stop offset="100%" stop-color="#38bdf8" />
            </linearGradient>
          </defs>
          <rect x="2" y="2" width="44" height="44" rx="12" fill="url(#land-logo-g1)" />
          <path d="M12 14C12 12.8954 12.8954 12 14 12H30L36 18V34C36 35.1046 35.1046 36 34 36H14C12.8954 36 12 35.1046 12 34V14Z" fill="#064e3b" fill-opacity="0.45" />
          <path d="M15 32V20L20.5 25.5L24 22L27.5 25.5L33 20V32" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
          <circle cx="24" cy="14" r="2.75" fill="url(#land-logo-g2)" stroke="#ffffff" stroke-width="1.5" />
          <path d="M21 34H27M27 34L25 32M27 34L25 36" stroke="url(#land-logo-g2)" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        <div class="flex flex-col">
          <span class="text-base sm:text-lg font-extrabold tracking-tight text-white flex items-center gap-1.5">
            MarkSync<span class="text-brand-500 font-mono text-xs sm:text-sm">.md</span>
          </span>
          <span class="text-[9px] sm:text-[10px] text-slate-400 font-medium -mt-1 tracking-wider uppercase">Live MD Collab</span>
        </div>
      </a>

      <!-- Desktop Nav -->
      <nav class="hidden md:flex items-center gap-8 text-sm font-medium text-slate-300">
        <a href="#features" class="hover:text-white transition-colors">Features</a>
        <a href="#collaboration" class="hover:text-white transition-colors">Multiplayer</a>
        <a href="#git-suggestions" class="hover:text-white transition-colors">Suggestions & Diff</a>
        <a href="#sharing" class="hover:text-white transition-colors">Permissions</a>
      </nav>

      <!-- Right Actions -->
      <div class="flex items-center gap-2 sm:gap-3">
        <!-- Theme Switcher -->
        <button id="theme-btn" onclick="toggleTheme()" class="p-2 sm:p-2.5 rounded-xl border border-slate-800 bg-slate-900/80 text-slate-300 hover:text-white hover:bg-slate-800 transition-all flex items-center justify-center" title="Switch Light / Dark Mode">
          <i id="theme-icon" data-lucide="sun" class="size-4 text-amber-400"></i>
        </button>

        <!-- Desktop User / Login Slot -->
        <div id="header-user-slot" class="flex items-center gap-2">
          ${desktopUserSlot}
        </div>

        <!-- Mobile Hamburger Toggle Button -->
        <button id="mobile-menu-btn" onclick="toggleMobileMenu()" class="p-2 rounded-xl border border-slate-800 bg-slate-900/80 text-slate-300 hover:text-white md:hidden transition-colors flex items-center justify-center" title="Toggle Navigation Menu">
          <i id="mobile-menu-icon" data-lucide="menu" class="size-5"></i>
        </button>
      </div>
    </div>

    <!-- Mobile Navigation Drawer -->
    <div id="mobile-nav-menu" class="hidden md:hidden border-b border-slate-800 bg-slate-950/95 backdrop-blur-xl px-4 py-5 space-y-3 transition-all">
      <a href="#features" onclick="toggleMobileMenu(false)" class="block text-sm font-medium text-slate-300 hover:text-white py-2 border-b border-slate-900">Features</a>
      <a href="#collaboration" onclick="toggleMobileMenu(false)" class="block text-sm font-medium text-slate-300 hover:text-white py-2 border-b border-slate-900">Multiplayer</a>
      <a href="#git-suggestions" onclick="toggleMobileMenu(false)" class="block text-sm font-medium text-slate-300 hover:text-white py-2 border-b border-slate-900">Suggestions & Diff</a>
      <a href="#sharing" onclick="toggleMobileMenu(false)" class="block text-sm font-medium text-slate-300 hover:text-white py-2 border-b border-slate-900">Permissions</a>
      ${mobileDrawerUserSlot}
    </div>
  </header>

  <!-- ========================================================================= -->
  <!-- HERO SECTION -->
  <!-- ========================================================================= -->
  <section class="relative min-h-[calc(100vh-4rem)] flex flex-col justify-center py-12 sm:py-16 overflow-hidden">
    <!-- Gradient background orbs -->
    <div class="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 size-[350px] sm:size-[600px] bg-brand-500/10 rounded-full blur-3xl pointer-events-none"></div>
    <div class="absolute top-1/3 left-1/4 size-[250px] sm:size-[400px] bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>

    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative w-full my-auto">
      <div class="text-center max-w-3xl mx-auto space-y-5 sm:space-y-6">
        
        <!-- Live status pill -->
        <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-brand-500/30 bg-brand-500/10 text-brand-400 text-[11px] sm:text-xs font-semibold backdrop-blur-sm">
          <span class="size-2 rounded-full bg-brand-400 animate-ping"></span>
          <span>Real-Time Multiplayer Collaboration</span>
        </div>

        <h1 class="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.2] px-1">
          Where pure Markdown meets <span class="text-brand-400 font-extrabold">frictionless collaboration.</span>
        </h1>

        <p class="text-sm sm:text-lg text-slate-300 font-normal leading-relaxed px-2">
          Create, edit, and review <code class="text-brand-400 font-mono font-semibold bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800">.md</code> documents with your team in real time. Live cursors, Git-style suggestions, paragraph comments, version history, and one-click export.
        </p>

        <!-- CTA Buttons -->
        <div class="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2 px-4 sm:px-0">
          <a href="${heroCtaUrl}" class="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-slate-950 font-bold text-sm transition-all shadow-lg shadow-brand-500/25 hover:scale-[1.02]">
            <i data-lucide="${heroCtaIcon}" class="size-4"></i>
            <span>${heroCtaLabel}</span>
          </a>
        </div>

        <!-- Social Proof Stats -->
        <div class="pt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-6 text-xs text-slate-400 border-t border-slate-800/60 max-w-xl mx-auto">
          <div class="flex items-center justify-center gap-2">
            <i data-lucide="users" class="size-4 text-brand-400"></i>
            <span>Sub-15ms CRDT Multiplayer</span>
          </div>
          <div class="flex items-center justify-center gap-2">
            <i data-lucide="git-branch" class="size-4 text-indigo-400"></i>
            <span>Diffs & Suggestion Mode</span>
          </div>
          <div class="flex items-center justify-center gap-2">
            <i data-lucide="lock" class="size-4 text-amber-400"></i>
            <span>3-Tier Link Permissions</span>
          </div>
        </div>
      </div>

    </div>
  </section>

  <!-- ========================================================================= -->
  <!-- FEATURES SECTION -->
  <!-- ========================================================================= -->
  <section id="features" class="py-16 sm:py-20 border-t border-slate-900 bg-slate-950 relative">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      
      <div class="text-center max-w-2xl mx-auto mb-12 sm:mb-16 space-y-3">
        <span class="text-xs font-bold uppercase tracking-wider text-brand-400">Built for Modern Tech Teams</span>
        <h2 class="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">Everything you need for seamless Markdown teamwork.</h2>
        <p class="text-xs sm:text-sm text-slate-400">Zero clunky setups. Login with your Google account, share a link, and start writing together in seconds.</p>
      </div>

      <!-- Feature Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        
        <!-- Feature 1: Real-Time Multiplayer -->
        <div id="collaboration" class="p-5 sm:p-6 rounded-2xl border border-slate-800 bg-slate-900/50 hover:border-brand-500/40 transition-all group">
          <div class="size-10 sm:size-11 rounded-xl bg-brand-500/10 text-brand-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <i data-lucide="users-round" class="size-5"></i>
          </div>
          <h3 class="text-base font-bold text-white mb-2">Real-Time Collaboration</h3>
          <p class="text-xs text-slate-400 leading-relaxed">
            Multi-cursor editing with sub-15ms sync. See who is currently viewing, which line each collaborator is editing, and prevent merge conflicts instantly.
          </p>
        </div>

        <!-- Feature 2: Suggestion & Diff Mode -->
        <div id="git-suggestions" class="p-5 sm:p-6 rounded-2xl border border-slate-800 bg-slate-900/50 hover:border-brand-500/40 transition-all group">
          <div class="size-10 sm:size-11 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <i data-lucide="git-pull-request" class="size-5"></i>
          </div>
          <h3 class="text-base font-bold text-white mb-2">Suggestions Mode & Diffs</h3>
          <p class="text-xs text-slate-400 leading-relaxed">
            Propose changes without overwriting the master document. View line-by-line colored diffs, discuss with author, and accept or reject with a single click.
          </p>
        </div>

        <!-- Feature 3: Granular Link Permissions -->
        <div id="sharing" class="p-5 sm:p-6 rounded-2xl border border-slate-800 bg-slate-900/50 hover:border-brand-500/40 transition-all group">
          <div class="size-10 sm:size-11 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <i data-lucide="shield-alert" class="size-5"></i>
          </div>
          <h3 class="text-base font-bold text-white mb-2">Flexible Link Visibility</h3>
          <p class="text-xs text-slate-400 leading-relaxed">
            Choose between <strong>No Access (Default)</strong>, <strong>Viewer (Read-only)</strong>, or <strong>Editor</strong>. Or invite specific teammates by email address.
          </p>
        </div>

        <!-- Feature 4: Full Revision History -->
        <div class="p-5 sm:p-6 rounded-2xl border border-slate-800 bg-slate-900/50 hover:border-brand-500/40 transition-all group">
          <div class="size-10 sm:size-11 rounded-xl bg-teal-500/10 text-teal-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <i data-lucide="history" class="size-5"></i>
          </div>
          <h3 class="text-base font-bold text-white mb-2">Deep Version History</h3>
          <p class="text-xs text-slate-400 leading-relaxed">
            Every keystroke and save point is archived. Travel back to any historical timestamp, see who modified each sentence, and restore earlier revisions effortlessly.
          </p>
        </div>

        <!-- Feature 5: Comments & Feedback Threads -->
        <div class="p-5 sm:p-6 rounded-2xl border border-slate-800 bg-slate-900/50 hover:border-brand-500/40 transition-all group">
          <div class="size-10 sm:size-11 rounded-xl bg-rose-500/10 text-rose-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <i data-lucide="message-square-quote" class="size-5"></i>
          </div>
          <h3 class="text-base font-bold text-white mb-2">Contextual Feedback</h3>
          <p class="text-xs text-slate-400 leading-relaxed">
            Highlight any markdown paragraph, code snippet, or table row to start a feedback thread. Mention teammates, react with emoji, and resolve when done.
          </p>
        </div>

        <!-- Feature 6: Google OAuth & Pure Markdown -->
        <div class="p-5 sm:p-6 rounded-2xl border border-slate-800 bg-slate-900/50 hover:border-brand-500/40 transition-all group">
          <div class="size-10 sm:size-11 rounded-xl bg-sky-500/10 text-sky-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <i data-lucide="key-round" class="size-5"></i>
          </div>
          <h3 class="text-base font-bold text-white mb-2">Google Login & Pure .md Export</h3>
          <p class="text-xs text-slate-400 leading-relaxed">
            Frictionless sign-in with Google. Export your documents as clean raw <code class="font-mono text-brand-400">.md</code>, PDF, or HTML without vendor lock-in.
          </p>
        </div>

      </div>
    </div>
  </section>

  <!-- ========================================================================= -->
  <!-- COMPARISON SECTION -->
  <!-- ========================================================================= -->
  <section class="py-14 sm:py-16 border-t border-slate-900 bg-slate-900/40">
    <div class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="text-center max-w-xl mx-auto mb-8 sm:mb-10">
        <h3 class="text-xl sm:text-2xl font-bold text-white">Why developers & writers choose MarkSync</h3>
        <p class="text-xs text-slate-400 mt-2">The speed of Google Docs combined with the clean sanctity of Markdown files.</p>
      </div>

      <p class="text-[11px] text-slate-400 md:hidden mb-2 text-center flex items-center justify-center gap-1">
        <span>Swipe horizontally to compare</span>
        <i data-lucide="arrow-right" class="size-3"></i>
      </p>

      <div class="overflow-x-auto custom-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
        <table class="w-full min-w-[540px] text-xs text-left border-collapse">
          <thead>
            <tr class="border-b border-slate-800 text-slate-400">
              <th class="py-3 px-4 font-semibold">Feature Capability</th>
              <th class="py-3 px-4 font-bold text-brand-400 bg-brand-500/10 rounded-t-lg">MarkSync.md</th>
              <th class="py-3 px-4 font-semibold">Google Docs</th>
              <th class="py-3 px-4 font-semibold">Notion</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-800/60 text-slate-300">
            <tr>
              <td class="py-3 px-4 font-medium">Pure .md files (No lock-in)</td>
              <td class="py-3 px-4 font-bold text-brand-400 bg-brand-500/5">✓ Pure Markdown</td>
              <td class="py-3 px-4 text-slate-500">— Proprietary</td>
              <td class="py-3 px-4 text-slate-500">— Block DB</td>
            </tr>
            <tr>
              <td class="py-3 px-4 font-medium">Live multi-cursor editing</td>
              <td class="py-3 px-4 font-bold text-brand-400 bg-brand-500/5">✓ Real-time CRDT</td>
              <td class="py-3 px-4 text-slate-300">✓ Real-time</td>
              <td class="py-3 px-4 text-slate-400">Limited/Delayed</td>
            </tr>
            <tr>
              <td class="py-3 px-4 font-medium">Suggestion Mode with Diff view</td>
              <td class="py-3 px-4 font-bold text-brand-400 bg-brand-500/5">✓ Git-style Line Diff</td>
              <td class="py-3 px-4 text-slate-300">✓ Suggesting</td>
              <td class="py-3 px-4 text-slate-500">— No Diff Mode</td>
            </tr>
            <tr>
              <td class="py-3 px-4 font-medium">Granular Link Visibility (No Access by default)</td>
              <td class="py-3 px-4 font-bold text-brand-400 bg-brand-500/5">✓ 3-tier Link Control</td>
              <td class="py-3 px-4 text-slate-300">✓ Yes</td>
              <td class="py-3 px-4 text-slate-300">✓ Yes</td>
            </tr>
            <tr>
              <td class="py-3 px-4 font-medium">Code blocks & Syntax highlighting</td>
              <td class="py-3 px-4 font-bold text-brand-400 bg-brand-500/5">✓ 80+ Languages</td>
              <td class="py-3 px-4 text-slate-500">— Poor formatting</td>
              <td class="py-3 px-4 text-slate-300">✓ Good</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>

  <!-- ========================================================================= -->
  <!-- CTA SECTION -->
  <!-- ========================================================================= -->
  <section class="py-16 sm:py-20 border-t border-slate-900 bg-slate-950 relative overflow-hidden">
    <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5 sm:space-y-6">
      
      <div class="size-12 sm:size-14 mx-auto">
        <svg class="size-12 sm:size-14 shadow-2xl shadow-brand-500/25" viewBox="0 0 48 48" fill="none">
          <defs>
            <linearGradient id="cta-logo-g1" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#10b981" />
              <stop offset="100%" stop-color="#047857" />
            </linearGradient>
            <linearGradient id="cta-logo-g2" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="#34d399" />
              <stop offset="100%" stop-color="#38bdf8" />
            </linearGradient>
          </defs>
          <rect x="2" y="2" width="44" height="44" rx="12" fill="url(#cta-logo-g1)" />
          <path d="M12 14C12 12.8954 12.8954 12 14 12H30L36 18V34C36 35.1046 35.1046 36 34 36H14C12.8954 36 12 35.1046 12 34V14Z" fill="#064e3b" fill-opacity="0.45" />
          <path d="M15 32V20L20.5 25.5L24 22L27.5 25.5L33 20V32" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
          <circle cx="24" cy="14" r="2.75" fill="url(#cta-logo-g2)" stroke="#ffffff" stroke-width="1.5" />
          <path d="M21 34H27M27 34L25 32M27 34L25 36" stroke="url(#cta-logo-g2)" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </div>

      <h2 class="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
        Ready to collaborate on Markdown without friction?
      </h2>

      <p class="text-xs sm:text-base text-slate-300 max-w-xl mx-auto">
        Join engineering teams, writers, and technical product managers who draft RFCs, READMEs, and technical docs on MarkSync.
      </p>

      <div class="pt-2 px-4 sm:px-0">
        <a href="${heroCtaUrl}" class="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-slate-950 font-extrabold text-sm hover:scale-105 active:scale-95 transition-all shadow-xl shadow-brand-500/25">
          <span>${heroCtaLabel}</span>
          <i data-lucide="arrow-right" class="size-4"></i>
        </a>
      </div>

      <p class="text-[11px] text-slate-500">No credit card required</p>
    </div>
  </section>

  <!-- ========================================================================= -->
  <!-- FOOTER -->
  <!-- ========================================================================= -->
  <footer class="border-t border-slate-900 bg-slate-950 py-8 text-xs text-slate-500">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
      <div class="flex items-center gap-2">
        <span class="font-mono font-bold text-white"># MarkSync.md</span>
        <span>— Real-time Markdown Collaboration Platform</span>
      </div>
      <div class="flex flex-wrap items-center justify-center gap-6">
        <a href="${heroCtaUrl}" class="hover:text-slate-300 transition-colors">Workspace</a>
        <a href="#features" class="hover:text-slate-300 transition-colors">Features</a>
        <a href="#sharing" class="hover:text-slate-300 transition-colors">Security & Permissions</a>
      </div>
    </div>
  </footer>

  <script>
    lucide.createIcons();

    function toggleMobileMenu(force) {
      const menu = document.getElementById('mobile-nav-menu');
      const icon = document.getElementById('mobile-menu-icon');
      if (!menu) return;
      const isOpen = typeof force === 'boolean' ? !force : !menu.classList.contains('hidden');
      const btn = document.getElementById('mobile-menu-btn');
      if (isOpen) {
        menu.classList.add('hidden');
        if (btn) btn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="size-4.5"><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/></svg>';
      } else {
        menu.classList.remove('hidden');
        if (btn) btn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="size-4.5"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
      }
    }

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

    // Auto load theme
    (function initTheme() {
      const saved = localStorage.getItem('marksync_theme');
      if (saved === 'light') {
        document.body.classList.add('theme-light');
        updateThemeBtnIcon(true);
      }
    })();
  </script>
</body>
</html>`;
}
