import type { UserSession } from "../utils/auth.js";
import {
  DESIGN_COMPONENTS_CSS,
  DESIGN_CORE_JS,
  DESIGN_FONTS_HTML,
  DESIGN_ICONS_SPRITE,
  DESIGN_TOKENS_CSS,
  MARKSYNC_LOGO_SVG,
  THEME_BOOT_SCRIPT,
  escapeHtml,
} from "./designSystem.js";

const SITE_URL = "https://marksync.my.id";

export type LegalPageType = "privacy" | "terms";

const LEGAL_CSS = `
.wrap{max-width:1240px;margin:0 auto;padding:0 32px}
.legal-wrap{max-width:880px;margin:0 auto;padding:0 24px}
@media (max-width:640px){.wrap,.legal-wrap{padding:0 18px}}
body{min-height:100vh;display:flex;flex-direction:column}
main{flex:1;padding:44px 0 64px}

/* ---------- subtle background ---------- */
.bg-fx{position:fixed;inset:0;z-index:-1;pointer-events:none;overflow:hidden}
.bg-grid{position:absolute;inset:-2px;background-image:linear-gradient(var(--grid-line) 1px,transparent 1px),linear-gradient(90deg,var(--grid-line) 1px,transparent 1px);background-size:56px 56px;-webkit-mask-image:radial-gradient(ellipse 80% 55% at 50% 0%,#000 30%,transparent 75%);mask-image:radial-gradient(ellipse 80% 55% at 50% 0%,#000 30%,transparent 75%)}
.orb{position:absolute;border-radius:50%;filter:blur(90px);opacity:.4}
.o1{width:500px;height:500px;left:-140px;top:-180px;background:radial-gradient(circle,rgba(16,185,129,.35),transparent 65%)}
.o2{width:460px;height:460px;right:-160px;top:60px;background:radial-gradient(circle,rgba(99,102,241,.22),transparent 65%)}
html[data-theme="light"] .orb{opacity:.25}

/* ---------- header ---------- */
.nav{position:sticky;top:0;z-index:50;background:var(--glass);backdrop-filter:blur(14px) saturate(1.4);-webkit-backdrop-filter:blur(14px) saturate(1.4);border-bottom:1px solid var(--border)}
.nav-in{height:68px;display:flex;align-items:center;justify-content:space-between;gap:16px}
.legal-tabs{display:inline-flex;align-items:center;gap:4px;padding:4px;border-radius:99px;border:1px solid var(--border);background:color-mix(in srgb,var(--surface) 65%,transparent)}
.legal-tab{padding:7px 14px;border-radius:99px;font-size:12.5px;font-weight:700;color:var(--muted);transition:background var(--dur-2),color var(--dur-2);white-space:nowrap}
.legal-tab:hover{color:var(--text);background:var(--surface-2)}
.legal-tab.is-active{background:var(--brand);color:var(--brand-ink);box-shadow:var(--shadow-sm)}
html[data-theme="light"] .legal-tab.is-active{background:var(--brand-600);color:#fff}
.nav-act{display:flex;align-items:center;gap:8px}
.theme-btn{position:relative;overflow:hidden}
.theme-btn .i{position:absolute;transition:transform .5s var(--ease-spring),opacity var(--dur-2)}
.theme-btn .sun{color:var(--amber-400)}
.theme-btn .moon{color:var(--indigo-500);transform:translateY(22px) rotate(-90deg);opacity:0}
html[data-theme="light"] .theme-btn .sun{transform:translateY(-22px) rotate(90deg);opacity:0}
html[data-theme="light"] .theme-btn .moon{transform:none;opacity:1}
.ws-pill{display:inline-flex;align-items:center;gap:8px;height:34px;padding:0 12px 0 8px;border-radius:var(--r-sm);border:1px solid var(--border-2);background:var(--surface);font-size:12.5px;font-weight:700;color:var(--text);transition:border-color var(--dur-2),background var(--dur-2)}
.ws-pill:hover{background:var(--surface-2);border-color:var(--brand-line)}
.ws-pill img{width:20px;height:20px;border-radius:50%;object-fit:cover;border:1px solid var(--brand-line);flex:none}
.legal-mobile-tabs{display:none;padding:0 18px 10px;gap:6px;justify-content:center}
@media (max-width:760px){
  .legal-tabs{display:none}
  .legal-mobile-tabs{display:flex}
  .home-link{display:none}
}

/* ---------- header title & breadcrumb ---------- */
.legal-head{margin-bottom:28px;display:flex;flex-direction:column;gap:10px}
.crumb{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:600;color:var(--muted)}
.crumb a:hover{color:var(--brand-text)}
.crumb .cur{color:var(--brand-text);font-weight:700}
.legal-head h1{margin:0;font-size:clamp(28px,3.4vw,38px);line-height:1.1;letter-spacing:-.03em;font-weight:800;color:var(--text)}
.legal-meta{margin:0;display:flex;align-items:center;flex-wrap:wrap;gap:8px;font-size:13px;color:var(--muted)}
.legal-meta .i{color:var(--brand-text)}
.legal-meta strong{color:var(--text-2);font-weight:700}

/* ---------- document card ---------- */
.legal-card{padding:36px;display:flex;flex-direction:column;gap:32px;font-size:14px;line-height:1.7;color:var(--text-2)}
@media (max-width:640px){.legal-card{padding:22px 18px;gap:26px}}
.legal-callout{display:flex;gap:14px;align-items:flex-start;padding:18px 20px;border-radius:var(--r-lg);border:1px solid var(--brand-line);background:var(--brand-tint);font-size:13.5px;line-height:1.65;color:var(--text-2)}
.legal-callout .i{color:var(--brand-text);margin-top:2px}
.legal-callout-title{margin:0 0 4px;font-weight:800;color:var(--brand-text);font-size:14px}
.legal-callout p{margin:0}
.legal-section{display:flex;flex-direction:column;gap:12px;padding-bottom:28px;border-bottom:1px solid var(--border)}
.legal-section:last-child{padding-bottom:0;border-bottom:0}
.legal-section h2{margin:0;font-size:19px;font-weight:800;letter-spacing:-.015em;color:var(--text);display:flex;align-items:center;gap:10px}
.legal-num{font-family:var(--font-mono);font-size:13.5px;font-weight:700;color:var(--brand-text)}
.legal-section p{margin:0}
.legal-section strong{color:var(--text)}
.legal-section code{font-size:.88em;padding:2px 6px;border-radius:6px;background:var(--surface-2);border:1px solid var(--border);color:var(--brand-text);font-weight:600}
.legal-section a{color:var(--brand-text);font-weight:600}
.legal-section a:hover{text-decoration:underline}
.legal-sublist{display:flex;flex-direction:column;gap:14px;padding-left:10px}
.legal-sublist h3{margin:0 0 4px;font-size:14px;font-weight:700;color:var(--text);display:flex;align-items:center;gap:8px}
.legal-sublist p{color:var(--muted)}
.ic-sky{color:var(--sky-text)}.ic-brand{color:var(--brand-text)}.ic-amber{color:var(--amber-text)}.ic-indigo{color:var(--indigo-text)}
.legal-ul{margin:0;padding-left:20px;display:flex;flex-direction:column;gap:8px;color:var(--muted)}
.legal-ul strong{color:var(--text)}
.subproc-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:4px}
@media (max-width:640px){.subproc-grid{grid-template-columns:1fr}}
.subproc-card{padding:14px 16px;border-radius:var(--r-md);border:1px solid var(--border);background:var(--surface-2);display:flex;flex-direction:column;gap:4px}
.subproc-card b{font-size:13px;color:var(--text)}
.subproc-card span{font-size:12px;color:var(--muted);line-height:1.5}
.legal-note{font-size:12.5px;color:var(--muted)}
.legal-kicker{margin:6px 0 0;font-family:var(--font-mono);font-size:11.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}
.contact-box{padding:16px 18px;border-radius:var(--r-md);border:1px solid var(--border);background:var(--surface-2);display:flex;flex-direction:column;gap:6px;font-size:13px}
.contact-box span{font-weight:700;color:var(--text)}

/* ---------- bottom quick links & footer ---------- */
.legal-back{margin-top:24px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;font-size:12.5px;color:var(--muted)}
.legal-back a{display:inline-flex;align-items:center;gap:6px;transition:color var(--dur-2)}
.legal-back a:hover{color:var(--brand-text)}
.legal-back-links{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.legal-back-links a.is-cur{color:var(--brand-text);font-weight:700}

.foot{border-top:1px solid var(--border);padding:28px 0;font-size:12.5px;color:var(--muted);margin-top:auto}
.foot-in{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
.foot-brand{font-weight:700;color:var(--text);margin-right:8px}
.foot nav{display:flex;flex-wrap:wrap;gap:6px 22px}
.foot nav a{position:relative;transition:color var(--dur-2)}
.foot nav a::after{content:"";position:absolute;left:0;right:0;bottom:-3px;height:1px;background:currentColor;transform:scaleX(0);transform-origin:right;transition:transform var(--dur-3) var(--ease-out)}
.foot nav a:hover{color:var(--text)}
.foot nav a:hover::after{transform:scaleX(1);transform-origin:left}
@media (max-width:640px){.foot-in{flex-direction:column;text-align:center}.foot nav{justify-content:center}}
`;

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
  const userName = escapeHtml(user?.name || "Collaborator");
  const userAvatar = escapeHtml(
    user?.avatar ||
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=80&h=80&q=80"
  );

  const navUserSlot = isLoggedIn
    ? `<a href="/app" class="ws-pill">
        <img src="${userAvatar}" alt="${userName}">
        <span>Workspace</span>
      </a>`
    : `<a href="/auth/google" class="btn btn-primary btn-sm">Sign In</a>`;

  const tabsHtml = `
    <a href="/terms" class="legal-tab${!isPrivacy ? " is-active" : ""}"${!isPrivacy ? ' aria-current="page"' : ""}>Terms of Service</a>
    <a href="/privacy" class="legal-tab${isPrivacy ? " is-active" : ""}"${isPrivacy ? ' aria-current="page"' : ""}>Privacy Policy</a>
  `;

  return `<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <meta name="description" content="${metaDescription}">
  <meta name="robots" content="index, follow">
  <meta name="theme-color" content="#10b981">
  ${THEME_BOOT_SCRIPT}
  <link rel="canonical" href="${canonicalUrl}">
  <link rel="icon" type="image/svg+xml" href="/marksync-logo.svg">
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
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
  ${DESIGN_FONTS_HTML}
  <style>
${DESIGN_TOKENS_CSS}
${DESIGN_COMPONENTS_CSS}
${LEGAL_CSS}
  </style>
</head>
<body>
  ${DESIGN_ICONS_SPRITE}
  <div class="bg-fx" aria-hidden="true"><div class="bg-grid"></div><div class="orb o1"></div><div class="orb o2"></div></div>

  <!-- ========================================================================= -->
  <!-- HEADER & NAVIGATION -->
  <!-- ========================================================================= -->
  <header class="nav">
    <div class="wrap nav-in">
      <a href="/" class="logo" aria-label="MarkSync home">${MARKSYNC_LOGO_SVG}<span class="logo-name"><b>MarkSync<span>.md</span></b><small>Legal</small></span></a>

      <nav class="legal-tabs" aria-label="Legal documents">${tabsHtml}</nav>

      <div class="nav-act">
        <button class="icon-btn theme-btn" data-theme-toggle type="button" title="Switch Light / Dark Mode" aria-label="Switch Light / Dark Mode"><svg class="i sun"><use href="#i-sun"/></svg><svg class="i moon"><use href="#i-moon"/></svg></button>
        <a href="/" class="btn btn-secondary btn-sm home-link"><svg class="i i-sm"><use href="#i-home"/></svg>Home</a>
        ${navUserSlot}
      </div>
    </div>
    <nav class="legal-mobile-tabs" aria-label="Legal documents mobile">${tabsHtml}</nav>
  </header>

  <!-- ========================================================================= -->
  <!-- MAIN LEGAL CONTENT CONTAINER -->
  <!-- ========================================================================= -->
  <main>
    <div class="legal-wrap">

      <!-- Breadcrumb & Header Title -->
      <div class="legal-head">
        <div class="crumb">
          <a href="/">Home</a>
          <svg class="i i-xs"><use href="#i-chevron-right"/></svg>
          <span>Legal</span>
          <svg class="i i-xs"><use href="#i-chevron-right"/></svg>
          <span class="cur">${pageHeading}</span>
        </div>
        <h1>${pageHeading}</h1>
        <p class="legal-meta">
          <svg class="i i-sm"><use href="#i-calendar"/></svg>
          <span>Last revised: <strong>${effectiveDate}</strong></span>
          <span>·</span>
          <span>Effective: <strong>${effectiveDate}</strong></span>
        </p>
      </div>

      <!-- Legal Document Card -->
      <article class="card legal-card">
        ${
          isPrivacy
            ? `
        <!-- SUMMARY CALLOUT -->
        <div class="legal-callout">
          <svg class="i i-lg"><use href="#i-shield-check"/></svg>
          <div>
            <p class="legal-callout-title">Privacy Summary at a Glance</p>
            <p>MarkSync is built on privacy-first collaboration. We collect only what is necessary to authenticate your account (via Google OAuth), sync your Markdown documents across collaborators in real time, and safeguard our services against unauthorized access. We never sell your data or use your private document text for third-party model training.</p>
          </div>
        </div>

        <!-- SECTION 1 -->
        <section class="legal-section">
          <h2><span class="legal-num">01.</span><span>Introduction & Scope</span></h2>
          <p>Welcome to <strong>MarkSync</strong> ("we", "us", or "our"), accessible at <strong>marksync.my.id</strong>. MarkSync is a modern, real-time Markdown collaboration platform powered by Cloudflare Workers, Durable Objects, and Yjs CRDT technology.</p>
          <p>This Privacy Policy explains how we collect, store, process, and protect your information when you access or use our website, real-time collaboration services, APIs, and associated web tools (collectively, the "Services"). By accessing or using MarkSync, you acknowledge that you have read and understood this Privacy Policy.</p>
        </section>

        <!-- SECTION 2 -->
        <section class="legal-section">
          <h2><span class="legal-num">02.</span><span>Information We Collect</span></h2>
          <p>We collect information in the following categories to deliver reliable and secure collaborative document editing:</p>
          <div class="legal-sublist">
            <div>
              <h3><svg class="i ic-sky"><use href="#i-user-check"/></svg><span>A. Account & Authentication Information</span></h3>
              <p>When you sign in using Google OAuth 2.0, we receive your basic Google profile details: your unique user ID, full name, email address, and profile picture avatar. We do not receive, store, or have access to your Google password.</p>
            </div>
            <div>
              <h3><svg class="i ic-brand"><use href="#i-file-text"/></svg><span>B. Documents, Content & Collaboration Data</span></h3>
              <p>We store the Markdown documents you create or share, including document titles, content snapshots, suggested changes (diffs), inline comment threads, revision histories, and permissions lists (Owner, Editor, Viewer assignments).</p>
            </div>
            <div>
              <h3><svg class="i ic-amber"><use href="#i-activity"/></svg><span>C. Technical & Security Logs</span></h3>
              <p>When you connect to MarkSync, our edge servers receive standard network transmission metadata: client IP address, browser user-agent, referrers, request timestamps, and transient connection tokens. IP addresses are utilized for rate-limiting, DDoS mitigation, and abuse prevention.</p>
            </div>
            <div>
              <h3><svg class="i ic-indigo"><use href="#i-cookie"/></svg><span>D. Cookies & Local Storage</span></h3>
              <p>We use an encrypted, HTTP-only session cookie (<code>marksync_session</code>) to maintain your login credentials. We also utilize browser <code>localStorage</code> exclusively to store user interface preferences (such as your chosen Light/Dark theme and editor layout settings). We do not use third-party advertising tracking cookies.</p>
            </div>
          </div>
        </section>

        <!-- SECTION 3 -->
        <section class="legal-section">
          <h2><span class="legal-num">03.</span><span>How We Use Your Information</span></h2>
          <p>We process your data strictly for legitimate operational purposes:</p>
          <ul class="legal-ul">
            <li><strong>Real-Time Multiplayer Synchronization:</strong> Transmitting keystrokes, multi-cursor awareness, comments, and suggestions among authorized collaborators in the same document room.</li>
            <li><strong>Authentication & Access Governance:</strong> Verifying your identity and enforcing granular document permissions (Owner, Editor, Viewer, or Public access).</li>
            <li><strong>Security & Integrity:</strong> Detecting malicious requests, enforcing rate limits, mitigating automated brute-force attempts, and preventing service abuse.</li>
            <li><strong>Customer Support:</strong> Responding to user inquiries and technical assistance requests submitted to our support channels.</li>
          </ul>
        </section>

        <!-- SECTION 4 -->
        <section class="legal-section">
          <h2><span class="legal-num">04.</span><span>Data Storage, Security & Cloud Architecture</span></h2>
          <p>MarkSync is architected on Cloudflare's global edge cloud infrastructure:</p>
          <ul class="legal-ul">
            <li><strong>Edge Execution:</strong> Server logic executes within Cloudflare Workers isolates with strict sandboxing.</li>
            <li><strong>Stateful Real-Time Rooms:</strong> Active document rooms are coordinated via Cloudflare Durable Objects maintaining in-memory CRDT state with transactional disk backups.</li>
            <li><strong>Relational Persistence:</strong> Document metadata, permissions, and version records reside in Cloudflare D1 (distributed SQL database).</li>
            <li><strong>Encryption in Transit:</strong> All data transmissions between your browser and MarkSync are encrypted using Transport Layer Security (TLS 1.3 / HTTPS) and secure WebSockets (WSS).</li>
          </ul>
        </section>

        <!-- SECTION 5 -->
        <section class="legal-section">
          <h2><span class="legal-num">05.</span><span>Third-Party Sub-Processors</span></h2>
          <p>We engage trusted third-party cloud infrastructure providers strictly to support service delivery:</p>
          <div class="subproc-grid">
            <div class="subproc-card">
              <b>Cloudflare, Inc.</b>
              <span>Global edge network, Durable Objects, D1 database, DDoS protection and SSL.</span>
            </div>
            <div class="subproc-card">
              <b>Google Identity (OAuth)</b>
              <span>Secure third-party single sign-on authentication and basic identity verification.</span>
            </div>
          </div>
          <p class="legal-note">We do not sell, rent, or lease your personal information or document content to data brokers, marketing networks, or advertising exchanges.</p>
        </section>

        <!-- SECTION 6 -->
        <section class="legal-section">
          <h2><span class="legal-num">06.</span><span>Data Retention, Export & Deletion</span></h2>
          <p>You retain full control over your content on MarkSync:</p>
          <ul class="legal-ul">
            <li><strong>Export:</strong> You may export any of your documents, including prior snapshot versions, at any time as raw Markdown (<code>.md</code>) or formatted HTML (<code>.html</code>).</li>
            <li><strong>Document Deletion:</strong> When a document owner deletes a document, all associated document text, comments, suggestions, and version snapshots are purged from our primary database and active Durable Object storage.</li>
            <li><strong>Account Erasure:</strong> To delete your account and associated profile records, please contact us at <a href="mailto:privacy@marksync.my.id">privacy@marksync.my.id</a>.</li>
          </ul>
        </section>

        <!-- SECTION 7 -->
        <section class="legal-section">
          <h2><span class="legal-num">07.</span><span>Your Privacy Rights</span></h2>
          <p>Depending on your jurisdiction (such as GDPR in Europe or applicable local privacy laws), you have rights regarding your personal information, including the right to access, rectify, export, or request erasure of your personal data. We are dedicated to upholding these rights without unwarranted delay.</p>
        </section>

        <!-- SECTION 8 -->
        <section class="legal-section">
          <h2><span class="legal-num">08.</span><span>Contact Information</span></h2>
          <p>For any privacy-related questions, concerns, or requests regarding this Privacy Policy, please reach out to our team:</p>
          <div class="contact-box">
            <p><span>Email:</span> <a href="mailto:privacy@marksync.my.id">privacy@marksync.my.id</a> or <a href="mailto:support@marksync.my.id">support@marksync.my.id</a></p>
            <p><span>Website:</span> <a href="https://marksync.my.id">https://marksync.my.id</a></p>
          </div>
        </section>
        `
            : `
        <!-- SUMMARY CALLOUT -->
        <div class="legal-callout">
          <svg class="i i-lg"><use href="#i-scale"/></svg>
          <div>
            <p class="legal-callout-title">Terms Summary at a Glance</p>
            <p>You own all rights to the Markdown documents and content you create on MarkSync. By using MarkSync, you agree to respect community safety, avoid abusive or malicious activities, and use our collaboration infrastructure in compliance with applicable laws.</p>
          </div>
        </div>

        <!-- SECTION 1 -->
        <section class="legal-section">
          <h2><span class="legal-num">01.</span><span>Acceptance of Terms</span></h2>
          <p>These Terms of Service ("Terms") constitute a legally binding agreement between you ("User", "you", or "your") and <strong>MarkSync</strong> ("we", "us", or "our") governing your access to and use of <strong>marksync.my.id</strong> and our collaborative editing services.</p>
          <p>By creating an account, signing in with Google, or accessing any document hosted on MarkSync, you agree to be bound by these Terms. If you do not agree to these Terms, you must immediately discontinue use of the Services.</p>
        </section>

        <!-- SECTION 2 -->
        <section class="legal-section">
          <h2><span class="legal-num">02.</span><span>Service Description</span></h2>
          <p>MarkSync provides an edge-native, real-time Markdown editing workspace featuring:</p>
          <ul class="legal-ul">
            <li><strong>Collaborative Editing:</strong> Simultaneous multiplayer editing powered by Conflict-free Replicated Data Types (Yjs CRDTs).</li>
            <li><strong>Suggestions & Review:</strong> Git-style track-changes, inline diff comparisons, and review workflows (Accept / Reject / Withdraw).</li>
            <li><strong>Inline Comments:</strong> Threaded commenting anchored directly to document text positions.</li>
            <li><strong>Version History & Snapshots:</strong> Automated and manual labeled checkpoints with one-click restore capabilities.</li>
            <li><strong>Document Export:</strong> Clean exports to Markdown (<code>.md</code>), self-contained styled HTML (<code>.html</code>), and print-ready PDF layouts.</li>
          </ul>
        </section>

        <!-- SECTION 3 -->
        <section class="legal-section">
          <h2><span class="legal-num">03.</span><span>User Accounts & Security</span></h2>
          <p>Access to authenticated features requires signing in through Google Identity OAuth. You are responsible for maintaining the security of your Google account credentials and for all activities that occur under your session.</p>
          <p>You agree to notify us immediately if you discover any unauthorized use of your account or security breach relating to MarkSync.</p>
        </section>

        <!-- SECTION 4 -->
        <section class="legal-section">
          <h2><span class="legal-num">04.</span><span>Content Ownership & Intellectual Property</span></h2>
          <p><strong>You retain 100% ownership of your content.</strong> MarkSync does not claim any intellectual property rights, copyright, or ownership in the Markdown documents, text, images, or files you create or upload to the platform.</p>
          <p>By using MarkSync, you grant us solely the limited, non-exclusive license to transmit, store, synchronize, display, and process your content as strictly necessary to operate the Services and provide real-time collaboration features to you and your chosen collaborators.</p>
        </section>

        <!-- SECTION 5 -->
        <section class="legal-section">
          <h2><span class="legal-num">05.</span><span>Sharing, Roles & Public Links</span></h2>
          <p>MarkSync provides permission controls for documents:</p>
          <ul class="legal-ul">
            <li><strong>Owner:</strong> Has full administrative control, including permission management, document deletion, and version restoration.</li>
            <li><strong>Editor:</strong> Authorized to propose changes, make suggestions, add comments, and edit content according to document mode policies.</li>
            <li><strong>Viewer:</strong> Granted read-only inspection access with commenting permissions.</li>
            <li><strong>Public Link Access:</strong> If you explicitly mark a document as public, anyone with the link can view the document in read-only mode without signing in. You are solely responsible for ensuring public documents do not contain confidential or sensitive personal data.</li>
          </ul>
        </section>

        <!-- SECTION 6 -->
        <section class="legal-section">
          <h2><span class="legal-num">06.</span><span>Acceptable Use Policy</span></h2>
          <p>You agree not to misuse MarkSync. Specifically, you may not:</p>
          <ul class="legal-ul">
            <li>Upload or publish unlawful, defamatory, harassing, or fraudulent content.</li>
            <li>Distribute malware, ransomware, phishing scripts, or harmful code via Markdown links or embedded HTML.</li>
            <li>Attempt to probe, scan, or breach our edge security, rate limit controls, or sandboxing mechanisms.</li>
            <li>Interfere with or overburden real-time WebSocket connections or Durable Object servers through denial-of-service (DDoS) tactics or automated bots.</li>
            <li>Reverse-engineer or exploit non-public APIs without authorization.</li>
          </ul>
        </section>

        <!-- SECTION 7 -->
        <section class="legal-section">
          <h2><span class="legal-num">07.</span><span>Service Availability & Modifications</span></h2>
          <p>While we strive for 99.9% uptime, MarkSync is provided on an <strong>"AS IS"</strong> and <strong>"AS AVAILABLE"</strong> basis. We reserve the right to modify, upgrade, suspend, or discontinue parts of the Services at any time to improve system performance or security.</p>
          <p>We recommend regularly utilizing our Markdown and HTML export features to maintain local backups of critical documentation.</p>
        </section>

        <!-- SECTION 8 -->
        <section class="legal-section">
          <h2><span class="legal-num">08.</span><span>Disclaimers & Limitation of Liability</span></h2>
          <p class="legal-kicker">Disclaimer of Warranties</p>
          <p>To the maximum extent permitted by applicable law, MarkSync and its creators disclaim all warranties, whether express or implied, including warranties of merchantability, fitness for a particular purpose, and non-infringement.</p>
          <p class="legal-kicker">Limitation of Liability</p>
          <p>In no event shall MarkSync, its operators, or affiliates be liable for any indirect, incidental, special, consequential, or punitive damages (including loss of data, profits, or goodwill) arising out of or connected with your use of the Services.</p>
        </section>

        <!-- SECTION 9 -->
        <section class="legal-section">
          <h2><span class="legal-num">09.</span><span>Contact & Inquiries</span></h2>
          <p>If you have any questions or feedback regarding these Terms of Service, please contact us:</p>
          <div class="contact-box">
            <p><span>Email:</span> <a href="mailto:support@marksync.my.id">support@marksync.my.id</a></p>
            <p><span>Website:</span> <a href="https://marksync.my.id">https://marksync.my.id</a></p>
          </div>
        </section>
        `
        }
      </article>

      <!-- Back to top and quick links -->
      <div class="legal-back">
        <a href="/"><svg class="i i-sm"><use href="#i-arrow-left"/></svg><span>Back to MarkSync Home</span></a>
        <div class="legal-back-links">
          <a href="/terms" class="${!isPrivacy ? "is-cur" : ""}">Terms of Service</a>
          <span>·</span>
          <a href="/privacy" class="${isPrivacy ? "is-cur" : ""}">Privacy Policy</a>
          <span>·</span>
          <a href="mailto:support@marksync.my.id">Support</a>
        </div>
      </div>

    </div>
  </main>

  <!-- ========================================================================= -->
  <!-- FOOTER -->
  <!-- ========================================================================= -->
  <footer class="foot">
    <div class="wrap foot-in">
      <div><span class="mono foot-brand"># MarkSync.md</span><span>— Real-time Markdown Collaboration Platform</span></div>
      <nav aria-label="Footer">
        <a href="/">Home</a>
        <a href="${isLoggedIn ? "/app" : "/auth/google"}">Workspace</a>
        <a href="/terms">Terms of Service</a>
        <a href="/privacy">Privacy Policy</a>
      </nav>
    </div>
  </footer>

  <script>
${DESIGN_CORE_JS}
  </script>
</body>
</html>`;
}
