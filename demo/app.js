import { md, esc } from './md.js';

const api = window.bs;
const $app = document.getElementById('app');

const S = {
  settings: null, questions: [], projects: [], detect: {},
  pid: null, project: null, run: { running: false, paused: false }, estimate: null,
  studio: { connected: false, studios: [], selected: null, error: '' },
  step: null, busy: '', toast: null, settingsOpen: false, settingsTab: 'ai', live: {}, models: {},
  cliInstalling: {}, cliLogs: {},
  page: 'project', market: null, marketHistory: [], review: null, media: [], leadMode: 'change', phone: { url: '', qr: '' }, lessons: '',
  blender: { connected: false, launching: false, version: '', exe: '' }, blenderLog: '',
  drafts: { idea: '', pitchExtra: '', feedback: '', tweak: '', reviewUrl: '', playFocus: '', splashExtra: '', liveUrl: '', brain: '', cloudPlace: '', robloxLink: '', robloxNotes: '', robloxKey: '', shortIdea: '', shortExtra: '', accIdent: '', accPass: '', updateToken: '', updateNotes: '', remoteUrl: '', elevenKey: '' },
  account: null, accountBusy: false, accountErr: '', accShowPass: false, workspaceLoaded: false,
  shorts: { list: [], meta: null, id: null, cur: null, prog: null, live: '', form: { format: 'town', length: 60, voice: '', speed: 1.15, music: 'auto' }, previewing: false },
};

// The step bar shows 6 plain steps. The guided interview, pitches and follow-up questions are extra pages
// of step 1 (reached from the Idea page), so they don't crowd the bar.
const STEPS = [
  { id: 'brainstorm', n: '1', label: 'Idea' },
  { id: 'interview', n: '1', label: 'Interview', part: 'brainstorm' },
  { id: 'idea', n: '1', label: 'Pitches', part: 'brainstorm' },
  { id: 'details', n: '1', label: 'Details', part: 'brainstorm' },
  { id: 'blueprint', n: '2', label: 'Plan' },
  { id: 'build', n: '3', label: 'Build' },
  { id: 'launch', n: '4', label: 'Launch' },
  { id: 'live', n: '5', label: 'Live stats' },
  { id: 'tweak', n: '6', label: 'Change it' },
];

const PROVIDERS = [
  {
    id: 'bricksmithAi', name: 'Bricksmith AI', kind: 'key', group: 'included', keyLabel: 'Licence key',
    note: 'Built-in AI included with Starter, Creator, Pro, and Studio plans — zero setup needed.',
    models: ['bricksmith-smart', 'bricksmith-fast'],
  },
  {
    id: 'opencodeCli', name: 'OpenCode CLI', kind: 'cli', group: 'cli',
    note: 'Use any AI model (Claude, OpenAI, Gemini, OpenRouter, GitHub Copilot, Ollama, or free OpenCode Zen models) through OpenCode.',
    installLabel: 'Download & Connect OpenCode',
    loginLabel: 'Connect AI provider (/connect)',
    docsUrl: 'https://opencode.ai',
    steps: [
      'Click <b>Download &amp; Connect OpenCode</b> below to install it automatically.',
      'Click <b>Connect AI provider</b> — a terminal opens. Type <code>/connect</code> and pick your provider.',
      'Return here and click <b>Test connection</b> (or <b>Fetch model list</b> to pick a specific model).',
    ],
    models: [],
  },
  {
    id: 'claudeCli', name: 'Claude subscription (Claude Code)', kind: 'cli', group: 'cli',
    note: 'Runs on your Claude Pro or Max subscription with no per-token API billing.',
    installLabel: 'Download & Connect Claude Code',
    loginLabel: 'Sign in with Claude',
    docsUrl: 'https://claude.com/claude-code',
    steps: [
      'Click <b>Download &amp; Connect Claude Code</b> below to install it automatically.',
      'Click <b>Sign in with Claude</b> and log into your Claude Pro/Max account in the browser.',
      'Click <b>Test connection</b> to confirm it works.',
    ],
    models: ['opus', 'sonnet', 'haiku', 'fable'],
  },
  {
    id: 'codexCli', name: 'ChatGPT subscription (Codex CLI)', kind: 'cli', group: 'cli',
    note: 'Runs on your ChatGPT Plus/Pro subscription through the OpenAI Codex CLI.',
    installLabel: 'Download & Connect Codex',
    loginLabel: 'Sign in with ChatGPT',
    docsUrl: 'https://github.com/openai/codex',
    steps: [
      'Click <b>Download &amp; Connect Codex</b> below (requires Node.js).',
      'Click <b>Sign in with ChatGPT</b> to authorize your ChatGPT plan.',
      'Click <b>Test connection</b> to confirm it works.',
    ],
    models: [],
  },
  {
    id: 'geminiCli', name: 'Google One / Gemini (Antigravity CLI)', kind: 'cli', group: 'cli',
    note: 'Runs on your Google AI Pro/Ultra (or free Google) account through the Antigravity CLI (<code>agy</code>).',
    installLabel: 'Download Antigravity CLI ↗',
    loginLabel: 'Sign in with Google',
    docsUrl: 'https://antigravity.google',
    steps: [
      'Click <b>Download Antigravity CLI</b> to install from <code>antigravity.google</code>.',
      'Click <b>Re-check</b>, then click <b>Sign in with Google</b>.',
      'Leave models blank or click <b>Fetch model list</b>.',
    ],
    models: ['gemini-4-neon-high', 'gemini-4-carbon-medium', 'gemini-3.8-flash-medium'],
  },
  {
    id: 'anthropic', name: 'Anthropic API key', kind: 'key', group: 'api',
    note: 'Pay-as-you-go Claude API with prompt caching to keep costs low.',
    keyUrl: 'https://console.anthropic.com/settings/keys',
    keyHelp: 'Create a key at console.anthropic.com → API Keys, then paste it below.',
    models: ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5', 'claude-fable-5-2'],
  },
  {
    id: 'openai', name: 'OpenAI API key', kind: 'key', group: 'api',
    note: 'Pay-as-you-go OpenAI API (GPT-5, GPT-5-mini, etc.).',
    keyUrl: 'https://platform.openai.com/api-keys',
    keyHelp: 'Create a key at platform.openai.com/api-keys, then paste it below.',
    models: ['gpt-5', 'gpt-5-mini'],
  },
  {
    id: 'gemini', name: 'Google Gemini API key', kind: 'key', group: 'api',
    note: 'Free tier & pay-as-you-go Gemini keys from Google AI Studio.',
    keyUrl: 'https://aistudio.google.com/apikey',
    keyHelp: 'Create a free API key at aistudio.google.com/apikey, then paste it below.',
    models: ['gemini-2.5-pro', 'gemini-2.5-flash'],
  },
  {
    id: 'openrouter', name: 'OpenRouter API key', kind: 'key', group: 'api',
    note: 'One key for 100+ models (Claude, GPT, Gemini, DeepSeek, etc.). Pick tool-capable models.',
    keyUrl: 'https://openrouter.ai/keys',
    keyHelp: 'Create a key at openrouter.ai/keys, then paste it below.',
    models: ['anthropic/claude-opus-4.5', 'anthropic/claude-sonnet-4.5'],
  },
  {
    id: 'localAi', name: 'Local AI (Ollama / LM Studio)', kind: 'local', group: 'local',
    note: 'Run 100% free & private on your own PC/Mac GPU with Ollama, LM Studio, or any OpenAI-compatible local server. Includes automatic tool-call fallback.',
    models: ['qwen2.5-coder:14b', 'qwen2.5-coder:7b', 'qwen3:14b', 'qwen3:8b', 'deepseek-r1:14b', 'llama3.1:8b'],
  },
];

const PROFILES = [
  { id: 'max', name: 'Max quality', text: 'Top model for every agent, extra effort on design, architecture and fixes.' },
  { id: 'balanced', name: 'Balanced', text: 'Top model where it matters; the fast model handles simple boilerplate tasks.' },
  { id: 'saver', name: 'Saver', text: 'Fast model for most building; top model only for planning and hard systems.' },
];

const BRAIN_STARTERS = [
  'Pitch me 5 game ideas that could trend right now',
  'I want a tycoon, but with a twist nobody has done',
  'Help me make a game to play with my friends',
  'What genre has the best chance for a new developer?',
];

// Studio is "ok" if connected, or if Bricksmith is allowed to open it automatically.
function studioOk() { return !!S.studio.selected || !!S.settings?.autoLaunchStudio; }
function studioNotice() {
  if (S.studio.selected) return '';
  if (S.studio.help) return `<div class="notice bad"><b>Roblox Studio needs one thing from you.</b><br>${esc(S.studio.help)}</div>`;
  if (S.settings?.autoLaunchStudio) return '<div class="notice">Roblox Studio is closed. Bricksmith opens it automatically with this game\'s place when agents start.</div>';
  return '<div class="notice bad">Studio is not connected. Open your place in Roblox Studio, or turn on auto-launch in Settings.</div>';
}

const TWEAK_IDEAS = ['Make the first 2 minutes more exciting', 'Add a shop with 6 items', 'Improve the lighting and atmosphere', 'Add sound effects everywhere', 'Make the UI better on phones', 'Add a daily reward'];

// ---------------- helpers ----------------
let renderQueued = false;
function render() {
  if (renderQueued) return;
  renderQueued = true;
  requestAnimationFrame(() => { renderQueued = false; paint(); });
}

// Every scrolling area (page, Settings window, project list, chats…) keeps its place across redraws.
// Redraws happen several times a second while agents work, so anything not restored would jump to the top.
function scrollKey(el, counts) {
  const base = el.id ? '#' + el.id : el.dataset?.scroll ? '@' + el.dataset.scroll : el.tagName + '.' + [...el.classList].sort().join('.');
  const n = counts[base] = (counts[base] || 0) + 1;
  return base + ':' + n;
}
function saveScrolls() {
  const out = {}, counts = {};
  for (const el of document.querySelectorAll('#app *')) {
    const k = scrollKey(el, counts);
    if (el.scrollTop > 0 || el.scrollLeft > 0) out[k] = { top: el.scrollTop, left: el.scrollLeft, atBottom: el.scrollHeight - el.scrollTop - el.clientHeight < 40 };
  }
  return out;
}
function restoreScrolls(saved) {
  const counts = {};
  for (const el of document.querySelectorAll('#app *')) {
    const k = scrollKey(el, counts), v = saved[k];
    if (!v) continue;
    el.scrollTop = v.atBottom && el.dataset?.stick === 'bottom' ? el.scrollHeight : v.top;
    el.scrollLeft = v.left;
  }
}

function paint() {
  const active = document.activeElement;
  const key = active?.dataset?.key;
  const sel = key && 'selectionStart' in active ? [active.selectionStart, active.selectionEnd] : null;
  const feed = document.getElementById('feed');
  const feedAtBottom = feed ? feed.scrollHeight - feed.scrollTop - feed.clientHeight < 40 : true;
  const feedScroll = feed?.scrollTop || 0;
  const scrolls = saveScrolls();

  if (!S.account || (S.account.enforced && !S.account.unlocked)) {
    $app.innerHTML = accountGate() + updatePopup() + (S.toast ? `<div class="toast ${S.toast.err ? 'err' : ''}">${esc(S.toast.text)}</div>` : '');
  } else {
    $app.innerHTML = sidebar() + `<div class="main">${topbar()}${S.project && S.page === 'project' ? stepsBar() : ''}<div class="content" id="content"><div class="wrap">${S.page === 'project' ? limitBanner() : ''}${view()}</div></div></div>`
      + (S.settingsOpen ? settingsModal() : '') + updatePopup() + (S.toast ? `<div class="toast ${S.toast.err ? 'err' : ''}">${esc(S.toast.text)}</div>` : '');
  }

  restoreScrolls(scrolls);
  const f2 = document.getElementById('feed');
  if (f2) f2.scrollTop = feedAtBottom ? f2.scrollHeight : feedScroll;
  if (key) {
    const el = document.querySelector(`[data-key="${CSS.escape(key)}"]`);
    // preventScroll: re-focusing the box you're typing in must not scroll the page to it
    if (el) { el.focus({ preventScroll: true }); if (sel && 'setSelectionRange' in el) try { el.setSelectionRange(sel[0], sel[1]); } catch {} }
  }
}

let toastTimer;
function toast(text, err = false) {
  S.toast = { text, err };
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { S.toast = null; render(); }, err ? 7000 : 3500);
  render();
}

// A small "Copy" button for text the user wrote, so they can paste it again if something fails.
const copyBtn = (text, label = 'Copy') => `<button class="copy-btn" data-act="copyText" data-copy="${esc(text)}" title="Copy what you wrote">${label}</button>`;

async function task(label, fn) {
  if (S.busy) return;
  S.busy = label;
  S.taskActive = true;
  render();
  try { return await fn(); }
  catch (e) { toast(e.message || String(e), true); }
  finally { S.taskActive = false; S.busy = S.job ? S.job.label : ''; render(); }
}

// A step running in the background (design / plan / build now), possibly resumed after a limit or a restart.
// While it runs, S.busy holds its label so every button that would start other work stays locked.
function applyJob(job) {
  S.job = job || null;
  if (job) S.busy = S.busy || job.label;
  else if (!S.taskActive) S.busy = '';
}

const fmtNum = (n) => (n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'k' : String(n || 0));
const answered = (a) => a && ([].concat(a.value || []).length || (a.custom || '').trim());

function stepAvailable(id, p) {
  if (!p) return false;
  switch (id) {
    case 'interview': case 'idea': return true;
    case 'details': return (p.followups || []).length > 0;
    case 'blueprint': return !!p.design;
    case 'build': return !!p.plan && !p.imported;
    case 'launch': case 'live': case 'tweak': return !!p.build?.foundation || !!p.imported;
    case 'brainstorm': return !p.imported;
  }
  return false;
}

function defaultStep(p) {
  if (p.imported) return 'tweak';
  if (p.build?.status === 'done') return 'tweak';
  if (p.plan && p.build?.status && p.build.status !== 'idle') return 'build';
  if (p.design) return 'blueprint';
  if ((p.followups || []).length) return 'details';
  if (Object.keys(p.answers || {}).length >= 4) return 'idea';
  if (Object.keys(p.answers || {}).length) return 'interview';
  return 'brainstorm';
}

// ---------------- data ----------------
async function loadProjects() { S.projects = await api.invoke('projects:list'); }

async function openProject(id) {
  const r = await api.invoke('project:get', id);
  S.page = 'project';
  S.media = [];
  S.pid = id;
  S.project = r.project;
  S.run = r.run;
  S.estimate = r.estimate;
  S.busy = S.taskActive ? S.busy : '';
  applyJob(r.job);
  S.step = defaultStep(r.project);
  S.drafts.idea = r.project.spark?.idea || '';
  render();
}

let saveTimer;
function saveSoon(patch) {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => api.invoke('project:update', S.pid, patch).catch((e) => toast(e.message, true)), 400);
}

// ---------------- layout pieces ----------------
function accountGate() {
  const a = S.account || { status: 'checking', error: '' };
  const errMsg = S.accountErr || a.error || '';
  const head = `<div class="brand" style="padding:0;border:0"><div class="brick"></div><div><div class="brand-name">BRICKSMITH</div><div class="brand-sub">Roblox game workshop</div></div></div>`;

  if (a.friendEdition) {
    if (a.status === 'checking') {
      return `<div class="gate-wrap"><div class="gate-card">${head}<h1 class="gate-title">Checking your Friend Pass…</h1><p class="gate-sub">Verifying this computer.</p></div></div>`;
    }
    if (a.status === 'offline') {
      return `<div class="gate-wrap"><div class="gate-card">${head}<h1 class="gate-title">Internet connection required</h1><p class="gate-sub">${esc(errMsg || 'Connect to the internet to verify your Friend Pass.')}</p><div class="gate-actions"><button class="btn primary" data-act="accRefresh" ${S.accountBusy ? 'disabled' : ''}>${S.accountBusy ? 'Retrying…' : 'Retry'}</button></div></div></div>`;
    }
    return `<div class="gate-wrap"><div class="gate-card">${head}
      <h1 class="gate-title">Bricksmith · Friend Pass</h1>
      <p class="gate-sub">Enter your personal Friend Pass code. It locks permanently to this computer, and you connect your own AI account inside Settings.</p>
      ${errMsg ? `<div class="notice bad">${esc(errMsg)}</div>` : ''}
      <div class="gate-field">
        <label for="acc-ident">Friend Pass code</label>
        <input id="acc-ident" type="text" data-bind="accIdent" data-key="accIdent" value="${esc(S.drafts.accIdent)}" placeholder="BSF-XXXX-XXXX-XXXX" autocomplete="off" />
      </div>
      <div class="gate-actions">
        <button class="btn primary" data-act="accLogin" ${S.accountBusy ? 'disabled' : ''}>${S.accountBusy ? 'Activating…' : 'Activate on this computer'}</button>
      </div>
    </div></div>`;
  }

  if (a.status === 'checking') {
    return `<div class="gate-wrap"><div class="gate-card">${head}<h1 class="gate-title">Checking your subscription…</h1><p class="gate-sub">Verifying your Bricksmith account with bricksmith.dev.</p></div></div>`;
  }

  if (a.status === 'unsubscribed') {
    const u = a.user || {};
    return `<div class="gate-wrap"><div class="gate-card">${head}
      <h1 class="gate-title">Subscription required</h1>
      <p class="gate-sub">Bricksmith requires an active paid plan (Starter, Creator, Pro, or Studio) to use the app.</p>
      <div class="gate-user"><div><b>${esc(u.displayName || u.username || 'Signed in')}</b> ${u.username ? `<span class="muted">@${esc(u.username)}</span>` : ''}</div><div class="muted small">${esc(u.email || '')} · Current plan: <b>Free</b></div></div>
      ${errMsg ? `<div class="notice bad">${esc(errMsg)}</div>` : ''}
      <div class="gate-actions">
        <button class="btn primary" data-act="accOpenSite" data-path="/account.html">Subscribe on bricksmith.dev →</button>
        <button class="btn" data-act="accRefresh" ${S.accountBusy ? 'disabled' : ''}>${S.accountBusy ? 'Checking…' : 'I just subscribed — Refresh'}</button>
      </div>
      <div class="gate-foot"><span>Wrong account?</span><button class="btn tiny ghost" data-act="accLogout">Sign out</button></div>
    </div></div>`;
  }

  if (a.status === 'offline') {
    return `<div class="gate-wrap"><div class="gate-card">${head}
      <h1 class="gate-title">Internet connection required</h1>
      <p class="gate-sub">${esc(errMsg || 'Could not reach bricksmith.dev to verify your subscription.')}</p>
      <div class="gate-actions">
        <button class="btn primary" data-act="accRefresh" ${S.accountBusy ? 'disabled' : ''}>${S.accountBusy ? 'Retrying…' : 'Retry verification'}</button>
        <button class="btn ghost" data-act="accLogout">Sign out</button>
      </div>
    </div></div>`;
  }

  return `<div class="gate-wrap"><div class="gate-card">${head}
    <h1 class="gate-title">Sign in to Bricksmith</h1>
    <p class="gate-sub">Sign in with your <b>bricksmith.dev</b> account. Free accounts work with your own AI key or CLI; paid plans include Bricksmith AI automatically.</p>
    ${errMsg ? `<div class="notice bad">${esc(errMsg)}</div>` : ''}
    <div class="gate-field">
      <label for="acc-ident">Email or username</label>
      <input id="acc-ident" type="text" data-bind="accIdent" data-key="accIdent" value="${esc(S.drafts.accIdent)}" placeholder="you@example.com or username" autocomplete="username" />
    </div>
    <div class="gate-field">
      <label for="acc-pass">Password</label>
      <div class="gate-pw">
        <input id="acc-pass" type="${S.accShowPass ? 'text' : 'password'}" data-bind="accPass" data-key="accPass" value="${esc(S.drafts.accPass)}" placeholder="Your Bricksmith password" autocomplete="current-password" />
        <button type="button" class="btn ghost" data-act="accTogglePass">${S.accShowPass ? 'Hide' : 'Show'}</button>
      </div>
    </div>
    <div class="gate-actions">
      <button type="button" class="btn primary" data-act="accLogin" ${S.accountBusy ? 'disabled' : ''}>${S.accountBusy ? 'Signing in…' : 'Sign in'}</button>
    </div>
    <div class="gate-foot"><span>Need a Bricksmith account?</span><button type="button" class="btn tiny ghost" data-act="accOpenSite" data-path="/account.html">Create free account →</button></div>
  </div></div>`;
}

function sidebar() {
  const items = S.projects.map((p) => `
    <button class="pitem ${p.id === S.pid && S.page === 'project' ? 'on' : ''}" data-act="open" data-id="${esc(p.id)}">
      <div class="pn">${esc(p.name)}</div>
      <div class="pm">${esc(p.genre || 'new')} · ${esc(stageLabel(p.stage))}</div>
    </button>`).join('');
  return `<aside class="side">
    <div class="brand"><div class="brick"></div><div><div class="brand-name">BRICKSMITH</div><div class="brand-sub">Roblox game workshop</div></div></div>
    <div style="padding:10px 10px 0">
      <button class="pitem ${S.page === 'home' ? 'on' : ''}" data-act="page" data-page="home"><div class="pn">Workshop</div><div class="pm">all games · needs you</div></button>
      <button class="pitem ${S.page === 'market' ? 'on' : ''}" data-act="page" data-page="market"><div class="pn">Market</div><div class="pm">live charts · game review</div></button>
      <button class="pitem ${S.page === 'shorts' ? 'on' : ''}" data-act="page" data-page="shorts"><div class="pn">Shorts</div><div class="pm">story videos · TikTok · Reels</div></button>
      <button class="pitem ${S.page === 'remote' ? 'on' : ''}" data-act="page" data-page="remote"><div class="pn">Connect to my PC</div><div class="pm">control Bricksmith on another computer</div></button>
    </div>
    <div class="side-head"><span>Projects</span><span class="row" style="gap:6px"><button class="btn tiny ghost" data-act="importGame" title="Bring in the game open in Studio">Import</button><button class="btn tiny primary" data-act="new">+ New</button></span></div>
    <div class="plist">${items || '<div class="muted small" style="padding:8px 10px">No games yet.</div>'}</div>
    <div class="side-foot">
      ${S.account?.user ? `<div class="side-acc"><div><div class="side-acc-name">@${esc(S.account.user.username)}</div><div class="side-acc-plan">${esc(S.account.plan || 'active')}</div></div><button class="btn tiny ghost" data-act="accLogout">Sign out</button></div>` : ''}
      <button class="btn ghost" data-act="settings">Settings & AI accounts</button>
    </div>
  </aside>`;
}

