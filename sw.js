// Minimal service worker: makes the app installable. Network-first; never caches API calls.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then(r => {
      const copy = r.clone();
      caches.open('radd-v31').then(c => c.put(e.request, copy)).catch(() => {});
      return r;
    }).catch(() => caches.match(e.request))
  );
});

self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (_) {}
  e.waitUntil(self.registration.showNotification(d.title || 'رَدّ', { body: d.body || '', icon: 'icon-192.png', badge: 'icon-96.png', data: { url: d.url || '#/chats' }, dir: 'rtl', lang: 'ar', tag: d.url || 'radd' }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const hash = (e.notification.data && e.notification.data.url) || '#/chats';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) { if ('focus' in c) { c.navigate(new URL('index.html' + hash, self.registration.scope).href).catch(() => {}); return c.focus(); } }
    return self.clients.openWindow(new URL('index.html' + hash, self.registration.scope).href);
  }));
});
