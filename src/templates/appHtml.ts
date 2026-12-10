import type { UserSession } from "../utils/auth.js";
import { TAILWIND_CSS_VERSION } from "../generated/tailwindCss.js";
import { AZMD_WORDMARK_SVG, DESIGN_TOKENS_CSS, THEME_BOOT_SCRIPT } from "./designSystem.js";

export function renderAppHtml(
  user: UserSession,
  options: {
    isPublicVisitor?: boolean;
    targetDocId?: string;
    noAccess?: { docId: string; title: string; ownerName?: string } | null;
  } = {}
): string {
  const isGuest = user.provider === 'guest' || Boolean(options.isPublicVisitor);
  const avatarHtml = user.avatar
    ? `<img src="${user.avatar}" alt="Avatar" class="size-7 rounded-full object-cover border border-slate-700" />`
    : `<div class="size-7 rounded-full bg-emerald-600 text-[10px] font-bold text-white flex items-center justify-center ring-2 ring-slate-900">${(user.name || 'U').slice(0, 2).toUpperCase()}</div>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>AzMD Workspace</title>
  ${THEME_BOOT_SCRIPT}
  <link rel="icon" type="image/svg+xml" href="/azmd-logo.svg">
  <link rel="icon" href="/favicon.ico" sizes="any">
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
  <link rel="preload" href="/tailwind.css?v=${TAILWIND_CSS_VERSION}" as="style">
  <link rel="stylesheet" href="/tailwind.css?v=${TAILWIND_CSS_VERSION}">
  <script src="https://unpkg.com/lucide@latest"><\/script>
  <script src="https://cdn.jsdelivr.net/npm/marked/marked.min.js"><\/script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">

  <style>
    .custom-scrollbar::-webkit-scrollbar { width: 5px; height: 5px; }
    .custom-scrollbar::-webkit-scrollbar-thumb { background: #334155; border-radius: 4px; }
    .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }

    #cm-editor { height: 100%; background: #272822; }
    .cm-editor { height: 100%; font-size: 13px; font-family: 'JetBrains Mono', monospace; }
    .cm-editor.cm-focused { outline: none; }
    .cm-scroller { overflow: auto; font-family: 'JetBrains Mono', monospace; }

    /* Collaborative multi-cursor & remote selection styling */
    .cm-ySelection {
      opacity: 0.35;
      border-radius: 2px;
    }
    .cm-ySelectionCaret {
      position: relative;
      border-left: 2px solid;
      border-right: 0;
      margin-left: -1px;
      margin-right: -1px;
      box-sizing: border-box;
      display: inline;
      z-index: 20;
    }
    .cm-ySelectionCaretDot {
      border-radius: 50%;
      position: absolute;
      width: 6px;
      height: 6px;
      top: -3px;
      left: -4px;
      background-color: inherit;
      box-sizing: border-box;
      box-shadow: 0 1px 3px rgba(0,0,0,0.4);
    }
    .cm-editor .cm-ySelectionInfo,
    .cm-ySelectionInfo {
      position: absolute;
      top: -1.65em;
      left: -1px;
      font-size: 10.5px !important;
      font-family: var(--font-sans, 'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif) !important;
      font-weight: 700 !important;
      letter-spacing: -0.01em;
      line-height: 1.25 !important;
      user-select: none;
      color: #ffffff;
      padding: 2px 7px !important;
      border-radius: 6px !important;
      z-index: 101;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.2s ease-in-out;
      background-color: inherit;
      box-shadow: 0 2px 6px rgba(0,0,0,0.3);
      white-space: nowrap;
    }
    .cm-ySelectionCaret:hover > .cm-ySelectionInfo {
      opacity: 1;
    }

    /* Markdown preview styles (dark mode default - colorful & vibrant) */
    .md-preview {
      color: #cbd5e1;
      font-size: 0.925rem;
      line-height: 1.75;
    }
    .md-preview h1 {
      font-size: 1.85rem;
      font-weight: 800;
      letter-spacing: -0.025em;
      margin: 0 0 1rem;
      padding-bottom: 0.5rem;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      background: linear-gradient(135deg, #38bdf8 0%, #818cf8 50%, #c084fc 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .md-preview h2 {
      font-size: 1.35rem;
      font-weight: 700;
      color: #38bdf8;
      margin: 1.5rem 0 0.6rem;
      padding-left: 0.75rem;
      border-left: 3.5px solid #38bdf8;
    }
    .md-preview h3 {
      font-size: 1.1rem;
      font-weight: 700;
      color: #34d399;
      margin: 1.25rem 0 0.5rem;
    }
    .md-preview h4 {
      font-size: 0.975rem;
      font-weight: 700;
      color: #fbbf24;
      margin: 1rem 0 0.4rem;
    }
    .md-preview p {
      color: #cbd5e1;
      line-height: 1.75;
      margin-bottom: 0.85rem;
    }
    .md-preview code {
      background: linear-gradient(135deg, rgba(16, 185, 129, 0.15), rgba(6, 182, 212, 0.15));
      color: #34d399;
      border: 1px solid rgba(52, 211, 153, 0.35);
      padding: 2px 7px;
      border-radius: 6px;
      font-size: 0.85em;
      font-family: 'JetBrains Mono', monospace;
      font-weight: 600;
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
    }
    .md-preview pre {
      background: #090d16;
      border: 1px solid rgba(56, 189, 248, 0.25);
      border-radius: 10px;
      padding: 1.1rem 1.25rem;
      overflow-x: auto;
      margin: 1rem 0;
      box-shadow: 0 4px 20px -2px rgba(0, 0, 0, 0.5);
    }
    .md-preview pre code {
      background: none;
      padding: 0;
      color: #7dd3fc;
      border: none;
      box-shadow: none;
      font-weight: 400;
      font-size: 0.85em;
    }
    .md-preview ul, .md-preview ol {
      color: #cbd5e1;
      padding-left: 1.5rem;
      margin-bottom: 0.85rem;
    }
    .md-preview ul > li {
      list-style-type: disc;
      margin-bottom: 0.35rem;
    }
    .md-preview ul > li::marker {
      color: #38bdf8;
    }
    .md-preview ol > li {
      list-style-type: decimal;
      margin-bottom: 0.35rem;
    }
    .md-preview ol > li::marker {
      color: #818cf8;
      font-weight: 700;
    }
    .md-preview blockquote {
      border-left: 4px solid #818cf8;
      background: linear-gradient(90deg, rgba(129, 140, 248, 0.12), rgba(129, 140, 248, 0.02));
      padding: 0.75rem 1.25rem;
      border-radius: 0 8px 8px 0;
      color: #a5b4fc;
      margin: 1rem 0;
      font-style: normal;
    }
    .md-preview strong {
      color: #ffffff;
      font-weight: 700;
    }
    .md-preview em {
      color: #f472b6;
      font-style: italic;
    }
    .md-preview hr {
      border: none;
      height: 1px;
      background: linear-gradient(90deg, transparent, rgba(56, 189, 248, 0.5), rgba(129, 140, 248, 0.5), transparent);
      margin: 1.75rem 0;
    }
    .md-preview a {
      color: #38bdf8;
      text-decoration: none;
      border-bottom: 1.5px solid rgba(56, 189, 248, 0.4);
      transition: all 0.2s;
      font-weight: 500;
    }
    .md-preview a:hover {
      color: #7dd3fc;
      border-bottom-color: #38bdf8;
      text-shadow: 0 0 8px rgba(56, 189, 248, 0.4);
    }
    /* Colorful Tables in Dark Mode */
    .md-preview table {
      width: 100%;
      border-collapse: separate;
      border-spacing: 0;
      margin: 1.25rem 0;
      border-radius: 10px;
      overflow: hidden;
      border: 1px solid rgba(56, 189, 248, 0.25);
      box-shadow: 0 4px 20px -2px rgba(0, 0, 0, 0.35);
      font-size: 0.85rem;
    }
    .md-preview thead {
      background: linear-gradient(90deg, #1e293b, #0f172a);
    }
    .md-preview th {
      padding: 10px 14px;
      font-weight: 700;
      color: #38bdf8;
      text-align: left;
      border-bottom: 2px solid rgba(56, 189, 248, 0.35);
      letter-spacing: 0.03em;
    }
    .md-preview td {
      padding: 9px 14px;
      border-bottom: 1px solid rgba(148, 163, 184, 0.08);
      color: #e2e8f0;
    }
    .md-preview tbody tr:last-child td {
      border-bottom: none;
    }
    .md-preview tbody tr:nth-child(even) {
      background-color: rgba(30, 41, 59, 0.35);
    }
    .md-preview tbody tr:hover {
      background-color: rgba(56, 189, 248, 0.07);
    }

    /* ── Light Mode Overrides ─────────────────────────────────── */
    body.theme-light {
      background-color: #f8fafc;
      color: #0f172a;
    }
    body.theme-light header {
      background-color: rgba(255, 255, 255, 0.95);
      border-bottom-color: #e2e8f0;
    }
    body.theme-light header .text-slate-200 { color: #0f172a; }
    body.theme-light header .text-slate-400 { color: #64748b; }
    body.theme-light header .border-slate-800 { border-color: #e2e8f0; }
    body.theme-light header .border-slate-700 { border-color: #cbd5e1; }
    body.theme-light header .bg-slate-950 { background-color: #f1f5f9; }

    body.theme-light #header-title-display {
      color: #0f172a;
    }
    body.theme-light #header-title-display:hover {
      background-color: #f1f5f9;
    }
    body.theme-light #header-doc-input {
      background-color: #ffffff;
      color: #0f172a;
      border-color: #cbd5e1;
    }
    body.theme-light #export-btn {
      background-color: #ffffff !important;
      border-color: #cbd5e1 !important;
      color: #334155 !important;
    }
    body.theme-light #export-btn:hover {
      background-color: #f1f5f9 !important;
      color: #0f172a !important;
    }
    body.theme-light #export-menu {
      background-color: #ffffff !important;
      border-color: #e2e8f0 !important;
      box-shadow: 0 20px 35px -8px rgba(15, 23, 42, 0.15) !important;
    }
    body.theme-light #export-menu button {
      color: #334155 !important;
    }
    body.theme-light #export-menu button:hover {
      background-color: #f1f5f9 !important;
      color: #0f172a !important;
    }
    body.theme-light #export-menu .bg-slate-800 {
      background-color: #e2e8f0 !important;
    }
    body.theme-light #version-export-md,
    body.theme-light #version-export-html {
      border-color: #cbd5e1 !important;
      color: #334155 !important;
    }
    body.theme-light #version-export-md:hover,
    body.theme-light #version-export-html:hover {
      background-color: #f1f5f9 !important;
      color: #0f172a !important;
    }
    body.theme-light .active-view-btn {
      background-color: #ffffff !important;
      color: #0f172a !important;
      box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
    }
    body.theme-light header #view-raw:hover,
    body.theme-light header #view-preview:hover,
    body.theme-light header #view-split:hover {
      color: #0f172a !important;
    }
    body.theme-light #sidebar-toggle-btn {
      color: #64748b !important;
    }
    body.theme-light #sidebar-toggle-btn:hover {
      background-color: #f1f5f9 !important;
      color: #0f172a !important;
    }
    body.theme-light #doc-sidebar button[title="Close sidebar"] {
      color: #64748b !important;
    }
    body.theme-light #doc-sidebar button[title="Close sidebar"]:hover {
      background-color: #e2e8f0 !important;
      color: #0f172a !important;
    }
    body.theme-light #doc-sidebar button[title="Toggle theme"]:hover {
      background-color: #e2e8f0 !important;
      color: #0f172a !important;
    }
    body.theme-light #theme-toggle-btn,
    body.theme-light #notif-btn,
    body.theme-light #suggestions-toggle-btn {
      background-color: #ffffff !important;
      border-color: #cbd5e1 !important;
      color: #334155 !important;
    }
    body.theme-light #theme-toggle-btn:hover,
    body.theme-light #notif-btn:hover,
    body.theme-light #suggestions-toggle-btn:hover {
      background-color: #f1f5f9 !important;
      border-color: #94a3b8 !important;
      color: #0f172a !important;
    }
    body.theme-light #mode-switcher-btn {
      background-color: #ffffff !important;
      border-color: #cbd5e1 !important;
      color: #334155 !important;
    }
    body.theme-light #mode-switcher-btn:hover {
      background-color: #f1f5f9 !important;
      border-color: #94a3b8 !important;
      color: #0f172a !important;
    }
    body.theme-light #mode-dropdown {
      background-color: #ffffff !important;
      border-color: #e2e8f0 !important;
      color: #1e293b !important;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1) !important;
    }
    body.theme-light #mode-dropdown button {
      color: #334155 !important;
    }
    body.theme-light #mode-dropdown button:hover {
      background-color: #f1f5f9 !important;
      color: #0f172a !important;
    }
    body.theme-light #mode-dropdown p.font-semibold {
      color: #0f172a !important;
    }
    body.theme-light #mode-dropdown p.text-\[10px\],
    body.theme-light #mode-dropdown .text-slate-400 {
      color: #64748b !important;
    }

    /* Sidebar in Light Mode */
    html[data-theme="light"] header a.text-slate-200,
    body.theme-light header a.text-slate-200 {
      color: #0f172a !important;
    }
    html[data-theme="light"] #doc-sidebar,
    body.theme-light #doc-sidebar {
      background-color: #f8fafc;
      border-right-color: #e2e8f0;
    }
    html[data-theme="light"] #sidebar-docs-loading [class*="bg-slate-800"],
    body.theme-light #sidebar-docs-loading [class*="bg-slate-800"] {
      background-color: var(--skeleton-a, #f1f5f9) !important;
    }
    #sidebar-docs-loading > div {
      position: relative;
      overflow: hidden;
      background-color: var(--skeleton-a) !important;
    }
    #sidebar-docs-loading > div::after {
      content: "";
      position: absolute;
      inset: 0;
      transform: translateX(-100%);
      background: linear-gradient(90deg, transparent, var(--skeleton-b), transparent);
      animation: app-shimmer 1.4s ease-in-out infinite;
    }
    @keyframes app-shimmer {
      to { transform: translateX(100%); }
    }
    body.theme-light #doc-sidebar .border-b,
    body.theme-light #doc-sidebar .border-t {
      border-color: #e2e8f0;
    }
    body.theme-light #new-doc-btn {
      background-color: #ffffff;
      border-color: #cbd5e1;
      color: #1e293b;
      box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
    }
    body.theme-light #new-doc-btn:hover {
      background-color: #f1f5f9;
    }
    body.theme-light .doc-item-row {
      color: #475569;
    }
    body.theme-light .doc-item-row:hover {
      background-color: #f1f5f9;
      color: #0f172a;
    }
    body.theme-light .doc-item-row.is-active {
      background-color: #ecfdf5;
      border-color: #a7f3d0;
      color: #065f46;
    }
    body.theme-light .doc-item-row .dots-btn:hover {
      background-color: #e2e8f0;
      color: #0f172a;
    }

    /* Workspace & Panes in Light Mode */
    body.theme-light main {
      background-color: #ffffff;
    }
    body.theme-light #pane-editor {
      border-right-color: #e2e8f0;
    }
    body.theme-light #cm-editor {
      background: #f5f5f5 !important;
    }
    body.theme-light #pane-editor > div:first-child,
    body.theme-light #pane-preview > div:first-child {
      background-color: #f8fafc;
      border-bottom-color: #e2e8f0;
      color: #64748b;
    }
    body.theme-light #pane-preview {
      background-color: #ffffff;
    }

    /* Markdown Light preview typography - colorful & modern */
    body.theme-light .md-preview {
      color: #334155;
    }
    body.theme-light .md-preview h1 {
      border-bottom: 1px solid #e2e8f0;
      background: linear-gradient(135deg, #0284c7 0%, #4f46e5 50%, #7c3aed 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    body.theme-light .md-preview h2 {
      color: #0284c7;
      border-left: 3.5px solid #0284c7;
    }
    body.theme-light .md-preview h3 {
      color: #059669;
    }
    body.theme-light .md-preview h4 {
      color: #d97706;
    }
    body.theme-light .md-preview p {
      color: #334155;
    }
    body.theme-light .md-preview code {
      background: linear-gradient(135deg, #ecfdf5, #f0fdf4);
      color: #047857;
      border: 1px solid #a7f3d0;
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
    }
    body.theme-light .md-preview pre {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.04);
    }
    body.theme-light .md-preview pre code {
      background: none;
      color: #0369a1;
      border: none;
      box-shadow: none;
    }
    body.theme-light .md-preview ul,
    body.theme-light .md-preview ol {
      color: #334155;
    }
    body.theme-light .md-preview ul > li::marker {
      color: #0284c7;
    }
    body.theme-light .md-preview ol > li::marker {
      color: #4f46e5;
    }
    body.theme-light .md-preview blockquote {
      border-left: 4px solid #6366f1;
      background: linear-gradient(90deg, #eef2ff, #f8fafc);
      color: #4338ca;
    }
    body.theme-light .md-preview strong {
      color: #0f172a;
    }
    body.theme-light .md-preview em {
      color: #db2777;
    }
    body.theme-light .md-preview hr {
      border: none;
      height: 1px;
      background: linear-gradient(90deg, transparent, rgba(2, 132, 199, 0.4), rgba(99, 102, 241, 0.4), transparent);
    }
    body.theme-light .md-preview a {
      color: #0284c7;
      border-bottom: 1.5px solid rgba(2, 132, 199, 0.4);
    }
    body.theme-light .md-preview a:hover {
      color: #0369a1;
      border-bottom-color: #0284c7;
    }
    /* Colorful Tables in Light Mode */
    body.theme-light .md-preview table {
      border: 1px solid #cbd5e1;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
    }
    body.theme-light .md-preview thead {
      background: linear-gradient(90deg, #f1f5f9, #e2e8f0);
    }
    body.theme-light .md-preview th {
      color: #0369a1;
      border-bottom: 2px solid #0284c7;
    }
    body.theme-light .md-preview td {
      border-bottom: 1px solid #f1f5f9;
      color: #1e293b;
    }
    body.theme-light .md-preview tbody tr:nth-child(even) {
      background-color: #f8fafc;
    }
    body.theme-light .md-preview tbody tr:hover {
      background-color: #f0f9ff;
    }

    body.theme-light .custom-scrollbar::-webkit-scrollbar-thumb {
      background: #cbd5e1;
    }
    body.theme-light #doc-context-menu {
      background-color: #ffffff;
      border-color: #e2e8f0;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1);
    }
    body.theme-light #doc-context-menu button {
      color: #334155;
    }
    body.theme-light #doc-context-menu button:hover {
      background-color: #f1f5f9;
      color: #0f172a;
    }
    body.theme-light #doc-context-menu #ctx-delete-btn {
      color: #e11d48 !important;
    }
    body.theme-light #doc-context-menu #ctx-delete-btn:hover {
      background-color: #ffe4e6 !important;
      color: #be123c !important;
    }
    body.theme-light #google-menu {
      background-color: #ffffff;
      border-color: #e2e8f0;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1);
    }
    body.theme-light #google-menu .border-slate-800 {
      border-color: #f1f5f9;
    }
    body.theme-light #google-menu .text-slate-100 {
      color: #0f172a;
    }
    body.theme-light #google-menu .text-slate-400 {
      color: #64748b;
    }
    body.theme-light #google-menu a[href="/auth/logout"],
    body.theme-light #google-menu a.text-rose-400 {
      color: #e11d48 !important;
    }
    body.theme-light #google-menu a[href="/auth/logout"]:hover,
    body.theme-light #google-menu a.text-rose-400:hover {
      background-color: #ffe4e6 !important;
      color: #be123c !important;
    }
    body.theme-light #google-menu button {
      color: #334155 !important;
    }
    body.theme-light #google-menu button:hover {
      background-color: #f1f5f9 !important;
      color: #0f172a !important;
    }
    body.theme-light #delete-modal > div {
      background-color: #ffffff;
      border-color: #e2e8f0;
    }
    body.theme-light #delete-modal h3,
    body.theme-light #delete-modal span {
      color: #0f172a;
    }
    body.theme-light #delete-modal p {
      color: #475569;
    }
    body.theme-light #toast > div {
      background-color: #ffffff;
      border-color: #e2e8f0;
      color: #0f172a;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1);
    }
    /* Share Modal in Light Mode */
    body.theme-light #share-modal > div {
      background-color: #ffffff !important;
      border-color: #e2e8f0 !important;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.15) !important;
    }
    body.theme-light #share-modal h3,
    body.theme-light #share-modal p.text-slate-200,
    body.theme-light #share-modal p.text-slate-300,
    body.theme-light #share-modal p.font-semibold,
    body.theme-light #share-modal .font-semibold,
    body.theme-light #share-modal .text-white {
      color: #0f172a !important;
    }
    body.theme-light #share-modal div[class*="bg-slate-950"],
    body.theme-light #share-modal .collaborator-item {
      background-color: #f8fafc !important;
      border-color: #e2e8f0 !important;
    }
    body.theme-light #share-modal input,
    body.theme-light #share-modal select {
      background-color: #ffffff !important;
      border-color: #cbd5e1 !important;
      color: #0f172a !important;
    }
    body.theme-light #share-modal input::placeholder {
      color: #94a3b8 !important;
    }
    body.theme-light #share-modal .border-slate-800,
    body.theme-light #share-modal .border-b,
    body.theme-light #share-modal .border-t {
      border-color: #e2e8f0 !important;
    }
    body.theme-light #share-modal .text-slate-400 {
      color: #64748b !important;
    }
    body.theme-light #share-modal .text-slate-500 {
      color: #94a3b8 !important;
    }
    body.theme-light #share-modal #share-copy-link-btn {
      background-color: #f1f5f9 !important;
      border-color: #cbd5e1 !important;
      color: #1e293b !important;
    }
    body.theme-light #share-modal #share-copy-link-btn:hover {
      background-color: #e2e8f0 !important;
    }
    body.theme-light #share-modal button:has([data-lucide="x"]):hover {
      background-color: #f1f5f9 !important;
      color: #0f172a !important;
    }
    body.theme-light #share-modal .peer + div {
      background-color: #cbd5e1 !important;
    }
    body.theme-light #share-modal .peer:checked + div {
      background-color: #10b981 !important;
    }
    body.theme-light #share-modal button.bg-slate-800 {
      background-color: #f1f5f9 !important;
      color: #0f172a !important;
      border: 1px solid #cbd5e1 !important;
    }
    body.theme-light #share-modal button.bg-slate-800:hover {
      background-color: #e2e8f0 !important;
    }

    /* Login / No-Access / Notifications in Light Mode */
    body.theme-light #no-access-state {
      background-color: #f8fafc !important;
    }
    body.theme-light #login-modal > div,
    body.theme-light #no-access-card {
      background-color: #ffffff !important;
      border-color: #e2e8f0 !important;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.1) !important;
    }
    body.theme-light #login-modal h3,
    body.theme-light #no-access-state h2 {
      color: #0f172a !important;
    }
    body.theme-light #login-modal p,
    body.theme-light #no-access-state p {
      color: #475569 !important;
    }
    body.theme-light #no-access-state #no-access-doc-title,
    body.theme-light #no-access-state .text-slate-200 {
      color: #0f172a !important;
      font-weight: 700 !important;
    }
    body.theme-light #no-access-state label,
    body.theme-light #no-access-state .text-slate-400 {
      color: #475569 !important;
    }
    body.theme-light #no-access-state #no-access-owner,
    body.theme-light #no-access-state .text-slate-500 {
      color: #64748b !important;
    }
    body.theme-light #no-access-card div[class*="bg-amber-500"] {
      background-color: #fef3c7 !important;
      border-color: #fde68a !important;
      color: #d97706 !important;
    }
    body.theme-light #no-access-state select,
    body.theme-light #login-modal .bg-slate-950 {
      background-color: #f8fafc !important;
      border-color: #cbd5e1 !important;
      color: #0f172a !important;
    }
    body.theme-light #access-request-pending {
      background-color: #fef3c7 !important;
      border-color: #fde68a !important;
    }
    body.theme-light #access-request-pending p,
    body.theme-light #access-request-pending span {
      color: #92400e !important;
    }
    body.theme-light #access-request-pending button {
      color: #b45309 !important;
    }
    body.theme-light #notif-menu {
      background-color: #ffffff !important;
      border-color: #e2e8f0 !important;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.12) !important;
    }
    body.theme-light #notif-menu .notif-item {
      background-color: #f8fafc !important;
      border-color: #e2e8f0 !important;
    }
    body.theme-light #notif-menu .text-slate-100,
    body.theme-light #notif-menu .text-slate-200 {
      color: #0f172a !important;
    }
    body.theme-light #notif-menu .text-slate-300 {
      color: #334155 !important;
    }
    body.theme-light #notif-menu .text-slate-400,
    body.theme-light #notif-menu .text-slate-500 {
      color: #64748b !important;
    }
    body.theme-light #notif-menu button.bg-slate-800 {
      background-color: #f1f5f9 !important;
      border: 1px solid #cbd5e1 !important;
      color: #334155 !important;
    }
    body.theme-light #notif-menu button.bg-slate-800:hover {
      background-color: #e2e8f0 !important;
      color: #0f172a !important;
    }

    /* Editor Toolbar in Light Mode */
    body.theme-light #editor-toolbar {
      background-color: #f8fafc;
      border-bottom-color: #e2e8f0;
      color: #475569;
    }
    body.theme-light #editor-toolbar button {
      color: #475569;
    }
    body.theme-light #editor-toolbar button:hover {
      background-color: #f1f5f9;
      color: #0f172a;
    }
    body.theme-light #editor-toolbar .toolbar-divider {
      background-color: #e2e8f0;
    }
    body.theme-light #sidebar-backdrop {
      background-color: rgba(15, 23, 42, 0.4) !important;
    }

    /* ── Contextual Comments & Floating Trigger ───────────────────────────── */
    .cm-comment-highlight {
      background: rgba(245, 158, 11, 0.22);
      border-bottom: 2px solid #f59e0b;
      cursor: pointer;
      border-radius: 2px;
      transition: background 0.15s ease;
    }
    .cm-comment-highlight:hover,
    .cm-comment-highlight.is-active {
      background: rgba(245, 158, 11, 0.42);
    }
    .preview-comment-highlight {
      background: rgba(245, 158, 11, 0.22);
      border-bottom: 2px solid #f59e0b;
      cursor: pointer;
      border-radius: 2px;
      transition: background 0.15s ease;
    }
    .preview-comment-highlight:hover,
    .preview-comment-highlight.is-active {
      background: rgba(245, 158, 11, 0.42);
    }

    /* Light mode comment highlight: high contrast, clear & crisp text */
    body.theme-light .cm-comment-highlight,
    body.theme-light .preview-comment-highlight {
      background-color: #fef08a !important; /* crisp warm yellow */
      border-bottom: 2px solid #f59e0b !important;
      color: #0f172a !important;           /* dark slate text so highlighted text is fully legible */
      border-radius: 2px;
    }
    body.theme-light .cm-comment-highlight:hover,
    body.theme-light .cm-comment-highlight.is-active,
    body.theme-light .preview-comment-highlight:hover,
    body.theme-light .preview-comment-highlight.is-active {
      background-color: #fde047 !important;
    }

    .cm-comment-gutter-marker {
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      height: 100%;
      color: #f59e0b;
      font-size: 11px;
      line-height: 1;
      transition: transform 0.15s ease;
    }
    .cm-comment-gutter-marker:hover {
      transform: scale(1.2);
    }

    body.theme-light #floating-comment-btn {
      background-color: #ffffff !important;
      border-color: #cbd5e1 !important;
      color: #0f172a !important;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.15) !important;
    }
    body.theme-light #floating-comment-btn:hover {
      background-color: #f8fafc !important;
      color: #d97706 !important;
    }
    body.theme-light #floating-suggest-btn {
      background-color: #ffffff !important;
      border-color: #10b981 !important;
      color: #059669 !important;
      box-shadow: 0 10px 25px -5px rgba(16, 185, 129, 0.2), 0 4px 6px -4px rgba(16, 185, 129, 0.1) !important;
    }
    body.theme-light #floating-suggest-btn:hover {
      background-color: #ecfdf5 !important;
      color: #047857 !important;
      border-color: #059669 !important;
    }

    /* Grouped floating bar: Comment + Suggest Edit share one segmented pill */
    #floating-selection-bar.grouped {
      gap: 0;
      background-color: #0f172a;
      border: 1px solid #334155;
      border-radius: 9999px;
      overflow: hidden;
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.35), 0 8px 10px -6px rgba(0, 0, 0, 0.3);
    }
    #floating-selection-bar.grouped #floating-comment-btn,
    #floating-selection-bar.grouped #floating-suggest-btn {
      border: 0 !important;
      border-radius: 0 !important;
      background-color: transparent !important;
      box-shadow: none !important;
    }
    #floating-selection-bar.grouped #floating-comment-btn:hover {
      background-color: #1e293b !important;
    }
    #floating-selection-bar.grouped #floating-suggest-btn {
      border-left: 1px solid #334155 !important;
    }
    #floating-selection-bar.grouped #floating-suggest-btn:hover {
      background-color: rgba(16, 185, 129, 0.14) !important;
    }
    body.theme-light #floating-selection-bar.grouped {
      background-color: #ffffff !important;
      border-color: #e2e8f0 !important;
      box-shadow: 0 10px 25px -5px rgba(15, 23, 42, 0.15), 0 4px 6px -2px rgba(15, 23, 42, 0.08) !important;
    }
    body.theme-light #floating-selection-bar.grouped #floating-comment-btn,
    body.theme-light #floating-selection-bar.grouped #floating-suggest-btn {
      border: 0 !important;
      border-radius: 0 !important;
      background-color: transparent !important;
      box-shadow: none !important;
    }
    body.theme-light #floating-selection-bar.grouped #floating-comment-btn:hover {
      background-color: #f1f5f9 !important;
      color: #d97706 !important;
    }
    body.theme-light #floating-selection-bar.grouped #floating-suggest-btn {
      border-left: 1px solid #e2e8f0 !important;
    }
    body.theme-light #floating-selection-bar.grouped #floating-suggest-btn:hover {
      background-color: #ecfdf5 !important;
      color: #047857 !important;
    }

    body.theme-light #comment-popover,
    body.theme-light .comment-card {
      background-color: #ffffff !important;
      border-color: #e2e8f0 !important;
      color: #0f172a !important;
      box-shadow: 0 20px 35px -8px rgba(0, 0, 0, 0.12) !important;
    }
    body.theme-light .comment-card textarea,
    body.theme-light .comment-card input {
      background-color: #f8fafc !important;
      border-color: #cbd5e1 !important;
      color: #0f172a !important;
    }
    body.theme-light .comment-card textarea::placeholder,
    body.theme-light .comment-card input::placeholder {
      color: #94a3b8 !important;
    }
    body.theme-light .comment-card .text-slate-100,
    body.theme-light .comment-card .text-slate-200 {
      color: #0f172a !important;
    }
    body.theme-light .comment-card .text-slate-300 {
      color: #334155 !important;
    }
    body.theme-light .comment-card .text-slate-400 {
      color: #64748b !important;
    }
    body.theme-light .comment-card .text-slate-500 {
      color: #64748b !important;
    }
    /* Comment quote box styling: warm amber tint in light mode */
    .comment-quote-box {
      background-color: rgba(30, 41, 59, 0.7);
      border-left: 3px solid #f59e0b;
      color: #cbd5e1;
    }
    body.theme-light .comment-quote-box,
    body.theme-light .comment-card .comment-quote-box,
    body.theme-light #comment-popover .comment-quote-box {
      background-color: #fef3c7 !important;
      color: #78350f !important;
      border-left: 3px solid #f59e0b !important;
    }
    body.theme-light .comment-card .border-slate-800,
    body.theme-light #comment-popover [class*="border-slate-700"] {
      border-color: #e2e8f0 !important;
    }
    body.theme-light .comment-card button:hover,
    body.theme-light #comment-popover button:hover {
      background-color: #f1f5f9 !important;
    }
    body.theme-light .comment-card .status-active,
    body.theme-light #comment-popover .status-active {
      background-color: #fef3c7 !important;
      border-color: #fcd34d !important;
      color: #b45309 !important;
    }
    body.theme-light .comment-card .status-resolved,
    body.theme-light #comment-popover .status-resolved {
      background-color: #ccfbf1 !important;
      border-color: #99f6e4 !important;
      color: #0f766e !important;
    }

    /* Document Loading Skeleton in Light Mode */
    body.theme-light #doc-loading-skeleton {
      background-color: #ffffff !important;
      color: #0f172a !important;
    }
    body.theme-light #doc-loading-skeleton .skeleton-pane-editor,
    body.theme-light #doc-loading-skeleton .skeleton-code-area,
    body.theme-light #doc-loading-skeleton .skeleton-pane-preview {
      background-color: #ffffff !important;
      border-color: #e2e8f0 !important;
    }
    /* Sub-header loading info in Light Mode - blends cleanly with top navigation */
    body.theme-light #doc-loading-skeleton > div:first-child,
    body.theme-light #doc-loading-skeleton .skeleton-subheader {
      background-color: #f8fafc !important;
      border-bottom-color: #e2e8f0 !important;
      color: #334155 !important;
    }
    body.theme-light #doc-loading-skeleton #skeleton-syncing-text,
    body.theme-light #doc-loading-skeleton > div:first-child span.text-slate-400 {
      color: #0f172a !important;
      font-weight: 700 !important;
    }
    body.theme-light #doc-loading-skeleton > div:first-child .text-slate-500 {
      color: #64748b !important;
    }
    body.theme-light #doc-loading-skeleton > div:first-child .bg-slate-700 {
      background-color: #cbd5e1 !important;
    }
    body.theme-light #doc-loading-skeleton > div:first-child div.text-slate-400,
    body.theme-light #doc-loading-skeleton #skeleton-connecting-text {
      color: #475569 !important;
    }
    /* Vertical and horizontal skeleton dividers */
    body.theme-light #doc-loading-skeleton .border-r,
    body.theme-light #doc-loading-skeleton .border-b,
    body.theme-light #doc-loading-skeleton [class*="border-slate-800"] {
      border-color: #e2e8f0 !important;
    }
    body.theme-light #doc-loading-skeleton [class*="bg-slate-800"] {
      background-color: #e2e8f0 !important;
    }
    body.theme-light #doc-loading-skeleton .skeleton-gutter {
      background-color: #f8fafc !important;
      border-color: #e2e8f0 !important;
      color: #94a3b8 !important;
    }
    body.theme-light #doc-loading-skeleton .skeleton-bar {
      background-color: #e2e8f0 !important;
    }
    body.theme-light #doc-loading-skeleton .skeleton-callout {
      background-color: #f8fafc !important;
      border-color: #e2e8f0 !important;
    }
    body.theme-light #doc-loading-skeleton .skeleton-code-block {
      border-left-color: #e2e8f0 !important;
    }
    body.theme-light #doc-loading-pill {
      background-color: rgba(255, 255, 255, 0.95) !important;
      border-color: #cbd5e1 !important;
      color: #0f172a !important;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1) !important;
    }
    body.theme-light #doc-loading-pill .text-slate-100 {
      color: #0f172a !important;
    }
    body.theme-light #doc-loading-pill .text-slate-400 {
      color: #64748b !important;
    }
    body.theme-light #doc-loading-pill .text-slate-500 {
      color: #94a3b8 !important;
    }
    body.theme-light #editor-sync-badge {
      background-color: #ecfdf5 !important;
      border-color: #a7f3d0 !important;
      color: #065f46 !important;
    }
    body.theme-light #editor-sync-badge.text-amber-400 {
      background-color: #fef3c7 !important;
      border-color: #fde68a !important;
      color: #92400e !important;
    }
    body.theme-light #editor-sync-badge.text-rose-400 {
      background-color: #ffe4e6 !important;
      border-color: #fecdd3 !important;
      color: #9f1239 !important;
    }

    /* ── Suggesting Mode & PR-Style Diffs ──────────────────────────────────── */
    .suggestion-del {
      background: rgba(244, 63, 94, 0.22);
      color: #fda4af;
      text-decoration: line-through;
      border-bottom: 2px solid #f43f5e;
      border-radius: 2px;
      cursor: pointer;
      transition: background 0.15s ease;
    }
    .suggestion-del:hover {
      background: rgba(244, 63, 94, 0.4);
    }
    .suggestion-add {
      background: rgba(16, 185, 129, 0.22);
      color: #6ee7b7;
      text-decoration: underline;
      border-bottom: 2px solid #10b981;
      border-radius: 2px;
      cursor: pointer;
      transition: background 0.15s ease;
    }
    .suggestion-add:hover {
      background: rgba(16, 185, 129, 0.4);
    }
    .preview-suggestion-del {
      background: rgba(244, 63, 94, 0.22);
      color: #fda4af;
      text-decoration: line-through;
      border-bottom: 2px solid #f43f5e;
      border-radius: 2px;
      cursor: pointer;
      padding: 0 2px;
    }
    .preview-suggestion-add {
      background: rgba(16, 185, 129, 0.22);
      color: #6ee7b7;
      text-decoration: none;
      border-bottom: 2px solid #10b981;
      border-radius: 2px;
      cursor: pointer;
      padding: 0 2px;
      font-weight: 500;
    }
    .cm-suggestion-gutter-marker {
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      height: 100%;
      color: #10b981;
      font-size: 11px;
      line-height: 1;
      transition: transform 0.15s ease;
    }
    .cm-suggestion-gutter-marker:hover {
      transform: scale(1.2);
    }

    /* Light mode suggestions overrides */
    body.theme-light .suggestion-del,
    body.theme-light .preview-suggestion-del {
      background-color: #ffe4e6 !important;
      color: #be123c !important;
      border-bottom: 2px solid #f43f5e !important;
    }
    body.theme-light .suggestion-add,
    body.theme-light .preview-suggestion-add {
      background-color: #d1fae5 !important;
      color: #065f46 !important;
      border-bottom: 2px solid #10b981 !important;
    }
    body.theme-light #suggestions-drawer,
    body.theme-light #suggestion-popover,
    body.theme-light .suggestion-card {
      background-color: #ffffff !important;
      border-color: #e2e8f0 !important;
      color: #0f172a !important;
      box-shadow: 0 20px 35px -8px rgba(0, 0, 0, 0.12) !important;
    }
    body.theme-light #suggestion-popover textarea,
    body.theme-light #suggestion-popover input,
    body.theme-light .suggestion-card textarea,
    body.theme-light .suggestion-card input {
      background-color: #f8fafc !important;
      border-color: #cbd5e1 !important;
      color: #0f172a !important;
    }
    body.theme-light #suggestion-popover textarea:focus,
    body.theme-light #suggestion-popover input:focus,
    body.theme-light .suggestion-card textarea:focus,
    body.theme-light .suggestion-card input:focus {
      background-color: #ffffff !important;
      border-color: #10b981 !important;
    }
    body.theme-light #suggestion-popover textarea::placeholder,
    body.theme-light #suggestion-popover input::placeholder,
    body.theme-light .suggestion-card textarea::placeholder,
    body.theme-light .suggestion-card input::placeholder {
      color: #94a3b8 !important;
    }
    body.theme-light #suggestion-popover label {
      color: #64748b !important;
    }
    body.theme-light #suggestion-popover .border-slate-800 {
      border-color: #e2e8f0 !important;
    }
    body.theme-light #suggestion-popover button.text-slate-400 {
      color: #64748b !important;
    }
    body.theme-light #suggestion-popover button.text-slate-400:hover {
      background-color: #f1f5f9 !important;
      color: #0f172a !important;
    }
    body.theme-light #suggestion-popover del {
      color: #be123c !important;
    }
    body.theme-light #suggestion-popover div[class*="bg-rose-500"] {
      background-color: #fff1f2 !important;
      border-left-color: #f43f5e !important;
      color: #be123c !important;
    }
    body.theme-light #suggestions-drawer {
      border-left-color: #e2e8f0 !important;
    }
    body.theme-light #suggestions-drawer > div:first-child {
      border-bottom-color: #e2e8f0 !important;
    }
    body.theme-light #suggestions-drawer div[class*="bg-slate-950"] {
      background-color: #f8fafc !important;
      border-bottom-color: #e2e8f0 !important;
    }
    body.theme-light #suggestions-drawer .text-slate-100 {
      color: #0f172a !important;
    }
    body.theme-light #suggestions-drawer .text-slate-300 {
      color: #475569 !important;
    }
    body.theme-light #suggestions-drawer .text-slate-400 {
      color: #64748b !important;
    }
    body.theme-light #suggestions-drawer .text-slate-500 {
      color: #94a3b8 !important;
    }
    body.theme-light #suggestions-drawer button:has([data-lucide="x"]):hover {
      background-color: #f1f5f9 !important;
      color: #0f172a !important;
    }
    body.theme-light #suggestions-drawer div[class*="bg-slate-800"] {
      background-color: #f1f5f9 !important;
      border-color: #cbd5e1 !important;
    }
    body.theme-light #suggestions-drawer .inspector-tab-active {
      background-color: #ecfdf5 !important;
      color: #047857 !important;
      border-color: #a7f3d0 !important;
    }
    body.theme-light #suggestions-drawer .inspector-tab-active.tab-amber {
      background-color: #fffbeb !important;
      color: #b45309 !important;
      border-color: #fde68a !important;
    }
    body.theme-light #suggestions-drawer .inspector-tab-inactive {
      color: #64748b !important;
    }
    body.theme-light #suggestions-drawer .inspector-tab-inactive:hover {
      background-color: #f1f5f9 !important;
      color: #0f172a !important;
    }
    body.theme-light #suggestions-drawer .inspector-filter-active {
      background-color: #fffbeb !important;
      color: #b45309 !important;
      border-color: #fde68a !important;
    }
    body.theme-light #suggestions-drawer .inspector-filter-inactive {
      color: #64748b !important;
    }
    body.theme-light #suggestions-drawer .inspector-filter-inactive:hover {
      background-color: #f1f5f9 !important;
      color: #0f172a !important;
    }
    body.theme-light #suggestions-drawer .inspector-tab-active.tab-sky {
      background-color: #e0f2fe !important;
      color: #0369a1 !important;
      border-color: #bae6fd !important;
    }
    body.theme-light #version-label-input {
      background-color: #f8fafc !important;
      border-color: #cbd5e1 !important;
      color: #0f172a !important;
    }
    body.theme-light #version-label-input::placeholder {
      color: #94a3b8 !important;
    }
    body.theme-light #suggestions-drawer .version-badge {
      background-color: #f1f5f9 !important;
      color: #334155 !important;
      border-color: #cbd5e1 !important;
    }
    body.theme-light #suggestions-drawer .version-badge.vb-restored,
    body.theme-light #suggestions-drawer .version-badge.vb-restore {
      background-color: #fffbeb !important;
      color: #b45309 !important;
      border-color: #fde68a !important;
    }
    body.theme-light #suggestions-drawer .version-badge.vb-restore-backup {
      background-color: #fff1f2 !important;
      color: #be123c !important;
      border-color: #fecdd3 !important;
    }
    body.theme-light #suggestions-drawer .version-badge.vb-manual {
      background-color: #ecfdf5 !important;
      color: #047857 !important;
      border-color: #a7f3d0 !important;
    }
    body.theme-light #suggestions-drawer .version-badge.vb-initial {
      background-color: #e0f2fe !important;
      color: #0369a1 !important;
      border-color: #bae6fd !important;
    }

    /* Version preview / diff */
    .version-line {
      display: block;
      white-space: pre-wrap;
      word-break: break-word;
      padding: 0 6px;
      border-radius: 2px;
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 12px;
      line-height: 1.6;
    }
    .version-line-add {
      background-color: rgba(16, 185, 129, 0.14);
      color: #6ee7b7;
    }
    .version-line-del {
      background-color: rgba(244, 63, 94, 0.14);
      color: #fda4af;
      text-decoration: line-through;
    }
    .version-line-same {
      color: #94a3b8;
    }
    .version-line-omit {
      color: #64748b;
      font-style: italic;
      padding: 2px 6px;
      font-size: 11px;
    }
    body.theme-light .version-line-add {
      background-color: #dcfce7 !important;
      color: #166534 !important;
    }
    body.theme-light .version-line-del {
      background-color: #ffe4e6 !important;
      color: #be123c !important;
    }
    body.theme-light .version-line-same {
      color: #475569 !important;
    }
    body.theme-light .version-line-omit {
      color: #94a3b8 !important;
    }
    body.theme-light #version-preview-modal .version-modal-card {
      background-color: #ffffff !important;
      border-color: #e2e8f0 !important;
    }
    body.theme-light #version-preview-modal #version-preview-title {
      color: #0f172a !important;
    }
    body.theme-light #version-preview-modal #version-preview-meta,
    body.theme-light #version-preview-modal .text-slate-500 {
      color: #64748b !important;
    }
    body.theme-light #version-preview-modal .border-slate-800 {
      border-color: #e2e8f0 !important;
    }
    body.theme-light #version-preview-modal #version-preview-body {
      background-color: #f8fafc !important;
      color: #0f172a !important;
    }
    body.theme-light #version-preview-modal #version-preview-body pre,
    body.theme-light #version-preview-modal #version-preview-body code,
    body.theme-light #version-preview-modal #version-preview-body .version-line-same {
      color: #0f172a !important;
    }
    body.theme-light #version-preview-modal .version-tab-active {
      background-color: #e0f2fe !important;
      color: #0369a1 !important;
      border-color: #bae6fd !important;
    }
    body.theme-light #version-preview-modal .version-tab-inactive {
      color: #64748b !important;
    }
    body.theme-light #version-preview-modal button.text-slate-300 {
      color: #334155 !important;
    }
    body.theme-light #version-preview-modal button:hover {
      background-color: #f1f5f9 !important;
    }
    body.theme-light #suggestions-drawer .inspector-card {
      background-color: #ffffff !important;
      border-color: #e2e8f0 !important;
      color: #0f172a !important;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -2px rgba(0, 0, 0, 0.05) !important;
    }
    body.theme-light #suggestions-drawer .inspector-card:hover {
      border-color: #cbd5e1 !important;
    }
    body.theme-light #suggestions-drawer .inspector-card .text-slate-100,
    body.theme-light #suggestions-drawer .inspector-card .text-slate-200 {
      color: #0f172a !important;
    }
    body.theme-light #suggestions-drawer .inspector-card .text-slate-300 {
      color: #334155 !important;
    }
    body.theme-light #suggestions-drawer .inspector-card .text-slate-400,
    body.theme-light #suggestions-drawer .inspector-card .text-slate-500 {
      color: #64748b !important;
    }
    body.theme-light #suggestions-drawer .inspector-card div[class*="bg-slate-950"],
    body.theme-light #suggestions-drawer .inspector-card p[class*="bg-slate-950"] {
      background-color: #f8fafc !important;
      border-color: #e2e8f0 !important;
      color: #334155 !important;
    }
    body.theme-light #suggestions-drawer .inspector-card input {
      background-color: #f8fafc !important;
      border-color: #cbd5e1 !important;
      color: #0f172a !important;
    }
    body.theme-light #suggestions-drawer .inspector-card input::placeholder {
      color: #94a3b8 !important;
    }
    body.theme-light #suggestions-drawer .inspector-card .comment-quote-box {
      background-color: #fef3c7 !important;
      border-left-color: #f59e0b !important;
      color: #92400e !important;
    }
    body.theme-light #suggestions-drawer .border-b,
    body.theme-light #suggestions-drawer .border-t,
    body.theme-light .suggestion-card .border-slate-800,
    body.theme-light .suggestion-card [class*="border-slate-700"] {
      border-color: #e2e8f0 !important;
    }
    body.theme-light .suggestion-card {
      background-color: #ffffff !important;
      border-color: #e2e8f0 !important;
      color: #0f172a !important;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -2px rgba(0, 0, 0, 0.05) !important;
    }
    body.theme-light .suggestion-card:hover {
      border-color: #cbd5e1 !important;
    }
    body.theme-light .suggestion-card div[class*="bg-slate-950"],
    body.theme-light .suggestion-card p[class*="bg-slate-950"] {
      background-color: #f8fafc !important;
      border-color: #e2e8f0 !important;
      color: #334155 !important;
    }
    body.theme-light .suggestion-card button.bg-slate-800 {
      background-color: #f1f5f9 !important;
      border-color: #cbd5e1 !important;
      color: #334155 !important;
    }
    body.theme-light .suggestion-card button.bg-slate-800:hover {
      background-color: #e2e8f0 !important;
      color: #0f172a !important;
    }
    body.theme-light .suggestion-card .text-slate-100,
    body.theme-light .suggestion-card .text-slate-200 {
      color: #0f172a !important;
    }
    body.theme-light .suggestion-card .text-slate-300 {
      color: #334155 !important;
    }
    body.theme-light .suggestion-card .text-slate-400,
    body.theme-light .suggestion-card .text-slate-500 {
      color: #64748b !important;
    }
    body.theme-light .suggestion-diff-del {
      background-color: #ffe4e6 !important;
      color: #9f1239 !important;
      border-left-color: #f43f5e !important;
    }
    body.theme-light .suggestion-diff-add {
      background-color: #ecfdf5 !important;
      color: #065f46 !important;
      border-left-color: #10b981 !important;
    }

    /* ── Fase 3 Redesign System Overlay (Tokens, Surfaces, Motion, Responsive) ── */
${DESIGN_TOKENS_CSS}
    html.theme-anim body, html.theme-anim body * {
      transition: background-color 200ms ease, border-color 200ms ease, color 200ms ease, fill 200ms ease !important;
    }
    body {
      background-color: var(--bg-app);
      color: var(--text);
      font-family: var(--font-sans);
    }
    header.app-top {
      height: 56px;
      border-bottom: 1px solid var(--border);
      background: var(--surface);
    }
    html:not([data-theme="light"]) header.app-top {
      background: color-mix(in srgb, var(--slate-900) 92%, var(--slate-800));
    }
    html[data-theme="light"] header.app-top {
      background: rgba(255, 255, 255, 0.96);
    }
    .app-logo-mark {
      border-radius: 8px;
      box-shadow: 0 6px 16px -6px rgba(16, 185, 129, 0.45);
      transition: transform var(--dur-3) var(--ease-spring);
    }
    a:hover .app-logo-mark {
      transform: rotate(-6deg) scale(1.06);
    }
    .azmd-wordmark {
      height: 18px;
      width: auto;
      display: block;
    }
    .azmd-az { fill: #F1F5F9; transition: fill 0.18s ease; }
    .azmd-md { fill: #34D399; transition: fill 0.18s ease; }
    html[data-theme="light"] .azmd-az,
    body.theme-light .azmd-az { fill: #0F172A; }
    html[data-theme="light"] .azmd-md,
    body.theme-light .azmd-md { fill: #047857; }
    /* Sliding segmented view control */
    .view-seg {
      position: relative;
      display: inline-flex;
      align-items: center;
      padding: 3px;
      border-radius: var(--r-sm);
      background: var(--surface-2);
      border: 1px solid var(--border);
    }
    .view-seg button {
      position: relative;
      z-index: 1;
      height: 26px;
      padding: 0 10px;
      border-radius: 6px;
      font-size: 12px;
      font-weight: 700;
      transition: color var(--dur-2);
    }
    .view-seg .seg-thumb {
      position: absolute;
      z-index: 0;
      top: 3px;
      bottom: 3px;
      left: 0;
      width: 0;
      border-radius: 6px;
      background: var(--surface);
      box-shadow: var(--shadow-sm), inset 0 0 0 1px var(--border-2);
      transition: transform var(--dur-3) var(--ease-spring), width var(--dur-3) var(--ease-spring);
      pointer-events: none;
    }
    html[data-theme="light"] .view-seg .seg-thumb {
      background: #ffffff;
    }
    .view-seg button.active-view-btn,
    body.theme-light .view-seg button.active-view-btn {
      background: transparent !important;
      box-shadow: none !important;
      color: var(--text) !important;
    }
    /* Mode button state tints */
    #mode-switcher-btn {
      height: 32px;
      border-radius: var(--r-sm);
      transition: all var(--dur-2) var(--ease-out);
    }
    #mode-switcher-btn[data-mode="suggesting"] {
      border-color: rgba(245, 158, 11, 0.45) !important;
      background: var(--amber-tint) !important;
      color: var(--amber-text) !important;
    }
    #mode-switcher-btn[data-mode="viewing"] {
      border-color: rgba(14, 165, 233, 0.45) !important;
      background: var(--sky-tint) !important;
      color: var(--sky-text) !important;
    }
    /* Primary Share CTA */
    #share-btn {
      position: relative;
      overflow: hidden;
      background: var(--brand) !important;
      color: var(--brand-ink) !important;
      border-color: transparent !important;
      box-shadow: var(--shadow-brand), inset 0 1px 0 rgba(255, 255, 255, 0.25);
      transition: transform var(--dur-2) var(--ease-spring), background-color var(--dur-2), box-shadow var(--dur-2);
    }
    #share-btn::after {
      content: "";
      position: absolute;
      inset: 0;
      background: linear-gradient(120deg, transparent 30%, rgba(255, 255, 255, 0.28) 50%, transparent 70%);
      transform: translateX(-110%);
      transition: transform 0.6s var(--ease-out);
      pointer-events: none;
    }
    #share-btn:hover::after {
      transform: translateX(110%);
    }
    #share-btn:hover {
      background: var(--brand-hover) !important;
      transform: translateY(-1px);
      box-shadow: 0 12px 28px -8px rgba(16, 185, 129, 0.55);
    }
    #share-btn:active {
      transform: translateY(0) scale(0.97) !important;
    }
    html[data-theme="light"] #share-btn {
      background: var(--brand-600) !important;
      color: #ffffff !important;
    }
    html[data-theme="light"] #share-btn:hover {
      background: var(--brand-500) !important;
    }
    #suggestions-toggle-btn[aria-pressed="true"] {
      background: var(--brand-tint) !important;
      border-color: var(--brand-line) !important;
      color: var(--brand-text) !important;
    }
    #notif-btn:hover svg {
      animation: app-bell-ring 0.6s ease;
    }
    @keyframes app-bell-ring {
      20% { transform: rotate(14deg); }
      40% { transform: rotate(-12deg); }
      60% { transform: rotate(8deg); }
      80% { transform: rotate(-4deg); }
    }
    /* Mobile sub-bar */
    .app-subbar {
      display: none;
      align-items: center;
      gap: 8px;
      height: 44px;
      padding: 0 10px;
      border-bottom: 1px solid var(--border);
      background: var(--surface);
      flex: none;
      z-index: 35;
    }
    @media (max-width: 639px) {
      .app-subbar { display: flex; }
    }
    /* Sidebar & doc items */
    #doc-sidebar {
      background: var(--surface);
      border-right-color: var(--border);
    }
    #new-doc-btn {
      background: var(--brand-tint);
      color: var(--brand-text);
      border-color: var(--brand-line);
      border-radius: var(--r-md);
      transition: background var(--dur-2), transform var(--dur-2) var(--ease-spring);
    }
    #new-doc-btn:hover {
      background: var(--brand-tint-2);
    }
    #new-doc-btn svg {
      transition: transform 0.35s var(--ease-spring);
    }
    #new-doc-btn:hover svg {
      transform: rotate(90deg);
    }
    .doc-item-row {
      position: relative;
      border-radius: var(--r-sm);
      transition: background var(--dur-2), color var(--dur-2), transform var(--dur-2) var(--ease-out);
    }
    .doc-item-row.is-active::before {
      content: "";
      position: absolute;
      left: 0;
      top: 6px;
      bottom: 6px;
      width: 3px;
      border-radius: 0 3px 3px 0;
      background: var(--brand);
    }
    /* Interactive split handle */
    .split-handle {
      width: 5px;
      margin: 0 -2px;
      flex: none;
      position: relative;
      z-index: 15;
      cursor: col-resize;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: background var(--dur-2);
    }
    .split-handle::before {
      content: "";
      position: absolute;
      inset: 0 2px;
      background: var(--border);
      transition: background var(--dur-2);
    }
    .split-handle i {
      position: relative;
      z-index: 1;
      width: 4px;
      height: 38px;
      border-radius: 4px;
      background: var(--border-2);
      opacity: 0;
      transition: opacity var(--dur-2), background var(--dur-2);
    }
    .split-handle:hover::before,
    .split-handle.dragging::before {
      background: var(--brand-line);
    }
    .split-handle:hover i,
    .split-handle.dragging i {
      opacity: 1;
      background: var(--brand);
    }
    @media (max-width: 767px) {
      .split-handle { display: none !important; }
    }
    /* Live dot indicator */
    .live-dot {
      position: relative;
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--brand);
      flex: none;
      display: inline-block;
    }
    .live-dot::after {
      content: "";
      position: absolute;
      inset: 0;
      border-radius: 50%;
      background: var(--brand);
      animation: app-ping 1.8s var(--ease-out) infinite;
    }
    @keyframes app-ping {
      0% { transform: scale(1); opacity: 0.75; }
      80%, 100% { transform: scale(2.8); opacity: 0; }
    }
    /* Inspector drawer & cards polish + smooth slide/width transitions */
    #suggestions-drawer {
      background: var(--surface);
      border-left-color: var(--border);
    }
    @media (max-width: 767px) {
      #suggestions-drawer {
        transform: translateX(100%);
        opacity: 0;
        pointer-events: none;
        transition: transform var(--dur-3) var(--ease-out), opacity var(--dur-2) var(--ease-out) !important;
      }
      #suggestions-drawer.insp-open {
        transform: translateX(0);
        opacity: 1;
        pointer-events: auto;
      }
    }
    @media (min-width: 768px) {
      #suggestions-drawer {
        width: 0;
        min-width: 0;
        opacity: 0;
        overflow: hidden;
        border-left-width: 0;
        pointer-events: none;
        transition: width var(--dur-3) var(--ease-out), opacity var(--dur-2) var(--ease-out), border-color var(--dur-2) !important;
      }
      #suggestions-drawer.insp-open {
        width: 340px;
        opacity: 1;
        border-left-width: 1px;
        pointer-events: auto;
      }
    }
    #suggestions-drawer .inspector-card {
      border-radius: 14px;
      transition: border-color var(--dur-2), box-shadow var(--dur-2), transform var(--dur-2) var(--ease-out);
    }
    #suggestions-drawer .inspector-card:hover {
      box-shadow: var(--shadow-md);
      transform: translateY(-1px);
    }
    @keyframes app-th-in {
      from { opacity: 0; transform: translateY(8px); }
      to { opacity: 1; transform: none; }
    }
    @keyframes app-enter-up {
      from { opacity: 0; transform: translateY(8px); }
      to { opacity: 1; transform: none; }
    }
    #suggestions-drawer.insp-open .inspector-card {
      animation: app-th-in 0.28s var(--ease-out) both;
    }
    #suggestions-drawer.insp-open .inspector-card:nth-child(1) { animation-delay: 30ms; }
    #suggestions-drawer.insp-open .inspector-card:nth-child(2) { animation-delay: 75ms; }
    #suggestions-drawer.insp-open .inspector-card:nth-child(3) { animation-delay: 120ms; }
    #suggestions-drawer.insp-open .inspector-card:nth-child(4) { animation-delay: 165ms; }
    #suggestions-drawer.insp-open .inspector-card:nth-child(5) { animation-delay: 210ms; }
    .app-tab-enter {
      animation: app-th-in 0.26s var(--ease-out) both;
    }

    /* Animated pop menus, backdrops, modals & toast */
    .app-pop-menu {
      opacity: 0;
      transform: translateY(-6px) scale(0.96);
      transform-origin: top right;
      visibility: hidden;
      pointer-events: none;
      transition: opacity var(--dur-1) var(--ease-out), transform var(--dur-2) var(--ease-spring), visibility var(--dur-2);
    }
    #mode-dropdown.app-pop-menu {
      transform-origin: top left;
    }
    .app-pop-menu.is-open {
      opacity: 1;
      transform: none;
      visibility: visible;
      pointer-events: auto;
    }
    .app-backdrop {
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
      transition: opacity 0.22s var(--ease-out), visibility 0.22s;
    }
    .app-backdrop.is-open {
      opacity: 1;
      visibility: visible;
      pointer-events: auto;
    }
    .app-modal {
      backdrop-filter: blur(6px);
      -webkit-backdrop-filter: blur(6px);
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
      transition: opacity 0.22s var(--ease-out), visibility 0.22s;
    }
    .app-modal.is-open {
      opacity: 1;
      visibility: visible;
      pointer-events: auto;
    }
    .app-modal > div {
      border-radius: var(--r-xl);
      box-shadow: var(--shadow-lg);
      transform: translateY(12px) scale(0.96);
      opacity: 0;
      transition: transform 0.28s var(--ease-spring), opacity 0.2s var(--ease-out);
    }
    .app-modal.is-open > div {
      transform: none;
      opacity: 1;
    }
    .app-toast {
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
      transform: translateY(14px) scale(0.96);
      transition: opacity 0.22s var(--ease-out), transform 0.28s var(--ease-spring), visibility 0.22s;
    }
    .app-toast.is-open {
      opacity: 1;
      visibility: visible;
      pointer-events: auto;
      transform: none;
    }
    .app-toast-bar {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      height: 2px;
      background: var(--brand);
      transform-origin: left center;
      transform: scaleX(0);
    }
    .app-toast.is-open .app-toast-bar {
      animation: app-toast-bar 3s linear forwards;
    }
    @keyframes app-toast-bar {
      from { transform: scaleX(1); }
      to { transform: scaleX(0); }
    }
    #share-copy-link-btn.is-copied {
      border-color: var(--brand-line) !important;
      background: var(--brand-tint) !important;
      color: var(--brand-text) !important;
    }

    /* ── 1:1 Redesign Visual Parity Rules (dash-1440, inspector-1440, share-1440, dash-390) ── */
    header.app-top {
      padding: 0 12px !important;
      gap: 10px !important;
    }
    .app-vsep {
      width: 1px;
      height: 22px;
      background: var(--border-2);
      margin: 0 2px;
      flex: none;
    }
    .app-icon-box {
      width: 34px !important;
      height: 34px !important;
      padding: 0 !important;
      display: inline-grid;
      place-items: center !important;
      border-radius: var(--r-sm) !important;
      border: 1px solid var(--border-2) !important;
      background: var(--surface) !important;
      color: var(--text-2) !important;
      transition: transform var(--dur-2) var(--ease-spring), background-color var(--dur-2), color var(--dur-2), border-color var(--dur-2);
    }
    .app-icon-box:hover {
      background: var(--surface-2) !important;
      color: var(--text) !important;
      transform: translateY(-1px);
    }
    .app-icon-box:active {
      transform: scale(0.94) !important;
    }
    @media (max-width: 639px) {
      #theme-toggle-btn { display: none !important; }
    }
    @media (min-width: 640px) {
      #m-theme-btn { display: none !important; }
    }
    .app-icon-box.plain {
      border-color: transparent !important;
      background: transparent !important;
    }
    .app-icon-box.plain:hover {
      background: var(--surface-2) !important;
    }
    .app-theme-btn {
      position: relative;
      overflow: hidden;
    }
    .app-theme-btn svg {
      position: absolute;
      transition: transform 0.5s var(--ease-spring), opacity var(--dur-2);
    }
    .app-theme-btn .sun { color: var(--amber-400); }
    .app-theme-btn .moon { color: var(--indigo-500); transform: translateY(22px) rotate(-90deg); opacity: 0; }
    html[data-theme="light"] .app-theme-btn .sun { transform: translateY(-22px) rotate(90deg); opacity: 0; }
    html[data-theme="light"] .app-theme-btn .moon { transform: none; opacity: 1; }

    #suggestions-toggle-btn {
      height: 32px !important;
      padding: 0 12px !important;
      border-radius: var(--r-sm) !important;
      border: 1px solid var(--border-2) !important;
      background: var(--surface) !important;
      color: var(--text) !important;
      font-size: 12.5px !important;
      font-weight: 700 !important;
    }
    #suggestions-toggle-btn:hover {
      background: var(--surface-2) !important;
    }
    #share-btn {
      height: 32px !important;
      padding: 0 12px !important;
      border-radius: var(--r-sm) !important;
      font-size: 12.5px !important;
      font-weight: 700 !important;
    }
    @media (max-width: 639px) {
      #view-seg, #mode-switcher-container, #suggestions-toggle-btn, #notif-btn { display: none !important; }
      #share-btn { width: 34px !important; height: 34px !important; padding: 0 !important; justify-content: center; }
    }
    .app-subbar {
      height: 46px;
      padding: 0 10px;
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      gap: 8px;
    }
    .app-subbar .sub-seg {
      position: relative;
      display: inline-flex;
      padding: 3px;
      border-radius: var(--r-sm);
      background: var(--surface-2);
      border: 1px solid var(--border);
    }
    .app-subbar .sub-seg button {
      height: 26px;
      padding: 0 10px;
      border-radius: 6px;
      font-size: 12px;
      font-weight: 700;
      color: var(--muted);
      transition: background var(--dur-2), color var(--dur-2);
    }
    .app-subbar .sub-seg button.is-active {
      background: var(--surface);
      color: var(--text);
      box-shadow: var(--shadow-sm), inset 0 0 0 1px var(--border-2);
    }
    html[data-theme="light"] .app-subbar .sub-seg button.is-active {
      background: #ffffff;
    }

    /* Live sync pill */
    .sync-live-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      height: 20px;
      padding: 0 8px;
      border-radius: 999px;
      font-size: 10.5px;
      font-weight: 700;
      background: var(--brand-tint);
      color: var(--brand-text);
      border: 1px solid var(--brand-line);
      white-space: nowrap;
    }
    .sync-live-pill.is-busy {
      background: var(--amber-tint);
      color: var(--amber-text);
      border-color: rgba(245, 158, 11, 0.35);
    }
    .sync-live-pill.is-off {
      background: var(--rose-tint);
      color: var(--rose-text);
      border-color: rgba(244, 63, 94, 0.35);
    }
    .sync-live-pill.is-idle {
      background: var(--surface-2);
      color: var(--muted);
      border-color: var(--border);
    }

    /* Sidebar 1:1 styling & smooth collapse + sliding hover */
    @media (min-width: 768px) {
      #doc-sidebar {
        width: 256px !important;
        background: var(--surface) !important;
        transition: margin-left var(--dur-3) var(--ease-out), opacity var(--dur-2) var(--ease-out) !important;
      }
      #doc-sidebar.side-closed {
        margin-left: -256px !important;
        opacity: 0 !important;
        pointer-events: none !important;
      }
    }
    @media (max-width: 767px) {
      #doc-sidebar {
        transition: transform var(--dur-3) var(--ease-out) !important;
      }
    }
    .doc-hover {
      position: absolute;
      left: 0;
      right: 0;
      top: 0;
      height: 34px;
      border-radius: var(--r-sm);
      background: var(--surface-2);
      opacity: 0;
      pointer-events: none;
      z-index: 0;
      transition: transform var(--dur-2) var(--ease-out), height var(--dur-2) var(--ease-out), opacity var(--dur-1);
    }
    .doc-item-row {
      z-index: 1;
    }
    .doc-item-row.doc-enter {
      animation: app-enter-up 0.38s var(--ease-out) both;
      animation-delay: calc(var(--i, 0) * 32ms);
    }
    .doc-item-row:active {
      transform: scale(0.985);
    }
    #doc-sidebar .side-top { padding: 12px !important; border-bottom: 0 !important; }
    #new-doc-btn {
      height: 40px !important;
      border-radius: var(--r-md) !important;
      font-size: 13px !important;
      font-weight: 700 !important;
    }
    .doc-item-row {
      height: 34px !important;
      padding: 0 10px !important;
      border-radius: var(--r-sm) !important;
      border: 0 !important;
      font-size: 12.5px !important;
      font-weight: 600 !important;
      color: var(--text-2) !important;
    }
    .doc-item-row:hover {
      background: transparent !important;
      color: var(--text) !important;
    }
    .doc-item-row.is-active {
      background: var(--brand-tint) !important;
      color: var(--brand-text) !important;
      box-shadow: inset 0 0 0 1px rgba(16, 185, 129, 0.18) !important;
    }
    html[data-theme="light"] .doc-item-row.is-active {
      background: var(--brand-50) !important;
      color: var(--brand-700) !important;
    }

    /* Editor & Preview 1:1 surfaces, typography & smooth view transitions */
    main.app-main {
      background: var(--bg-app) !important;
    }
    html[data-theme="light"] main.app-main {
      background: #ffffff !important;
    }
    #pane-editor, #pane-preview {
      background: var(--bg-app) !important;
      border-color: var(--border) !important;
      min-width: 0;
      flex: 1 1 50%;
      transition: flex-basis 0.36s var(--ease-out), max-width 0.36s var(--ease-out), opacity 0.22s var(--ease-out), border-color 0.22s var(--ease-out);
    }
    main.app-main.is-resizing #pane-editor,
    main.app-main.is-resizing #pane-preview {
      transition: none !important;
    }
    main.app-main[data-view="raw"] #pane-editor {
      flex: 1 1 100% !important;
      max-width: 100% !important;
      opacity: 1 !important;
      border-right-color: transparent !important;
    }
    main.app-main[data-view="raw"] #pane-preview {
      flex: 0 0 0% !important;
      max-width: 0 !important;
      opacity: 0 !important;
      pointer-events: none !important;
      overflow: hidden !important;
    }
    main.app-main[data-view="preview"] #pane-preview {
      flex: 1 1 100% !important;
      max-width: 100% !important;
      opacity: 1 !important;
    }
    main.app-main[data-view="preview"] #pane-editor {
      flex: 0 0 0% !important;
      max-width: 0 !important;
      opacity: 0 !important;
      pointer-events: none !important;
      overflow: hidden !important;
      border-right-width: 0 !important;
    }
    .split-handle.is-collapsed {
      width: 0 !important;
      margin: 0 !important;
      opacity: 0 !important;
      pointer-events: none !important;
    }
    html[data-theme="light"] #pane-editor,
    html[data-theme="light"] #pane-preview {
      background: #ffffff !important;
    }
    #pane-editor > div:first-child,
    #pane-preview > div:first-child {
      height: 38px !important;
      padding: 0 14px !important;
      background: transparent !important;
      border-bottom: 1px solid var(--border) !important;
    }
    #editor-toolbar {
      height: 38px !important;
      padding: 0 8px !important;
      background: transparent !important;
      border-bottom: 1px solid var(--border) !important;
    }
    #editor-toolbar button {
      width: 30px;
      height: 28px;
      display: inline-grid;
      place-items: center;
      border-radius: 7px;
      color: var(--muted);
    }
    #editor-toolbar button:hover {
      background: var(--surface-2) !important;
      color: var(--text) !important;
    }
    #cm-editor {
      background: var(--bg-app) !important;
    }
    html[data-theme="light"] #cm-editor {
      background: #ffffff !important;
    }
    .md-preview {
      font-size: 14px !important;
      line-height: 1.75 !important;
      color: var(--text-2) !important;
    }
    .md-preview h1,
    body.theme-light .md-preview h1 {
      font-size: 30px !important;
      font-weight: 800 !important;
      letter-spacing: -0.02em !important;
      line-height: 1.25 !important;
      margin: 0 0 18px !important;
      padding-bottom: 0 !important;
      border-bottom: 0 !important;
      background: var(--h-grad) !important;
      -webkit-background-clip: text !important;
      background-clip: text !important;
      -webkit-text-fill-color: transparent !important;
      color: transparent !important;
      width: fit-content;
    }
    .md-preview h2,
    body.theme-light .md-preview h2 {
      font-size: 21px !important;
      font-weight: 800 !important;
      letter-spacing: -0.02em !important;
      line-height: 1.25 !important;
      margin: 28px 0 10px !important;
      padding-left: 12px !important;
      border-left: 3px solid var(--sky-500) !important;
      background: var(--h-grad) !important;
      -webkit-background-clip: text !important;
      background-clip: text !important;
      -webkit-text-fill-color: transparent !important;
      color: transparent !important;
      width: fit-content;
    }
    .md-preview h3,
    body.theme-light .md-preview h3 {
      font-size: 16px !important;
      font-weight: 700 !important;
      margin: 20px 0 8px !important;
      background: var(--h-grad) !important;
      -webkit-background-clip: text !important;
      background-clip: text !important;
      -webkit-text-fill-color: transparent !important;
      color: transparent !important;
      width: fit-content;
    }
    .md-preview code {
      font-family: var(--font-mono) !important;
      font-size: 0.84em !important;
      padding: 2px 7px !important;
      border-radius: 6px !important;
      background: var(--sky-tint) !important;
      color: var(--sky-text) !important;
      border: 1px solid rgba(14, 165, 233, 0.25) !important;
    }
    .md-preview pre {
      border-radius: 12px !important;
      background: var(--slate-950) !important;
      border: 1px solid var(--border-2) !important;
    }
    html[data-theme="light"] .md-preview pre {
      background: var(--slate-900) !important;
    }
    .md-preview pre code {
      background: transparent !important;
      border: 0 !important;
      color: var(--slate-200) !important;
      padding: 0 !important;
    }
    .md-preview table {
      border-collapse: separate !important;
      border-spacing: 0 !important;
      border: 1px solid var(--border) !important;
      border-radius: 10px !important;
      overflow: hidden !important;
    }
    .md-preview th {
      background: var(--surface-2) !important;
      color: var(--text) !important;
      border-bottom: 1px solid var(--border) !important;
    }
    .md-preview td {
      border-top: 1px solid var(--border) !important;
    }
    .md-preview input[type="checkbox"] {
      appearance: none;
      -webkit-appearance: none;
      width: 16px;
      height: 16px;
      border-radius: 5px;
      border: 1.5px solid var(--border-2);
      background: var(--bg);
      display: inline-grid;
      place-items: center;
      vertical-align: -3px;
      margin-right: 6px;
      position: relative;
    }
    .md-preview input[type="checkbox"]:checked {
      background: var(--brand);
      border-color: var(--brand);
    }
    .md-preview input[type="checkbox"]:checked::after {
      content: "";
      width: 8px;
      height: 4px;
      border: 2px solid var(--brand-ink);
      border-top: 0;
      border-right: 0;
      transform: rotate(-45deg) translate(1px, -1px);
    }

    /* Inspector 1:1 segmented tabs & pill chips */
    #suggestions-drawer > div:first-child {
      height: 46px !important;
      padding: 0 10px 0 16px !important;
      border-bottom: 1px solid var(--border) !important;
    }
    .inspector-tabs-bar {
      padding: 12px 12px 4px !important;
      border-bottom: 0 !important;
      background: transparent !important;
    }
    .inspector-tabs-inner {
      display: flex;
      gap: 2px;
      padding: 3px;
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: var(--r-sm);
      width: 100%;
    }
    .inspector-tabs-inner button {
      height: 30px !important;
      border-radius: 6px !important;
      font-size: 12px !important;
      font-weight: 700 !important;
    }
    #suggestions-drawer .inspector-tab-active,
    body.theme-light #suggestions-drawer .inspector-tab-active {
      background: var(--brand-tint) !important;
      color: var(--brand-text) !important;
      border-color: var(--brand-line) !important;
      box-shadow: inset 0 0 0 1px var(--brand-line) !important;
    }
    #suggestions-drawer .inspector-tab-inactive {
      color: var(--muted) !important;
      border-color: transparent !important;
    }
    #suggestions-drawer .inspector-tab-inactive:hover {
      color: var(--text) !important;
    }
    .inspector-chips-bar {
      padding: 8px 12px 6px !important;
      border-bottom: 0 !important;
      background: transparent !important;
      display: flex;
      gap: 6px;
    }
    .inspector-chips-bar button {
      height: 24px !important;
      padding: 0 10px !important;
      border-radius: 999px !important;
      font-size: 11px !important;
      font-weight: 700 !important;
      border: 1px solid var(--border) !important;
      background: transparent !important;
      color: var(--muted) !important;
    }
    .inspector-chips-bar button:hover {
      color: var(--text) !important;
      border-color: var(--border-2) !important;
    }
    #suggestions-drawer .inspector-filter-active,
    body.theme-light #suggestions-drawer .inspector-filter-active {
      background: var(--brand-tint) !important;
      border-color: var(--brand-line) !important;
      color: var(--brand-text) !important;
    }
    #suggestions-drawer .inspector-card {
      background: var(--bg-app) !important;
      border-color: var(--border) !important;
      border-radius: 14px !important;
    }
    html[data-theme="light"] #suggestions-drawer .inspector-card {
      background: var(--slate-50) !important;
    }

    /* Share modal 1:1 styling */
    #share-modal > div {
      width: min(480px, 100%) !important;
      max-width: 480px !important;
      padding: 0 !important;
      background: var(--surface) !important;
      border: 1px solid var(--border-2) !important;
      overflow: hidden;
    }
    .share-m-head {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 18px 20px 14px;
    }
    .share-m-tile {
      width: 36px;
      height: 36px;
      border-radius: var(--r-md);
      display: grid;
      place-items: center;
      background: var(--brand-tint);
      color: var(--brand-text);
      border: 1px solid var(--brand-line);
      flex: none;
    }
    .share-m-body {
      padding: 4px 20px 18px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .share-m-foot {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      padding: 14px 20px;
      border-top: 1px solid var(--border);
    }
    #share-public-section {
      border: 1px solid var(--border) !important;
      border-radius: 14px !important;
      padding: 12px !important;
      background: var(--bg-app) !important;
    }
    html[data-theme="light"] #share-public-section {
      background: var(--slate-50) !important;
    }
    .share-pub-ic {
      width: 30px;
      height: 30px;
      border-radius: 9px;
      display: grid;
      place-items: center;
      background: var(--sky-tint);
      color: var(--sky-text);
      flex: none;
    }
    #share-doc-link, #share-invite-email, #share-invite-role {
      height: 32px !important;
      border-radius: var(--r-sm) !important;
      border: 1px solid var(--border-2) !important;
      background: var(--bg) !important;
      color: var(--text) !important;
    }
    html[data-theme="light"] #share-doc-link,
    html[data-theme="light"] #share-invite-email,
    html[data-theme="light"] #share-invite-role {
      background: #ffffff !important;
      color: var(--slate-900) !important;
    }
    #share-invite-email:focus {
      border-color: var(--brand) !important;
      box-shadow: var(--ring) !important;
    }
    #share-copy-link-btn, #share-invite-btn {
      height: 32px !important;
      border-radius: var(--r-sm) !important;
      padding: 0 12px !important;
      font-weight: 700 !important;
    }
    #share-invite-btn {
      background: var(--brand) !important;
      color: var(--brand-ink) !important;
    }
    html[data-theme="light"] #share-invite-btn {
      background: var(--brand-600) !important;
      color: #ffffff !important;
    }
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation-duration: 0.001ms !important;
        transition-duration: 0.001ms !important;
      }
    }
  </style>
</head>
<body class="bg-slate-950 text-slate-100 font-sans antialiased h-screen flex flex-col overflow-hidden">

  <!-- Connection / session status banner -->
  <div id="connection-banner" class="hidden fixed top-[3.75rem] left-1/2 -translate-x-1/2 z-50 max-w-[92vw] px-3 py-1.5 rounded-full border shadow-xl text-[11px] font-semibold items-center gap-2">
    <i id="connection-banner-icon" data-lucide="wifi-off" class="size-3.5"></i>
    <span id="connection-banner-text"></span>
    <a id="connection-banner-action" href="/auth/google" class="hidden underline underline-offset-2">Sign in</a>
  </div>

  <!-- TOP NAV -->
  <header class="app-top h-14 border-b border-slate-800 bg-slate-900/90 px-2 sm:px-4 flex items-center justify-between gap-1 sm:gap-2 shrink-0 z-40 select-none">
    <div class="flex items-center gap-1 sm:gap-2 min-w-0">
      <button id="sidebar-toggle-btn" onclick="toggleSidebar()" class="app-icon-box plain p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0" title="Toggle Sidebar">
        <i data-lucide="panel-left" class="size-4"></i>
      </button>
      <a href="/" class="flex items-center gap-2 text-slate-200 hover:text-white group shrink-0" aria-label="AzMD Home">
        <img src="/azmd-logo.svg" class="app-logo-mark size-7 shrink-0" alt="AzMD" />
        <span class="hidden md:inline-flex items-center">${AZMD_WORDMARK_SVG}</span>
      </a>
      <div class="app-vsep hidden sm:block shrink-0"></div>
      <!-- View layout toggle (sliding segmented control) -->
      <div id="view-seg" class="view-seg flex items-center bg-slate-950 p-0.5 rounded-lg border border-slate-800 text-[10px] sm:text-[11px] font-semibold shrink-0">
        <span class="seg-thumb" id="view-seg-thumb" aria-hidden="true"></span>
        <button id="view-raw"     onclick="setLayout('raw')"     class="px-1.5 sm:px-2 py-0.5 sm:py-1 rounded text-slate-400 hover:text-white transition-colors">Raw</button>
        <button id="view-split"   onclick="setLayout('split')"   class="hidden sm:inline-block px-2 py-1 rounded bg-slate-800 text-white font-semibold shadow-2xs transition-colors active-view-btn">Split</button>
        <button id="view-preview" onclick="setLayout('preview')" class="px-1.5 sm:px-2 py-0.5 sm:py-1 rounded text-slate-400 hover:text-white transition-colors">Preview</button>
      </div>
      <!-- Mode Switcher (Editing, Suggesting, Viewing) -->
      <div id="mode-switcher-container" class="hidden relative shrink-0">
        <button id="mode-switcher-btn" onclick="toggleModeDropdown(event)"
          class="flex items-center gap-1 sm:gap-1.5 px-2.5 py-1 rounded-lg border border-slate-800 bg-slate-950 text-[12px] font-bold text-slate-300 hover:text-white hover:border-slate-700 transition-all"
          title="Switch Editor Mode">
          <span id="mode-icon-wrapper" class="flex items-center text-brand-400">
            <i data-lucide="edit-3" class="size-3.5" id="mode-icon"></i>
          </span>
          <span id="mode-label" class="hidden xs:inline">Editing</span>
          <i data-lucide="chevron-down" class="size-3 text-slate-500"></i>
        </button>
        <div id="mode-dropdown" class="app-pop-menu absolute left-0 top-full mt-1.5 w-48 rounded-xl border border-slate-700 bg-slate-900 shadow-2xl p-1.5 z-50 text-xs space-y-1">
          <button type="button" onclick="setEditorMode('editing')" class="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-slate-200 transition-colors text-left" id="mode-opt-editing">
            <div class="flex items-center gap-2">
              <i data-lucide="edit-3" class="size-3.5 text-brand-400"></i>
              <div>
                <p class="font-semibold text-xs leading-none">Editing</p>
                <p class="text-[10px] text-slate-400 mt-0.5">Edit document directly</p>
              </div>
            </div>
            <i data-lucide="check" class="size-3.5 text-brand-400 mode-check" id="mode-check-editing"></i>
          </button>
          <button type="button" onclick="setEditorMode('suggesting')" class="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-slate-200 transition-colors text-left" id="mode-opt-suggesting">
            <div class="flex items-center gap-2">
              <i data-lucide="git-pull-request" class="size-3.5 text-emerald-400"></i>
              <div>
                <p class="font-semibold text-xs leading-none">Suggesting</p>
                <p class="text-[10px] text-slate-400 mt-0.5">Edits become suggestions</p>
              </div>
            </div>
            <i data-lucide="check" class="size-3.5 text-emerald-400 mode-check hidden" id="mode-check-suggesting"></i>
          </button>
          <button type="button" onclick="setEditorMode('viewing')" class="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-slate-200 transition-colors text-left" id="mode-opt-viewing">
            <div class="flex items-center gap-2">
              <i data-lucide="eye" class="size-3.5 text-sky-400"></i>
              <div>
                <p class="font-semibold text-xs leading-none">Viewing</p>
                <p class="text-[10px] text-slate-400 mt-0.5">Read-only document</p>
              </div>
            </div>
            <i data-lucide="check" class="size-3.5 text-sky-400 mode-check hidden" id="mode-check-viewing"></i>
          </button>
        </div>
      </div>
      <div class="app-vsep hidden md:block shrink-0"></div>
      <!-- Active doc title -->
      <div class="flex items-center gap-1 sm:gap-1.5 min-w-0 overflow-hidden">
        <div id="header-title-display" class="group flex items-center gap-1.5 font-sans text-[13.5px] font-bold text-slate-200 hover:bg-slate-800/80 px-1.5 sm:px-2 py-1 rounded-md cursor-pointer max-w-[90px] xs:max-w-[130px] sm:max-w-[200px] md:max-w-[240px] truncate transition-colors" onclick="startInlineRename()">
          <i data-lucide="file-text" class="size-3.5 text-slate-400 shrink-0"></i>
          <span id="header-doc-title" class="truncate">—</span>
          <i data-lucide="pencil" class="size-3 text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity ml-0.5 shrink-0"></i>
        </div>
        <div id="header-title-edit" class="hidden flex items-center gap-1.5">
          <i data-lucide="file-text" class="size-3.5 text-brand-400 shrink-0"></i>
          <input id="header-doc-input" type="text"
            class="bg-slate-950 border border-brand-500/60 focus:border-brand-400 focus:ring-1 focus:ring-brand-500/50 rounded-md px-2 py-0.5 text-xs text-white font-sans font-bold outline-none w-24 xs:w-32 sm:w-44 md:w-60 transition-all shadow-inner"
            placeholder="Document title..." />
        </div>
        <span id="header-role-badge" class="hidden text-[10px] font-semibold px-1.5 sm:px-2 py-0.5 rounded-full border shrink-0"></span>
        <span id="sync-pill" class="hidden sm:inline-flex sync-live-pill shrink-0">
          <span id="sync-icon-wrapper" class="inline-flex items-center"><span class="live-dot"></span></span>
          <span id="sync-status-text">Live</span>
        </span>
      </div>
    </div>
    <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
      <!-- Live Collaborators Presence -->
      <div id="collab-presence" class="hidden md:flex items-center -space-x-1.5 px-1" title="Active collaborators"></div>
      <!-- Inspector Toggle Button (Comments + Suggestions) -->
      <button id="suggestions-toggle-btn" onclick="toggleInspector()"
        class="relative px-2 sm:px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-all shrink-0"
        title="Open Inspector (comments & suggestions)">
        <i data-lucide="scroll-text" class="size-3.5 text-slate-400"></i>
        <span class="hidden sm:inline">Inspector</span>
        <span id="comments-count-badge" class="hidden min-w-[16px] h-[16px] px-1 rounded-full bg-amber-500 text-slate-950 text-[10px] font-extrabold flex items-center justify-center leading-none">0</span>
        <span id="suggestions-count-badge" class="hidden min-w-[16px] h-[16px] px-1 rounded-full bg-emerald-500 text-slate-950 text-[10px] font-extrabold flex items-center justify-center leading-none">0</span>
      </button>
      <!-- Access request notifications (owner inbox) -->
      ${isGuest ? '' : `
      <div class="relative shrink-0">
        <button id="notif-btn" onclick="toggleNotifMenu(event)" class="app-icon-box relative p-1.5 rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:text-white transition-all shrink-0" title="Access requests">
          <i data-lucide="bell" class="size-4"></i>
          <span id="notif-badge" class="hidden absolute -top-1.5 -right-1.5 min-w-[15px] h-[15px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold items-center justify-center leading-none">0</span>
        </button>
        <div id="notif-menu" class="app-pop-menu absolute right-0 top-full mt-2 w-80 max-w-[90vw] rounded-xl border border-slate-700 bg-slate-900 shadow-2xl p-2 z-50 text-xs space-y-1.5">
          <div class="flex items-center justify-between px-1.5 py-1">
            <p class="font-bold text-slate-100">Access Requests</p>
            <span id="notif-count-label" class="text-[10px] text-slate-400">0 pending</span>
          </div>
          <div id="notif-list" class="max-h-72 overflow-y-auto custom-scrollbar space-y-1.5"></div>
        </div>
      </div>
      `}
      <!-- Share Modal Button -->
      <button id="share-btn" onclick="handleShareClick()" class="px-2 sm:px-3 py-1.5 rounded-lg border border-brand-500/30 bg-brand-500/10 hover:bg-brand-500/20 text-brand-400 hover:text-brand-300 text-xs font-semibold flex items-center gap-1.5 transition-all shrink-0" title="Share document">
        <i data-lucide="share-2" class="size-3.5"></i>
        <span class="hidden sm:inline">Share</span>
      </button>
      <!-- Export Dropdown -->
      <div class="relative shrink-0 hidden sm:block">
        <button id="export-btn" onclick="toggleExportMenu(event)" class="app-icon-box p-1.5 rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:text-white transition-all shrink-0" title="Export document">
          <i data-lucide="download" class="size-4"></i>
        </button>
        <div id="export-menu" class="app-pop-menu absolute right-0 top-full mt-2 w-56 rounded-xl border border-slate-700 bg-slate-900 shadow-2xl p-1.5 z-50 text-xs">
          <button onclick="exportCurrentDocument('md')" class="w-full flex items-center gap-2 p-2 rounded-lg hover:bg-slate-800 text-slate-200 transition-colors">
            <i data-lucide="file-text" class="size-3.5 text-sky-400"></i>
            <span>Markdown (.md)</span>
          </button>
          <button onclick="exportCurrentDocument('html')" class="w-full flex items-center gap-2 p-2 rounded-lg hover:bg-slate-800 text-slate-200 transition-colors">
            <i data-lucide="file-code-2" class="size-3.5 text-indigo-400"></i>
            <span>HTML (.html)</span>
          </button>
          <button onclick="printCurrentDocument()" class="w-full flex items-center gap-2 p-2 rounded-lg hover:bg-slate-800 text-slate-200 transition-colors">
            <i data-lucide="printer" class="size-3.5 text-amber-400"></i>
            <span>Print / Save as PDF</span>
          </button>
          <div class="h-px bg-slate-800 my-1"></div>
          <button onclick="openHistoryForExport()" class="w-full flex items-center gap-2 p-2 rounded-lg hover:bg-slate-800 text-slate-200 transition-colors">
            <i data-lucide="history" class="size-3.5 text-slate-400"></i>
            <span>Export a version...</span>
          </button>
        </div>
      </div>
      <button id="theme-toggle-btn" onclick="toggleTheme()" class="app-icon-box app-theme-btn p-1.5 rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:text-white transition-all shrink-0 hidden sm:inline-flex" title="Toggle theme" aria-label="Switch theme">
        <svg class="size-4 sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>
        <svg class="size-4 moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>
      </button>
      <button id="m-theme-btn" onclick="toggleTheme()" class="app-icon-box app-theme-btn p-1.5 rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:text-white transition-all shrink-0 sm:hidden" title="Toggle theme" aria-label="Switch theme">
        <svg class="size-4 sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>
        <svg class="size-4 moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>
      </button>
      ${isGuest ? `
      <a href="/auth/google" class="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-xs transition-colors shrink-0" title="Sign in with Google">
        <svg class="size-3.5" viewBox="0 0 24 24"><path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/><path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/></svg>
        <span class="hidden xs:inline">Sign in</span>
      </a>
      ` : `
      <div class="relative shrink-0">
        <button id="user-menu-btn" onclick="toggleGoogleMenu(event)" class="flex items-center gap-1.5 p-0.5 rounded-full hover:ring-2 hover:ring-emerald-500/40 transition-all">
          ${avatarHtml}
        </button>
        <div id="google-menu" class="app-pop-menu absolute right-0 top-full mt-2 w-56 rounded-xl border border-slate-700 bg-slate-900 shadow-2xl p-3 z-50 text-xs space-y-2">
          <div class="pb-2 border-b border-slate-800">
            <p class="font-bold text-slate-100 truncate">${user.name}</p>
            <p class="text-[11px] text-slate-400 truncate">${user.email}</p>
          </div>
          <button type="button" onclick="toggleTheme()" class="w-full flex items-center justify-between p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-slate-100 transition-colors sm:hidden">
            <div class="flex items-center gap-2">
              <i data-lucide="sun" class="size-3.5 text-amber-400"></i>
              <span>Toggle Theme</span>
            </div>
          </button>
          <div class="space-y-1 sm:hidden">
            <p class="text-[10px] font-semibold text-slate-400 uppercase tracking-wider px-1.5 pt-1">Export</p>
            <button onclick="exportCurrentDocument('md')" class="w-full flex items-center gap-2 p-1.5 rounded-lg hover:bg-slate-800 text-slate-200 transition-colors">
              <i data-lucide="file-text" class="size-3.5 text-sky-400"></i>
              <span>Markdown (.md)</span>
            </button>
            <button onclick="exportCurrentDocument('html')" class="w-full flex items-center gap-2 p-1.5 rounded-lg hover:bg-slate-800 text-slate-200 transition-colors">
              <i data-lucide="file-code-2" class="size-3.5 text-indigo-400"></i>
              <span>HTML (.html)</span>
            </button>
            <button onclick="printCurrentDocument()" class="w-full flex items-center gap-2 p-1.5 rounded-lg hover:bg-slate-800 text-slate-200 transition-colors">
              <i data-lucide="printer" class="size-3.5 text-amber-400"></i>
              <span>Print / PDF</span>
            </button>
          </div>
          <div class="h-px bg-slate-800 my-1 sm:hidden"></div>
          <div class="space-y-0.5 border-t border-slate-800 pt-1">
            <a href="/terms" target="_blank" rel="noopener noreferrer" class="flex items-center gap-2 p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-slate-100 transition-colors">
              <i data-lucide="scale" class="size-3.5 text-slate-400"></i><span>Terms of Service</span>
            </a>
            <a href="/privacy" target="_blank" rel="noopener noreferrer" class="flex items-center gap-2 p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-slate-100 transition-colors">
              <i data-lucide="shield-check" class="size-3.5 text-slate-400"></i><span>Privacy Policy</span>
            </a>
          </div>
          <div class="h-px bg-slate-800 my-1"></div>
          <a href="/auth/logout" class="flex items-center gap-2 p-1.5 rounded-lg hover:bg-rose-950/40 text-rose-400 hover:text-rose-300 transition-colors">
            <i data-lucide="log-out" class="size-3.5"></i><span>Sign out</span>
          </a>
        </div>
      </div>
      `}
    </div>
  </header>

  <!-- MOBILE SUB-BAR (<=639px) -->
  <div id="mobile-subbar" class="app-subbar">
    <div class="sub-seg" role="tablist" aria-label="View">
      <button id="m-view-raw" type="button" onclick="setLayout('raw')" class="is-active">Raw</button>
      <button id="m-view-preview" type="button" onclick="setLayout('preview')">Preview</button>
    </div>
    <button id="m-mode-btn" type="button" onclick="toggleModeDropdown(event)" class="h-8 px-2.5 rounded-lg border border-slate-700 bg-slate-900/60 text-xs font-bold flex items-center gap-1.5 text-slate-200">
      <i data-lucide="edit-3" class="size-3.5 text-emerald-400"></i>
      <span id="m-mode-label">Editing</span>
    </button>
    <span class="flex-1"></span>
    <button id="m-insp-btn" type="button" onclick="toggleInspector()" class="app-icon-box" title="Inspector">
      <i data-lucide="scroll-text" class="size-4"></i>
    </button>
  </div>

  <!-- WORKSPACE -->
  <div class="flex-1 flex overflow-hidden relative">

    <!-- Mobile Sidebar Backdrop Overlay -->
    <div id="sidebar-backdrop" onclick="toggleSidebar(false)" class="app-backdrop fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-xs md:hidden"></div>

    <!-- LEFT SIDEBAR (Desktop static, Mobile Off-canvas Drawer) -->
    <aside id="doc-sidebar" class="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] -translate-x-full md:translate-x-0 md:static md:w-64 border-r border-slate-800 bg-slate-900 md:bg-slate-900/60 flex flex-col shrink-0 text-xs select-none transition-transform duration-200 shadow-2xl md:shadow-none${isGuest ? ' side-closed' : ''}">
      ${isGuest ? `
      <div class="p-3 border-b border-slate-800 flex items-center justify-between">
        <span class="inline-flex items-center gap-2 font-bold text-slate-200 text-xs">${AZMD_WORDMARK_SVG}</span>
        <button onclick="toggleSidebar(false)" class="p-1.5 rounded-lg text-slate-400 hover:text-white" title="Close sidebar">
          <i data-lucide="x" class="size-4"></i>
        </button>
      </div>
      <div id="sidebar-guest-prompt" class="p-5 text-center space-y-3 my-auto">
        <div class="size-11 rounded-2xl bg-slate-800/80 border border-slate-700 flex items-center justify-center mx-auto text-slate-400">
          <i data-lucide="file-text" class="size-5 text-brand-400"></i>
        </div>
        <p class="font-bold text-slate-200 text-sm">Public Document</p>
        <p class="text-xs text-slate-400 leading-relaxed">Sign in with your Google account to create your own documents and collaborate live.</p>
        <a href="/auth/google" class="inline-flex items-center justify-center gap-2 w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-xs transition-colors">
          <svg class="size-3.5" viewBox="0 0 24 24"><path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/><path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/></svg>
          <span>Sign in with Google</span>
        </a>
      </div>
      ` : `
      <div class="side-top p-3 flex items-center justify-between gap-2">
        <button id="new-doc-btn" onclick="createNewDoc()" class="flex-1 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold flex items-center justify-center gap-2 transition-all border border-slate-700/60">
          <i data-lucide="plus" class="size-4"></i>
          <span>New Document (.md)</span>
        </button>
        <button onclick="toggleSidebar(false)" class="p-2 rounded-lg text-slate-400 hover:text-white md:hidden" title="Close sidebar">
          <i data-lucide="x" class="size-4"></i>
        </button>
      </div>
      <div class="flex-1 overflow-y-auto p-2 custom-scrollbar">
        <div id="sidebar-docs-loading" class="space-y-2 p-1">
          <div class="h-3 w-20 rounded bg-slate-800 animate-pulse mb-3"></div>
          <div class="h-8 rounded-lg bg-slate-800/80 animate-pulse"></div>
          <div class="h-8 rounded-lg bg-slate-800/80 animate-pulse"></div>
          <div class="h-8 rounded-lg bg-slate-800/80 animate-pulse"></div>
        </div>
        <div id="sidebar-docs-list" class="hidden relative space-y-1"></div>
        <div id="sidebar-docs-empty" class="hidden p-4 text-center space-y-3 my-6">
          <div class="size-10 rounded-xl bg-slate-800 flex items-center justify-center mx-auto">
            <i data-lucide="file-plus" class="size-5 text-slate-400"></i>
          </div>
          <p class="font-bold text-slate-300">No Documents Yet</p>
          <p class="text-[10px] text-slate-500">Create your first Markdown document.</p>
          <button onclick="createNewDoc()" class="w-full py-1.5 px-2 rounded-lg bg-brand-500/10 hover:bg-brand-500/20 text-brand-400 border border-brand-500/30 text-[11px] font-semibold">
            + New Document
          </button>
        </div>
        <div id="sidebar-docs-error" class="hidden p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 space-y-2 my-4">
          <div class="flex items-center gap-2 font-bold text-rose-400">
            <i data-lucide="alert-triangle" class="size-4 shrink-0"></i>
            <span>Failed to Load</span>
          </div>
          <button onclick="loadDocList()" class="w-full py-1 rounded bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 text-[10px] font-bold">Retry</button>
        </div>
      </div>
      <div class="p-3 border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
        <div class="flex items-center gap-1.5">
          <i data-lucide="hard-drive" class="size-3.5 text-slate-500"></i>
          <span id="sidebar-doc-count">— docs</span>
        </div>
        <button onclick="toggleTheme()" class="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors sm:hidden" title="Toggle theme">
          <i data-lucide="sun" class="size-3.5 text-amber-400"></i>
        </button>
      </div>
      `}
    </aside>

    <!-- EDITOR + PREVIEW -->
    <main class="app-main relative flex-1 flex overflow-hidden bg-slate-950" data-view="split">

      <!-- NO ACCESS STATE (private document, not a collaborator) -->
      <div id="no-access-state" class="hidden absolute inset-0 z-20 bg-slate-950 items-center justify-center p-4 sm:p-6 overflow-y-auto custom-scrollbar">
        <div id="no-access-card" class="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl text-center space-y-4 my-auto">
          <div class="size-12 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center mx-auto text-amber-400">
            <i data-lucide="lock" class="size-5"></i>
          </div>
          <div class="space-y-1.5">
            <h2 class="text-base font-bold text-white">You don't have access</h2>
            <p class="text-xs text-slate-400 leading-relaxed">
              <span id="no-access-doc-title" class="font-semibold text-slate-200">This document</span> is private.
              Ask the owner for permission to view or edit it.
            </p>
            <p id="no-access-owner" class="text-[11px] text-slate-500"></p>
          </div>

          <form id="no-access-form" onsubmit="submitAccessRequest(event)" class="pt-1 space-y-2.5 text-left">
            <label for="access-request-role" class="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">Request access as</label>
            <div class="flex items-center gap-2">
              <select id="access-request-role" class="flex-1 bg-slate-950 border border-slate-700 focus:border-brand-500/60 rounded-lg px-3 py-2 text-xs text-white outline-none">
                <option value="editor">Editor — can edit the document</option>
                <option value="viewer">Viewer — can only read</option>
              </select>
              <button type="submit" id="access-request-btn" class="px-4 py-2 rounded-lg bg-brand-500 hover:bg-brand-400 text-slate-950 font-bold text-xs transition-colors shrink-0">
                Request
              </button>
            </div>
            <p class="text-[10px] text-slate-500">The document owner will be notified and can approve or decline.</p>
          </form>

          <div id="access-request-pending" class="hidden p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-left space-y-1">
            <p class="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
              <i data-lucide="clock" class="size-3.5"></i>
              <span>Request pending</span>
            </p>
            <p id="access-request-pending-text" class="text-[11px] text-amber-200/80">Waiting for the owner to approve your request.</p>
            <button onclick="checkAccessAgain()" class="text-[11px] font-semibold text-amber-300 hover:text-amber-200 underline underline-offset-2">Check again</button>
          </div>

          <div id="no-access-guest-note" class="hidden pt-1">
            <button onclick="openLoginModal()" class="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors">
              Sign in to request access
            </button>
          </div>
        </div>
      </div>

      <!-- DOCUMENT LOADING SKELETON (Active during document fetch & initial CRDT sync) -->
      <div id="doc-loading-skeleton" class="hidden absolute inset-0 z-20 bg-slate-950 flex-col overflow-hidden select-none">
        <!-- Sub-header Loading Info -->
        <div class="h-9 px-3 border-b border-slate-800/70 bg-slate-900/40 flex items-center justify-between text-xs text-slate-500 select-none shrink-0">
          <div class="flex items-center gap-2">
            <span class="font-mono text-[11px] text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <span class="size-2 rounded-full bg-amber-400/80 animate-ping"></span>
              <span>Syncing Document</span>
            </span>
            <span class="size-1 rounded-full bg-slate-700"></span>
            <span class="text-[11px] text-slate-500 font-mono">UTF-8</span>
          </div>
          <div class="flex items-center gap-2 text-[11px] text-slate-400">
            <i data-lucide="loader-2" class="size-3 text-amber-400 animate-spin"></i>
            <span class="font-mono text-[11px]">Connecting session...</span>
          </div>
        </div>

        <!-- Dual-Pane Split Canvas Skeleton -->
        <div class="flex-1 flex overflow-hidden relative">
          <!-- Pane A: Editor Gutter & Code Lines -->
          <div class="skeleton-pane-editor flex-1 flex border-r border-slate-800/80 bg-slate-950 overflow-hidden">
            <div class="skeleton-gutter w-10 sm:w-12 py-4 select-none text-right pr-3 text-slate-700 border-r border-slate-800/60 bg-slate-950/40 space-y-1.5 font-mono text-xs shrink-0">
              <div>1</div><div>2</div><div>3</div><div>4</div><div>5</div><div>6</div><div>7</div><div>8</div><div>9</div><div>10</div>
              <div>11</div><div>12</div><div>13</div><div>14</div><div>15</div><div>16</div><div>17</div><div>18</div><div>19</div><div>20</div>
            </div>
            <div class="skeleton-code-area flex-1 p-4 space-y-2.5 overflow-hidden font-mono text-xs">
              <div class="h-4 w-64 rounded bg-slate-800 skeleton-bar animate-pulse"></div>
              <div class="h-2"></div>
              <div class="h-3.5 w-5/6 rounded bg-slate-800/80 skeleton-bar animate-pulse"></div>
              <div class="h-2"></div>
              <div class="h-3 w-11/12 rounded bg-slate-800/70 skeleton-bar animate-pulse"></div>
              <div class="h-3 w-4/5 rounded bg-slate-800/70 skeleton-bar animate-pulse"></div>
              <div class="h-3 w-9/12 rounded bg-slate-800/70 skeleton-bar animate-pulse"></div>
              <div class="h-3 w-1/2 rounded bg-slate-800/70 skeleton-bar animate-pulse"></div>
              <div class="h-2"></div>
              <div class="h-3 w-60 rounded bg-slate-800/70 skeleton-bar animate-pulse"></div>
              <div class="h-3 w-72 rounded bg-slate-800/70 skeleton-bar animate-pulse"></div>
              <div class="h-2"></div>
              <div class="pl-4 space-y-2 border-l-2 border-slate-800/60 skeleton-code-block">
                <div class="h-3 w-48 rounded bg-slate-800/60 skeleton-bar animate-pulse"></div>
                <div class="h-3 w-64 rounded bg-slate-800/60 skeleton-bar animate-pulse"></div>
                <div class="h-3 w-40 rounded bg-slate-800/60 skeleton-bar animate-pulse"></div>
              </div>
            </div>
          </div>

          <!-- Pane B: Rendered Preview Skeleton -->
          <div class="skeleton-pane-preview hidden md:flex flex-1 flex-col bg-slate-900/30 overflow-hidden">
            <div class="flex-1 p-6 sm:p-8 max-w-3xl w-full mx-auto space-y-5 overflow-hidden">
              <div class="space-y-2">
                <div class="h-7 w-3/4 rounded-xl bg-slate-800 skeleton-bar animate-pulse"></div>
                <div class="flex items-center gap-2.5 pt-1">
                  <div class="size-5 rounded-full bg-slate-800 skeleton-bar animate-pulse"></div>
                  <div class="h-3.5 w-24 rounded bg-slate-800 skeleton-bar animate-pulse"></div>
                  <span class="size-1 rounded-full bg-slate-700"></span>
                  <div class="h-3.5 w-16 rounded bg-slate-800 skeleton-bar animate-pulse"></div>
                </div>
              </div>
              <div class="h-px w-full bg-slate-800/80"></div>
              <div class="space-y-2.5">
                <div class="h-3.5 w-full rounded bg-slate-800/70 skeleton-bar animate-pulse"></div>
                <div class="h-3.5 w-11/12 rounded bg-slate-800/70 skeleton-bar animate-pulse"></div>
                <div class="h-3.5 w-4/5 rounded bg-slate-800/70 skeleton-bar animate-pulse"></div>
              </div>
              <div class="skeleton-callout p-3.5 rounded-xl border border-slate-800 bg-slate-900/60 border-l-4 border-l-brand-500/60 space-y-2">
                <div class="h-3 w-5/6 rounded bg-slate-800/80 skeleton-bar animate-pulse"></div>
                <div class="h-3 w-3/5 rounded bg-slate-800/80 skeleton-bar animate-pulse"></div>
              </div>
              <div class="pt-2 space-y-2.5">
                <div class="h-5 w-1/2 rounded-lg bg-slate-800 skeleton-bar animate-pulse"></div>
                <div class="h-3.5 w-full rounded bg-slate-800/70 skeleton-bar animate-pulse"></div>
                <div class="h-3.5 w-5/6 rounded bg-slate-800/70 skeleton-bar animate-pulse"></div>
              </div>
            </div>
          </div>

          <!-- Floating Status Pill -->
          <div id="doc-loading-pill" class="absolute bottom-6 left-1/2 -translate-x-1/2 z-30 bg-slate-900/95 border border-slate-700/80 shadow-2xl backdrop-blur-md rounded-full px-4 py-2.5 flex items-center gap-3 text-xs text-slate-200">
            <div class="size-4 rounded-full border-2 border-brand-400 border-t-transparent animate-spin shrink-0"></div>
            <div class="flex items-center gap-2">
              <span class="font-semibold text-slate-100">Memuat Dokumen...</span>
              <span class="text-slate-500">•</span>
              <span class="text-slate-400 text-[11px] font-mono">Sinkronisasi Real-Time</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Pane A: CodeMirror 6 -->
      <div id="pane-editor" class="flex-1 flex flex-col border-r border-slate-800/80 overflow-hidden">
        <div class="h-9 px-3 border-b border-slate-800/70 bg-slate-900/40 flex items-center justify-between text-xs text-slate-400 select-none shrink-0">
          <div class="flex items-center gap-2">
            <span class="font-mono text-[11px] uppercase tracking-wider">Markdown Source</span>
            <span class="size-1 rounded-full bg-slate-700"></span>
            <span class="text-[11px] text-slate-500">UTF-8</span>
          </div>
          <span id="char-count" class="font-mono text-[11px]">0 words</span>
        </div>
        <!-- GitLab style Markdown Formatting Toolbar -->
        <div id="editor-toolbar" class="h-9 px-2.5 border-b border-slate-800/70 bg-slate-900/50 flex items-center gap-0.5 select-none shrink-0 overflow-x-auto custom-scrollbar">
          <button type="button" onclick="formatDoc('heading')" title="Heading" class="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0">
            <i data-lucide="heading" class="size-3.5"></i>
          </button>
          <span class="toolbar-divider w-px h-3.5 bg-slate-800 mx-1 shrink-0"></span>
          <button type="button" onclick="formatDoc('bold')" title="Bold (Ctrl+B)" class="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0">
            <i data-lucide="bold" class="size-3.5"></i>
          </button>
          <button type="button" onclick="formatDoc('italic')" title="Italic (Ctrl+I)" class="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0">
            <i data-lucide="italic" class="size-3.5"></i>
          </button>
          <button type="button" onclick="formatDoc('strike')" title="Strikethrough" class="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0">
            <i data-lucide="strikethrough" class="size-3.5"></i>
          </button>
          <span class="toolbar-divider w-px h-3.5 bg-slate-800 mx-1 shrink-0"></span>
          <button type="button" onclick="formatDoc('quote')" title="Insert Quote" class="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0">
            <i data-lucide="quote" class="size-3.5"></i>
          </button>
          <button type="button" onclick="formatDoc('code')" title="Insert Code" class="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0">
            <i data-lucide="code" class="size-3.5"></i>
          </button>
          <button type="button" onclick="formatDoc('link')" title="Insert Link" class="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0">
            <i data-lucide="link" class="size-3.5"></i>
          </button>
          <button type="button" onclick="formatDoc('bullet')" title="Bullet List" class="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0">
            <i data-lucide="list" class="size-3.5"></i>
          </button>
          <button type="button" onclick="formatDoc('numbered')" title="Numbered List" class="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0">
            <i data-lucide="list-ordered" class="size-3.5"></i>
          </button>
          <button type="button" onclick="formatDoc('task')" title="Task List" class="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0">
            <i data-lucide="list-todo" class="size-3.5"></i>
          </button>
          <span class="toolbar-divider w-px h-3.5 bg-slate-800 mx-1 shrink-0"></span>
          <button type="button" onclick="formatDoc('table')" title="Insert Table" class="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0">
            <i data-lucide="table" class="size-3.5"></i>
          </button>
          <button type="button" onclick="formatDoc('attachment')" title="Attach Image or File" class="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0">
            <i data-lucide="paperclip" class="size-3.5"></i>
          </button>
          <button type="button" onclick="formatDoc('divider')" title="Horizontal Rule / Divider" class="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0">
            <i data-lucide="minus" class="size-3.5"></i>
          </button>
          <span class="toolbar-divider w-px h-3.5 bg-slate-800 mx-1 shrink-0"></span>
          <button type="button" onclick="formatDoc('comment')" title="Insert HTML Comment" class="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0">
            <i data-lucide="message-square" class="size-3.5"></i>
          </button>
        </div>
        <div id="cm-editor" class="flex-1 overflow-hidden"></div>
      </div>

      <!-- Pane B: Rendered Preview -->
      <div id="split-handle" class="split-handle" title="Drag to resize panes (double-click to reset)" aria-hidden="true"><i></i></div>
      <div id="pane-preview" class="flex-1 flex flex-col bg-slate-900/30 overflow-hidden">
        <div class="h-9 px-3 border-b border-slate-800/70 bg-slate-900/40 flex items-center justify-between text-xs text-slate-400 select-none shrink-0">
          <div class="flex items-center gap-2">
            <span class="font-mono text-[11px] uppercase tracking-wider font-bold">Rendered Preview</span>
          </div>
        </div>
        <div class="flex-1 overflow-y-auto custom-scrollbar p-4 sm:p-8 md:p-10 w-full">
          <div id="md-preview-content" class="md-preview text-sm leading-relaxed w-full max-w-4xl mx-auto transition-all"></div>
        </div>
      </div>

      <!-- RIGHT SIDEBAR: Inspector (Comments + Suggestions) -->
      <div id="inspector-backdrop" onclick="toggleInspector(false)" class="app-backdrop fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-xs md:hidden"></div>
      <aside id="suggestions-drawer" class="fixed inset-y-0 right-0 z-50 w-[24rem] max-w-[90vw] border-l border-slate-800 bg-slate-900/95 flex flex-col shrink-0 text-xs select-none transition-all duration-200 shadow-2xl md:static md:z-30">
        <div class="h-12 px-3 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div class="flex items-center gap-2">
            <i data-lucide="panel-right" class="size-4 text-brand-400"></i>
            <span class="font-bold text-slate-100 text-xs">Inspector</span>
          </div>
          <button onclick="toggleInspector(false)" class="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors" title="Close inspector">
            <i data-lucide="x" class="size-3.5"></i>
          </button>
        </div>

        <!-- Primary Tabs: Comments / Suggestions / History -->
        <div class="inspector-tabs-bar px-2 py-1.5 border-b border-slate-800 flex items-center gap-1 bg-slate-950/40 shrink-0">
          <div class="inspector-tabs-inner">
          <button id="inspector-tab-btn-comments" onclick="setInspectorTab('comments')" class="inspector-tab-active tab-amber flex-1 min-w-0 flex items-center justify-center gap-1 px-1.5 py-1.5 rounded-lg text-[10px] font-bold transition-all">
            <i data-lucide="message-square" class="size-3.5 shrink-0"></i>
            <span class="truncate">Comments</span>
            <span id="inspector-comments-count" class="px-1.5 py-0.2 rounded-full bg-slate-800 text-slate-300 text-[10px] font-bold">0</span>
          </button>
          <button id="inspector-tab-btn-suggestions" onclick="setInspectorTab('suggestions')" class="inspector-tab-inactive flex-1 min-w-0 flex items-center justify-center gap-1 px-1.5 py-1.5 rounded-lg text-[10px] font-bold transition-all">
            <i data-lucide="git-compare" class="size-3.5 shrink-0"></i>
            <span class="truncate">Suggestions</span>
            <span id="drawer-suggestions-count" class="px-1.5 py-0.2 rounded-full bg-amber-500 text-slate-950 text-[10px] font-extrabold">0</span>
          </button>
          <button id="inspector-tab-btn-history" onclick="setInspectorTab('history')" class="inspector-tab-inactive flex-1 min-w-0 flex items-center justify-center gap-1 px-1.5 py-1.5 rounded-lg text-[10px] font-bold transition-all">
            <i data-lucide="history" class="size-3.5 shrink-0"></i>
            <span class="truncate">History</span>
          </button>
          </div>
        </div>

        <!-- Pane: Comments -->
        <div id="inspector-tab-comments" class="flex-1 flex flex-col min-h-0">
          <div class="inspector-chips-bar px-3 py-2 border-b border-slate-800 flex items-center gap-1.5 bg-slate-950/20 shrink-0">
            <button id="com-tab-open" onclick="setCommentsFilter('open')" class="inspector-filter-active px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30">Open</button>
            <button id="com-tab-resolved" onclick="setCommentsFilter('resolved')" class="inspector-filter-inactive px-2 py-0.5 rounded text-[11px] font-semibold text-slate-400 hover:text-slate-200">Resolved</button>
            <button id="com-tab-all" onclick="setCommentsFilter('all')" class="inspector-filter-inactive px-2 py-0.5 rounded text-[11px] font-semibold text-slate-400 hover:text-slate-200">All</button>
          </div>
          <div id="drawer-comments-list" class="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar">
            <!-- Rendered dynamically -->
          </div>
        </div>

        <!-- Pane: Suggestions -->
        <div id="inspector-tab-suggestions" class="hidden flex-1 flex flex-col min-h-0">
          <div class="inspector-chips-bar px-3 py-2 border-b border-slate-800 flex items-center gap-1.5 bg-slate-950/20 shrink-0">
            <button id="sug-tab-pending" onclick="setSuggestionsFilter('pending')" class="inspector-filter-active px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">Pending</button>
            <button id="sug-tab-all" onclick="setSuggestionsFilter('all')" class="px-2 py-0.5 rounded text-[11px] font-semibold text-slate-400 hover:text-slate-200">All</button>
          </div>
          <div id="drawer-suggestions-list" class="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar">
            <!-- Rendered dynamically -->
          </div>
        </div>

        <!-- Pane: Version History -->
        <div id="inspector-tab-history" class="hidden flex-1 flex-col min-h-0">
          <div id="version-save-row" class="px-3 py-2 border-b border-slate-800 bg-slate-950/20 shrink-0">
            <div class="flex items-center gap-1.5">
              <input id="version-label-input" type="text" maxlength="80" placeholder="Version label (optional)"
                class="flex-1 min-w-0 px-2 py-1 rounded-lg bg-slate-950/70 border border-slate-700 text-[11px] text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-400" />
              <button id="save-version-btn" onclick="saveManualVersion()"
                class="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[10px] font-bold transition-colors shrink-0 flex items-center gap-1">
                <i data-lucide="save" class="size-3"></i>
                <span>Save</span>
              </button>
            </div>
            <p class="text-[10px] text-slate-500 mt-1">Autosaves every ~5 minutes when content changes.</p>
          </div>
          <div id="drawer-versions-list" class="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
            <!-- Rendered dynamically -->
          </div>
        </div>
      </aside>

    </main>
  </div>

  <!-- Floating Selection Action Bar (Comment always; Suggest additionally in Suggesting mode) -->
  <div id="floating-selection-bar" class="hidden fixed z-40 items-center gap-1.5 select-none">
    <button id="floating-comment-btn" onclick="openCommentFormForCurrentSelection(event)"
      class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-slate-900 border border-slate-700 text-amber-400 hover:text-amber-300 shadow-xl text-xs font-semibold hover:border-amber-500/50 transition-all select-none group"
      title="Add inline comment">
      <i data-lucide="message-square-plus" class="size-3.5"></i>
      <span>Comment</span>
    </button>

    <button id="floating-suggest-btn" onclick="openSuggestionFormForCurrentSelection(event)"
      class="hidden flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-slate-900 border border-emerald-500/60 text-emerald-400 hover:text-emerald-300 shadow-xl text-xs font-semibold hover:border-emerald-400 transition-all select-none group"
      title="Suggest edit / change">
      <i data-lucide="git-pull-request" class="size-3.5"></i>
      <span>Suggest Edit</span>
    </button>
  </div>

  <!-- Comment Thread Popover / Card (For creating or interacting with a thread) -->
  <div id="comment-popover" class="hidden fixed z-40 w-80 max-w-[92vw] rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl p-3 text-xs space-y-2.5 comment-card select-none">
    <div id="comment-popover-content"></div>
  </div>

  <!-- Suggestion Popover / Card (For creating or reviewing a suggestion) -->
  <div id="suggestion-popover" class="hidden fixed z-40 w-84 max-w-[92vw] rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl p-3 text-xs space-y-2.5 suggestion-card select-none">
    <div id="suggestion-popover-content"></div>
  </div>

  <!-- VERSION HISTORY PREVIEW MODAL -->
  <div id="version-preview-modal" onclick="if(event.target===this) closeVersionPreview()" class="app-modal fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/70 backdrop-blur-xs">
    <div class="version-modal-card bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-3xl max-h-[86vh] flex flex-col shadow-2xl overflow-hidden">
      <div class="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
        <div class="min-w-0">
          <p id="version-preview-title" class="font-bold text-slate-100 text-sm truncate">Version</p>
          <p id="version-preview-meta" class="text-[11px] text-slate-400 truncate"></p>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button id="version-tab-preview" onclick="setVersionModalMode('preview')" class="version-tab-active px-2 py-1 rounded-md text-[11px] font-semibold bg-sky-500/15 text-sky-300 border border-sky-500/30">Preview</button>
          <button id="version-tab-diff" onclick="setVersionModalMode('diff')" class="version-tab-inactive px-2 py-1 rounded-md text-[11px] font-semibold text-slate-400 hover:text-slate-200">Changes</button>
          <button onclick="closeVersionPreview()" class="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors" title="Close">
            <i data-lucide="x" class="size-4"></i>
          </button>
        </div>
      </div>
      <div id="version-preview-body" class="flex-1 overflow-auto p-4 custom-scrollbar"></div>
      <div class="px-4 py-3 border-t border-slate-800 flex items-center justify-between gap-2 shrink-0">
        <p class="text-[10px] text-slate-500">Preview is read-only. Restoring saves the current state as a backup first.</p>
        <div class="flex items-center gap-2 shrink-0">
          <button id="version-export-md" onclick="exportSelectedVersion('md')" class="px-2 py-1.5 rounded-lg border border-slate-700 text-[10px] font-bold text-slate-300 hover:text-white hover:bg-slate-800 transition-colors" title="Export this version as Markdown">MD</button>
          <button id="version-export-html" onclick="exportSelectedVersion('html')" class="px-2 py-1.5 rounded-lg border border-slate-700 text-[10px] font-bold text-slate-300 hover:text-white hover:bg-slate-800 transition-colors" title="Export this version as HTML">HTML</button>
          <button onclick="closeVersionPreview()" class="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800 transition-colors">Close</button>
          <button id="version-restore-btn" onclick="restoreSelectedVersion()" class="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold transition-colors flex items-center gap-1">
            <i data-lucide="rotate-ccw" class="size-3.5"></i>
            <span>Restore</span>
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- TOAST -->
  <div id="toast" class="app-toast fixed bottom-5 right-5 z-50">
    <div class="relative overflow-hidden bg-slate-800 border border-slate-700 text-slate-100 text-xs font-semibold px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2">
      <i data-lucide="check-circle" class="size-3.5 text-brand-400"></i>
      <span id="toast-msg"></span>
      <span class="app-toast-bar" aria-hidden="true"></span>
    </div>
  </div>

  <!-- CONTEXT MENU FOR DOC ITEMS -->
  <div id="doc-context-menu" class="hidden fixed z-50 w-44 rounded-xl border border-slate-700 bg-slate-900/95 backdrop-blur-md shadow-2xl p-1 text-xs text-slate-200">
    <button id="ctx-rename-btn" class="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-slate-200 transition-colors">
      <i data-lucide="pencil" class="size-3.5 text-slate-400"></i>
      <span>Rename</span>
    </button>
    <button id="ctx-delete-btn" class="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-rose-950/40 text-rose-400 hover:text-rose-300 transition-colors">
      <i data-lucide="trash-2" class="size-3.5"></i>
      <span>Delete Document</span>
    </button>
  </div>

  <!-- DELETE CONFIRMATION MODAL -->
  <div id="delete-modal" class="app-modal fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
    <div class="bg-slate-900 border border-slate-800 rounded-2xl p-5 max-w-sm w-full shadow-2xl space-y-4">
      <div class="flex items-center gap-3">
        <div class="size-9 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 shrink-0">
          <i data-lucide="trash-2" class="size-4"></i>
        </div>
        <div>
          <h3 class="text-sm font-bold text-white">Hapus dokumen?</h3>
          <p class="text-[11px] text-slate-400">Tindakan ini tidak dapat dibatalkan.</p>
        </div>
      </div>
      <p class="text-xs text-slate-300">Dokumen <span id="delete-modal-doc-title" class="font-semibold text-white"></span> akan dihapus permanen.</p>
      <div class="flex items-center justify-end gap-2 pt-1">
        <button onclick="closeDeleteModal()" class="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800 transition-colors">Batal</button>
        <button id="confirm-delete-btn" onclick="confirmDeleteDoc()" class="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white transition-colors shadow-sm">Hapus</button>
      </div>
    </div>
  </div>

  <!-- SHARE MODAL -->
  <div id="share-modal" class="app-modal fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
    <div class="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full shadow-2xl">
      <div class="share-m-head">
        <div class="share-m-tile">
          <i data-lucide="share-2" class="size-4"></i>
        </div>
        <div class="min-w-0 flex-1">
          <h3 class="text-[15px] font-extrabold text-white">Share Document</h3>
          <p id="share-modal-doc-title" class="text-[12px] text-slate-400 truncate max-w-[260px]">—</p>
        </div>
        <button onclick="closeShareModal()" class="app-icon-box plain p-1.5 rounded-lg text-slate-400 hover:text-white transition-colors" title="Close">
          <i data-lucide="x" class="size-4"></i>
        </button>
      </div>

      <div class="share-m-body">
        <!-- General access: Public Link -->
        <div id="share-public-section" class="space-y-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
          <div class="flex items-center justify-between gap-3">
            <div class="flex items-center gap-2.5 min-w-0">
              <span class="share-pub-ic"><i data-lucide="globe" class="size-3.5"></i></span>
              <div class="min-w-0">
                <p class="text-[13px] font-bold text-slate-200">Public Link Access</p>
                <p class="text-[11.5px] text-slate-400">Anyone with the link can view</p>
              </div>
            </div>
            <label class="relative inline-flex items-center cursor-pointer shrink-0">
              <input type="checkbox" id="share-public-toggle" onchange="togglePublicLink(this.checked)" class="sr-only peer">
              <div class="w-10 h-[22px] bg-slate-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-[18px] after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white after:rounded-full after:h-4 after:w-4 after:shadow-sm after:transition-all peer-checked:bg-brand-500"></div>
            </label>
          </div>
          <div class="flex items-center gap-2">
            <input id="share-doc-link" type="text" readonly
              class="flex-1 bg-slate-900 border border-slate-700/80 rounded-lg px-2.5 py-1 text-xs text-slate-300 font-mono outline-none select-all truncate" />
            <button id="share-copy-link-btn" onclick="copyDocumentLink()" class="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors shrink-0">
              <i data-lucide="copy" class="size-3.5"></i>
              <span>Copy</span>
            </button>
          </div>
        </div>

        <!-- Invite collaborators by email -->
        <div id="share-invite-section" class="space-y-1.5">
          <p class="text-xs font-bold text-slate-300">Invite Collaborators</p>
          <form onsubmit="inviteCollaborator(event)" class="flex items-center gap-2">
            <input id="share-invite-email" type="email" required placeholder="collaborator@example.com"
              class="flex-1 bg-slate-950 border border-slate-800 focus:border-brand-500/60 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-500 outline-none" />
            <select id="share-invite-role" class="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 outline-none">
              <option value="editor">Editor</option>
              <option value="viewer">Viewer</option>
            </select>
            <button type="submit" id="share-invite-btn" class="px-3.5 py-1.5 rounded-lg bg-brand-500 hover:bg-brand-400 text-slate-950 font-semibold text-xs transition-colors shrink-0">
              Invite
            </button>
          </form>
        </div>

        <!-- Collaborators list -->
        <div class="space-y-2">
          <div class="flex items-center justify-between text-xs text-slate-400 font-bold">
            <span>People with access</span>
            <span id="share-collaborators-count" class="font-bold text-slate-200">1</span>
          </div>
          <div id="share-collaborators-list" class="max-h-48 overflow-y-auto space-y-1.5 custom-scrollbar pr-1">
            <!-- Dynamically populated -->
          </div>
        </div>

        <!-- Request access (logged-in viewer, not a collaborator) -->
        <div id="share-request-access" class="hidden p-3 rounded-xl bg-brand-500/5 border border-brand-500/20 space-y-2">
          <p class="text-xs font-semibold text-slate-200">Want to edit this document?</p>
          <p class="text-[11px] text-slate-400">Send a request to the owner. They can approve you as an editor or viewer.</p>
          <button onclick="requestEditAccess()" id="share-request-btn" class="w-full py-1.5 rounded-lg bg-brand-500 hover:bg-brand-400 text-slate-950 font-bold text-xs transition-colors">
            Request edit access
          </button>
          <p id="share-request-status" class="hidden text-[11px] font-semibold text-amber-300"></p>
        </div>
      </div>

      <div class="share-m-foot">
        <button onclick="closeShareModal()" class="px-3.5 py-1.5 rounded-lg text-xs font-bold border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors">
          Done
        </button>
      </div>
    </div>
  </div>

  <!-- LOGIN MODAL (shown to signed-out visitors, e.g. when they click Share) -->
  <div id="login-modal" class="app-modal fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
    <div class="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-sm w-full shadow-2xl space-y-5">
      <div class="flex items-start justify-between">
        <div class="flex items-center gap-2.5">
          <img src="/azmd-logo.svg" class="size-9" alt="AzMD" />
          <div>
            <h3 id="login-modal-title" class="text-sm font-bold text-white">Sign in to AzMD</h3>
            <p id="login-modal-subtitle" class="text-[11px] text-slate-400">Collaborate, comment and share documents</p>
          </div>
        </div>
        <button onclick="closeLoginModal()" class="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors" title="Close">
          <i data-lucide="x" class="size-4"></i>
        </button>
      </div>

      <p id="login-modal-desc" class="text-xs text-slate-400 leading-relaxed">
        You're viewing this document as a guest. Sign in with your Google account to request access or manage sharing.
      </p>

      <div class="space-y-2">
        <a id="login-modal-google" href="/auth/google" class="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-800 text-xs font-bold transition-colors shadow-sm">
          <svg class="size-4" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/></svg>
          <span>Continue with Google</span>
        </a>
        <button onclick="closeLoginModal()" class="w-full py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-slate-200 transition-colors">
          Cancel
        </button>
      </div>

      <p class="text-[10px] text-slate-500 text-center">You'll come back to this document after signing in.</p>
    </div>
  </div>

  <script type="module">
    import {
      Y,
      WebsocketProvider,
      Compartment,
      EditorState,
      EditorView,
      keymap,
      lineNumbers,
      highlightActiveLine,
      defaultKeymap,
      historyKeymap,
      indentWithTab,
      markdown,
      markdownLanguage,
      syntaxHighlighting,
      HighlightStyle,
      t,
      yCollab,
      yUndoManagerKeymap,
      StateField,
      StateEffect,
      RangeSet,
      Decoration,
      gutter,
      GutterMarker,
    } from '/assets/collab.bundle.js';

    // ── Bluish Dark Theme for CodeMirror 6 (Blends with AzMD App Theme) ──
    const darkCmTheme = EditorView.theme({
      '&': {
        backgroundColor: '#0f172a',
        color: '#cbd5e1',
        height: '100%',
      },
      '.cm-content': {
        caretColor: '#f1f5f9',
        fontFamily: "'JetBrains Mono', monospace",
      },
      '.cm-cursor, .cm-dropCursor': {
        borderLeftColor: '#f1f5f9',
        borderLeftWidth: '2px',
      },
      '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection': {
        backgroundColor: '#1e3a5f !important',
      },
      '.cm-activeLine': {
        backgroundColor: 'rgba(30, 41, 59, 0.55)',
      },
      '.cm-gutters': {
        backgroundColor: '#0f172a',
        color: '#64748b',
        border: 'none',
        borderRight: 'none',
      },
      '.cm-activeLineGutter': {
        backgroundColor: 'rgba(30, 41, 59, 0.55)',
        color: '#cbd5e1',
      },
      '.cm-ySelectionInfo': {
        fontFamily: "var(--font-sans, 'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif)",
        fontWeight: '700',
        fontSize: '10.5px',
        padding: '2px 7px',
      },
    }, { dark: true });

    const darkHighlightStyle = HighlightStyle.define([
      { tag: t.keyword, color: '#818cf8' },
      { tag: [t.name, t.deleted, t.character, t.macroName], color: '#cbd5e1' },
      { tag: [t.propertyName], color: '#38bdf8' },
      { tag: [t.processingInstruction, t.string, t.inserted, t.special(t.string)], color: '#34d399' },
      { tag: [t.function(t.variableName), t.labelName], color: '#60a5fa' },
      { tag: [t.color, t.constant(t.name), t.standard(t.name)], color: '#fbbf24' },
      { tag: [t.definition(t.name), t.separator], color: '#fcd34d' },
      { tag: [t.className], color: '#2dd4bf' },
      { tag: [t.number, t.changed, t.annotation, t.modifier, t.self, t.namespace], color: '#fb923c' },
      { tag: [t.typeName], color: '#2dd4bf', fontStyle: 'italic' },
      { tag: [t.operator, t.operatorKeyword], color: '#818cf8' },
      { tag: [t.url, t.escape, t.regexp, t.link], color: '#a5b4fc' },
      { tag: [t.meta, t.comment], color: '#64748b', fontStyle: 'italic' },
      { tag: t.strong, fontWeight: 'bold', color: '#f1f5f9' },
      { tag: t.emphasis, fontStyle: 'italic', color: '#fb7185' },
      { tag: t.link, textDecoration: 'underline', color: '#a5b4fc' },
      { tag: t.heading, fontWeight: 'bold', color: '#34d399' },
      { tag: [t.atom, t.bool, t.special(t.variableName)], color: '#f43f5e' },
      { tag: t.invalid, color: '#f87171' },
      { tag: t.strikethrough, textDecoration: 'line-through' },
    ]);

    const darkExtension = [darkCmTheme, syntaxHighlighting(darkHighlightStyle)];
    const monokaiExtension = darkExtension; // Alias for backward compatibility

    // ── Quiet Light Theme for CodeMirror 6 (Light Mode) ────────────────────────
    const quietLightCmTheme = EditorView.theme({
      '&': {
        backgroundColor: '#ffffff',
        color: '#334155',
        height: '100%',
      },
      '.cm-content': {
        caretColor: '#0f172a',
        fontFamily: "'JetBrains Mono', monospace",
      },
      '.cm-cursor, .cm-dropCursor': {
        borderLeftColor: '#0f172a',
      },
      '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection': {
        backgroundColor: '#bae6fd',
      },
      '.cm-activeLine': {
        backgroundColor: 'rgba(241, 245, 249, 0.75)',
      },
      '.cm-gutters': {
        backgroundColor: '#ffffff',
        color: '#94a3b8',
        border: 'none',
        borderRight: 'none',
      },
      '.cm-activeLineGutter': {
        backgroundColor: 'rgba(241, 245, 249, 0.75)',
        color: '#334155',
        fontWeight: 'bold',
      },
      '.cm-foldPlaceholder': {
        backgroundColor: '#e2e8f0',
        color: '#64748b',
        border: 'none',
      },
      '.cm-ySelectionInfo': {
        fontFamily: "var(--font-sans, 'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif)",
        fontWeight: '700',
        fontSize: '10.5px',
        padding: '2px 7px',
      },
    }, { dark: false });

    const quietLightHighlightStyle = HighlightStyle.define([
      { tag: t.keyword, color: '#4b69c6', fontWeight: 'bold' },
      { tag: [t.name, t.deleted, t.character, t.macroName], color: '#333333' },
      { tag: [t.propertyName], color: '#433b56' },
      { tag: [t.processingInstruction, t.string, t.inserted, t.special(t.string)], color: '#448c27' },
      { tag: [t.function(t.variableName), t.labelName], color: '#aa3731', fontWeight: 'bold' },
      { tag: [t.color, t.constant(t.name), t.standard(t.name)], color: '#9c5d27' },
      { tag: [t.definition(t.name), t.separator], color: '#333333' },
      { tag: [t.className], color: '#7a3e9d', fontWeight: 'bold' },
      { tag: [t.number, t.changed, t.annotation, t.modifier, t.self, t.namespace], color: '#9c5d27' },
      { tag: [t.typeName], color: '#7a3e9d', fontStyle: 'italic' },
      { tag: [t.operator, t.operatorKeyword], color: '#777777' },
      { tag: [t.url, t.escape, t.regexp, t.link], color: '#4b69c6' },
      { tag: [t.meta, t.comment], color: '#aaaaaa', fontStyle: 'italic' },
      { tag: t.strong, fontWeight: 'bold', color: '#333333' },
      { tag: t.emphasis, fontStyle: 'italic', color: '#7a3e9d' },
      { tag: t.link, textDecoration: 'underline', color: '#4b69c6' },
      { tag: t.heading, fontWeight: 'bold', color: '#4b69c6' },
      { tag: [t.atom, t.bool, t.special(t.variableName)], color: '#9c5d27' },
      { tag: t.invalid, color: '#cd3131' },
      { tag: t.strikethrough, textDecoration: 'line-through' },
    ]);

    const quietLightExtension = [quietLightCmTheme, syntaxHighlighting(quietLightHighlightStyle)];
    const lightExtension = quietLightExtension;

    // ── Current User & Theme Setup ─────────────────────────────────────────────
    const isPublicVisitor = ${Boolean(options.isPublicVisitor)};
    const isGuest = ${isGuest};
    const targetDocId = ${JSON.stringify(options.targetDocId || null)};
    const initialNoAccess = ${options.noAccess ? JSON.stringify(options.noAccess) : 'null'};

    const currentUser = ${JSON.stringify({
      userId: user.userId,
      name: user.name,
      avatar: user.avatar || '',
      email: user.email,
    })};

    const USER_COLORS = [
      '#f43f5e', '#ec4899', '#d946ef', '#a855f7',
      '#8b5cf6', '#6366f1', '#3b82f6', '#0ea5e9',
      '#06b6d4', '#14b8a6', '#10b981', '#22c55e',
      '#84cc16', '#eab308', '#f59e0b', '#f97316'
    ];
    function getUserColor(userId) {
      let hash = 0;
      for (let i = 0; i < (userId || '').length; i++) {
        hash = (hash << 5) - hash + userId.charCodeAt(i);
        hash |= 0;
      }
      return USER_COLORS[Math.abs(hash) % USER_COLORS.length];
    }
    const myColor = getUserColor(currentUser.userId);

    // ── State ──────────────────────────────────────────────────────────────────
    let activeDocId = null;
    let loadingDocId = null;
    let allDocs = { own: [], shared: [] };
    let noAccessInfo = initialNoAccess || null;

    let view = null;
    let currentYDoc = null;
    let currentProvider = null;
    let previewAnimFrame = null;

    const themeCompartment = new Compartment();
    const readOnlyCompartment = new Compartment();
    let activeDocRole = 'owner';
    let activeDocIsPublic = false;
    const savedTheme = localStorage.getItem('marksync_theme') || 'dark';
    let activeEditorMode = 'editing'; // 'editing' | 'suggesting' | 'viewing'
    let suggestionsFilter = 'pending'; // 'pending' | 'all'
    let commentsFilter = 'open'; // 'open' | 'resolved' | 'all'
    let inspectorTab = 'comments'; // 'comments' | 'suggestions' | 'history'
    let versionList = [];
    let versionModalVersion = null;
    let versionModalMode = 'preview'; // 'preview' | 'diff'
    let currentSuggestionSelection = null;
    let currentOpenSuggestionId = null;

    // ── Markdown Formatting Toolbar (GitLab Style) ─────────────────────────────
    window.formatDoc = function(type) {
      if (!view) return;
      if (activeDocRole === 'viewer' || activeEditorMode === 'viewing') {
        showToast('Document is read-only in Viewing mode');
        return;
      }
      if (activeEditorMode === 'suggesting') {
        showToast('Direct formatting is disabled in Suggesting mode. Propose edits using the Suggest Edit popup.');
        return;
      }
      const state = view.state;
      const mainSel = state.selection.main;
      const from = mainSel.from;
      const to = mainSel.to;
      const selectedText = state.sliceDoc(from, to);

      let insertText = '';
      let newSelectionFrom = from;
      let newSelectionTo = from;

      switch (type) {
        case 'heading': {
          if (selectedText) {
            insertText = '## ' + selectedText;
          } else {
            insertText = '## Heading';
          }
          newSelectionFrom = from + insertText.length;
          newSelectionTo = from + insertText.length;
          break;
        }
        case 'bold': {
          if (selectedText) {
            insertText = '**' + selectedText + '**';
            newSelectionFrom = from + 2;
            newSelectionTo = from + 2 + selectedText.length;
          } else {
            insertText = '**bold text**';
            newSelectionFrom = from + 2;
            newSelectionTo = from + 11;
          }
          break;
        }
        case 'italic': {
          if (selectedText) {
            insertText = '*' + selectedText + '*';
            newSelectionFrom = from + 1;
            newSelectionTo = from + 1 + selectedText.length;
          } else {
            insertText = '*italic text*';
            newSelectionFrom = from + 1;
            newSelectionTo = from + 12;
          }
          break;
        }
        case 'strike': {
          if (selectedText) {
            insertText = '~~' + selectedText + '~~';
            newSelectionFrom = from + 2;
            newSelectionTo = from + 2 + selectedText.length;
          } else {
            insertText = '~~strikethrough~~';
            newSelectionFrom = from + 2;
            newSelectionTo = from + 15;
          }
          break;
        }
        case 'quote': {
          if (selectedText) {
            insertText = selectedText.split('\\n').map(l => '> ' + l).join('\\n');
          } else {
            insertText = '> Quote';
          }
          newSelectionFrom = from + insertText.length;
          newSelectionTo = from + insertText.length;
          break;
        }
        case 'code': {
          if (selectedText.includes('\\n')) {
            insertText = '\`\`\`\\n' + selectedText + '\\n\`\`\`\\n';
            newSelectionFrom = from + 4;
            newSelectionTo = from + 4 + selectedText.length;
          } else if (selectedText) {
            insertText = '\`' + selectedText + '\`';
            newSelectionFrom = from + 1;
            newSelectionTo = from + 1 + selectedText.length;
          } else {
            insertText = '\`code\`';
            newSelectionFrom = from + 1;
            newSelectionTo = from + 5;
          }
          break;
        }
        case 'link': {
          if (selectedText) {
            insertText = '[' + selectedText + '](url)';
            newSelectionFrom = from + selectedText.length + 3;
            newSelectionTo = from + selectedText.length + 6;
          } else {
            insertText = '[link text](https://example.com)';
            newSelectionFrom = from + 12;
            newSelectionTo = from + 31;
          }
          break;
        }
        case 'bullet': {
          if (selectedText) {
            insertText = selectedText.split('\\n').map(l => '- ' + l).join('\\n');
          } else {
            insertText = '- List item\\n';
          }
          newSelectionFrom = from + insertText.length;
          newSelectionTo = from + insertText.length;
          break;
        }
        case 'numbered': {
          if (selectedText) {
            insertText = selectedText.split('\\n').map((l, i) => (i + 1) + '. ' + l).join('\\n');
          } else {
            insertText = '1. List item\\n';
          }
          newSelectionFrom = from + insertText.length;
          newSelectionTo = from + insertText.length;
          break;
        }
        case 'task': {
          if (selectedText) {
            insertText = selectedText.split('\\n').map(l => '- [ ] ' + l).join('\\n');
          } else {
            insertText = '- [ ] Task item\\n';
          }
          newSelectionFrom = from + insertText.length;
          newSelectionTo = from + insertText.length;
          break;
        }
        case 'table': {
          insertText = '\\n| Header 1 | Header 2 |\\n| --- | --- |\\n| Item 1 | Item 2 |\\n';
          newSelectionFrom = from + insertText.length;
          newSelectionTo = from + insertText.length;
          break;
        }
        case 'attachment': {
          if (selectedText) {
            insertText = '![' + selectedText + '](https://)';
          } else {
            insertText = '![Image description](https://example.com/image.png)';
          }
          newSelectionFrom = from + insertText.length;
          newSelectionTo = from + insertText.length;
          break;
        }
        case 'divider': {
          insertText = '\\n\\n---\\n\\n';
          newSelectionFrom = from + insertText.length;
          newSelectionTo = from + insertText.length;
          break;
        }
        case 'comment': {
          if (selectedText) {
            insertText = '<!-- ' + selectedText + ' -->';
          } else {
            insertText = '<!-- comment -->';
          }
          newSelectionFrom = from + insertText.length;
          newSelectionTo = from + insertText.length;
          break;
        }
        default:
          return;
      }

      view.dispatch({
        changes: { from, to, insert: insertText },
        selection: { anchor: newSelectionFrom, head: newSelectionTo },
      });
      view.focus();
    };

    // ── Markdown Preview & Word Count ──────────────────────────────────────────
    function renderPreview(md) {
      const el = document.getElementById('md-preview-content');
      if (!el) return;
      if (window.marked && typeof window.marked.parse === 'function') {
        const parsed = window.marked.parse(md || '');
        // Strip scripts, inline handlers and javascript: URLs from raw HTML in Markdown.
        el.innerHTML = typeof parsed === 'string' ? sanitizeExportHtml(parsed) : '';
      } else {
        el.textContent = md || '';
      }
      highlightCommentsInPreview();
    }

    function updateWordCount(text) {
      const trimmed = (text || '').trim();
      const words = trimmed === '' ? 0 : trimmed.split(/\s+/).length;
      const chars = (text || '').length;
      const el = document.getElementById('char-count');
      if (el) el.innerHTML = words + ' words<span class="hidden sm:inline"> • ' + chars + ' chars</span>';
    }

    function schedulePreviewUpdate() {
      if (previewAnimFrame) cancelAnimationFrame(previewAnimFrame);
      previewAnimFrame = requestAnimationFrame(() => {
        if (!currentYDoc) return;
        const text = currentYDoc.getText('codemirror').toString();
        renderPreview(text);
        updateWordCount(text);
      });
    }

    // ── Contextual Comments (Inline Threads) ───────────────────────────────────
    const setCommentsEffect = StateEffect.define();
    const setCommentGutterEffect = StateEffect.define();

    class CommentGutterMarker extends GutterMarker {
      constructor(commentIds) {
        super();
        this.commentIds = commentIds;
      }
      toDOM() {
        const el = document.createElement('span');
        el.className = 'cm-comment-gutter-marker';
        el.textContent = '💬';
        el.title = (this.commentIds ? this.commentIds.length : 1) + ' comment(s) on this line';
        el.dataset.commentIds = JSON.stringify(this.commentIds || []);
        return el;
      }
    }

    const commentField = StateField.define({
      create() {
        return Decoration.none;
      },
      update(decorations, tr) {
        decorations = decorations.map(tr.changes);
        for (const e of tr.effects) {
          if (e.is(setCommentsEffect)) {
            decorations = e.value;
          }
        }
        return decorations;
      },
      provide: (f) => EditorView.decorations.from(f)
    });

    const commentGutterField = StateField.define({
      create() {
        return RangeSet.empty;
      },
      update(markers, tr) {
        markers = markers.map(tr.changes);
        for (const e of tr.effects) {
          if (e.is(setCommentGutterEffect)) {
            markers = e.value;
          }
        }
        return markers;
      }
    });

    const commentClickExtension = EditorView.domEventHandlers({
      click(event, cmView) {
        const hl = event.target.closest('.cm-comment-highlight');
        if (hl && hl.dataset.commentId) {
          event.preventDefault();
          event.stopPropagation();
          openCommentThread(hl.dataset.commentId, event.clientX, event.clientY);
          focusInspectorComment(hl.dataset.commentId);
          return true;
        }
        return false;
      }
    });

    const commentGutterExtension = gutter({
      class: 'cm-comment-gutter',
      markers: (cmView) => cmView.state.field(commentGutterField),
      domEventHandlers: {
        click(cmView, line, event) {
          const marker = event.target.closest('.cm-comment-gutter-marker');
          if (marker && marker.dataset.commentIds) {
            event.preventDefault();
            event.stopPropagation();
            try {
              const ids = JSON.parse(marker.dataset.commentIds);
              if (ids.length > 0) {
                openCommentThread(ids[0], event.clientX, event.clientY);
                focusInspectorComment(ids[0]);
                return true;
              }
            } catch (e) {}
          }
          return false;
        }
      }
    });

    let currentCommentSelection = null;
    let popoverIsOpen = false;
    let currentOpenCommentId = null;

    const commentSelectionListener = EditorView.updateListener.of((update) => {
      if (update.selectionSet || update.docChanged) {
        handleCodeMirrorSelection(update.view);
      }
    });

    function handleCodeMirrorSelection(cmView) {
      if (!cmView || !cmView.state) return;
      const sel = cmView.state.selection.main;
      if (sel.empty) {
        if (!popoverIsOpen) hideFloatingSelectionBar();
        return;
      }
      const text = cmView.state.sliceDoc(sel.from, sel.to).trim();
      if (!text) {
        hideFloatingSelectionBar();
        return;
      }
      const coords = cmView.coordsAtPos(sel.to);
      if (!coords) return;

      currentCommentSelection = {
        source: 'editor',
        from: sel.from,
        to: sel.to,
        selectedText: text,
        top: coords.top,
        left: coords.left,
      };

      currentSuggestionSelection = {
        source: 'editor',
        from: sel.from,
        to: sel.to,
        text,
        coords: { left: coords.left, top: coords.top }
      };

      // Comment is always available; Suggest appears additionally in Suggesting mode
      positionFloatingSelectionBar(coords.left, coords.top - 36, activeEditorMode === 'suggesting');
    }

    function handlePreviewSelection() {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || !sel.rangeCount) {
        if (!popoverIsOpen) hideFloatingSelectionBar();
        return;
      }
      const previewEl = document.getElementById('md-preview-content');
      if (!previewEl || !previewEl.contains(sel.anchorNode)) {
        return;
      }
      const text = sel.toString().trim();
      if (!text) {
        hideFloatingSelectionBar();
        return;
      }
      const range = sel.getRangeAt(0);
      const rect = range.getBoundingClientRect();

      let from = 0;
      let to = text.length;
      if (view && view.state) {
        const fullDoc = view.state.doc.toString();
        const idx = fullDoc.indexOf(text);
        if (idx !== -1) {
          from = idx;
          to = idx + text.length;
        }
      }

      currentCommentSelection = {
        source: 'preview',
        from: from,
        to: to,
        selectedText: text,
        top: rect.top,
        left: rect.left + rect.width / 2,
      };

      currentSuggestionSelection = {
        source: 'preview',
        from: from,
        to: to,
        text,
        coords: { left: rect.left + rect.width / 2, top: rect.top }
      };

      // Comment is always available; Suggest appears additionally in Suggesting mode
      positionFloatingSelectionBar(rect.left + rect.width / 2, rect.top - 36, activeEditorMode === 'suggesting');
    }

    function positionFloatingSelectionBar(x, y, showSuggest) {
      const bar = document.getElementById('floating-selection-bar');
      if (!bar) return;
      const commentBtn = document.getElementById('floating-comment-btn');
      const suggestBtn = document.getElementById('floating-suggest-btn');

      // Two actions share one segmented pill; a single action keeps its standalone pill
      bar.classList.toggle('grouped', Boolean(showSuggest));

      if (commentBtn) {
        commentBtn.classList.remove('hidden');
        commentBtn.classList.add('flex');
      }
      if (suggestBtn) {
        suggestBtn.classList.toggle('hidden', !showSuggest);
        suggestBtn.classList.toggle('flex', Boolean(showSuggest));
      }

      bar.classList.remove('hidden');
      bar.classList.add('flex');

      const barWidth = bar.offsetWidth || (showSuggest ? 240 : 110);
      const posX = Math.max(12, Math.min(window.innerWidth - barWidth - 12, x - barWidth / 2));
      const posY = Math.max(60, Math.min(window.innerHeight - 50, y));
      bar.style.left = posX + 'px';
      bar.style.top = posY + 'px';

      if (window.lucide && typeof window.lucide.createIcons === 'function') {
        window.lucide.createIcons();
      }
    }

    function hideFloatingSelectionBar() {
      const bar = document.getElementById('floating-selection-bar');
      if (bar) {
        bar.classList.add('hidden');
        bar.classList.remove('flex');
      }
    }

    let commentSyncAnimFrame = null;
    function syncCommentDecorations(ydoc) {
      const docToSync = ydoc || currentYDoc;
      if (!view || !docToSync) return;
      if (commentSyncAnimFrame) cancelAnimationFrame(commentSyncAnimFrame);
      commentSyncAnimFrame = requestAnimationFrame(() => {
        applyCommentDecorations(docToSync);
      });
    }

    function applyCommentDecorations(ydoc) {
      if (!view || !ydoc) return;
      if (activeDocId && currentYDoc && currentYDoc !== ydoc) return;
      const ycomments = ydoc.getMap('comments');
      const decoList = [];
      const lineToCommentIds = new Map();

      for (const [id, rawC] of ycomments.entries()) {
        const c = rawC;
        if (!c || c.status === 'deleted') continue;

        let absFrom = null;
        let absTo = null;

        if (c.relFrom && c.relTo) {
          try {
            const f = Y.createAbsolutePositionFromRelativePosition(c.relFrom, ydoc);
            const t = Y.createAbsolutePositionFromRelativePosition(c.relTo, ydoc);
            if (f && t && f.index !== undefined && t.index !== undefined) {
              absFrom = Math.min(f.index, t.index);
              absTo = Math.max(f.index, t.index);
            }
          } catch (err) {}
        }

        const docLen = view.state.doc.length;
        if (absFrom !== null && absTo !== null && absFrom < docLen) {
          const from = Math.max(0, absFrom);
          const to = Math.min(docLen, Math.max(from + 1, absTo));

          if (from < to) {
            const decoClass = c.status === 'resolved' ? 'cm-comment-highlight resolved opacity-60' : 'cm-comment-highlight';
            decoList.push({
              from,
              to,
              deco: Decoration.mark({
                class: decoClass,
                attributes: { 'data-comment-id': id }
              })
            });

            try {
              const line = view.state.doc.lineAt(from);
              if (!lineToCommentIds.has(line.from)) {
                lineToCommentIds.set(line.from, []);
              }
              lineToCommentIds.get(line.from).push(id);
            } catch (e) {}
          }
        }
      }

      decoList.sort((a, b) => a.from - b.from || a.to - b.to);
      const ranges = decoList.map(item => item.deco.range(item.from, item.to));
      const decoSet = Decoration.set(ranges, true);

      const sortedLinePositions = Array.from(lineToCommentIds.keys()).sort((a, b) => a - b);
      const gutterRanges = sortedLinePositions.map(pos => {
        const ids = lineToCommentIds.get(pos);
        return new CommentGutterMarker(ids).range(pos);
      });
      const gutterSet = RangeSet.of(gutterRanges, true);

      try {
        view.dispatch({
          effects: [
            setCommentsEffect.of(decoSet),
            setCommentGutterEffect.of(gutterSet)
          ]
        });
      } catch (err) {
        console.warn('Comment decoration dispatch deferred/skipped:', err);
      }

      highlightCommentsInPreview();
    }

    function highlightCommentsInPreview() {
      const el = document.getElementById('md-preview-content');
      if (!el || !currentYDoc) return;
      const ycomments = currentYDoc.getMap('comments');
      if (!ycomments || ycomments.size === 0) return;

      for (const [id, rawC] of ycomments.entries()) {
        const c = rawC;
        if (!c || c.status === 'deleted' || !c.selectedText) continue;
        const textToFind = c.selectedText.trim();
        if (!textToFind || textToFind.length < 2) continue;

        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
        let node;
        const nodesToReplace = [];
        while ((node = walker.nextNode())) {
          if (node.parentElement && (node.parentElement.tagName === 'SCRIPT' || node.parentElement.tagName === 'STYLE' || node.parentElement.classList.contains('preview-comment-highlight'))) {
            continue;
          }
          const idx = node.nodeValue.indexOf(textToFind);
          if (idx !== -1) {
            nodesToReplace.push({ node, idx, textToFind, commentId: id, isResolved: c.status === 'resolved' });
            break;
          }
        }

        for (const item of nodesToReplace) {
          try {
            const full = item.node.nodeValue;
            const before = full.slice(0, item.idx);
            const match = full.slice(item.idx, item.idx + item.textToFind.length);
            const after = full.slice(item.idx + item.textToFind.length);

            const parent = item.node.parentNode;
            if (!parent) continue;

            const span = document.createElement('span');
            span.className = 'preview-comment-highlight' + (item.isResolved ? ' resolved opacity-60' : '');
            span.dataset.commentId = item.commentId;
            span.textContent = match;

            const frag = document.createDocumentFragment();
            if (before) frag.appendChild(document.createTextNode(before));
            frag.appendChild(span);
            if (after) frag.appendChild(document.createTextNode(after));

            parent.replaceChild(frag, item.node);
          } catch (err) {}
        }
      }
    }

    function positionCommentPopover(x, y) {
      const popover = document.getElementById('comment-popover');
      if (!popover) return;
      const width = Math.min(320, window.innerWidth - 30);
      const posX = Math.max(15, Math.min(window.innerWidth - width - 15, x));
      const posY = Math.max(65, Math.min(window.innerHeight - 340, y));
      popover.style.left = posX + 'px';
      popover.style.top = posY + 'px';
    }

    window.closeCommentPopover = function() {
      const popover = document.getElementById('comment-popover');
      if (popover) {
        popover.classList.add('hidden');
      }
      popoverIsOpen = false;
      currentOpenCommentId = null;
    };

    window.openCommentFormForCurrentSelection = function(event) {
      if (event) {
        event.preventDefault();
        event.stopPropagation();
      }
      if (isGuest || isPublicVisitor || !currentUser || !currentUser.userId || currentUser.userId.startsWith('usr_guest_')) {
        hideFloatingSelectionBar();
        openLoginModal('comment');
        return;
      }
      if (!currentCommentSelection) return;
      hideFloatingSelectionBar();

      const popover = document.getElementById('comment-popover');
      const content = document.getElementById('comment-popover-content');
      if (!popover || !content) return;

      currentOpenCommentId = null;
      const quote = escapeHtml(currentCommentSelection.selectedText.length > 90 
        ? currentCommentSelection.selectedText.slice(0, 90) + '...' 
        : currentCommentSelection.selectedText);

      content.innerHTML =
        '<div class="flex items-center justify-between pb-2 border-b border-slate-700/60">' +
          '<div class="flex items-center gap-1.5 font-bold text-slate-200">' +
            '<i data-lucide="message-square-plus" class="size-3.5 text-amber-400"></i>' +
            '<span>Add Comment</span>' +
          '</div>' +
          '<button onclick="closeCommentPopover()" class="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-200">' +
            '<i data-lucide="x" class="size-3.5"></i>' +
          '</button>' +
        '</div>' +
        '<div class="comment-quote-box p-2.5 rounded-xl border-l-2 border-amber-400 text-[11px] italic font-mono break-all line-clamp-3">' +
          '"' + quote + '"' +
        '</div>' +
        '<div class="space-y-2">' +
          '<textarea id="new-comment-input" rows="3" placeholder="Type your comment..." class="w-full px-2.5 py-1.5 rounded-xl bg-slate-950/70 border border-slate-700 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400/50 resize-none"></textarea>' +
          '<div class="flex items-center justify-end gap-2">' +
            '<button onclick="closeCommentPopover()" class="px-2.5 py-1 rounded-lg hover:bg-slate-800 text-slate-400 text-xs font-semibold">Cancel</button>' +
            '<button id="btn-submit-comment" onclick="submitCurrentComment()" class="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors shadow-sm">Comment</button>' +
          '</div>' +
        '</div>';

      positionCommentPopover(currentCommentSelection.left, currentCommentSelection.top + 10);
      popover.classList.remove('hidden');
      popoverIsOpen = true;
      if (window.lucide) window.lucide.createIcons();

      setTimeout(() => {
        const input = document.getElementById('new-comment-input');
        if (input) {
          input.focus();
          input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
              submitCurrentComment();
            }
          });
        }
      }, 50);
    };

    window.submitCurrentComment = function() {
      if (isGuest || isPublicVisitor || !currentUser || !currentUser.userId || currentUser.userId.startsWith('usr_guest_')) {
        openLoginModal('comment');
        return;
      }
      const input = document.getElementById('new-comment-input');
      if (!input || !currentCommentSelection || !currentYDoc) return;
      const content = input.value.trim();
      if (!content) {
        input.focus();
        return;
      }

      const ytext = currentYDoc.getText('codemirror');
      const from = Math.max(0, Math.min(ytext.length, currentCommentSelection.from));
      const to = Math.max(from, Math.min(ytext.length, currentCommentSelection.to));

      const relFrom = Y.createRelativePositionFromTypeIndex(ytext, from);
      const relTo = Y.createRelativePositionFromTypeIndex(ytext, to);

      const commentId = 'c_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
      const messageId = 'm_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
      const now = new Date().toISOString();

      const commentObj = {
        id: commentId,
        docId: activeDocId,
        userId: currentUser.userId,
        userName: currentUser.name || 'Anonymous',
        userAvatar: currentUser.avatar || '',
        selectedText: currentCommentSelection.selectedText,
        relFrom: JSON.parse(JSON.stringify(relFrom)),
        relTo: JSON.parse(JSON.stringify(relTo)),
        status: 'open',
        createdAt: now,
        updatedAt: now,
        messages: [
          {
            id: messageId,
            commentId: commentId,
            userId: currentUser.userId,
            userName: currentUser.name || 'Anonymous',
            userAvatar: currentUser.avatar || '',
            content: content,
            createdAt: now,
          }
        ]
      };

      const ycomments = currentYDoc.getMap('comments');
      ycomments.set(commentId, commentObj);

      closeCommentPopover();
      showToast('Comment added');
      renderCommentsDrawerList();
    };

    function formatCommentTimestamp(ts) {
      if (!ts) return '';
      try {
        const d = typeof ts === 'number' ? new Date(ts * 1000) : new Date(ts);
        const diff = Math.floor((Date.now() - d.getTime()) / 1000);
        if (diff < 60) return 'Just now';
        if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
        if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
        return d.toLocaleDateString();
      } catch { return ''; }
    }

    function timeAgo(ts) {
      if (!ts) return 'Just now';
      try {
        let ms = 0;
        if (typeof ts === 'number') {
          ms = ts < 1e11 ? ts * 1000 : ts;
        } else {
          ms = new Date(ts).getTime();
        }
        if (isNaN(ms) || ms <= 0) return 'Just now';
        const diff = Math.floor((Date.now() - ms) / 1000);
        if (diff < 10) return 'Just now';
        if (diff < 60) return diff + 's ago';
        if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
        if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
        if (diff < 2592000) return Math.floor(diff / 86400) + 'd ago';
        return new Date(ms).toLocaleDateString();
      } catch {
        return 'Just now';
      }
    }

    window.openCommentThread = function(commentId, anchorX, anchorY) {
      if (!currentYDoc) return;
      const ycomments = currentYDoc.getMap('comments');
      const comment = ycomments.get(commentId);
      if (!comment) return;

      const popover = document.getElementById('comment-popover');
      const content = document.getElementById('comment-popover-content');
      if (!popover || !content) return;

      currentOpenCommentId = commentId;
      const isGuestUser = Boolean(isGuest || isPublicVisitor || !currentUser || !currentUser.userId || currentUser.userId.startsWith('usr_guest_'));
      const isResolved = comment.status === 'resolved';
      const canDelete = !isGuestUser && (currentUser.userId === comment.userId || activeDocRole === 'owner');
      const authorInitial = escapeHtml((comment.userName || 'U')[0].toUpperCase());
      const quote = escapeHtml(comment.selectedText.length > 90 ? comment.selectedText.slice(0, 90) + '...' : comment.selectedText);

      const messages = Array.isArray(comment.messages) ? comment.messages : [];
      const initialMsg = messages[0] || { content: '' };
      const replies = messages.slice(1);

      const statusBadge = isResolved
        ? '<span class="status-resolved px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide bg-teal-500/20 text-teal-300 border border-teal-500/30">Resolved</span>'
        : '<span class="status-active px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide bg-amber-500/20 text-amber-300 border border-amber-500/30">Active</span>';

      const resolveBtn = !isGuestUser
        ? '<button onclick="toggleResolveComment(\\'' + commentId + '\\')" class="p-1 rounded-md hover:bg-slate-800 text-slate-400 hover:text-emerald-400 transition-colors" title="' + (isResolved ? 'Reopen thread' : 'Resolve thread') + '">' +
            '<i data-lucide="' + (isResolved ? 'rotate-ccw' : 'check') + '" class="size-3.5"></i>' +
          '</button>'
        : '';

      const deleteBtn = canDelete
        ? '<button onclick="deleteComment(\\'' + commentId + '\\')" class="p-1 rounded-md hover:bg-slate-800 text-slate-400 hover:text-rose-400 transition-colors" title="Delete thread"><i data-lucide="trash-2" class="size-3.5"></i></button>'
        : '';

      const authorAvatar = comment.userAvatar
        ? '<img src="' + escapeHtml(comment.userAvatar) + '" referrerpolicy="no-referrer" class="size-5 rounded-full object-cover border border-slate-700" alt="' + escapeHtml(comment.userName) + '" onerror="this.style.display=\\'none\\'; if(this.nextElementSibling) this.nextElementSibling.style.display=\\'flex\\';" />' +
          '<div class="size-5 rounded-full bg-indigo-600 text-[10px] font-bold text-white items-center justify-center hidden">' + authorInitial + '</div>'
        : '<div class="size-5 rounded-full bg-indigo-600 text-[10px] font-bold text-white flex items-center justify-center">' + authorInitial + '</div>';

      const repliesHtml = replies.map(r => {
        const rInitial = escapeHtml((r.userName || 'U')[0].toUpperCase());
        const canDeleteReply = !isGuestUser && (currentUser.userId === r.userId || activeDocRole === 'owner');
        const rAvatar = r.userAvatar
          ? '<img src="' + escapeHtml(r.userAvatar) + '" referrerpolicy="no-referrer" class="size-4 rounded-full object-cover border border-slate-700" alt="' + escapeHtml(r.userName) + '" onerror="this.style.display=\\'none\\'; if(this.nextElementSibling) this.nextElementSibling.style.display=\\'flex\\';" />' +
            '<div class="size-4 rounded-full bg-slate-700 text-[9px] font-bold text-white items-center justify-center hidden">' + rInitial + '</div>'
          : '<div class="size-4 rounded-full bg-slate-700 text-[9px] font-bold text-white flex items-center justify-center">' + rInitial + '</div>';

        const rDeleteBtn = canDeleteReply
          ? '<button onclick="deleteCommentReply(\\'' + commentId + '\\', \\'' + r.id + '\\')" class="opacity-0 group-hover/reply:opacity-100 p-0.5 rounded hover:bg-slate-800 text-slate-500 hover:text-rose-400 transition-all" title="Delete reply"><i data-lucide="trash-2" class="size-3.5"></i></button>'
          : '';

        return '<div class="space-y-1 pl-3 border-l border-slate-800 pt-1 group/reply">' +
          '<div class="flex items-center justify-between">' +
            '<div class="flex items-center gap-1.5">' +
              rAvatar +
              '<span class="font-semibold text-slate-300 text-[11px]">' + escapeHtml(r.userName || 'Anonymous') + '</span>' +
            '</div>' +
            '<div class="flex items-center gap-1">' +
              '<span class="text-[10px] text-slate-500">' + formatCommentTimestamp(r.createdAt) + '</span>' +
              rDeleteBtn +
            '</div>' +
          '</div>' +
          '<p class="text-xs text-slate-300 pl-5 whitespace-pre-wrap leading-relaxed">' + escapeHtml(r.content) + '</p>' +
        '</div>';
      }).join('');

      const replySectionHtml = isGuestUser
        ? '<div class="pt-2 border-t border-slate-700/60 flex items-center justify-between gap-2">' +
            '<span class="text-[11px] text-slate-400">Sign in to join the conversation</span>' +
            '<button onclick="openLoginModal(\\'comment\\')" class="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-colors shadow-sm shrink-0 flex items-center gap-1.5">' +
              '<i data-lucide="log-in" class="size-3.5"></i>' +
              '<span>Sign in to reply</span>' +
            '</button>' +
          '</div>'
        : '<div class="pt-2 border-t border-slate-700/60 flex items-center gap-2">' +
            '<input id="reply-comment-input" type="text" placeholder="Reply to thread..." class="flex-1 px-2.5 py-1.5 rounded-xl bg-slate-950/70 border border-slate-700 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400/50" />' +
            '<button onclick="submitCommentReply(\\'' + commentId + '\\')" class="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-colors shadow-sm shrink-0">' +
              'Reply' +
            '</button>' +
          '</div>';

      content.innerHTML =
        '<div class="flex items-center justify-between pb-2 border-b border-slate-700/60">' +
          '<div class="flex items-center gap-2">' +
            statusBadge +
          '</div>' +
          '<div class="flex items-center gap-1">' +
            resolveBtn +
            deleteBtn +
            '<button onclick="closeCommentPopover()" class="p-1 rounded-md hover:bg-slate-800 text-slate-400 hover:text-slate-200" title="Close">' +
              '<i data-lucide="x" class="size-3.5"></i>' +
            '</button>' +
          '</div>' +
        '</div>' +

        '<div class="comment-quote-box p-2.5 rounded-xl border-l-2 border-amber-400 text-[11px] italic font-mono break-all line-clamp-2">' +
          '"' + quote + '"' +
        '</div>' +

        '<div class="max-h-60 overflow-y-auto space-y-2.5 pr-1">' +
          '<div class="space-y-1">' +
            '<div class="flex items-center justify-between">' +
              '<div class="flex items-center gap-1.5">' +
                authorAvatar +
                '<span class="font-bold text-slate-200 text-xs">' + escapeHtml(comment.userName || 'Anonymous') + '</span>' +
              '</div>' +
              '<span class="text-[10px] text-slate-400">' + formatCommentTimestamp(comment.createdAt) + '</span>' +
            '</div>' +
            '<p class="text-xs text-slate-200 pl-6 whitespace-pre-wrap leading-relaxed">' + escapeHtml(initialMsg.content) + '</p>' +
          '</div>' +
          repliesHtml +
        '</div>' +

        replySectionHtml;

      if (anchorX !== undefined && anchorY !== undefined) {
        positionCommentPopover(anchorX, anchorY);
      } else {
        let posCalculated = false;
        if (view && comment.relFrom) {
          try {
            const absFrom = Y.createAbsolutePositionFromRelativePosition(comment.relFrom, currentYDoc);
            if (absFrom && absFrom.index !== undefined) {
              const coords = view.coordsAtPos(absFrom.index);
              if (coords) {
                positionCommentPopover(coords.left + 20, coords.top + 10);
                posCalculated = true;
              }
            }
          } catch (e) {}
        }
        if (!posCalculated) {
          positionCommentPopover(window.innerWidth - 360, 100);
        }
      }

      popover.classList.remove('hidden');
      popoverIsOpen = true;
      if (window.lucide) window.lucide.createIcons();

      setTimeout(() => {
        const replyInput = document.getElementById('reply-comment-input');
        if (replyInput) {
          replyInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
              submitCommentReply(commentId);
            }
          });
        }
      }, 50);
    };

    window.submitCommentReply = function(commentId) {
      if (isGuest || isPublicVisitor || !currentUser || !currentUser.userId || currentUser.userId.startsWith('usr_guest_')) {
        openLoginModal('comment');
        return;
      }
      const input = document.getElementById('reply-comment-input');
      if (!input || !currentYDoc) return;
      const content = input.value.trim();
      if (!content) return;

      const ycomments = currentYDoc.getMap('comments');
      const comment = ycomments.get(commentId);
      if (!comment) return;

      const replyMsg = {
        id: 'm_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8),
        commentId: commentId,
        userId: currentUser.userId,
        userName: currentUser.name || 'Anonymous',
        userAvatar: currentUser.avatar || '',
        content: content,
        createdAt: new Date().toISOString(),
      };

      const messages = Array.isArray(comment.messages) ? [...comment.messages, replyMsg] : [replyMsg];
      ycomments.set(commentId, {
        ...comment,
        messages,
        updatedAt: new Date().toISOString(),
      });

      openCommentThread(commentId);
      renderCommentsDrawerList();
    };

    window.toggleResolveComment = function(commentId) {
      if (isGuest || isPublicVisitor || !currentUser || !currentUser.userId || currentUser.userId.startsWith('usr_guest_')) {
        openLoginModal('comment');
        return;
      }
      if (!currentYDoc) return;
      const ycomments = currentYDoc.getMap('comments');
      const comment = ycomments.get(commentId);
      if (!comment) return;

      const newStatus = comment.status === 'resolved' ? 'open' : 'resolved';
      ycomments.set(commentId, {
        ...comment,
        status: newStatus,
        updatedAt: new Date().toISOString(),
      });

      showToast(newStatus === 'resolved' ? 'Thread resolved' : 'Thread reopened');
      openCommentThread(commentId);
      renderCommentsDrawerList();
    };

    window.deleteComment = function(commentId) {
      if (isGuest || isPublicVisitor || !currentUser || !currentUser.userId || currentUser.userId.startsWith('usr_guest_')) {
        return;
      }
      if (!currentYDoc) return;
      const ycomments = currentYDoc.getMap('comments');
      ycomments.delete(commentId);
      closeCommentPopover();
      showToast('Comment deleted');
      renderCommentsDrawerList();
    };

    window.deleteCommentReply = function(commentId, replyId) {
      if (isGuest || isPublicVisitor || !currentUser || !currentUser.userId || currentUser.userId.startsWith('usr_guest_')) {
        return;
      }
      if (!currentYDoc) return;
      const ycomments = currentYDoc.getMap('comments');
      const comment = ycomments.get(commentId);
      if (!comment || !Array.isArray(comment.messages)) return;

      const filtered = comment.messages.filter(m => m.id !== replyId);
      ycomments.set(commentId, {
        ...comment,
        messages: filtered,
        updatedAt: new Date().toISOString(),
      });

      openCommentThread(commentId);
      renderCommentsDrawerList();
    };

    // ── Suggesting Mode & PR-Style Diffs ───────────────────────────────────────
    const setSuggestionsEffect = StateEffect.define();
    const setSuggestionGutterEffect = StateEffect.define();

    class SuggestionGutterMarker extends GutterMarker {
      constructor(suggestionIds) {
        super();
        this.suggestionIds = suggestionIds;
      }
      toDOM() {
        const el = document.createElement('span');
        el.className = 'cm-suggestion-gutter-marker';
        el.textContent = '⇄';
        el.title = (this.suggestionIds ? this.suggestionIds.length : 1) + ' suggestion(s) on this line';
        el.dataset.suggestionIds = JSON.stringify(this.suggestionIds || []);
        return el;
      }
    }

    const suggestionField = StateField.define({
      create() {
        return Decoration.none;
      },
      update(decorations, tr) {
        decorations = decorations.map(tr.changes);
        for (const e of tr.effects) {
          if (e.is(setSuggestionsEffect)) {
            decorations = e.value;
          }
        }
        return decorations;
      },
      provide: (f) => EditorView.decorations.from(f)
    });

    const suggestionGutterField = StateField.define({
      create() {
        return RangeSet.empty;
      },
      update(markers, tr) {
        markers = markers.map(tr.changes);
        for (const e of tr.effects) {
          if (e.is(setSuggestionGutterEffect)) {
            markers = e.value;
          }
        }
        return markers;
      }
    });

    const suggestionClickExtension = EditorView.domEventHandlers({
      click(event, cmView) {
        const delEl = event.target.closest('.suggestion-del');
        if (delEl && delEl.dataset.suggestionId) {
          event.preventDefault();
          event.stopPropagation();
          openSuggestionPopover(delEl.dataset.suggestionId, event.clientX, event.clientY);
          focusInspectorSuggestion(delEl.dataset.suggestionId);
          return true;
        }
        return false;
      }
    });

    const suggestionGutterExtension = gutter({
      class: 'cm-suggestion-gutter',
      markers: (cmView) => cmView.state.field(suggestionGutterField),
      domEventHandlers: {
        click(cmView, line, event) {
          const marker = event.target.closest('.cm-suggestion-gutter-marker');
          if (marker && marker.dataset.suggestionIds) {
            event.preventDefault();
            event.stopPropagation();
            try {
              const ids = JSON.parse(marker.dataset.suggestionIds);
              if (ids.length > 0) {
                openSuggestionPopover(ids[0], event.clientX, event.clientY);
                focusInspectorSuggestion(ids[0]);
                return true;
              }
            } catch (e) {}
          }
          return false;
        }
      }
    });

    const suggestionKeydownExtension = EditorView.domEventHandlers({
      keydown(event, cmView) {
        if (activeEditorMode !== 'suggesting') return false;

        // Navigation and cursor keys should work normally so user can place cursor / select text
        const navKeys = [
          'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
          'Home', 'End', 'PageUp', 'PageDown', 'Escape'
        ];
        if (navKeys.includes(event.key)) return false;

        // Modifier keys alone shouldn't trigger anything
        const modifierKeys = ['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Tab'];
        if (modifierKeys.includes(event.key)) return false;

        // Allow Ctrl/Cmd + C (copy), Ctrl/Cmd + A (select all)
        if (event.ctrlKey || event.metaKey) {
          if (event.key === 'c' || event.key === 'C' || event.key === 'a' || event.key === 'A') {
            return false;
          }
          // Intercept Cut (Ctrl/Cmd + X) -> propose deleting selected text
          if (event.key === 'x' || event.key === 'X') {
            const sel = cmView.state.selection.main;
            if (!sel.empty) {
              event.preventDefault();
              event.stopPropagation();
              const selText = cmView.state.sliceDoc(sel.from, sel.to);
              try {
                navigator.clipboard.writeText(selText);
              } catch (e) {}
              const coords = cmView.coordsAtPos(sel.to);
              openSuggestionFormWithInitial(sel.from, sel.to, selText, '', coords);
              return true;
            }
            return false;
          }
          // Block undo/redo or other shortcuts from directly modifying document in suggesting mode
          if (['z', 'Z', 'y', 'Y'].includes(event.key)) {
            event.preventDefault();
            return true;
          }
          return false;
        }

        const sel = cmView.state.selection.main;
        const isDelete = event.key === 'Backspace' || event.key === 'Delete';
        const isEnter = event.key === 'Enter';
        const isPrintable = event.key.length === 1 && !event.altKey;

        if (!isDelete && !isEnter && !isPrintable) {
          return false;
        }

        event.preventDefault();
        event.stopPropagation();

        if (!sel.empty) {
          // Replace or delete non-empty selection
          const selText = cmView.state.sliceDoc(sel.from, sel.to);
          const initialReplacement = isDelete ? '' : (isEnter ? '\\n' : event.key);
          const coords = cmView.coordsAtPos(sel.to);
          openSuggestionFormWithInitial(sel.from, sel.to, selText, initialReplacement, coords);
          return true;
        }

        // Empty selection (cursor position only)
        if (event.key === 'Backspace') {
          if (sel.from > 0) {
            const from = sel.from - 1;
            const to = sel.from;
            const charToDelete = cmView.state.sliceDoc(from, to);
            const coords = cmView.coordsAtPos(to);
            openSuggestionFormWithInitial(from, to, charToDelete, '', coords);
          }
          return true;
        }

        if (event.key === 'Delete') {
          if (sel.from < cmView.state.doc.length) {
            const from = sel.from;
            const to = sel.from + 1;
            const charToDelete = cmView.state.sliceDoc(from, to);
            const coords = cmView.coordsAtPos(from);
            openSuggestionFormWithInitial(from, to, charToDelete, '', coords);
          }
          return true;
        }

        if (isPrintable || isEnter) {
          const insertChar = isEnter ? '\\n' : event.key;
          const coords = cmView.coordsAtPos(sel.from);
          openSuggestionFormWithInitial(sel.from, sel.from, '', insertChar, coords);
          return true;
        }

        return false;
      },
      paste(event, cmView) {
        if (activeEditorMode !== 'suggesting') return false;
        event.preventDefault();
        event.stopPropagation();
        const pastedText = event.clipboardData ? event.clipboardData.getData('text/plain') : '';
        if (!pastedText) return true;
        const sel = cmView.state.selection.main;
        const origText = sel.empty ? '' : cmView.state.sliceDoc(sel.from, sel.to);
        const coords = cmView.coordsAtPos(sel.to);
        openSuggestionFormWithInitial(sel.from, sel.to, origText, pastedText, coords);
        return true;
      },
      drop(event, cmView) {
        if (activeEditorMode === 'suggesting' || activeEditorMode === 'viewing') {
          event.preventDefault();
          return true;
        }
        return false;
      }
    });

    let suggestionSyncAnimFrame = null;
    function syncSuggestionDecorations(ydoc) {
      const docToSync = ydoc || currentYDoc;
      if (!view || !docToSync) return;
      if (suggestionSyncAnimFrame) cancelAnimationFrame(suggestionSyncAnimFrame);
      suggestionSyncAnimFrame = requestAnimationFrame(() => {
        applySuggestionDecorations(docToSync);
      });
    }

    function applySuggestionDecorations(ydoc) {
      if (!view || !ydoc) return;
      if (activeDocId && currentYDoc && currentYDoc !== ydoc) return;
      const ysuggestions = ydoc.getMap('suggestions');
      const decoList = [];
      const lineToSugIds = new Map();

      for (const [id, rawS] of ysuggestions.entries()) {
        const s = rawS;
        if (!s || s.status !== 'pending') continue;

        let absFrom = null;
        let absTo = null;

        if (s.relFrom && s.relTo) {
          try {
            const f = Y.createAbsolutePositionFromRelativePosition(s.relFrom, ydoc);
            const t = Y.createAbsolutePositionFromRelativePosition(s.relTo, ydoc);
            if (f && t && f.index !== undefined && t.index !== undefined) {
              absFrom = Math.min(f.index, t.index);
              absTo = Math.max(f.index, t.index);
            }
          } catch (err) {}
        }

        const docLen = view.state.doc.length;
        if (absFrom !== null && absTo !== null && absFrom <= docLen) {
          const from = Math.max(0, absFrom);
          const to = Math.min(docLen, Math.max(from, absTo));

          if (from < to) {
            decoList.push({
              from,
              to,
              deco: Decoration.mark({
                class: 'suggestion-del',
                attributes: {
                  'data-suggestion-id': id,
                  'title': 'Suggested replacement: ' + (s.suggestedText || '(deletion)')
                }
              })
            });
          }

          try {
            const line = view.state.doc.lineAt(from < docLen ? from : Math.max(0, docLen - 1));
            if (!lineToSugIds.has(line.from)) {
              lineToSugIds.set(line.from, []);
            }
            lineToSugIds.get(line.from).push(id);
          } catch (e) {}
        }
      }

      decoList.sort((a, b) => a.from - b.from || a.to - b.to);
      const ranges = decoList.map(item => item.deco.range(item.from, item.to));
      const decoSet = Decoration.set(ranges, true);

      const sortedLinePositions = Array.from(lineToSugIds.keys()).sort((a, b) => a - b);
      const gutterRanges = sortedLinePositions.map(pos => {
        const ids = lineToSugIds.get(pos);
        return new SuggestionGutterMarker(ids).range(pos);
      });
      const gutterSet = RangeSet.of(gutterRanges, true);

      try {
        view.dispatch({
          effects: [
            setSuggestionsEffect.of(decoSet),
            setSuggestionGutterEffect.of(gutterSet)
          ]
        });
      } catch (err) {
        console.warn('Suggestion decoration dispatch deferred/skipped:', err);
      }

      highlightSuggestionsInPreview();
      renderSuggestionsDrawerList();
    }

    function highlightSuggestionsInPreview() {
      const el = document.getElementById('md-preview-content');
      if (!el || !currentYDoc) return;
      const ysuggestions = currentYDoc.getMap('suggestions');
      if (!ysuggestions || ysuggestions.size === 0) return;

      for (const [id, rawS] of ysuggestions.entries()) {
        const s = rawS;
        if (!s || s.status !== 'pending' || !s.originalText) continue;
        const textToFind = s.originalText.trim();
        if (!textToFind || textToFind.length < 2) continue;

        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
        let node;
        const nodesToReplace = [];
        while ((node = walker.nextNode())) {
          if (node.parentElement && (
            node.parentElement.tagName === 'SCRIPT' ||
            node.parentElement.tagName === 'STYLE' ||
            node.parentElement.classList.contains('preview-suggestion-del') ||
            node.parentElement.classList.contains('preview-suggestion-add')
          )) {
            continue;
          }
          const idx = node.nodeValue.indexOf(textToFind);
          if (idx !== -1) {
            nodesToReplace.push({ node, idx, textToFind, sugId: id, sugText: s.suggestedText });
            break;
          }
        }

        for (const item of nodesToReplace) {
          try {
            const full = item.node.nodeValue;
            const before = full.slice(0, item.idx);
            const match = full.slice(item.idx, item.idx + item.textToFind.length);
            const after = full.slice(item.idx + item.textToFind.length);

            const parent = item.node.parentNode;
            if (!parent) continue;

            const delSpan = document.createElement('del');
            delSpan.className = 'preview-suggestion-del';
            delSpan.dataset.suggestionId = item.sugId;
            delSpan.textContent = match;

            const addSpan = document.createElement('ins');
            addSpan.className = 'preview-suggestion-add';
            addSpan.dataset.suggestionId = item.sugId;
            addSpan.textContent = item.sugText ? (' ' + item.sugText) : ' (deleted)';

            const frag = document.createDocumentFragment();
            if (before) frag.appendChild(document.createTextNode(before));
            frag.appendChild(delSpan);
            frag.appendChild(addSpan);
            if (after) frag.appendChild(document.createTextNode(after));

            parent.replaceChild(frag, item.node);
          } catch (err) {}
        }
      }
    }

    function positionSuggestionPopover(x, y) {
      const popover = document.getElementById('suggestion-popover');
      if (!popover) return;
      const width = Math.min(340, window.innerWidth - 30);
      const posX = Math.max(15, Math.min(window.innerWidth - width - 15, x));
      const posY = Math.max(65, Math.min(window.innerHeight - 340, y));
      popover.style.left = posX + 'px';
      popover.style.top = posY + 'px';
    }

    window.closeSuggestionPopover = function() {
      const popover = document.getElementById('suggestion-popover');
      if (popover) {
        popover.classList.add('hidden');
      }
      currentOpenSuggestionId = null;
    };

    window.updateModeSwitcherUI = function() {
      const isOwner = (activeDocRole === 'owner');
      const isViewer = (activeDocRole === 'viewer' || isPublicVisitor);

      // Mode switcher menu container is strictly visible and changeable ONLY by the document owner
      const container = document.getElementById('mode-switcher-container');
      if (container) {
        if (isOwner) {
          container.classList.remove('hidden');
        } else {
          container.classList.add('hidden');
        }
      }

      const btn = document.getElementById('mode-switcher-btn');
      const label = document.getElementById('mode-label');
      const iconWrapper = document.getElementById('mode-icon-wrapper');
      const dropdown = document.getElementById('mode-dropdown');
      const optEditing = document.getElementById('mode-opt-editing');
      const optSuggesting = document.getElementById('mode-opt-suggesting');
      const optViewing = document.getElementById('mode-opt-viewing');

      // Direct editing option is strictly restricted to the document owner
      if (optEditing) {
        if (isOwner) {
          optEditing.classList.remove('hidden');
          optEditing.classList.remove('opacity-40', 'cursor-not-allowed');
        } else {
          optEditing.classList.add('hidden');
        }
      }

      if (isViewer) {
        activeEditorMode = 'viewing';
      }

      if (optSuggesting) {
        optSuggesting.classList.toggle('opacity-40', isViewer);
        optSuggesting.classList.toggle('cursor-not-allowed', isViewer);
      }

      document.querySelectorAll('.mode-check').forEach(el => el.classList.add('hidden'));

      if (activeEditorMode === 'editing') {
        if (label) label.textContent = 'Editing';
        if (iconWrapper) iconWrapper.innerHTML = '<i data-lucide="edit-3" class="size-3.5 text-brand-400"></i>';
        const chk = document.getElementById('mode-check-editing');
        if (chk) chk.classList.remove('hidden');
      } else if (activeEditorMode === 'suggesting') {
        if (label) label.textContent = 'Suggesting';
        if (iconWrapper) iconWrapper.innerHTML = '<i data-lucide="git-pull-request" class="size-3.5 text-emerald-400"></i>';
        const chk = document.getElementById('mode-check-suggesting');
        if (chk) chk.classList.remove('hidden');
      } else if (activeEditorMode === 'viewing') {
        if (label) label.textContent = 'Viewing';
        if (iconWrapper) iconWrapper.innerHTML = '<i data-lucide="eye" class="size-3.5 text-sky-400"></i>';
        const chk = document.getElementById('mode-check-viewing');
        if (chk) chk.classList.remove('hidden');
      }
      if (btn) btn.setAttribute('data-mode', activeEditorMode);
      const mBtn = document.getElementById('m-mode-btn');
      const mLbl = document.getElementById('m-mode-label');
      if (mBtn) mBtn.setAttribute('data-mode', activeEditorMode);
      if (mLbl) mLbl.textContent = activeEditorMode.charAt(0).toUpperCase() + activeEditorMode.slice(1);

      // Reconfigure CodeMirror editable / readOnly state
      const isReadOnly = (activeEditorMode === 'viewing' || isViewer);
      if (view && readOnlyCompartment) {
        try {
          view.dispatch({
            effects: readOnlyCompartment.reconfigure([
              EditorState.readOnly.of(isReadOnly),
              EditorView.editable.of(!isReadOnly),
            ])
          });
        } catch (e) {}
      }

      if (window.lucide && typeof window.lucide.createIcons === 'function') {
        window.lucide.createIcons();
      }
    };

    window.toggleModeDropdown = function(event) {
      if (event) {
        event.preventDefault();
        event.stopPropagation();
      }
      if (activeDocRole !== 'owner') return;
      const dropdown = document.getElementById('mode-dropdown');
      if (dropdown) dropdown.classList.toggle('is-open');
    };

    function syncEditorModeFromDoc() {
      const isViewer = (activeDocRole === 'viewer' || isPublicVisitor);
      if (isViewer) {
        activeEditorMode = 'viewing';
      } else {
        const ysettings = currentYDoc ? currentYDoc.getMap('settings') : null;
        const docMode = ysettings ? ysettings.get('editorMode') : null;
        if (docMode && ['editing', 'suggesting', 'viewing'].includes(docMode)) {
          activeEditorMode = docMode;
        } else {
          activeEditorMode = 'editing';
          if (activeDocRole === 'owner' && ysettings && !ysettings.has('editorMode')) {
            ysettings.set('editorMode', 'editing');
          }
        }
      }
      updateModeSwitcherUI();
    }

    window.setEditorMode = function(mode) {
      if (activeDocRole !== 'owner') {
        showToast('Direct editing is only available to the document owner');
        const dropdown = document.getElementById('mode-dropdown');
        if (dropdown) dropdown.classList.remove('is-open');
        return;
      }
      if (!['editing', 'suggesting', 'viewing'].includes(mode)) return;
      activeEditorMode = mode;
      if (currentYDoc) {
        currentYDoc.getMap('settings').set('editorMode', mode);
      }
      const dropdown = document.getElementById('mode-dropdown');
      if (dropdown) dropdown.classList.remove('is-open');
      updateModeSwitcherUI();
      showToast('Switched to ' + mode.charAt(0).toUpperCase() + mode.slice(1) + ' mode');
    };

    window.toggleInspector = function(forceOpen, tab) {
      const drawer = document.getElementById('suggestions-drawer');
      if (!drawer) return;
      if (tab === 'comments' || tab === 'suggestions' || tab === 'history') {
        inspectorTab = tab;
      }
      if (typeof forceOpen === 'boolean') {
        drawer.classList.toggle('insp-open', forceOpen);
      } else {
        drawer.classList.toggle('insp-open');
      }
      const backdrop = document.getElementById('inspector-backdrop');
      const isOpen = drawer.classList.contains('insp-open');
      document.getElementById('suggestions-toggle-btn')?.setAttribute('aria-pressed', isOpen ? 'true' : 'false');
      if (backdrop) {
        backdrop.classList.toggle('is-open', isOpen);
      }
      if (isOpen) {
        setInspectorTab(inspectorTab);
      }
    };

    window.toggleSuggestionsDrawer = function(forceOpen) {
      window.toggleInspector(forceOpen, forceOpen === true ? 'suggestions' : undefined);
    };

    window.setInspectorTab = function(tab) {
      const historyAllowed = (activeDocRole === 'owner' || activeDocRole === 'editor') && !isGuest && !isPublicVisitor;
      if (tab === 'history' && !historyAllowed) tab = 'comments';
      inspectorTab = tab === 'suggestions' ? 'suggestions' : (tab === 'history' ? 'history' : 'comments');

      const commentsPane = document.getElementById('inspector-tab-comments');
      const suggestionsPane = document.getElementById('inspector-tab-suggestions');
      const historyPane = document.getElementById('inspector-tab-history');
      const btnComments = document.getElementById('inspector-tab-btn-comments');
      const btnSuggestions = document.getElementById('inspector-tab-btn-suggestions');
      const btnHistory = document.getElementById('inspector-tab-btn-history');

      const setPane = (pane, visible) => {
        if (!pane) return;
        pane.classList.toggle('hidden', !visible);
        pane.classList.toggle('flex', visible);
        if (visible) {
          pane.classList.remove('app-tab-enter');
          void pane.offsetWidth;
          pane.classList.add('app-tab-enter');
        }
      };
      setPane(commentsPane, inspectorTab === 'comments');
      setPane(suggestionsPane, inspectorTab === 'suggestions');
      setPane(historyPane, inspectorTab === 'history');

      const baseAccent = 'flex-1 min-w-0 flex items-center justify-center gap-1 px-1.5 py-1.5 rounded-lg text-[10px] font-bold transition-all border ';
      const inactiveCls = baseAccent + 'inspector-tab-inactive text-slate-400 hover:text-slate-200 border-transparent';
      const activeCommentsCls = baseAccent + 'inspector-tab-active tab-amber bg-amber-500/15 text-amber-300 border-amber-500/30';
      const activeSuggestionsCls = baseAccent + 'inspector-tab-active bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
      const activeHistoryCls = baseAccent + 'inspector-tab-active tab-sky bg-sky-500/15 text-sky-300 border-sky-500/30';

      if (btnComments) btnComments.className = inspectorTab === 'comments' ? activeCommentsCls : inactiveCls;
      if (btnSuggestions) btnSuggestions.className = inspectorTab === 'suggestions' ? activeSuggestionsCls : inactiveCls;
      if (btnHistory) {
        btnHistory.className = (inspectorTab === 'history' ? activeHistoryCls : inactiveCls) + (historyAllowed ? '' : ' hidden');
      }

      if (inspectorTab === 'comments') {
        renderCommentsDrawerList();
      } else if (inspectorTab === 'suggestions') {
        renderSuggestionsDrawerList();
      } else if (inspectorTab === 'history') {
        loadVersions();
      }

      if (window.lucide && typeof window.lucide.createIcons === 'function') {
        window.lucide.createIcons();
      }
    };

    window.setCommentsFilter = function(filter) {
      commentsFilter = (filter === 'resolved' || filter === 'all') ? filter : 'open';
      const activeCls = 'inspector-filter-active px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30';
      const inactiveCls = 'inspector-filter-inactive px-2 py-0.5 rounded text-[11px] font-semibold text-slate-400 hover:text-slate-200';
      const tabs = { open: 'com-tab-open', resolved: 'com-tab-resolved', all: 'com-tab-all' };
      Object.keys(tabs).forEach(key => {
        const el = document.getElementById(tabs[key]);
        if (el) el.className = key === commentsFilter ? activeCls : inactiveCls;
      });
      renderCommentsDrawerList();
    };

    function versionSourceMeta(source) {
      if (source === 'initial') return { label: 'Initial', cls: 'bg-sky-500/15 text-sky-300 border-sky-500/30' };
      if (source === 'manual') return { label: 'Manual', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' };
      if (source === 'restore') return { label: 'Restored', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/30' };
      if (source === 'restore-backup') return { label: 'Backup', cls: 'bg-rose-500/15 text-rose-300 border-rose-500/30' };
      return { label: 'Auto', cls: 'bg-slate-700/40 text-slate-300 border-slate-600/40' };
    }

    function getCurrentDocumentText() {
      if (currentYDoc) return currentYDoc.getText('codemirror').toString();
      if (view && view.state) return view.state.doc.toString();
      return '';
    }

    window.renderVersionsList = function() {
      const listEl = document.getElementById('drawer-versions-list');
      if (!listEl) return;

      if (!Array.isArray(versionList) || versionList.length === 0) {
        listEl.innerHTML =
          '<div class="p-6 text-center text-slate-400 space-y-2 my-auto">' +
            '<div class="size-10 rounded-xl bg-slate-800/80 border border-slate-700/60 flex items-center justify-center mx-auto text-sky-400">' +
              '<i data-lucide="history" class="size-5"></i>' +
            '</div>' +
            '<p class="font-semibold text-slate-300 text-xs">No versions yet</p>' +
            '<p class="text-[11px] text-slate-500 leading-relaxed">Versions appear automatically as the document changes, or save one manually above.</p>' +
          '</div>';
        if (window.lucide && typeof window.lucide.createIcons === 'function') window.lucide.createIcons();
        return;
      }

      listEl.innerHTML = versionList.map(v => {
        const meta = versionSourceMeta(v.source);
        const initial = escapeHtml((v.userName || 'A')[0].toUpperCase());
        const avatar = v.userAvatar
          ? '<img src="' + escapeHtml(v.userAvatar) + '" referrerpolicy="no-referrer" class="size-5 rounded-full object-cover border border-slate-700" alt="' + escapeHtml(v.userName || '') + '" onerror="this.style.display=\\\'none\\\'; if(this.nextElementSibling) this.nextElementSibling.style.display=\\\'flex\\\';" />' +
            '<div class="size-5 rounded-full bg-sky-600 text-[10px] font-bold text-white items-center justify-center hidden">' + initial + '</div>'
          : '<div class="size-5 rounded-full bg-sky-600 text-[10px] font-bold text-white flex items-center justify-center">' + initial + '</div>';

        return (
          '<button type="button" onclick="openVersionPreview(\\'' + v.id + '\\')" class="inspector-card w-full text-left p-3 rounded-xl border border-slate-800 bg-slate-900/90 shadow-md space-y-1.5 transition-all hover:border-slate-700">' +
            '<div class="flex items-center justify-between gap-2">' +
              '<div class="flex items-center gap-2 min-w-0">' +
                avatar +
                '<div class="min-w-0">' +
                  '<p class="font-bold text-slate-200 text-xs truncate leading-none">' + escapeHtml(v.userName || 'Autosave') + '</p>' +
                  '<p class="text-[10px] text-slate-500 mt-0.5">' + timeAgo((v.createdAt || 0) * 1000) + '</p>' +
                '</div>' +
              '</div>' +
              '<span class="version-badge vb-' + (v.source || 'auto') + ' px-1.5 py-0.5 rounded text-[10px] font-bold border ' + meta.cls + '">' + meta.label + '</span>' +
            '</div>' +
            (v.label ? '<p class="text-[11px] text-slate-300 truncate">' + escapeHtml(v.label) + '</p>' : '') +
            '<p class="text-[10px] text-slate-500">' + (v.wordCount || 0) + ' words • ' + (v.charCount || 0) + ' chars</p>' +
          '</button>'
        );
      }).join('');

      if (window.lucide && typeof window.lucide.createIcons === 'function') {
        window.lucide.createIcons();
      }
    };

    window.loadVersions = async function() {
      const listEl = document.getElementById('drawer-versions-list');
      if (!activeDocId) {
        versionList = [];
        renderVersionsList();
        return;
      }
      if (listEl) {
        listEl.innerHTML = '<div class="p-6 text-center text-slate-500 text-[11px]">Loading version history...</div>';
      }
      try {
        const res = await fetch('/api/documents/' + encodeURIComponent(activeDocId) + '/versions', {
          headers: { 'Accept': 'application/json' }
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.json();
        versionList = Array.isArray(data.versions) ? data.versions : [];
        renderVersionsList();
      } catch (err) {
        if (listEl) {
          listEl.innerHTML = '<div class="p-6 text-center text-rose-400 text-[11px]">Could not load version history.</div>';
        }
      }
    };

    window.saveManualVersion = async function() {
      if (!activeDocId) return;
      if (activeDocRole !== 'owner' && activeDocRole !== 'editor') {
        showToast('Only collaborators can save versions');
        return;
      }
      const input = document.getElementById('version-label-input');
      const btn = document.getElementById('save-version-btn');
      const label = input ? input.value.trim() : '';
      if (btn) {
        btn.disabled = true;
        btn.classList.add('opacity-60');
      }
      try {
        const res = await fetch('/api/documents/' + encodeURIComponent(activeDocId) + '/versions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ label })
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        if (input) input.value = '';
        showToast('Version saved');
        await loadVersions();
      } catch (err) {
        showToast('Could not save version');
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.classList.remove('opacity-60');
        }
      }
    };

    window.openVersionPreview = async function(versionId) {
      if (!activeDocId || !versionId) return;
      try {
        const res = await fetch('/api/documents/' + encodeURIComponent(activeDocId) + '/versions/' + encodeURIComponent(versionId), {
          headers: { 'Accept': 'application/json' }
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.json();
        if (!data || !data.version) throw new Error('Missing version');
        versionModalVersion = data.version;
        versionModalMode = 'preview';
        const modal = document.getElementById('version-preview-modal');
        if (modal) modal.classList.add('is-open');
        renderVersionModal();
      } catch (err) {
        showToast('Could not load version');
      }
    };

    function renderVersionDiffHtml(oldText, newText) {
      const oldLines = String(oldText || '').split('\\n');
      const newLines = String(newText || '').split('\\n');

      let prefix = 0;
      while (prefix < oldLines.length && prefix < newLines.length && oldLines[prefix] === newLines[prefix]) prefix++;
      let suffix = 0;
      while (
        suffix < oldLines.length - prefix &&
        suffix < newLines.length - prefix &&
        oldLines[oldLines.length - 1 - suffix] === newLines[newLines.length - 1 - suffix]
      ) suffix++;

      const contextBefore = oldLines.slice(0, prefix);
      const removed = oldLines.slice(prefix, oldLines.length - suffix);
      const added = newLines.slice(prefix, newLines.length - suffix);
      const contextAfter = oldLines.slice(oldLines.length - suffix);

      if (removed.length === 0 && added.length === 0) {
        return '<p class="text-xs text-slate-500 italic p-2">No changes from this version to the current document.</p>';
      }

      const MAX = 200;
      const renderBlock = (lines, cls) => lines.slice(0, MAX).map(line => {
        const text = line === '' ? ' ' : escapeHtml(line);
        return '<span class="version-line ' + cls + '">' + text + '</span>';
      }).join('');
      const renderOmit = (count) => count > 0
        ? '<span class="version-line-omit">… ' + count + ' more lines</span>'
        : '';

      let html = '';
      const beforeShown = contextBefore.slice(-6);
      html += renderOmit(contextBefore.length - beforeShown.length);
      html += renderBlock(beforeShown, 'version-line-same');
      html += renderBlock(removed, 'version-line-del');
      html += renderOmit(removed.length - Math.min(removed.length, MAX));
      html += renderBlock(added, 'version-line-add');
      html += renderOmit(added.length - Math.min(added.length, MAX));
      const afterShown = contextAfter.slice(0, 6);
      html += renderBlock(afterShown, 'version-line-same');
      html += renderOmit(contextAfter.length - afterShown.length);

      return '<div class="space-y-0.5">' + html + '</div>';
    }

    window.renderVersionModal = function() {
      const v = versionModalVersion;
      if (!v) return;
      const titleEl = document.getElementById('version-preview-title');
      const metaEl = document.getElementById('version-preview-meta');
      const bodyEl = document.getElementById('version-preview-body');
      const restoreBtn = document.getElementById('version-restore-btn');
      const isOwner = activeDocRole === 'owner';
      const meta = versionSourceMeta(v.source);

      if (restoreBtn) restoreBtn.classList.toggle('hidden', !isOwner);
      if (titleEl) titleEl.textContent = v.label || (meta.label + ' version');
      if (metaEl) {
        const when = v.createdAt ? new Date(v.createdAt * 1000).toLocaleString() : '';
        metaEl.textContent = (v.userName || 'Autosave') + ' • ' + when + ' • ' + (v.wordCount || 0) + ' words';
      }

      const previewTab = document.getElementById('version-tab-preview');
      const diffTab = document.getElementById('version-tab-diff');
      const activeCls = 'version-tab-active px-2 py-1 rounded-md text-[11px] font-semibold bg-sky-500/15 text-sky-300 border border-sky-500/30';
      const inactiveCls = 'version-tab-inactive px-2 py-1 rounded-md text-[11px] font-semibold text-slate-400 hover:text-slate-200';
      if (previewTab) previewTab.className = versionModalMode === 'preview' ? activeCls : inactiveCls;
      if (diffTab) diffTab.className = versionModalMode === 'diff' ? activeCls : inactiveCls;

      if (!bodyEl) return;
      if (versionModalMode === 'preview') {
        bodyEl.innerHTML = '<pre class="text-xs text-slate-200 whitespace-pre-wrap break-words font-mono leading-relaxed">' + escapeHtml(v.content || '') + '</pre>';
      } else {
        bodyEl.innerHTML = renderVersionDiffHtml(v.content || '', getCurrentDocumentText());
      }
      if (window.lucide && typeof window.lucide.createIcons === 'function') {
        window.lucide.createIcons();
      }
    };

    window.setVersionModalMode = function(mode) {
      versionModalMode = mode === 'diff' ? 'diff' : 'preview';
      renderVersionModal();
    };

    window.closeVersionPreview = function() {
      const modal = document.getElementById('version-preview-modal');
      if (modal) modal.classList.remove('is-open');
      versionModalVersion = null;
    };

    window.restoreSelectedVersion = async function() {
      if (!versionModalVersion || !activeDocId) return;
      if (activeDocRole !== 'owner') {
        showToast('Only the document owner can restore versions');
        return;
      }
      const v = versionModalVersion;
      const when = v.createdAt ? new Date(v.createdAt * 1000).toLocaleString() : 'this version';
      if (!window.confirm('Restore the version from ' + when + '? The current state will be saved as a backup first.')) return;

      const btn = document.getElementById('version-restore-btn');
      if (btn) {
        btn.disabled = true;
        btn.classList.add('opacity-60');
      }
      try {
        const res = await fetch('/api/documents/' + encodeURIComponent(activeDocId) + '/versions/' + encodeURIComponent(v.id) + '/restore', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' }
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        closeVersionPreview();
        showToast('Version restored');
        await loadVersions();
      } catch (err) {
        showToast('Could not restore version');
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.classList.remove('opacity-60');
        }
      }
    };

    function getActiveDocTitle() {
      const el = document.getElementById('header-doc-title');
      const title = el && el.textContent ? el.textContent.trim() : '';
      return title || 'Untitled';
    }

    function safeExportFileName(name) {
      const raw = String(name || 'document').trim() || 'document';
      const invalid = '/\\\\?%*:|"<>';
      let out = '';
      for (let i = 0; i < raw.length; i++) {
        const ch = raw[i];
        out += (invalid.indexOf(ch) >= 0 || ch.charCodeAt(0) < 32) ? '-' : ch;
      }
      while (out.endsWith('.')) out = out.slice(0, -1);
      out = out.trim();
      return (out || 'document').slice(0, 80);
    }

    function sanitizeExportHtml(html) {
      try {
        const parser = new DOMParser();
        const doc = parser.parseFromString('<div id="markdown-export-root">' + html + '</div>', 'text/html');
        const root = doc.getElementById('markdown-export-root');
        if (!root) return '';
        root.querySelectorAll('script, iframe, object, embed, link, meta, style').forEach(el => el.remove());
        root.querySelectorAll('*').forEach(el => {
          Array.from(el.attributes).forEach(attr => {
            const name = attr.name.toLowerCase();
            if (name.indexOf('on') === 0) {
              el.removeAttribute(attr.name);
              return;
            }
            if (name === 'href' || name === 'src' || name === 'xlink:href') {
              const value = String(attr.value || '').trim().toLowerCase();
              if (value.indexOf('javascript:') === 0 || value.indexOf('data:text/html') === 0) {
                el.removeAttribute(attr.name);
              }
            }
          });
        });
        return root.innerHTML;
      } catch (e) {
        return '<pre>' + escapeHtml(html) + '</pre>';
      }
    }

    function renderMarkdownToExportHtml(markdown) {
      const source = String(markdown || '');
      let html = '';
      try {
        if (window.marked && typeof window.marked.parse === 'function') {
          const parsed = window.marked.parse(source);
          html = typeof parsed === 'string' ? parsed : '';
        }
      } catch (e) {}
      if (!html) html = '<pre>' + escapeHtml(source) + '</pre>';
      return sanitizeExportHtml(html);
    }

    function buildExportHtml(title, markdown) {
      const safeTitle = escapeHtml(title || 'Untitled');
      const body = renderMarkdownToExportHtml(markdown);
      const exportedAt = new Date().toLocaleString();
      const css = '*{box-sizing:border-box}body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;line-height:1.7;color:#1f2937;max-width:820px;margin:0 auto;padding:48px 24px;}h1,h2,h3,h4{line-height:1.25;color:#0f172a;margin:1.4em 0 .6em}h1{font-size:2em}h2{font-size:1.5em}h3{font-size:1.25em}p{margin:.8em 0}code{background:#f1f5f9;padding:2px 5px;border-radius:4px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:.9em}pre{background:#0f172a;color:#e2e8f0;padding:16px;border-radius:10px;overflow:auto}pre code{background:transparent;padding:0;color:inherit}blockquote{border-left:4px solid #10b981;margin:16px 0;padding:4px 16px;color:#475569;background:#f8fafc}table{border-collapse:collapse;width:100%;margin:1em 0}th,td{border:1px solid #cbd5e1;padding:8px 10px;text-align:left}th{background:#f1f5f9}img{max-width:100%;height:auto}a{color:#059669}hr{border:0;border-top:1px solid #e2e8f0;margin:2em 0}.export-footer{margin-top:48px;padding-top:16px;border-top:1px solid #e2e8f0;color:#94a3b8;font-size:12px}@media print{body{padding:0;max-width:none}a{color:inherit}.export-footer{display:none}}';
      return '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>' + safeTitle + '</title><style>' + css + '</style></head><body><article class="markdown-body">' + body + '</article><div class="export-footer">Exported from AzMD · ' + escapeHtml(exportedAt) + '</div></body></html>';
    }

    function downloadExportFile(content, mimeType, filename) {
      const blob = new Blob([content], { type: mimeType + ';charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    }

    window.closeExportMenu = function() {
      const menu = document.getElementById('export-menu');
      if (menu) menu.classList.remove('is-open');
    };

    window.toggleExportMenu = function(event) {
      if (event) {
        event.preventDefault();
        event.stopPropagation();
      }
      const menu = document.getElementById('export-menu');
      if (!menu) return;
      const willOpen = !menu.classList.contains('is-open');
      window.closeExportMenu();
      if (willOpen) menu.classList.add('is-open');
    };

    window.exportCurrentDocument = function(format) {
      window.closeExportMenu();
      const title = getActiveDocTitle();
      const content = getCurrentDocumentText();
      if (format === 'html') {
        downloadExportFile(buildExportHtml(title, content), 'text/html', safeExportFileName(title) + '.html');
        showToast('HTML exported');
      } else {
        downloadExportFile(content, 'text/markdown', safeExportFileName(title) + '.md');
        showToast('Markdown exported');
      }
    };

    window.printCurrentDocument = function() {
      window.closeExportMenu();
      const title = getActiveDocTitle();
      const html = buildExportHtml(title, getCurrentDocumentText());
      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        showToast('Allow pop-ups to print this document');
        return;
      }
      printWindow.document.open();
      printWindow.document.write(html);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        try { printWindow.print(); } catch (e) {}
      }, 300);
    };

    window.openHistoryForExport = function() {
      window.closeExportMenu();
      if (activeDocRole !== 'owner' && activeDocRole !== 'editor') {
        showToast('Version history is available to collaborators');
        return;
      }
      window.toggleInspector(true, 'history');
    };

    window.exportSelectedVersion = function(format) {
      const v = versionModalVersion;
      if (!v) return;
      const label = v.label || (versionSourceMeta(v.source).label + ' version');
      const when = v.createdAt ? new Date(v.createdAt * 1000).toLocaleDateString() : '';
      const base = safeExportFileName(getActiveDocTitle() + ' - ' + label + (when ? ' - ' + when : ''));
      if (format === 'html') {
        downloadExportFile(buildExportHtml(getActiveDocTitle() + ' - ' + label, v.content || ''), 'text/html', base + '.html');
        showToast('Version exported as HTML');
      } else {
        downloadExportFile(v.content || '', 'text/markdown', base + '.md');
        showToast('Version exported as Markdown');
      }
    };

    window.jumpToComment = function(commentId) {
      if (!view || !currentYDoc) return;
      const ycomments = currentYDoc.getMap('comments');
      const comment = ycomments.get(commentId);
      if (!comment) return;

      let absFrom = null;
      if (comment.relFrom) {
        try {
          const f = Y.createAbsolutePositionFromRelativePosition(comment.relFrom, currentYDoc);
          if (f && f.index !== undefined) absFrom = f.index;
        } catch (e) {}
      }

      if (absFrom !== null && absFrom <= view.state.doc.length) {
        view.dispatch({
          selection: { anchor: absFrom },
          scrollIntoView: true
        });
        view.focus();
      }

      openCommentThread(commentId);
    };

    window.submitInspectorReply = function(commentId) {
      if (isGuest || isPublicVisitor || !currentUser || !currentUser.userId || currentUser.userId.startsWith('usr_guest_')) {
        openLoginModal('comment');
        return;
      }
      const input = document.getElementById('inspector-reply-' + commentId);
      if (!input || !currentYDoc) return;
      const content = input.value.trim();
      if (!content) return;

      const ycomments = currentYDoc.getMap('comments');
      const comment = ycomments.get(commentId);
      if (!comment) return;

      const replyMsg = {
        id: 'm_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8),
        commentId: commentId,
        userId: currentUser.userId,
        userName: currentUser.name || 'Anonymous',
        userAvatar: currentUser.avatar || '',
        content: content,
        createdAt: new Date().toISOString(),
      };

      const messages = Array.isArray(comment.messages) ? [...comment.messages, replyMsg] : [replyMsg];
      ycomments.set(commentId, {
        ...comment,
        messages,
        updatedAt: new Date().toISOString(),
      });

      input.value = '';
      showToast('Reply added');
    };

    window.focusInspectorComment = function(commentId) {
      window.toggleInspector(true, 'comments');
      const cardId = 'inspector-comment-' + commentId;
      const attemptFocus = () => {
        const card = document.getElementById(cardId);
        if (!card) return;
        card.scrollIntoView({ block: 'nearest' });
        card.classList.add('ring-2', 'ring-amber-400/70');
        setTimeout(() => card.classList.remove('ring-2', 'ring-amber-400/70'), 1600);
      };
      setTimeout(attemptFocus, 60);
    };

    window.focusInspectorSuggestion = function(sugId) {
      window.toggleInspector(true, 'suggestions');
      const cardId = 'inspector-suggestion-' + sugId;
      const attemptFocus = () => {
        const card = document.getElementById(cardId);
        if (!card) return;
        card.scrollIntoView({ block: 'nearest' });
        card.classList.add('ring-2', 'ring-emerald-400/70');
        setTimeout(() => card.classList.remove('ring-2', 'ring-emerald-400/70'), 1600);
      };
      setTimeout(attemptFocus, 60);
    };

    window.setSuggestionsFilter = function(filter) {
      suggestionsFilter = filter;
      const tabPending = document.getElementById('sug-tab-pending');
      const tabAll = document.getElementById('sug-tab-all');
      if (tabPending && tabAll) {
        if (filter === 'pending') {
          tabPending.className = 'inspector-filter-active px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30';
          tabAll.className = 'inspector-filter-inactive px-2 py-0.5 rounded text-[11px] font-semibold text-slate-400 hover:text-slate-200';
        } else {
          tabAll.className = 'inspector-filter-active px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30';
          tabPending.className = 'inspector-filter-inactive px-2 py-0.5 rounded text-[11px] font-semibold text-slate-400 hover:text-slate-200';
        }
      }
      renderSuggestionsDrawerList();
    };

    window.openSuggestionFormForCurrentSelection = function(event) {
      if (event) {
        event.preventDefault();
        event.stopPropagation();
      }
      if (isGuest || isPublicVisitor || !currentUser || !currentUser.userId || currentUser.userId.startsWith('usr_guest_')) {
        hideFloatingSelectionBar();
        openLoginModal('suggest');
        return;
      }
      if (!currentSuggestionSelection) return;
      openSuggestionFormWithInitial(
        currentSuggestionSelection.from,
        currentSuggestionSelection.to,
        currentSuggestionSelection.text,
        currentSuggestionSelection.text,
        currentSuggestionSelection.coords
      );
    };

    window.openSuggestionFormWithInitial = function(from, to, originalText, initialReplacement, coords) {
      hideFloatingSelectionBar();
      const popover = document.getElementById('suggestion-popover');
      const content = document.getElementById('suggestion-popover-content');
      if (!popover || !content) return;

      const posX = coords ? coords.left : (window.innerWidth / 2 - 160);
      const posY = coords ? (coords.top - 20) : (window.innerHeight / 2 - 100);
      positionSuggestionPopover(posX, posY);

      content.innerHTML =
        '<div class="flex items-center justify-between pb-2 border-b border-slate-800">' +
          '<div class="flex items-center gap-1.5 text-emerald-400 font-semibold text-xs">' +
            '<i data-lucide="git-pull-request" class="size-3.5"></i>' +
            '<span>Suggest a Change</span>' +
          '</div>' +
          '<button onclick="closeSuggestionPopover()" class="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors">' +
            '<i data-lucide="x" class="size-3.5"></i>' +
          '</button>' +
        '</div>' +
        '<div class="space-y-2 pt-1">' +
          '<div>' +
            '<label class="block text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1">Original Text</label>' +
            '<div class="p-2 rounded-lg bg-rose-500/10 border-l-2 border-rose-500 text-rose-300 font-mono text-[11px] max-h-24 overflow-y-auto">' +
              (originalText ? ('<del class="line-through block whitespace-pre-wrap break-all">' + escapeHtml(originalText) + '</del>') : '<span class="italic text-slate-400 font-sans text-xs">(insertion at cursor)</span>') +
            '</div>' +
          '</div>' +
          '<div>' +
            '<label class="block text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1">Proposed Replacement</label>' +
            '<textarea id="sug-input-replacement" rows="2" class="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-xs text-white font-mono focus:border-emerald-500 focus:outline-none resize-none" placeholder="Type suggested replacement or leave blank to delete...">' + escapeHtml(initialReplacement) + '</textarea>' +
          '</div>' +
          '<div>' +
            '<label class="block text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1">Reason / Note (optional)</label>' +
            '<input id="sug-input-desc" type="text" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:border-emerald-500 focus:outline-none" placeholder="e.g. Typo fix, better phrasing" />' +
          '</div>' +
          '<div class="flex items-center justify-end gap-2 pt-1">' +
            '<button onclick="closeSuggestionPopover()" class="px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-white transition-colors text-xs font-semibold">Cancel</button>' +
            '<button id="sug-submit-btn" class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors shadow-sm">' +
              '<i data-lucide="check" class="size-3.5"></i>' +
              '<span>Propose</span>' +
            '</button>' +
          '</div>' +
        '</div>';

      popover.classList.remove('hidden');
      if (window.lucide && typeof window.lucide.createIcons === 'function') {
        window.lucide.createIcons();
      }

      const repArea = document.getElementById('sug-input-replacement');
      if (repArea) {
        repArea.focus();
        repArea.setSelectionRange(repArea.value.length, repArea.value.length);
      }

      const submitBtn = document.getElementById('sug-submit-btn');
      if (submitBtn) {
        submitBtn.onclick = () => {
          const suggestedText = document.getElementById('sug-input-replacement')?.value || '';
          const description = document.getElementById('sug-input-desc')?.value?.trim() || '';
          submitSuggestionProposal(from, to, originalText, suggestedText, description);
        };
      }
    };

    window.submitSuggestionProposal = function(from, to, originalText, suggestedText, description) {
      if (!currentYDoc) return;
      const ytext = currentYDoc.getText('codemirror');
      const relFrom = Y.createRelativePositionFromTypeIndex(ytext, from);
      const relTo = Y.createRelativePositionFromTypeIndex(ytext, to);

      const sugId = 'sug_' + crypto.randomUUID().slice(0, 8);
      const now = Math.floor(Date.now() / 1000);

      const sugObj = {
        id: sugId,
        userId: currentUser.userId,
        userName: currentUser.name || 'Anonymous',
        userAvatar: currentUser.avatar || '',
        originalText,
        suggestedText,
        relFrom,
        relTo,
        description: description || '',
        status: 'pending',
        reviewedBy: null,
        reviewedAt: null,
        createdAt: now,
        updatedAt: now,
      };

      const ysuggestions = currentYDoc.getMap('suggestions');
      ysuggestions.set(sugId, sugObj);

      closeSuggestionPopover();
      showToast('Suggestion proposed!');
      syncSuggestionDecorations(currentYDoc);
      renderSuggestionsDrawerList();
    };

    window.openSuggestionPopover = function(sugId, x, y) {
      if (!currentYDoc) return;
      const ysuggestions = currentYDoc.getMap('suggestions');
      const sug = ysuggestions.get(sugId);
      if (!sug) return;

      const popover = document.getElementById('suggestion-popover');
      const content = document.getElementById('suggestion-popover-content');
      if (!popover || !content) return;

      currentOpenSuggestionId = sugId;

      if (x !== undefined && y !== undefined) {
        positionSuggestionPopover(x, y);
      }

      const initial = escapeHtml((sug.userName || 'U')[0].toUpperCase());
      const avatar = sug.userAvatar
        ? '<img src="' + escapeHtml(sug.userAvatar) + '" referrerpolicy="no-referrer" class="size-5 rounded-full object-cover border border-slate-700" alt="' + escapeHtml(sug.userName) + '" onerror="this.style.display=\\\'none\\\'; if(this.nextElementSibling) this.nextElementSibling.style.display=\\\'flex\\\';" />' +
           '<div class="size-5 rounded-full bg-emerald-600 text-[10px] font-bold text-white items-center justify-center hidden">' + initial + '</div>'
        : '<div class="size-5 rounded-full bg-emerald-600 text-[10px] font-bold text-white flex items-center justify-center">' + initial + '</div>';

      const timeStr = timeAgo(sug.createdAt ? sug.createdAt * 1000 : Date.now());
      const isOwner = (activeDocRole === 'owner');
      const isAuthor = Boolean(currentUser && currentUser.userId && currentUser.userId === sug.userId);

      const reviewButtons = (sug.status === 'pending')
        ? (isOwner
          ? '<button onclick="acceptSuggestion(\\'' + sug.id + '\\')" class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center gap-1 transition-all shadow-xs">' +
              '<i data-lucide="check" class="size-3.5"></i>' +
              '<span>Accept</span>' +
            '</button>' +
            '<button onclick="rejectSuggestion(\\'' + sug.id + '\\')" class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-rose-400 border border-slate-700 text-xs flex items-center gap-1 transition-all">' +
              '<i data-lucide="x" class="size-3.5"></i>' +
              '<span>Reject</span>' +
            '</button>'
          : (isAuthor
            ? '<button onclick="deleteSuggestion(\\'' + sug.id + '\\')" class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-950/40 text-slate-300 hover:text-rose-400 border border-slate-700 text-xs flex items-center gap-1 transition-all">' +
                '<i data-lucide="trash-2" class="size-3.5"></i>' +
                '<span>Withdraw</span>' +
              '</button>'
            : '<span class="text-[11px] text-slate-500 italic px-1">Awaiting owner review</span>'))
        : '<span class="text-xs font-semibold px-2 py-0.5 rounded ' + (sug.status === 'accepted' ? 'text-emerald-400 bg-emerald-500/10' : 'text-rose-400 bg-rose-500/10') + '">' + sug.status.toUpperCase() + '</span>';

      content.innerHTML =
        '<div class="flex items-center justify-between pb-2 border-b border-slate-800">' +
          '<div class="flex items-center gap-2 min-w-0">' +
            avatar +
            '<div class="min-w-0">' +
              '<p class="font-bold text-slate-200 text-xs truncate leading-none">' + escapeHtml(sug.userName || 'Anonymous') + '</p>' +
              '<p class="text-[10px] text-slate-500 mt-0.5">' + timeStr + '</p>' +
            '</div>' +
          '</div>' +
          '<button onclick="closeSuggestionPopover()" class="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors">' +
            '<i data-lucide="x" class="size-3.5"></i>' +
          '</button>' +
        '</div>' +

        (sug.description ? '<p class="text-xs text-slate-300 italic bg-slate-950/40 p-1.5 rounded border border-slate-800/80">"' + escapeHtml(sug.description) + '"</p>' : '') +

        '<div class="space-y-1 font-mono text-[11px] rounded-lg overflow-hidden border border-slate-800">' +
          (sug.originalText
            ? ('<div class="suggestion-diff-del p-2 bg-rose-500/10 border-l-3 border-rose-500 text-rose-300"><del class="line-through block whitespace-pre-wrap break-all">- ' + escapeHtml(sug.originalText) + '</del></div>')
            : '<div class="p-2 bg-slate-950/40 border-l-3 border-slate-600 text-slate-400 italic text-[10px] font-sans">(insertion at cursor)</div>') +
          '<div class="suggestion-diff-add p-2 bg-emerald-500/10 border-l-3 border-emerald-500 text-emerald-300">' +
            '<ins class="no-underline block whitespace-pre-wrap break-all">+ ' + escapeHtml(sug.suggestedText || '(deletion)') + '</ins>' +
          '</div>' +
        '</div>' +

        '<div class="flex items-center justify-between pt-1">' +
          '<button onclick="toggleSuggestionsDrawer(true)" class="text-[11px] text-slate-400 hover:text-white flex items-center gap-1 transition-colors">' +
            '<i data-lucide="list" class="size-3"></i>' +
            '<span>View all</span>' +
          '</button>' +
          '<div class="flex items-center gap-1.5">' +
            reviewButtons +
          '</div>' +
        '</div>';

      popover.classList.remove('hidden');
      if (window.lucide && typeof window.lucide.createIcons === 'function') {
        window.lucide.createIcons();
      }
    };

    window.acceptSuggestion = function(sugId) {
      if (!currentYDoc) return;
      if (activeDocRole !== 'owner') {
        showToast('Only the document owner can accept suggestions');
        return;
      }
      const ysuggestions = currentYDoc.getMap('suggestions');
      const sug = ysuggestions.get(sugId);
      if (!sug) return;

      currentYDoc.transact(() => {
        let absFrom = null;
        let absTo = null;
        if (sug.relFrom && sug.relTo) {
          try {
            const f = Y.createAbsolutePositionFromRelativePosition(sug.relFrom, currentYDoc);
            const t = Y.createAbsolutePositionFromRelativePosition(sug.relTo, currentYDoc);
            if (f && t && f.index !== undefined && t.index !== undefined) {
              absFrom = Math.min(f.index, t.index);
              absTo = Math.max(f.index, t.index);
            }
          } catch (e) {}
        }

        const ytext = currentYDoc.getText('codemirror');
        const docLen = ytext.length;

        if (absFrom !== null && absTo !== null && absFrom <= docLen) {
          const from = Math.max(0, absFrom);
          const to = Math.min(docLen, Math.max(from, absTo));
          const deleteCount = to - from;

          if (deleteCount > 0) {
            ytext.delete(from, deleteCount);
          }
          if (sug.suggestedText && sug.suggestedText.length > 0) {
            ytext.insert(from, sug.suggestedText);
          }
        }

        const now = Math.floor(Date.now() / 1000);
        ysuggestions.set(sugId, {
          ...sug,
          status: 'accepted',
          reviewedBy: currentUser.userId,
          reviewedAt: now,
          updatedAt: now,
        });
      });

      closeSuggestionPopover();
      showToast('Suggestion accepted and applied!');
      syncSuggestionDecorations(currentYDoc);
      renderSuggestionsDrawerList();
    };

    window.rejectSuggestion = function(sugId) {
      if (!currentYDoc) return;
      const ysuggestions = currentYDoc.getMap('suggestions');
      const sug = ysuggestions.get(sugId);
      if (!sug) return;

      if (activeDocRole !== 'owner') {
        showToast('Only the document owner can reject suggestions');
        return;
      }

      const now = Math.floor(Date.now() / 1000);
      ysuggestions.set(sugId, {
        ...sug,
        status: 'rejected',
        reviewedBy: currentUser.userId,
        reviewedAt: now,
        updatedAt: now,
      });

      closeSuggestionPopover();
      showToast('Suggestion rejected');
      syncSuggestionDecorations(currentYDoc);
      renderSuggestionsDrawerList();
    };

    window.deleteSuggestion = function(sugId) {
      if (!currentYDoc) return;
      const ysuggestions = currentYDoc.getMap('suggestions');
      const sug = ysuggestions.get(sugId);
      if (!sug) return;

      const isAuthor = (currentUser && currentUser.userId === sug.userId);
      const isOwner = (activeDocRole === 'owner');
      if (!isAuthor && !isOwner) {
        showToast('Only the author or document owner can remove this suggestion');
        return;
      }

      ysuggestions.delete(sugId);
      closeSuggestionPopover();
      showToast(isOwner ? 'Suggestion removed' : 'Suggestion withdrawn');
      syncSuggestionDecorations(currentYDoc);
      renderSuggestionsDrawerList();
    };

    window.jumpToSuggestion = function(sugId) {
      if (!view || !currentYDoc) return;
      const ysuggestions = currentYDoc.getMap('suggestions');
      const sug = ysuggestions.get(sugId);
      if (!sug) return;

      let absFrom = null;
      if (sug.relFrom) {
        try {
          const f = Y.createAbsolutePositionFromRelativePosition(sug.relFrom, currentYDoc);
          if (f && f.index !== undefined) absFrom = f.index;
        } catch (e) {}
      }

      if (absFrom !== null && absFrom <= view.state.doc.length) {
        view.dispatch({
          selection: { anchor: absFrom },
          scrollIntoView: true
        });
        view.focus();
        showToast('Jumped to suggestion');
      }
    };

    window.renderCommentsDrawerList = function() {
      try {
        const listEl = document.getElementById('drawer-comments-list');
        if (!listEl || !currentYDoc) return;

        const ycomments = currentYDoc.getMap('comments');
        const all = Array.from(ycomments.values()).filter(c => c && c.id);
        const openCount = all.filter(c => c.status !== 'resolved').length;

        const badgeTop = document.getElementById('comments-count-badge');
        const badgeTab = document.getElementById('inspector-comments-count');
        [badgeTop, badgeTab].forEach(el => {
          if (!el) return;
          el.textContent = String(openCount);
          el.classList.toggle('hidden', openCount === 0);
          el.classList.toggle('flex', openCount > 0);
        });

        let filtered = all;
        if (commentsFilter === 'open') {
          filtered = all.filter(c => c.status !== 'resolved');
        } else if (commentsFilter === 'resolved') {
          filtered = all.filter(c => c.status === 'resolved');
        }
        filtered.sort((a, b) => {
          const ta = new Date(b.updatedAt || b.createdAt || 0).getTime();
          const tb = new Date(a.updatedAt || a.createdAt || 0).getTime();
          return ta - tb;
        });

        if (filtered.length === 0) {
          const emptyTitle = commentsFilter === 'open'
            ? 'No open comments'
            : (commentsFilter === 'resolved' ? 'No resolved comments' : 'No comments yet');
          listEl.innerHTML =
            '<div class="p-6 text-center text-slate-400 space-y-2 my-auto">' +
              '<div class="size-10 rounded-xl bg-slate-800/80 border border-slate-700/60 flex items-center justify-center mx-auto text-amber-400">' +
                '<i data-lucide="message-square" class="size-5"></i>' +
              '</div>' +
              '<p class="font-semibold text-slate-300 text-xs">' + emptyTitle + '</p>' +
              '<p class="text-[11px] text-slate-500 leading-relaxed">' +
                'Select text in the editor or preview, then click Comment to start a thread.' +
              '</p>' +
            '</div>';
          if (window.lucide && typeof window.lucide.createIcons === 'function') {
            window.lucide.createIcons();
          }
          return;
        }

        const isGuestUser = Boolean(isGuest || isPublicVisitor || !currentUser || !currentUser.userId || currentUser.userId.startsWith('usr_guest_'));

        listEl.innerHTML = filtered.map(c => {
          const isResolved = c.status === 'resolved';
          const messages = Array.isArray(c.messages) ? c.messages : [];
          const lastMsg = messages.length > 0 ? messages[messages.length - 1] : { content: '' };
          const replyCount = Math.max(0, messages.length - 1);
          const canDelete = !isGuestUser && (currentUser.userId === c.userId || activeDocRole === 'owner');
          const initial = escapeHtml((c.userName || 'U')[0].toUpperCase());
          const avatar = c.userAvatar
            ? '<img src="' + escapeHtml(c.userAvatar) + '" referrerpolicy="no-referrer" class="size-5 rounded-full object-cover border border-slate-700" alt="' + escapeHtml(c.userName) + '" onerror="this.style.display=\\\'none\\\'; if(this.nextElementSibling) this.nextElementSibling.style.display=\\\'flex\\\';" />' +
              '<div class="size-5 rounded-full bg-amber-600 text-[10px] font-bold text-white items-center justify-center hidden">' + initial + '</div>'
            : '<div class="size-5 rounded-full bg-amber-600 text-[10px] font-bold text-white flex items-center justify-center">' + initial + '</div>';

          const rawQuote = c.selectedText || '';
          const quote = escapeHtml(rawQuote.length > 110 ? rawQuote.slice(0, 110) + '...' : rawQuote);
          const statusBadge = isResolved
            ? '<span class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-teal-500/20 text-teal-300 border border-teal-500/30">Resolved</span>'
            : '<span class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">Open</span>';

          const resolveBtn = !isGuestUser
            ? '<button onclick="toggleResolveComment(\\'' + c.id + '\\')" class="p-1 rounded text-slate-500 hover:text-emerald-400 hover:bg-slate-800 transition-colors" title="' + (isResolved ? 'Reopen thread' : 'Resolve thread') + '">' +
                '<i data-lucide="' + (isResolved ? 'rotate-ccw' : 'check') + '" class="size-3"></i>' +
              '</button>'
            : '';
          const deleteBtn = canDelete
            ? '<button onclick="deleteComment(\\'' + c.id + '\\')" class="p-1 rounded text-slate-500 hover:text-rose-400 hover:bg-slate-800 transition-colors" title="Delete thread">' +
                '<i data-lucide="trash-2" class="size-3"></i>' +
              '</button>'
            : '';
          const replyBox = isGuestUser
            ? '<p class="text-[10px] text-slate-500 italic px-1">Sign in to reply</p>'
            : '<div class="flex items-center gap-1.5">' +
                '<input id="inspector-reply-' + c.id + '" type="text" placeholder="Reply..." onkeydown="if(event.key===\\'Enter\\'){event.preventDefault();submitInspectorReply(\\'' + c.id + '\\');}" class="flex-1 min-w-0 px-2 py-1 rounded-lg bg-slate-950/70 border border-slate-700 text-[11px] text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-400" />' +
                '<button onclick="submitInspectorReply(\\'' + c.id + '\\')" class="p-1 rounded-lg text-indigo-400 hover:text-indigo-300 hover:bg-slate-800 transition-colors" title="Send reply">' +
                  '<i data-lucide="send" class="size-3"></i>' +
                '</button>' +
              '</div>';

          return (
            '<div id="inspector-comment-' + c.id + '" class="inspector-card p-3 rounded-xl border border-slate-800 bg-slate-900/90 shadow-md space-y-2.5 transition-all hover:border-slate-700">' +
              '<div class="flex items-center justify-between">' +
                '<div class="flex items-center gap-2 min-w-0">' +
                  avatar +
                  '<div class="min-w-0">' +
                    '<p class="font-bold text-slate-200 text-xs truncate leading-none">' + escapeHtml(c.userName || 'Anonymous') + '</p>' +
                    '<p class="text-[10px] text-slate-500 mt-0.5">' + timeAgo(c.createdAt || c.updatedAt || Date.now()) + '</p>' +
                  '</div>' +
                '</div>' +
                '<div>' + statusBadge + '</div>' +
              '</div>' +

              (rawQuote
                ? '<div class="comment-quote-box p-2 rounded-lg border-l-2 border-amber-400 text-[11px] italic font-mono break-all line-clamp-2 cursor-pointer" onclick="jumpToComment(\\'' + c.id + '\\')" title="Jump to commented text">"' + quote + '"</div>'
                : '') +

              '<p class="text-[11px] text-slate-300 pl-1 whitespace-pre-wrap leading-relaxed line-clamp-2">' + escapeHtml(lastMsg && lastMsg.content ? lastMsg.content : '') + '</p>' +
              (replyCount > 0
                ? '<p class="text-[10px] text-slate-500 pl-1">' + replyCount + ' ' + (replyCount === 1 ? 'reply' : 'replies') + '</p>'
                : '') +

              '<div class="flex items-center justify-between pt-1">' +
                '<button onclick="jumpToComment(\\'' + c.id + '\\')" class="text-[11px] text-slate-400 hover:text-white flex items-center gap-1 transition-colors" title="Locate in editor">' +
                  '<i data-lucide="crosshair" class="size-3"></i>' +
                  '<span>Jump</span>' +
                '</button>' +
                '<div class="flex items-center gap-1">' +
                  resolveBtn +
                  deleteBtn +
                '</div>' +
              '</div>' +

              replyBox +
            '</div>'
          );
        }).join('');

        if (window.lucide && typeof window.lucide.createIcons === 'function') {
          window.lucide.createIcons();
        }
      } catch (err) {
        console.error('Error rendering comments drawer list:', err);
      }
    };

    window.renderSuggestionsDrawerList = function() {
      try {
        const listEl = document.getElementById('drawer-suggestions-list');
        const badgeEl = document.getElementById('suggestions-count-badge');
        const countEl = document.getElementById('drawer-suggestions-count');
        if (!listEl || !currentYDoc) return;

        const ysuggestions = currentYDoc.getMap('suggestions');
        const allSug = Array.from(ysuggestions.values());
        const pendingSug = allSug.filter(s => s && s.status === 'pending');

        if (badgeEl) {
          if (pendingSug.length > 0) {
            badgeEl.textContent = String(pendingSug.length);
            badgeEl.classList.remove('hidden');
            badgeEl.classList.add('flex');
          } else {
            badgeEl.classList.add('hidden');
            badgeEl.classList.remove('flex');
          }
        }

        if (countEl) {
          countEl.textContent = String(pendingSug.length);
        }

        const filtered = suggestionsFilter === 'pending'
          ? pendingSug
          : allSug.filter(s => s && s.status !== 'deleted');

        filtered.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

        if (filtered.length === 0) {
          listEl.innerHTML =
            '<div class="p-6 text-center text-slate-400 space-y-2 my-auto">' +
              '<div class="size-10 rounded-xl bg-slate-800/80 border border-slate-700/60 flex items-center justify-center mx-auto text-emerald-400">' +
                '<i data-lucide="git-pull-request" class="size-5"></i>' +
              '</div>' +
              '<p class="font-semibold text-slate-300 text-xs">' + (suggestionsFilter === 'pending' ? 'No pending suggestions' : 'No suggestions yet') + '</p>' +
              '<p class="text-[11px] text-slate-500 leading-relaxed">' +
                'Switch to Suggesting mode in topbar, then select text or edit to propose changes.' +
              '</p>' +
            '</div>';
          if (window.lucide && typeof window.lucide.createIcons === 'function') {
            window.lucide.createIcons();
          }
          return;
        }

        const isOwner = (activeDocRole === 'owner');

        listEl.innerHTML = filtered.map(s => {
          const initial = escapeHtml((s.userName || 'U')[0].toUpperCase());
          const avatar = s.userAvatar
            ? '<img src="' + escapeHtml(s.userAvatar) + '" referrerpolicy="no-referrer" class="size-5 rounded-full object-cover border border-slate-700" alt="' + escapeHtml(s.userName) + '" onerror="this.style.display=\\\'none\\\'; if(this.nextElementSibling) this.nextElementSibling.style.display=\\\'flex\\\';" />' +
               '<div class="size-5 rounded-full bg-emerald-600 text-[10px] font-bold text-white items-center justify-center hidden">' + initial + '</div>'
            : '<div class="size-5 rounded-full bg-emerald-600 text-[10px] font-bold text-white flex items-center justify-center">' + initial + '</div>';

          const timeStr = timeAgo(s.createdAt ? s.createdAt * 1000 : Date.now());
          const isAuthor = Boolean(currentUser && currentUser.userId && currentUser.userId === s.userId);

          let statusBadge = '';
          if (s.status === 'accepted') {
            statusBadge = '<span class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">Accepted</span>';
          } else if (s.status === 'rejected') {
            statusBadge = '<span class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">Rejected</span>';
          } else {
            statusBadge = '<span class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">Pending</span>';
          }

          const actionButtons = (s.status === 'pending')
            ? (isOwner
              ? '<button onclick="acceptSuggestion(\\'' + s.id + '\\')" class="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[11px] flex items-center gap-1 transition-all shadow-xs" title="Accept change">' +
                  '<i data-lucide="check" class="size-3"></i>' +
                  '<span>Accept</span>' +
                '</button>' +
                '<button onclick="rejectSuggestion(\\'' + s.id + '\\')" class="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-rose-400 border border-slate-700 text-[11px] flex items-center gap-1 transition-all" title="Reject change">' +
                  '<i data-lucide="x" class="size-3"></i>' +
                  '<span>Reject</span>' +
                '</button>'
              : (isAuthor
                ? '<button onclick="deleteSuggestion(\\'' + s.id + '\\')" class="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-rose-950/40 text-slate-300 hover:text-rose-400 border border-slate-700 text-[11px] flex items-center gap-1 transition-all" title="Withdraw suggestion">' +
                    '<i data-lucide="trash-2" class="size-3"></i>' +
                    '<span>Withdraw</span>' +
                  '</button>'
                : '<span class="text-[10px] text-slate-500 italic px-1">Awaiting owner review</span>'))
            : ((isOwner || isAuthor)
              ? '<button onclick="deleteSuggestion(\\'' + s.id + '\\')" class="p-1 rounded text-slate-500 hover:text-rose-400 hover:bg-slate-800 transition-colors" title="Remove from list">' +
                  '<i data-lucide="trash-2" class="size-3"></i>' +
                '</button>'
              : '');

          return (
            '<div id="inspector-suggestion-' + s.id + '" class="suggestion-card p-3 rounded-xl border border-slate-800 bg-slate-900/90 shadow-md space-y-2.5 transition-all hover:border-slate-700">' +
              '<div class="flex items-center justify-between">' +
                '<div class="flex items-center gap-2 min-w-0">' +
                  avatar +
                  '<div class="min-w-0">' +
                    '<p class="font-bold text-slate-200 text-xs truncate leading-none">' + escapeHtml(s.userName || 'Anonymous') + '</p>' +
                    '<p class="text-[10px] text-slate-500 mt-0.5">' + timeStr + '</p>' +
                  '</div>' +
                '</div>' +
                '<div>' + statusBadge + '</div>' +
              '</div>' +

              (s.description ? '<p class="text-xs text-slate-300 italic bg-slate-950/40 p-1.5 rounded border border-slate-800/80">"' + escapeHtml(s.description) + '"</p>' : '') +

              '<div class="space-y-1 font-mono text-[11px] rounded-lg overflow-hidden border border-slate-800">' +
                (s.originalText
                  ? ('<div class="suggestion-diff-del p-2 bg-rose-500/10 border-l-3 border-rose-500 text-rose-300"><del class="line-through block whitespace-pre-wrap break-all">- ' + escapeHtml(s.originalText) + '</del></div>')
                  : '<div class="p-2 bg-slate-950/40 border-l-3 border-slate-600 text-slate-400 italic text-[10px] font-sans">(insertion at cursor)</div>') +
                '<div class="suggestion-diff-add p-2 bg-emerald-500/10 border-l-3 border-emerald-500 text-emerald-300">' +
                  '<ins class="no-underline block whitespace-pre-wrap break-all">+ ' + escapeHtml(s.suggestedText || '(deletion)') + '</ins>' +
                '</div>' +
              '</div>' +

              '<div class="flex items-center justify-between pt-1">' +
                '<button onclick="jumpToSuggestion(\\'' + s.id + '\\')" class="text-[11px] text-slate-400 hover:text-white flex items-center gap-1 transition-colors" title="Locate in editor">' +
                  '<i data-lucide="crosshair" class="size-3"></i>' +
                  '<span>Jump</span>' +
                '</button>' +
                '<div class="flex items-center gap-1.5">' +
                  actionButtons +
                '</div>' +
              '</div>' +
            '</div>'
          );
        }).join('');

        if (window.lucide && typeof window.lucide.createIcons === 'function') {
          window.lucide.createIcons();
        }
      } catch (err) {
        console.error('Error rendering suggestions drawer list:', err);
      }
    };

    // ── Document Event Listeners for Comments & Selection ─────────────────────
    document.addEventListener('selectionchange', () => {
      handlePreviewSelection();
    });

    document.addEventListener('mousedown', (e) => {
      const popover = document.getElementById('comment-popover');
      const floatingBar = document.getElementById('floating-selection-bar');
      const sugPopover = document.getElementById('suggestion-popover');
      const modeDropdown = document.getElementById('mode-dropdown');
      const modeBtn = document.getElementById('mode-switcher-btn');
      const exportMenu = document.getElementById('export-menu');
      const exportBtn = document.getElementById('export-btn');

      if (modeDropdown && modeDropdown.classList.contains('is-open')) {
        if (!modeDropdown.contains(e.target) && !modeBtn.contains(e.target)) {
          modeDropdown.classList.remove('is-open');
        }
      }

      if (exportMenu && exportMenu.classList.contains('is-open') &&
          !exportMenu.contains(e.target) &&
          !(exportBtn && exportBtn.contains(e.target))) {
        exportMenu.classList.remove('is-open');
      }

      if (floatingBar && !floatingBar.classList.contains('hidden') &&
          !floatingBar.contains(e.target) &&
          !e.target.closest('.cm-content') &&
          !e.target.closest('#md-preview-content')) {
        hideFloatingSelectionBar();
      }

      if (popover && !popover.classList.contains('hidden')) {
        if (!popover.contains(e.target) &&
            !e.target.closest('.cm-comment-highlight') &&
            !e.target.closest('.cm-comment-gutter-marker') &&
            !e.target.closest('.preview-comment-highlight') &&
            !e.target.closest('#floating-comment-btn')) {
          closeCommentPopover();
        }
      }

      if (sugPopover && !sugPopover.classList.contains('hidden')) {
        if (!sugPopover.contains(e.target) &&
            !e.target.closest('.suggestion-del') &&
            !e.target.closest('.cm-suggestion-gutter-marker') &&
            !e.target.closest('.preview-suggestion-del') &&
            !e.target.closest('#floating-suggest-btn') &&
            !e.target.closest('#suggestions-drawer')) {
          closeSuggestionPopover();
        }
      }
    });

    const previewContainer = document.getElementById('md-preview-content');
    if (previewContainer) {
      previewContainer.addEventListener('click', (e) => {
        const comHl = e.target.closest('.preview-comment-highlight');
        if (comHl && comHl.dataset.commentId) {
          e.stopPropagation();
          openCommentThread(comHl.dataset.commentId, e.clientX, e.clientY);
          focusInspectorComment(comHl.dataset.commentId);
          return;
        }

        const sugHl = e.target.closest('.preview-suggestion-del') || e.target.closest('.preview-suggestion-add');
        if (sugHl && sugHl.dataset.suggestionId) {
          e.stopPropagation();
          openSuggestionPopover(sugHl.dataset.suggestionId, e.clientX, e.clientY);
          focusInspectorSuggestion(sugHl.dataset.suggestionId);
          return;
        }
      });
    }

    // ── Sync & Connection Status ───────────────────────────────────────────────
    let connectionBannerState = 'hidden';
    let sessionExpired = false;
    let lastSessionCheckAt = 0;
    let lastClientErrorToastAt = 0;

    function setConnectionBanner(state) {
      if (connectionBannerState === 'expired' && state !== 'expired' && state !== 'hidden') return;
      const banner = document.getElementById('connection-banner');
      const text = document.getElementById('connection-banner-text');
      const icon = document.getElementById('connection-banner-icon');
      const action = document.getElementById('connection-banner-action');
      if (!banner) return;

      if (state === 'hidden') {
        connectionBannerState = 'hidden';
        banner.className = 'hidden fixed top-[3.75rem] left-1/2 -translate-x-1/2 z-50 max-w-[92vw] px-3 py-1.5 rounded-full border shadow-xl text-[11px] font-semibold items-center gap-2';
        return;
      }

      connectionBannerState = state;
      const variants = {
        offline: {
          text: 'You are offline. Edits will sync when the connection returns.',
          icon: 'wifi-off',
          classes: 'bg-rose-500/15 border-rose-500/30 text-rose-300',
        },
        reconnecting: {
          text: 'Reconnecting to the collaboration server...',
          icon: 'loader-2',
          classes: 'bg-amber-500/15 border-amber-500/30 text-amber-300',
        },
        expired: {
          text: 'Your session expired. Sign in again to keep editing.',
          icon: 'clock',
          classes: 'bg-amber-500/15 border-amber-500/30 text-amber-300',
        },
      };
      const variant = variants[state] || variants.reconnecting;

      banner.className = 'fixed top-[3.75rem] left-1/2 -translate-x-1/2 z-50 max-w-[92vw] px-3 py-1.5 rounded-full border shadow-xl text-[11px] font-semibold flex items-center gap-2 ' + variant.classes;
      if (text) text.textContent = variant.text;
      if (icon) {
        const nextIcon = document.createElement('i');
        nextIcon.id = 'connection-banner-icon';
        nextIcon.setAttribute('data-lucide', variant.icon);
        nextIcon.setAttribute('class', 'size-3.5' + (state === 'reconnecting' ? ' animate-spin' : ''));
        icon.replaceWith(nextIcon);
      }
      if (action) action.classList.toggle('hidden', state !== 'expired');
      if (window.lucide && typeof window.lucide.createIcons === 'function') window.lucide.createIcons();
    }

    function hideConnectionBannerIfOnline() {
      if (navigator.onLine && connectionBannerState !== 'expired') {
        setConnectionBanner('hidden');
      }
    }

    async function checkSessionStatus() {
      if (isGuest || isPublicVisitor || sessionExpired) return;
      const now = Date.now();
      if (now - lastSessionCheckAt < 60000) return;
      lastSessionCheckAt = now;
      try {
        const res = await fetch('/auth/me', { headers: { Accept: 'application/json' }, cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (data && data.authenticated === false) {
          sessionExpired = true;
          setConnectionBanner('expired');
        }
      } catch (e) {}
    }

    function reportClientError() {
      const now = Date.now();
      if (now - lastClientErrorToastAt < 8000) return;
      lastClientErrorToastAt = now;
      if (typeof window.showToast === 'function') {
        window.showToast('Something went wrong. Please try again.');
      }
    }

    window.addEventListener('offline', () => setConnectionBanner('offline'));
    window.addEventListener('online', () => {
      if (connectionBannerState === 'expired') return;
      if (currentProvider && currentProvider.wsconnected) {
        setConnectionBanner('hidden');
      } else {
        setConnectionBanner('reconnecting');
      }
    });
    window.addEventListener('focus', checkSessionStatus);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) checkSessionStatus();
    });
    window.addEventListener('error', (event) => {
      if (event && event.message) reportClientError();
    });
    window.addEventListener('unhandledrejection', () => reportClientError());
    setTimeout(checkSessionStatus, 2000);
    if (!navigator.onLine) setConnectionBanner('offline');

    function setSyncStatus(status) {
      const txt = document.getElementById('sync-status-text');
      const wrapper = document.getElementById('sync-icon-wrapper') || document.getElementById('sync-icon')?.parentElement;
      const pill = document.getElementById('sync-pill');
      const label = (status === 'Synced' || status === 'Live') ? 'Live' : (status || '—');
      if (txt) txt.textContent = label;
      if (pill) {
        pill.classList.remove('is-busy', 'is-off', 'is-idle');
        if (status === 'Connecting...' || status === 'Saving...' || status === 'Loading...') {
          pill.classList.add('is-busy');
        } else if (status === 'Offline' || status === 'Error') {
          pill.classList.add('is-off');
        } else if (!status || status === '—') {
          pill.classList.add('is-idle');
        }
      }
      if (wrapper) {
        if (status === 'Live' || status === 'Synced') {
          wrapper.innerHTML = '<span class="live-dot"></span>';
        } else if (status === 'Connecting...' || status === 'Saving...' || status === 'Loading...') {
          wrapper.innerHTML = '<i data-lucide="loader-2" class="size-3 text-amber-400 animate-spin"></i>';
        } else if (status === 'Offline' || status === 'Error') {
          wrapper.innerHTML = '<i data-lucide="cloud-off" class="size-3 text-rose-400"></i>';
        } else {
          wrapper.innerHTML = '<span class="size-1.5 rounded-full bg-slate-500 inline-block"></span>';
        }
        if (window.lucide && typeof window.lucide.createIcons === 'function') {
          window.lucide.createIcons();
        }
      }
    }

    // ── Presence & Collaborator Avatars ────────────────────────────────────────
    function updateCollaborators(awareness) {
      const container = document.getElementById('collab-presence');
      if (!container) return;

      const states = awareness.getStates();
      const userMap = new Map();

      states.forEach((state, clientID) => {
        if (!state.user) return;
        const isCurrentClient = clientID === awareness.clientID;
        const isCurrentUserAccount = Boolean(
          currentUser && currentUser.userId && state.user.userId === currentUser.userId
        );
        const isMe = isCurrentClient || isCurrentUserAccount;
        const key = state.user.userId || state.user.email || (state.user.name + (isMe ? '::me' : ''));

        if (!userMap.has(key)) {
          userMap.set(key, {
            id: clientID,
            userId: state.user.userId,
            name: state.user.name || 'Anonymous',
            color: state.user.color || '#10b981',
            avatar: state.user.avatar || '',
            isMe: isMe,
          });
        } else {
          const existing = userMap.get(key);
          if (isMe) existing.isMe = true;
          if (!existing.avatar && state.user.avatar) existing.avatar = state.user.avatar;
          if (state.user.color) existing.color = state.user.color;
        }
      });

      const collaborators = Array.from(userMap.values());
      const hasOtherCollaborators = collaborators.some(c => !c.isMe);
      if (collaborators.length === 0 || !hasOtherCollaborators) {
        container.innerHTML = '';
        return;
      }

      // Remote collaborators first, current user ('you') last
      collaborators.sort((a, b) => (a.isMe ? 1 : 0) - (b.isMe ? 1 : 0));

      container.innerHTML = collaborators.slice(0, 4).map(c => {
        const initial = escapeHtml((c.name || 'U')[0].toUpperCase());
        const titleText = escapeHtml(c.name) + (c.isMe ? ' (you)' : '');
        if (c.avatar) {
          return '<div class="relative group cursor-default shrink-0" title="' + titleText + '">' +
            '<img src="' + escapeHtml(c.avatar) + '" referrerpolicy="no-referrer" class="size-7 rounded-full object-cover border-2 shadow-xs" style="border-color: ' + c.color + ';" alt="' + escapeHtml(c.name) + '" onerror="this.style.display=\\\'none\\\'; if(this.nextElementSibling) this.nextElementSibling.style.display=\\\'flex\\\';" />' +
            '<div class="size-7 rounded-full text-[10px] font-bold text-white items-center justify-center border-2 shadow-xs" style="background-color: ' + c.color + '; border-color: ' + c.color + '; display: none;">' + initial + '</div>' +
          '</div>';
        }
        return '<div class="relative group cursor-default shrink-0" title="' + titleText + '">' +
          '<div class="size-7 rounded-full text-[10px] font-bold text-white flex items-center justify-center border-2 shadow-xs" style="background-color: ' + c.color + '; border-color: ' + c.color + ';">' + initial + '</div>' +
        '</div>';
      }).join('') + (collaborators.length > 4 ? '<div class="size-7 rounded-full bg-slate-800 text-[10px] font-semibold text-slate-300 flex items-center justify-center border-2 border-slate-700">+' + (collaborators.length - 4) + '</div>' : '');
    }

    function cleanupCollab() {
      if (commentSyncAnimFrame) {
        cancelAnimationFrame(commentSyncAnimFrame);
        commentSyncAnimFrame = null;
      }
      if (previewAnimFrame) {
        cancelAnimationFrame(previewAnimFrame);
        previewAnimFrame = null;
      }
      hideFloatingSelectionBar();
      closeCommentPopover();
      currentCommentSelection = null;
      currentOpenCommentId = null;
      if (currentProvider) {
        try { currentProvider.destroy(); } catch (e) {}
        currentProvider = null;
      }
      if (currentYDoc) {
        try { currentYDoc.destroy(); } catch (e) {}
        currentYDoc = null;
      }
      if (view) {
        try { view.destroy(); } catch (e) {}
        view = null;
      }
      const container = document.getElementById('cm-editor');
      if (container) container.innerHTML = '';
      const presence = document.getElementById('collab-presence');
      if (presence) presence.innerHTML = '';
    }

    function setupCollabEditor(docId, isReadOnly = false) {
      cleanupCollab();

      const ydoc = new Y.Doc();
      currentYDoc = ydoc;
      const ytext = ydoc.getText('codemirror');

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const serverUrl = protocol + '//' + window.location.host + '/api/documents';
      const provider = new WebsocketProvider(serverUrl, docId + '/ws', ydoc);
      currentProvider = provider;

      // Set user presence details for multi-cursor
      provider.awareness.setLocalStateField('user', {
        userId: currentUser.userId,
        email: currentUser.email,
        name: currentUser.name,
        color: myColor,
        avatar: currentUser.avatar || '',
      });

      // Presence change listener
      provider.awareness.on('change', () => {
        if (activeDocId !== docId) return;
        updateCollaborators(provider.awareness);
      });

      // Provider connection status
      provider.on('status', (event) => {
        if (activeDocId !== docId) return;
        if (event.status === 'connected') {
          setSyncStatus('Live');
          hideConnectionBannerIfOnline();
        } else if (event.status === 'connecting') {
          setSyncStatus('Connecting...');
          setConnectionBanner(navigator.onLine ? 'reconnecting' : 'offline');
        } else {
          setSyncStatus('Offline');
          setConnectionBanner(navigator.onLine ? 'reconnecting' : 'offline');
        }
      });

      // When room document is synced
      provider.on('sync', (isSynced) => {
        if (activeDocId !== docId) return;
        if (isSynced) {
          hideDocLoadingState();
          setSyncStatus('Live');
          hideConnectionBannerIfOnline();
          syncEditorModeFromDoc();
          schedulePreviewUpdate();
          syncCommentDecorations(ydoc);
          syncSuggestionDecorations(ydoc);
          renderCommentsDrawerList();
          renderSuggestionsDrawerList();
        }
      });

      // Realtime ysettings observer for editor mode synchronization
      const ysettings = ydoc.getMap('settings');
      ysettings.observe(() => {
        if (activeDocId !== docId) return;
        syncEditorModeFromDoc();
      });

      // Realtime ytext observer for live markdown preview & word count
      ytext.observe(() => {
        if (activeDocId !== docId) return;
        schedulePreviewUpdate();
        syncCommentDecorations(ydoc);
        syncSuggestionDecorations(ydoc);
      });

      // Realtime ycomments observer for comments synchronization
      const ycomments = ydoc.getMap('comments');
      ycomments.observeDeep(() => {
        if (activeDocId !== docId) return;
        syncCommentDecorations(ydoc);
        renderCommentsDrawerList();
        if (popoverIsOpen && currentOpenCommentId) {
          if (ycomments.has(currentOpenCommentId)) {
            openCommentThread(currentOpenCommentId);
          } else {
            closeCommentPopover();
          }
        }
      });

      // Realtime ysuggestions observer for suggestions synchronization
      const ysuggestions = ydoc.getMap('suggestions');
      ysuggestions.observeDeep(() => {
        if (activeDocId !== docId) return;
        syncSuggestionDecorations(ydoc);
        renderSuggestionsDrawerList();
        if (currentOpenSuggestionId) {
          if (ysuggestions.has(currentOpenSuggestionId)) {
            openSuggestionPopover(currentOpenSuggestionId);
          } else {
            closeSuggestionPopover();
          }
        }
      });

      const isLight = document.body.classList.contains('theme-light');

      view = new EditorView({
        state: EditorState.create({
          doc: ytext.toString(),
          extensions: [
            lineNumbers(),
            highlightActiveLine(),
            markdown({ base: markdownLanguage }),
            themeCompartment.of(isLight ? quietLightExtension : monokaiExtension),
            readOnlyCompartment.of([
              EditorState.readOnly.of(isReadOnly),
              EditorView.editable.of(!isReadOnly),
            ]),
            keymap.of([...yUndoManagerKeymap, ...defaultKeymap, ...historyKeymap, indentWithTab]),
            yCollab(ytext, provider.awareness),
            commentField,
            commentGutterField,
            commentGutterExtension,
            commentClickExtension,
            commentSelectionListener,
            suggestionField,
            suggestionGutterField,
            suggestionGutterExtension,
            suggestionClickExtension,
            suggestionKeydownExtension,
            EditorView.lineWrapping,
          ],
        }),
        parent: document.getElementById('cm-editor'),
      });

      schedulePreviewUpdate();
      syncCommentDecorations(ydoc);
      syncSuggestionDecorations(ydoc);
      renderCommentsDrawerList();
      renderSuggestionsDrawerList();
      updateModeSwitcherUI();
    }

    // ── Document List & Selection ──────────────────────────────────────────────
    let contextMenuDoc = null;
    let pendingDeleteDocId = null;
    let welcomeDocAttempted = false;

    async function createWelcomeDocIfFirstRun() {
      if (welcomeDocAttempted) return false;
      welcomeDocAttempted = true;
      try {
        if (localStorage.getItem('marksync_welcome_created') === '1') return false;
        const res = await fetch('/api/documents', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ welcome: true }),
        });
        if (!res.ok) return false;
        const doc = await res.json();
        localStorage.setItem('marksync_welcome_created', '1');
        try {
          const listRes = await fetch('/api/documents');
          if (listRes.ok) {
            allDocs = await listRes.json();
            renderDocList();
          }
        } catch (e) {}
        await openDoc(doc.id, true);
        showToast('Welcome guide created');
        return true;
      } catch (e) {
        return false;
      }
    }

    async function loadDocList() {
      if (isPublicVisitor) {
        hide('sidebar-docs-loading');
        hide('sidebar-docs-list');
        hide('sidebar-docs-empty');
        hide('sidebar-docs-error');
        if (noAccessInfo) return;
        const docToOpen = targetDocId || new URLSearchParams(window.location.search).get('doc');
        if (docToOpen) {
          await openDoc(docToOpen, false);
          setLayout('preview', false);
          toggleSidebar(false);
        }
        return;
      }

      show('sidebar-docs-loading');
      hide('sidebar-docs-list'); hide('sidebar-docs-empty'); hide('sidebar-docs-error');
      try {
        const res = await fetch('/api/documents');
        if (!res.ok) throw new Error('Failed to fetch documents');
        allDocs = await res.json();
        renderDocList();
      } catch (err) {
        console.error('Failed to load documents list:', err);
        hide('sidebar-docs-loading');
        hide('sidebar-docs-list');
        show('sidebar-docs-error');
        return;
      }

      try {
        const paramDocId = new URLSearchParams(window.location.search).get('doc');
        let opened = false;
        if (paramDocId) {
          opened = await openDoc(paramDocId, false);
        }
        if (!opened && noAccessInfo) {
          // Keep showing the no-access state instead of opening another document
          return;
        }
        if (!opened) {
          if (allDocs.own && allDocs.own.length > 0) {
            await openDoc(allDocs.own[0].id, true);
          } else if (allDocs.shared && allDocs.shared.length > 0) {
            await openDoc(allDocs.shared[0].id, true);
          } else if (!isPublicVisitor && !isGuest) {
            const welcomeCreated = await createWelcomeDocIfFirstRun();
            if (!welcomeCreated) await createNewDoc();
          }
        }
      } catch (err) {
        console.error('Error opening initial document:', err);
      }
    }

    function relTime(ts) {
      if (!ts) return 'now';
      let epoch = Number(ts);
      if (isNaN(epoch) || epoch < 100000) {
        const str = String(ts).trim();
        const parsed = Date.parse(!str.includes('T') ? str.replace(' ', 'T') + 'Z' : str);
        if (!isNaN(parsed)) {
          epoch = Math.floor(parsed / 1000);
        } else {
          return 'now';
        }
      } else if (epoch > 1e11) {
        epoch = Math.floor(epoch / 1000);
      }
      const d = Math.floor(Date.now() / 1000) - epoch;
      if (d < 0 || isNaN(d) || d < 60) return 'now';
      if (d < 3600) return Math.floor(d / 60) + 'm';
      if (d < 86400) return Math.floor(d / 3600) + 'h';
      return Math.floor(d / 86400) + 'd';
    }

    let docListAnimatedOnce = false;
    function setupDocHover(list) {
      if (!list || list.dataset.hoverBound) return;
      list.dataset.hoverBound = '1';
      list.addEventListener('mouseover', (e) => {
        const row = e.target.closest('.doc-item-row');
        const hoverEl = list.querySelector('.doc-hover');
        if (!row || !hoverEl) return;
        hoverEl.style.height = row.offsetHeight + 'px';
        hoverEl.style.transform = 'translateY(' + row.offsetTop + 'px)';
        hoverEl.style.opacity = '1';
      });
      list.addEventListener('mouseleave', () => {
        const hoverEl = list.querySelector('.doc-hover');
        if (hoverEl) hoverEl.style.opacity = '0';
      });
    }

    function renderDocList() {
      const own = allDocs.own || [], shared = allDocs.shared || [];
      hide('sidebar-docs-loading');
      if (own.length + shared.length === 0) {
        show('sidebar-docs-empty');
        hide('sidebar-docs-list');
        setCount(0);
        return;
      }
      hide('sidebar-docs-empty');
      const list = document.getElementById('sidebar-docs-list');
      list.innerHTML = '';
      const hoverPill = document.createElement('div');
      hoverPill.className = 'doc-hover';
      hoverPill.setAttribute('aria-hidden', 'true');
      list.appendChild(hoverPill);
      setupDocHover(list);
      const shouldAnimate = !docListAnimatedOnce;
      let idx = 0;
      const addSection = (items, label, isShared) => {
        if (!items.length) return;
        const lbl = el('div', 'relative z-10 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-500 mt-1', label);
        list.appendChild(lbl);
        items.forEach(doc => list.appendChild(makeItem(doc, isShared, shouldAnimate ? idx++ : -1)));
      };
      addSection(own, 'My Documents', false);
      addSection(shared, 'Shared With Me', true);
      docListAnimatedOnce = true;
      show('sidebar-docs-list');
      setCount(own.length + shared.length);
      lucide.createIcons();
    }

    function escapeHtml(str) {
      return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function makeItem(doc, isShared, animIdx) {
      const isActive = doc.id === activeDocId;
      const div = document.createElement('div');
      const enterCls = (typeof animIdx === 'number' && animIdx >= 0) ? ' doc-enter' : '';
      div.className = 'doc-item-row' + enterCls + ' group relative h-9 px-2.5 flex items-center justify-between rounded-lg cursor-pointer transition-colors border ' +
        (isActive
          ? 'is-active bg-brand-500/10 border-brand-500/25 text-brand-300 font-medium'
          : 'border-transparent text-slate-300 hover:bg-slate-800');
      if (enterCls) div.style.setProperty('--i', String(Math.min(animIdx, 12)));
      div.onclick = function() { openDoc(doc.id, true); };
      const iconName = isShared ? 'users' : 'file-text';
      const iconColor = isShared ? 'text-violet-400' : (isActive ? 'text-brand-400' : 'text-slate-400');
      const title = doc.title || 'Untitled';
      const time = relTime(doc.updated_at);
      div.innerHTML =
        '<div class="flex items-center gap-2 min-w-0 pr-2">' +
          '<i data-lucide="' + iconName + '" class="size-3.5 ' + iconColor + ' shrink-0"></i>' +
          '<span class="truncate font-medium text-xs">' + escapeHtml(title) + '</span>' +
        '</div>' +
        '<div class="flex items-center shrink-0 relative justify-end w-8 h-6">' +
          '<span class="text-[10px] text-slate-500 group-hover:opacity-0 transition-opacity">' + time + '</span>' +
          '<button class="dots-btn absolute right-0 size-6 opacity-0 group-hover:opacity-100 flex items-center justify-center rounded-md hover:bg-slate-700/80 text-slate-400 hover:text-white transition-all" title="Options">' +
            '<i data-lucide="more-vertical" class="size-3.5"></i>' +
          '</button>' +
        '</div>';

      const dotsBtn = div.querySelector('.dots-btn');
      if (dotsBtn) {
        dotsBtn.onclick = function(e) {
          e.stopPropagation();
          openContextMenu(e, doc, isShared);
        };
      }
      return div;
    }

    // ── Context Menu (3-Dots) ──────────────────────────────────────────────────
    function openContextMenu(e, doc, isShared) {
      contextMenuDoc = doc;
      const menu = document.getElementById('doc-context-menu');
      const deleteBtn = document.getElementById('ctx-delete-btn');
      if (deleteBtn) deleteBtn.style.display = isShared ? 'none' : '';

      menu.classList.remove('hidden');
      const rect = e.currentTarget.getBoundingClientRect();
      const menuWidth = 176;
      const top = Math.min(rect.bottom + 4, window.innerHeight - 120);
      const left = Math.min(Math.max(8, rect.left), window.innerWidth - menuWidth - 12);
      menu.style.top = top + 'px';
      menu.style.left = left + 'px';
      lucide.createIcons();
    }

    function closeContextMenu() {
      document.getElementById('doc-context-menu')?.classList.add('hidden');
      contextMenuDoc = null;
    }

    document.getElementById('ctx-rename-btn').onclick = function(e) {
      e.stopPropagation();
      if (!contextMenuDoc) return;
      const doc = contextMenuDoc;
      closeContextMenu();
      if (activeDocId !== doc.id) {
        openDoc(doc.id, true).then(() => startInlineRename());
      } else {
        startInlineRename();
      }
    };

    document.getElementById('ctx-delete-btn').onclick = function(e) {
      e.stopPropagation();
      if (!contextMenuDoc) return;
      const doc = contextMenuDoc;
      closeContextMenu();
      promptDeleteDoc(doc.id, doc.title || 'Untitled');
    };

    // ── Delete Confirmation Modal ──────────────────────────────────────────────
    window.promptDeleteDoc = function(id, title) {
      pendingDeleteDocId = id;
      document.getElementById('delete-modal-doc-title').textContent = '"' + title + '"';
      show('delete-modal');
      lucide.createIcons();
    };

    window.closeDeleteModal = function() {
      hide('delete-modal');
      pendingDeleteDocId = null;
    };

    window.confirmDeleteDoc = async function() {
      if (!pendingDeleteDocId) return;
      const idToDelete = pendingDeleteDocId;
      const btn = document.getElementById('confirm-delete-btn');
      btn.disabled = true;
      btn.textContent = 'Menghapus...';
      try {
        const res = await fetch('/api/documents/' + idToDelete, { method: 'DELETE' });
        if (!res.ok) throw new Error();
        allDocs.own = (allDocs.own || []).filter(d => d.id !== idToDelete);
        allDocs.shared = (allDocs.shared || []).filter(d => d.id !== idToDelete);

        closeDeleteModal();
        showToast('Dokumen berhasil dihapus');
        renderDocList();

        if (activeDocId === idToDelete) {
          cleanupCollab();
          activeDocId = null;
          if (allDocs.own && allDocs.own.length > 0) {
            await openDoc(allDocs.own[0].id, true);
          } else if (allDocs.shared && allDocs.shared.length > 0) {
            await openDoc(allDocs.shared[0].id, true);
          } else {
            document.getElementById('header-doc-title').textContent = '—';
            document.title = 'AzMD Workspace';
            renderPreview('');
            updateWordCount('');
            setSyncStatus('—');
            const url = new URL(window.location);
            url.searchParams.delete('doc');
            window.history.pushState({}, '', url.toString());
          }
        }
      } catch {
        showToast('Gagal menghapus dokumen');
      } finally {
        btn.disabled = false;
        btn.textContent = 'Hapus';
      }
    };

    // ── Open / Create ──────────────────────────────────────────────────────────
    async function openDoc(id, push = true) {
      if (!id) return false;
      if (id === activeDocId) return true;

      loadingDocId = id;
      setSyncStatus('Connecting...');
      showDocLoadingState();

      if (push) {
        const url = new URL(window.location);
        if (url.searchParams.get('doc') !== id) {
          url.searchParams.set('doc', id);
          window.history.pushState({ docId: id }, '', url.toString());
        }
      }

      try {
        const res = await fetch('/api/documents/' + id);
        if (res.status === 403) {
          const payload = await res.json().catch(() => ({}));
          if (payload && payload.code === 'NO_ACCESS') {
            if (loadingDocId !== id) return false;
            cleanupCollab();
            activeDocId = null;
            activeDocRole = 'viewer';
            showNoAccessState({
              docId: id,
              title: payload.document?.title || 'Private document',
              ownerName: payload.owner?.name || payload.owner?.email || '',
              accessRequest: payload.accessRequest || null,
            });
            if (push) {
              const url = new URL(window.location);
              url.searchParams.set('doc', id);
              window.history.replaceState({ docId: id }, '', url.toString());
            }
            return false;
          }
        }
        if (!res.ok) throw new Error();
        const doc = await res.json();

        // Stale response check
        if (loadingDocId !== id) return false;

        hideNoAccessState();
        activeDocId = id;
        activeDocRole = isPublicVisitor ? 'viewer' : (doc.currentUserRole || doc.userRole || 'owner');
        activeDocIsPublic = Boolean(doc.is_public);

        // Ensure doc appears in the sidebar lists
        const inOwn = (allDocs.own || []).some(d => d.id === id);
        const inShared = (allDocs.shared || []).some(d => d.id === id);
        if (!inOwn && !inShared && !isPublicVisitor) {
          if (!allDocs.shared) allDocs.shared = [];
          allDocs.shared.unshift({
            id: doc.id,
            title: doc.title || 'Untitled',
            word_count: doc.word_count || 0,
            char_count: doc.char_count || 0,
            updated_at: doc.updated_at || Math.floor(Date.now() / 1000),
            role: activeDocRole,
          });
        }

        document.getElementById('header-doc-title').textContent = doc.title || 'Untitled';
        document.title = (doc.title || 'Untitled') + ' — AzMD';

        // Update role badge in header (hidden for public visitors to match clean reading view)
        const badge = document.getElementById('header-role-badge');
        if (badge) {
          if (!isPublicVisitor && activeDocRole === 'viewer') {
            badge.className = 'text-[10px] font-semibold px-2 py-0.5 rounded-full border bg-amber-500/10 text-amber-400 border-amber-500/30 shrink-0';
            badge.textContent = 'Viewer';
            badge.classList.remove('hidden');
          } else if (!isPublicVisitor && activeDocRole === 'editor') {
            badge.className = 'text-[10px] font-semibold px-2 py-0.5 rounded-full border bg-emerald-500/10 text-emerald-400 border-emerald-500/30 shrink-0';
            badge.textContent = 'Editor';
            badge.classList.remove('hidden');
          } else {
            badge.classList.add('hidden');
          }
        }

        // Disable title rename for viewers and public visitors
        const titleDisplay = document.getElementById('header-title-display');
        if (titleDisplay) {
          titleDisplay.classList.toggle('cursor-pointer', !isPublicVisitor && activeDocRole !== 'viewer');
          const pencil = titleDisplay.querySelector('[data-lucide="pencil"]');
          if (pencil) pencil.style.display = (isPublicVisitor || activeDocRole === 'viewer') ? 'none' : '';
        }

        activeEditorMode = (isPublicVisitor || activeDocRole === 'viewer')
          ? 'viewing'
          : 'editing';
        setupCollabEditor(id, activeDocRole === 'viewer');
        updateModeSwitcherUI();
        renderDocList();

        if (isPublicVisitor) {
          setLayout('preview', false);
          window.toggleSidebar(false);
        } else if (window.innerWidth < 768) {
          window.toggleSidebar(false);
        }
        return true;
      } catch {
        hideDocLoadingState();
        if (loadingDocId === id) {
          setSyncStatus('Error');
          showToast('Failed to load document');
        }
        return false;
      }
    }

    window.createNewDoc = async function() {
      try {
        const res = await fetch('/api/documents', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: 'Untitled', content: '' }),
        });
        if (!res.ok) throw new Error();
        const doc = await res.json();
        allDocs.own.unshift({ id: doc.id, title: doc.title, updated_at: Math.floor(Date.now()/1000) });
        renderDocList();
        if (window.innerWidth < 768) {
          window.toggleSidebar(false);
        }
        await openDoc(doc.id, true);
        showToast('New document created');
      } catch { showToast('Failed to create document'); }
    };

    // ── Inline Title Editing ───────────────────────────────────────────────────
    window.startInlineRename = function() {
      if (!activeDocId) return;
      if (activeDocRole === 'viewer') {
        showToast('Viewers cannot rename this document');
        return;
      }
      const display = document.getElementById('header-title-display');
      const edit = document.getElementById('header-title-edit');
      const input = document.getElementById('header-doc-input');
      const currentTitle = document.getElementById('header-doc-title').textContent || '';
      input.value = currentTitle === '—' ? '' : currentTitle;
      display.classList.add('hidden');
      edit.classList.remove('hidden');
      input.focus();
      input.select();
    };

    window.finishInlineRename = async function(save = true) {
      const display = document.getElementById('header-title-display');
      const edit = document.getElementById('header-title-edit');
      const input = document.getElementById('header-doc-input');
      if (edit.classList.contains('hidden')) return;

      const oldTitle = document.getElementById('header-doc-title').textContent || '';
      const newTitle = input.value.trim();

      edit.classList.add('hidden');
      display.classList.remove('hidden');

      if (!save || !newTitle || newTitle === oldTitle || !activeDocId) {
        return;
      }

      document.getElementById('header-doc-title').textContent = newTitle;
      document.title = newTitle + ' — AzMD';
      const d = (allDocs.own || []).find(x => x.id === activeDocId);
      if (d) d.title = newTitle;
      renderDocList();

      try {
        await fetch('/api/documents/' + activeDocId, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: newTitle }),
        });
        showToast('Renamed');
      } catch {
        showToast('Failed to rename');
      }
    };

    const headerInput = document.getElementById('header-doc-input');
    if (headerInput) {
      headerInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          finishInlineRename(true);
        } else if (e.key === 'Escape') {
          e.preventDefault();
          finishInlineRename(false);
        }
      });
      headerInput.addEventListener('blur', () => {
        finishInlineRename(true);
      });
    }

    // ── Layout ─────────────────────────────────────────────────────────────────
    const LAYOUT_STORAGE_KEY = 'marksync_layout';
    const VALID_LAYOUTS = ['raw', 'split', 'preview'];
    let savedLayout = null;
    try {
      const rawLayout = localStorage.getItem(LAYOUT_STORAGE_KEY);
      if (rawLayout && VALID_LAYOUTS.includes(rawLayout)) savedLayout = rawLayout;
    } catch {}
    let currentLayout = savedLayout || 'split';
    function syncViewSegThumb(mode) {
      const seg = document.getElementById('view-seg');
      const thumb = document.getElementById('view-seg-thumb');
      const map = { raw: 'view-raw', split: 'view-split', preview: 'view-preview' };
      const active = document.getElementById(map[mode]);
      if (!seg || !thumb || !active || active.offsetWidth === 0) return;
      thumb.style.width = active.offsetWidth + 'px';
      thumb.style.transform = 'translateX(' + active.offsetLeft + 'px)';
    }

    window.setLayout = function(mode, persist = true, animate = true) {
      if (!VALID_LAYOUTS.includes(mode)) mode = 'split';
      currentLayout = mode;
      if (persist) {
        try { localStorage.setItem(LAYOUT_STORAGE_KEY, mode); } catch {}
      }
      const editor = document.getElementById('pane-editor');
      const preview = document.getElementById('pane-preview');
      const handle = document.getElementById('split-handle');
      const mainEl = document.querySelector('main.app-main');
      ['view-raw','view-split','view-preview'].forEach(id => {
        const b = document.getElementById(id);
        if (b) {
          const isSplit = id === 'view-split';
          b.className = (isSplit ? 'hidden sm:inline-block ' : '') + 'px-2 py-1 rounded text-slate-400 hover:text-white transition-colors';
        }
      });
      const map = { raw: 'view-raw', split: 'view-split', preview: 'view-preview' };
      const active = document.getElementById(map[mode]);
      if (active) {
        const isSplit = mode === 'split';
        active.className = (isSplit ? 'hidden sm:inline-block ' : '') + 'px-2 py-1 rounded bg-slate-800 text-white font-semibold shadow-2xs transition-colors active-view-btn';
      }
      if (mainEl) {
        if (!animate) mainEl.classList.add('is-resizing');
        mainEl.setAttribute('data-view', mode);
        if (!animate) {
          void mainEl.offsetWidth;
          mainEl.classList.remove('is-resizing');
        }
      }
      if (editor) editor.classList.remove('hidden');
      if (preview) preview.classList.remove('hidden');
      if (handle) handle.classList.toggle('is-collapsed', mode !== 'split');
      if (mode !== 'split') {
        if (editor) editor.style.flex = '';
        if (preview) preview.style.flex = '';
      }
      const mRaw = document.getElementById('m-view-raw');
      const mPrev = document.getElementById('m-view-preview');
      if (mRaw) mRaw.classList.toggle('is-active', mode !== 'preview');
      if (mPrev) mPrev.classList.toggle('is-active', mode === 'preview');
      requestAnimationFrame(() => syncViewSegThumb(mode));
      if (mode !== 'preview' && typeof view !== 'undefined' && view && typeof view.requestMeasure === 'function') {
        setTimeout(() => { try { view.requestMeasure(); } catch {} }, animate ? 380 : 0);
      }
    };

    window.toggleSidebar = (force) => {
      const s = document.getElementById('doc-sidebar');
      const b = document.getElementById('sidebar-backdrop');
      if (!s) return;
      const isMobile = window.innerWidth < 768;
      if (isMobile) {
        const isCurrentlyOpen = !s.classList.contains('-translate-x-full');
        const shouldOpen = typeof force === 'boolean' ? force : !isCurrentlyOpen;
        if (shouldOpen) {
          s.classList.remove('side-closed');
          s.classList.remove('-translate-x-full');
          b?.classList.add('is-open');
        } else {
          s.classList.add('-translate-x-full');
          b?.classList.remove('is-open');
        }
      } else {
        const isHidden = s.classList.contains('side-closed') || s.style.display === 'none';
        const shouldShow = typeof force === 'boolean' ? force : isHidden;
        s.style.display = '';
        s.classList.toggle('side-closed', !shouldShow);
        s.classList.remove('-translate-x-full');
        b?.classList.remove('is-open');
      }
    };
    window.closeGoogleMenu = function() {
      document.getElementById('google-menu')?.classList.remove('is-open');
    };
    window.toggleGoogleMenu = function(e) {
      if (e) e.stopPropagation();
      document.getElementById('google-menu')?.classList.toggle('is-open');
    };

    window.addEventListener('resize', () => {
      if (window.innerWidth >= 768) {
        document.getElementById('sidebar-backdrop')?.classList.remove('is-open');
        document.getElementById('doc-sidebar')?.classList.remove('-translate-x-full');
      } else {
        if (window.innerWidth < 640 && currentLayout === 'split') {
          setLayout('raw', false);
        }
      }
    });

    // ── Theme Management (Dark / Light) ────────────────────────────────────────
    function updateThemeIcon(isLight) {
      const state = isLight ? 'light' : 'dark';
      document.getElementById('theme-toggle-btn')?.setAttribute('data-state', state);
      document.getElementById('m-theme-btn')?.setAttribute('data-state', state);
    }

    function applyTheme(theme) {
      const isLight = theme === 'light';
      document.documentElement.classList.add('theme-anim');
      setTimeout(() => document.documentElement.classList.remove('theme-anim'), 260);
      document.documentElement.setAttribute('data-theme', isLight ? 'light' : 'dark');
      document.body.classList.toggle('theme-light', isLight);
      localStorage.setItem('marksync_theme', isLight ? 'light' : 'dark');

      updateThemeIcon(isLight);
      requestAnimationFrame(() => syncViewSegThumb(currentLayout));

      if (view && themeCompartment) {
        view.dispatch({
          effects: themeCompartment.reconfigure(isLight ? quietLightExtension : monokaiExtension),
        });
      }
      renderDocList();
    }

    window.toggleTheme = function() {
      const isCurrentlyLight = document.body.classList.contains('theme-light');
      applyTheme(isCurrentlyLight ? 'dark' : 'light');
    };

    // ── Login Modal (signed-out visitors) ──────────────────────────────────────
    window.openLoginModal = function(reason = 'share') {
      const link = document.getElementById('login-modal-google');
      if (link) {
        const next = window.location.pathname + window.location.search;
        link.href = '/auth/google?next=' + encodeURIComponent(next);
      }
      const title = document.getElementById('login-modal-title');
      const subtitle = document.getElementById('login-modal-subtitle');
      const desc = document.getElementById('login-modal-desc');

      if (reason === 'comment') {
        if (title) title.textContent = 'Sign in to leave a comment';
        if (subtitle) subtitle.textContent = 'Join the discussion on this document';
        if (desc) desc.textContent = "You're viewing this document as a guest. Sign in with your Google account to add comments and reply to threads.";
      } else {
        if (title) title.textContent = 'Sign in to AzMD';
        if (subtitle) subtitle.textContent = 'Collaborate, comment and share documents';
        if (desc) desc.textContent = "You're viewing this document as a guest. Sign in with your Google account to request access or manage sharing.";
      }
      show('login-modal');
      lucide.createIcons();
    };
    window.closeLoginModal = function() {
      hide('login-modal');
    };

    // ── No-access state & collaboration requests ───────────────────────────────
    function updateAccessRequestUi(request) {
      const pending = document.getElementById('access-request-pending');
      const form = document.getElementById('no-access-form');
      if (request && request.status === 'pending') {
        pending?.classList.remove('hidden');
        form?.classList.add('hidden');
        const txt = document.getElementById('access-request-pending-text');
        if (txt) {
          txt.textContent = 'Waiting for the owner to approve your ' + (request.requested_role === 'viewer' ? 'viewer' : 'editor') + ' access.';
        }
      } else {
        pending?.classList.add('hidden');
        if (!isGuest) form?.classList.remove('hidden');
      }
    }

    function showDocLoadingState() {
      const overlay = document.getElementById('doc-loading-skeleton');
      if (overlay) {
        overlay.classList.remove('hidden');
        overlay.classList.add('flex');
      }
      document.getElementById('editor-toolbar')?.classList.add('opacity-40', 'pointer-events-none');
    }

    function hideDocLoadingState() {
      const overlay = document.getElementById('doc-loading-skeleton');
      if (overlay) {
        overlay.classList.add('hidden');
        overlay.classList.remove('flex');
      }
      document.getElementById('editor-toolbar')?.classList.remove('opacity-40', 'pointer-events-none');
    }

    function showNoAccessState(info) {
      hideDocLoadingState();
      noAccessInfo = info || {};
      const titleEl = document.getElementById('no-access-doc-title');
      if (titleEl) titleEl.textContent = noAccessInfo.title || 'This document';
      const ownerEl = document.getElementById('no-access-owner');
      if (ownerEl) ownerEl.textContent = noAccessInfo.ownerName ? 'Owned by ' + noAccessInfo.ownerName : '';

      document.getElementById('pane-editor')?.classList.add('hidden');
      document.getElementById('pane-preview')?.classList.add('hidden');
      const overlay = document.getElementById('no-access-state');
      if (overlay) {
        overlay.classList.remove('hidden');
        overlay.classList.add('flex');
      }

      const headerTitle = document.getElementById('header-doc-title');
      if (headerTitle) headerTitle.textContent = noAccessInfo.title || 'Private document';
      document.title = (noAccessInfo.title || 'Private document') + ' — AzMD';
      document.getElementById('header-role-badge')?.classList.add('hidden');
      setSyncStatus('—');

      updateAccessRequestUi(noAccessInfo.accessRequest);

      const guestNote = document.getElementById('no-access-guest-note');
      const form = document.getElementById('no-access-form');
      if (isGuest) {
        guestNote?.classList.remove('hidden');
        form?.classList.remove('hidden');
      } else {
        guestNote?.classList.add('hidden');
        form?.classList.remove('hidden');
        if (noAccessInfo.accessRequest && noAccessInfo.accessRequest.status === 'pending') {
          form?.classList.add('hidden');
        }
      }
      lucide.createIcons();
    }

    function hideNoAccessState() {
      noAccessInfo = null;
      const overlay = document.getElementById('no-access-state');
      if (overlay) {
        overlay.classList.add('hidden');
        overlay.classList.remove('flex');
      }
      document.getElementById('pane-editor')?.classList.remove('hidden');
      document.getElementById('pane-preview')?.classList.remove('hidden');
      setLayout(currentLayout, false);
    }

    window.submitAccessRequest = async function(e) {
      if (e) e.preventDefault();
      if (isGuest) {
        openLoginModal();
        return;
      }
      if (!noAccessInfo || !noAccessInfo.docId) return;

      const roleEl = document.getElementById('access-request-role');
      const btn = document.getElementById('access-request-btn');
      const role = roleEl ? roleEl.value : 'editor';
      if (btn) { btn.disabled = true; btn.textContent = 'Sending...'; }

      try {
        const res = await fetch('/api/documents/' + noAccessInfo.docId + '/access-requests', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ role }),
        });
        if (res.status === 401) {
          openLoginModal();
          return;
        }
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Failed to request access');

        noAccessInfo.accessRequest = { status: 'pending', requested_role: role };
        updateAccessRequestUi(noAccessInfo.accessRequest);
        document.getElementById('no-access-form')?.classList.add('hidden');
        showToast('Access request sent to the owner');
      } catch (err) {
        showToast(err.message || 'Failed to request access');
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = 'Request'; }
      }
    };

    window.checkAccessAgain = async function() {
      if (!noAccessInfo || !noAccessInfo.docId) return;
      const id = noAccessInfo.docId;
      try {
        const res = await fetch('/api/documents/' + id);
        if (res.ok) {
          noAccessInfo = null;
          await openDoc(id, false);
          showToast('Access granted. Welcome!');
          loadNotifications();
          return;
        }
        const payload = await res.json().catch(() => ({}));
        if (payload && payload.accessRequest) {
          noAccessInfo.accessRequest = payload.accessRequest;
          updateAccessRequestUi(noAccessInfo.accessRequest);
        }
        showToast('Still waiting for owner approval');
      } catch {
        showToast('Still waiting for owner approval');
      }
    };

    window.handleShareClick = function() {
      if (isGuest) {
        openLoginModal();
        return;
      }
      if (noAccessInfo) {
        showToast('Request access before sharing this document');
        return;
      }
      openShareModal();
    };

    // ── Access request notifications (owner inbox) ─────────────────────────────
    let notifRequests = [];

    window.toggleNotifMenu = function(e) {
      if (e) e.stopPropagation();
      const menu = document.getElementById('notif-menu');
      if (!menu) return;
      const willShow = !menu.classList.contains('is-open');
      menu.classList.toggle('is-open');
      if (willShow) loadNotifications();
    };

    window.closeNotifMenu = function() {
      document.getElementById('notif-menu')?.classList.remove('is-open');
    };

    async function loadNotifications() {
      if (isGuest) return;
      try {
        const res = await fetch('/api/documents/access-requests/pending');
        if (!res.ok) return;
        const data = await res.json();
        notifRequests = data.requests || [];
        renderNotifications();
      } catch {}
    }

    function renderNotifications() {
      const badge = document.getElementById('notif-badge');
      const list = document.getElementById('notif-list');
      const countLabel = document.getElementById('notif-count-label');
      const count = notifRequests.length;

      if (badge) {
        badge.textContent = count > 9 ? '9+' : String(count);
        badge.classList.toggle('hidden', count === 0);
        badge.classList.toggle('flex', count > 0);
      }
      if (countLabel) countLabel.textContent = count + ' pending';
      if (!list) return;

      if (count === 0) {
        list.innerHTML = '<div class="py-4 text-center text-[11px] text-slate-500">No pending access requests</div>';
        return;
      }

      list.innerHTML = notifRequests.map((r) => {
        const who = escapeHtml(r.user_name || r.user_email || 'Someone');
        const email = escapeHtml(r.user_email || '');
        const docTitle = escapeHtml(r.doc_title || 'Untitled');
        const role = r.requested_role === 'viewer' ? 'viewer' : 'editor';
        return '<div class="notif-item p-2.5 rounded-xl bg-slate-950/50 border border-slate-800/70 space-y-2">' +
            '<div class="min-w-0">' +
              '<p class="text-[11px] text-slate-300 leading-snug"><span class="font-bold text-slate-100">' + who + '</span> wants to ' + (role === 'editor' ? 'edit' : 'view') + ' <span class="font-semibold text-slate-200">' + docTitle + '</span></p>' +
              (email ? '<p class="text-[10px] text-slate-500 truncate">' + email + '</p>' : '') +
            '</div>' +
            '<div class="flex items-center gap-1.5">' +
              '<button data-req="' + escapeHtml(r.id) + '" data-doc="' + escapeHtml(r.doc_id) + '" onclick="respondAccessRequest(this.dataset.req, this.dataset.doc, \\'editor\\')" class="flex-1 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold transition-colors">Allow edit</button>' +
              '<button data-req="' + escapeHtml(r.id) + '" data-doc="' + escapeHtml(r.doc_id) + '" onclick="respondAccessRequest(this.dataset.req, this.dataset.doc, \\'viewer\\')" class="flex-1 py-1 rounded-md bg-sky-600 hover:bg-sky-500 text-white text-[10px] font-bold transition-colors">Allow view</button>' +
              '<button data-req="' + escapeHtml(r.id) + '" data-doc="' + escapeHtml(r.doc_id) + '" onclick="declineAccessRequest(this.dataset.req, this.dataset.doc)" class="px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-semibold transition-colors">Decline</button>' +
            '</div>' +
          '</div>';
      }).join('');
      lucide.createIcons();
    }

    window.respondAccessRequest = async function(requestId, docId, role) {
      if (!requestId || !docId) return;
      try {
        const res = await fetch('/api/documents/' + docId + '/access-requests/' + requestId + '/approve', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ role: role === 'viewer' ? 'viewer' : 'editor' }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Failed to approve request');
        showToast('Approved as ' + (role === 'viewer' ? 'viewer' : 'editor'));
        await loadNotifications();
      } catch (err) {
        showToast(err.message || 'Failed to approve request');
      }
    };

    window.declineAccessRequest = async function(requestId, docId) {
      if (!requestId || !docId) return;
      try {
        const res = await fetch('/api/documents/' + docId + '/access-requests/' + requestId + '/decline', {
          method: 'POST',
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Failed to decline request');
        showToast('Request declined');
        await loadNotifications();
      } catch (err) {
        showToast(err.message || 'Failed to decline request');
      }
    };

    // ── Realtime inbox (WebSocket) ─────────────────────────────────────────────
    let inboxSocket = null;
    let inboxRetry = 0;
    let inboxPingTimer = null;

    function upsertNotifRequest(request) {
      if (!request || !request.id) return;
      const idx = notifRequests.findIndex(r => r.id === request.id);
      if (idx >= 0) notifRequests[idx] = Object.assign({}, notifRequests[idx], request);
      else notifRequests.unshift(request);
      renderNotifications();
    }

    async function refreshDocAccess(docId, newRole) {
      if (!docId) return;
      if (noAccessInfo && noAccessInfo.docId === docId) {
        hideNoAccessState();
        await openDoc(docId, false);
        loadDocList().catch(() => {});
        return;
      }
      if (activeDocId === docId) {
        if (newRole) activeDocRole = newRole;
        try {
          const res = await fetch('/api/documents/' + docId);
          if (res.ok) {
            const doc = await res.json();
            activeDocRole = isPublicVisitor ? 'viewer' : (doc.currentUserRole || doc.userRole || newRole || 'editor');

            // Header role badge
            const badge = document.getElementById('header-role-badge');
            if (badge) {
              if (!isPublicVisitor && activeDocRole === 'viewer') {
                badge.className = 'text-[10px] font-semibold px-2 py-0.5 rounded-full border bg-amber-500/10 text-amber-400 border-amber-500/30 shrink-0';
                badge.textContent = 'Viewer';
                badge.classList.remove('hidden');
              } else if (!isPublicVisitor && activeDocRole === 'editor') {
                badge.className = 'text-[10px] font-semibold px-2 py-0.5 rounded-full border bg-emerald-500/10 text-emerald-400 border-emerald-500/30 shrink-0';
                badge.textContent = 'Editor';
                badge.classList.remove('hidden');
              } else {
                badge.classList.add('hidden');
              }
            }

            // Title rename pencil
            const titleDisplay = document.getElementById('header-title-display');
            if (titleDisplay) {
              titleDisplay.classList.toggle('cursor-pointer', !isPublicVisitor && activeDocRole !== 'viewer');
              const pencil = titleDisplay.querySelector('[data-lucide="pencil"]');
              if (pencil) pencil.style.display = (isPublicVisitor || activeDocRole === 'viewer') ? 'none' : '';
            }

            // CodeMirror read-only & Mode switcher update
            if (activeDocRole === 'viewer' || isPublicVisitor) {
              activeEditorMode = 'viewing';
            } else {
              syncEditorModeFromDoc();
            }
            updateModeSwitcherUI();

            // Sidebar update
            const inOwn = (allDocs.own || []).some(d => d.id === docId);
            const inShared = (allDocs.shared || []).some(d => d.id === docId);
            if (!inOwn && !inShared && !isPublicVisitor) {
              if (!allDocs.shared) allDocs.shared = [];
              allDocs.shared.unshift({
                id: doc.id,
                title: doc.title || 'Untitled',
                word_count: doc.word_count || 0,
                updated_at: doc.updated_at || Math.floor(Date.now() / 1000),
                role: activeDocRole
              });
              renderDocList();
            }
          }
        } catch (e) {
          console.error('Error refreshing doc access:', e);
        }
        loadDocList().catch(() => {});
        return;
      }
      if (!isPublicVisitor) {
        loadDocList().catch(() => {});
      }
    }

    async function handleInboxEvent(event) {
      if (!event || typeof event !== 'object') return;

      if (event.type === 'access_request') {
        upsertNotifRequest(event.request);
        const who = event.request?.user_name || event.request?.user_email || 'Someone';
        const role = event.request?.requested_role === 'viewer' ? 'viewer' : 'editor';
        const docTitle = event.request?.doc_title || 'a document';
        showToast(who + ' requested ' + role + ' access to ' + docTitle);

        const notifBtn = document.getElementById('notif-btn');
        if (notifBtn) {
          notifBtn.classList.add('ring-2', 'ring-rose-500', 'animate-pulse');
          setTimeout(() => notifBtn.classList.remove('ring-2', 'ring-rose-500', 'animate-pulse'), 3000);
        }
        return;
      }

      if (event.type === 'access_request_resolved') {
        notifRequests = notifRequests.filter(r => r.id !== event.requestId);
        renderNotifications();
        return;
      }

      if (event.type === 'access_request_update') {
        const docId = event.docId;
        if (event.status === 'approved') {
          showToast('Access approved as ' + (event.role === 'viewer' ? 'viewer' : 'editor') + '!');
          await refreshDocAccess(docId, event.role);
        } else if (event.status === 'declined') {
          showToast('Your access request was declined');
          if (noAccessInfo && noAccessInfo.docId === docId) {
            noAccessInfo.accessRequest = Object.assign({}, noAccessInfo.accessRequest, { status: 'declined' });
            updateAccessRequestUi(noAccessInfo.accessRequest);
            document.getElementById('no-access-form')?.classList.remove('hidden');
          }
        }
        const shareModal = document.getElementById('share-modal');
        if (shareModal && !shareModal.classList.contains('hidden') && activeDocId === docId) {
          loadSharesList(docId);
        }
        return;
      }

      if (event.type === 'share_update') {
        if (event.removed) {
          if (activeDocId === event.docId) {
            showToast('Your access to this document was removed');
            closeShareModal();
            cleanupCollab();
            activeDocId = null;
            loadingDocId = null;
            hideNoAccessState();
            if (allDocs && allDocs.shared) {
              allDocs.shared = allDocs.shared.filter(d => d.id !== event.docId);
            }
            const url = new URL(window.location.href);
            url.searchParams.delete('doc');
            window.history.pushState({}, '', url.pathname + (url.search ? url.search : ''));
            await loadDocList();
            return;
          }
        } else if (event.role) {
          showToast('Your access was updated to ' + (event.role === 'viewer' ? 'viewer' : 'editor'));
        }
        await refreshDocAccess(event.docId, event.role);
      }
    }

    function connectInbox() {
      if (isGuest || isPublicVisitor || !currentUser.userId) return;
      if (inboxSocket && (inboxSocket.readyState === WebSocket.OPEN || inboxSocket.readyState === WebSocket.CONNECTING)) return;

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      try {
        inboxSocket = new WebSocket(protocol + '//' + window.location.host + '/api/notifications/ws');
      } catch {
        return;
      }

      inboxSocket.onopen = () => {
        inboxRetry = 0;
        if (inboxPingTimer) clearInterval(inboxPingTimer);
        inboxPingTimer = setInterval(() => {
          if (inboxSocket && inboxSocket.readyState === WebSocket.OPEN) inboxSocket.send('ping');
        }, 25000);
      };

      inboxSocket.onmessage = (e) => {
        try { handleInboxEvent(JSON.parse(e.data)); } catch {}
      };

      inboxSocket.onclose = () => {
        if (inboxPingTimer) { clearInterval(inboxPingTimer); inboxPingTimer = null; }
        inboxSocket = null;
        const delay = Math.min(30000, 1000 * Math.pow(2, Math.min(inboxRetry++, 5)));
        setTimeout(connectInbox, delay);
      };

      inboxSocket.onerror = () => {
        try { inboxSocket?.close(); } catch {}
      };
    }

    let hiddenDisconnectTimer = null;
    window.addEventListener('focus', () => {
      if (hiddenDisconnectTimer) { clearTimeout(hiddenDisconnectTimer); hiddenDisconnectTimer = null; }
      if (inboxSocket && inboxSocket.readyState !== WebSocket.OPEN) connectInbox();
      loadNotifications();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        if (hiddenDisconnectTimer) { clearTimeout(hiddenDisconnectTimer); hiddenDisconnectTimer = null; }
        if (inboxSocket && inboxSocket.readyState !== WebSocket.OPEN) connectInbox();
        loadNotifications();
      } else if (document.visibilityState === 'hidden') {
        // Disconnect inbox WebSocket if the tab is hidden for > 5 minutes to prevent abandoned tabs
        if (!hiddenDisconnectTimer) {
          hiddenDisconnectTimer = setTimeout(() => {
            if (inboxSocket) {
              try { inboxSocket.close(); } catch {}
              inboxSocket = null;
            }
          }, 5 * 60 * 1000);
        }
      }
    });

    window.requestEditAccess = async function() {
      if (!activeDocId) return;
      if (isGuest) {
        openLoginModal();
        return;
      }
      const btn = document.getElementById('share-request-btn');
      if (btn) { btn.disabled = true; btn.textContent = 'Sending...'; }
      try {
        const res = await fetch('/api/documents/' + activeDocId + '/access-requests', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ role: 'editor' }),
        });
        if (res.status === 401) {
          openLoginModal();
          return;
        }
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Failed to send request');
        if (btn) btn.classList.add('hidden');
        const status = document.getElementById('share-request-status');
        if (status) {
          status.classList.remove('hidden');
          status.textContent = 'Request sent — waiting for the owner.';
        }
        showToast('Edit access requested');
      } catch (err) {
        showToast(err.message || 'Failed to send request');
        if (btn) { btn.disabled = false; btn.textContent = 'Request edit access'; }
      }
    };

    // ── Share Modal & Collaboration Access ─────────────────────────────────────
    window.openShareModal = async function() {
      if (isGuest) {
        openLoginModal();
        return;
      }
      if (!activeDocId) {
        showToast('Open a document to share');
        return;
      }
      const title = document.getElementById('header-doc-title').textContent || 'Untitled';
      document.getElementById('share-modal-doc-title').textContent = title;
      document.getElementById('share-doc-link').value = window.location.origin + '/app?doc=' + activeDocId;
      show('share-modal');
      await loadSharesList(activeDocId);
    };

    window.closeShareModal = function() {
      hide('share-modal');
    };

    async function loadSharesList(docId) {
      const listEl = document.getElementById('share-collaborators-list');
      if (!listEl) return;
      listEl.innerHTML = '<div class="py-3 text-center text-xs text-slate-500">Loading collaborators...</div>';
      try {
        const res = await fetch('/api/documents/' + docId + '/shares');
        if (!res.ok) throw new Error();
        const data = await res.json();

        const role = data.currentUserRole;
        const canManageLinkSharing = data.canManageLinkSharing !== undefined
          ? Boolean(data.canManageLinkSharing)
          : (role === 'owner' || role === 'editor');
        const isOwner = (role === 'owner');

        // Public link section: only owner/editor can see and switch it
        const publicSection = document.getElementById('share-public-section');
        if (publicSection) {
          publicSection.style.display = canManageLinkSharing ? 'block' : 'none';
        }
        const publicToggle = document.getElementById('share-public-toggle');
        if (publicToggle) {
          publicToggle.checked = Boolean(data.is_public);
          publicToggle.disabled = !canManageLinkSharing;
        }

        // Toggle invite section visibility (owner only)
        const inviteSection = document.getElementById('share-invite-section');
        if (inviteSection) {
          inviteSection.style.display = isOwner ? 'block' : 'none';
        }

        // Viewers (including public link viewers) can ask the owner for edit access
        const requestSection = document.getElementById('share-request-access');
        const requestBtn = document.getElementById('share-request-btn');
        const requestStatus = document.getElementById('share-request-status');
        const isViewerRole = role === 'viewer';
        if (requestSection) {
          requestSection.style.display = isViewerRole ? 'block' : 'none';
        }
        if (isViewerRole) {
          const pendingRequest = data.accessRequest && data.accessRequest.status === 'pending';
          if (requestBtn) requestBtn.classList.toggle('hidden', pendingRequest);
          if (requestStatus) {
            requestStatus.classList.toggle('hidden', !pendingRequest);
            if (pendingRequest) requestStatus.textContent = 'Request pending — waiting for the owner.';
          }
        }

        const countEl = document.getElementById('share-collaborators-count');
        const totalPeople = 1 + (data.shares || []).length;
        if (countEl) countEl.textContent = totalPeople;

        listEl.innerHTML = '';

        // Render Owner
        const owner = data.owner || {};
        const ownerItem = document.createElement('div');
        ownerItem.className = 'collaborator-item flex items-center justify-between p-2 rounded-xl bg-slate-950/40 border border-slate-800/60';
        const ownerAvatar = owner.avatar
          ? '<img src="' + escapeHtml(owner.avatar) + '" class="size-7 rounded-full object-cover shrink-0" />'
          : '<div class="size-7 rounded-full bg-slate-800 text-slate-300 font-bold text-xs flex items-center justify-center shrink-0">' + escapeHtml((owner.name || 'O')[0].toUpperCase()) + '</div>';
        ownerItem.innerHTML =
          '<div class="flex items-center gap-2.5 min-w-0">' +
            ownerAvatar +
            '<div class="min-w-0">' +
              '<p class="text-xs font-semibold text-slate-200 truncate">' + escapeHtml(owner.name || 'Owner') + '</p>' +
              '<p class="text-[10px] text-slate-400 truncate">' + escapeHtml(owner.email || '') + '</p>' +
            '</div>' +
          '</div>' +
          '<span class="text-[10px] font-bold px-2 py-0.5 rounded-md bg-brand-500/10 text-brand-400 border border-brand-500/20 shrink-0">Owner</span>';
        listEl.appendChild(ownerItem);

        // Render Collaborators
        (data.shares || []).forEach(collab => {
          const item = document.createElement('div');
          item.className = 'collaborator-item flex items-center justify-between p-2 rounded-xl bg-slate-950/40 border border-slate-800/60';
          const avatar = collab.avatar
            ? '<img src="' + escapeHtml(collab.avatar) + '" class="size-7 rounded-full object-cover shrink-0" />'
            : '<div class="size-7 rounded-full bg-slate-800 text-slate-300 font-bold text-xs flex items-center justify-center shrink-0">' + escapeHtml((collab.name || collab.email || 'U')[0].toUpperCase()) + '</div>';

          let actionHtml = '';
          if (isOwner) {
            actionHtml =
              '<div class="flex items-center gap-1.5 shrink-0">' +
                '<select data-userid="' + escapeHtml(collab.user_id) + '" onchange="updateCollaboratorRole(this.dataset.userid, this.value)" class="bg-slate-900 border border-slate-700/80 rounded-md px-1.5 py-1 text-[11px] text-slate-200 outline-none">' +
                  '<option value="editor"' + (collab.role === 'editor' ? ' selected' : '') + '>Editor</option>' +
                  '<option value="viewer"' + (collab.role === 'viewer' ? ' selected' : '') + '>Viewer</option>' +
                '</select>' +
                '<button data-userid="' + escapeHtml(collab.user_id) + '" onclick="revokeCollaboratorAccess(this.dataset.userid)" class="p-1 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded transition-colors" title="Revoke access">' +
                  '<i data-lucide="trash-2" class="size-3.5"></i>' +
                '</button>' +
              '</div>';
          } else if (collab.user_id === currentUser.userId) {
            actionHtml =
              '<div class="flex items-center gap-1.5 shrink-0">' +
                '<span class="text-[10px] text-slate-400 font-medium capitalize px-1.5 py-0.5 bg-slate-800 rounded">' + escapeHtml(collab.role) + '</span>' +
                '<button data-userid="' + escapeHtml(collab.user_id) + '" onclick="revokeCollaboratorAccess(this.dataset.userid)" class="text-[10px] text-rose-400 hover:underline px-1 py-0.5" title="Leave document">Leave</button>' +
              '</div>';
          } else {
            actionHtml = '<span class="text-[10px] text-slate-400 font-medium capitalize px-1.5 py-0.5 bg-slate-800 rounded shrink-0">' + escapeHtml(collab.role) + '</span>';
          }

          item.innerHTML =
            '<div class="flex items-center gap-2.5 min-w-0">' +
              avatar +
              '<div class="min-w-0">' +
                '<p class="text-xs font-semibold text-slate-200 truncate">' + escapeHtml(collab.name || collab.email || 'User') + '</p>' +
                '<p class="text-[10px] text-slate-400 truncate">' + escapeHtml(collab.email || '') + '</p>' +
              '</div>' +
            '</div>' +
            actionHtml;
          listEl.appendChild(item);
        });

        lucide.createIcons();
      } catch {
        listEl.innerHTML = '<div class="py-3 text-center text-xs text-rose-400">Failed to load collaborators</div>';
      }
    }

    window.togglePublicLink = async function(isPublic) {
      if (!activeDocId) return;
      try {
        const res = await fetch('/api/documents/' + activeDocId, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ is_public: isPublic }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || 'Failed to update visibility');
        }
        activeDocIsPublic = isPublic;
        showToast(isPublic ? 'Public link sharing enabled' : 'Public link sharing disabled');
      } catch (e) {
        showToast(e.message || 'Failed to update visibility');
        const toggle = document.getElementById('share-public-toggle');
        if (toggle) toggle.checked = !isPublic;
      }
    };

    window.copyDocumentLink = function() {
      const input = document.getElementById('share-doc-link');
      if (input && input.value) {
        navigator.clipboard.writeText(input.value);
        const btn = document.getElementById('share-copy-link-btn');
        if (btn) {
          btn.classList.add('is-copied');
          const lbl = btn.querySelector('span');
          if (lbl) lbl.textContent = 'Copied';
          setTimeout(() => {
            btn.classList.remove('is-copied');
            if (lbl) lbl.textContent = 'Copy';
          }, 1600);
        }
        showToast('Document link copied to clipboard');
      }
    };

    window.inviteCollaborator = async function(e) {
      e.preventDefault();
      if (!activeDocId) return;
      const emailInput = document.getElementById('share-invite-email');
      const roleSelect = document.getElementById('share-invite-role');
      const email = emailInput.value.trim();
      const role = roleSelect.value;
      if (!email) return;

      const btn = document.getElementById('share-invite-btn');
      if (btn) btn.disabled = true;

      try {
        const res = await fetch('/api/documents/' + activeDocId + '/shares', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, role }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || 'Failed to invite collaborator');
        }
        emailInput.value = '';
        showToast('Collaborator invited');
        await loadSharesList(activeDocId);
      } catch (err) {
        showToast(err.message || 'Failed to invite collaborator');
      } finally {
        if (btn) btn.disabled = false;
      }
    };

    window.updateCollaboratorRole = async function(userId, newRole) {
      if (!activeDocId) return;
      try {
        const res = await fetch('/api/documents/' + activeDocId + '/shares/' + userId, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ role: newRole }),
        });
        if (!res.ok) throw new Error();
        showToast('Role updated to ' + newRole);
      } catch {
        showToast('Failed to update role');
        await loadSharesList(activeDocId);
      }
    };

    window.revokeCollaboratorAccess = async function(userId) {
      if (!activeDocId) return;
      const leavingDocId = activeDocId;
      const isSelf = userId === currentUser.userId;
      try {
        const res = await fetch('/api/documents/' + leavingDocId + '/shares/' + userId, {
          method: 'DELETE',
        });
        if (!res.ok) throw new Error();
        if (isSelf) {
          closeShareModal();
          cleanupCollab();
          activeDocId = null;
          loadingDocId = null;
          hideNoAccessState();
          if (allDocs && allDocs.shared) {
            allDocs.shared = allDocs.shared.filter(d => d.id !== leavingDocId);
          }
          const url = new URL(window.location.href);
          url.searchParams.delete('doc');
          window.history.pushState({}, '', url.pathname + (url.search ? url.search : ''));
          showToast('You left the document');
          await loadDocList();
          return;
        }
        showToast('Access revoked');
        await loadSharesList(leavingDocId);
      } catch {
        showToast(isSelf ? 'Failed to leave document' : 'Failed to revoke access');
      }
    };

    // ── Toast ──────────────────────────────────────────────────────────────────
    let toastT;
    window.showToast = function(msg) {
      const toastEl = document.getElementById('toast');
      const msgEl = document.getElementById('toast-msg');
      if (msgEl) msgEl.textContent = msg;
      if (toastEl) {
        toastEl.classList.remove('is-open');
        void toastEl.offsetWidth;
        toastEl.classList.add('is-open');
      }
      clearTimeout(toastT);
      toastT = setTimeout(() => toastEl?.classList.remove('is-open'), 3000);
    };

    // ── Global Dismiss Listeners & Popstate ────────────────────────────────────
    document.addEventListener('click', (e) => {
      if (!e.target.closest('#doc-context-menu') && !e.target.closest('.dots-btn')) {
        closeContextMenu();
      }
      if (!e.target.closest('#google-menu') && !e.target.closest('#user-menu-btn')) {
        closeGoogleMenu();
      }
      const shareModal = document.getElementById('share-modal');
      if (shareModal && shareModal.classList.contains('is-open') && e.target === shareModal) {
        closeShareModal();
      }
      if (!e.target.closest('#notif-menu') && !e.target.closest('#notif-btn')) {
        closeNotifMenu();
      }
      const loginModal = document.getElementById('login-modal');
      if (loginModal && loginModal.classList.contains('is-open') && e.target === loginModal) {
        closeLoginModal();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeContextMenu();
        closeDeleteModal();
        closeShareModal();
        closeLoginModal();
        closeNotifMenu();
        closeGoogleMenu();
        closeExportMenu();
        closeVersionPreview();
        const inspector = document.getElementById('suggestions-drawer');
        if (inspector && inspector.classList.contains('insp-open')) {
          toggleInspector(false);
        }
      }
    });

    window.addEventListener('popstate', () => {
      const docId = new URLSearchParams(window.location.search).get('doc');
      if (docId && docId !== activeDocId) {
        openDoc(docId, false);
      }
    });

    // ── DOM helpers ────────────────────────────────────────────────────────────
    function show(id) {
      const n = document.getElementById(id);
      if (!n) return;
      if (n.classList.contains('app-modal') || n.classList.contains('app-toast') || n.classList.contains('app-pop-menu')) {
        n.classList.add('is-open');
      } else {
        n.classList.remove('hidden');
      }
    }
    function hide(id) {
      const n = document.getElementById(id);
      if (!n) return;
      if (n.classList.contains('app-modal') || n.classList.contains('app-toast') || n.classList.contains('app-pop-menu')) {
        n.classList.remove('is-open');
      } else {
        n.classList.add('hidden');
      }
    }
    function el(tag, cls, text) {
      const e = document.createElement(tag);
      e.className = cls;
      e.textContent = text;
      return e;
    }
    function setCount(n) {
      const el = document.getElementById('sidebar-doc-count');
      if (el) el.textContent = n + ' doc' + (n !== 1 ? 's' : '');
    }

    // ── Init ───────────────────────────────────────────────────────────────────
    window.loadDocList = loadDocList;
    window.openDoc = openDoc;
    window.connectInbox = connectInbox;
    window.getInboxState = () => (inboxSocket ? inboxSocket.readyState : -1);
    if (isPublicVisitor) {
      setLayout('preview', false, false);
      toggleSidebar(false);
    } else if (window.innerWidth < 640) {
      setLayout(currentLayout === 'preview' ? 'preview' : 'raw', false, false);
    } else {
      setLayout(currentLayout, false, false);
    }
    applyTheme(savedTheme);
    lucide.createIcons();
    requestAnimationFrame(() => syncViewSegThumb(currentLayout));
    window.addEventListener('resize', () => syncViewSegThumb(currentLayout));
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => syncViewSegThumb(currentLayout));
    }

    // Resizable split handle (desktop split view)
    (function initSplitHandle() {
      const handle = document.getElementById('split-handle');
      const editorPane = document.getElementById('pane-editor');
      const previewPane = document.getElementById('pane-preview');
      if (!handle || !editorPane || !previewPane) return;
      let dragging = false;
      handle.addEventListener('pointerdown', (e) => {
        if (currentLayout !== 'split' || window.innerWidth < 768) return;
        dragging = true;
        handle.classList.add('dragging');
        editorPane.parentElement?.classList.add('is-resizing');
        handle.setPointerCapture(e.pointerId);
        document.body.style.userSelect = 'none';
      });
      handle.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const container = editorPane.parentElement;
        if (!container) return;
        const rect = container.getBoundingClientRect();
        const sidebarEl = document.getElementById('doc-sidebar');
        const sidebarW = sidebarEl && !sidebarEl.classList.contains('side-closed') && sidebarEl.style.display !== 'none' && window.innerWidth >= 768 ? sidebarEl.getBoundingClientRect().width : 0;
        const drawerEl = document.getElementById('suggestions-drawer');
        const drawerW = drawerEl && drawerEl.classList.contains('insp-open') && window.innerWidth >= 768 ? drawerEl.getBoundingClientRect().width : 0;
        const availW = Math.max(200, rect.width - sidebarW - drawerW);
        const relX = e.clientX - (rect.left + sidebarW);
        const pct = Math.max(25, Math.min(75, (relX / availW) * 100));
        editorPane.style.flex = '0 0 ' + pct.toFixed(2) + '%';
        previewPane.style.flex = '1 1 0%';
      });
      const stopDrag = () => {
        if (!dragging) return;
        dragging = false;
        handle.classList.remove('dragging');
        editorPane.parentElement?.classList.remove('is-resizing');
        document.body.style.userSelect = '';
      };
      handle.addEventListener('pointerup', stopDrag);
      handle.addEventListener('pointercancel', stopDrag);
      handle.addEventListener('dblclick', () => {
        editorPane.style.flex = '';
        previewPane.style.flex = '';
      });
    })();
    if (initialNoAccess) {
      setLayout('preview', false, false);
      toggleSidebar(false);
      showNoAccessState({
        docId: initialNoAccess.docId,
        title: initialNoAccess.title,
        ownerName: initialNoAccess.ownerName || '',
        accessRequest: initialNoAccess.accessRequest || null,
      });
    } else {
      loadDocList().then(() => {
        if (isPublicVisitor) {
          setLayout('preview', false);
          toggleSidebar(false);
        }
      });
    }
    loadNotifications();
    connectInbox();
    // Fallback only: the inbox WebSocket delivers events in real time.
    setInterval(loadNotifications, 60000);
  <\/script>
</body>
</html>`;
}