function stageLabel(s) {
  return { spark: 'interview', blueprint: 'blueprint', build: 'building', tweak: 'built' }[s] || s || '';
}

function topbar() {
  const st = S.studio;
  const studioName = st.studios.find((x) => x.id === st.selected)?.name || '';
  const sDot = st.connected && st.selected ? 'ok' : st.connected ? 'warn' : 'bad';
  const sText = st.connected && st.selected ? `Studio · ${esc(studioName).slice(0, 34)}` : st.connected ? 'Studio · no place open' : 'Studio offline';
  const prov = S.settings?.providers?.[S.settings.activeProvider];
  const pDot = providerReady(S.settings?.activeProvider) ? 'ok' : 'bad';
  const u = S.project?.usage?.total;
  const usage = u ? `<span class="pill" title="${esc(usageTitle())}"><span class="mono">${fmtNum((u.input || 0) + (u.output || 0) + (u.cacheRead || 0) + (u.cacheWrite || 0))} tok</span>${u.cost ? `<span class="muted">· $${u.cost.toFixed(2)}${u.subscription ? ' eq' : ''}</span>` : ''}</span>` : '';
  const studioSelect = st.studios.length > 1 ? `<select class="input" style="width:auto;padding:5px 8px" data-act-change="studioSelect">${st.studios.map((x) => `<option value="${esc(x.id)}" ${x.id === st.selected ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>` : '';
  const upInfo = S.update && !S.update.isSource && ['available', 'ready', 'needs-installer'].includes(S.update.status) ? (S.update.ready || S.update.available) : null;
  const updatePill = upInfo ? `<span class="pill" style="border-color:var(--accent);color:var(--accent)" data-act="updateInstall" title="Click to install Bricksmith ${esc(upInfo.version)}"><span class="dot warn"></span>Install Update v${esc(upInfo.version)}</span>` : '';
  return `<header class="top">
    <div class="title">${esc(S.page === 'shorts' ? 'Shorts' : S.page === 'market' ? 'Market' : S.page === 'home' ? 'Workshop' : S.project?.name || 'Bricksmith')}</div>
    ${updatePill}
    ${usage}
    <span class="pill" data-act="studioLaunch" title="${esc(st.selected ? 'Connected. Click to reconnect' : 'Click to open Roblox Studio with this game and connect')}"><span class="dot ${sDot}"></span>${sText}</span>${studioSelect}
    ${aiPill(prov, pDot)}
    <span class="pill" data-act="toolsToggle" title="Blender, 3D models and this game's notes">Tools ▾</span>
  </header>${S.vaultHelp && S.page === 'project' ? vaultHelpBox() : ''}${S.aiOpen && S.project && S.page === 'project' ? projectAiPanel() : ''}${S.toolsOpen ? toolsPanel() : ''}`;
}

// The AI pill shows what THIS game uses. On a project it opens the per-game AI panel; elsewhere, Settings.
function aiPill(prov, pDot) {
  const ai = S.page === 'project' ? S.project?.ai : null;
  const id = ai?.provider || S.settings?.activeProvider;
  const p = S.settings?.providers?.[id];
  const model = (ai?.provider === id && ai?.smartModel) || p?.smartModel || 'default';
  const own = ai && (ai.provider || ai.profile);
  return `<span class="pill ${own ? 'own-ai' : ''}" data-act="${S.page === 'project' && S.project ? 'aiToggle' : 'settings'}" title="${S.page === 'project' ? 'AI for this game: click to change' : 'AI accounts'}"><span class="dot ${providerReady(id) ? 'ok' : 'bad'}"></span>${esc(p?.label || 'No AI')} · ${esc(model)}${ai?.profile ? ' · ' + esc(ai.profile) : ''}${own ? ' · this game' : ''}</span>`;
}

// Blender, 3D import and the notes vault live here instead of crowding the top bar.
function toolsPanel() {
  const st = S.studio;
  const vault = S.page === 'project' && S.project && S.settings?.vault?.enabled !== false;
  const b = S.blender;
  const tool = (act, name, desc) => `<button class="tool-row" data-act="${act}"><b>${name}</b><span class="muted small">${desc}</span></button>`;
  return `<div class="ai-panel tools-panel">
    <div class="row"><b class="grow">Tools</b><button class="btn tiny ghost" data-act="toolsToggle">Close</button></div>
    ${tool('blenderLaunch', `<span class="dot ${b.connected ? 'ok' : b.launching ? 'warn' : 'bad'}"></span>${b.connected ? 'Blender ' + esc(b.version) + ' connected' : b.launching ? 'Blender starting…' : 'Open Blender'}`, 'Optional. Agents use it for better 3D models.')}
    ${tool('imageTo3D', 'Picture → 3D model', st.selected ? 'Pick a PNG or JPG and get a model in Studio.' : 'Open Roblox Studio first.')}
    ${tool('import3DFile', 'Import a 3D file', st.selected ? '.fbx, .obj, .glb or .blend into Studio.' : 'Open Roblox Studio first.')}
    ${vault ? tool('vaultOpen', 'Game notes (Obsidian)', 'Design, plan, scripts and playtests as linked notes.') : ''}
  </div>`;
}

function projectAiPanel() {
  const s = S.settings || {}, ai = S.project.ai || {};
  const hideBsAi = S.account?.friendEdition || (S.account?.enforced && S.account?.entitlements?.bricksmithAi === false);
  const opts = Object.entries(s.providers || {}).filter(([id]) => !(hideBsAi && id === 'bricksmithAi')).map(([id, p]) => `<option value="${esc(id)}" ${ai.provider === id ? 'selected' : ''}>${esc(p.label)}${providerReady(id) ? '' : ' (not set up)'}</option>`).join('');
  const cur = s.providers?.[ai.provider || s.activeProvider] || {};
  return `<div class="ai-panel">
    <div class="row"><b class="grow">AI for this game</b><button class="btn tiny ghost" data-act="aiToggle">Close</button></div>
    <p class="muted small">Each game can use its own AI. Leave a box on "App default" to use what's set in Settings.</p>
    <div class="field"><label>Account</label><select class="input" data-act-change="aiProvider"><option value="">App default (${esc(s.providers?.[s.activeProvider]?.label || '')})</option>${opts}</select></div>
    <div class="field"><label>Quality</label><select class="input" data-act-change="aiProfile">${[['', `App default (${s.profile || 'balanced'})`], ['max', 'Max quality'], ['balanced', 'Balanced'], ['saver', 'Usage saver']].map(([v, l]) => `<option value="${v}" ${(ai.profile || '') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    ${ai.provider ? `<div class="grid2"><div class="field"><label>Strong model</label><input class="input" data-act-change="aiSmart" value="${esc(ai.smartModel || '')}" placeholder="${esc(cur.smartModel || 'default')}"/></div>
      <div class="field"><label>Fast model</label><input class="input" data-act-change="aiFast" value="${esc(ai.fastModel || '')}" placeholder="${esc(cur.fastModel || 'default')}"/></div></div>` : ''}
    <p class="muted small">Takes effect from the next agent that starts. Agents already working finish with their current AI.</p>
  </div>`;
}

function usageTitle() {
  const by = S.project?.usage?.byRole || {};
  return Object.entries(by).map(([r, u]) => `${r}: ${fmtNum((u.input || 0) + (u.output || 0) + (u.cacheRead || 0) + (u.cacheWrite || 0))} tokens (${fmtNum(u.cacheRead || 0)} cached)${u.cost ? ' $' + u.cost.toFixed(3) : ''}`).join('\n') || 'No AI calls yet';
}

function providerReady(id) {
  const p = S.settings?.providers?.[id];
  if (!p) return false;
  if (id === 'claudeCli') return !!S.detect.claude;
  if (id === 'codexCli') return !!S.detect.codex;
  if (id === 'geminiCli') return !!S.detect.gemini;
  if (id === 'opencodeCli') return !!S.detect.opencode;
  if (id === 'localAi') return !!(S.detect.local?.ok || p.baseUrl);
  return !!p.hasKey;
}

function stepsBar() {
  const p = S.project;
  const cur = STEPS.find((x) => x.id === S.step);
  const curId = cur?.part || S.step;
  const shown = STEPS.filter((s) => !s.part);
  const idx = shown.findIndex((x) => x.id === curId);
  return `<nav class="steps">${shown.map((s, me) => {
    const label = s.id === curId && cur?.part ? `${s.label} · ${cur.label}` : s.label;
    return `<button class="step ${s.id === curId ? 'on' : me < idx ? 'done' : ''}" data-act="step" data-step="${s.id}" ${stepAvailable(s.id, p) ? '' : 'disabled'}><b>${s.n}</b>${label}</button>`;
  }).join('')}<span class="steps-hint">${stepHint(curId, p)}</span></nav>`;
}

// One short line telling the creator what to do on this step.
function stepHint(id, p) {
  switch (id) {
    case 'brainstorm': return p?.design ? 'Idea is set. Next: Plan.' : 'Chat about your game, then press Build now.';
    case 'blueprint': return p?.plan ? 'Check the plan, then press Approve & build.' : 'The designer is writing the plan.';
    case 'build': return p?.build?.status === 'done' ? 'Done. Press Play in Studio to try it.' : 'Agents are building in Roblox Studio.';
    case 'launch': return 'Icon, thumbnails, shop and promo clips.';
    case 'live': return 'Numbers from your published game.';
    case 'tweak': return 'Ask a question or ask for a change.';
  }
  return '';
}

function busyBar() {
  return S.busy ? busyBox(S.busy) : '';
}

function busyBox(label) {
  const pct = S.live[S.pid]?.progress?.pct;
  return `<div class="busy-wrap"><div class="busy">${pct != null ? `<div class="pct">${pct}%</div>` : ''}<div class="hazard live"><i style="width:${livePct()}%"></i></div><div><b>${esc(label)}</b><div class="muted small">${esc(liveLine())}${liveClock()}</div></div></div>${liveFeed()}</div>`;
}

function liveLine() {
  const l = S.live[S.pid];
  if (!l) return '';
  return `${l.label || ''} · ${l.model || ''}`;
}

// Ticks every second on its own (see the interval below), so the screen never looks frozen.
function liveClock() {
  const l = S.live[S.pid];
  if (!l?.startedAt) return '';
  const g = l.progress;
  const left = g?.etaSecs != null ? (g.etaSecs >= 90 ? ` · ~${Math.round(g.etaSecs / 60)} min left` : g.etaSecs > 10 ? ' · under 2 min left' : ' · almost done') : '';
  return ` · <span class="tick" data-since="${l.startedAt}">${fmtSecs(Math.round((Date.now() - l.startedAt) / 1000))}</span>${left}`;
}
setInterval(() => {
  for (const el of document.querySelectorAll('.tick')) el.textContent = fmtSecs(Math.round((Date.now() - Number(el.dataset.since)) / 1000));
}, 1000);

// Usage limit reached / interrupted work waiting to resume: says when it carries on, with a live countdown.
function limitBanner() {
  const p = S.project;
  if (!p) return '';
  const until = p.limit?.until || p.resuming?.at || 0;
  const waitingBuild = p.build?.status === 'waiting';
  if (!(until > Date.now()) && !p.resuming && !waitingBuild) return '';
  const what = p.resuming?.label?.replace(/…$/, '') || (waitingBuild || S.run.running ? 'the build' : S.job?.label?.replace(/…$/, '') || 'the current step');
  const when = until > Date.now() ? new Date(until).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' }) : 'in a moment';
  return `<div class="limit-banner">
    <div class="lb-icon">⏸</div>
    <div class="grow"><b>${until > Date.now() ? esc(p.limit?.message || 'Usage limit reached.') : 'Picking up where it stopped.'}</b>
      <div class="small">Bricksmith carries on with <b>${esc(what)}</b> automatically ${until > Date.now() ? `at <b>${esc(when)}</b> (<span class="countdown" data-until="${until}">${fmtLeft(until)}</span>)` : 'in a moment'}. Keep the app open, or close it and reopen any time: nothing is left half done.</div></div>
    <button class="btn" data-act="cancelJob">Cancel</button>
  </div>`;
}
function fmtLeft(until) {
  const s = Math.max(0, Math.round((until - Date.now()) / 1000));
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  return d ? `in ${d}d ${h}h` : h ? `in ${h}h ${m}m` : m ? `in ${m}m ${s % 60}s` : `in ${s}s`;
}
setInterval(() => {
  for (const el of document.querySelectorAll('.countdown')) el.textContent = fmtLeft(Number(el.dataset.until));
}, 1000);

function fmtSecs(s) { return s >= 60 ? `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s` : `${s}s`; }
function livePct() { const p = S.live[S.pid]?.progress?.pct; return p != null ? p : 100; }

// What the AI is actually saying right now: its thinking, then the answer as it's written.
function liveFeed() {
  const l = S.live[S.pid], g = l?.progress;
  if (!g?.tail) {
    if (!l?.startedAt) return '';
    const n = g?.thinkingWords || 0;
    const msg = n
      ? `Thinking it through: about <b class="count">${n.toLocaleString()}</b> words of reasoning so far, and counting. The AI keeps its reasoning private, so the words themselves aren't shown; the moment it starts writing, you'll see the text here.`
      : `Getting started: reading the design and working out its approach. A live count of its reasoning appears here within a few seconds, then the text once it starts writing.`;
    return `<div class="saying"><div class="saying-head">Its thinking</div><div class="saying-body"><div class="muted">${msg}<span class="caret"></span></div></div></div>`;
  }
  const head = g.phase === 'thinking' ? 'Its thinking' : 'What it’s writing';
  return `<div class="saying"><div class="saying-head">${head}</div><div class="saying-body"><div>${esc(g.tail.trimStart())}<span class="caret"></span></div></div></div>`;
}

// ---------------- views ----------------
function view() {
  if (S.page === 'shorts') return shortsView();
  if (S.page === 'market') return marketView();
  if (S.page === 'remote') return remoteView();
  if (S.page === 'home' || !S.project) return S.projects.length ? dashboardView() : home();
  switch (S.step) {
    case 'brainstorm': return brainstormView();
    case 'interview': return interviewView();
    case 'idea': return ideaView();
    case 'details': return detailsView();
    case 'blueprint': return blueprintView();
    case 'build': return buildView();
    case 'launch': return launchView();
    case 'live': return liveView();
    case 'tweak': return tweakView();
  }
  return '';
}

// ---------- workshop dashboard ----------
function needsYou(p) {
  if (p.stage === 'blueprint') return 'Blueprint waiting for your approval';
  if (p.stage === 'build') return 'Building or paused: check progress';
  if (p.stage === 'tweak') return 'Built: playtest it, make the launch kit';
  return 'Interview in progress';
}

function dashboardView() {
  return `<div class="tag">Workshop</div><div class="h1">Your games</div>
    <p class="lead">Everything the agents are doing, and what's waiting on you.</p>
    <div class="row" style="margin-bottom:16px"><button class="btn primary" data-act="new">+ New game</button><button class="btn" data-act="importGame">Import the game open in Studio</button><button class="btn ghost" data-act="page" data-page="market">See what's trending</button></div>
    <div class="grid3">${S.projects.map((p) => `
      <div>
        <button class="choice" data-act="open" data-id="${esc(p.id)}">
          <div class="tag">${esc(p.genre || 'game')} · ${esc(stageLabel(p.stage))}</div>
          <div class="ct">${esc(p.name)}</div>
          <p><b>Needs you:</b> ${esc(needsYou(p))}</p>
          <p class="mono small">updated ${p.updatedAt ? new Date(p.updatedAt).toLocaleString() : ''}</p>
        </button>
        <div class="row" style="margin-top:6px;justify-content:flex-end"><button class="btn tiny ghost danger" data-act="deleteProject" data-id="${esc(p.id)}" data-name="${esc(p.name)}">Delete</button></div>
      </div>`).join('')}</div>`;
}

// ---------- market ----------
function bar(v, max) { return `<div class="hazard" style="height:9px;width:160px"><i style="width:${max ? Math.max(2, Math.round((v / max) * 100)) : 0}%"></i></div>`; }

function spark(values, w = 220, h = 46, color = 'var(--accent)') {
  const v = values.filter((x) => Number.isFinite(x));
  if (v.length < 2) return '<span class="muted small">Not enough history yet: it builds up as you refresh over time.</span>';
  const min = Math.min(...v), max = Math.max(...v), span = max - min || 1;
  const pts = v.map((x, i) => `${(i / (v.length - 1)) * (w - 4) + 2},${h - 3 - ((x - min) / span) * (h - 6)}`).join(' ');
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="display:block;background:var(--bg-deep);border:2px solid var(--edge)"><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2.5"/></svg>`;
}

function gameRows(list, n) {
  return `<div class="md"><table><thead><tr><th>Game</th><th>Playing</th><th>Like %</th><th>Genre</th></tr></thead><tbody>${(list || []).slice(0, n).map((g) => `<tr><td>${esc(g.name)}</td><td class="mono">${fmtNum(g.players)}</td><td class="mono">${g.approval ?? '–'}</td><td>${esc(g.genre)}</td></tr>`).join('')}</tbody></table></div>`;
}

// ---------- shorts (standalone story videos) ----------
const SHORT_STAGES = [['script', 'Story'], ['voice', 'Voice'], ['film', 'Scenes'], ['video', 'Video']];
function shortStep(c) {
  if (!c?.script) return 0;
  if (c.video) return 4;
  const n = c.script.lines.length;
  const shots = (c.shotUrls || []).filter(Boolean).length;
  const voiced = (c.audio || []).filter(Boolean).length;
  return shots >= n ? 3 : voiced >= n ? 2 : 1;
}

function shortsView() {
  const Z = S.shorts;
  if (Z.id && Z.cur) return shortDetail(Z.cur);
  const f = Z.form, meta = Z.meta || { voices: [], lengths: {} };
  const seg = (key, opts) => `<div class="seg">${opts.map(([v, l]) => `<button class="${String(f[key]) === String(v) ? 'on' : ''}" data-act="shortForm" data-k="${key}" data-v="${esc(String(v))}">${esc(l)}</button>`).join('')}</div>`;
  const cards = Z.list.map((x) => `<button class="short-card" data-act="shortOpen" data-id="${esc(x.id)}">
      <div class="short-thumb">${x.thumb ? `<img src="${esc(x.thumb)}"/>` : '<span>🎬</span>'}</div>
      <div class="short-meta"><b>${esc(x.title)}</b><span class="muted small">${x.job ? esc(x.job) : x.secs ? `${Math.round(x.secs)}s video` : x.stage === 'script' ? 'story written' : esc(x.stage || '')} · ${new Date(x.updatedAt).toLocaleDateString()}</span></div></button>`).join('');
  return `<div class="tag">Shorts · story videos</div>
    <div class="row"><div class="h1 grow">Make a story Short.</div><button class="btn ghost" data-act="shortsFolder">Open videos folder</button></div>
    <p class="lead">Standalone Roblox story videos for TikTok, YouTube Shorts and Reels, in the "In this town…" style. Separate from your games. Your AI writes the story, a free voice that runs on this PC narrates it, Roblox avatars act it out in animated scenes recorded in a Studio set, and Bricksmith edits it with captions and music.</p>
    <div class="slab">
      <div class="h2">New Short</div>
      <div class="field"><label>Idea (optional)</label><textarea class="input" rows="2" data-key="shortIdea" data-bind="shortIdea" placeholder="e.g. a town where your pet can talk for one minute a year. Leave empty and the writer invents a rule.">${esc(S.drafts.shortIdea)}</textarea></div>
      <div class="grid2" style="gap:12px">
        <div class="field"><label>Opening</label>${seg('format', [['town', 'In this town…'], ['world', 'In this world…'], ['auto', 'Either']])}</div>
        <div class="field"><label>Length</label>${seg('length', Object.entries(meta.lengths).map(([k, v]) => [k, v]))}</div>
        <div class="field"><label>Voice</label><div class="row" style="gap:6px"><select class="input grow" data-act-change="shortVoice">${meta.voices.map((v) => `<option value="${esc(v.id)}" ${f.voice === v.id ? 'selected' : ''}>${esc(v.name)} · ${esc(v.note)}</option>`).join('')}</select>
          <select class="input" style="width:auto" data-act-change="shortSpeed">${[1.0, 1.05, 1.1, 1.15, 1.2, 1.25, 1.3, 1.4].map((x) => `<option value="${x}" ${Number(f.speed) === x ? 'selected' : ''}>${x}×</option>`).join('')}</select>
          <button class="btn tiny" data-act="shortPreview" ${Z.previewing ? 'disabled' : ''}>${Z.previewing ? 'Loading…' : '▶ Preview'}</button></div>
          ${Z.previewing && !String(f.voice).startsWith('el_') ? '<p class="muted small" style="margin:4px 0 0">The first time, the free voice model downloads (a few hundred MB, once).</p>' : ''}
          ${String(f.voice).startsWith('el_') || !meta.hasElevenKey ? `<div class="row small" style="gap:6px;margin-top:6px;align-items:center">${meta.hasElevenKey
            ? `<span class="muted grow">Adam uses your ElevenLabs key ✓ (your ElevenLabs credits pay for the voice)</span><button class="btn tiny ghost" data-act="shortElevenTest">Check key</button><button class="btn tiny ghost" data-act="shortElevenClear">Remove key</button>`
            : `<span class="muted">Want the classic Roblox story voice (Adam)? Add your ElevenLabs API key:</span><input class="input small grow" type="password" data-key="elevenKey" data-bind="elevenKey" placeholder="ElevenLabs API key" value="${esc(S.drafts.elevenKey || '')}"/><button class="btn tiny" data-act="shortElevenSave">Save</button>`}</div>` : ''}</div>
        <div class="field"><label>Music</label>${seg('music', [['auto', 'Auto (matches the mood)'], ['off', 'Off'], ['file', f.musicFile ? 'My file ✓' : 'My own file…']])}</div>
      </div>
      <div class="row" style="justify-content:flex-end;margin-top:6px"><button class="btn primary" data-act="shortNew">Write the story</button></div>
    </div>
    ${cards ? `<div class="h2" style="margin-top:18px">Your Shorts</div><div class="short-grid">${cards}</div>` : ''}`;
}

function shortDetail(c) {
  const Z = S.shorts;
  const step = shortStep(c);
  const busy = !!c.job;
  const lines = c.script?.lines || [];
  const stepper = `<div class="short-steps">${SHORT_STAGES.map(([, l], i) => `<span class="${i < step ? 'done' : i === step ? 'now' : ''}">${i + 1}. ${l}</span>`).join('')}</div>`;
  const prog = busy ? `<div class="busy-wrap"><div class="busy">${Z.prog?.pct != null ? `<div class="pct">${Math.round(Z.prog.pct)}%</div>` : ''}<div class="hazard live"><i style="width:${Math.max(4, Math.min(100, Z.prog?.pct || 0))}%"></i></div><div><b>${esc(c.job)}</b><div class="muted small">${esc(Z.prog?.text || '')}</div>${Z.live ? `<div class="mono small" style="opacity:.75;margin-top:4px">${esc(Z.live.slice(-160))}</div>` : ''}</div></div>
      <div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn danger tiny" data-act="shortCancel">Stop</button></div></div>` : '';
  const script = lines.length ? `<div class="slab">
      <div class="row"><div class="h2 grow">Story</div><span class="tag">${lines.length} lines · ~${lines.reduce((a, l) => a + l.text.split(/\s+/).length, 0)} words · ${esc(c.script.mood || '')}</span></div>
      <p class="muted small" style="margin:0 0 8px">Edit any line before making the video. Changed lines get re-recorded; changed scene notes get re-filmed.</p>
      <div class="short-lines">${lines.map((l, i) => `<div class="short-line">
        <div class="sl-n">${i + 1}<span class="tag">${esc(l.beat)}</span></div>
        <div class="grow">
          <textarea class="input" rows="1" data-short-line="${i}" data-field="text" ${busy ? 'disabled' : ''}>${esc(l.text)}</textarea>
          <input class="input small" data-short-line="${i}" data-field="shot" value="${esc(l.shot)}" title="What we see" ${busy ? 'disabled' : ''}/>
        </div>
        ${c.shotUrls?.[i] ? `<img class="sl-shot" src="${esc(c.shotUrls[i])}"/>` : '<div class="sl-shot empty"></div>'}
      </div>`).join('')}</div>
      <div class="field" style="margin-top:10px"><label>Rewrite with a note (optional)</label><input class="input" data-key="shortExtra" data-bind="shortExtra" value="${esc(S.drafts.shortExtra)}" placeholder="e.g. funnier, a bigger twist, set it at school"/></div>
      <div class="row" style="gap:8px;justify-content:flex-end"><button class="btn" data-act="shortWrite" ${busy ? 'disabled' : ''}>Rewrite</button><button class="btn primary" data-act="shortMake" ${busy ? 'disabled' : ''}>${c.video ? 'Remake video' : 'Make the video'}</button></div>
      <p class="muted small" style="margin:8px 0 0">Making it records the voice, opens a separate "Shorts set" place in Roblox Studio where the director builds the scenes and plans every shot, then Bricksmith records the avatars acting it out (walking, waving, reacting, camera moving) and edits the MP4. Your games aren't touched.</p>
    </div>` : '';
  const video = c.videoUrl ? `<div class="slab short-video">
      <video src="${esc(c.videoUrl)}" controls playsinline></video>
      <div class="grow">
        <div class="h2">${esc(c.script.title)}</div>
        <p class="small">${esc(c.script.caption || '')}</p>
        <p class="mono small">${(c.script.hashtags || []).map((h) => esc(h.startsWith('#') ? h : '#' + h)).join(' ')}</p>
        <p class="muted small">${Math.round(c.video.secs)}s · 1080×1920 MP4 · captions.srt included</p>
        <div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn primary tiny" data-act="shortFolder">Open the video file</button><button class="btn tiny" data-act="shortCopy">Copy caption + hashtags</button></div>
      </div></div>` : '';
  const settings = c.script ? `<div class="slab"><div class="row" style="gap:12px;flex-wrap:wrap;align-items:flex-end">
      <div class="field" style="margin:0"><label>Voice</label><select class="input" data-act-change="shortSetVoice" ${busy ? 'disabled' : ''}>${(Z.meta?.voices || []).map((v) => `<option value="${esc(v.id)}" ${c.opts.voice === v.id ? 'selected' : ''}>${esc(v.name)} · ${esc(v.note)}</option>`).join('')}</select></div>
      <div class="field" style="margin:0"><label>Speed</label><select class="input" data-act-change="shortSetSpeed" ${busy ? 'disabled' : ''}>${[1.0, 1.05, 1.1, 1.15, 1.2, 1.25, 1.3, 1.4].map((x) => `<option value="${x}" ${Number(c.opts.speed) === x ? 'selected' : ''}>${x}×</option>`).join('')}</select></div>
      <div class="field" style="margin:0"><label>Music</label><select class="input" data-act-change="shortSetMusic" ${busy ? 'disabled' : ''}><option value="auto" ${c.opts.music === 'auto' ? 'selected' : ''}>Auto (${esc(c.script.mood || 'mood')})</option><option value="off" ${c.opts.music === 'off' ? 'selected' : ''}>Off</option><option value="file" ${!['auto', 'off'].includes(c.opts.music) ? 'selected' : ''}>My own file…</option></select></div>
      <div class="field" style="margin:0"><label>Picture</label><select class="input" data-act-change="shortSetLayout" ${busy ? 'disabled' : ''}><option value="full" ${c.opts.layout !== 'framed' ? 'selected' : ''}>Full screen</option><option value="framed" ${c.opts.layout === 'framed' ? 'selected' : ''}>Framed (sharper, shows more)</option></select></div>
      <label class="row small"><input type="checkbox" data-act-change="shortSetTitle" ${c.opts.title === true ? 'checked' : ''} ${busy ? 'disabled' : ''}/> Title at the start</label>
      <span class="muted small grow">Changes apply when you press ${c.video ? 'Remake video (scenes are kept)' : 'Make the video'}.</span></div></div>` : '';
  const logs = (c.log || []).slice(-6).reverse().map((l) => `<div class="small ${l.kind === 'error' ? 'bad' : 'muted'}">${new Date(l.t).toLocaleTimeString()} · ${esc(l.text)}</div>`).join('');
  return `<div class="row"><button class="btn ghost tiny" data-act="shortBack">← All Shorts</button><span class="grow"></span><button class="btn ghost tiny" data-act="shortFolder">Open folder</button><button class="btn ghost tiny danger" data-act="shortDelete" ${busy ? 'disabled' : ''}>Delete</button></div>
    <div class="h1" style="margin-top:8px">${esc(c.script?.title || 'Writing your story…')}</div>
    ${c.opts?.idea || c.opts?.lastNote ? `<div class="your-prompt">${c.opts.idea ? `<div class="row"><span class="lbl">Your idea</span><span class="grow small">${esc(c.opts.idea)}</span>${copyBtn(c.opts.idea)}</div>` : ''}${c.opts.lastNote ? `<div class="row"><span class="lbl">Your last note</span><span class="grow small">${esc(c.opts.lastNote)}</span>${copyBtn(c.opts.lastNote)}</div>` : ''}</div>` : ''}
    ${stepper}
    ${c.limit ? `<div class="notice">${esc(c.limit.message || 'Usage limit reached.')} Carrying on by itself at ${new Date(c.limit.until).toLocaleTimeString()}.</div>` : ''}
    ${c.error && !busy ? `<div class="notice bad">${esc(c.error)}</div>` : ''}
    ${prog}${video}${script}${settings}
    ${logs ? `<div class="slab"><div class="lbl">Activity</div>${logs}</div>` : ''}`;
}

function marketView() {
  const m = S.market;
  const r = S.review;
  const genreMax = m ? Math.max(...m.genres.map((g) => g.players)) : 0;
  const histGenres = (name) => S.marketHistory.map((h) => h.genres?.find((g) => g.genre === name)?.players ?? NaN);
  return `<div class="tag">Market · live from Roblox discovery</div>
    <div class="row"><div class="h1 grow">What players are playing right now</div><button class="btn" data-act="marketRefresh">Refresh</button></div>
    <p class="lead">Live charts the idea scout and critic use when pitching and scoring. Snapshots are kept every hour, so trend lines grow the more you use Bricksmith.</p>
    ${busyBar()}
    ${!m ? '<div class="notice">Loading market…</div>' : `
    <div class="cols">
      <div>
        <div class="slab"><div class="h2">Top trending</div>${gameRows(m.sorts['top-trending']?.games, 15)}</div>
        <div class="slab"><div class="h2">Up-and-coming</div>${gameRows(m.sorts['up-and-coming']?.games, 12)}</div>
      </div>
      <div>
        <div class="slab"><div class="h2">Genres by players</div>
          ${m.genres.slice(0, 12).map((g) => `<div class="row" style="margin:7px 0;flex-wrap:nowrap"><span style="width:120px;flex:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(g.genre)}</span>${bar(g.players, genreMax)}<span class="mono small" style="white-space:nowrap">${fmtNum(g.players)} · ${g.trending}▲ ${g.rising}↗</span></div>`).join('')}
          ${S.marketHistory.length > 1 ? `<div class="lbl" style="margin-top:12px">Top genre over time: ${esc(m.genres[0]?.genre || '')}</div>${spark(histGenres(m.genres[0]?.genre))}` : ''}
        </div>
        <div class="slab"><div class="h2">Review any game</div>
          <p class="muted small">Paste a Roblox game link. The critic scores it from public data (concept, store page, sentiment, growth) and lists fixes.</p>
          <div class="row"><input class="input grow" placeholder="https://www.roblox.com/games/…" data-key="reviewUrl" data-bind="reviewUrl" value="${esc(S.drafts.reviewUrl)}"/><button class="btn primary" data-act="reviewGame" ${S.busy ? 'disabled' : ''}>Review</button></div>
          ${r ? reviewCard(r) : ''}
        </div>
        <div class="slab"><div class="h2">Top playing now</div>${gameRows(m.sorts['top-playing-now']?.games, 10)}</div>
      </div>
    </div>`}`;
}

function reviewCard(r) {
  const s = r.stats, v = r.review;
  return `<hr class="sep"/><div class="row">${s.icon ? `<img src="${esc(s.icon)}" width="64" height="64" style="border:2px solid var(--edge)"/>` : ''}<div class="grow"><div class="h2" style="margin:0">${esc(s.name)}</div><div class="mono small muted">${fmtNum(s.playing)} playing · ${fmtNum(s.visits)} visits · ${s.approval ?? '?'}% like</div></div><div class="h1" style="color:var(--accent)">${v.score}</div></div>
    <p>${esc(v.summary)}</p>
    <dl class="kv">${Object.entries(v.scores || {}).map(([k, n]) => `<dt>${esc(k.replace(/_/g, ' '))}</dt><dd>${bar(n, 100)}</dd>`).join('')}</dl>
    <div class="grid2" style="margin-top:10px"><div><div class="lbl">Working</div><ul class="small">${v.wins.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div><div><div class="lbl">Fix next</div><ul class="small">${v.fixes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div></div>`;
}

// ---------- launch kit ----------
// Control the Bricksmith running on another computer (e.g. this Mac controlling the Windows PC that has Studio).
function remoteView() {
  const last = S.drafts.remoteUrl ?? (S.settings?.lastRemote || '');
  return `<div class="tag">Remote</div>
    <div class="h1">Connect to my PC.</div>
    <p class="lead">Control the Bricksmith running on another computer, for example your Windows PC with Roblox Studio, from this one. You see what the AI is writing, approve and build, pause or stop, brainstorm, ask and change.</p>
    <div class="slab">
      <ol class="small" style="line-height:1.8;margin:0 0 12px 18px;padding:0">
        <li>On the other computer, open Bricksmith → <b>Settings & AI accounts</b> → turn on <b>Remote control (MacBook / phone)</b>.</li>
        <li>Press <b>Copy link</b> there and send it to this computer (or scan its code with your phone and AirDrop the link).</li>
        <li>Paste it below. Both computers must be on the same Wi-Fi.</li>
      </ol>
      <div class="row"><input class="input grow" placeholder="http://192.168.1.20:7777/?t=…" data-key="remoteUrl" data-bind="remoteUrl" value="${esc(last)}"/><button class="btn primary" data-act="remoteOpen">Connect</button></div>
      <p class="muted small" style="margin-top:10px">Tip: you can also open the same link in Safari or Chrome, or on your phone, without installing anything.</p>
    </div>
    ${S.phone?.url ? `<div class="slab"><div class="h2">This computer's remote link</div><p class="muted small">To control this computer from another one, open this there:</p><div class="row"><div class="mono small grow" style="word-break:break-all">${esc(S.phone.url)}</div><button class="btn tiny" data-act="copyRemote">Copy link</button></div></div>` : ''}`;
}

// Internet link (any Wi-Fi): status, link, QR and copy button.
function internetLinkBox() {
  const i = S.phone.internet || {};
  if (S.phone.internetUrl) return `<div class="notice" style="border-left-color:var(--ok)"><b>Internet link is on.</b> Works from any Wi-Fi or mobile data. Anyone with this link can control Bricksmith, so keep it private (New link cuts off old ones). The link changes each time Bricksmith restarts.
    <div class="row" style="margin-top:8px"><img src="${S.phone.internetQr}" width="120" height="120" style="border:2px solid var(--edge)"/><div class="mono small grow" style="word-break:break-all">${esc(S.phone.internetUrl)}</div></div>
    <button class="btn tiny" style="margin-top:6px" data-act="copyInternet">Copy internet link</button></div>`;
  const msg = { downloading: 'Getting the connection tool from Cloudflare (one time, about 50 MB)…', starting: 'Connecting to the internet…', error: i.error || 'Something went wrong.' }[i.status] || 'Starting…';
  return `<div class="notice ${i.status === 'error' ? 'bad' : ''}">${esc(msg)}</div>`;
}

const ROBLOX_KEY_STEPS = ['Open the API keys page (button below) → Create API Key. Use your own account, not a group.',
  'Access Permissions: add <b>universe-places</b> → universe-places:write, and <b>universe</b> → universe:publish. Pick this game for both.',
  'Security: add <b>0.0.0.0/0</b> as an accepted IP address, then Save & Generate Key.',
  'Copy the key and paste it here. It is stored encrypted on this computer only.'];

function robloxCard() {
  const p = S.project, r = p.roblox || {}, s = S.settings || {};
  const cloud = p.place?.kind === 'cloud';
  const linked = (r.placeId && r.universeId) || cloud;
  const needsKey = !cloud && !s.hasRobloxKey;
  const busy = S.run.running || S.robloxBusy;
  const hist = (r.history || []).slice(-4).reverse();
  return `<div class="slab roblox">
    <div class="row"><div class="h2 grow">Save & publish to Roblox</div><span class="tag">${linked ? 'linked' : 'not linked yet'}</span></div>
    <p class="muted small" style="margin:0 0 10px"><b>Save</b> puts a new version on Roblox that players don't see yet. <b>Publish</b> makes it live: new servers get it. Agents can do both: say "save it to Roblox" or "publish it" in a change request.</p>
    ${linked
      ? `<div class="row small" style="gap:8px;margin-bottom:10px"><span class="dot ok"></span><span class="grow">Linked to <b>${esc(r.name || (cloud ? 'the place open in Studio' : 'your game'))}</b> <span class="mono">· place ${esc(String(r.placeId || p.place?.placeId || ''))}</span></span>${cloud ? '' : '<button class="btn tiny ghost" data-act="robloxUnlink">Change</button>'}</div>`
      : `<div class="field"><label>Your game on Roblox (one time)</label><div class="row" style="gap:6px"><input class="input grow" placeholder="roblox.com/games/… link, Creator Dashboard link, or place ID" data-key="robloxLink" data-bind="robloxLink" value="${esc(S.drafts.robloxLink)}"/><button class="btn" data-act="robloxLink">Link</button></div>
         <p class="muted small" style="margin:6px 0 0">Brand-new game? In Roblox Studio choose <b>File → Publish to Roblox</b> once to create it (Roblox only lets you create games there), then paste its link here.</p></div>`}
    ${needsKey ? `<details ${linked ? 'open' : ''} style="margin:8px 0"><summary class="small" style="cursor:pointer"><b>Roblox API key</b> (needed once, for every game)</summary>
        <ol class="small" style="margin:8px 0 8px 18px;padding:0">${ROBLOX_KEY_STEPS.map((x) => `<li>${x}</li>`).join('')}</ol>
        <div class="row" style="gap:6px"><input class="input grow" type="password" placeholder="Paste the API key" value="${esc(S.drafts.robloxKey || '')}" data-key="robloxKey" data-bind="robloxKey"/><button class="btn tiny primary" data-act="robloxKeySave">Save key</button><button class="btn tiny" data-act="robloxKeyHelp">Open the API keys page</button></div></details>`
      : !cloud ? `<div class="row small" style="gap:6px;margin-bottom:8px"><span class="muted grow">Roblox API key saved (encrypted).</span><button class="btn tiny ghost" data-act="robloxKeyTest">Check it</button><button class="btn tiny ghost" data-act="robloxKeyClear">Remove</button></div>` : ''}
    <div class="row" style="gap:6px;margin-top:6px"><input class="input grow" placeholder="Version note (optional), e.g. Shop update" data-key="robloxNotes" data-bind="robloxNotes" value="${esc(S.drafts.robloxNotes)}"/>
      <button class="btn" data-act="robloxSave" ${busy || !studioOk() ? 'disabled' : ''}>${S.robloxBusy === 'save' ? 'Saving…' : 'Save to Roblox'}</button>
      <button class="btn primary" data-act="robloxPublish" ${busy || !studioOk() ? 'disabled' : ''}>${S.robloxBusy === 'publish' ? 'Publishing…' : 'Publish to Roblox'}</button></div>
    ${linked ? `<div class="row" style="gap:14px;margin-top:10px;flex-wrap:wrap">
      <label class="row small"><input type="checkbox" data-act-change="robloxAutoSave" ${r.autoSave !== false ? 'checked' : ''}/> Save to Roblox after every build and change</label>
      <label class="row small" title="Off: agents only publish when you ask in a change request. On: agents publish after every finished build and change."><input type="checkbox" data-act-change="robloxAgentsPublish" ${r.agentsPublish ? 'checked' : ''}/> Let agents publish live by themselves</label></div>` : ''}
    ${hist.length ? `<div class="small" style="margin-top:10px">${hist.map((h) => `<div class="row" style="gap:8px"><span class="stamp ${h.kind === 'publish' ? 'run' : 'wait'}">${h.kind === 'publish' ? 'published' : 'saved'}</span><span class="grow">${h.version ? `v${esc(String(h.version))} · ` : ''}${esc(h.notes || '')}</span><span class="muted">${esc(h.by || '')} · ${new Date(h.at).toLocaleString()}</span></div>`).join('')}</div>` : ''}
  </div>`;
}

function launchView() {
  const p = S.project;
  const L = p.launch || {};
  const pt = (L.playtests || [])[0];
  const busy = S.run.running;
  const imgs = S.media.filter((m) => m.kind === 'image');
  const vids = S.media.filter((m) => m.kind === 'video');
  return `<div class="tag">Step 4 · Launch</div>
    <div class="row"><div class="h1 grow">Get it ready for players.</div><button class="btn ghost" data-act="openFolder">Open project folder</button></div>
    <p class="lead">Specialist agents that play, market and monetize your game. Each one is a separate run, so you only spend usage on what you want.</p>
    ${busy ? `<div class="row" style="justify-content:flex-end"><button class="btn danger" data-act="stop">Stop</button></div>${busyBox('Agents are working…')}` : ''}
    ${studioNotice()}
    ${robloxCard()}
    <div class="grid2">
      <div class="slab">
        <div class="row"><div class="h2 grow">Playtester</div><span class="tag">PC · phone · gamepad</span></div>
        <p class="muted small">Actually plays the game in Studio: walks the core loop, clicks the UI, audits layout for phones and gamepads, then plays again as a first-time 10-year-old. Doesn't touch code.</p>
        <input class="input" placeholder="Optional focus: e.g. 'the shop', 'world 2 jumps'" data-key="playFocus" data-bind="playFocus" value="${esc(S.drafts.playFocus)}"/>
        <div class="row" style="margin-top:10px"><button class="btn primary" data-act="playtester" ${busy || !studioOk() ? 'disabled' : ''}>Play my game</button>${pt ? `<button class="btn" data-act="fixPlaytest" ${busy ? 'disabled' : ''}>Fix what it found</button>` : ''}</div>
        ${pt ? `<div class="lbl" style="margin-top:12px">Latest report · ${new Date(pt.at).toLocaleString()}</div><div class="md small" style="white-space:pre-wrap">${esc(pt.report)}</div>` : ''}
      </div>
      <div class="slab">
        <div class="row"><div class="h2 grow">Splash</div><span class="tag">icon · thumbnails · store copy</span></div>
        <p class="muted small">Stages scenes in your map, shoots an icon and 3 thumbnails, and writes the title, description and keywords. With an OpenAI key it also paints a stylized icon.</p>
        <input class="input" placeholder="Optional direction: e.g. 'show the volcano erupting'" data-key="splashExtra" data-bind="splashExtra" value="${esc(S.drafts.splashExtra)}"/>
        <div class="row" style="margin-top:10px"><button class="btn primary" data-act="splash" ${busy || !studioOk() ? 'disabled' : ''}>Make icon & thumbnails</button></div>
        ${L.splash ? `<div class="md small" style="white-space:pre-wrap;margin-top:12px">${esc(L.splash.text)}</div>` : ''}
      </div>
      <div class="slab">
        <div class="row"><div class="h2 grow">Merchant</div><span class="tag">shop · passes · products</span></div>
        <p class="muted small">Designs a fair shop for your game and builds it (UI + secure purchase handling). Optionally creates the game passes and developer products on Roblox through Open Cloud. Your place must be published, with Open Cloud permissions enabled in Studio's Assistant MCP settings.</p>
        <label class="row small"><input type="checkbox" data-act-change="allowCreate" ${S.drafts.allowCreate ? 'checked' : ''}/> Allow creating real products on my Roblox game</label>
        <div class="row" style="margin-top:10px"><button class="btn primary" data-act="merchant" ${busy || !studioOk() ? 'disabled' : ''}>Design the shop</button></div>
        ${L.merchant ? `<div class="md small" style="white-space:pre-wrap;margin-top:12px">${esc(L.merchant.text)}</div>` : ''}
      </div>
      <div class="slab">
        <div class="row"><div class="h2 grow">Promo kit</div><span class="tag">TikTok · Shorts</span></div>
        <p class="muted small">Records gameplay clips in Studio and writes 4 ready-to-post scripts (Game explainer, Story, Sound off, Lyric edit) with hooks, shot lists and captions. Saved as promo-kit.md.</p>
        <div class="row"><button class="btn primary" data-act="promo" ${busy || !studioOk() ? 'disabled' : ''}>Make promo kit</button></div>
        ${L.promo ? `<details style="margin-top:12px"><summary class="muted small" style="cursor:pointer">Show promo kit</summary><div class="md small">${md(L.promo.text)}</div></details>` : ''}
      </div>
    </div>
    <div class="slab"><div class="row"><div class="h2 grow">Media</div><button class="btn tiny" data-act="loadMedia">Refresh</button></div>
      ${imgs.length ? `<div class="grid3">${imgs.map((m) => `<button class="choice" style="padding:8px" data-act="openMedia" data-name="${esc(m.name)}"><img src="${m.dataUrl}" style="width:100%;display:block;border:2px solid var(--edge)"/><div class="mono small" style="margin-top:6px">${esc(m.name)}</div></button>`).join('')}</div>` : '<p class="muted small">Shots and generated images appear here.</p>'}
      ${vids.length ? `<div class="row" style="margin-top:10px">${vids.map((m) => `<button class="btn tiny" data-act="openMedia" data-name="${esc(m.name)}">▶ ${esc(m.name)}</button>`).join('')}</div>` : ''}
    </div>`;
}

// ---------- live ----------
function liveView() {
  const p = S.project;
  const L = p.live || {};
  const s = L.stats;
  const h = L.history || [];
  const att = L.attention;
  const pr = { urgent: 'bad', high: 'warn', medium: 'run', low: 'wait' };
  return `<div class="tag">Step 5 · Live stats</div>
    <div class="row"><div class="h1 grow">How is it doing?</div></div>
    <p class="lead">Live numbers from Roblox for your published game, tracked over time. The Liveops agent turns them into a prioritized list and hands each item to the right agent.</p>
    ${busyBar()}
    <div class="slab"><div class="row"><input class="input grow" placeholder="Your game's Roblox link (blank = the place open in Studio)" data-key="liveUrl" data-bind="liveUrl" value="${esc(S.drafts.liveUrl)}"/><button class="btn" data-act="liveRefresh" ${S.busy ? 'disabled' : ''}>Refresh numbers</button><button class="btn primary" data-act="liveAttention" ${S.busy || S.run.running ? 'disabled' : ''}>What should I fix?</button></div></div>
    ${s ? `<div class="grid3" style="margin-top:16px">
      ${[['Playing now', s.playing, h.map((x) => x.playing)], ['Visits', s.visits, h.map((x) => x.visits)], ['Favorites', s.favorites, h.map((x) => x.favorites)]].map(([k, v, series]) => `<div class="slab"><div class="lbl">${k}</div><div class="h1">${fmtNum(v)}</div>${spark(series)}</div>`).join('')}
    </div>
    <div class="slab"><dl class="kv"><dt>Game</dt><dd>${esc(s.name)}</dd><dt>Approval</dt><dd>${s.approval ?? '?'}% (${fmtNum(s.up)} up / ${fmtNum(s.down)} down)</dd><dt>Fav / visit</dt><dd>${s.visits ? ((100 * s.favorites) / s.visits).toFixed(2) + '%' : '–'}</dd><dt>Last update</dt><dd>${esc(s.updated || '')}</dd></dl></div>` : ''}
    ${att ? `<div class="slab"><div class="h2">Brought to your attention</div><p class="muted">${esc(att.headline)}</p>
      ${att.items.map((it, i) => `<div class="task" style="grid-template-columns:auto 1fr auto"><span class="stamp ${pr[it.priority] || 'wait'}">${esc(it.priority)}</span><div><div class="tt">${esc(it.title)}</div><div class="ti">${esc(it.why)}</div></div>
        ${it.agent !== 'none' ? `<button class="btn tiny ${it.started ? 'ghost' : 'primary'}" data-act="liveAct" data-i="${i}" ${S.run.running ? 'disabled' : ''}>${it.started ? 'Run again' : 'Hand to ' + esc(it.agent === 'change' ? 'Lead dev' : it.agent)}</button>` : '<span class="stamp wait">for you</span>'}</div>`).join('')}</div>` : ''}`;
}

function home() {
  const ready = providerReady(S.settings?.activeProvider);
  return `<div class="empty">
    <div class="brick"></div>
    <div class="tag">Workshop ready</div>
    <div class="h1">Build a Roblox game with an agent crew.</div>
    <p class="lead" style="margin:10px auto 22px">Brainstorm with the AI (or take the guided interview), then press Build now. Bricksmith's designer, architect, builders, 3D artist, playtester and fixer agents build it live in Roblox Studio, opening Studio and Blender for you, and playtest as they go.</p>
    <div class="row" style="justify-content:center">
      <button class="btn primary big" data-act="new">Start a new game</button>
      ${ready ? '' : '<button class="btn big" data-act="settings">Connect an AI account first</button>'}
    </div>
    ${S.studio.connected && S.studio.selected ? '' : `<div class="notice" style="max-width:640px;margin:28px auto 0;text-align:left">Roblox Studio isn't open yet. That's fine: Bricksmith opens it automatically (and Blender, for 3D models) when the agents start building. Keep "Studio as MCP server" enabled in Studio's Assistant settings.</div>`}
  </div>`;
}

function questionCard(q, n, set, store) {
  const a = store[q.id] || {};
  const vals = [].concat(a.value || []);
  const chips = (q.options || []).map((o) => `<button class="chip ${vals.includes(o) ? 'on' : ''}" data-act="chip" data-set="${set}" data-q="${esc(q.id)}" data-v="${esc(o)}" data-multi="${q.multi ? 1 : 0}">${esc(o)}</button>`).join('');
  return `<div class="q ${answered(a) ? 'answered' : ''}">
    <div class="qn">Q${String(n).padStart(2, '0')}${q.multi ? ' · pick any' : ''}</div>
    <div class="qt">${esc(q.q || q.question)}</div>
    <div class="chips">${chips}</div>
    <input class="input" placeholder="Or describe your own…" value="${esc(a.custom || '')}" data-key="c-${set}-${esc(q.id)}" data-bind="custom" data-set="${set}" data-q="${esc(q.id)}" />
  </div>`;
}

function brainstormView() {
  const p = S.project;
  const msgs = p.brainstorm || [];
  const busy = !!S.busy || S.run.running;
  const chat = msgs.map((m) => `<div class="msg ${m.role === 'user' ? 'user' : 'agent'} ${m.error ? 'err' : ''}">${m.role === 'user' ? `${esc(m.text)}${copyBtn(m.text)}` : `<div class="md">${md(m.text)}</div>`}</div>`).join('');
  return `<div class="tag">Step 1 · Idea</div>
    <div class="row"><div class="h1 grow">Brainstorm your game with the AI.</div>
      <button class="btn ghost" data-act="step" data-step="interview">Prefer a guided interview →</button></div>
    <p class="lead">Talk it through like you would with a friend who makes Roblox games. The AI knows what's trending right now. When the plan feels right, press <b>Build now</b>: the designer, architect and builder agents take it from there, opening Roblox Studio automatically.</p>
    <div class="cols">
      <div>
        <div class="chat">${chat || '<div class="muted">Say hi, describe a rough idea, or pick a starter below.</div>'}</div>
        ${busyBar()}
        <div class="slab">
          <textarea class="input" rows="3" placeholder="e.g. I want a game where you run a pizza shop on a volcano…" data-key="brain" data-bind="brain">${esc(S.drafts.brain)}</textarea>
          ${msgs.length ? '' : `<div class="chips" style="margin-top:10px">${BRAIN_STARTERS.map((t) => `<button class="chip" data-act="brainStarter" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div>`}
          <div class="row" style="margin-top:8px"><span class="muted small">Ctrl+Enter to send</span><span class="grow"></span><button class="btn primary" data-act="brainSend" ${busy ? 'disabled' : ''}>Send</button></div>
        </div>
      </div>
      <div>
        <div class="slab" style="border-left:6px solid var(--accent)">
          <div class="h2">Ready?</div>
          <p class="muted small">Build now writes the game design and build plan from this conversation, then starts the agent team in Roblox Studio right away. No extra approval step.</p>
          <button class="btn primary big" style="width:100%;justify-content:center" data-act="buildNow" ${busy || !msgs.length ? 'disabled' : ''}>Build now ▶</button>
          <button class="btn" style="width:100%;justify-content:center;margin-top:10px" data-act="planFirst" ${busy || !msgs.length ? 'disabled' : ''}>Make the plan first (review it)</button>
          ${studioNotice()}
        </div>
        <div class="slab">
          <div class="h2">Tips</div>
          <ul class="small muted" style="padding-left:18px;margin:0;line-height:1.6">
            <li>Ask it to "recap the plan so far" before building.</li>
            <li>Say how big: small prototype, medium, or large. Smaller builds faster and uses less AI.</li>
            <li>Mention devices (phone/PC/console) and whether you want a shop.</li>
          </ul>
        </div>
      </div>
    </div>`;
}

function interviewView() {
  const p = S.project;
  const done = S.questions.filter((q) => answered(p.answers[q.id])).length;
  return `<div class="tag">Step 1 · Idea · Guided interview</div>
    <div class="h1">What are we building?</div>
    <p class="lead">Pick what fits or type your own answer. These answers cost zero AI usage and steer every agent later. Skip anything you don't care about.</p>
    <div class="qgrid">${S.questions.map((q, i) => questionCard(q, i + 1, 'answers', p.answers)).join('')}</div>
    <div class="row" style="margin-top:20px"><span class="muted">${done} of ${S.questions.length} answered</span><span class="grow"></span>
      <button class="btn primary big" data-act="step" data-step="idea" ${done < 2 ? 'disabled' : ''}>Next: the idea →</button></div>`;
}

function ideaView() {
  const p = S.project;
  const pitches = p.spark?.pitches || [];
  const chosen = p.spark?.chosenPitch;
  return `<div class="tag">Step 1 · Idea · Pitches</div>
    <div class="h1">Your idea, or one of ours.</div>
    <p class="lead">Describe your own idea, or have the idea scout pitch five original concepts built from your answers. You can do both: your rough idea becomes inspiration for the pitches.</p>
    <div class="grid2">
      <div class="slab">
        <div class="h2">I have an idea</div>
        <textarea class="input" rows="6" placeholder="e.g. A tycoon where you run a volcano lava factory, and eruptions every 5 minutes destroy unprotected machines…" data-key="idea" data-bind="idea">${esc(S.drafts.idea)}</textarea>
        <div class="row" style="margin-top:10px"><span class="grow"></span><button class="btn primary" data-act="useIdea" ${S.busy ? 'disabled' : ''}>Use my idea →</button></div>
      </div>
      <div class="slab">
        <div class="h2">Pitch me ideas</div>
        <input class="input" placeholder="Optional direction: e.g. 'something with pets', 'funny', 'for my friends'" data-key="pitchExtra" data-bind="pitchExtra" value="${esc(S.drafts.pitchExtra)}" />
        <p class="muted small">One quick call to the scout agent. Pitches are original concepts, not clones.</p>
        <button class="btn" data-act="pitches" ${S.busy ? 'disabled' : ''}>${pitches.length ? 'Pitch 5 more' : 'Pitch 5 ideas'}</button>
      </div>
    </div>
    ${busyBar()}
    ${pitches.length ? `<div class="h2" style="margin-top:24px">Pitches</div><div class="grid3">${pitches.map((x, i) => `
      <button class="choice ${chosen && chosen.title === x.title ? 'on' : ''}" data-act="pickPitch" data-i="${i}" ${S.busy ? 'disabled' : ''}>
        <div class="tag">Pitch ${i + 1}</div>
        <div class="ct">${esc(x.title)}</div>
        <p>${esc(x.hook)}</p>
        <p><b>Loop:</b> ${esc(x.core_loop)}</p>
        <p><b>Twist:</b> ${esc(x.twist)}</p>
        <p><b>Why it works:</b> ${esc(x.why_it_works)}</p>
        <p><b>First version:</b> ${esc(x.scope)}</p>
      </button>`).join('')}</div>
      <div class="row" style="margin-top:18px"><span class="grow"></span><button class="btn primary big" data-act="usePitch" ${chosen && !S.busy ? '' : 'disabled'}>Build on this pitch →</button></div>` : ''}
    ${scoreCard(p)}`;
}

function scoreCard(p) {
  const sc = p.spark?.score;
  const can = (p.spark?.chosenPitch || S.drafts.idea.trim()) && !S.busy;
  return `<div class="slab" style="margin-top:20px">
    <div class="row"><div class="h2 grow">Score my idea</div><button class="btn" data-act="scoreIdea" ${can ? '' : 'disabled'}>${sc ? 'Score again' : 'Score it against the live market'}</button></div>
    <p class="muted small" style="margin:0">The critic compares your idea (or the selected pitch) with what's trending on Roblox right now before you spend anything building it.</p>
    ${sc ? `<div class="row" style="margin-top:12px"><div class="h1" style="color:var(--accent);margin:0">${sc.score}<span class="muted" style="font-size:16px">/100</span></div><div class="grow">${esc(sc.verdict)}</div></div>
      <div class="grid2" style="margin-top:10px">
        <div><div class="lbl">Strengths</div><ul class="small">${sc.strengths.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><div class="lbl">Closest competitors</div><ul class="small">${sc.competitors.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
        <div><div class="lbl">Risks</div><ul class="small">${sc.risks.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><div class="lbl">Raise the score</div><ul class="small">${sc.improvements.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
      </div>` : ''}
  </div>`;
}

function detailsView() {
  const p = S.project;
  return `<div class="tag">Step 1 · Idea · Details</div>
    <div class="h1">A few questions about this game.</div>
    <p class="lead">The producer asked what matters most for <b>${esc(p.spark?.chosenPitch?.title || 'your idea')}</b>. Answer what you like; anything left blank, the designer decides.</p>
    <div class="qgrid">${(p.followups || []).map((q, i) => questionCard({ ...q, q: q.question }, i + 1, 'followupAnswers', p.followupAnswers || {})).join('')}</div>
    ${busyBar()}
    <div class="row" style="margin-top:20px"><span class="grow"></span><button class="btn primary big" data-act="design" ${S.busy ? 'disabled' : ''}>Write the game design →</button></div>`;
}

function blueprintView() {
  const p = S.project;
  const d = p.design;
  const art = d.art || {};
  const est = S.estimate;
  const planHtml = p.plan ? p.plan.milestones.map((m) => `
    <div class="milestone">
      <div class="mhead"><span class="stamp run">M${m.id}</span><span class="mn">${esc(m.name)}</span><span class="muted small grow">${esc(m.goal)}</span></div>
      ${p.plan.tasks.filter((t) => t.milestone === m.id).map(taskRow).join('')}
    </div>`).join('') : '';
  return `<div class="tag">Step 2 · Plan</div>
    <div class="row"><div class="h1 grow">${esc(d.title || p.name)}</div></div>
    <p class="lead">${esc(d.pitch || '')}</p>
    ${busyBar()}
    <div class="cols">
      <div>
        <div class="slab"><div class="row"><div class="h2 grow">Game design</div><span class="tag">design.md</span></div><div class="md">${md(d.gdd_markdown || '')}</div></div>
      </div>
      <div>
        <div class="slab">
          <div class="h2">Art direction</div>
          <div class="swatches">${(art.palette || []).map((c) => `<span style="background:${/^#[0-9a-f]{3,8}$/i.test(c) ? c : '#444'}" title="${esc(c)}"></span>`).join('')}</div>
          <dl class="kv"><dt>Materials</dt><dd>${esc((art.materials || []).join(', '))}</dd><dt>Lighting</dt><dd>${esc(art.lighting || '')}</dd><dt>UI</dt><dd>${esc(art.ui_style || '')}</dd></dl>
        </div>
        <div class="slab">
          <div class="row"><div class="h2 grow">Build plan</div>${p.plan ? '<span class="tag">contracts.md</span>' : ''}</div>
          ${p.plan ? `
            ${est ? `<div class="notice" style="border-left-color:var(--accent)"><b>${est.tasks} builder sessions</b> in ${est.milestones} milestones: ${est.smart} on the top model, ${est.fast} on the fast model${est.extra ? `, plus ${est.extra} review/polish pass${est.extra > 1 ? 'es' : ''}` : ''}. Playtests between milestones cost no AI unless something breaks.</div>` : ''}
            ${planHtml}
            <details><summary class="muted small" style="cursor:pointer">Technical contracts (what every agent follows)</summary><div class="md" style="margin-top:10px">${md(p.plan.contracts_markdown)}</div></details>
          ` : `<p class="muted">The architect turns the design into module contracts and an ordered task list for the builder agents.</p><button class="btn primary" data-act="plan" ${S.busy ? 'disabled' : ''}>Create the build plan</button>`}
        </div>
        <div class="slab">
          <div class="h2">Want changes?</div>
          <textarea class="input" rows="3" placeholder="e.g. Make it 3 worlds instead of 5, add a pet system, remove monetization…" data-key="feedback" data-bind="feedback">${esc(S.drafts.feedback)}</textarea>
          <div class="row" style="margin-top:10px">
            <button class="btn" data-act="reviseDesign" ${S.busy ? 'disabled' : ''}>Revise design</button>
            ${p.plan ? `<button class="btn" data-act="revisePlan" ${S.busy ? 'disabled' : ''}>Revise plan only</button>` : ''}
          </div>
        </div>
        ${p.plan ? `<div class="slab" style="border-left:6px solid var(--accent)">
          <div class="h2">Approve & build</div>
          <p class="muted small">Agents build in Roblox Studio right now. Keep Studio open with the place you want them to build in. Finished tasks are saved, so you can stop and resume.</p>
          ${studioNotice()}
          <button class="btn primary big" data-act="approve" ${S.busy || !studioOk() ? 'disabled' : ''}>Approve & build ▶</button>
        </div>` : ''}
      </div>
    </div>`;
}

function statusStamp(s) {
  return { done: '<span class="stamp ok">done</span>', running: '<span class="stamp run">building</span>', failed: '<span class="stamp bad">failed</span>', pending: '<span class="stamp wait">queued</span>' }[s] || '';
}

function taskRow(t) {
  return `<div class="task ${t.status === 'running' ? 'running' : ''}">
    <div class="tid">${esc(t.id)}</div>
    <div>
      <div class="row" style="gap:7px"><span class="tt">${esc(t.title)}</span><span class="kind ${t.kind}">${t.kind}</span><span class="kind">${t.complexity}</span></div>
      <details><summary>${t.summary ? 'Result & instructions' : 'Instructions'}</summary>
        ${t.summary ? `<div class="ti" style="color:var(--ink)">${esc(t.summary)}</div>` : ''}
        ${t.error && t.status === 'failed' ? `<div class="ti" style="color:var(--bad)">${esc(t.error)}</div>` : ''}
        <div class="ti">${esc(t.instructions)}</div>
        <div class="ti"><b>Files:</b> ${esc((t.files || []).join(', '))}\n<b>Acceptance:</b> ${esc(t.acceptance)}</div>
      </details>
    </div>
    <div class="row" style="gap:6px">${statusStamp(t.status)}${['done', 'failed'].includes(t.status) && !S.run.running ? `<button class="btn tiny ghost" data-act="resetTask" data-id="${esc(t.id)}" title="Queue this task again">redo</button>` : ''}</div>
  </div>`;
}

function feedLines() {
  const log = S.project?.build?.log || [];
  return log.slice(-260).map((e) => {
    switch (e.kind) {
      case 'agent': return `<div class="ln ag">▸ ${esc(e.label)} <span class="tx">${esc(e.text || '')}</span></div>`;
      case 'task': return `<div class="ln ${e.state === 'done' ? 'ok' : 'ag'}">${e.state === 'done' ? '✓ ' + esc(e.id) + ' ' + esc(e.text) : '■ ' + esc(e.text)}</div>`;
      case 'tool': return `<div class="ln tc">  ${esc(e.name)} <span class="tx">${esc(e.detail || '')}</span></div>`;
      case 'tool_error': return `<div class="ln er">  ✗ ${esc(e.name)}: ${esc(e.detail || '')}</div>`;
      case 'playtest': return `<div class="ln ${e.ok ? 'ok' : 'er'}">${esc(e.text)}</div>`;
      case 'error': return `<div class="ln er">! ${esc(e.text)}</div>`;
      default: return `<div class="ln st">${esc(e.text || '')}</div>`;
    }
  }).join('');
}

function buildView() {
  const p = S.project;
  const tasks = p.plan?.tasks || [];
  const done = tasks.filter((t) => t.status === 'done').length;
  const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  const run = S.run;
  const live = S.live[S.pid] || {};
  const st = p.build.status;
  const controls = run.running
    ? `${run.paused ? '<button class="btn primary" data-act="resume">Resume</button>' : '<button class="btn" data-act="pause" title="Pauses after the current agent finishes">Pause</button>'}<button class="btn danger" data-act="stop">Stop</button>`
    : `<button class="btn primary" data-act="approve" ${studioOk() ? '' : 'disabled'}>${st === 'idle' ? 'Start build ▶' : st === 'done' ? 'Run again' : 'Resume build ▶'}</button>`;
  return `<div class="tag">Step 3 · Build</div>
    <div class="row"><div class="h1 grow">${run.running ? (run.paused ? 'Paused' : 'Building…') : st === 'done' ? 'Built.' : st === 'error' ? 'Build hit a problem' : st === 'stopped' ? 'Stopped' : 'Ready to build'}</div>${controls}</div>
    ${p.build.error && !run.running ? `<div class="notice bad">${esc(p.build.error)}</div>` : ''}
    <div class="row" style="margin:6px 0 18px"><div class="hazard grow ${run.running && !run.paused ? 'live' : ''}"><i style="width:${pct}%"></i></div><span class="mono small">${done}/${tasks.length} tasks</span></div>
    <div class="cols">
      <div class="slab">
        <div class="row"><div class="h2 grow">Agent feed</div><span class="tag">${esc(live.label || '')}${live.model ? ' · ' + esc(live.model) : ''}</span></div>
        <div class="feed" id="feed">${feedLines() || '<div class="ln tx">Waiting to start.</div>'}</div>
        ${run.running && live.progress?.tail ? `<div class="saying-top">${liveFeed()}</div>` : run.running && live.text ? `<div class="livetext">${esc(live.text.slice(-500))}</div>` : ''}
      </div>
      <div class="slab">
        <div class="h2">Tasks</div>
        ${(p.plan?.milestones || []).map((m) => `<div class="milestone"><div class="mhead"><span class="stamp ${p.build.milestoneChecks?.[m.id] ? (p.build.milestoneChecks[m.id].ok ? 'ok' : 'warn') : 'wait'}">M${m.id}</span><span class="mn">${esc(m.name)}</span></div>${tasks.filter((t) => t.milestone === m.id).map(taskRow).join('')}</div>`).join('')}
        <div class="row small muted" style="margin-top:8px">Review pass ${p.build.reviewed ? '✓' : '·'} &nbsp; Polish pass ${p.build.polished ? '✓' : '·'}</div>
      </div>
    </div>`;
}

function tweakView() {
  const p = S.project;
  const msgs = (p.tweaks || []).map((m) => `<div class="msg ${m.role} ${m.error ? 'err' : ''}">${m.role === 'user' ? `<span class="mono small" style="opacity:.7">${m.mode === 'ask' ? 'ASK' : 'CHANGE'} · </span>` : ''}${esc(m.text)}${m.role === 'user' ? copyBtn(m.text) : ''}</div>`).join('');
  const ask = S.leadMode === 'ask';
  return `<div class="tag">Step 6 · Change it</div>
    <div class="row"><div class="h1 grow">Ask the Lead anything.</div>
      <button class="btn" data-act="savePlace" title="Same as Ctrl+S in Studio">Save place</button>
      <button class="btn" data-act="robloxSave" title="New version on Roblox, not live yet" ${S.run.running || S.robloxBusy ? 'disabled' : ''}>${S.robloxBusy === 'save' ? 'Saving…' : 'Save to Roblox'}</button>
      <button class="btn primary" data-act="robloxPublish" title="Make it live for players" ${S.run.running || S.robloxBusy ? 'disabled' : ''}>${S.robloxBusy === 'publish' ? 'Publishing…' : 'Publish'}</button>
      <button class="btn ghost" data-act="openFolder">Open project folder</button></div>
    <p class="lead">Ask questions about your game (cheap, read-only), or send a change request and the lead developer edits the live game and playtests it.</p>
    <div class="chat">${msgs || '<div class="muted">Nothing yet. Try "How does saving work?" or "Make the shop open with E".</div>'}</div>
    ${S.run.running || S.busy ? busyBox(S.busy || 'Working on it…') : ''}
    <div class="slab">
      <div class="seg" style="margin-bottom:10px"><button class="${ask ? 'on' : ''}" data-act="leadMode" data-m="ask">Ask</button><button class="${ask ? '' : 'on'}" data-act="leadMode" data-m="change">Change</button></div>
      <textarea class="input" rows="3" placeholder="${ask ? 'e.g. Why do players lose coins when they die? Where is the shop code?' : 'e.g. The jumps in world 2 are too hard. Make coins spin and sparkle. Add a leaderboard by the spawn.'}" data-key="tweak" data-bind="tweak">${esc(S.drafts.tweak)}</textarea>
      ${ask ? '' : `<div class="chips" style="margin-top:10px">${TWEAK_IDEAS.map((t) => `<button class="chip" data-act="tweakIdea" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div>`}
      <div class="row" style="margin-top:8px"><span class="muted small">Ctrl+Enter to send</span><span class="grow"></span><button class="btn primary" data-act="tweakSend" ${S.run.running || S.busy || (!ask && !studioOk()) ? 'disabled' : ''}>${ask ? 'Ask the Lead' : 'Send to agents'}</button></div>
    </div>`;
}

// ---------------- updates ----------------
// Centered modal popup whenever a newer version is available, downloading, or ready to restart.
function updatePopup() {
  const u = S.update;
  if (!u || u.isSource) return '';
  const info = u.ready || u.available;
  const showable = ['available', 'downloading', 'ready', 'needs-installer'].includes(u.status);
  if (!showable || !info || (S.updateDismissed === info.version && u.status !== 'downloading')) return '';
  const busy = S.run.running || !!S.job;
  const downloading = u.status === 'downloading';
  const ready = u.status === 'ready';
  const needsInst = u.status === 'needs-installer' || info.needsInstaller;
  const pct = Math.max(0, Math.min(100, Number(u.progress || 0)));
  const title = downloading
    ? `Installing Bricksmith ${esc(info.version)}…`
    : ready
      ? `Bricksmith ${esc(info.version)} is ready`
      : `New Update Available · v${esc(info.version)}`;
  const btnLabel = downloading
    ? `Installing (${pct}%)…`
    : needsInst
      ? 'Download New Installer ↗'
      : ready
        ? 'Restart & Install Now'
        : 'Install New Update';
  return `<div class="update-scrim"><div class="update-pop" data-stop="1">
    <div class="row"><div class="brick" style="transform:scale(.85)"></div><div><div class="tag">Bricksmith Update</div><div class="up-title">${title}</div></div></div>
    ${info.notes ? `<div class="up-notes">${esc(info.notes).slice(0, 800)}</div>` : ''}
    ${downloading ? `<div class="update-prog"><div style="width:${pct}%"></div></div><div class="small muted">Downloading and verifying update (${pct}%)… Bricksmith will restart automatically.</div>` : ''}
    ${!downloading ? `<div class="small muted">${needsInst ? 'This update requires the latest full installer.' : busy ? 'Agents are working: installing pauses them and resumes where they left off.' : 'Click Install New Update to download and switch to the latest version automatically.'}</div>` : ''}
    ${u.error && !needsInst ? `<div class="notice bad">${esc(u.error)}</div>` : ''}
    <div class="row" style="margin-top:4px;gap:8px"><span class="grow"></span>
      ${downloading ? '' : '<button class="btn ghost" data-act="updateLater">Later</button>'}
      <button class="btn primary" data-act="updateInstall" ${downloading ? 'disabled' : ''}>${btnLabel}</button>
    </div>
  </div></div>`;
}

function skillsCard() {
  const k = S.skills;
  const s = S.settings || {};
  if (!k) return `<div class="prov"><div class="prov-head"><span class="pn">Roblox skills</span></div><p class="muted small">Loading…</p></div>`;
  const groups = [['bricksmith', 'Bricksmith'], ['roblox-suite', 'Community: roblox-suite (MIT)'], ['roblox-brain', 'Community: roblox-brain (MIT)'], ['yours', 'Your own skills']];
  const on = k.skills.filter((x) => x.on).length;
  const list = groups.map(([src, name]) => {
    const items = k.skills.filter((x) => x.source === src);
    if (!items.length && src !== 'yours') return '';
    return `<div class="skill-group"><div class="small mono" style="margin:8px 0 4px">${esc(name)} · ${items.length}</div>
      ${items.length ? `<div class="skill-grid">${items.map((x) => `<label class="skill" title="${esc(x.description)}"><input type="checkbox" data-act-change="skillToggle" data-id="${esc(x.id)}" ${x.on ? 'checked' : ''} ${k.enabled ? '' : 'disabled'}/> <span>${esc(x.id.replace(/^bricksmith-/, ''))}</span></label>`).join('')}</div>`
        : '<p class="muted small" style="margin:0">None yet. Put a folder with a SKILL.md (or any .md file) in your skills folder, then press Reload.</p>'}</div>`;
  }).join('');
  return `<div class="prov">
    <div class="prov-head"><span class="dot ${k.enabled && on ? 'ok' : 'bad'}"></span><span class="pn">Roblox skills</span><span class="tag">${on} of ${k.skills.length} on</span>
      <label class="row small"><input type="checkbox" data-act-change="skillsEnabled" ${k.enabled ? 'checked' : ''}/> On</label></div>
    <p class="muted small" style="margin:0 0 6px">Up-to-date guides for Roblox UI, VFX, Luau, data stores, combat, level design, monetization and more. Every agent gets the best 1-3 for its job put straight into its instructions, and can load any other one itself. Works with every AI account. Hover a skill to see what it covers. Roblox Studio's own built-in skills are used too.</p>
    ${list}
    <div class="row" style="gap:6px;margin-top:10px"><button class="btn tiny" data-act="skillsFolder">Open my skills folder</button><button class="btn tiny ghost" data-act="skillsReload">Reload</button>
      <span class="grow"></span><label class="row small" title="Each game gets a folder of linked notes you can open in Obsidian (free app). Notes you write in its Your Notes folder are read by every agent."><input type="checkbox" data-act-change="toggleVault" ${s.vault?.enabled !== false ? 'checked' : ''}/> Obsidian vault for every game</label></div>
  </div>`;
}

function vaultHelpBox() {
  const v = S.vaultHelp;
  return `<div class="ai-panel">
    <div class="row"><b class="grow">${v.missing ? 'Get Obsidian to open the vault' : 'One step in Obsidian'}</b><button class="btn tiny ghost" data-act="vaultHelpClose">Close</button></div>
    ${v.missing
      ? `<p class="small">This game's vault is ready, but Obsidian isn't installed. It's a free notes app for Windows and Mac. Install it, then press Obsidian vault again.</p>
         <div class="row" style="gap:6px"><button class="btn tiny primary" data-act="vaultGetObsidian">Get Obsidian (free)</button><button class="btn tiny" data-act="vaultFolder">Open the vault folder</button></div>`
      : `<p class="small">Obsidian is already open, so Bricksmith can't add this vault to its list. In Obsidian, click the vault switcher (bottom left), choose <b>Open folder as vault</b>, and pick this folder (Bricksmith opened it for you). Next time this button opens it straight away. Or close Obsidian and press Obsidian vault again.</p>`}
    <div class="mono small" style="word-break:break-all;margin-top:6px">${esc(v.dir || '')}</div>
  </div>`;
}

function updatesCard() {
  const u = S.update || {};
  const st = {
    idle: 'Waiting for first check…',
    off: 'Updates not configured.',
    checking: 'Checking for updates…',
    available: `New update v${u.available?.version || u.latest} is available!`,
    downloading: `Downloading v${u.latest} (${u.progress || 0}%)…`,
    current: 'You are on the latest version.',
    ready: `Version ${u.ready?.version} is ready — click Install to restart.`,
    error: u.error,
    'needs-installer': u.error,
  }[u.status] || '';
  const canInstall = ['available', 'ready', 'needs-installer'].includes(u.status);
  return `<div class="prov">
    <div class="prov-head"><span class="dot ${u.status === 'error' || u.status === 'needs-installer' ? 'bad' : canInstall ? 'warn' : 'ok'}"></span><span class="pn">App Updates</span><span class="tag">v${esc(u.version || '')}${u.from === 'update' ? ' (updated)' : ''}</span></div>
    ${u.isSource
      ? `<p class="muted small" style="margin:0 0 8px">This is your <b>main copy</b> (the source folder). Changes made here go to every other device when you publish an update.</p>
         <div class="field"><label>What's new (shown in the update popup)</label><textarea class="input" rows="3" data-key="updateNotes" data-bind="updateNotes" placeholder="e.g. Faster build plans, one-click OpenCode install">${esc(S.drafts.updateNotes || '')}</textarea></div>
         <div class="row" style="gap:8px"><span class="muted small grow">${u.repo ? `Publishes to github.com/${esc(u.repo)}` : 'First publish sets up the update repository.'}</span><button class="btn primary" data-act="publishUpdate" ${S.publishing ? 'disabled' : ''}>${S.publishing ? 'Publishing…' : 'Publish update'}</button></div>
         ${u.publishLog ? `<pre class="cli-log">${esc(u.publishLog)}</pre>` : ''}`
      : `<p class="muted small" style="margin:0 0 10px">Bricksmith checks for updates automatically when it starts and shows a popup when a new version is ready.</p>
         <div class="row" style="gap:8px"><span class="small grow">${esc(st)}</span>
           <button class="btn tiny" data-act="updateCheck" ${u.status === 'checking' || u.status === 'downloading' ? 'disabled' : ''}>Check for updates</button>
           ${canInstall ? `<button class="btn tiny primary" data-act="updateInstall">${u.status === 'ready' ? 'Restart & Install' : 'Install New Update'}</button>` : ''}
         </div>
         <details class="adv-details"><summary>Private repo access token (optional)</summary>
           <div class="field"><label>GitHub access code ${S.settings?.hasUpdateToken ? '(saved)' : ''}</label><div class="row" style="gap:6px"><input class="input grow" type="password" value="${esc(S.drafts.updateToken || '')}" placeholder="${S.settings?.hasUpdateToken ? '•••••••• (paste to replace)' : 'github_pat_…'}" data-key="updateToken" data-bind="updateToken"/><button class="btn tiny" data-act="saveUpdateToken">Save</button></div></div>
         </details>`}
  </div>`;
}

let aiUsage = null, aiUsageAt = 0;
function aiLeftBar() {
  if (Date.now() - aiUsageAt > 60000) {
    aiUsageAt = Date.now();
    api.invoke('ai:usage').then((u) => { aiUsage = u; render(); }).catch(() => {});
  }
  if (!aiUsage?.ok || aiUsage.leftPct == null) return '';
  const p = aiUsage.leftPct, when = aiUsage.resetsAt ? new Date(aiUsage.resetsAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '';
  return `<div class="field"><label>This month's AI${aiUsage.plan ? ` (${esc(aiUsage.plan)})` : ''}: ${p}% left${when ? ` · refills ${esc(when)}` : ''}</label>
    <div style="height:10px;background:var(--deep, #1a1714);border:1px solid var(--line, #444)"><div style="height:100%;width:${p}%;background:${p > 20 ? 'var(--ok, #7ac143)' : 'var(--bad, #e5533d)'}"></div></div>
    <p class="muted small" style="margin:4px 0 0">${p > 20 ? '' : 'Running low: switch to <b>Make more</b> below to stretch it.'}</p></div>`;
}

function providerCard(pv, s) {
  const cfg = s.providers[pv.id] || {};
  const lockedFree = pv.id === 'bricksmithAi' && S.account?.enforced && S.account?.entitlements?.bricksmithAi === false;
  if (lockedFree) {
    return `<div class="prov"><div class="prov-head"><span class="dot warn"></span><span class="pn">${pv.name}</span><span class="stamp wait">paid plans</span></div>
      <p class="muted small" style="margin:0 0 10px">On the <b>Free</b> plan, connect your own AI below (OpenCode, Claude, ChatGPT, Gemini, or any API key). Upgrade to Starter (\$4.99/mo) or higher to include Bricksmith AI automatically.</p>
      <div class="row"><button class="btn tiny primary" data-act="accOpenSite" data-path="/pricing.html">Upgrade for Bricksmith AI →</button></div></div>`;
  }
  const active = s.activeProvider === pv.id;
  const ready = providerReady(pv.id);
  const detected = pv.id === 'claudeCli' ? S.detect.claude : pv.id === 'codexCli' ? S.detect.codex : pv.id === 'geminiCli' ? S.detect.gemini : pv.id === 'opencodeCli' ? S.detect.opencode : null;
  const installing = !!S.cliInstalling[pv.id];
  const cliLog = S.cliLogs[pv.id] || '';
  const opts = [...new Set([...(pv.models || []), ...(S.models[pv.id] || [])])];
  const dl = `dl-${pv.id}`;

  let body = '';
  if (pv.kind === 'cli') {
    body = `
      <div class="row" style="gap:8px;margin-bottom:8px">
        <span class="small mono grow">${detected ? `<span style="color:var(--ok)">Connected: ${esc(detected)}</span>` : '<span style="color:var(--bad)">Not installed yet</span>'}</span>
        <button class="btn tiny ghost" data-act="recheckCli" data-id="${pv.id}">Re-check</button>
      </div>
      <div class="row" style="gap:6px;margin-bottom:8px">
        ${!detected ? `<button class="btn tiny primary" data-act="installCli" data-id="${pv.id}" ${installing ? 'disabled' : ''}>${installing ? 'Installing…' : esc(pv.installLabel || 'Download & Connect')}</button>` : ''}
        ${detected ? `<button class="btn tiny primary" data-act="loginCli" data-id="${pv.id}">${esc(pv.loginLabel || 'Sign in / Connect')}</button>` : ''}
        ${detected ? `<button class="btn tiny" data-act="testProv" data-id="${pv.id}">Test connection</button>` : ''}
        ${detected && ['opencodeCli', 'geminiCli'].includes(pv.id) ? `<button class="btn tiny ghost" data-act="fetchModels" data-id="${pv.id}">Fetch models</button>` : ''}
      </div>
      ${cliLog ? `<pre class="cli-log">${esc(cliLog)}</pre>` : ''}
      ${pv.steps ? `<details class="adv-details" ${!detected ? 'open' : ''}><summary>How to connect ${esc(pv.name)}</summary><div class="cli-guide"><ol>${pv.steps.map((st) => `<li>${st}</li>`).join('')}</ol></div></details>` : ''}`;
  } else if (pv.kind === 'local') {
    const loc = S.detect.local || {};
    const localModels = [...new Set([...(loc.models || []), ...(S.models.localAi || []), ...(pv.models || [])])];
    const baseUrl = cfg.baseUrl || loc.baseUrl || 'http://127.0.0.1:11434/v1';
    body = `
      <div class="row" style="gap:8px;margin-bottom:10px">
        <span class="small mono grow">${loc.ok ? `<span style="color:var(--ok)">Detected: ${esc(loc.label || loc.kind || 'Local server')}</span>` : '<span style="color:var(--muted)">Not detected yet — start Ollama or LM Studio, then click Auto-detect</span>'}</span>
        <button class="btn tiny primary" data-act="detectLocal">Auto-detect</button>
      </div>
      <div class="row" style="gap:6px;margin-bottom:10px">
        <button class="btn tiny ghost" data-act="localPreset" data-url="http://127.0.0.1:11434/v1">Ollama (:11434)</button>
        <button class="btn tiny ghost" data-act="localPreset" data-url="http://127.0.0.1:1234/v1">LM Studio (:1234)</button>
        <button class="btn tiny" data-act="testProv" data-id="localAi">Test connection</button>
        <button class="btn tiny ghost" data-act="fetchModels" data-id="localAi">Fetch models</button>
      </div>
      <div class="field"><label>Local server URL (OpenAI-compatible /v1)</label>
        <input class="input" value="${esc(baseUrl)}" data-key="local-url" data-bind="localBaseUrl" placeholder="http://127.0.0.1:11434/v1" /></div>
      <div class="grid2" style="gap:10px;margin-top:8px">
        <div class="field"><label>Top coding model</label><input class="input" list="${dl}" value="${esc(cfg.smartModel || '')}" data-key="sm-localAi-main" data-bind="model" data-prov="localAi" data-tier="smartModel" placeholder="qwen2.5-coder:14b" /></div>
        <div class="field"><label>Fast model</label><input class="input" list="${dl}" value="${esc(cfg.fastModel || '')}" data-key="fm-localAi-main" data-bind="model" data-prov="localAi" data-tier="fastModel" placeholder="qwen2.5-coder:7b" /></div>
      </div>
      <details class="adv-details"><summary>Quick setup (Ollama / LM Studio)</summary><div class="cli-guide"><ol>
        <li>Install <b>Ollama</b> (<code>ollama.com</code>) or <b>LM Studio</b> (<code>lmstudio.ai</code>).</li>
        <li>Pull a strong coding model: <code>ollama pull qwen2.5-coder:14b</code> (or <code>qwen2.5-coder:7b</code> for 8 GB RAM).</li>
        <li>Click <b>Auto-detect</b> and <b>Use this</b> — Bricksmith builds games 100% locally for $0.</li>
      </ol></div></details>`;
    if (localModels.length) opts.push(...localModels.filter((m) => !opts.includes(m)));
  } else {
    const modes = [['more', 'Make more', 'Fastest AI everywhere. Your monthly AI goes the furthest.'], ['balanced', 'Balanced', 'Smart AI plans and fixes, fast AI builds. Recommended.'], ['best', 'Best quality', 'Smartest AI your plan includes, everywhere. Uses your monthly AI faster.']];
    const mode = cfg.mode || 'balanced';
    body = `
      ${pv.id === 'bricksmithAi' && cfg.hasKey ? aiLeftBar() : ''}
      ${pv.id === 'bricksmithAi' ? `<div class="field"><label>AI mode</label><div class="row" style="gap:6px;flex-wrap:wrap">${modes.map(([id, label]) => `<button class="btn tiny ${mode === id ? 'primary' : ''}" data-act="setAiMode" data-mode="${id}">${label}</button>`).join('')}</div>
        <p class="muted small" style="margin:6px 0 10px">${esc(modes.find((m) => m[0] === mode)[2])} Switch any time.</p></div>` : ''}
      ${pv.keyHelp ? `<div class="small muted" style="margin-bottom:8px">${esc(pv.keyHelp)} ${pv.keyUrl ? `<button class="btn tiny ghost" style="margin-left:4px" data-act="openUrl" data-url="${esc(pv.keyUrl)}">Get API key ↗</button>` : ''}</div>` : ''}
      <div class="field"><label>${esc(pv.keyLabel || 'API key')} ${cfg.hasKey ? '(saved, encrypted)' : ''}</label>
        <div class="row"><input class="input grow" type="password" value="${esc(keyDrafts[pv.id] || '')}" placeholder="${cfg.hasKey ? '••••••••  (paste to replace)' : 'Paste key here'}" data-key="key-${pv.id}" data-bind="keyDraft" data-prov="${pv.id}" />
        <button class="btn tiny primary" data-act="saveKey" data-id="${pv.id}">Save</button>${cfg.hasKey ? `<button class="btn tiny ghost" data-act="clearKey" data-id="${pv.id}">Remove</button>` : ''}</div></div>
      <div class="row" style="gap:6px;margin-top:8px">
        <button class="btn tiny" data-act="testProv" data-id="${pv.id}" ${cfg.hasKey ? '' : 'disabled'}>Test connection</button>
        ${['openai', 'gemini', 'openrouter', 'anthropic'].includes(pv.id) ? `<button class="btn tiny ghost" data-act="fetchModels" data-id="${pv.id}" ${cfg.hasKey ? '' : 'disabled'}>Fetch models</button>` : ''}
      </div>`;
  }

  return `<div class="prov ${active ? 'active' : ''}">
    <div class="prov-head">
      <span class="dot ${ready ? 'ok' : 'bad'}"></span>
      <span class="pn">${pv.name}</span>
      ${active ? '<span class="stamp run">in use</span>' : `<button class="btn tiny" data-act="setActive" data-id="${pv.id}">Use this</button>`}
    </div>
    <p class="muted small" style="margin:0 0 10px">${pv.note}</p>
    ${body}
    <datalist id="${dl}">${opts.map((m) => `<option value="${esc(m)}"></option>`).join('')}</datalist>
    <details class="adv-details"><summary>Model overrides (optional)</summary>
      <div class="grid2" style="gap:10px">
        <div class="field"><label>Top model</label><input class="input" list="${dl}" value="${esc(cfg.smartModel || '')}" data-key="sm-${pv.id}" data-bind="model" data-prov="${pv.id}" data-tier="smartModel" placeholder="provider default" /></div>
        <div class="field"><label>Fast model</label><input class="input" list="${dl}" value="${esc(cfg.fastModel || '')}" data-key="fm-${pv.id}" data-bind="model" data-prov="${pv.id}" data-tier="fastModel" placeholder="same as top" /></div>
      </div>
    </details>
  </div>`;
}

function settingsModal() {
  const s = S.settings;
  const tab = S.settingsTab || 'ai';
  const tabs = [
    { id: 'ai', label: 'AI Models' },
    { id: 'build', label: 'Build & Quality' },
    { id: 'studio', label: 'Studio & 3D' },
    { id: 'skills', label: 'Skills & Remote' },
    { id: 'account', label: 'Account & Updates' },
  ];

  let body = '';
  if (tab === 'ai') {
    const activeId = s.activeProvider;
    const activeProv = PROVIDERS.find((p) => p.id === activeId);
    const activeReady = providerReady(activeId);
    const visibleProvs = PROVIDERS.filter((pv) => !(S.account?.friendEdition && pv.id === 'bricksmithAi'));
    const includedCards = visibleProvs.filter((p) => p.group === 'included').map((p) => providerCard(p, s)).join('');
    const cliCards = visibleProvs.filter((p) => p.group === 'cli').map((p) => providerCard(p, s)).join('');
    const localCards = visibleProvs.filter((p) => p.group === 'local').map((p) => providerCard(p, s)).join('');
    const apiCards = visibleProvs.filter((p) => p.group === 'api').map((p) => providerCard(p, s)).join('');
    body = `
      <div class="active-ai-banner ${activeReady ? '' : 'bad'}">
        <span class="dot ${activeReady ? 'ok' : 'bad'}"></span>
        <div class="grow">
          <div><b>Active AI:</b> ${esc(activeProv?.name || activeId || 'None')}</div>
          <div class="small muted">${activeReady ? 'Ready to build games.' : 'Not connected yet — follow the steps on a provider below, then click Test connection.'}</div>
        </div>
        ${activeReady ? `<button class="btn tiny" data-act="testProv" data-id="${esc(activeId)}">Test active AI</button>` : ''}
      </div>
      ${includedCards ? `<div class="sect-title">Included with paid plans</div><div style="margin-bottom:14px">${includedCards}</div>` : ''}
      <div class="sect-title">Use your own AI subscription (1-click install)</div>
      <div class="grid2" style="margin-bottom:14px">${cliCards}</div>
      <div class="sect-title">Run locally for free (Ollama / LM Studio)</div>
      <div style="margin-bottom:14px">${localCards}</div>
      <div class="sect-title">Or paste your own API key</div>
      <div class="grid2">${apiCards}</div>
      <p class="muted small" style="margin-top:14px">API keys are encrypted on this computer and only sent directly to the provider you choose.</p>`;
  } else if (tab === 'build') {
    body = `
      <div class="prov" style="margin-bottom:14px">
        <div class="prov-head"><span class="pn">Usage profile</span></div>
        <div class="seg" style="margin-bottom:8px">${PROFILES.map((x) => `<button class="${s.profile === x.id ? 'on' : ''}" data-act="profile" data-id="${x.id}">${x.name}</button>`).join('')}</div>
        <p class="muted small" style="margin:0">${esc(PROFILES.find((x) => x.id === s.profile)?.text || '')}</p>
      </div>
      <div class="prov" style="margin-bottom:14px">
        <div class="prov-head"><span class="pn">Quality & testing passes</span></div>
        <div style="display:grid;gap:10px">
          <label class="row small"><input type="checkbox" data-act-change="toggle" data-k="reviewPass" ${s.reviewPass ? 'checked' : ''}/> Code review pass (catches bugs before finishing)</label>
          <label class="row small"><input type="checkbox" data-act-change="toggle" data-k="polishPass" ${s.polishPass ? 'checked' : ''}/> Polish pass (sound, juice, onboarding)</label>
          <label class="row small"><input type="checkbox" data-act-change="toggle" data-k="playtesterPass" ${s.playtesterPass ? 'checked' : ''}/> Playtester agent plays the finished game</label>
          <label class="row small">Fix attempts per playtest <input class="input" style="width:68px" type="number" min="0" max="5" value="${s.maxFixAttempts}" data-act-change="fixAttempts" /></label>
        </div>
      </div>
      <div class="prov">
        <div class="prov-head"><span class="pn">Playbook lessons & icons</span><span class="mono small">${S.lessons ? S.lessons.split('\n').filter(Boolean).length : 0} learned</span></div>
        <p class="muted small" style="margin:0 0 8px">After every build, Bricksmith writes down general lessons from what broke so future games are stronger.</p>
        ${S.lessons ? `<details class="adv-details"><summary>Show learned lessons</summary><div class="small" style="white-space:pre-wrap;margin-top:6px">${esc(S.lessons)}</div></details>` : ''}
        <div class="field" style="margin-top:10px"><label>OpenAI image model (for game icons)</label><input class="input" value="${esc(s.imageModel || 'gpt-image-1')}" data-key="imgModel" data-bind="imageModel"/></div>
      </div>`;
  } else if (tab === 'studio') {
    body = `
      <div class="grid2">
        <div class="prov">
          <div class="prov-head"><span class="dot ${S.studio.selected ? 'ok' : 'bad'}"></span><span class="pn">Roblox Studio</span><button class="btn tiny" data-act="studioLaunch">${S.studio.selected ? 'Reconnect' : 'Open & connect'}</button></div>
          <label class="row small" style="margin-bottom:8px"><input type="checkbox" data-act-change="toggle" data-k="autoLaunchStudio" ${s.autoLaunchStudio ? 'checked' : ''}/> Open Studio automatically when agents need it</label>
          <p class="muted small">Connects through Roblox Studio MCP. Keep "Studio as MCP server" enabled in Studio's Assistant settings.</p>
          ${S.project && S.page === 'project' ? `<div class="lbl" style="margin-top:8px">This game's place</div>
            <div class="small mono" style="margin:4px 0 8px;word-break:break-all">${S.project.place ? (S.project.place.kind === 'cloud' ? `Published place ${esc(S.project.place.placeId)}` : esc(S.project.place.path)) : 'Auto (uses open place or creates a Baseplate)'}</div>
            <div class="row"><button class="btn tiny" data-act="pickPlaceFile">Use a .rbxl file…</button>${S.project.place ? '<button class="btn tiny ghost" data-act="resetPlace">Reset</button>' : ''}</div>
            <div class="row" style="margin-top:8px"><input class="input grow" placeholder="or published game link / place id" data-key="cloudPlace" data-bind="cloudPlace" value="${esc(S.drafts.cloudPlace)}"/><button class="btn tiny" data-act="setCloudPlace">Use</button></div>` : ''}
          <details class="adv-details"><summary>Advanced Studio path</summary>
            <div class="field"><label>StudioMCP.exe path (blank = auto-detect)</label><input class="input" value="${esc(s.studioMcpPath || '')}" data-key="studioPath" data-bind="studioPath" placeholder="%LOCALAPPDATA%\\Roblox\\Versions\\…\\StudioMCP.exe" /></div>
          </details>
        </div>
        <div class="prov">
          <div class="prov-head"><span class="dot ${S.blender.connected ? 'ok' : 'bad'}"></span><span class="pn">Blender 3D</span><button class="btn tiny" data-act="blenderLaunch">${S.blender.connected ? 'Connected' : 'Open & connect'}</button></div>
          <label class="row small" style="margin-bottom:6px"><input type="checkbox" data-act-change="toggle" data-k="blenderEnabled" ${s.blenderEnabled !== false ? 'checked' : ''}/> Let agents model 3D assets in Blender</label>
          <label class="row small" style="margin-bottom:8px"><input type="checkbox" data-act-change="toggle" data-k="autoLaunchBlender" ${s.autoLaunchBlender ? 'checked' : ''}/> Open Blender automatically when needed</label>
          ${S.blender.help ? `<div class="notice">${esc(S.blender.help)}</div>` : ''}
          ${S.mcpCheck ? `<div class="checks small">
            <div><span class="dot ${S.mcpCheck.mcpEnabled === false ? 'bad' : 'ok'}"></span> Studio MCP: ${S.mcpCheck.mcpEnabled === false ? 'off — ' + esc(S.mcpCheck.mcpSteps) : S.mcpCheck.mcpEnabled ? 'on' : 'not detected yet'}</div>
            <div><span class="dot ${S.mcpCheck.uploadsApproved ? 'ok' : 'warn'}"></span> Model uploads: ${S.mcpCheck.uploadsApproved ? 'folder approved' : 'needs one-time OK — ' + esc(S.mcpCheck.uploadSteps)}</div>
          </div>` : ''}
          ${S.mcpCheck && !S.mcpCheck.uploadsApproved ? `<div class="row" style="gap:8px;margin:6px 0 8px"><div class="small mono grow" style="word-break:break-all">${esc(s.projectsDir)}</div><button class="btn tiny" data-act="copyProjectsDir">Copy path</button></div>` : ''}
          <div class="small mono" style="margin-top:6px">${esc(S.blender.connected ? `Blender ${S.blender.version}` : S.blender.exe ? 'Found: ' + S.blender.exe : 'Blender not found')}</div>
          <details class="adv-details"><summary>Advanced Blender path &amp; log</summary>
            <div class="field"><label>blender.exe path (blank = auto-detect)</label><input class="input" value="${esc(s.blenderPath || '')}" data-key="blenderPath" data-bind="blenderPath" placeholder="C:\\Program Files\\Blender Foundation\\Blender\\blender.exe"/></div>
            <button class="btn tiny ghost" style="margin-top:6px" data-act="blenderLogShow">Show bridge log</button>
            ${S.blenderLog ? `<pre class="cli-log">${esc(S.blenderLog)}</pre>` : ''}
          </details>
        </div>
      </div>
      <p class="muted small" style="margin-top:12px">Projects folder: <span class="mono">${esc(s.projectsDir)}</span></p>`;
  } else if (tab === 'skills') {
    body = `
      <div style="margin-bottom:14px">${skillsCard()}</div>
      <div class="prov">
        <div class="prov-head"><span class="dot ${S.phone.url ? 'ok' : 'bad'}"></span><span class="pn">Remote control (MacBook / phone)</span><label class="row small"><input type="checkbox" data-act-change="phone" ${s.phone?.enabled ? 'checked' : ''}/> On</label></div>
        <p class="muted small" style="margin:0 0 8px">Control Bricksmith from your phone or MacBook browser on the same Wi-Fi (or anywhere with the internet link).</p>
        ${S.phone.url ? `<label class="row small" style="margin-bottom:6px"><input type="checkbox" data-act-change="phoneInternet" ${s.phone?.internet ? 'checked' : ''}/> <b>Works on any Wi-Fi</b>&nbsp;(private Cloudflare link)</label>` : ''}
        ${S.phone.url && s.phone?.internet ? internetLinkBox() : ''}
        ${S.phone.url ? `<div class="row" style="gap:6px;margin-bottom:8px"><button class="btn tiny" data-act="copyRemote">Copy Wi-Fi link</button><button class="btn tiny ghost" data-act="newRemoteLink" title="Old links stop working">New link</button></div>` : ''}
        ${S.phone.url ? `<div class="row"><img src="${S.phone.qr}" width="120" height="120" style="border:2px solid var(--edge)"/><div class="mono small" style="word-break:break-all">${esc(S.phone.url)}</div></div>` : ''}
      </div>`;
  } else if (tab === 'account') {
    const u = S.account?.user;
    body = `
      <div class="prov" style="margin-bottom:14px">
        <div class="prov-head"><span class="dot ${S.account?.unlocked ? 'ok' : 'warn'}"></span><span class="pn">Bricksmith Account</span><span class="tag">${esc(S.account?.plan || 'dev')}</span></div>
        ${u ? `<p class="small" style="margin:0 0 10px">Signed in as <b>${esc(u.displayName || u.username)}</b> <span class="muted">(@${esc(u.username)}${u.email ? ' · ' + esc(u.email) : ''})</span></p>` : `<p class="muted small" style="margin:0 0 10px">Running in local developer mode.</p>`}
        <div class="row" style="gap:8px">
          <button class="btn tiny primary" data-act="accOpenSite" data-path="/account.html">Manage account on bricksmith.dev ↗</button>
          <button class="btn tiny" data-act="accRefresh">Refresh plan</button>
          ${u ? '<button class="btn tiny ghost" data-act="accLogout">Sign out</button>' : ''}
        </div>
      </div>
      ${updatesCard()}`;
  }

  return `<div class="scrim" data-act="closeSettingsScrim"><div class="modal" data-stop="1">
    <div class="modal-head"><div class="h2">Settings</div><button class="btn tiny" data-act="closeSettings">Close</button></div>
    <div class="stabs">${tabs.map((t) => `<button class="stab ${tab === t.id ? 'on' : ''}" data-act="settingsTab" data-tab="${t.id}">${t.label}</button>`).join('')}</div>
    <div class="modal-body">${body}</div>
  </div></div>`;
}

// ---------------- actions ----------------
function setAnswer(set, q, v, multi) {
  const p = S.project;
  p[set] = p[set] || {};
  const a = p[set][q] || {};
  let vals = [].concat(a.value || []);
  if (multi) vals = vals.includes(v) ? vals.filter((x) => x !== v) : [...vals, v];
  else vals = vals[0] === v ? [] : [v];
  p[set][q] = { ...a, value: vals };
  saveSoon({ [set]: p[set] });
  render();
}

async function saveSettings(patch) {
  S.settings = await api.invoke('settings:set', patch);
  if (S.pid) S.estimate = await api.invoke('project:estimate', S.pid);
  render();
}

const actions = {
  async new() {
    await task('Creating project…', async () => {
      const p = await api.invoke('project:create', 'Untitled game');
      await loadProjects();
      await openProject(p.id);
    });
  },
  async open(d) { await openProject(d.id); },
  step(d) { S.step = d.step; if (d.step === 'launch') actions.loadMedia(); render(); document.getElementById('content')?.scrollTo(0, 0); },
  async page(d) {
    S.page = d.page;
    render();
    if (d.page === 'market') await actions.marketRefresh({ soft: true });
    if (d.page === 'home') { await loadProjects(); render(); }
    if (d.page === 'remote') { try { S.phone = await api.invoke('phone:get'); render(); } catch {} }
    if (d.page === 'shorts') await actions.shortsLoad();
  },
  async importGame() {
    if (!S.studio.selected) return toast('Open the game you want to import in Roblox Studio first.', true);
    if (!confirm('Import the place open in Studio? Bricksmith reads its scripts (nothing is changed) and the importer agent documents how the game works.')) return;
    await task('Importing scripts and analyzing the game…', async () => {
      const p = await api.invoke('project:import');
      await loadProjects();
      await openProject(p.id);
      S.step = 'tweak';
    });
  },
  async marketRefresh(o = {}) {
    try {
      S.market = await api.invoke('market:get', !o.soft);
      S.marketHistory = await api.invoke('market:history');
    } catch (e) { toast('Market: ' + e.message, true); }
    render();
  },
  async reviewGame() {
    if (!S.drafts.reviewUrl.trim()) return toast('Paste a Roblox game link first.', true);
    await task('Critic is reviewing the game…', async () => { S.review = await api.invoke('market:review', S.drafts.reviewUrl.trim()); });
  },
  async scoreIdea() {
    S.project.spark = { ...S.project.spark, idea: S.drafts.idea };
    await api.invoke('project:update', S.pid, { spark: S.project.spark });
    await task('Scoring your idea against the live market…', async () => { S.project = await api.invoke('ai:score', S.pid); });
  },
  async playtester() { await api.invoke('launch:playtest', S.pid, S.drafts.playFocus).catch((e) => toast(e.message, true)); },
  async fixPlaytest() { await api.invoke('launch:fix', S.pid).catch((e) => toast(e.message, true)); },
  async splash() { await api.invoke('launch:splash', S.pid, S.drafts.splashExtra).catch((e) => toast(e.message, true)); },
  async merchant() {
    if (S.drafts.allowCreate && !confirm('The Merchant may create real game passes / developer products on your published Roblox game. Continue?')) return;
    await api.invoke('launch:merchant', S.pid, !!S.drafts.allowCreate).catch((e) => toast(e.message, true));
  },
  async promo() { await api.invoke('launch:promo', S.pid).catch((e) => toast(e.message, true)); },
  async loadMedia() { if (!S.pid) return; try { S.media = await api.invoke('project:media', S.pid); render(); } catch {} },
  async openMedia(d) { await api.invoke('media:open', S.pid, d.name); },
  async liveRefresh() {
    await task('Fetching live numbers…', async () => { S.project = await api.invoke('live:refresh', S.pid, S.drafts.liveUrl.trim() || undefined); });
  },
  async liveAttention() {
    await task('Liveops is reading your numbers…', async () => { S.project = await api.invoke('live:attention', S.pid); });
  },
  async liveAct(d) { await api.invoke('live:act', S.pid, Number(d.i)).catch((e) => toast(e.message, true)); },
  leadMode(d) { S.leadMode = d.m; render(); },
  brainStarter(d) { S.drafts.brain = d.v; render(); },
  async deleteProject(d) {
    if (!confirm(`Delete "${d.name}" from Bricksmith? This permanently removes its project folder (design, plan, script mirror, media, place file). Games already in Roblox Studio or on Roblox are not touched.`)) return;
    try {
      await api.invoke('project:delete', d.id);
      if (S.pid === d.id) { S.pid = null; S.project = null; }
      await loadProjects();
      S.page = 'home';
      render();
    } catch (e) { toast(e.message, true); }
  },
  async brainSend() {
    const msg = S.drafts.brain.trim();
    if (!msg || S.busy) return;
    S.drafts.brain = '';
    S.project.brainstorm = [...(S.project.brainstorm || []), { role: 'user', text: msg }];
    await task('Thinking…', async () => {
      try { S.project = await api.invoke('brainstorm:send', S.pid, msg); }
      catch (e) { if (!S.drafts.brain) S.drafts.brain = msg; throw e; } // didn't go through: put it back in the box
    });
  },
  async buildNow() {
    if (!confirm('Build now? The AI writes the design and plan from your brainstorm, then starts building in Roblox Studio (it opens Studio automatically).')) return;
    await task('Designing, planning, then starting the build…', async () => {
      S.project = await api.invoke('build:now', S.pid, true);
      S.estimate = await api.invoke('project:estimate', S.pid);
      S.step = 'build';
      await loadProjects();
    });
  },
  async planFirst() {
    await task('Writing the design and build plan…', async () => {
      S.project = await api.invoke('build:now', S.pid, false);
      S.estimate = await api.invoke('project:estimate', S.pid);
      S.step = 'blueprint';
      await loadProjects();
    });
  },
  async studioLaunch() {
    toast(S.studio.selected ? 'Reconnecting to Studio…' : 'Opening Roblox Studio… (first launch can take a minute)');
    try { S.studio = await api.invoke('studio:launch', S.page === 'project' ? S.pid : null); if (S.pid) S.project = (await api.invoke('project:get', S.pid)).project; toast(S.studio.selected ? 'Studio connected.' : 'Studio is starting. It connects automatically when the place loads.'); }
    catch (e) { toast(e.message, true); }
    render();
  },
  async blenderLaunch() {
    if (S.blender.connected) return toast(`Blender ${S.blender.version} is connected.`);
    S.blender = { ...S.blender, launching: true };
    render();
    toast('Opening Blender and connecting its MCP bridge…');
    try { S.blender = await api.invoke('blender:launch'); toast('Blender connected.'); }
    catch (e) { toast('Blender: ' + e.message, true); S.blender = await api.invoke('blender:status'); }
    render();
  },
  async imageTo3D() {
    if (!S.studio?.selected) return toast('Open a place in Roblox Studio first to use Image → 3D.', true);
    toast('Pick a PNG or JPG image to turn into a 3D model…');
    try {
      const r = await api.invoke('studio:image-to-3d', { pid: S.project?.id || '' });
      if (r?.canceled) return;
      toast(`3D model generated from ${r.file || 'image'} in Roblox Studio!`);
    } catch (e) {
      toast('Image → 3D failed: ' + e.message, true);
    }
  },
  async import3DFile() {
    if (!S.studio?.selected) return toast('Open a place in Roblox Studio first to import a 3D file.', true);
    toast('Pick a .blend, .fbx, .obj, or .glb file to import into Roblox Studio…');
    try {
      const r = await api.invoke('studio:import-3d-file', { pid: S.project?.id || '' });
      if (r?.canceled) return;
      toast(`Imported ${r.file || '3D model'} into Roblox Studio!`);
    } catch (e) {
      toast('Import 3D failed: ' + e.message, true);
    }
  },
  async pickPlaceFile() { try { S.project = await api.invoke('studio:pick-file', S.pid); render(); } catch (e) { toast(e.message, true); } },
  async setCloudPlace() {
    if (!S.drafts.cloudPlace.trim()) return toast('Paste the published game link or place id.', true);
    try { S.project = await api.invoke('studio:set-cloud', S.pid, S.drafts.cloudPlace.trim()); toast('This game now opens the published place in Studio.'); render(); } catch (e) { toast(e.message, true); }
  },
  async resetPlace() { S.project = await api.invoke('studio:reset-place', S.pid); render(); },
  async blenderLogShow() { S.blenderLog = await api.invoke('blender:log'); render(); },
  chip(d) { setAnswer(d.set, d.q, d.v, d.multi === '1'); },
  async settings() {
    S.settingsOpen = true;
    render();
    refreshDetect();
    try {
      const [phone, lessons, mcpCheck, skills] = await Promise.all([
        api.invoke('phone:get').catch(() => S.phone),
        api.invoke('lessons:get').catch(() => S.lessons),
        api.invoke('studio:mcp-check').catch(() => S.mcpCheck),
        api.invoke('skills:list').catch(() => S.skills),
      ]);
      const changed = JSON.stringify([phone, lessons, mcpCheck, skills]) !== JSON.stringify([S.phone, S.lessons, S.mcpCheck, S.skills]);
      S.phone = phone; S.lessons = lessons; S.mcpCheck = mcpCheck; S.skills = skills;
      if (changed) render();
    } catch {}
  },
  async remoteOpen() {
    const url = (S.drafts.remoteUrl ?? S.settings?.lastRemote ?? '').trim();
    if (!url) return toast('Paste the remote link from Bricksmith on your PC first.', true);
    try { await api.invoke('remote:open', url); S.settings = await api.invoke('settings:get'); toast('Connected. The remote opens in its own window.'); }
    catch (e) { toast(e.message, true); }
  },
  async saveUpdateToken() {
    const domVal = document.querySelector('[data-key="updateToken"]')?.value || '';
    const t = (S.drafts.updateToken || domVal).trim();
    if (!t) return toast('Paste the GitHub access code first.', true);
    toast('Saving access code & checking for updates…');
    try {
      S.update = await api.invoke('update:token', t);
      S.drafts.updateToken = '';
      S.settings = await api.invoke('settings:get');
      render();
      if (S.update.error) toast(S.update.error, true);
      else if (S.update.status === 'ready') toast(`Access code saved! Bricksmith ${S.update.ready?.version} is ready — click Restart now.`);
      else if (S.update.status === 'current') toast('Access code saved. You already have the latest version.');
      else toast('Access code saved.');
    } catch (e) { toast(e.message || String(e), true); }
  },
  aiToggle() { S.aiOpen = !S.aiOpen; S.toolsOpen = false; render(); },
  toolsToggle() { S.toolsOpen = !S.toolsOpen; S.aiOpen = false; render(); },
  settingsTab(d) { S.settingsTab = d.tab || 'ai'; render(); },
  updateLater() { S.updateDismissed = S.update?.ready?.version || S.update?.available?.version; render(); },
  async updateInstall() {
    if ((S.run.running || S.job) && !confirm('Agents are working. Install the update now? They pause and pick up where they stopped.')) return;
    try {
      S.updateDismissed = null;
      S.update = await api.invoke('update:install', { autoRestart: true });
      render();
      if (S.update?.error) toast(S.update.error, true);
    } catch (e) { toast(e.message || String(e), true); }
  },
  async updateRestart() {
    if ((S.run.running || S.job) && !confirm('Agents are working. Restart now? They pause and pick up where they stopped.')) return;
    await api.invoke('update:restart');
  },
  async updateCheck() {
    S.updateDismissed = null;
    S.update = await api.invoke('update:check');
    render();
    if (S.update.status === 'current') toast('You are on the latest version.');
    else if (S.update.status === 'available' || S.update.status === 'ready') toast(`Update v${S.update.latest || S.update.ready?.version} found!`);
    else if (S.update.error) toast(S.update.error, true);
  },
  async publishUpdate() {
    const notes = (S.drafts.updateNotes || '').trim();
    if (!notes) return toast('Write a line about what changed first (it shows in the update popup).', true);
    if (!confirm('Publish this update to all your devices?')) return;
    S.publishing = true; render();
    try { const r = await api.invoke('update:publish', { notes }); S.drafts.updateNotes = ''; toast('Update published. Your other devices download it automatically.'); S.update = { ...(await api.invoke('update:state')), publishLog: r.log }; }
    catch (e) { toast(e.message, true); }
    finally { S.publishing = false; render(); }
  },
  async copyInternet() {
    try { await navigator.clipboard.writeText(S.phone.internetUrl); toast('Internet link copied. It works from any Wi-Fi or mobile data. Keep it private.'); }
    catch { toast('Could not copy. Select the link and copy it by hand.', true); }
  },
  async newRemoteLink() {
    if (!confirm('Make a new private link? Every old link (Wi-Fi and internet) stops working right away.')) return;
    S.phone = await api.invoke('phone:new-link'); render(); toast('New link made. Old links no longer work.');
  },
  async copyRemote() {
    try { await navigator.clipboard.writeText(S.phone.url); toast('Remote link copied. Send it to your Mac (for example with AirDrop from your phone, or a message to yourself) and open it there.'); }
    catch { toast('Could not copy. Select the link and copy it by hand.', true); }
  },
  async copyProjectsDir() {
    try { await navigator.clipboard.writeText(S.settings.projectsDir); toast('Folder path copied. Paste it into the approved upload folders in Studio.'); }
    catch { toast('Could not copy. Select the path and copy it by hand.', true); }
  },
  closeSettings() { S.settingsOpen = false; render(); },
  closeSettingsScrim(_d, _el, ev) { if (scrimDown && !ev.target.closest('[data-stop]')) { S.settingsOpen = false; render(); } scrimDown = false; },
  async studioRefresh() { S.studio = await api.invoke('studio:refresh'); render(); },
  async useIdea() {
    if (!S.drafts.idea.trim()) return toast('Write your idea first, or ask for pitches.', true);
    S.project.spark = { ...S.project.spark, idea: S.drafts.idea, chosenPitch: null, mode: 'own' };
    await api.invoke('project:update', S.pid, { spark: S.project.spark });
    await actions.followups();
  },
  async pitches() {
    S.project.spark = { ...S.project.spark, idea: S.drafts.idea };
    await api.invoke('project:update', S.pid, { spark: S.project.spark });
    await task('Idea scout is pitching concepts…', async () => { S.project = await api.invoke('ai:pitches', S.pid, S.drafts.pitchExtra); });
  },
  pickPitch(d) {
    S.project.spark.chosenPitch = S.project.spark.pitches[Number(d.i)];
    S.project.spark.mode = 'pitch';
    saveSoon({ spark: S.project.spark });
    render();
  },
  async usePitch() { await api.invoke('project:update', S.pid, { spark: S.project.spark }); await actions.followups(); },
  async followups() {
    await task('Producer is preparing questions…', async () => {
      S.project = await api.invoke('ai:followups', S.pid);
      S.step = 'details';
    });
  },
  async cancelJob() {
    if (!confirm('Stop waiting and cancel this step? Finished work is kept; the interrupted step will not resume.')) return;
    await api.invoke('job:cancel', S.pid);
    const r = await api.invoke('project:get', S.pid);
    S.project = r.project; S.run = r.run; applyJob(r.job);
    render();
  },
  async design() {
    await task('Lead designer is writing the game design…', async () => {
      S.project = await api.invoke('ai:design', S.pid, '');
      S.step = 'blueprint';
      await loadProjects();
    });
  },
  async plan() {
    await task('Architect is writing contracts and the build plan…', async () => {
      S.project = await api.invoke('ai:plan', S.pid, '');
      S.estimate = await api.invoke('project:estimate', S.pid);
    });
  },
  async reviseDesign() {
    if (!S.drafts.feedback.trim()) return toast('Describe what to change first.', true);
    await task('Revising the design…', async () => {
      S.project = await api.invoke('ai:design', S.pid, S.drafts.feedback);
      S.drafts.feedback = '';
      S.estimate = null;
    });
  },
  async revisePlan() {
    if (!S.drafts.feedback.trim()) return toast('Describe what to change first.', true);
    await task('Revising the plan…', async () => {
      S.project = await api.invoke('ai:plan', S.pid, S.drafts.feedback);
      S.drafts.feedback = '';
      S.estimate = await api.invoke('project:estimate', S.pid);
    });
  },
  async approve() {
    try {
      S.run = await api.invoke('build:start', S.pid);
      S.step = 'build';
      render();
    } catch (e) { toast(e.message, true); }
  },
  async pause() { S.run = await api.invoke('build:pause', S.pid, true); render(); },
  async resume() { S.run = await api.invoke('build:pause', S.pid, false); render(); },
  async stop() { if (confirm('Stop the build after the current step? Finished tasks are kept.')) S.run = await api.invoke('build:stop', S.pid); render(); },
  async resetTask(d) { S.project = await api.invoke('build:reset-task', S.pid, d.id); render(); },
  tweakIdea(d) { S.drafts.tweak = d.v; render(); },
  async tweakSend() {
    const msg = S.drafts.tweak.trim();
    if (!msg) return;
    S.drafts.tweak = '';
    if (S.leadMode === 'ask') {
      S.project.tweaks = [...(S.project.tweaks || []), { role: 'user', mode: 'ask', text: msg }];
      await task('The Lead is looking into it…', async () => {
        try { S.project = await api.invoke('lead:ask', S.pid, msg); }
        catch (e) { if (!S.drafts.tweak) S.drafts.tweak = msg; throw e; }
      });
      return;
    }
    S.project.tweaks = [...(S.project.tweaks || []), { role: 'user', text: msg }];
    S.run = { running: true, paused: false };
    render();
    try { S.project = await api.invoke('tweak:send', S.pid, msg); } catch (e) { if (!S.drafts.tweak) S.drafts.tweak = msg; toast(e.message, true); }
    render();
  },
  async savePlace() { try { toast(await api.invoke('studio:save') || 'Saved.'); } catch (e) { toast(e.message, true); } },
  async openFolder() { await api.invoke('project:open-folder', S.pid); },
  async shortsLoad() {
    try {
      if (!S.shorts.meta) {
        S.shorts.meta = await api.invoke('shorts:meta');
        if (!S.shorts.form.voice) { const v = S.shorts.meta.voices.find((x) => x.id === S.shorts.meta.defaultVoice); S.shorts.form.voice = v?.id || 'rant_fenrir'; S.shorts.form.speed = v?.speed || 1.15; }
      }
      S.shorts.list = await api.invoke('shorts:list');
      if (S.shorts.id) S.shorts.cur = await api.invoke('shorts:get', S.shorts.id);
    } catch (e) { toast(e.message, true); }
    render();
  },
  async shortForm(d) {
    const f = S.shorts.form;
    if (d.k === 'music' && d.v === 'file') {
      const file = await api.invoke('shorts:pick-music');
      if (!file) return;
      f.music = 'file'; f.musicFile = file;
    } else f[d.k] = d.k === 'length' ? Number(d.v) : d.v;
    render();
  },
  async shortPreview() {
    const f = S.shorts.form;
    S.shorts.previewing = true; render();
    try { const src = await api.invoke('shorts:preview-voice', f.voice, f.speed); new Audio(src).play(); }
    catch (e) { toast('Voice preview failed: ' + e.message, true); }
    S.shorts.previewing = false; render();
  },
  async shortNew() {
    const f = S.shorts.form;
    const idea = S.drafts.shortIdea.trim();
    try {
      const c = await api.invoke('shorts:create', { idea, format: f.format, length: f.length, voice: f.voice, speed: f.speed, music: f.music === 'file' ? f.musicFile : f.music });
      S.drafts.shortIdea = '';
      S.shorts.id = c.id; S.shorts.cur = c; S.shorts.prog = null; S.shorts.live = '';
      await api.invoke('shorts:write', c.id, '');
      S.shorts.cur = await api.invoke('shorts:get', c.id);
    } catch (e) { if (!S.shorts.id && idea) S.drafts.shortIdea = idea; toast(e.message, true); }
    render();
  },
  async shortOpen(d) { S.shorts.id = d.id; S.shorts.prog = null; S.shorts.live = ''; await actions.shortsLoad(); },
  async shortBack() { S.shorts.id = null; S.shorts.cur = null; await actions.shortsLoad(); },
  async shortWrite() { const x = S.drafts.shortExtra.trim(); S.drafts.shortExtra = ''; try { await api.invoke('shorts:write', S.shorts.id, x); S.shorts.cur = await api.invoke('shorts:get', S.shorts.id); } catch (e) { if (x && !S.drafts.shortExtra) S.drafts.shortExtra = x; toast(e.message, true); try { S.shorts.cur = await api.invoke('shorts:get', S.shorts.id); } catch {} } render(); },
  async shortMake() { try { await api.invoke('shorts:make', S.shorts.id); S.shorts.cur = await api.invoke('shorts:get', S.shorts.id); } catch (e) { toast(e.message, true); } render(); },
  async shortCancel() { await api.invoke('shorts:cancel', S.shorts.id); },
  async shortFolder() { await api.invoke('shorts:folder', S.shorts.id); },
  async shortsFolder() { await api.invoke('shorts:folder', null); },
  async shortDelete() {
    if (!confirm('Delete this Short and its video files?')) return;
    try { await api.invoke('shorts:delete', S.shorts.id); S.shorts.id = null; S.shorts.cur = null; await actions.shortsLoad(); } catch (e) { toast(e.message, true); }
  },
  async copyText(d) {
    try { await navigator.clipboard.writeText(d.copy || ''); toast('Copied. Paste it wherever you need it.'); }
    catch { toast('Could not copy. Select the text and copy it by hand.', true); }
  },
  async shortElevenSave() {
    const k = (S.drafts.elevenKey || '').trim();
    if (!k) return toast('Paste your ElevenLabs API key first (elevenlabs.io → Profile → API keys).', true);
    await api.invoke('shorts:eleven-key', k); S.drafts.elevenKey = '';
    const r = await api.invoke('shorts:eleven-test');
    S.shorts.meta = await api.invoke('shorts:meta');
    if (r.ok) { S.shorts.form.voice = 'el_adam'; S.shorts.form.speed = (S.shorts.meta.voices.find((v) => v.id === 'el_adam') || {}).speed || 1.1; toast(`ElevenLabs key saved. Adam is now your default voice${r.left != null ? ` (${r.left.toLocaleString()} characters left this month)` : ''}.`); }
    else toast('Saved, but ElevenLabs said: ' + r.error, true);
    render();
  },
  async shortElevenTest() { const r = await api.invoke('shorts:eleven-test'); toast(r.ok ? `ElevenLabs key works${r.left != null ? `: ${r.left.toLocaleString()} characters left this month` : ''}.` : r.error, !r.ok); },
  async shortElevenClear() {
    if (!confirm('Remove your ElevenLabs key? New Shorts will use a free voice.')) return;
    await api.invoke('shorts:eleven-key', ''); S.shorts.meta = await api.invoke('shorts:meta');
    if (String(S.shorts.form.voice).startsWith('el_')) { S.shorts.form.voice = S.shorts.meta.defaultVoice; S.shorts.form.speed = (S.shorts.meta.voices.find((v) => v.id === S.shorts.meta.defaultVoice) || {}).speed || 1; }
    render();
  },
  async shortCopy() {
    const c = S.shorts.cur;
    const text = `${c.script.caption || ''}\n\n${(c.script.hashtags || []).map((h) => (h.startsWith('#') ? h : '#' + h)).join(' ')}`;
    try { await navigator.clipboard.writeText(text); toast('Copied.'); } catch { toast('Could not copy.', true); }
  },
  async robloxLink() {
    const v = S.drafts.robloxLink.trim();
    if (!v) return toast('Paste your game\'s Roblox link first.', true);
    try { S.project = await api.invoke('roblox:link', S.pid, v); S.drafts.robloxLink = ''; toast(`Linked to ${S.project.roblox.name || 'your game'}.`); } catch (e) { toast(e.message, true); }
    render();
  },
  async robloxUnlink() { if (!confirm('Unlink this game from its Roblox experience?')) return; try { S.project = await api.invoke('roblox:settings', S.pid, { unlink: true }); } catch (e) { toast(e.message, true); } render(); },
  async robloxSend(publish) {
    S.robloxBusy = publish ? 'publish' : 'save';
    render();
    try {
      const r = await api.invoke('roblox:send', S.pid, publish, S.drafts.robloxNotes.trim());
      S.project = r.project; S.drafts.robloxNotes = '';
      toast(r.text);
    } catch (e) { toast(e.message, true); }
    S.robloxBusy = null;
    render();
  },
  robloxSave() { return actions.robloxSend(false); },
  robloxPublish() {
    const name = S.project.roblox?.name || 'your game';
    if (!confirm(`Publish ${name} live on Roblox now? New servers get this version straight away.`)) return;
    return actions.robloxSend(true);
  },
  async robloxKeySave() {
    const domVal = document.querySelector('[data-key="robloxKey"]')?.value || '';
    const k = (S.drafts.robloxKey || domVal).trim();
    if (!k) return toast('Paste the API key first.', true);
    try { S.settings = await api.invoke('roblox:key', k); S.drafts.robloxKey = ''; toast('API key saved (encrypted).'); actions.robloxKeyTest(); } catch (e) { toast(e.message, true); }
    render();
  },
  async robloxKeyClear() { if (!confirm('Remove the saved Roblox API key?')) return; S.settings = await api.invoke('roblox:key', ''); render(); },
  async robloxKeyHelp() { await api.invoke('roblox:key-help'); },
  async robloxKeyTest() {
    try {
      const r = await api.invoke('roblox:key-test');
      toast(r.canSave && r.canPublish ? `Key works${r.name ? ` ("${r.name}")` : ''}: it can save and publish.` : `Key works but is missing ${[!r.canSave && 'universe-places:write', !r.canPublish && 'universe:publish'].filter(Boolean).join(' and ')}. Add it on the API keys page.`, !(r.canSave && r.canPublish));
    } catch (e) { toast(e.message, true); }
  },
  async vaultOpen() {
    try {
      const r = await api.invoke('vault:open', S.pid);
      S.vaultHelp = r.uri ? null : r;
      if (r.uri) toast('Opening the vault in Obsidian…');
    } catch (e) { toast(e.message, true); }
    render();
  },
  vaultHelpClose() { S.vaultHelp = null; render(); },
  async vaultFolder() { try { await api.invoke('vault:folder', S.pid); } catch (e) { toast(e.message, true); } },
  async vaultGetObsidian() { await api.invoke('vault:get-obsidian'); },
  async skillsFolder() { try { await api.invoke('skills:open-folder'); } catch (e) { toast(e.message, true); } },
  async skillsReload() { try { S.skills = await api.invoke('skills:reload'); toast(`${S.skills.skills.length} skills loaded.`); } catch (e) { toast(e.message, true); } render(); },
  async setAiMode(d) {
    S.settings = await api.invoke('settings:set', { providers: { bricksmithAi: { mode: d.mode } } });
    toast({ more: 'Make more: the fastest AI everywhere, so your monthly AI goes the furthest.', balanced: 'Balanced: smart AI plans and fixes, fast AI builds.', best: 'Best quality: the smartest AI your plan includes. Uses your monthly AI faster.' }[d.mode]);
    render();
  },
  async setActive(d) {
    await saveSettings({ activeProvider: d.id });
    if (!providerReady(d.id)) {
      const pv = PROVIDERS.find((p) => p.id === d.id);
      toast(pv?.kind === 'cli' ? `${pv.name} selected — click Download & Connect below to install it.` : `${pv?.name || d.id} selected — paste your API key below and click Save.`);
    }
  },
  async installCli(d) {
    if (S.cliInstalling[d.id]) return;
    S.cliInstalling[d.id] = true;
    S.cliLogs[d.id] = 'Starting automatic install…\n';
    render();
    try {
      const r = await api.invoke('provider:install', d.id);
      if (r.detect) S.detect = r.detect;
      if (r.installed) {
        await saveSettings({ activeProvider: d.id });
        toast(`${r.version} installed and connected! Now click Connect / Sign in if needed, then Test connection.`);
      } else if (r.manualUrl) {
        toast('Opened download page in your browser. After installing, click Re-check.');
      }
    } catch (e) {
      S.cliLogs[d.id] = (S.cliLogs[d.id] || '') + '\nError: ' + (e.message || String(e));
      toast(e.message || String(e), true);
    } finally {
      S.cliInstalling[d.id] = false;
      render();
    }
  },
  async loginCli(d) {
    try {
      await api.invoke('provider:login', d.id);
      toast('Opened terminal to sign in / connect your provider. Return here and click Test connection when done.');
    } catch (e) { toast(e.message || String(e), true); }
  },
  async recheckCli() {
    toast('Checking installed CLIs…');
    try {
      S.detect = await api.invoke('provider:detect', true);
      render();
      toast('CLI detection refreshed.');
    } catch (e) { toast(e.message || String(e), true); }
  },
  async openUrl(d) {
    if (!d.url) return;
    try { await api.invoke('provider:open-url', d.url); } catch (e) { toast(e.message || String(e), true); }
  },
  async profile(d) { await saveSettings({ profile: d.id }); },
  async saveKey(d) {
    const domVal = document.querySelector(`[data-key="key-${CSS.escape(d.id)}"]`)?.value || '';
    const v = (keyDrafts[d.id] || domVal).trim();
    if (!v) return toast('Paste a key first.', true);
    try {
      const autoSwitch = !providerReady(S.settings?.activeProvider) && S.settings?.activeProvider !== d.id;
      const patch = { providers: { [d.id]: { key: v } } };
      if (autoSwitch) patch.activeProvider = d.id;
      await saveSettings(patch);
      keyDrafts[d.id] = '';
      toast(autoSwitch ? 'Key saved (encrypted) and set as your active AI.' : 'Key saved (encrypted).');
    } catch (e) { toast(e.message || String(e), true); }
  },
  async clearKey(d) { await saveSettings({ providers: { [d.id]: { key: '' } } }); },
  async testProv(d) {
    toast('Testing…');
    try { const r = await api.invoke('provider:test', d.id); toast(`Works. Model replied: "${String(r).slice(0, 60)}"`); }
    catch (e) { toast('Failed: ' + e.message, true); }
  },
  accTogglePass() { S.accShowPass = !S.accShowPass; render(); },
  async accLogin() {
    if (S.accountBusy) return;
    const ident = (document.getElementById('acc-ident')?.value ?? S.drafts.accIdent ?? '').trim();
    const pass = (document.getElementById('acc-pass')?.value ?? S.drafts.accPass ?? '');
    S.drafts.accIdent = ident;
    S.drafts.accPass = pass;
    if (!ident) { S.accountErr = S.account?.friendEdition ? 'Enter your Friend Pass code.' : 'Enter your email or username.'; render(); return; }
    if (!S.account?.friendEdition && !pass) { S.accountErr = 'Enter your password.'; render(); return; }
    S.accountBusy = true; S.accountErr = ''; render();
    try {
      S.account = await api.invoke('account:login', ident, pass);
      S.drafts.accPass = '';
      S.accShowPass = false;
      if (S.account.unlocked) await loadWorkspace();
    } catch (e) { S.accountErr = e.message || String(e); }
    finally { S.accountBusy = false; render(); }
  },
  async accRefresh() {
    if (S.accountBusy) return;
    S.accountBusy = true; S.accountErr = ''; render();
    try {
      S.account = await api.invoke('account:refresh');
      if (S.account.unlocked) await loadWorkspace();
      else if (S.account.status === 'unsubscribed') S.accountErr = 'Still showing Free plan — if you just paid, wait a few seconds and click Refresh again.';
    } catch (e) { S.accountErr = e.message || String(e); }
    finally { S.accountBusy = false; render(); }
  },
  async accLogout() {
    S.accountBusy = true; S.accountErr = ''; render();
    try {
      S.account = await api.invoke('account:logout');
      S.workspaceLoaded = false; S.projects = []; S.project = null; S.pid = null; S.settingsOpen = false;
    } catch (e) { toast(e.message, true); }
    finally { S.accountBusy = false; render(); }
  },
  async accOpenSite(d) {
    try { await api.invoke('account:open-site', d.path || '/#pricing'); } catch (e) { toast(e.message, true); }
  },
  async detectLocal() {
    toast('Scanning for Ollama & LM Studio…');
    try {
      const loc = await api.invoke('provider:detect-local');
      S.detect.local = loc;
      if (loc.ok) {
        S.models.localAi = loc.models || [];
        const patch = { providers: { localAi: { baseUrl: loc.baseUrl } } };
        if (loc.models?.length && !S.settings?.providers?.localAi?.smartModel) patch.providers.localAi.smartModel = loc.models[0];
        await saveSettings(patch);
        toast(`Connected to ${loc.label}!`);
      } else {
        toast('No local server found on :11434 (Ollama) or :1234 (LM Studio).', true);
      }
      render();
    } catch (e) { toast(e.message || String(e), true); }
  },
  async localPreset(d) {
    const url = d.url || 'http://127.0.0.1:11434/v1';
    await saveSettings({ providers: { localAi: { baseUrl: url } } });
    await actions.detectLocal();
  },
  async fetchModels(d) {
    try { S.models[d.id] = await api.invoke('provider:models', d.id); toast(`${S.models[d.id].length} models found. Start typing in a model field.`); render(); }
    catch (e) { toast('Could not list models: ' + e.message, true); }
  },
};

const keyDrafts = {};
let scrimDown = false;
document.addEventListener('mousedown', (ev) => { scrimDown = !ev.target.closest('[data-stop]'); });

document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const fn = actions[el.dataset.act];
  if (fn) { if (el.dataset.act !== 'closeSettingsScrim') ev.stopPropagation(); fn(el.dataset, el, ev); }
});

const fieldTimers = {};
function debounceField(key, fn, ms = 500) {
  clearTimeout(fieldTimers[key]);
  fieldTimers[key] = setTimeout(fn, ms);
}
document.addEventListener('input', (ev) => {
  const el = ev.target;
  const b = el.dataset?.bind;
  if (!b) return;
  if (b === 'custom') {
    const p = S.project;
    p[el.dataset.set] = p[el.dataset.set] || {};
    p[el.dataset.set][el.dataset.q] = { ...(p[el.dataset.set][el.dataset.q] || {}), custom: el.value };
    saveSoon({ [el.dataset.set]: p[el.dataset.set] });
    el.closest('.q')?.classList.toggle('answered', !!answered(p[el.dataset.set][el.dataset.q]));
  } else if (b === 'keyDraft') {
    keyDrafts[el.dataset.prov] = el.value;
  } else if (b === 'model') {
    const prov = el.dataset.prov, tier = el.dataset.tier, v = el.value.trim();
    S.settings.providers[prov][tier] = v;
    debounceField(`m:${prov}:${tier}`, () => api.invoke('settings:set', { providers: { [prov]: { [tier]: v } } }).then((s) => { S.settings = s; }), 500);
  } else if (b === 'imageModel') {
    const v = el.value.trim();
    if (S.settings) S.settings.imageModel = v;
    debounceField('imageModel', () => api.invoke('settings:set', { imageModel: v }).then((s) => { S.settings = s; }), 600);
  } else if (b === 'blenderPath') {
    const v = el.value.trim();
    if (S.settings) S.settings.blenderPath = v;
    debounceField('blenderPath', () => api.invoke('settings:set', { blenderPath: v }).then((s) => { S.settings = s; }), 600);
  } else if (b === 'localBaseUrl') {
    const v = el.value.trim();
    if (S.settings?.providers?.localAi) S.settings.providers.localAi.baseUrl = v;
    debounceField('localBaseUrl', () => api.invoke('settings:set', { providers: { localAi: { baseUrl: v } } }).then((s) => { S.settings = s; }), 500);
  } else if (b === 'studioPath') {
    const v = el.value.trim();
    if (S.settings) S.settings.studioMcpPath = v;
    debounceField('studioPath', () => api.invoke('settings:set', { studioMcpPath: v }).then((s) => { S.settings = s; }), 600);
  } else if (b in S.drafts) {
    S.drafts[b] = el.value;
  }
});

document.addEventListener('change', async (ev) => {
  const el = ev.target;
  const a = el.dataset?.actChange;
  if (a === 'toggle') await saveSettings({ [el.dataset.k]: el.checked });
  if (a === 'fixAttempts') await saveSettings({ maxFixAttempts: Math.max(0, Math.min(5, Number(el.value) || 0)) });
  if (a === 'studioSelect') { S.studio = await api.invoke('studio:select', el.value); render(); }
  if (a === 'allowCreate') S.drafts.allowCreate = el.checked;
  if (a === 'skillToggle') { try { S.skills = await api.invoke('skills:set', { id: el.dataset.id, on: el.checked }); } catch (e) { toast(e.message, true); } render(); }
  if (a === 'skillsEnabled') { try { S.skills = await api.invoke('skills:set', { enabled: el.checked }); } catch (e) { toast(e.message, true); } render(); }
  if (a === 'toggleVault') await saveSettings({ vault: { enabled: el.checked } });
  if (a === 'shortVoice') { S.shorts.form.voice = el.value; const v = (S.shorts.meta?.voices || []).find((x) => x.id === el.value); if (v?.speed) S.shorts.form.speed = v.speed; render(); }
  if (a === 'shortSpeed') S.shorts.form.speed = Number(el.value);
  if (['shortSetVoice', 'shortSetSpeed', 'shortSetMusic', 'shortSetTitle', 'shortSetLayout'].includes(a) && S.shorts.id) {
    const opts = {};
    if (a === 'shortSetVoice') opts.voice = el.value;
    if (a === 'shortSetSpeed') opts.speed = Number(el.value);
    if (a === 'shortSetTitle') opts.title = el.checked;
    if (a === 'shortSetLayout') opts.layout = el.value;
    if (a === 'shortSetMusic') {
      if (el.value === 'file') { const f = await api.invoke('shorts:pick-music'); if (!f) { render(); return; } opts.music = f; } else opts.music = el.value;
    }
    try { S.shorts.cur = await api.invoke('shorts:update', S.shorts.id, { opts }); } catch (e) { toast(e.message, true); }
    render();
  }
  if (el.dataset?.shortLine != null && S.shorts.cur?.script) {
    const lines = S.shorts.cur.script.lines.map((l) => ({ ...l }));
    lines[Number(el.dataset.shortLine)][el.dataset.field] = el.value;
    try { S.shorts.cur = await api.invoke('shorts:update', S.shorts.id, { lines }); } catch (e) { toast(e.message, true); }
  }
  if (a === 'robloxAutoSave' || a === 'robloxAgentsPublish') {
    if (a === 'robloxAgentsPublish' && el.checked && !confirm('Let agents publish this game live after every finished build and change, without asking? (You can always ask for a publish in a change request instead.)')) { el.checked = false; return; }
    try { S.project = await api.invoke('roblox:settings', S.pid, { [a === 'robloxAutoSave' ? 'autoSave' : 'agentsPublish']: el.checked }); } catch (e) { toast(e.message, true); }
    render();
  }
  if (a === 'phone') {
    try { S.phone = await api.invoke('phone:set', el.checked); S.settings = await api.invoke('settings:get'); }
    catch (e) { toast('Remote control: ' + e.message, true); }
    render();
  }
  if (['aiProvider', 'aiProfile', 'aiSmart', 'aiFast'].includes(a) && S.project) {
    const ai = { ...(S.project.ai || {}) };
    const k = { aiProvider: 'provider', aiProfile: 'profile', aiSmart: 'smartModel', aiFast: 'fastModel' }[a];
    ai[k] = el.value.trim();
    if (a === 'aiProvider') { ai.smartModel = ''; ai.fastModel = ''; }
    for (const key of Object.keys(ai)) if (!ai[key]) delete ai[key];
    S.project.ai = Object.keys(ai).length ? ai : null;
    try { S.project = await api.invoke('project:update', S.pid, { ai: S.project.ai }); toast('AI for this game saved.'); } catch (e) { toast(e.message, true); }
    render();
  }
  if (a === 'phoneInternet') {
    try { S.phone = await api.invoke('phone:internet', el.checked); S.settings = await api.invoke('settings:get'); }
    catch (e) { toast('Internet link: ' + e.message, true); }
    render();
  }
});

document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Enter' && (ev.target.dataset?.bind === 'accIdent' || ev.target.dataset?.bind === 'accPass')) actions.accLogin();
  if (ev.key === 'Enter' && ev.target.dataset?.bind === 'updateToken') actions.saveUpdateToken();
  if (ev.key === 'Enter' && ev.target.dataset?.bind === 'keyDraft' && ev.target.dataset?.prov) actions.saveKey({ id: ev.target.dataset.prov });
  if (ev.key === 'Enter' && ev.target.dataset?.bind === 'robloxKey') actions.robloxKeySave();
  if (ev.key === 'Escape' && S.settingsOpen) { S.settingsOpen = false; render(); }
  if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey) && ev.target.dataset?.bind === 'tweak') actions.tweakSend();
  if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey) && ev.target.dataset?.bind === 'brain') actions.brainSend();
});

// ---------------- live events ----------------
api.on('bs:studio', (s) => { if (JSON.stringify(s) === JSON.stringify(S.studio)) return; S.studio = s; render(); });
api.on('bs:blender', (s) => { const next = { ...S.blender, ...s }; if (JSON.stringify(next) === JSON.stringify(S.blender)) return; S.blender = next; render(); });
api.on('bs:remote', (info) => { const next = info || S.phone; if (JSON.stringify(next) === JSON.stringify(S.phone)) return; S.phone = next; render(); });
api.on('bs:account', (a) => { const was = S.account?.unlocked; if (JSON.stringify(a) === JSON.stringify(S.account)) return; S.account = a; if (!was && a?.unlocked) loadWorkspace(); else if (was && !a?.unlocked) { S.workspaceLoaded = false; S.settingsOpen = false; } render(); });
api.on('bs:update', (u) => { const next = { ...(S.update || {}), ...u }; if (JSON.stringify(next) === JSON.stringify(S.update)) return; S.update = next; render(); });
api.on('bs:cli-install', (ev) => {
  if (!ev?.id || !ev?.chunk) return;
  S.cliLogs[ev.id] = ((S.cliLogs[ev.id] || '') + ev.chunk).slice(-4000);
  render();
});
api.on('bs:shorts', (ev) => {
  const Z = S.shorts;
  if (ev.type === 'short') {
    if (ev.id === Z.id) Z.cur = ev.short;
    const i = Z.list.findIndex((x) => x.id === ev.id);
    if (S.page === 'shorts' && !Z.id) api.invoke('shorts:list').then((l) => { Z.list = l; render(); }).catch(() => {});
    else if (i >= 0) Z.list[i] = { ...Z.list[i], title: ev.short.script?.title || Z.list[i].title, job: ev.short.job };
  }
  if (ev.id !== Z.id) return;
  if (ev.type === 'progress') Z.prog = ev;
  if (ev.type === 'live') Z.live = ev.text;
  if (ev.type === 'log' && Z.cur) { Z.cur.log = [...(Z.cur.log || []), ev.entry]; if (ev.entry.kind === 'status') Z.prog = { text: ev.entry.text, pct: Z.prog?.pct }; }
  if (ev.type === 'shot') api.invoke('shorts:get', Z.id).then((c) => { Z.cur = c; render(); }).catch(() => {});
  if (S.page === 'shorts') render();
});

api.on('bs:event', (ev) => {
  if (ev.pid !== S.pid) { if (ev.type === 'project') loadProjects().then(render); return; }
  switch (ev.type) {
    case 'project': S.project = ev.project; break;
    case 'log': if (S.project) S.project.build.log.push(ev.entry); break;
    case 'usage': if (S.project) S.project.usage = ev.usage; break;
    case 'run': S.run = ev.state; if (!ev.state.running) { loadProjects(); if (S.step === 'launch') actions.loadMedia(); } break;
    case 'toast': toast(ev.text, ev.err); break;
    case 'job': {
      const finished = S.job && !ev.job;
      applyJob(ev.job);
      if (finished) api.invoke('project:get', S.pid).then((r) => { S.project = r.project; S.estimate = r.estimate; S.run = r.run; if (S.project.plan && S.step === 'details') S.step = 'blueprint'; render(); }).catch(() => {});
      break;
    }
    case 'busy': if (S.busy) S.busy = ev.text; else toast(ev.text); break;
    case 'agent_event': {
      const l = (S.live[ev.pid] = S.live[ev.pid] || { text: '' });
      const e = ev.ev;
      if (e.type === 'media') actions.loadMedia();
      if (e.type === 'agent') {
        // A new agent starts. Within one busy step (e.g. plan outline -> details) keep the clock and progress running.
        const sameStep = S.busy && l.step === S.busy;
        if (!sameStep) { l.startedAt = Date.now(); l.progress = null; l.step = S.busy || ''; }
        l.label = ev.label; l.model = `${e.provider}/${e.model} · ${e.tier} · ${e.effort}`; l.text = '';
      }
      else if (e.type === 'text') { l.text = (l.text + e.delta).slice(-1500); }
      else if (e.type === 'progress') { l.progress = e; }
      break;
    }
  }
  render();
});

async function refreshDetect() {
  try {
    const next = await api.invoke('provider:detect');
    if (JSON.stringify(next) === JSON.stringify(S.detect)) return;
    S.detect = next;
    render();
  } catch {}
}

async function loadWorkspace() {
  if (S.workspaceLoaded) return;
  S.workspaceLoaded = true;
  [S.settings, S.questions] = await Promise.all([api.invoke('settings:get'), api.invoke('app:questions')]);
  await loadProjects();
  render();
  refreshDetect();
  try { S.studio = await api.invoke('studio:refresh'); } catch {}
  try { S.blender = await api.invoke('blender:status'); } catch {}
  if (S.projects[0]) await openProject(S.projects[0].id);
  render();
}

async function boot() {
  try { S.update = await api.invoke('update:state'); } catch {}
  S.account = await api.invoke('account:state');
  render();
  if (!S.account.enforced || S.account.unlocked) await loadWorkspace();
}


// Interactive website preview navigation hook (used by demo banner & landing-page embed)
async function demoJump(target) {
  if (!S.workspaceLoaded) return;
  S.settingsOpen = false;
  if (target === 'settings') {
    await actions.settings();
    return;
  }
  if (['home', 'market', 'shorts', 'remote'].includes(target)) {
    await actions.page({ page: target });
    return;
  }
  if (target === 'brainstorm') {
    await openProject('midnight-diner');
    S.step = 'brainstorm';
    render();
    return;
  }
  if (target === 'blueprint') {
    await openProject('skyrail-obby');
    S.step = 'blueprint';
    render();
    return;
  }
  if (target === 'interview') {
    await openProject('midnight-diner');
    S.step = 'interview';
    render();
    return;
  }
  await openProject('lava-works');
  if (['build', 'launch', 'live', 'tweak'].includes(target)) {
    S.step = target;
    if (target === 'launch') await actions.loadMedia();
    if (target === 'build' && window.__bsDemo?.startLiveBuild) window.__bsDemo.startLiveBuild('lava-works');
    render();
  }
}

window.__bsDemoNav = demoJump;
window.addEventListener('message', (ev) => {
  if (ev.origin !== window.location.origin) return;
  const d = ev.data || {};
  if (d.type === 'bs-demo-jump' && d.target) demoJump(d.target);
  if (d.type === 'bs-demo-start-build' && window.__bsDemo?.startLiveBuild) window.__bsDemo.startLiveBuild('lava-works');
  if (d.type === 'bs-demo-reset' && window.__bsDemo?.reset) window.__bsDemo.reset();
});

boot().then(() => {
  const params = new URLSearchParams(window.location.search);
  const view = params.get('view');
  const isEmbed = params.get('embed') === '1';
  if (view) {
    demoJump(view);
  } else if (!isEmbed) {
    setTimeout(() => {
      if (S.page === 'project' && S.pid === 'lava-works' && S.step === 'build' && !S.run.running) {
        window.__bsDemo?.startLiveBuild('lava-works');
      }
    }, 650);
  }
}).catch((e) => { $app.innerHTML = `<div class="notice bad" style="margin:40px">Bricksmith failed to start: ${esc(e.message)}</div>`; });
