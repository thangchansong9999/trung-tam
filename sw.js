/* Cho phép mở app khi mất mạng. Có mạng thì luôn lấy bản mới nhất trên GitHub. */
const KHO = 'trung-tam-v2';
const TEP = ['./', 'index.html', 'app.css', 'config.js', 'qr.js', 'loi.js', 'app.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
const GOC = new URL('./', self.location).href;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(KHO).then((k) => k.addAll(TEP.map((t) => new Request(t, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ds) => Promise.all(ds.filter((t) => t.startsWith('trung-tam-') && t !== KHO).map((t) => caches.delete(t)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // Chỉ xử lý file của app này; không đụng tới máy chủ hay các app khác cùng tên miền.
  if (e.request.method !== 'GET' || !url.href.startsWith(GOC)) return;
  const khoa = e.request.mode === 'navigate' ? 'index.html' : url.origin + url.pathname;
  e.respondWith((async () => {
    const kho = await caches.open(KHO);
    const mang = fetch(e.request.mode === 'navigate' ? khoa : e.request, { cache: 'no-cache' }).then((r) => {
      if (r.ok) kho.put(khoa, r.clone());
      return r;
    });
    const cu = await kho.match(khoa);
    if (!cu) return mang;
    // Mạng chậm quá 3 giây thì mở bản đã lưu trước.
    return Promise.race([
      mang.then((r) => (r.ok ? r : cu)).catch(() => cu),
      new Promise((ok) => setTimeout(() => ok(cu), 3000))
    ]);
  })());
});
