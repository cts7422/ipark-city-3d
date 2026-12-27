// 한 번 연 뒤에는 기기에 저장해 두고, 열 때마다 바뀐 파일만 새로 받는다(바뀌지 않았으면 서버가 "그대로"라고만 답한다).
// 인터넷이 느리거나 끊기면 저장해 둔 것으로 연다. 3D 실내 영상(mp4)은 건드리지 않는다(브라우저가 본 것만 저장).
const C = 'ipark3d-1', A = 'ipark3d-app-1'
const CORE = ['./', 'style.css', 'app.js', 'world.js', 'data.js', 'three.js', 'poster.webp', 'ground.bin', 'mid.webp', 'far.webp', 'p4.webp', 'p3.webp', 'p5.webp', 'p6.webp', 'p1.webp', 'p2.webp', 'ds.webp', 'p1k.webp', 'nmap.webp', 'emap.webp', 'emap2.webp', 'smap.webp', 'lk.webp', 'hn.webp']
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => Promise.all(CORE.map(u => fetch(u, { cache: 'no-cache' }).then(r => r.ok && c.put(u === './' ? './' : u, r)).catch(() => { }))))) })
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('ipark3d-') && k !== C && k !== A).map(k => caches.delete(k)))).then(() => self.clients.claim())))
const fresh = (req, name, ms) => new Promise(done => {
  let over = false
  const hit = () => caches.open(name).then(c => c.match(req.url, { ignoreSearch: false })).then(r => r || (req.mode === 'navigate' ? caches.open(name).then(c => c.match('./')) : undefined))
  const t = setTimeout(() => hit().then(r => { if (r && !over) { over = true; done(r) } }), ms)
  fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(r => { clearTimeout(t); if (r.ok) { const k = r.clone(); caches.open(name).then(c => c.put(req.url, k)) } if (!over) { over = true; done(r) } })
    .catch(() => { clearTimeout(t); hit().then(r => { if (!over) { over = true; done(r || Response.error()) } }) })
})
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url)
  if (q.method !== 'GET' || u.origin !== location.origin || q.headers.has('range') || /\.mp4$/.test(u.pathname)) return
  const app = u.pathname.includes('/app/')
  e.respondWith(fresh(q, app ? A : C, app ? 6000 : 4000))
})
