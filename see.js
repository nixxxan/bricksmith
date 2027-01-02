// Counts what happens on this page so the site can get better: how long, which part is on screen, what is clicked.
// It never sends what you type, who you are or a number that follows you to your next visit. Say no with your browser's "Do not track".
(function () {
  'use strict';
  var n = navigator, off = false; try { off = JSON.parse(localStorage.getItem('bricksmith_user') || '{}').plan === 'owner'; } catch (e) {} // our own visits do not count
  if (off || n.doNotTrack === '1' || n.globalPrivacyControl || n.webdriver || !n.sendBeacon) return;
  var API = ((window.BRICKSMITH || {}).API || 'https://bricksmith-accounts.riftbound-town-server.workers.dev') + '/api/see';
  var id = function () { var s = ''; crypto.getRandomValues(new Uint8Array(16)).forEach(function (b) { s += (b % 36).toString(36); }); return s; };
  var visit, fresh = 1, src = '';
  try { visit = sessionStorage.getItem('bs_visit'); src = sessionStorage.getItem('bs_src') || ''; if (!visit) { sessionStorage.setItem('bs_visit', visit = id()); var h = ''; try { h = new URL(document.referrer).hostname; } catch (e) {} src = new URLSearchParams(location.search).get('utm_source') || (h === location.hostname ? '' : h); sessionStorage.setItem('bs_src', src); } fresh = localStorage.getItem('bs_been') && !sessionStorage.getItem('bs_first') ? 0 : 1; if (fresh) { localStorage.setItem('bs_been', '1'); sessionStorage.setItem('bs_first', '1'); } } catch (e) { visit = visit || id(); }
  var me = { id: id(), visit: visit, page: location.pathname.replace(/\.html$/, '').replace(/^\/index$/, '/').replace(/(.)\/$/, '$1'), src: src, fresh: fresh, stay: 0, deep: 0, secs: [], clicks: [], marks: [] }, secs = {}, order = [], moved = Date.now(), dirty = true, sent = 0;
  var parts = function () { return Array.prototype.slice.call(document.querySelectorAll('section, main > header, header, footer')).filter(function (e) { return e.offsetHeight > 40 && !e.parentElement.closest('section'); }); };
  var name = function (e) { if (!e) return 'Page'; if (e.tagName === 'HEADER') return 'Menu'; if (e.tagName === 'FOOTER') return 'Bottom'; var h = e.querySelector('h1,h2'); return ((h && h.textContent) || e.id || 'Page').replace(/\s+/g, ' ').trim().slice(0, 40); };
  // names and emails that are shown on the page stay on the page
  var clean = function (t) { t = String(t || '').replace(/\s+/g, ' ').trim(); try { var u = JSON.parse(localStorage.getItem('bricksmith_user') || 'null'); if (u && [u.username, u.displayName, u.email, u.robloxUsername].some(function (x) { return x && t.toLowerCase().indexOf(String(x).toLowerCase()) >= 0; })) return '(their account)'; } catch (e) {} return /@/.test(t) ? '(their account)' : t.slice(0, 48); };
  var label = function (e) { return /^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName) ? 'Field: ' + (e.name || e.id || e.type) : clean(e.getAttribute('aria-label') || e.textContent || e.title || e.id || e.tagName.toLowerCase()) || e.tagName.toLowerCase(); };
  function mark(k, t) { if (me.marks.length < 20) { me.marks.push([k + (t ? ':' + String(t).replace(/\s+/g, ' ').slice(0, 80) : ''), me.stay]); dirty = true; send(); } }
  window.bsSee = mark;
  function send() { if (!dirty) return; dirty = false; sent = me.stay; me.secs = order.map(function (k) { return [k, secs[k]]; }); try { n.sendBeacon(API, new Blob([JSON.stringify(me)], { type: 'text/plain' })); } catch (e) {} }
  setInterval(function () {
    if (document.hidden || Date.now() - moved > 60000) return;
    me.stay++; dirty = true; var best = null, most = 0;
    parts().forEach(function (e) { var r = e.getBoundingClientRect(), k = name(e); if (order.indexOf(k) < 0) { order.push(k); secs[k] = 0; } var seen = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0); if (seen > most) { most = seen; best = k; } });
    if (best) secs[best]++; var all = document.documentElement.scrollHeight; me.deep = Math.max(me.deep, Math.min(100, Math.round((scrollY + innerHeight) / all * 100)));
    if (me.stay === 5 || me.stay === 15 || me.stay - sent >= 30) send();
  }, 1000);
  ['scroll', 'pointermove', 'keydown', 'touchstart'].forEach(function (k) { addEventListener(k, function () { moved = Date.now(); }, { passive: true, capture: true }); });
  addEventListener('click', function (ev) {
    moved = Date.now(); var t = ev.target; if (!t || !t.closest || !ev.isTrusted) return; var hit = t.closest('a,button,summary,label,input,select,textarea,video,[role=button]'), sec = t.closest('section') || t.closest('header') || t.closest('footer'), box = (sec || document.documentElement).getBoundingClientRect();
    if (me.clicks.length < 60) me.clicks.push([hit ? label(hit) : '', name(sec), (ev.clientX - box.left) / box.width * 100, (ev.clientY - box.top) / box.height * 100, me.stay, hit ? 0 : 1]); dirty = true;
    if (hit && hit.tagName === 'A' && /\/(releases\/)?download\/|\.zip($|\?)|\.dmg/.test(hit.href)) mark('download', /win/i.test(hit.href) ? 'Windows' : 'Mac'); else if (hit && hit.tagName === 'A') send();
  }, true);
  var began = false; addEventListener('focusin', function (e) { if (!began && e.target.matches && e.target.matches('input') && e.target.form) { began = true; mark('form'); } });
  document.addEventListener('copy', function () { mark('copy'); });
  document.addEventListener('play', function (e) { var v = e.target; if (v.controls && !v.autoplay && !v.dataset.seen) { v.dataset.seen = 1; mark('video', (v.currentSrc || '').split('/').pop().replace(/\?.*/, '')); } }, true);
  var errs = 0; addEventListener('error', function (e) { if (e.message && errs++ < 3) mark('error', clean(e.message)); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) send(); }); addEventListener('pagehide', send);
  if (!document.hidden) send();
})();
