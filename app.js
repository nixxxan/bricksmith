// Bricksmith on the phone. Signs in with the Bricksmith account, finds the computer of the same account, and talks to it directly.
// It also works while the computer is off: the last games stay readable, and what you write waits on the phone until the computer is there.
(function () {
  'use strict';
  var API = String((window.BRICKSMITH || {}).API || '').replace(/\/+$/, ''), $ = function (id) { return document.getElementById(id); };
  var S = { token: '', user: null, page: 'home', pc: null, url: '', pass: '', home: null, game: null, id: '', ai: '', draft: '', say: '', kind: 'build', err: '', lost: false, full: {}, pics: {}, busy: false, tab: 'games', found: false, shut: false, pop: '', fails: 0, cloud: null, set: null, noplan: false, wait: [], looks: {}, look: 0 };
  var EMPTY = { computer: '', studio: { ok: false }, user: '', games: [], ais: { list: [], chosen: '' } }, M = { games: {} };
  try { S.token = localStorage.getItem('bricksmith_token') || ''; } catch (e) {}
  // ---------- what the phone remembers (only on this phone, gone after signing out) ----------
  function remember() {
    if (!S.token) return; M.home = S.home === EMPTY ? null : S.home; M.wait = S.wait; M.name = S.name; M.cloud = S.cloud;
    if (S.game && S.id) { M.games[S.id] = Object.assign({}, S.game, { now: null, looks: [], wait: null, talk: S.game.talk.slice(-20), seen: Date.now() }); Object.keys(M.games).sort(function (a, b) { return M.games[b].seen - M.games[a].seen; }).slice(12).forEach(function (k) { delete M.games[k]; }); }
    try { localStorage.setItem('bs_phone', JSON.stringify(M)); } catch (e) { M.games = {}; try { localStorage.setItem('bs_phone', JSON.stringify(M)); } catch (x) {} }
  }
  function recall() { try { M = JSON.parse(localStorage.getItem('bs_phone') || '') || M; } catch (e) {} M.games = M.games || {}; S.wait = M.wait || []; S.name = M.name || ''; S.cloud = M.cloud || null; if (S.cloud) S.cloud.games.forEach(function (g) { g.busy = false; }); S.home = M.home || EMPTY; S.home.games.forEach(function (g) { g.busy = false; }); S.ai = S.home.ais.chosen || ''; if (window.caches) S.home.games.forEach(function (g) { caches.open('bs-pictures').then(function (c) { return c.match('/app/pic/' + g.id); }).then(function (r) { return r && r.blob(); }).then(function (b) { if (b && !S.pics[g.id]) { S.pics[g.id] = { at: 0, src: URL.createObjectURL(b) }; draw(); } }).catch(function () {}); }); }
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var P = { home: 'M10.55 2.53c.84-.7 2.06-.7 2.9 0l6.75 5.7c.5.42.8 1.05.8 1.71v9.31c0 .97-.78 1.75-1.75 1.75h-3.5c-.97 0-1.75-.78-1.75-1.75v-5a.25.25 0 0 0-.25-.25h-3.5a.25.25 0 0 0-.25.25v5c0 .97-.78 1.75-1.75 1.75h-3.5C3.78 21 3 20.22 3 19.25v-9.3c0-.67.3-1.3.8-1.73l6.75-5.69Zm1.93 1.15a.75.75 0 0 0-.96 0l-6.75 5.7a.75.75 0 0 0-.27.56v9.31c0 .14.11.25.25.25h3.5c.14 0 .25-.1.25-.25v-5c0-.97.78-1.75 1.75-1.75h3.5c.97 0 1.75.78 1.75 1.75v5c0 .14.11.25.25.25h3.5c.14 0 .25-.1.25-.25v-9.3c0-.23-.1-.44-.27-.58l-6.75-5.7Z', homeon: 'M13.45 2.53c-.84-.7-2.06-.7-2.9 0L3.8 8.23c-.5.43-.8 1.05-.8 1.72v9.3c0 .97.78 1.75 1.75 1.75h3c.97 0 1.75-.78 1.75-1.75v-4c0-.68.54-1.23 1.22-1.25h2.56c.68.02 1.22.57 1.22 1.25v4c0 .97.78 1.75 1.75 1.75h3c.97 0 1.75-.78 1.75-1.75v-9.3c0-.67-.3-1.3-.8-1.72l-6.75-5.7Z', plus: 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm0 1.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17ZM12 7c.41 0 .75.34.75.75v3.5h3.5a.75.75 0 0 1 0 1.5h-3.5v3.5a.75.75 0 0 1-1.5 0v-3.5h-3.5a.75.75 0 0 1 0-1.5h3.5v-3.5c0-.41.34-.75.75-.75Z', pluson: 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm0 5c-.38 0-.7.28-.74.65l-.01.1v3.5h-3.5a.75.75 0 0 0-.1 1.5h3.6v3.5a.75.75 0 0 0 1.5.1v-3.6h3.5a.75.75 0 0 0 .1-1.5h-3.6v-3.5A.75.75 0 0 0 12 7Z', back: 'M15.7 4.3a1 1 0 0 1 0 1.4L9.42 12l6.3 6.3a1 1 0 0 1-1.42 1.4l-7-7a1 1 0 0 1 0-1.4l7-7a1 1 0 0 1 1.42 0Z', next: 'M8.3 4.3a1 1 0 0 0 0 1.4l6.29 6.3-6.3 6.3a1 1 0 1 0 1.42 1.4l7-7a1 1 0 0 0 0-1.4l-7-7a1 1 0 0 0-1.42 0Z', ok: 'm8.5 16.59-3.8-3.8a1 1 0 0 0-1.4 1.42l4.5 4.5a1 1 0 0 0 1.4 0l11-11a1 1 0 0 0-1.4-1.42L8.5 16.6Z', done: 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm3.22 6.97-4.47 4.47-1.97-1.97a.75.75 0 0 0-1.06 1.06l2.5 2.5c.3.3.77.3 1.06 0l5-5a.75.75 0 1 0-1.06-1.06Z', up: 'M4.28 10.3a1 1 0 0 0 1.43 1.4L11 6.33V20a1 1 0 1 0 2 0V6.33l5.28 5.37a1 1 0 0 0 1.43-1.4l-6.82-6.93c-.5-.5-1.3-.5-1.78 0L4.28 10.3Z', x: 'm4.21 4.39.08-.1a1 1 0 0 1 1.32-.08l.1.08L12 10.6l6.3-6.3a1 1 0 1 1 1.4 1.42L13.42 12l6.3 6.3a1 1 0 0 1 .08 1.31l-.08.1a1 1 0 0 1-1.32.08l-.1-.08L12 13.4l-6.3 6.3a1 1 0 0 1-1.4-1.42L10.58 12l-6.3-6.3a1 1 0 0 1-.08-1.31l.08-.1-.08.1Z', edit: 'M15.9 3.05a3.58 3.58 0 1 1 5.05 5.06l-.89.9L15 3.93l.9-.9ZM13.93 5l-10 10c-.4.4-.7.92-.82 1.48l-1.1 4.6a.75.75 0 0 0 .9.9l4.6-1.1A3.1 3.1 0 0 0 9 20.07l10-10L13.94 5Z' };
  var icon = function (n) { return '<svg class="i" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="' + P[n] + '"/></svg>'; }, brick = '<img class="bk" src="/favicon.svg" alt="">';
  var logo = function (l, name) { return l === 'claude' || l === 'gemini' || l === 'openai' ? '<img src="/img/ai/' + l + '.svg" alt=""' + (l === 'openai' ? ' class="mono"' : '') + '>' : l === 'bricksmith' ? brick : l === 'team' ? '<span>2</span>' : '<span>' + esc((name || '?')[0]) + '</span>'; };
  // ---------- the cloud: games that are built without the computer ----------
  var CLOUD = String((window.BRICKSMITH || {}).CLOUD || '').replace(/\/+$/, ''), inCloud = function (id) { return /^c\d+$/.test(id || ''); };
  function cloud(path, body) {
    return fetch(CLOUD + '/api/cloud/' + path, { method: body ? 'POST' : 'GET', headers: Object.assign(body ? { 'Content-Type': 'application/json' } : {}, { Authorization: 'Bearer ' + S.token }), body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout ? AbortSignal.timeout(30000) : undefined })
      .catch(function () { throw new Error('No connection. Check your internet and try again.'); })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var e = new Error(j.error || 'Something went wrong. Please try again.'); e.status = r.status; throw e; } return j; }); });
  }
  var allGames = function () { return ((S.cloud && S.cloud.games) || []).concat(S.home.games); };
  /** Three small steps: a game on Roblox, a key for it, done. */
  function setup(err) {
    var st = S.set; if (!st) return; var head = function (t) { return '<div class="ptop"><h2>' + t + '</h2><button class="round" data-do="unset" aria-label="Close">' + icon('x') + '</button></div>'; }, bad = '<p class="err" role="alert">' + esc(err || '') + '</p>', n = function (l) { return '<ol class="how">' + l.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol>'; };
    var out = function (u, t) { return '<a href="' + u + '" target="_blank" rel="noopener">' + t + '</a>'; }, next = function (t) { return '<button class="main"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? 'One moment…' : t) + '</button>'; };
    sheet(st.at === 'key' ? head('Let Bricksmith into your game') + '<form id="cloudkey"><p class="soft">Roblox gives you a key. With it Bricksmith builds in the games you pick. Make a new key only for this.</p>' + n([
        'Open ' + out('https://create.roblox.com/dashboard/credentials', 'your keys on Roblox') + ' and press <b>Create API Key</b>. Any name is fine.',
        'Under access, add these and pick your game for each:<span class="codes"><code>universe.place.luau-execution-session:write</code><code>universe.place.luau-execution-session:read</code><code>universe:write</code><code>universe:publish</code><code>universe-places:write</code><code>asset:read</code><code>asset:write</code></span>',
        'For allowed addresses (IP) write <code>0.0.0.0/0</code>. Save, and copy the key.']) + '<label>Your key<input id="rkey" type="password" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Paste it here" required></label><p class="soft">It is kept locked. Nobody can read it, and you can delete it here or on Roblox at any time.</p>' + bad + next('Save the key') + '</form>' :
      head('Which game?') + '<form id="cloudlink">' + n(['Use a game you have on Roblox, or make an empty one: ' + out('https://create.roblox.com/dashboard/creations', 'your creations') + ', then <b>Create Experience</b>. Try it with a small test game first.', 'Open the game and copy its link.']) + '<label>Link of your game<input id="rlink" inputmode="url" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="roblox.com/games/…" required></label>' + bad + next('Connect this game') + '<button type="button" class="more" data-do="newkey">Use another key</button></form>');
  }
  /** The person's own Claude or ChatGPT builds: they sign in over there, and get our address. */
  function guests(r, err) {
    var l = r.guests || [], head = '<div class="ptop"><h2>' + (r.url ? 'Put this into ' + esc(S.newGuest) : 'Use your own AI') + '</h2><button class="round" data-do="unset" aria-label="Close">' + icon('x') + '</button></div>';
    if (r.url) return sheet(head + '<ol class="how">' + (S.newGuest === 'Claude' ? '<li>Open <a href="https://claude.ai/customize/connectors" target="_blank" rel="noopener">Connectors in Claude</a>. Press <b>Add</b>, then <b>Add custom connector</b>.</li><li>Name it Bricksmith and paste the address. For the sign-in choose <b>No sign-in</b>.</li>' : '<li>Open <a href="https://chatgpt.com/plugins" target="_blank" rel="noopener">Plugins in ChatGPT</a>. Press the plus, then <b>Add custom MCP server</b>.</li><li>Name it Bricksmith and paste the address, without a sign-in.</li>') + '<li>In a new chat write: <b>Use Bricksmith. Add a whale I can ride to my game.</b></li></ol><button class="main" data-do="copy" data-v="' + esc(r.url) + '">Copy the address</button><p class="soft" style="margin-top:12px">Whoever has this address can build in your games. Keep it secret. It is shown only now.</p>');
    sheet(head + '<p class="soft">Claude or ChatGPT builds your game with the subscription you already have, also while your computer is off. You write in their app, and watch here. Both can work on one game: they share the work and never write the same script at once.</p>' + l.map(function (g) { return '<div class="line"><span class="withlogo">' + logo(/^ChatGPT/.test(g.name) ? 'openai' : /^Claude/.test(g.name) ? 'claude' : '', g.name) + esc(g.name) + '<small>' + (g.used ? 'Connected' : 'Not used yet') + '</small></span><button class="more" data-do="noguest" data-id="' + esc(g.id) + '">Remove</button></div>'; }).join('') + '<p class="err" role="alert">' + esc(err || '') + '</p><div class="acts" style="margin-top:16px"><button class="quiet" data-do="guest" data-v="Claude">Connect Claude</button><button class="quiet" data-do="guest" data-v="ChatGPT">Connect ChatGPT</button></div><p class="soft" style="margin-top:14px">You can connect two Claude accounts too. Gemini works when your computer is on.</p>');
  }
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
  function signOut(quiet) { if (!quiet && S.token) account('POST', '/api/auth/logout', {}).catch(function () {}); S.token = S.pass = S.url = ''; S.cloud = S.set = null; S.game = S.pc = null; S.home = EMPTY; S.pics = {}; S.looks = {}; S.wait = []; S.name = S.ai = S.id = ''; S.found = S.shut = S.noplan = S.lost = false; M = { games: {} }; sheet(''); if (window.caches) caches.delete('bs-pictures'); try { localStorage.removeItem('bricksmith_token'); localStorage.removeItem('bricksmith_user'); localStorage.removeItem('bs_phone'); } catch (e) {} S.page = 'login'; draw(); }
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
    if (e.status === 402) { S.noplan = true; if (!S.shut) popup(); return draw(); }
    if (e.lost || e.status === 429 || e.status === 503 || !e.status && /^No connection/.test(e.message)) { S.lost = true; S.found = false; S.fails++; if (!S.shut && S.fails === 1) popup(); return draw(); }
    throw e;
  }
  /** "Connect your computer". The X closes it, and the app goes on without the computer. */
  function popup() {
    S.pop = S.noplan ? 'plan' : 'off'; var without = S.cloud ? '<button class="more mid" data-do="cloudy">Build without the computer</button>' : '';
    sheet('<div class="ptop"><h2>' + (S.noplan ? 'This comes with Bricksmith Studio' : 'Connect your computer') + '</h2><button class="round" data-do="shut" aria-label="Close">' + icon('x') + '</button></div>' + (S.noplan ? '<p class="soft">You can look around here. To build from your phone you need the Studio plan.</p><a class="main link" href="/pricing.html">See the plans</a>' : '<p class="soft">Your computer does the building. You can look around without it, and what you write waits until it is there.</p><ol><li>Open <b>Bricksmith</b> on your computer.</li><li>Sign in with this same account.</li><li>Go to <b>Settings</b>, <b>On your phone</b>, and switch it on.</li></ol><button class="main" data-do="again">Try now</button>') + without);
  }

  // ---------- keeping the page fresh ----------
  var timer, round = 0;
  function tick(now) {
    clearTimeout(timer); if (!S.token || S.page === 'login' || S.noplan && !inCloud(S.id)) return;
    var wait = S.lost ? Math.min(60000, 5000 + S.fails * 3000) : S.page === 'game' ? 2500 : 6000;
    if (!now) { timer = setTimeout(function () { tick(true); }, wait); return; }
    if (document.hidden) return;
    var mine = ++round, id = S.page === 'game' ? S.id : '';
    if (inCloud(id)) { // this game never needs the computer
      cloud('game?game=' + encodeURIComponent(id)).then(function (g) { if (mine !== round || id !== S.id) return; S.game = g; remember(); draw(); }, function (e) { if (mine !== round) return; if (e.status === 401) return signOut(true); toast(e.message); if (e.status === 400) { delete M.games[id]; home(); } }).finally(function () { if (mine === round) timer = setTimeout(function () { tick(true); }, S.game && !S.game.now ? 6000 : 2500); });
      return;
    }
    if (CLOUD && !id) cloud('home').then(function (r) { S.cloud = r; remember(); draw(); }, function (e) { if (e.status === 403) S.cloud = null; });
    pc(id ? '/app/game?game=' + encodeURIComponent(id) : '/app/home').then(function (r) {
      if (mine !== round) return; S.lost = false; S.found = true; S.fails = 0; if (S.pop === 'off') sheet('');
      if (id) { if (id === S.id && S.page === 'game') { if (r.error && (!S.game || S.game.error !== r.error)) toast(r.error); S.game = r; } } else { S.home = r; S.name = r.user || S.name; if (!theAi(S.ai)) S.ai = (r.ais.list.find(function (a) { return a.id === r.ais.chosen; }) || r.ais.list[0] || {}).id || ''; }
      remember(); draw(); pictures(); album(); post(); covering();
    }).catch(function (e) { if (mine !== round) return; try { trouble(e); } catch (x) { toast(x.message); if (id) { delete M.games[id]; S.page = 'home'; S.id = ''; S.game = null; } draw(); } }).finally(function () { if (mine === round) tick(); });
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { S.fails = Math.min(S.fails, 1); tick(true); } }); addEventListener('online', function () { tick(true); });
  // ---------- what waits for the computer: one after the other, and never twice by itself ----------
  function hold(x) { x.key = Date.now() + '' + Math.random(); S.wait.push(x); remember(); toast('Saved. It is sent when your computer is there.'); draw(); }
  function post() {
    if (S.busy || S.lost || !S.found) return; var x = S.wait.find(function (w) { return !w.err; }); if (!x) return;
    if (S.home.games.some(function (g) { return g.busy && (x.what === 'new' || g.id === x.game); }) || S.game && S.game.now && S.game.id === x.game) return;
    x.err = 'Maybe sent already. Look at the game first.'; S.busy = true; remember();
    pc('/app/do', { what: x.what, game: x.game, text: x.text, ai: x.ai, name: x.name }).then(function () { S.busy = false; S.wait = S.wait.filter(function (w) { return w !== x; }); toast('Your computer starts on: ' + x.text.slice(0, 40)); remember(); tick(true); }, function (e) { S.busy = false; if (!e.lost && !e.status) x.err = e.message; else if (!S.pass) x.err = ''; remember(); draw(); });
  }
  function pictures() {
    var want = S.page === 'game' && S.game ? [S.game] : S.home.games;
    want.forEach(function (g) {
      var had = S.pics[g.id]; if (!g.pic || (had && had.at === g.pic)) return; S.pics[g.id] = { at: g.pic, src: had && had.src };
      fetch(S.url + '/app/picture?game=' + encodeURIComponent(g.id), { headers: { Authorization: 'Bearer ' + S.pass } }).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) { if (window.caches) caches.open('bs-pictures').then(function (c) { return c.put('/app/pic/' + g.id, new Response(b)); }).catch(function () {}); if (had && had.src) URL.revokeObjectURL(had.src); S.pics[g.id].src = URL.createObjectURL(b); draw(); }).catch(function () { delete S.pics[g.id]; });
    });
  }

  /** Every picture the AI took of this game. The newest one is big; press a small one to see it big. */
  function album() {
    var g = S.game; if (S.page !== 'game' || !g || !g.looks || !S.found) return;
    g.looks.forEach(function (at) { var k = g.id + at; if (S.looks[k]) return; S.looks[k] = 'wait'; fetch(S.url + '/app/picture?game=' + encodeURIComponent(g.id) + '&at=' + at, { headers: { Authorization: 'Bearer ' + S.pass } }).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) { S.looks[k] = URL.createObjectURL(b); draw(); }).catch(function () { delete S.looks[k]; }); });
  }

  // ---------- pages ----------
  // Pictures that Bricksmith's Create page made. Pressing one only writes the sentence for you.
  var IDEAS = [['eggs', 'Hatch eggs and raise giant dogs'], ['dragon', 'Fight a dragon for its glowing sword'], ['volcano', 'Run before the volcano gets you'], ['treasure', 'Dig up treasure on pirate islands'], ['monster', 'Hide from a monster in the dark'], ['scythe', 'Scythe duels with huge attacks']];
  var pcName = function () { var n = (S.pc && S.pc.name) || (S.home && S.home.computer) || ''; return !n || n === 'Computer' ? 'computer' : n; };
  var status = function () { return inCloud(S.id) ? '<p class="pc cl">Builds without your computer</p>' : '<button class="pc" data-do="connect">' + (S.noplan ? 'See what the Studio plan can do here' : S.found ? 'Connected to your ' + esc(pcName()) : S.lost ? 'Not connected. <u>Connect your computer</u>' : 'Looking for your ' + esc(pcName()) + '…') + '</button>'; };
  var waiting = function (id) { return S.wait.filter(function (w) { return id ? w.game === id : w.what === 'new' || !allGames().some(function (g) { return g.id === w.game; }); }).map(function (w) { return '<div class="hold"><div><b>' + esc(w.text) + '</b><small>' + esc(w.err || 'Waits for your computer') + '</small></div>' + (w.err ? '<button class="more" data-do="resend" data-k="' + w.key + '">Send</button>' : '') + '<button class="round" data-do="drop" data-k="' + w.key + '" aria-label="Delete">' + icon('x') + '</button></div>'; }).join(''); };
  var theAi = function (id) { return ((S.home && S.home.ais.list) || []).find(function (a) { return a.id === id; }); };
  var pic = function (g) { var p = S.pics[g.id]; return p && p.src ? '<img class="pic" src="' + p.src + '" alt="">' : '<span class="pic">' + esc((g.name || '?')[0].toUpperCase()) + '</span>'; };
  var pages = {
    login: function () { return '<form id="login"><div class="logo">' + brick + 'BRICKSMITH</div><h1>Sign in</h1><p class="soft">Use the same account as on your computer.</p><label>Email or username<input id="who" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" required></label><label>Password<input id="pw" type="password" autocomplete="current-password" required></label><p class="err" role="alert">' + esc(S.err) + '</p><button class="main"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? 'Signing in…' : 'Sign in') + '</button><p class="soft">No account yet? <a href="/account.html">Make one</a></p></form>'; },
    home: function () {
      var games = allGames().slice().sort(function (a, b) { return !!b.busy - !!a.busy; }), wait = waiting('');
      var said = function (g) { return g.busy ? 'Building now' : g.last === 'failed' ? 'Not finished' : g.cloud && !g.ready ? 'Not connected yet' : !g.here ? 'Needs its plan' : g.pieces ? g.pieces + (g.pieces === 1 ? ' piece' : ' pieces') + ' built' : 'Ready to build'; };
      var tile = function (g, big) { return '<button class="card game ' + (big ? 'big' : 'tile') + (g.busy ? ' busy' : '') + '" data-do="open" data-id="' + esc(g.id) + '">' + pic(g) + '<b>' + esc(g.name) + '</b><small>' + said(g) + '</small>' + (g.busy && big ? '<span class="road wait"></span>' : '') + '</button>'; };
      var first = games[0], rest = games.slice(1);
      var idea = function (x) { return '<button class="card idea" data-do="idea" data-v="' + esc(x[1]) + '"><img src="/img/ideas/' + x[0] + '.webp" alt="" loading="lazy"><span>' + esc(x[1]) + '</span></button>'; };
      return '<div class="head"><div class="logo">' + brick + 'BRICKSMITH</div>' + (S.found || !S.noplan && !S.lost ? '' : '<button class="conn" data-do="connect">' + (S.noplan ? 'Get Studio' : 'Connect computer') + '</button>') + '</div><div class="stick"><button class="find" data-do="make">' + icon('edit') + '<span>' + esc(S.draft.trim() || 'What do you want to build?') + '</span></button></div>' +
        (games.length || wait ? '<section class="part"><h2>' + (first && first.busy ? 'Building now' : 'Keep building') + '</h2>' + (first ? tile(first, true) : '') + wait + '</section>' : '') +
        (rest.length ? '<section class="part">' + (rest.length > 3 ? '<button class="title" data-do="all"><h2>Your games</h2>' + (S.all ? '<small>Show fewer</small>' : icon('next')) + '</button>' : '<h2>Your games</h2>') + '<div class="' + (S.all ? 'all' : 'shelf') + '">' + rest.map(function (g) { return tile(g); }).join('') + '</div>' + '</section>' : '') + '<section class="part"><h2>Ideas for you</h2><div class="grid">' + IDEAS.map(idea).join('') + '</div></section>';
    },
    // like ordering a ride: say where to, pick who does it, go
    make: function () {
      var list = S.home.ais.list;
      return '<div class="top"><button class="round" data-do="home" aria-label="Back">' + icon('back') + '</button><h2>New game</h2><span class="round"></span></div><div class="wish"><label for="draft">What do you want to build?</label><textarea id="draft" placeholder="A dragon I can ride over a lava world">' + esc(S.draft) + '</textarea></div>' +
        '<div class="part" style="margin-top:14px"><h2>Who builds it?</h2>' + (list.length ? '<div class="ais">' + aiRows(list, S.ai) + '</div>' : '<p class="soft">' + (S.found ? 'Connect an AI in Bricksmith on your computer first.' : 'The AI that is chosen on your computer.') + '</p>') + '</div>';
    },
    game: function () {
      var g = S.game, bar = '<div class="over"><button class="round" data-do="home" aria-label="Back">' + icon('back') + '</button></div>'; if (!g) return bar + '<div class="shot"></div><div class="paper">' + (S.lost ? '<p class="soft">This game opens when your computer is connected.</p>' + status() : '') + '</div>';
      var have = (g.looks || []).filter(function (at) { return /^blob/.test(S.looks[g.id + at] || ''); }).reverse(), on = have.indexOf(S.look) >= 0 ? S.look : have[0] || 0, p = S.pics[g.id], big = on ? S.looks[g.id + on] : p && p.src, clock = function (t) { return new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }, out = bar + (big ? '<button class="shot" data-do="zoom" aria-label="Show the picture big"><img class="look" src="' + big + '" alt="Your game">' + (on ? '<em>' + clock(on) + '</em>' : '') + '</button>' : '<div class="shot' + (g.cloud ? ' flat"><span>' : '"><span>') + (g.cloud ? '' : g.now ? 'The first picture comes soon' : 'No picture yet') + '</span></div>') + '<div class="paper">' + (have.length > 1 ? '<div class="looks">' + have.map(function (at) { return '<button data-do="look1" data-at="' + at + '" class="' + (at === on ? 'on' : '') + '" aria-label="Picture from ' + clock(at) + '" aria-pressed="' + (at === on) + '"><img src="' + S.looks[g.id + at] + '" alt=""></button>'; }).join('') + '</div>' : '') + (g.now ? '<small>' + esc(g.name) + '</small><h1 class="name">' + esc(g.now.steps ? g.now.steps.list[Math.min(g.now.steps.at, g.now.steps.list.length - 1)] : g.now.title || 'Getting ready') + '</h1>' : '<h1 class="name">' + esc(g.name) + '</h1>') + (S.found && !g.cloud || g.now ? '' : status());
      var talk = g.talk.map(function (t, i) { var long = !t.me && t.text.length > 420 && !S.full[i], x = long ? t.text.slice(0, 380).replace(/\s+\S*$/, '') + '…' : t.text; return '<div class="' + (t.me ? 'me' : 'it') + '"><p class="' + (t.bad && !/^Stopped/.test(t.text) ? 'bad' : t.undone ? 'gone' : '') + '">' + esc(x) + '</p>' + (long ? '<button class="more" data-do="full" data-i="' + i + '">Show all</button>' : '') + '</div>'; }).join('');
      var chat = '<div class="talk">' + talk + '</div>' + waiting(g.id);
      if (g.now) {
        var s = g.now.steps, n = s ? s.list.length : 0, at = s ? Math.min(s.at, n) : 0;
        out += '<div class="live"><div class="who">' + (g.now.who ? logo(g.now.logo, g.now.who) : '') + '<div><b>' + (g.now.who ? esc(g.now.who) + (/ and /.test(g.now.who) ? ' are building' : ' is building') : g.cloud ? 'Working' : 'Building') + '</b><small>' + (n ? 'Step ' + Math.min(at + 1, n) + ' of ' + n : 'Just started') + '</small></div><button class="quiet" data-do="stop"' + (S.stopping ? ' disabled' : '') + '>' + (S.stopping ? 'Stopping…' : 'Stop') + '</button></div>' +
          (n ? '<div class="cut">' + s.list.map(function (t, i) { return '<i class="' + (i < at ? 'done' : i === at ? 'now' : '') + '"></i>'; }).join('') + '</div>' : '<div class="road wait"></div>') +
          (n ? '<ol class="way">' + s.list.map(function (t, i) { return '<li class="' + (i < at ? 'done' : i === at ? 'now' : '') + '"><div>' + esc(t) + (i === at && g.now.writing && !g.wait ? '<small>' + esc(g.now.writing.replace(/\s+/g, ' ').slice(-120)) + '</small>' : '') + '</div>' + (i < at ? icon('ok') : '') + '</li>'; }).join('') + '</ol>' : g.now.writing && !g.wait ? '<p class="note">' + esc(g.now.writing.replace(/\s+/g, ' ').slice(-170)) + '</p>' : '') +
          (g.wait ? '<p class="note">' + esc(g.wait.why) + ' It goes on by itself at ' + clock(g.wait.until) + '.</p>' : '') + '</div>' + chat;
      } else { S.stopping = false; out += chat + '<div class="acts">' + (g.canGoOn ? '<button class="quiet" data-do="goon">Go on with this</button>' : '') + (g.canUndo ? '<button class="quiet" data-do="undo">Take it back</button>' : '') + ('cover' in g && g.here ? '<button class="quiet" data-do="cover">' + (g.cover ? 'New thumbnail' : 'Make a thumbnail') + '</button>' : '') + '</div>'; if (g.cloud) out += !g.ready ? '<p class="bad">' + esc(g.error || 'This game is not connected yet.') + '</p><div class="acts"><button class="quiet" data-do="recheck">Try again</button><button class="quiet" data-do="newkey">Change the key</button><button class="quiet" data-do="unlink">Remove</button></div>' : (g.canPublish ? '<div class="golive"><div><b>Saved on Roblox</b><small>Players do not see it yet</small></div><button class="quiet" data-do="publish">Put it live</button></div>' : '') + '<p class="soft"><a href="' + esc(g.link) + '" target="_blank" rel="noopener">Open it on Roblox</a></p>'; if (!g.here) out += '<p class="soft">This game still needs its plan. Finish that on your computer, then you can build here.</p>'; }
      return out + '</div>';
    },
    me: function () { var look = document.documentElement.dataset.look || '', go = function (d, t, n) { return '<button class="line" data-do="' + d + '"><div>' + t + (n ? '<small>' + n + '</small>' : '') + '</div>' + icon('next') + '</button>'; };
      return '<div class="person"><div class="face">' + esc((S.name || '?')[0].toUpperCase()) + '</div><h1>' + esc(S.name || 'Signed in') + '</h1></div><section class="part" style="border-top:8px solid var(--under)"><div class="line"><span>Computer</span>' + (S.found ? '<b>' + esc(pcName()) + '</b>' : '<button class="more" data-do="connect">Connect</button>') + '</div><div class="line"><span>Roblox Studio</span><b>' + (S.found && S.home.studio.ok ? 'Open' : 'Opens when you build') + '</b></div></section>' +
        (S.cloud ? '<section class="part"><h2>Without the computer</h2>' + go('cloudy', S.cloud.games.length ? 'Connect another game' : 'Connect a game', 'Builds in a game saved on Roblox. No pictures, no test play.') + (S.cloud.games.length ? go('myai', 'Use my Claude or ChatGPT', 'With the subscription you have') : '') + (S.cloud.hasKey ? go('forget', 'Delete my Roblox key') : '') + '</section>' : '') +
        '<section class="part"><div class="line"><span>Colours</span><div class="pick3">' + [['', 'Phone'], ['light', 'Light'], ['dark', 'Dark']].map(function (x) { return '<button data-do="look" data-v="' + x[0] + '" class="' + (x[0] === look ? 'on' : '') + '" aria-pressed="' + (x[0] === look) + '">' + x[1] + '</button>'; }).join('') + '</div></div>' + install() + '<button class="line" data-do="out">Sign out</button></section>'; },
  };
  // ---------- as an app on the home screen ----------
  var ask = null, alone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); ask = e; if (S.page === 'me') draw(); });
  function install() { return alone ? '' : ask ? '<button class="line" data-do="install">Put Bricksmith on your home screen' + icon('next') + '</button>' : '<div class="line"><div>On your home screen<small>' + (/iPhone|iPad/.test(navigator.userAgent) ? 'In Safari press Share, then Add to Home Screen' : 'In the browser menu choose Add to Home screen') + '</small></div></div>'; }
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/app-sw.js', { scope: '/app', updateViaCache: 'none' }).catch(function () {});

  function bottom() {
    var t = function (d, i, n) { var on = S.page === (d === 'gohome' ? 'home' : d); return '<button data-do="' + d + '" class="' + (on ? 'on' : '') + '"' + (on ? ' aria-current="page"' : '') + '>' + (i ? icon(on ? i + 'on' : i) : '<span class="mine">' + esc((S.name || '?')[0].toUpperCase()) + '</span>') + n + '</button>'; };
    return '<nav class="bar">' + t('gohome', 'home', 'Home') + t('make', 'plus', 'New game') + t('me', '', 'You') + '</nav>';
  }
  function foot() {
    if (S.page === 'home' || S.page === 'me') return bottom();
    if (S.page === 'make') { var who = theAi(S.ai); return '<div class="order"><button class="main" data-do="new"' + ((who || !S.found) && S.draft.trim() && !S.busy ? '' : ' disabled') + '>' + (S.busy ? 'Starting…' : !S.found ? 'Save for my computer' : who ? 'Build with ' + esc(who.name) : 'Build') + '</button></div>'; }
    if (S.page !== 'game' || !S.game || S.game.now || !S.game.here) return ''; if (S.game.cloud && !S.game.ready) return '';
    var a = S.game.cloud ? null : theAi(S.game.ai) || theAi(S.home && S.home.ais.chosen);
    return '<div class="write"><div class="kind"><button data-do="kind" data-v="build" class="' + (S.kind === 'build' ? 'on' : '') + '" aria-pressed="' + (S.kind === 'build') + '">Build</button><button data-do="kind" data-v="ask" class="' + (S.kind === 'ask' ? 'on' : '') + '" aria-pressed="' + (S.kind === 'ask') + '">Ask</button>' + (a ? '<button class="chip" data-do="ais" aria-label="Choose the AI">' + logo(a.logo, a.name) + '<span>' + esc(a.name) + '</span></button>' : '') + '</div><div class="say"><textarea id="say" rows="1" aria-label="Write to your AI" placeholder="' + (S.kind === 'ask' ? 'Ask about your game' : 'What should come next?') + '">' + esc(S.say) + '</textarea><button class="go" data-do="send" aria-label="Send"' + (S.say.trim() && !S.busy ? '' : ' disabled') + '>' + icon('up') + '</button></div></div>';
  }
  var was = {}, shown = '';
  function put(el, key, html) { if (was[key] === html) return; var f = document.activeElement, id = f && el.contains(f) ? f.id : '', v = id && f.value, a = id && f.selectionStart, b = id && f.selectionEnd; el.innerHTML = was[key] = html; if (id && $(id)) { $(id).focus({ preventScroll: true }); if ('value' in $(id) && v != null) { $(id).value = v; try { $(id).setSelectionRange(a, b); } catch (e) {} } } }
  function draw() {
    if (S.page === 'login' && shown === 'login' && $('who') && !S.redo) { document.querySelector('.err').textContent = S.err; document.querySelector('#login .main').disabled = S.busy; document.querySelector('#login .main').textContent = S.busy ? 'Signing in…' : 'Sign in'; return; }
    var v = $('view'), end = v.scrollHeight - v.scrollTop - v.clientHeight < 90, name = S.page + S.id, fresh = shown !== name;
    put(v, 'view', pages[S.page]()); put($('foot'), 'foot', foot()); grow();
    if (S.page === 'game' && S.game && !S.game.now ? fresh || end : false) v.scrollTop = v.scrollHeight; else if (fresh) v.scrollTop = 0;
    if (S.page !== 'game' || S.game) shown = name;
  }
  function grow() { var t = $('say') || $('draft'); if (t) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; } }
  // ---------- thumbnails: the person's own AI invents them on the computer, this phone draws them ----------
  function coverSheet() {
    var c = S.cov, g = S.game; if (!c || !g || g.id !== c.id) return;
    var head = function (t) { return '<div class="ptop"><h2>' + t + '</h2><button class="round" data-do="coverx" aria-label="Close">' + icon('x') + '</button></div>'; }, who = theAi(g.ai || S.home.ais.chosen), err = c.err ? '<p class="err" role="alert">' + esc(c.err) + '</p>' : '';
    if (c.pics) return sheet(head('Pick one') + '<div class="picks">' + c.pics.map(function (x, i) { return '<button data-do="coverpick" data-i="' + i + '" aria-pressed="' + (i === c.pick) + '"><img src="' + x.url + '" alt="' + esc(x.name) + '">' + (i === c.pick ? '<i>' + icon('ok') + '</i>' : '') + '</button>'; }).join('') + '</div>' + (c.pics.length < c.many ? '<p class="soft">Drawing picture ' + (c.pics.length + 1) + ' of ' + c.many + '…</p>' : '') + err + '<button class="main" data-do="coveruse"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? 'Saving…' : 'Use this one') + '</button><div class="two"><button class="quiet" data-do="coversave">Save to phone</button><button class="quiet" data-do="covernew">Make new ones</button></div>');
    if (c.wait) return sheet(head('Making 3 pictures') + '<div class="who">' + (who ? logo(who.logo, who.name) : '') + '<div><b>' + (c.draws ? 'Your phone draws them' : (who ? esc(who.name) : 'Your AI') + ' thinks them up') + '</b><small>' + (c.draws ? 'A few seconds' : 'About a minute. You can close this.') + '</small></div></div><div class="road wait"></div>' + (c.draws ? '' : '<button class="quiet wide" data-do="coverstop">Stop</button>'));
    var have = (g.looks || []).filter(function (at) { return /^blob/.test(S.looks[g.id + at] || ''); }).reverse();
    sheet(head('Thumbnail') + '<div class="wish flat"><label for="coverwish">What should be on it? You can leave this empty.</label><textarea id="coverwish" placeholder="Me riding the whale, with the hunter behind us">' + esc(c.wish || '') + '</textarea></div>' + err + '<button class="main" data-do="covergo"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? 'One moment…' : 'Make 3 pictures' + (who ? ' with ' + esc(who.name) : '')) + '</button>' + (have.length ? '<h2 class="or">Or use one from your game</h2><div class="looks big">' + have.map(function (at) { return '<button data-do="coverlook" data-at="' + at + '"><img src="' + S.looks[g.id + at] + '" alt="Picture from your game"></button>'; }).join('') + '</div>' : ''));
  }
  /** Looks if the AI is done, and then draws. */
  function covering() {
    var g = S.game, c = S.cov, n = g && g.covers; if (!n || S.covBusy) return;
    if (!c || c.id !== g.id) { if (n.busy) S.cov = { id: g.id, wait: true, shut: true }; return; }
    if (!c.wait || n.busy) return;
    if (n.error) { c.wait = false; c.err = n.error; return c.shut ? toast(n.error) : coverSheet(); }
    S.covBusy = true; c.draws = true; if (!c.shut) coverSheet();
    pc('/app/cover?game=' + encodeURIComponent(g.id)).then(function (r) { c.many = r.pictures.length; return import('/app-draw.js?v=f62cf919').then(function (m) { var got = [];
      return m.draw(r.pictures, 1920, 1080, function (canvas, i) { return new Promise(function (ok, no) { canvas.toBlob(function (b) { if (!b) return no(new Error('Your phone could not draw the picture.')); got.push({ blob: b, url: URL.createObjectURL(b), name: r.pictures[i].name }); canvas.width = canvas.height = 1; c.pics = got; c.pick = c.pick || 0; if (!c.shut && S.cov === c) coverSheet(); ok(); }, 'image/jpeg', .92); }); }); }); })
      .then(function () { c.wait = false; if (c.shut && S.cov === c) toast('Your thumbnails are ready'); }, function (e) { c.wait = false; c.err = e.status || e.lost ? e.message : 'Your phone could not draw the pictures. Close other apps and try again.'; if (!c.shut && S.cov === c) coverSheet(); })
      .then(function () { S.covBusy = false; c.draws = false; });
  }
  function coverDone() { S.busy = false; S.cov = null; sheet(''); toast('This is your thumbnail now'); tick(true); }
  function coverSend(body) { if (S.busy) return; S.busy = true; coverSheet(); pc('/app/cover?game=' + encodeURIComponent(S.cov.id), body).then(coverDone, function (e) { S.busy = false; if (S.cov) { S.cov.err = e.message; coverSheet(); } }); }
  function sheet(html) { var was = $('sheet').hidden; if (!html || html.indexOf('ptop') < 0) S.pop = ''; $('sheet').className = html && was ? 'new' : ''; $('sheet').style.background = ''; $('sheet').innerHTML = html ? '<div class="up" role="dialog" aria-modal="true"><div class="grab"></div>' + html + '</div>' : ''; $('sheet').hidden = !html; }
  function away() { S.shut = S.shut || !!S.pop; S.set = null; if (S.cov) S.cov.shut = true; sheet(''); }
  // pull a sheet down to close it: from the line at the top, or anywhere when it is scrolled to its start
  var pull = null;
  $('sheet').addEventListener('touchstart', function (e) { var up = e.target.closest('.up'); pull = up && e.touches.length === 1 && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName) ? { up: up, y: e.touches[0].clientY, x: e.touches[0].clientX, d: 0, at: Date.now(), top: up.scrollTop <= 0, grab: !!e.target.closest('.grab,.ptop') } : null; }, { passive: true });
  $('sheet').addEventListener('touchmove', function (e) { if (!pull) return; var d = e.touches[0].clientY - pull.y; if (!pull.on) { if (Math.abs(d) < 6) return; if (d < 0 || !(pull.grab || pull.top) || Math.abs(e.touches[0].clientX - pull.x) > d) { pull = null; return; } pull.on = true; $('sheet').className = ''; pull.up.style.transition = 'none'; } if (e.cancelable) e.preventDefault(); pull.d = Math.max(0, d); pull.up.style.transform = 'translateY(' + pull.d + 'px)'; $('sheet').style.background = 'rgb(0 0 0/' + Math.max(0, .45 * (1 - pull.d / pull.up.offsetHeight)) + ')'; }, { passive: false });
  function drop() { var p = pull; pull = null; if (!p || !p.on) return; p.up.style.transition = 'transform .22s ease-out'; if (p.d > Math.min(140, p.up.offsetHeight / 3) || p.d > 30 && p.d / (Date.now() - p.at) > .5) { p.up.style.transform = 'translateY(100%)'; $('sheet').style.background = 'transparent'; setTimeout(function () { if (p.up.isConnected) away(); }, 200); } else { p.up.style.transform = ''; $('sheet').style.background = ''; } }
  $('sheet').addEventListener('touchend', drop); $('sheet').addEventListener('touchcancel', drop);
  function aiRows(list, cur) { return list.map(function (a) { return '<button class="ai' + (a.id === cur ? ' on' : '') + '" data-do="pick" data-id="' + esc(a.id) + '" aria-pressed="' + (a.id === cur) + '"><span class="face">' + (a.logo === 'team' ? '<span>' + esc(list.length - 1) + '</span>' : logo(a.logo, a.name)) + '</span><div><b>' + esc(a.name) + '</b><small>' + esc(a.note) + '</small></div>' + icon('ok') + '</button>'; }).join(''); }
  function aiSheet() {
    var cur = S.page === 'game' ? S.pick || S.game.ai || S.home.ais.chosen : S.ai;
    sheet('<h2>Who builds it?</h2><div class="ais">' + aiRows(S.home.ais.list, cur) + '</div>');
  }
  function run(body, then) { if (S.busy) return; if (inCloud(body.game)) { S.busy = true; draw(); return cloud('do', body).then(function (r) { S.busy = false; then && then(r); tick(true); }, function (e) { S.busy = false; S.stopping = false; toast(e.message); draw(); }); } if (S.noplan || !S.found) { S.stopping = false; return popup(); } S.busy = true; draw(); return pc('/app/do', body).then(function (r) { S.busy = false; then && then(r); tick(true); }, function (e) { S.busy = false; if (e.lost) { S.lost = true; S.found = false; } S.stopping = false; toast(e.message); draw(); }); }
  function open(id) { S.id = id; S.look = 0; S.page = 'game'; S.game = S.found && !inCloud(id) ? null : M.games[id] || null; S.full = {}; S.say = ''; S.pick = ''; S.stopping = false; draw(); tick(true); history.pushState({ game: id }, ''); }
  function home() { if (S.page === 'login') return; S.page = 'home'; S.id = ''; S.game = null; draw(); tick(true); }
  window.addEventListener('popstate', function () { if (!$('sheet').hidden) sheet(''); if (S.token) home(); });

  var acts = {
    again: function () { S.lost = false; S.fails = 0; S.shut = false; sheet(''); draw(); tick(true); }, connect: function () { if (!S.found) popup(); }, shut: function () { S.shut = true; sheet(''); }, install: function () { var a = ask; ask = null; if (a) a.prompt(); draw(); },
    drop: function (d) { S.wait = S.wait.filter(function (w) { return w.key !== d.k; }); remember(); draw(); }, resend: function (d) { var w = S.wait.find(function (x) { return x.key === d.k; }); if (!w) return; if (!S.found) return popup(); w.err = ''; remember(); draw(); post(); }, out: function () { if (confirm(S.wait.length ? 'Sign out? What waits for your computer is deleted.' : 'Sign out on this phone?')) signOut(); }, me: function () { if (S.page !== 'me') history.pushState({ me: 1 }, ''); S.page = 'me'; S.id = ''; draw(); }, gohome: function () { if (S.page !== 'home') home(); }, tab: function (d) { S.tab = d.v; draw(); }, idea: function (d) { S.draft = d.v; acts.make(); },
    make: function () { if (S.noplan) return popup(); S.page = 'make'; S.id = ''; history.pushState({ make: 1 }, ''); draw(); if (!S.draft && $('draft')) $('draft').focus(); }, home: function () { history.state ? history.back() : home(); },
    open: function (d) { open(d.id); }, ais: aiSheet, look1: function (d) { S.look = +d.at === (S.game.looks || []).slice(-1)[0] ? 0 : +d.at; draw(); }, zoom: function () { var i = document.querySelector('.look'); if (i) { $('sheet').innerHTML = '<button class="zoom" data-do="unzoom" aria-label="Close the picture"><img src="' + i.src + '" alt="Your game"></button>'; $('sheet').hidden = false; } }, unzoom: function () { sheet(''); }, kind: function (d) { S.kind = d.v; draw(); }, full: function (d) { S.full[d.i] = true; draw(); },
    pick: function (d) { if (S.page === 'game') { S.pick = d.id; S.game.ai = d.id; } else S.ai = d.id; sheet(''); draw(); },
    look: function (d) { if (d.v) document.documentElement.dataset.look = d.v; else delete document.documentElement.dataset.look; try { d.v ? localStorage.setItem('bs_look', d.v) : localStorage.removeItem('bs_look'); } catch (e) {} draw(); },
    new: function () { var t = S.draft.trim(); if (!t) return; if (S.noplan) return popup(); var b = { what: 'new', text: t, ai: S.ai, name: t.replace(/^(an?|the|make( me)?( an?)?|build( me)?( an?)?|i want( an?)?)\s+/i, '').split(/\s+/).slice(0, 4).join(' ').replace(/[.,!?;:]+$/, '').replace(/^./, function (c) { return c.toUpperCase(); }) }; if (!S.found) { S.draft = ''; S.tab = 'games'; home(); return hold(b); } run(b, function (r) { S.draft = ''; open(r.game); }); },
    send: function () { var t = S.say.trim(); if (!t) return; var b = { game: S.id, what: S.kind, text: t, ai: S.kind === 'build' ? S.pick : '' }, clear = function () { S.say = ''; if ($('say')) $('say').value = ''; S.pick = ''; }; if (!inCloud(S.id)) { if (S.noplan) return popup(); if (!S.found) { clear(); return hold(b); } } run(b, clear); },
    goon: function () { run({ game: S.id, what: 'goon' }); }, stop: function () { S.stopping = true; run({ game: S.id, what: 'stop' }); },
    cloudy: function () { S.shut = true; S.set = { at: S.cloud && S.cloud.hasKey ? 'link' : 'key' }; setup(); }, newkey: function () { S.set = { at: 'key', back: inCloud(S.id) ? S.id : '' }; setup(); }, unset: function () { S.set = null; sheet(''); },
    myai: function () { cloud('guests', {}).then(function (r) { guests(r); }, function (e) { toast(e.message); }); }, guest: function (d) { S.newGuest = d.v; cloud('guests', { add: d.v }).then(function (r) { guests(r); }, function (e) { toast(e.message); }); }, noguest: function (d) { if (confirm('Remove this connection? That AI cannot build here any more.')) cloud('guests', { remove: d.id }).then(function (r) { guests(r); }, function (e) { toast(e.message); }); },
    copy: function (d) { navigator.clipboard.writeText(d.v).then(function () { toast('Copied.'); }, function () { toast('Press and hold the address to copy it.'); sheet('<div class="ptop"><h2>The address</h2><button class="round" data-do="unset" aria-label="Close">' + icon('x') + '</button></div><code>' + esc(d.v) + '</code>'); }); },
    cover: function () { if (!S.found) return popup(); if (!S.cov || S.cov.id !== S.game.id) S.cov = { id: S.game.id }; S.cov.shut = false; coverSheet(); }, coverx: away, coverpick: function (d) { S.cov.pick = +d.i; coverSheet(); },
    covergo: function () { var c = S.cov; if (S.busy) return; c.wish = $('coverwish').value.trim(); c.err = ''; S.busy = true; coverSheet(); pc('/app/do', { what: 'cover', game: c.id, text: c.wish }).then(function () { S.busy = false; c.wait = true; S.game.covers = { busy: true }; coverSheet(); tick(true); }, function (e) { S.busy = false; c.err = e.message; coverSheet(); }); },
    coverstop: function () { var c = S.cov; S.cov = { id: c.id, wish: c.wish }; pc('/app/do', { what: 'nocover', game: c.id }).catch(function () {}); coverSheet(); }, covernew: function () { var c = S.cov; (c.pics || []).forEach(function (x) { URL.revokeObjectURL(x.url); }); S.cov = { id: c.id, wish: c.wish }; coverSheet(); },
    coverlook: function (d) { coverSend({ at: String(d.at) }); }, coveruse: function () { var f = new FileReader(); f.onload = function () { coverSend({ picture: f.result }); }; f.readAsDataURL(S.cov.pics[S.cov.pick].blob); },
    coversave: function () { var x = S.cov.pics[S.cov.pick], f = new File([x.blob], 'thumbnail.jpg', { type: 'image/jpeg' }); if (navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f] }).catch(function () {}); var a = document.createElement('a'); a.href = x.url; a.download = 'thumbnail.jpg'; a.click(); },
    all: function () { S.all = !S.all; draw(); },
    recheck: function () { run({ game: S.id, what: 'check' }); }, publish: function () { if (confirm('Give this version to your players now?')) run({ game: S.id, what: 'publish' }); },
    unlink: function () { if (!confirm('Remove this game from the app? It stays on Roblox.')) return; var id = S.id; cloud('unlink', { game: id }).then(function () { delete M.games[id]; if (S.cloud) S.cloud.games = S.cloud.games.filter(function (g) { return g.id !== id; }); home(); }, function (e) { toast(e.message); }); },
    forget: function () { if (!confirm('Delete your key and the talks with these games? The games stay on Roblox.')) return; cloud('unlink', { all: true }).then(function () { S.cloud = { hasKey: false, games: [] }; Object.keys(M.games).forEach(function (k) { if (inCloud(k)) delete M.games[k]; }); remember(); toast('Deleted.'); draw(); }, function (e) { toast(e.message); }); },
    undo: function () { if (confirm('Take the newest piece out of your game?')) run({ game: S.id, what: 'undo' }); },
  };
  document.addEventListener('click', function (e) { if (e.target === $('sheet')) return away(); var b = e.target.closest('[data-do]'); if (b && !b.disabled) acts[b.dataset.do](b.dataset); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') away(); });
  document.addEventListener('input', function (e) { var id = e.target.id; if (id !== 'say' && id !== 'draft') return; S[id] = e.target.value; grow(); var b = document.querySelector(id === 'say' ? '[data-do=send]' : '[data-do=new]'); if (b) b.disabled = !S[id].trim() || S.busy || (id === 'draft' && S.found && !S.ai); });
  document.addEventListener('submit', function (e) {
    e.preventDefault(); if (S.busy) return;
    if (e.target.id === 'cloudkey' || e.target.id === 'cloudlink') { // the key goes to the server once and is not kept on the phone
      var isKey = e.target.id === 'cloudkey', v = $(isKey ? 'rkey' : 'rlink').value.trim(), b = e.target.querySelector('.main'), say = e.target.querySelector('.err'); S.busy = true; b.disabled = true; b.textContent = 'One moment…'; say.textContent = '';
      cloud(isKey ? 'key' : 'link', isKey ? { key: v } : { link: v }).then(function (r) { S.busy = false; if (!isKey) { S.set = null; sheet(''); return open(r.game); } if (S.cloud) S.cloud.hasKey = true; if (S.set && S.set.back) { S.set = null; sheet(''); return run({ game: S.id, what: 'check' }); } S.set = { at: 'link' }; setup(); }, function (x) { S.busy = false; b.disabled = false; b.textContent = isKey ? 'Save the key' : 'Connect this game'; say.textContent = x.message; });
      return;
    }
    S.busy = true; S.err = ''; draw();
    account('POST', '/api/auth/login', { identifier: $('who').value.trim(), password: $('pw').value }).then(function (r) { S.busy = false; S.token = r.token; try { localStorage.setItem('bricksmith_token', r.token); } catch (x) {} recall(); S.name = (r.user || {}).username || ''; S.page = 'home'; draw(); tick(true); }, function (x) { S.busy = false; S.err = x.message; draw(); });
  });
  S.home = EMPTY; if (S.token) { recall(); tick(true); } else S.page = 'login';
  draw();
})();
