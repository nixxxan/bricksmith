// Bricksmith on the phone. Signs in with the Bricksmith account, finds the computer of the same account, and talks to it directly.
(function () {
  'use strict';
  var API = String((window.BRICKSMITH || {}).API || '').replace(/\/+$/, ''), $ = function (id) { return document.getElementById(id); };
  var S = { token: '', user: null, page: 'start', pc: null, url: '', pass: '', home: null, game: null, id: '', ai: '', draft: '', say: '', kind: 'build', err: '', lost: false, full: {}, pics: {}, busy: false };
  try { S.token = localStorage.getItem('bricksmith_token') || ''; } catch (e) {}
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var P = { back: 'M15 5l-7 7 7 7', user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4.500 20c.8-3.600 3.800-5.500 7.500-5.500s6.700 1.900 7.500 5.500', up: 'M12 19V5M6 11l6-6 6 6', down: 'M7 10l5 5 5-5', next: 'M9 5l7 7-7 7', ok: 'M5 12.500l4.500 4.500L19 7.500' };
  var icon = function (n) { return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="' + P[n] + '"/></svg>'; }, brick = '<span class="bk" aria-hidden="true"></span>';
  var logo = function (l, name) { return l === 'claude' || l === 'gemini' || l === 'openai' ? '<img src="/img/ai/' + l + '.svg" alt=""' + (l === 'openai' ? ' class="mono"' : '') + '>' : l === 'bricksmith' ? brick : '<span>' + esc((name || '?')[0]) + '</span>'; };
  var toastT; function toast(t) { $('toast').textContent = t; $('toast').className = 'on'; clearTimeout(toastT); toastT = setTimeout(function () { $('toast').className = ''; }, 3500); }

  // ---------- the account server, and the computer ----------
  function account(method, path, body) {
    return fetch(API + path, { method: method, headers: Object.assign(body ? { 'Content-Type': 'application/json' } : {}, S.token && path !== '/api/auth/login' ? { Authorization: 'Bearer ' + S.token } : {}), body: body ? JSON.stringify(body) : undefined })
      .catch(function () { throw new Error('No connection. Check your internet and try again.'); })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var e = new Error(j.error || 'Something went wrong. Please try again.'); e.status = r.status; throw e; } return j; }); });
  }
  function computer(path, body) {
    var at = S.url;
    return fetch(at + path, { method: body ? 'POST' : 'GET', headers: Object.assign(body ? { 'Content-Type': 'application/json' } : {}, S.pass ? { Authorization: 'Bearer ' + S.pass } : {}), body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout ? AbortSignal.timeout(25000) : undefined })
      .catch(function () { var e = new Error('Your computer did not answer.'); e.lost = true; throw e; })
      .then(function (r) { if (r.status >= 500 && r.status !== 503) { var l = new Error('Your computer did not answer.'); l.lost = true; throw l; } return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var e = new Error(j.error || 'Something went wrong.'); e.again = j.again; throw e; } return j; }); });
  }
  function signOut(quiet) { if (!quiet && S.token) account('POST', '/api/auth/logout', {}).catch(function () {}); S.token = S.pass = S.url = ''; S.home = S.game = S.pc = null; S.pics = {}; try { localStorage.removeItem('bricksmith_token'); localStorage.removeItem('bricksmith_user'); } catch (e) {} S.page = 'login'; draw(); }
  var connecting = null;
  function connect() {
    return connecting = connecting || (function () {
      return account('GET', '/api/phone/computers').then(function (r) {
        var list = r.computers || [], go = function (i) {
          if (i >= list.length) { var e = new Error('off'); e.lost = true; throw e; }
          return account('POST', '/api/phone/key', { id: list[i].id }).then(function (k) { S.url = k.url; S.pass = ''; return computer('/app/in', { key: k.key }); }).then(function (x) { S.pass = x.pass; S.pc = list[i]; S.lost = false; }, function (e) { if (e.status === 401 || e.status === 429) throw e; return go(i + 1); });
        };
        return go(0);
      });
    })().finally(function () { connecting = null; });
  }
  /** Ask the computer. When the pass ended or its address changed, connect again once. */
  function pc(path, body) {
    if (!S.pass) return connect().then(function () { return computer(path, body); });
    return computer(path, body).catch(function (e) { if (!e.again && !(e.lost && !body)) throw e; S.pass = ''; return connect().then(function () { return computer(path, body); }); });
  }
  function trouble(e) {
    if (e.status === 401) return signOut(true);
    if (e.status === 402) { S.page = 'plan'; S.err = e.message; return draw(); }
    if (e.lost) { S.lost = true; if (!S.home || S.page === 'start') S.page = 'off'; return draw(); }
    throw e;
  }

  // ---------- keeping the page fresh ----------
  var timer, round = 0;
  function tick(now) {
    clearTimeout(timer); if (!S.token || S.page === 'login' || S.page === 'plan') return;
    var wait = S.page === 'game' ? 2500 : S.page === 'off' ? 12000 : 6000;
    if (!now) { timer = setTimeout(function () { tick(true); }, wait); return; }
    if (document.hidden) return;
    var mine = ++round, id = S.page === 'game' ? S.id : '';
    pc(id ? '/app/game?game=' + encodeURIComponent(id) : '/app/home').then(function (r) {
      if (mine !== round) return; S.lost = false;
      if (id) { if (id === S.id && S.page === 'game') { if (r.error && (!S.game || S.game.error !== r.error)) toast(r.error); S.game = r; } } else { S.home = r; if (S.page === 'start' || S.page === 'off') S.page = 'home'; if (!S.ai) S.ai = (r.ais.list.find(function (a) { return a.id === r.ais.chosen; }) || r.ais.list[0] || {}).id || ''; }
      draw(); pictures();
    }).catch(function (e) { if (mine !== round) return; try { trouble(e); } catch (x) { toast(x.message); if (id) { S.page = 'home'; S.game = null; } draw(); } }).finally(function () { if (mine === round) tick(); });
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) tick(true); });
  function pictures() {
    var want = S.page === 'game' && S.game ? [S.game] : S.home ? S.home.games : [];
    want.forEach(function (g) {
      var had = S.pics[g.id]; if (!g.pic || (had && had.at === g.pic)) return; S.pics[g.id] = { at: g.pic, src: had && had.src };
      fetch(S.url + '/app/picture?game=' + encodeURIComponent(g.id), { headers: { Authorization: 'Bearer ' + S.pass } }).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) { if (had && had.src) URL.revokeObjectURL(had.src); S.pics[g.id].src = URL.createObjectURL(b); draw(); }).catch(function () { delete S.pics[g.id]; });
    });
  }

  // ---------- pages ----------
  var pcName = function () { var n = (S.pc && S.pc.name) || (S.home && S.home.computer) || ''; return !n || n === 'Computer' ? 'computer' : n; };
  var status = function () { return '<span class="pc"><span class="dot' + (S.lost ? ' no' : '') + '"></span>' + (S.lost ? 'Looking for your ' + esc(pcName()) + '…' : 'Connected to your ' + esc(pcName())) + '</span>'; };
  var theAi = function (id) { return ((S.home && S.home.ais.list) || []).find(function (a) { return a.id === id; }); };
  var pic = function (g) { var p = S.pics[g.id]; return p && p.src ? '<img class="pic" src="' + p.src + '" alt="">' : '<span class="pic">' + esc((g.name || '?')[0].toUpperCase()) + '</span>'; };
  var pages = {
    start: function () { return '<div class="mid"><div class="logo">' + brick + 'Bricksmith</div><h1>Looking for your computer…</h1></div>'; },
    login: function () { return '<form class="mid" id="login"><div class="logo">' + brick + 'Bricksmith</div><h1>Build your Roblox game from your phone</h1><p class="soft">Sign in with the same account as on your computer.</p><label>Email or username<input id="who" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" required></label><label>Password<input id="pw" type="password" autocomplete="current-password" required></label><p class="err" role="alert">' + esc(S.err) + '</p><button class="main"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? 'Signing in…' : 'Sign in') + '</button><p class="soft">No account yet? <a href="/account.html">Make one</a></p></form>'; },
    plan: function () { return '<div class="mid"><div class="logo">' + brick + 'Bricksmith</div><h1>This comes with Bricksmith Studio</h1><p class="soft">Your plan does not have building from your phone.</p><a class="main" style="display:grid;place-items:center;text-decoration:none" href="/pricing.html">See the plans</a><button class="quiet" data-do="out">Sign out</button></div>'; },
    off: function () { return '<div class="mid"><div class="logo">' + brick + 'Bricksmith</div><h1>Your computer is not connected</h1><ol><li>Turn on your computer and open <b>Bricksmith</b>.</li><li>Sign in there with this same account.</li><li>Go to <b>Settings</b>, then <b>On your phone</b>, and switch it on.</li></ol><p class="soft">This page connects by itself. The first time can take a minute.</p><button class="main" data-do="again">Try now</button>' + '<button class="quiet" data-do="out">Sign out</button></div>'; },
    home: function () {
      var h = S.home, a = theAi(S.ai), busy = h.games.filter(function (g) { return g.busy; }), rest = h.games.filter(function (g) { return !g.busy; });
      var row = function (g) { return '<button class="game" data-do="open" data-id="' + esc(g.id) + '">' + pic(g) + '<div><b>' + esc(g.name) + '</b><small' + (g.busy ? ' class="busy"' : '') + '>' + (g.busy ? 'Building now' : g.last === 'failed' ? 'Not finished' : !g.here ? 'Plan it on your computer first' : g.pieces ? g.pieces + (g.pieces === 1 ? ' piece' : ' pieces') + ' built' : 'Ready to build') + '</small></div>' + icon('next') + '</button>'; };
      return '<div class="top"><div class="logo g">' + brick + 'Bricksmith</div><button class="round fill" data-do="me" aria-label="Your account">' + icon('user') + '</button></div><div class="hello">' + status() + '<h1>What do you want to build?</h1></div>' +
        '<div class="box"><textarea id="draft" aria-label="What do you want to build?" placeholder="A dragon I can ride over a lava world">' + esc(S.draft) + '</textarea><div class="row">' + (a ? '<button class="chip" data-do="ais" aria-label="Choose the AI">' + logo(a.logo, a.name) + '<span>' + esc(a.name) + '</span>' + icon('down') + '</button>' : '<small>Connect an AI on your computer first.</small>') + '<button class="go" data-do="new" aria-label="Build it"' + (a && S.draft.trim() && !S.busy ? '' : ' disabled') + '>' + icon('up') + '</button></div></div>' +
        (busy.length ? '<h2 class="sec">Building now</h2>' + busy.map(row).join('') : '') + (rest.length ? '<h2 class="sec">Your games</h2>' + rest.map(row).join('') : '');
    },
    game: function () {
      var g = S.game, head = '<div class="top"><button class="round" data-do="home" aria-label="Back">' + icon('back') + '</button><h2>' + esc(g ? g.name : '') + '</h2><span class="round"></span></div>'; if (!g) return head;
      var p = S.pics[g.id], out = head + (S.lost ? '<p style="margin-bottom:10px">' + status() + '</p>' : '') + (p && p.src ? '<img class="look" src="' + p.src + '" alt="The newest picture of your game">' : '');
      var talk = g.talk.map(function (t, i) { var long = !t.me && t.text.length > 420 && !S.full[i], x = long ? t.text.slice(0, 380).replace(/\s+\S*$/, '') + '…' : t.text; return '<div class="' + (t.me ? 'me' : 'it') + '"><p class="' + (t.bad && !/^Stopped/.test(t.text) ? 'bad' : t.undone ? 'gone' : '') + '">' + esc(x) + '</p>' + (long ? '<button class="more" data-do="full" data-i="' + i + '">Show all</button>' : '') + '</div>'; }).join('');
      out += '<div class="talk">' + talk + '</div>';
      if (g.now) {
        var s = g.now.steps, n = s ? s.list.length : 0, at = s ? Math.min(s.at, n) : 0, far = n ? at / n * 100 : 0;
        out += '<div class="live"><div class="who">' + (g.now.who ? logo(g.now.logo, g.now.who) + esc(g.now.who) + ' is building' : 'Building') + '</div><h1>' + esc(s ? s.list[Math.min(at, n - 1)] : g.now.title) + '</h1>' + (n ? '<small>Step ' + Math.min(at + 1, n) + ' of ' + n + '</small>' : '') +
          '<div class="road' + (n ? '' : ' wait') + '"><i></i>' + (n ? '<u style="width:' + far + '%"></u>' + s.list.map(function (_, i) { return '<s class="' + (i < at ? 'on' : '') + '" style="left:' + (i + 1) / n * 100 + '%"></s>'; }).join('') : '') + '<span class="bk" style="left:' + far + '%"></span></div>' +
          (g.wait ? '<p class="note">' + esc(g.wait.why) + ' It goes on by itself at ' + new Date(g.wait.until).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + '.</p>' : g.now.writing ? '<p class="note">' + esc(g.now.writing.replace(/\s+/g, ' ').slice(-170)) + '</p>' : '') + '<button class="quiet" data-do="stop"' + (S.stopping ? ' disabled' : '') + '>' + (S.stopping ? 'Stopping…' : 'Stop') + '</button></div>';
      } else { S.stopping = false; out += '<div class="acts">' + (g.canGoOn ? '<button class="quiet" data-do="goon">Go on with this</button>' : '') + (g.canUndo ? '<button class="quiet" data-do="undo">Take it back</button>' : '') + '</div>'; if (!g.here) out += '<p class="soft">This game still needs its plan. Finish that on your computer, then you can build here.</p>'; }
      return out;
    },
    me: function () { var look = document.documentElement.dataset.look || ''; return '<div class="top"><button class="round" data-do="home" aria-label="Back">' + icon('back') + '</button><h2>You</h2><span class="round"></span></div><div class="line"><span class="soft">Account</span><b>' + esc(S.home.user) + '</b></div><div class="line"><span class="soft">Computer</span><b>' + esc(S.lost ? 'Not connected' : pcName()) + '</b></div><div class="line"><span class="soft">Roblox Studio</span><b>' + (S.home.studio.ok ? 'Open' : 'Opens when you build') + '</b></div><h2 class="sec" style="margin-bottom:12px">Colours</h2><div class="pick3">' + [['', 'Phone'], ['light', 'Light'], ['dark', 'Dark']].map(function (x) { return '<button data-do="look" data-v="' + x[0] + '" class="' + (x[0] === look ? 'on' : '') + '" aria-pressed="' + (x[0] === look) + '">' + x[1] + '</button>'; }).join('') + '</div>' + '<button class="quiet" style="width:100%;margin-top:12px" data-do="out">Sign out</button>'; },
  };
  function foot() {
    if (S.page !== 'game' || !S.game || S.game.now || !S.game.here) return '';
    var a = theAi(S.game.ai) || theAi(S.home && S.home.ais.chosen);
    return '<div class="kind"><button data-do="kind" data-v="build" class="' + (S.kind === 'build' ? 'on' : '') + '" aria-pressed="' + (S.kind === 'build') + '">Build</button><button data-do="kind" data-v="ask" class="' + (S.kind === 'ask' ? 'on' : '') + '" aria-pressed="' + (S.kind === 'ask') + '">Ask</button>' + (a ? '<button class="chip" style="margin-left:auto;min-height:40px" data-do="ais" aria-label="Choose the AI">' + logo(a.logo, a.name) + '<span>' + esc(a.name) + '</span></button>' : '') + '</div><div class="say"><textarea id="say" rows="1" aria-label="Write to your AI" placeholder="' + (S.kind === 'ask' ? 'Ask about your game' : 'What should come next?') + '">' + esc(S.say) + '</textarea><button class="go" data-do="send" aria-label="Send"' + (S.say.trim() && !S.busy ? '' : ' disabled') + '>' + icon('up') + '</button></div>';
  }
  var was = {}, shown = '';
  function put(el, key, html) { if (was[key] === html) return; var f = document.activeElement, id = f && el.contains(f) ? f.id : '', v = id && f.value, a = id && f.selectionStart, b = id && f.selectionEnd; el.innerHTML = was[key] = html; if (id && $(id)) { $(id).focus({ preventScroll: true }); if ('value' in $(id) && v != null) { $(id).value = v; try { $(id).setSelectionRange(a, b); } catch (e) {} } } }
  function draw() {
    if (S.page === 'login' && shown === 'login' && $('who') && !S.redo) { document.querySelector('.err').textContent = S.err; document.querySelector('#login .main').disabled = S.busy; document.querySelector('#login .main').textContent = S.busy ? 'Signing in…' : 'Sign in'; return; }
    var v = $('view'), end = v.scrollHeight - v.scrollTop - v.clientHeight < 90, name = S.page + S.id, fresh = shown !== name;
    put(v, 'view', pages[S.page]()); put($('foot'), 'foot', foot()); grow();
    if (S.page === 'game' ? fresh && S.game || end && !fresh : false) v.scrollTop = v.scrollHeight; else if (fresh) v.scrollTop = 0;
    if (S.page !== 'game' || S.game) shown = name;
  }
  function grow() { var t = $('say') || $('draft'); if (t) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; } }
  function sheet(html) { $('sheet').innerHTML = html ? '<div class="up" role="dialog" aria-modal="true">' + html + '</div>' : ''; $('sheet').hidden = !html; }
  function aiSheet() {
    var cur = S.page === 'game' ? S.pick || S.game.ai || S.home.ais.chosen : S.ai;
    sheet('<h2>Who builds it?</h2>' + S.home.ais.list.map(function (a) { return '<button class="ai" data-do="pick" data-id="' + esc(a.id) + '"><span class="face">' + (a.logo === 'team' ? esc(S.home.ais.list.length - 1) : logo(a.logo, a.name)) + '</span><div><b>' + esc(a.name) + '</b><small>' + esc(a.note) + '</small></div>' + (a.id === cur ? icon('ok') : '') + '</button>'; }).join(''));
  }
  function run(body, then) { if (S.busy) return; S.busy = true; draw(); return pc('/app/do', body).then(function (r) { S.busy = false; then && then(r); tick(true); }, function (e) { S.busy = false; if (e.lost) S.lost = true; toast(e.message); draw(); }); }
  function open(id) { S.id = id; S.page = 'game'; S.game = null; S.full = {}; S.say = ''; S.pick = ''; S.stopping = false; draw(); tick(true); history.pushState({ game: id }, ''); }
  function home() { S.page = 'home'; S.id = ''; S.game = null; draw(); tick(true); }
  window.addEventListener('popstate', function () { if (!$('sheet').hidden) sheet(''); if (S.home && S.token) home(); });

  var acts = {
    again: function () { S.page = 'start'; draw(); tick(true); }, out: function () { if (confirm('Sign out on this phone?')) signOut(); }, me: function () { S.page = 'me'; S.id = ''; draw(); history.pushState({ me: 1 }, ''); }, home: function () { history.state ? history.back() : home(); },
    open: function (d) { open(d.id); }, ais: aiSheet, kind: function (d) { S.kind = d.v; draw(); }, full: function (d) { S.full[d.i] = true; draw(); },
    pick: function (d) { if (S.page === 'game') { S.pick = d.id; S.game.ai = d.id; } else S.ai = d.id; sheet(''); draw(); },
    look: function (d) { if (d.v) document.documentElement.dataset.look = d.v; else delete document.documentElement.dataset.look; try { d.v ? localStorage.setItem('bs_look', d.v) : localStorage.removeItem('bs_look'); } catch (e) {} draw(); },
    new: function () { var t = S.draft.trim(); if (t) run({ what: 'new', text: t, ai: S.ai, name: t.replace(/^(an?|the|make( me)?( an?)?|build( me)?( an?)?|i want( an?)?)\s+/i, '').split(/\s+/).slice(0, 4).join(' ').replace(/[.,!?;:]+$/, '').replace(/^./, function (c) { return c.toUpperCase(); }) }, function (r) { S.draft = ''; open(r.game); }); },
    send: function () { var t = S.say.trim(); if (t) run({ game: S.id, what: S.kind, text: t, ai: S.kind === 'build' ? S.pick : '' }, function () { S.say = ''; if ($('say')) $('say').value = ''; S.pick = ''; }); },
    goon: function () { run({ game: S.id, what: 'goon' }); }, stop: function () { S.stopping = true; run({ game: S.id, what: 'stop' }); },
    undo: function () { if (confirm('Take the newest piece out of your game?')) run({ game: S.id, what: 'undo' }); },
  };
  document.addEventListener('click', function (e) { if (e.target === $('sheet')) return sheet(''); var b = e.target.closest('[data-do]'); if (b && !b.disabled) acts[b.dataset.do](b.dataset); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') sheet(''); });
  document.addEventListener('input', function (e) { var id = e.target.id; if (id !== 'say' && id !== 'draft') return; S[id] = e.target.value; grow(); var b = document.querySelector(id === 'say' ? '[data-do=send]' : '[data-do=new]'); if (b) b.disabled = !S[id].trim() || S.busy || (id === 'draft' && !S.ai); });
  document.addEventListener('submit', function (e) {
    e.preventDefault(); if (S.busy) return; S.busy = true; S.err = ''; draw();
    account('POST', '/api/auth/login', { identifier: $('who').value.trim(), password: $('pw').value }).then(function (r) { S.busy = false; S.token = r.token; try { localStorage.setItem('bricksmith_token', r.token); } catch (x) {} S.page = 'start'; draw(); tick(true); }, function (x) { S.busy = false; S.err = x.message; draw(); });
  });
  if (S.token) tick(true); else S.page = 'login';
  draw();
})();
