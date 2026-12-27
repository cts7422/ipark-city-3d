// 한 번 연 뒤에는 기기에 저장해 두고, 열 때마다 바뀐 파일만 새로 받는다(바뀌지 않았으면 서버가 "그대로"라고만 답한다).
// 인터넷이 느리거나 끊기면 저장해 둔 것으로 연다. 3D 실내 영상(mp4)은 건드리지 않는다(브라우저가 본 것만 저장).
const C = 'ipark3d-2', A = 'ipark3d-app-2'
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('ipark3d-') && k !== C && k !== A).map(k => caches.delete(k)))).then(() => self.clients.claim())))
const save = (name, url, res) => caches.open(name).then(c => c.put(url, res).then(() => { // 같은 파일의 옛 판(주소 끝 번호만 다른 것)은 지운다
  const u = new URL(url); if (!u.search) return
  return c.keys().then(ks => Promise.all(ks.filter(k => { const q = new URL(k.url); return q.pathname === u.pathname && q.search !== u.search }).map(k => c.delete(k))))
})).catch(() => { })
const fresh = (req, name, ms) => new Promise(done => {
  let over = false
  const hit = () => caches.open(name).then(c => c.match(req.url).then(r => r || c.match(req.url, { ignoreSearch: true })))
  const t = setTimeout(() => hit().then(r => { if (r && !over) { over = true; done(r) } }), ms)
  fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(r => { clearTimeout(t); if (r.ok) save(name, req.url, r.clone()); if (!over) { over = true; done(r) } })
    .catch(() => { clearTimeout(t); hit().then(r => { if (!over) { over = true; done(r || Response.error()) } }) })
})
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url)
  if (q.method !== 'GET' || u.origin !== location.origin || q.headers.has('range') || /\.mp4$/.test(u.pathname)) return
  const app = u.pathname.includes('/app/')
  e.respondWith(fresh(q, app ? A : C, app ? 6000 : 4000))
})
