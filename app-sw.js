// The phone app opens without internet too. Only its own files are kept here, never your account, your games or answers of a server.
const NAME = 'bs-app-9', FILES = ['/app', '/app.css', '/app.js', '/app-look.js', '/config.js', '/favicon.svg', '/fonts/archivo-black-latin-400-normal.woff2', '/app.webmanifest', '/img/app-180.png', '/img/ai/claude.svg', '/img/ai/gemini.svg', '/img/ai/openai.svg', ...[400, 600, 700, 800].map((w) => `/fonts/archivo-latin-${w}-normal.woff2`), ...['eggs', 'dragon', 'volcano', 'treasure', 'monster', 'scythe'].map((n) => `/img/ideas/${n}.webp`)];
self.addEventListener('install', (e) => e.waitUntil(caches.open(NAME).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => /^bs-app-/.test(x) && x !== NAME).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const key = u.pathname.replace(/\.html$/, ''); if (!FILES.includes(key)) return;
  // the newest file when there is internet, the kept one when there is none
  e.respondWith(fetch(e.request.mode === 'navigate' ? e.request : new Request(e.request, { cache: 'no-cache' })).then((r) => { if (r.ok && !r.redirected) { const c = r.clone(); e.waitUntil(caches.open(NAME).then((x) => x.put(key, c))); } return r; }).catch(() => caches.match(key).then((r) => r || Response.error())));
});
