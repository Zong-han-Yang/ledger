// 離線用：網頁本身與圖示存在手機裡，沒網路也能打開；有網路時一律先抓最新版
// 記帳資料不經過這裡（資料存在瀏覽器暫存與 Google 雲端硬碟）
const CACHE = 'ledger-v3';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon_20261219.png', 'icon.png'];

self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  // 只快取網頁、圖示、股價檔與字型；Google 登入、雲端硬碟、匯率等一律不經過這裡
  const mine = u.origin === location.origin && (r.mode === 'navigate' || /\/(index\.html|manifest\.webmanifest|icon[\w-]*\.png|prices\.json|invoice\.json)$/.test(u.pathname));
  const font = /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (!mine && !font) return;
  if (font) { // 字型：有就用存的
    e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => { const c = res.clone(); caches.open(CACHE).then(x => x.put(r, c)); return res; })));
    return;
  }
  // 網頁、股價：先上網抓最新，失敗才用存的
  e.respondWith(fetch(r).then(res => {
    if (res.ok) { const c = res.clone(); caches.open(CACHE).then(x => x.put(r.mode === 'navigate' ? 'index.html' : r, c)); }
    return res;
  }).catch(() => caches.match(r.mode === 'navigate' ? 'index.html' : r, { ignoreSearch: true })));
});
