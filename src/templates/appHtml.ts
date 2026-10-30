import type { UserSession } from "../utils/auth.js";

export function renderAppHtml(user: UserSession): string {
  const avatarHtml = user.avatar
    ? `<img src="${user.avatar}" alt="Avatar" class="size-7 rounded-full object-cover border border-slate-700" />`
    : `<div class="size-7 rounded-full bg-emerald-600 text-[10px] font-bold text-white flex items-center justify-center ring-2 ring-slate-900">${user.name.slice(0, 2).toUpperCase()}</div>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>MarkSync Workspace</title>
  <script src="https://cdn.tailwindcss.com"><\/script>
  <script src="https://unpkg.com/lucide@latest"><\/script>
  <script src="https://cdn.jsdelivr.net/npm/marked/marked.min.js"><\/script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">

  <!-- CodeMirror 6 via esm.sh -->
  <script type="importmap">
  {
    "imports": {
      "@codemirror/state": "https://esm.sh/@codemirror/state@6",
      "@codemirror/view": "https://esm.sh/@codemirror/view@6",
      "@codemirror/commands": "https://esm.sh/@codemirror/commands@6",
      "@codemirror/lang-markdown": "https://esm.sh/@codemirror/lang-markdown@6",
      "@codemirror/language": "https://esm.sh/@codemirror/language@6",
      "@lezer/highlight": "https://esm.sh/@lezer/highlight@1"
    }
  }
  <\/script>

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
              50: '#f0fdf4', 100: '#dcfce7', 500: '#10b981',
              600: '#059669', 700: '#047857', 800: '#065f46', 900: '#064e3b',
            }
          }
        }
      }
    }
  <\/script>

  <style>
    .custom-scrollbar::-webkit-scrollbar { width: 5px; height: 5px; }
    .custom-scrollbar::-webkit-scrollbar-thumb { background: #334155; border-radius: 4px; }
    .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }

    #cm-editor { height: 100%; background: #272822; }
    .cm-editor { height: 100%; font-size: 13px; font-family: 'JetBrains Mono', monospace; }
    .cm-editor.cm-focused { outline: none; }
    .cm-scroller { overflow: auto; font-family: 'JetBrains Mono', monospace; }

    /* Markdown preview styles (dark mode default) */
    .md-preview h1 { font-size: 1.5rem; font-weight: 800; color: #f1f5f9; margin-bottom: .5rem; }
    .md-preview h2 { font-size: 1.2rem; font-weight: 700; color: #cbd5e1; margin: 1rem 0 .4rem; }
    .md-preview h3 { font-size: 1rem; font-weight: 700; color: #94a3b8; margin: .8rem 0 .3rem; }
    .md-preview p  { color: #cbd5e1; line-height: 1.7; margin-bottom: .6rem; }
    .md-preview code { background: #1e293b; color: #34d399; padding: 1px 5px; border-radius: 4px; font-size: .85em; font-family: 'JetBrains Mono', monospace; }
    .md-preview pre { background: #0f172a; border: 1px solid #1e293b; border-radius: 8px; padding: 1rem; overflow-x: auto; margin: .75rem 0; }
    .md-preview pre code { background: none; padding: 0; color: #94a3b8; border: none; }
    .md-preview ul, .md-preview ol { color: #cbd5e1; padding-left: 1.5rem; margin-bottom: .6rem; }
    .md-preview li { margin-bottom: .2rem; }
    .md-preview blockquote { border-left: 3px solid #10b981; padding-left: 1rem; color: #64748b; margin: .75rem 0; }
    .md-preview strong { color: #f1f5f9; font-weight: 700; }
    .md-preview hr { border-color: #1e293b; margin: 1rem 0; }
    .md-preview a { color: #34d399; text-decoration: underline; }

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
    body.theme-light .active-view-btn {
      background-color: #ffffff !important;
      color: #0f172a !important;
      box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
    }
    body.theme-light #theme-toggle-btn {
      background-color: #ffffff;
      border-color: #cbd5e1;
      color: #475569;
    }
    body.theme-light #theme-toggle-btn:hover {
      background-color: #f1f5f9;
    }

    /* Sidebar in Light Mode */
    body.theme-light #doc-sidebar {
      background-color: #f8fafc;
      border-right-color: #e2e8f0;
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
      background: #ffffff;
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

    /* Markdown Light preview typography */
    body.theme-light .md-preview h1 { color: #0f172a; }
    body.theme-light .md-preview h2 { color: #1e293b; }
    body.theme-light .md-preview h3 { color: #334155; }
    body.theme-light .md-preview p  { color: #334155; }
    body.theme-light .md-preview code {
      background: #f1f5f9;
      color: #059669;
      border: 1px solid #e2e8f0;
    }
    body.theme-light .md-preview pre {
      background: #f8fafc;
      border-color: #e2e8f0;
    }
    body.theme-light .md-preview pre code {
      background: none;
      border: none;
      color: #334155;
    }
    body.theme-light .md-preview ul,
    body.theme-light .md-preview ol {
      color: #334155;
    }
    body.theme-light .md-preview blockquote {
      border-left-color: #10b981;
      color: #64748b;
      background: #f0fdf4;
    }
    body.theme-light .md-preview strong { color: #0f172a; }
    body.theme-light .md-preview hr { border-color: #e2e8f0; }
    body.theme-light .md-preview a { color: #059669; }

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
    body.theme-light #sidebar-backdrop {
      background-color: rgba(15, 23, 42, 0.4) !important;
    }
  </style>
</head>
<body class="bg-slate-950 text-slate-100 font-sans antialiased h-screen flex flex-col overflow-hidden">

  <!-- TOP NAV -->
  <header class="h-14 border-b border-slate-800 bg-slate-900/90 px-2.5 sm:px-4 flex items-center justify-between gap-1.5 sm:gap-2 shrink-0 z-30 select-none">
    <div class="flex items-center gap-1.5 sm:gap-3 min-w-0">
      <button onclick="toggleSidebar()" class="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0" title="Toggle Sidebar">
        <i data-lucide="panel-left" class="size-4"></i>
      </button>
      <a href="/" class="flex items-center gap-2 text-slate-200 hover:text-white group shrink-0">
        <img src="/marksync-logo.svg" class="size-7 shrink-0" alt="MarkSync" />
        <span class="font-extrabold text-sm tracking-tight hidden md:inline">MarkSync</span>
      </a>
      <div class="h-4 w-px bg-slate-800 hidden sm:block shrink-0"></div>
      <!-- View layout toggle -->
      <div class="flex items-center bg-slate-950 p-0.5 rounded-lg border border-slate-800 text-[11px] font-semibold shrink-0">
        <button id="view-raw"     onclick="setLayout('raw')"     class="px-2 py-1 rounded text-slate-400 hover:text-white transition-colors">Raw</button>
        <button id="view-split"   onclick="setLayout('split')"   class="hidden sm:inline-block px-2 py-1 rounded bg-slate-800 text-white font-semibold shadow-2xs transition-colors active-view-btn">Split</button>
        <button id="view-preview" onclick="setLayout('preview')" class="px-2 py-1 rounded text-slate-400 hover:text-white transition-colors">Preview</button>
      </div>
      <div class="h-4 w-px bg-slate-800 hidden md:block shrink-0"></div>
      <!-- Active doc title -->
      <div class="flex items-center gap-1.5 min-w-0">
        <div id="header-title-display" class="group flex items-center gap-1.5 font-mono text-xs font-semibold text-slate-200 hover:bg-slate-800/80 px-1.5 sm:px-2 py-1 rounded-md cursor-pointer max-w-[100px] xs:max-w-[130px] sm:max-w-[200px] md:max-w-[240px] truncate transition-colors" onclick="startInlineRename()">
          <i data-lucide="file-text" class="size-3.5 text-brand-400 shrink-0"></i>
          <span id="header-doc-title" class="truncate">—</span>
          <i data-lucide="pencil" class="size-3 text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity ml-1 shrink-0"></i>
        </div>
        <div id="header-title-edit" class="hidden flex items-center gap-1.5">
          <i data-lucide="file-text" class="size-3.5 text-brand-400 shrink-0"></i>
          <input id="header-doc-input" type="text"
            class="bg-slate-950 border border-brand-500/60 focus:border-brand-400 focus:ring-1 focus:ring-brand-500/50 rounded-md px-2 py-0.5 text-xs text-white font-mono font-semibold outline-none w-24 xs:w-32 sm:w-44 md:w-60 transition-all shadow-inner"
            placeholder="Document title..." />
        </div>
        <div class="hidden lg:flex items-center gap-1 text-[11px] text-slate-400 shrink-0">
          <i data-lucide="cloud-check" class="size-3.5 text-emerald-400" id="sync-icon"></i>
          <span id="sync-status-text">—</span>
        </div>
      </div>
    </div>
    <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
      <button id="theme-toggle-btn" onclick="toggleTheme()" class="p-1.5 rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:text-white transition-all shrink-0" title="Toggle theme">
        <i data-lucide="sun" class="size-3.5 text-amber-400" id="theme-toggle-icon"></i>
      </button>
      <div class="relative shrink-0">
        <button onclick="toggleGoogleMenu()" class="flex items-center gap-1.5 p-1 rounded-full hover:ring-2 hover:ring-slate-700 transition-all">
          ${avatarHtml}
        </button>
        <div id="google-menu" class="hidden absolute right-0 top-full mt-2 w-56 rounded-xl border border-slate-700 bg-slate-900 shadow-2xl p-3 z-50 text-xs space-y-2">
          <div class="pb-2 border-b border-slate-800">
            <p class="font-bold text-slate-100 truncate">${user.name}</p>
            <p class="text-[11px] text-slate-400 truncate">${user.email}</p>
          </div>
          <a href="/auth/logout" class="flex items-center gap-2 p-1.5 rounded-lg hover:bg-rose-950/40 text-rose-400 hover:text-rose-300 transition-colors">
            <i data-lucide="log-out" class="size-3.5"></i><span>Sign out</span>
          </a>
        </div>
      </div>
    </div>
  </header>

  <!-- WORKSPACE -->
  <div class="flex-1 flex overflow-hidden relative">

    <!-- Mobile Sidebar Backdrop Overlay -->
    <div id="sidebar-backdrop" onclick="toggleSidebar(false)" class="hidden fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-xs md:hidden transition-opacity"></div>

    <!-- LEFT SIDEBAR (Desktop static, Mobile Off-canvas Drawer) -->
    <aside id="doc-sidebar" class="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] -translate-x-full md:translate-x-0 md:static md:w-64 border-r border-slate-800 bg-slate-900 md:bg-slate-900/60 flex flex-col shrink-0 text-xs select-none transition-transform duration-200 shadow-2xl md:shadow-none">
      <div class="p-3 border-b border-slate-800 flex items-center justify-between gap-2">
        <button id="new-doc-btn" onclick="createNewDoc()" class="flex-1 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold flex items-center justify-center gap-2 transition-all border border-slate-700/60">
          <i data-lucide="plus" class="size-4 text-brand-400"></i>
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
        <div id="sidebar-docs-list" class="hidden space-y-1"></div>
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
      <div class="p-3 border-t border-slate-800 text-[11px] text-slate-400 flex items-center gap-1.5">
        <i data-lucide="hard-drive" class="size-3.5 text-slate-500"></i>
        <span id="sidebar-doc-count">— docs</span>
      </div>
    </aside>

    <!-- EDITOR + PREVIEW -->
    <main class="flex-1 flex overflow-hidden bg-slate-950">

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
        <div id="cm-editor" class="flex-1 overflow-hidden"></div>
      </div>

      <!-- Pane B: Rendered Preview -->
      <div id="pane-preview" class="flex-1 flex flex-col bg-slate-900/30 overflow-hidden">
        <div class="h-9 px-3 border-b border-slate-800/70 bg-slate-900/40 flex items-center justify-between text-xs text-slate-400 select-none shrink-0">
          <div class="flex items-center gap-2">
            <span class="font-mono text-[11px] uppercase tracking-wider">Rendered Preview</span>
            <span class="size-1 rounded-full bg-slate-700"></span>
            <span class="text-[10px] text-brand-400 bg-brand-500/10 px-1.5 rounded border border-brand-500/20 font-semibold">Live</span>
          </div>
        </div>
        <div class="flex-1 overflow-y-auto custom-scrollbar p-4 sm:p-8 md:p-10 w-full">
          <div id="md-preview-content" class="md-preview text-sm leading-relaxed w-full max-w-4xl mx-auto transition-all"></div>
        </div>
      </div>

    </main>
  </div>

  <!-- TOAST -->
  <div id="toast" class="fixed bottom-5 right-5 z-50 hidden">
    <div class="bg-slate-800 border border-slate-700 text-slate-100 text-xs font-semibold px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2">
      <i data-lucide="check-circle" class="size-3.5 text-brand-400"></i>
      <span id="toast-msg"></span>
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
  <div id="delete-modal" class="hidden fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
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

  <script type="module">
    import { Compartment, EditorState } from '@codemirror/state';
    import { EditorView, keymap, lineNumbers, highlightActiveLine } from '@codemirror/view';
    import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
    import { markdown, markdownLanguage } from '@codemirror/lang-markdown';
    import { syntaxHighlighting, HighlightStyle } from '@codemirror/language';
    import { tags as t } from '@lezer/highlight';

    // ── Monokai Theme for CodeMirror 6 ──────────────────────────────────────────
    const monokaiTheme = EditorView.theme({
      '&': {
        backgroundColor: '#272822',
        color: '#f8f8f2',
        height: '100%',
      },
      '.cm-content': {
        caretColor: '#f8f8f0',
        fontFamily: "'JetBrains Mono', monospace",
      },
      '.cm-cursor, .cm-dropCursor': {
        borderLeftColor: '#f8f8f0',
      },
      '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection': {
        backgroundColor: '#49483e',
      },
      '.cm-activeLine': {
        backgroundColor: '#3e3d3255',
      },
      '.cm-gutters': {
        backgroundColor: '#272822',
        color: '#75715e',
        border: 'none',
        borderRight: '1px solid #3e3d32',
      },
      '.cm-activeLineGutter': {
        backgroundColor: '#3e3d3277',
        color: '#f8f8f2',
      },
    }, { dark: true });

    const monokaiHighlightStyle = HighlightStyle.define([
      { tag: t.keyword, color: '#f92672' },
      { tag: [t.name, t.deleted, t.character, t.macroName], color: '#f8f8f2' },
      { tag: [t.propertyName], color: '#66d9ef' },
      { tag: [t.processingInstruction, t.string, t.inserted, t.special(t.string)], color: '#e6db74' },
      { tag: [t.function(t.variableName), t.labelName], color: '#a6e22e' },
      { tag: [t.color, t.constant(t.name), t.standard(t.name)], color: '#ae81ff' },
      { tag: [t.definition(t.name), t.separator], color: '#fd971f' },
      { tag: [t.className], color: '#a6e22e' },
      { tag: [t.number, t.changed, t.annotation, t.modifier, t.self, t.namespace], color: '#ae81ff' },
      { tag: [t.typeName], color: '#66d9ef', fontStyle: 'italic' },
      { tag: [t.operator, t.operatorKeyword], color: '#f92672' },
      { tag: [t.url, t.escape, t.regexp, t.link], color: '#ae81ff' },
      { tag: [t.meta, t.comment], color: '#75715e', fontStyle: 'italic' },
      { tag: t.strong, fontWeight: 'bold', color: '#f8f8f2' },
      { tag: t.emphasis, fontStyle: 'italic', color: '#e6db74' },
      { tag: t.link, textDecoration: 'underline', color: '#66d9ef' },
      { tag: t.heading, fontWeight: 'bold', color: '#f92672' },
      { tag: [t.atom, t.bool, t.special(t.variableName)], color: '#ae81ff' },
      { tag: t.invalid, color: '#f44747' },
      { tag: t.strikethrough, textDecoration: 'line-through' },
    ]);

    const monokaiExtension = [monokaiTheme, syntaxHighlighting(monokaiHighlightStyle)];

    // ── Light Theme for CodeMirror 6 ───────────────────────────────────────────
    const lightCmTheme = EditorView.theme({
      '&': {
        backgroundColor: '#ffffff',
        color: '#0f172a',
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
        backgroundColor: '#dbeafe',
      },
      '.cm-activeLine': {
        backgroundColor: '#f8fafc',
      },
      '.cm-gutters': {
        backgroundColor: '#f8fafc',
        color: '#94a3b8',
        border: 'none',
        borderRight: '1px solid #e2e8f0',
      },
      '.cm-activeLineGutter': {
        backgroundColor: '#e2e8f0',
        color: '#0f172a',
      },
    }, { dark: false });

    const lightHighlightStyle = HighlightStyle.define([
      { tag: t.keyword, color: '#7c3aed' },
      { tag: [t.name, t.deleted, t.character, t.macroName], color: '#0f172a' },
      { tag: [t.propertyName], color: '#0284c7' },
      { tag: [t.processingInstruction, t.string, t.inserted, t.special(t.string)], color: '#059669' },
      { tag: [t.function(t.variableName), t.labelName], color: '#2563eb' },
      { tag: [t.color, t.constant(t.name), t.standard(t.name)], color: '#d97706' },
      { tag: [t.definition(t.name), t.separator], color: '#0f172a' },
      { tag: [t.className], color: '#0891b2' },
      { tag: [t.number, t.changed, t.annotation, t.modifier, t.self, t.namespace], color: '#ea580c' },
      { tag: [t.typeName], color: '#0891b2', fontStyle: 'italic' },
      { tag: [t.operator, t.operatorKeyword], color: '#7c3aed' },
      { tag: [t.url, t.escape, t.regexp, t.link], color: '#2563eb' },
      { tag: [t.meta, t.comment], color: '#64748b', fontStyle: 'italic' },
      { tag: t.strong, fontWeight: 'bold', color: '#0f172a' },
      { tag: t.emphasis, fontStyle: 'italic', color: '#0f172a' },
      { tag: t.link, textDecoration: 'underline', color: '#2563eb' },
      { tag: t.heading, fontWeight: 'bold', color: '#0f172a' },
      { tag: [t.atom, t.bool, t.special(t.variableName)], color: '#ea580c' },
      { tag: t.invalid, color: '#dc2626' },
      { tag: t.strikethrough, textDecoration: 'line-through' },
    ]);

    const lightExtension = [lightCmTheme, syntaxHighlighting(lightHighlightStyle)];

    // ── State ──────────────────────────────────────────────────────────────────
    let activeDocId = null;
    let loadingDocId = null;
    let allDocs = { own: [], shared: [] };
    let saveTimer = null;
    let pendingSaveDocId = null;
    let pendingSaveContent = null;
    let isProgrammaticChange = false;

    // ── CodeMirror Setup ───────────────────────────────────────────────────────
    const themeCompartment = new Compartment();
    const savedTheme = localStorage.getItem('marksync_theme') || 'dark';
    const isInitiallyLight = savedTheme === 'light';

    const updateListener = EditorView.updateListener.of((update) => {
      if (update.docChanged) {
        const text = view.state.doc.toString();
        renderPreview(text);
        updateWordCount(text);
        if (!isProgrammaticChange && activeDocId) {
          scheduleAutosave(activeDocId, text);
        }
      }
    });

    const view = new EditorView({
      state: EditorState.create({
        doc: '',
        extensions: [
          lineNumbers(),
          highlightActiveLine(),
          history(),
          markdown({ base: markdownLanguage }),
          themeCompartment.of(isInitiallyLight ? lightExtension : monokaiExtension),
          keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
          updateListener,
          EditorView.lineWrapping,
        ],
      }),
      parent: document.getElementById('cm-editor'),
    });

    // ── Markdown Preview (via marked) ──────────────────────────────────────────
    function renderPreview(md) {
      const el = document.getElementById('md-preview-content');
      if (!el) return;
      if (window.marked && typeof window.marked.parse === 'function') {
        el.innerHTML = window.marked.parse(md || '');
      } else {
        el.textContent = md || '';
      }
    }

    function updateWordCount(text) {
      const trimmed = (text || '').trim();
      const words = trimmed === '' ? 0 : trimmed.split(/\s+/).length;
      const chars = (text || '').length;
      const el = document.getElementById('char-count');
      if (el) el.innerHTML = words + ' words<span class="hidden sm:inline"> • ' + chars + ' chars</span>';
    }

    // ── Autosave ───────────────────────────────────────────────────────────────
    function setSyncStatus(status) {
      const txt = document.getElementById('sync-status-text');
      const icon = document.getElementById('sync-icon');
      if (txt) txt.textContent = status;
      if (icon) {
        icon.setAttribute('data-lucide', status === 'Saving...' ? 'loader-2' : 'cloud-check');
        lucide.createIcons();
      }
    }

    function scheduleAutosave(docId, content) {
      if (!docId) return;
      pendingSaveDocId = docId;
      pendingSaveContent = content;
      setSyncStatus('Unsaved');
      clearTimeout(saveTimer);
      saveTimer = setTimeout(flushPendingSave, 1200);
    }

    async function flushPendingSave() {
      if (!pendingSaveDocId) return;
      const docId = pendingSaveDocId;
      const content = pendingSaveContent;
      pendingSaveDocId = null;
      pendingSaveContent = null;
      clearTimeout(saveTimer);
      saveTimer = null;

      if (activeDocId === docId) {
        setSyncStatus('Saving...');
      }

      try {
        await fetch('/api/documents/' + docId, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content }),
        });
        if (activeDocId === docId) {
          setSyncStatus('Synced');
        }
      } catch {
        if (activeDocId === docId) {
          setSyncStatus('Error');
        }
      }
    }

    // ── Document List & Selection ──────────────────────────────────────────────
    let contextMenuDoc = null;
    let pendingDeleteDocId = null;

    async function loadDocList() {
      show('sidebar-docs-loading');
      hide('sidebar-docs-list'); hide('sidebar-docs-empty'); hide('sidebar-docs-error');
      try {
        const res = await fetch('/api/documents');
        if (!res.ok) throw new Error();
        allDocs = await res.json();
        renderDocList();

        const paramDocId = new URLSearchParams(window.location.search).get('doc');
        const allList = [...(allDocs.own || []), ...(allDocs.shared || [])];
        if (paramDocId && allList.some(d => d.id === paramDocId)) {
          await openDoc(paramDocId, false);
        } else if (allDocs.own && allDocs.own.length > 0) {
          await openDoc(allDocs.own[0].id, true);
        } else if (allDocs.shared && allDocs.shared.length > 0) {
          await openDoc(allDocs.shared[0].id, true);
        }
      } catch {
        hide('sidebar-docs-loading');
        show('sidebar-docs-error');
      }
    }

    function relTime(ts) {
      const d = Math.floor(Date.now()/1000) - ts;
      if (d < 60) return 'now';
      if (d < 3600) return Math.floor(d/60) + 'm';
      if (d < 86400) return Math.floor(d/3600) + 'h';
      return Math.floor(d/86400) + 'd';
    }

    function renderDocList() {
      const own = allDocs.own || [], shared = allDocs.shared || [];
      hide('sidebar-docs-loading');
      if (own.length + shared.length === 0) { show('sidebar-docs-empty'); setCount(0); return; }
      const list = document.getElementById('sidebar-docs-list');
      list.innerHTML = '';
      const addSection = (items, label, isShared) => {
        if (!items.length) return;
        const lbl = el('div', 'px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-500 mt-1', label);
        list.appendChild(lbl);
        items.forEach(doc => list.appendChild(makeItem(doc, isShared)));
      };
      addSection(own, 'My Documents', false);
      addSection(shared, 'Shared With Me', true);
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

    function makeItem(doc, isShared) {
      const isActive = doc.id === activeDocId;
      const div = document.createElement('div');
      div.className = 'doc-item-row group relative h-9 px-2.5 flex items-center justify-between rounded-lg cursor-pointer transition-colors border ' +
        (isActive
          ? 'is-active bg-brand-500/10 border-brand-500/25 text-brand-300 font-medium'
          : 'border-transparent text-slate-300 hover:bg-slate-800');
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
      if (pendingSaveDocId === idToDelete) {
        clearTimeout(saveTimer);
        saveTimer = null;
        pendingSaveDocId = null;
        pendingSaveContent = null;
      }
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
          if (allDocs.own && allDocs.own.length > 0) {
            await openDoc(allDocs.own[0].id, true);
          } else if (allDocs.shared && allDocs.shared.length > 0) {
            await openDoc(allDocs.shared[0].id, true);
          } else {
            activeDocId = null;
            isProgrammaticChange = true;
            try {
              view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: '' } });
            } finally {
              isProgrammaticChange = false;
            }
            document.getElementById('header-doc-title').textContent = '—';
            document.title = 'MarkSync Workspace';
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
      if (!id) return;
      if (id === activeDocId && !saveTimer && !pendingSaveDocId) return;

      // 1. Flush any pending autosave from previous document first
      if (saveTimer || pendingSaveDocId) {
        await flushPendingSave();
      }

      loadingDocId = id;
      setSyncStatus('Loading...');

      if (push) {
        const url = new URL(window.location);
        if (url.searchParams.get('doc') !== id) {
          url.searchParams.set('doc', id);
          window.history.pushState({ docId: id }, '', url.toString());
        }
      }

      try {
        const res = await fetch('/api/documents/' + id);
        if (!res.ok) throw new Error();
        const doc = await res.json();

        // Stale response check
        if (loadingDocId !== id) return;

        activeDocId = id;

        // Apply new content with programmatic guard so updateListener won't trigger autosave
        isProgrammaticChange = true;
        try {
          view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: doc.content || '' } });
        } finally {
          isProgrammaticChange = false;
        }

        document.getElementById('header-doc-title').textContent = doc.title || 'Untitled';
        document.title = (doc.title || 'Untitled') + ' — MarkSync';
        renderPreview(doc.content || '');
        updateWordCount(doc.content || '');
        setSyncStatus('Synced');
        renderDocList();
        if (window.innerWidth < 768) {
          window.toggleSidebar(false);
        }
      } catch {
        if (loadingDocId === id) {
          setSyncStatus('Error');
          showToast('Failed to load document');
        }
      }
    }

    window.createNewDoc = async function() {
      // Flush pending save from previous document if any
      if (saveTimer || pendingSaveDocId) {
        await flushPendingSave();
      }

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
      document.title = newTitle + ' — MarkSync';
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
    let currentLayout = 'split';
    window.setLayout = function(mode) {
      currentLayout = mode;
      const editor = document.getElementById('pane-editor');
      const preview = document.getElementById('pane-preview');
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
      editor.classList.toggle('hidden', mode === 'preview');
      preview.classList.toggle('hidden', mode === 'raw');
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
          s.classList.remove('-translate-x-full');
          b?.classList.remove('hidden');
        } else {
          s.classList.add('-translate-x-full');
          b?.classList.add('hidden');
        }
      } else {
        const isHidden = s.style.display === 'none';
        const shouldShow = typeof force === 'boolean' ? force : isHidden;
        s.style.display = shouldShow ? '' : 'none';
        s.classList.remove('-translate-x-full');
        b?.classList.add('hidden');
      }
    };
    window.toggleGoogleMenu = () => document.getElementById('google-menu').classList.toggle('hidden');

    window.addEventListener('resize', () => {
      if (window.innerWidth >= 768) {
        document.getElementById('sidebar-backdrop')?.classList.add('hidden');
        document.getElementById('doc-sidebar')?.classList.remove('-translate-x-full');
      } else {
        if (window.innerWidth < 640 && currentLayout === 'split') {
          setLayout('raw');
        }
      }
    });

    // ── Theme Management (Dark / Light) ────────────────────────────────────────
    function applyTheme(theme) {
      const isLight = theme === 'light';
      document.body.classList.toggle('theme-light', isLight);
      localStorage.setItem('marksync_theme', isLight ? 'light' : 'dark');

      const icon = document.getElementById('theme-toggle-icon');
      if (icon) {
        icon.setAttribute('data-lucide', isLight ? 'moon' : 'sun');
        icon.className = isLight ? 'size-3.5 text-indigo-500' : 'size-3.5 text-amber-400';
      }
      lucide.createIcons();

      if (view && themeCompartment) {
        view.dispatch({
          effects: themeCompartment.reconfigure(isLight ? lightExtension : monokaiExtension),
        });
      }
      renderDocList();
    }

    window.toggleTheme = function() {
      const isCurrentlyLight = document.body.classList.contains('theme-light');
      applyTheme(isCurrentlyLight ? 'dark' : 'light');
    };

    // ── Toast ──────────────────────────────────────────────────────────────────
    let toastT;
    window.showToast = function(msg) {
      document.getElementById('toast-msg').textContent = msg;
      show('toast');
      clearTimeout(toastT);
      toastT = setTimeout(() => hide('toast'), 3000);
    };

    // ── Global Dismiss Listeners & Popstate ────────────────────────────────────
    document.addEventListener('click', (e) => {
      if (!e.target.closest('#doc-context-menu') && !e.target.closest('.dots-btn')) {
        closeContextMenu();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeContextMenu();
        closeDeleteModal();
      }
    });

    window.addEventListener('popstate', () => {
      const docId = new URLSearchParams(window.location.search).get('doc');
      if (docId && docId !== activeDocId) {
        openDoc(docId, false);
      }
    });

    // ── DOM helpers ────────────────────────────────────────────────────────────
    function show(id) { document.getElementById(id)?.classList.remove('hidden'); }
    function hide(id) { document.getElementById(id)?.classList.add('hidden'); }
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
    if (window.innerWidth < 640) {
      setLayout('raw');
    }
    applyTheme(savedTheme);
    lucide.createIcons();
    loadDocList();
  <\/script>
</body>
</html>`;
}
