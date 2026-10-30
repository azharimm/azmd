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
      "@codemirror/theme-one-dark": "https://esm.sh/@codemirror/theme-one-dark@6",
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

    #cm-editor { height: 100%; }
    .cm-editor { height: 100%; font-size: 13px; }
    .cm-editor.cm-focused { outline: none; }
    .cm-scroller { overflow: auto; font-family: 'JetBrains Mono', monospace; }

    .md-preview h1 { font-size: 1.5rem; font-weight: 800; color: #f1f5f9; margin-bottom: .5rem; }
    .md-preview h2 { font-size: 1.2rem; font-weight: 700; color: #cbd5e1; margin: 1rem 0 .4rem; }
    .md-preview h3 { font-size: 1rem; font-weight: 700; color: #94a3b8; margin: .8rem 0 .3rem; }
    .md-preview p  { color: #cbd5e1; line-height: 1.7; margin-bottom: .6rem; }
    .md-preview code { background: #1e293b; color: #34d399; padding: 1px 5px; border-radius: 4px; font-size: .85em; font-family: 'JetBrains Mono', monospace; }
    .md-preview pre { background: #0f172a; border: 1px solid #1e293b; border-radius: 8px; padding: 1rem; overflow-x: auto; margin: .75rem 0; }
    .md-preview pre code { background: none; padding: 0; color: #94a3b8; }
    .md-preview ul, .md-preview ol { color: #cbd5e1; padding-left: 1.5rem; margin-bottom: .6rem; }
    .md-preview li { margin-bottom: .2rem; }
    .md-preview blockquote { border-left: 3px solid #10b981; padding-left: 1rem; color: #64748b; margin: .75rem 0; }
    .md-preview strong { color: #f1f5f9; font-weight: 700; }
    .md-preview hr { border-color: #1e293b; margin: 1rem 0; }
    .md-preview a { color: #34d399; text-decoration: underline; }
  </style>
</head>
<body class="bg-slate-950 text-slate-100 font-sans antialiased h-screen flex flex-col overflow-hidden">

  <!-- TOP NAV -->
  <header class="h-14 border-b border-slate-800 bg-slate-900/90 px-3 sm:px-4 flex items-center justify-between gap-2 shrink-0 z-30 select-none">
    <div class="flex items-center gap-3 min-w-0">
      <button onclick="toggleSidebar()" class="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors">
        <i data-lucide="panel-left" class="size-4"></i>
      </button>
      <a href="/" class="flex items-center gap-2 text-slate-200 hover:text-white group">
        <img src="/marksync-logo.svg" class="size-7 shrink-0" alt="MarkSync" />
        <span class="font-extrabold text-sm tracking-tight hidden md:inline">MarkSync</span>
      </a>
      <div class="h-4 w-px bg-slate-800 hidden sm:block"></div>
      <!-- View layout toggle -->
      <div class="flex items-center bg-slate-950 p-0.5 rounded-lg border border-slate-800 text-[11px] font-semibold">
        <button id="view-raw"     onclick="setLayout('raw')"     class="px-2 py-1 rounded text-slate-400 hover:text-white">Raw</button>
        <button id="view-split"   onclick="setLayout('split')"   class="px-2 py-1 rounded bg-slate-800 text-white font-semibold shadow-2xs">Split</button>
        <button id="view-preview" onclick="setLayout('preview')" class="px-2 py-1 rounded text-slate-400 hover:text-white">Preview</button>
      </div>
      <div class="h-4 w-px bg-slate-800 hidden sm:block"></div>
      <!-- Active doc title -->
      <div class="flex items-center gap-2 min-w-0">
        <div class="flex items-center gap-1.5 font-mono text-xs font-semibold text-slate-200 hover:bg-slate-800/80 px-2 py-1 rounded-md cursor-pointer max-w-[200px] truncate" onclick="startRenameDoc()">
          <i data-lucide="file-text" class="size-3.5 text-brand-400 shrink-0"></i>
          <span id="header-doc-title">—</span>
        </div>
        <div class="hidden lg:flex items-center gap-1 text-[11px] text-slate-400">
          <i data-lucide="cloud-check" class="size-3.5 text-emerald-400" id="sync-icon"></i>
          <span id="sync-status-text">—</span>
        </div>
      </div>
    </div>
    <div class="flex items-center gap-2">
      <button onclick="toggleTheme()" class="p-1.5 rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:text-white transition-all">
        <i data-lucide="sun" class="size-3.5 text-amber-400"></i>
      </button>
      <div class="relative">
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
  <div class="flex-1 flex overflow-hidden">

    <!-- LEFT SIDEBAR -->
    <aside id="doc-sidebar" class="w-64 border-r border-slate-800 bg-slate-900/60 flex flex-col shrink-0 text-xs select-none">
      <div class="p-3 border-b border-slate-800">
        <button onclick="createNewDoc()" class="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold flex items-center justify-center gap-2 transition-all border border-slate-700/60">
          <i data-lucide="plus" class="size-4 text-brand-400"></i>
          <span>New Document (.md)</span>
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
          <span id="char-count" class="font-mono text-[11px]">0 words • 0 chars</span>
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
        <div id="md-preview-content" class="flex-1 overflow-y-auto p-6 sm:p-8 custom-scrollbar md-preview text-sm leading-relaxed max-w-3xl"></div>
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

  <script type="module">
    import { EditorState } from '@codemirror/state';
    import { EditorView, keymap, lineNumbers, highlightActiveLine } from '@codemirror/view';
    import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
    import { markdown, markdownLanguage } from '@codemirror/lang-markdown';
    import { syntaxHighlighting, defaultHighlightStyle } from '@codemirror/language';
    import { oneDark } from '@codemirror/theme-one-dark';

    // ── State ──────────────────────────────────────────────────────────────────
    let activeDocId = null;
    let allDocs = { own: [], shared: [] };
    let saveTimer = null;

    // ── CodeMirror Setup ───────────────────────────────────────────────────────
    const updateListener = EditorView.updateListener.of((update) => {
      if (update.docChanged) {
        const text = view.state.doc.toString();
        renderPreview(text);
        updateWordCount(text);
        scheduleAutosave();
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
          syntaxHighlighting(defaultHighlightStyle),
          oneDark,
          keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
          updateListener,
          EditorView.lineWrapping,
        ],
      }),
      parent: document.getElementById('cm-editor'),
    });

    // ── Markdown Preview (lightweight renderer) ────────────────────────────────
    function escapeHtml(s) {
      return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    }
    function renderPreview(md) {
      const el = document.getElementById('md-preview-content');
      if (!el) return;
      // Extract fenced code blocks first
      const blocks = [];
      const safe = md.replace(/\`\`\`([\w]*)\n?([\s\S]*?)\`\`\`/g, (_, lang, code) => {
        blocks.push('<pre><code>' + escapeHtml(code) + '<\/code><\/pre>');
        return '@@CODEBLOCK_' + (blocks.length - 1) + '@@';
      });
      let html = escapeHtml(safe)
        .replace(/^######\s+(.+)$/gm,'<h6>$1<\/h6>')
        .replace(/^#####\s+(.+)$/gm,'<h5>$1<\/h5>')
        .replace(/^####\s+(.+)$/gm,'<h4>$1<\/h4>')
        .replace(/^###\s+(.+)$/gm,'<h3>$1<\/h3>')
        .replace(/^##\s+(.+)$/gm,'<h2>$1<\/h2>')
        .replace(/^#\s+(.+)$/gm,'<h1>$1<\/h1>')
        .replace(/\*\*(.+?)\*\*/g,'<strong>$1<\/strong>')
        .replace(/\*(.+?)\*/g,'<em>$1<\/em>')
        .replace(/\`([^\`]+)\`/g,'<code>$1<\/code>')
        .replace(/^---$/gm,'<hr>')
        .replace(/^\s*[-*+]\s+(.+)$/gm,'<li>$1<\/li>')
        .replace(/(<li>[\s\S]*?<\/li>\n?)+/g, m => '<ul>' + m + '<\/ul>')
        .replace(/^\d+\.\s+(.+)$/gm,'<li>$1<\/li>')
        .replace(/^&gt;\s+(.+)$/gm,'<blockquote>$1<\/blockquote>')
        .replace(/\[([^\]]+)\]\(([^)]+)\)/g,'<a href="$2" target="_blank">$1<\/a>')
        .replace(/\n\n+/g,'<\/p><p>')
        .replace(/\n/g,'<br>');
      // Restore code blocks (unescaped)
      html = html.replace(/@@CODEBLOCK_(\d+)@@/g, (_, i) => blocks[parseInt(i)]);
      el.innerHTML = '<p>' + html + '<\/p>';
    }

    function updateWordCount(text) {
      const words = text.trim() === '' ? 0 : text.trim().split(/\s+/).length;
      const el = document.getElementById('char-count');
      if (el) el.textContent = words + ' words \u2022 ' + text.length + ' chars';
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

    function scheduleAutosave() {
      if (!activeDocId) return;
      setSyncStatus('Unsaved');
      clearTimeout(saveTimer);
      saveTimer = setTimeout(saveDoc, 1500);
    }

    async function saveDoc() {
      if (!activeDocId) return;
      setSyncStatus('Saving...');
      try {
        await fetch('/api/documents/' + activeDocId, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content: view.state.doc.toString() }),
        });
        setSyncStatus('Synced');
      } catch { setSyncStatus('Error'); }
    }

    // ── Document List ──────────────────────────────────────────────────────────
    async function loadDocList() {
      show('sidebar-docs-loading');
      hide('sidebar-docs-list'); hide('sidebar-docs-empty'); hide('sidebar-docs-error');
      try {
        const res = await fetch('/api/documents');
        if (!res.ok) throw new Error();
        allDocs = await res.json();
        renderDocList();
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

    function makeItem(doc, isShared) {
      const isActive = doc.id === activeDocId;
      const div = document.createElement('div');
      div.className = 'flex items-center justify-between px-2.5 py-2 rounded-lg cursor-pointer transition-colors ' +
        (isActive ? 'bg-brand-500/10 border border-brand-500/20 text-brand-300' : 'hover:bg-slate-800 text-slate-300');
      div.onclick = function() { openDoc(doc.id); };
      const iconName = isShared ? 'users' : 'file-text';
      const iconColor = isShared ? 'text-violet-400' : (isActive ? 'text-brand-400' : 'text-slate-400');
      const title = doc.title || 'Untitled';
      const time = relTime(doc.updated_at);
      div.innerHTML = '<div class="flex items-center gap-2 min-w-0">' +
        '<i data-lucide="' + iconName + '" class="size-3.5 ' + iconColor + ' shrink-0"></i>' +
        '<span class="truncate font-medium">' + title + '</span>' +
        '</div>' +
        '<span class="text-[10px] text-slate-500 shrink-0">' + time + '</span>';
      return div;
    }

    // ── Open / Create ──────────────────────────────────────────────────────────
    async function openDoc(id) {
      activeDocId = id;
      setSyncStatus('Loading...');
      try {
        const res = await fetch('/api/documents/' + id);
        if (!res.ok) throw new Error();
        const doc = await res.json();
        view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: doc.content || '' } });
        document.getElementById('header-doc-title').textContent = doc.title || 'Untitled';
        document.title = (doc.title || 'Untitled') + ' — MarkSync';
        renderPreview(doc.content || '');
        updateWordCount(doc.content || '');
        setSyncStatus('Synced');
        renderDocList();
      } catch { setSyncStatus('Error'); showToast('Failed to load document'); }
    }

    window.createNewDoc = async function() {
      try {
        const res = await fetch('/api/documents', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: 'Untitled' }),
        });
        if (!res.ok) throw new Error();
        const doc = await res.json();
        allDocs.own.unshift({ id: doc.id, title: doc.title, updated_at: Math.floor(Date.now()/1000) });
        renderDocList();
        await openDoc(doc.id);
        showToast('New document created');
      } catch { showToast('Failed to create document'); }
    };

    window.startRenameDoc = async function() {
      if (!activeDocId) return;
      const cur = document.getElementById('header-doc-title').textContent;
      const next = prompt('Rename document:', cur);
      if (next && next !== cur) {
        await fetch('/api/documents/' + activeDocId, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: next }),
        });
        document.getElementById('header-doc-title').textContent = next;
        document.title = next + ' — MarkSync';
        const d = allDocs.own.find(x => x.id === activeDocId);
        if (d) d.title = next;
        renderDocList();
        showToast('Renamed');
      }
    };

    // ── Layout ─────────────────────────────────────────────────────────────────
    window.setLayout = function(mode) {
      const editor = document.getElementById('pane-editor');
      const preview = document.getElementById('pane-preview');
      ['view-raw','view-split','view-preview'].forEach(id => {
        const b = document.getElementById(id);
        if (b) b.className = 'px-2 py-1 rounded text-slate-400 hover:text-white';
      });
      const map = { raw: 'view-raw', split: 'view-split', preview: 'view-preview' };
      const active = document.getElementById(map[mode]);
      if (active) active.className = 'px-2 py-1 rounded bg-slate-800 text-white font-semibold shadow-2xs';
      editor.classList.toggle('hidden', mode === 'preview');
      preview.classList.toggle('hidden', mode === 'raw');
    };

    window.toggleSidebar = () => {
      const s = document.getElementById('doc-sidebar');
      s.style.display = s.style.display === 'none' ? '' : 'none';
    };
    window.toggleGoogleMenu = () => document.getElementById('google-menu').classList.toggle('hidden');
    window.toggleTheme = () => document.body.classList.toggle('theme-light');

    // ── Toast ──────────────────────────────────────────────────────────────────
    let toastT;
    window.showToast = function(msg) {
      document.getElementById('toast-msg').textContent = msg;
      show('toast');
      clearTimeout(toastT);
      toastT = setTimeout(() => hide('toast'), 3000);
    };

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
    lucide.createIcons();
    loadDocList();
  <\/script>
</body>
</html>`;
}
