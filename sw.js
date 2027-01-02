// 앱 파일을 통째로 저장해 두고 인터넷 없이도 열리게 한다. 파일이 바뀌면 V 도 바뀌어서 새 버전을 한꺼번에 받는다.
const V = 'f73bade175', C = 'quest-' + V, F = ["./", "style.css", "manifest.json", "font.woff2", "icon-192.png", "icon-512.png", "icon-maskable.png", "js/app.js", "js/beasts.js", "js/config.js", "js/data.js", "js/engine.js", "js/fire.js", "js/hero.js", "js/items.js", "js/lands.js", "js/pixel.js", "js/scene.js", "js/store.js", "js/sync.js", "js/web.js"];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('quest-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(C).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
