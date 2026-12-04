// Corthon service worker: çevrimdışı çalışma + bildirim tıklamaları
// Her yayında SURUM değişmeli; telefon böylece yeni sürümü alır.
const SURUM = 'corthon-v2.4.0';
const DOSYALAR = [
  './', 'index.html', 'app.css?v=2.4.0', 'js/app.js?v=2.4.0', 'js/app.js', 'js/icons.js', 'js/tour.js', 'js/core.js', 'js/ui.js', 'js/views.js', 'js/fx.js', 'js/notify.js',
  'manifest.json', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png', 'icons/badge-96.png', 'icons/icon.svg',
];

self.addEventListener('install', e => {
  self.skipWaiting();
  // tek dosya eksik olsa bile kurulum bozulmasın (eski sürümdeki hata buydu)
  e.waitUntil(caches.open(SURUM).then(c => Promise.all(DOSYALAR.map(u => c.add(new Request(u, { cache: 'reload' })).catch(err => console.warn('Önbelleğe alınamadı:', u, err))))));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== SURUM) await caches.delete(k);
    await self.clients.claim();
  })());
});

// Sayfa: önce ağ (güncel kalsın), yoksa önbellek. Diğer dosyalar: önce önbellek.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { const cp = r.clone(); caches.open(SURUM).then(c => c.put('index.html', cp)); return r; })
      .catch(() => caches.match('index.html').then(r => r || caches.match('./'))));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r.ok) { const cp = r.clone(); caches.open(SURUM).then(c => c.put(req, cp)); }
    return r;
  })));
});

// Bildirime / düğmesine tıklama
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const d = e.notification.data || {};
  const action = e.action || (d.taskId ? 'open' : '');
  e.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const scope = self.registration.scope;
    const client = list.find(c => c.url.startsWith(scope));
    if (client) {
      if (action && d.taskId) client.postMessage({ type: 'notif-action', action, taskId: d.taskId, d: d.d });
      return client.focus();
    }
    const q = action && d.taskId ? `?a=${action}&id=${encodeURIComponent(d.taskId)}&d=${d.d || ''}` : '';
    return self.clients.openWindow(scope + q);
  })());
});
