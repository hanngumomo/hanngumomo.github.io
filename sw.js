/* Hán ngữ cùng Momo · service worker: mở nhanh, học được khi mất mạng */
const V = 'momo-v1';
const CORE = ['./', 'index.html', 'games.html', 'vendor/supabase-2.120.0.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'audio/manifest.json'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== V + '-audio' && k !== V + '-font').map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function networkFirst(req) {
  const c = await caches.open(V);
  try {
    const r = await fetch(req);
    if (r && r.ok) c.put(req, r.clone());
    return r;
  } catch (err) {
    return (await c.match(req, { ignoreSearch: true })) || (await c.match('index.html')) || Response.error();
  }
}
async function cacheFirst(req, name) {
  const c = await caches.open(name);
  const hit = await c.match(req, { ignoreSearch: true });
  if (hit) return hit;
  const r = await fetch(req);
  if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone());
  return r;
}
async function staleWhileRevalidate(req, name) {
  const c = await caches.open(name);
  const hit = await c.match(req);
  const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => hit);
  return hit || net;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (/supabase\.co$/.test(u.hostname)) return; // đồng bộ luôn đi thẳng mạng
  if (u.origin === location.origin) {
    if (req.mode === 'navigate' || /\/(index|games)\.html$/.test(u.pathname) || u.pathname.endsWith('/') || /manifest\.json$/.test(u.pathname))
      return e.respondWith(networkFirst(req));
    if (/\/audio\/.*\.mp3$/.test(u.pathname)) return e.respondWith(cacheFirst(req, V + '-audio'));
    return e.respondWith(staleWhileRevalidate(req, V));
  }
  if (/fonts\.(googleapis|gstatic)\.com$|cdn\.jsdelivr\.net$/.test(u.hostname))
    return e.respondWith(staleWhileRevalidate(req, V + '-font'));
});
