/* Vibuff service worker (V4.7).
   Chỉ lo phần vỏ app cùng nguồn (HTML/CSS/JS/ảnh): lấy mạng trước, mất mạng thì dùng bản đã lưu.
   Không bao giờ lưu yêu cầu tới Supabase hay trang khác, nên dữ liệu cá nhân không nằm trong cache. */
const CACHE = 'vitalfit-shell-v7.7.0';
const SHELL = ['./', './index.html', './config.js', './manifest.webmanifest', './favicon.svg', './icon-192.png', './linh-vat/trau-nang-ta.webp'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('vitalfit-shell-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(async () => {
        const hit = await caches.match(req);
        if (hit) return hit;
        if (req.mode === 'navigate') return (await caches.match('./index.html')) || (await caches.match('./'));
        return Response.error();
      })
  );
});
