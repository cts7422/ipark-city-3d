// 4단지 상담용 3D 조감도: 화면 조작, 동·호 선택, 거실 뷰, 햇빛
import * as T from './three.js?a=bd518892'
import D from './data.js?a=bd518892'
import { MAIN, build, sky, units, towers, boxes, topOf, floorY, FLH, PADY, STATION, ground, setNight, TYPES, lightTypes, PLAN, PLACES, moveTrains, LIFE, PF } from './world.js?c=6c70ec2b'
const $ = i => document.getElementById(i), V = (x, y, z) => new T.Vector3(x, y, z), cl = (v, a, b) => Math.min(b, Math.max(a, v)), RM = matchMedia('(prefers-reduced-motion:reduce)').matches
// 손가락으로 쓰는 기기(태블릿·휴대폰)는 그래픽이 약하므로 첫 그리기를 가볍게: 그림자 판 2048, 주변 지도 그림은 2/3 크기(mid_s.webp). 컴퓨터는 그대로
const AV = {"calm0.webp":"a92f62b3","calm1.webp":"81a58a38","calm2.webp":"9e8058aa","calm3.webp":"80157708","ds.webp":"bd518892","emap.webp":"bd518892","emap2.webp":"bd518892","far.webp":"bd518892","hn.webp":"bd518892","lk.webp":"bd518892","mid.webp":"bd518892","mid_s.webp":"bd518892","mid_t.webp":"1ba2c0ef","nmap.webp":"bd518892","p1.webp":"bd518892","p1_t.webp":"9a29b0ea","p1k.webp":"bd518892","p2.webp":"bd518892","p2_t.webp":"bbb486d5","p3.webp":"bd518892","p3_t.webp":"8443e109","p4.webp":"bd518892","p5.webp":"bd518892","p5_t.webp":"6e45fa84","p6.webp":"bd518892","p6_t.webp":"304ca20c","poster.webp":"bd518892","smap.webp":"bd518892"}
const WEAK = matchMedia('(pointer: coarse)').matches || new URLSearchParams(location.search).has('lite'), SHADOW = WEAK ? 2048 : 4096
const R = new T.WebGLRenderer({ canvas: $('cv'), antialias: true, powerPreference: 'high-performance' })
R.setPixelRatio(Math.min(devicePixelRatio, 1.75)); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.02
const S = new T.Scene(), cam = new T.PerspectiveCamera(34, 1, 1, 12000); S.fog = new T.Fog(0xcfdde6, 700, 3100)
const SK = sky(); S.add(SK)
const hemi = new T.HemisphereLight(0xe4effa, 0x8c8f78, .95), sun = new T.DirectionalLight(0xfff1dc, 3.1); S.add(hemi, sun, sun.target)
sun.castShadow = true; sun.shadow.mapSize.set(SHADOW, SHADOW); sun.shadow.bias = -.0004; sun.shadow.normalBias = .6
let W, H, dirty = true, G = {}
let touched = 0; const draw = () => { dirty = true; touched = performance.now() }
const shadow = () => { R.shadowMap.needsUpdate = true; draw() }

/* 햇빛: 천안 위도 36.87, 경도 127.15 */
const LAT = 36.87 * Math.PI / 180
export function sunAt(day, hour) {
  const B = 2 * Math.PI * (day - 81) / 364, eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B), dec = 23.45 * Math.PI / 180 * Math.sin(2 * Math.PI * (284 + day) / 365), ha = (hour + (127.15 - 135) / 15 + eot / 60 - 12) * 15 * Math.PI / 180
  const y = Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(ha), x = -Math.cos(dec) * Math.sin(ha), n = Math.cos(LAT) * Math.sin(dec) - Math.sin(LAT) * Math.cos(dec) * Math.cos(ha)
  return V(x, y, -n) // 동 +x, 북 -z
}
const OTH = [1, 2, 3, 5, 6], ALL = [1, 2, 3, 4, 5, 6]
let day = 355, hour = 14
function setSun() {
  updateDaylight()
  const d = sunAt(day, hour), up = Math.max(d.y, .02), w = cl(1 - up / .32, 0, 1); d.normalize()
  const wide = OTH.some(k => G[k]?.visible), r = wide ? 430 : 260, c = wide ? V(-60, 0, 120) : V(0, 0, 10)
  sun.position.copy(c).addScaledVector(V(d.x, Math.max(d.y, .06), d.z), 1100); sun.target.position.copy(c); Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 200, far: 2100 }); sun.shadow.camera.updateProjectionMatrix()
  // 해가 지면 노을을 지나 밤으로. 밤에는 약한 달빛, 집집마다 켜진 불, 가로등
  const el = d.y, nt = cl((.05 - el) / .2, 0, 1), day1 = cl((el - .005) / .07, 0, 1), late = hour >= 23 || hour < 5 ? .16 : hour >= 22 ? .36 : hour < 7 ? .3 : .55
  const N = c => new T.Color(c), moon = nt > .5
  if (moon) sun.position.copy(c).addScaledVector(V(-.45, .72, .53), 1100)
  sun.color.setHex(moon ? 0x9dbbe8 : 0xfff3e2); if (!moon) sun.color.lerp(N(0xffb572), w); sun.intensity = moon ? (nt - .5) * 2 : (3.1 - w * .9) * day1
  hemi.color.setHex(0xe4effa).lerp(N(0xffb27a), w * .55 * (1 - nt)).lerp(N(0x6f8fc8), nt); hemi.groundColor.setHex(0x8c8f78).lerp(N(0x2b3038), nt); hemi.intensity = (.95 - w * .25) * (1 - nt) + .85 * nt; S.environmentIntensity = .42 * (1 - nt) + .09 * nt
  const u = SK.material.uniforms; u.sun.value.copy(d); u.warm.value = w * .9; u.night.value = nt; S.fog.color.setHex(0xcfdde6).lerp(N(0xf0cda8), w * .8).lerp(N(0x131c2b), nt); setNight(nt, late)
  const h = Math.floor(hour) % 24, m = Math.round((hour % 1) * 60), nm = h < 1 ? '밤' : h < 6 ? '새벽' : h < 12 ? '오전' : h < 13 ? '낮' : h < 18 ? '오후' : h < 20 ? '저녁' : '밤'; $('hh').textContent = `${nm} ${h % 12 || 12}시${m ? ' ' + m + '분' : ''}`; shadow()
}

/* 상자와 광선 */
function hit(o, d, skip, max = 1e9) {
  let best = null; for (const b of boxes) {
    if (skip && skip(b)) continue
    const x = o.x - b.x, z = o.z - b.z, p = [[x * b.ux + z * b.uz, d.x * b.ux + d.z * b.uz, b.hw], [x * b.nx + z * b.nz, d.x * b.nx + d.z * b.nz, b.hd], [o.y - (b.y0 + b.y1) / 2, d.y, (b.y1 - b.y0) / 2]]; let a = 1e-3, e = max
    for (const [q, v, h] of p) { if (Math.abs(v) < 1e-9) { if (Math.abs(q) > h) { a = 1; e = 0; break } continue } let s = (-h - q) / v, t = (h - q) / v; if (s > t) [s, t] = [t, s]; a = Math.max(a, s); e = Math.min(e, t); if (a > e) break }
    if (a <= e && (!best || a < best.d)) best = { d: a, b: b.b }
  } return best
}
/* 거실 창: 정면(m)과, 84B·102B는 옆 창(s) */
function win(u, f) {
  const n = u.corner ? u.e : u.nr, y = u.y + floorY(f)
  const pl = PLAN[u.t]
  if (!u.corner) { const s = pl ? ((u.mir ? 1 - pl.gc : pl.gc) - .5) * u.L * sideSign(u) : (u.n % 2 ? 1 : -1) * u.L * .07 * sideSign(u); return { m: { p: V(u.c[0] + u.al[0] * s + n[0] * u.fr, y, u.c[1] + u.al[1] * s + n[1] * u.fr), n } } }
  const k = u.fr - pl.gc * (u.fr + u.bk), c = [u.c[0] + u.nr[0] * k, u.c[1] + u.nr[1] * k], h = u.L * (.5 - pl.hc)
  return { m: { p: V(c[0] + n[0] * u.L / 2, y, c[1] + n[1] * u.L / 2), n }, s: { p: V(u.c[0] + n[0] * h + u.nr[0] * u.fr, y, u.c[1] + n[1] * h + u.nr[1] * u.fr), n: u.nr } }
}
const sideSign = u => u.al[0] * u.nr[1] - u.al[1] * u.nr[0] > 0 ? 1 : -1
const DIR = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'], az = n => (Math.atan2(n[0], -n[1]) * 180 / Math.PI + 360) % 360, dirName = n => DIR[Math.round(az(n) / 45) % 8] + '향'
function facts(u, f) {
  const w = win(u, f), o = w.m.p.clone(); o.y += 1.5; const n = w.m.n, a0 = Math.atan2(n[1], n[0]); o.x += n[0] * .3; o.z += n[1] * .3
  const front = hit(o, V(n[0], 0, n[1])); let open = 0; for (let i = -45; i <= 45; i += 3) { const a = a0 + i * Math.PI / 180, h = hit(o, V(Math.cos(a), 0, Math.sin(a)), null, 200); if (!h) open++ }
  let min = 0; const L = [w.m, w.s].filter(Boolean); for (let h = 8 + 1 / 12; h < 16; h += 1 / 6) { const d = sunAt(355, h); if (d.y < .02) continue; for (const q of L) { if (d.x * q.n[0] + d.z * q.n[1] < .05) continue; if (!hit(V(q.p.x + q.n[0] * .3, q.p.y + 1.2, q.p.z + q.n[1] * .3), d)) { min += 10; break } } }
  return { front, open: Math.round(open / 31 * 100), min }
}
const hm = m => m < 10 ? '거의 없음' : `약 ${Math.floor(m / 60) ? Math.floor(m / 60) + '시간' : ''}${m % 60 ? ' ' + m % 60 + '분' : ''}`

/* 카메라 */
const view = { x: 5, y: 32, z: 0, d: 620, yaw: .5, tilt: 1.0 }, goal = { ...view }; let mode = 'sky', fly = null
const PRE = { all: { x: 5, y: 32, z: 5, d: 560, yaw: .5, tilt: 1.0 }, top: { x: 2, y: 5, z: 5, d: 620, yaw: 0, tilt: .02 }, south: { x: 5, y: 40, z: 0, d: 560, yaw: .08, tilt: 1.2 }, west: { x: 0, y: 40, z: 0, d: 580, yaw: -1.35, tilt: 1.16 }, north: { x: 0, y: 40, z: 10, d: 580, yaw: 2.9, tilt: 1.14 }, sta: { x: STATION.x - 6, y: 10, z: STATION.z, d: 112, yaw: -1.4, tilt: 1.45 } }
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a))
function to(p, ms = 900) { const s = { ...view }, e = { ...view, ...p }; e.yaw = s.yaw + wrap(e.yaw - s.yaw); if (RM) ms = 1; fly = { s, e, t: performance.now(), ms }; draw() }
const room = new T.Group(); room.visible = false; S.add(room)
const CLIP = [0, 1, 2, 3, 4, 5].map(() => new T.Plane(new T.Vector3(0, 1, 0), 1e9)); R.localClippingEnabled = true
const look = { yaw: 0, tilt: 0 }; let cur = null, floor = 15, spot = 'in', base = null
// 거실에서 서 있는 자리: back 창에서 물러난 거리, lat 창 앞 좌우, z 확대
const at = { back: 2.3, lat: 0, z: 1 }; let walk = null
// 창밖: 지금 보는 창(정면이든 옆 창이든)의 유리 밖으로 몸을 내민 자리. 벽과 창틀에 가리지 않고 좌우로 거의 180도, 아래까지 볼 수 있다(팀장님 1/1: 양창 호실의 옆 창에서 바깥을 더 넓게)
let outv = false; const OUT = -1.5
function setOut(on, now) { outv = on; push = 0; const b = $('outv'); if (b) b.classList.toggle('on', on); if (on) { settle(); const e = { back: OUT, lat: cl(at.lat, -winW() / 2 + .35, winW() / 2 - .35), z: 1 }; if (now) Object.assign(at, e); /* 끌다가 나갈 때는 바로(걷는 동안에는 손가락이 안 먹으므로) */ else walk = { s: { ...at, ...look }, e: { ...e, yaw: look.yaw, tilt: look.tilt }, t: performance.now() }; draw() } }
let push = 0
const roomW = () => { const p = PLAN[cur.t]; return p ? (spot === 'side' ? p.side : p.room) : cur.t.startsWith('84') ? 4.5 : 4.9 }, winW = () => { const p = PLAN[cur.t]; return p ? (spot === 'side' ? p.swin : p.win) : roomW() - .48 }, DOWN = -.13, SPOTS = { in: [2.3, 0, 0, DOWN], left: [.3, -1, -.45, 0], mid: [.3, 0, 0, 0], right: [.3, 1, .45, 0], side: [2.3, 0, 0, DOWN] }
const dualLiving = u => u && u.corner && ((u.b === 401 && u.n === 2 && u.t === '84B') || (u.b === 404 && u.n === 3 && u.t === '102B'))
function stand(jump) { const [b0, s, yaw, tilt] = SPOTS[spot], inn = b0 > 1, back = inn ? b0 * roomW() / 4.5 : b0, z = inn ? .7 : 1, e = { // 안쪽에서는 창 전체와 벽, 천장, 바닥이 함께 보이게 (팀장님 사진 기준)
    back, lat: s * winW() / 3, z, yaw, tilt }
  // 84B·102B(거실 2면 개방): 처음 설 때 정면 창과 옆 창이 한 화면에 함께 보이게 뒤로 물러나 옆 창 쪽으로 조금 돌아선다
  if (spot === 'in' && cur.corner && PLAN[cur.t]) { const n = cur.e, o = cur.nr, sg = -n[1] * o[0] + n[0] * o[1] > 0 ? 1 : -1; e.back = 4.5; e.lat = -sg * roomW() * .24; e.yaw = sg * .46; e.z = .62
    if (dualLiving(cur)) {
      e.back = 5.12
      e.lat = -sg * roomW() * .30
      e.yaw = sg * (cur.t === '102B' ? .484 : .448)
      e.tilt = -.065
    }
  }
  if (jump || RM) { walk = null; look.yaw = e.yaw; look.tilt = e.tilt; Object.assign(at, { back: e.back, lat: e.lat, z: e.z }) } else walk = { s: { ...at, ...look }, e, t: performance.now() }; draw() }
function place() {
  const port = W < H
  if (mode === 'sky') {
    cam.fov = port ? 46 : 34; const st = Math.sin(view.tilt)
    S.fog.near = view.d + 2500; S.fog.far = view.d + 14000 // 축소해도 뿌옇게 되지 않게: 안개는 보는 곳보다 훨씬 먼 곳에서만
    cam.near = Math.max(1, view.d * .03); cam.position.set(view.x + view.d * st * Math.sin(view.yaw), view.y + view.d * Math.cos(view.tilt), view.z + view.d * st * Math.cos(view.yaw)); cam.position.y = Math.max(cam.position.y, 6); cam.up.set(view.tilt < .1 ? -Math.sin(view.yaw) : 0, view.tilt < .1 ? 0 : 1, view.tilt < .1 ? -Math.cos(view.yaw) : 0); cam.lookAt(view.x, view.y, view.z)
    cam.setViewOffset(W, H, cur ? Math.min(90, W * .08) : Math.min(40, W * .05), 0, W, H)
  } else {
    S.fog.near = 700; S.fog.far = 3100
    cam.clearViewOffset()
    let lens = Math.tan((port ? 39 : 30) * Math.PI / 180)
    if (dualLiving(cur) && !outv && at.back > 1) {
      // 두 창 끝까지 보이는 수평 화각을 유지하고 창가로 갈 때 기존 화각으로 복귀한다.
      const fit = cl(.62 * Math.tan(cur.t === '102B' ? .624 : .59) * H / W, .437, 1.13)
      lens += (fit - lens) * cl((at.back - 1) / 4.12, 0, 1)
    }
    cam.fov = 360 / Math.PI * Math.atan(lens / at.z); cam.near = .08; room.visible = at.back > -.05; /* 창밖으로 나가면 방(벽·창틀)은 그리지 않는다 */ const n = base.n; cam.position.set(base.p.x - n[0] * at.back - n[1] * at.lat, base.p.y + 1.52, base.p.z - n[1] * at.back + n[0] * at.lat); const a = Math.atan2(n[1], n[0]) + look.yaw; cam.up.set(0, 1, 0); cam.lookAt(cam.position.x + Math.cos(a) * Math.cos(look.tilt), cam.position.y + Math.sin(look.tilt), cam.position.z + Math.sin(a) * Math.cos(look.tilt))
  } cam.aspect = W / H; cam.updateProjectionMatrix(); cam.updateMatrixWorld()
}

/* 고른 집을 가리는 동은 투명하게 */
const gm = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .2, depthWrite: false }), ge = new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .55 }), ghosts = {}
function ghost() {
  const T1 = cur && mode === 'sky' ? sel.p : null
  for (const t of Object.values(towers)) {
    if (!t.g) continue; let hide = false
    if (T1 && t.b !== cur.b) { const o = cam.position, L = cur.L / 2; hide = [[0, T1.y - 4], [L, T1.y - 4], [-L, T1.y - 4], [0, T1.y + 14], [0, cur.y + 12]].some(([s, y]) => { const d = V(T1.x + cur.al[0] * s, y, T1.z + cur.al[1] * s).sub(o), l = d.length(); return !!hit(o, d.divideScalar(l), b => b.b !== t.b, l) }) }
    t.g.visible = !hide; let q = ghosts[t.b]
    if (hide && !q) { q = ghosts[t.b] = new T.Group(); for (const b of boxes) if (b.b === t.b) { const m = new T.Mesh(new T.BoxGeometry(b.hw * 2, b.y1 - b.y0, b.hd * 2), gm); m.position.set(b.x, (b.y0 + b.y1) / 2, b.z); m.rotation.y = -Math.atan2(b.uz, b.ux); const e = new T.LineSegments(new T.EdgesGeometry(m.geometry), ge); m.add(e); q.add(m) } t.g.parent.add(q) }
    if (q) q.visible = hide
  }
}

/* 이름표 */
const tags = []; function tag(html, cls, p, show) { const e = document.createElement('div'); e.innerHTML = html; e.className = cls; $('tags').append(e); tags.push({ e, p, show }) ; return tags.at(-1) }
let sel, staTag
function label() {
  const v = V(0, 0, 0), used = [], K = mode === 'sky' ? cl(520 / view.d, .5, 1) : 1; for (const t of tags) { // 축소하면 글자도 함께 작아지고, 많이 축소하면 동 표시는 숨긴다
    let on = t.show() && !(t.b && mode === 'sky' && view.d > 1000); if (on) {
      v.copy(t.p); if (mode === 'home') v.y = Math.min(v.y, cam.position.y + Math.hypot(v.x - cam.position.x, v.z - cam.position.z) * .2); const dist = v.distanceTo(cam.position); v.project(cam); on = v.z < 1 && Math.abs(v.x) < 1.02 && Math.abs(v.y) < 1.02
      if (on && mode === 'home') { const o = cam.position, d = t.p.clone().setY(Math.min(t.p.y, o.y + Math.hypot(t.p.x - o.x, t.p.z - o.z) * .2)).sub(o), l = d.length(); d.divideScalar(l); const h = hit(V(o.x, o.y, o.z), d, b => b.b === cur.b, l - (t.r || 25)); if (h && h.b !== t.b) on = false; const n = base.n, f = d.x * n[0] + d.z * n[1], k = at.back / f, mpp = k * 2 * Math.tan(cam.fov * Math.PI / 360) / H, hw = t.b ? 0 : ((t.w ||= t.e.offsetWidth || 90) / 2 + 4) * mpp; if (f < .02 || Math.abs(at.lat + (d.z * n[0] - d.x * n[1]) * k) > winW() / 2 - .06 - hw || 1.52 + d.y * k + (t.b ? 0 : 30 * mpp) > 2.35) on = false } // 시설 이름은 글자 전체가 창 안에 들어올 때만
      if (on && mode === 'sky' && !t.b && !t.pri && view.d < 260) { const o = cam.position, d = t.p.clone().sub(o), l = d.length(); d.divideScalar(l); if (hit(V(o.x, o.y, o.z), d, null, l - 8)) on = false } // 가까이 볼 때 건물에 가려진 이름은 숨김
      if (on) { const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H, w = ((t.w ||= t.e.offsetWidth || 90) / 2 + 3) * K; if (!t.pri && (y < (cur ? 150 : 92) || x + w > W - (cur && mode === 'sky' ? 230 : 100))) on = false; else if (!t.pri && used.some(q => Math.abs(q[0] - x) < q[2] + w && Math.abs(q[1] - y) < 34 * K)) on = false; else { used.push([x, y, w]); t.sx = x; t.sy = y; t.e.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%) scale(${K})`; if (t.dist) t.dist.textContent = Math.round(dist / 10) * 10 + 'm' } }
    } t.on = on; t.e.style.visibility = on ? 'visible' : 'hidden'
  }
}

/* 거실 상자 */
const FRAME = 0x3b4046 /* 창틀 색: 짙은 색 (은색은 0xb4bac0) */
const bm = c => new T.MeshBasicMaterial({ color: c, side: T.DoubleSide, fog: false, toneMapped: false })
const floorMat = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 4; i++)for (let j = 0; j < 4; j++) { const v = 214 + r() * 9; x.fillStyle = `rgb(${v},${v - 5},${v - 12})`; x.fillRect(i * 128, j * 128, 128, 128); x.strokeStyle = 'rgba(150,140,125,.28)'; for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(i * 128 + r() * 128, j * 128); x.lineTo(i * 128 + r() * 128, j * 128 + 127); x.lineWidth = .6 + r() * 1.6; x.stroke() } x.strokeStyle = 'rgba(140,130,118,.7)'; x.lineWidth = 2; x.strokeRect(i * 128, j * 128, 128, 128) } const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, 'rgba(255,255,255,.28)'); g.addColorStop(1, 'rgba(70,58,45,.30)'); x.fillStyle = g; x.fillRect(0, 0, 512, 512); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return new T.MeshBasicMaterial({ map: t, side: T.DoubleSide, fog: false, toneMapped: false }) })()
// 두 면에서 들어오는 확산광. 실내 시각화에만 사용한다.
const dualFloor = floorMat.clone()
dualFloor.vertexColors = true
function updateDaylight() {
  if (mode !== 'home' || !dualLiving(cur)) return
  const floor = room.children[0]
  if (floor?.material !== dualFloor) return
  const d = sunAt(day, hour).normalize(), exposure = cl(d.y * 5, 0, 1)
  const light = n => exposure * (.12 + .21 * Math.max(0, d.x*n[0] + d.z*n[1]))
  const front = spot === 'side' ? cur.nr : cur.e, side = spot === 'side' ? cur.e : cur.nr
  const sign = Math.sign(front[0]*side[1] - front[1]*side[0])
  const color = floor.geometry.attributes.color
  for (let i=0;i<4;i++) {
    const value = .52 + .26*exposure + (i<2 ? light(front) : 0) + ((i%2 ? 1 : -1) === sign ? light(side) : 0)
    color.setXYZ(i, value, value, value*(1.04-.06*exposure))
  }
  color.needsUpdate = true
}
function makeRoom(u) {
  room.clear(); const w = roomW(), h = 2.4, d = 5.6, fr = bm(FRAME), wall = bm(0xeeebe4), P = (W_, H_, m, x, y, z, ry = 0, rx = 0) => { const q = new T.Mesh(new T.PlaneGeometry(W_, H_), m); q.position.set(x, y, z); q.rotation.set(rx, ry, 0, 'YXZ'); room.add(q) }, B = (a, b, c, x, y, z, m = fr) => { const q = new T.Mesh(new T.BoxGeometry(a, b, c), m); q.position.set(x, y, z); room.add(q) }
  const grad = (a, b) => { const c = document.createElement('canvas'); c.width = 8; c.height = 128; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, 8, 128); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return new T.MeshBasicMaterial({ map: t, side: T.DoubleSide, fog: false, toneMapped: false }) }
  // 방 안쪽 = +z, 창 = z 0
  P(w, d, dualLiving(u) ? dualFloor : floorMat, 0, 0, d / 2, 0, -Math.PI / 2)
  if (dualLiving(u)) {
    room.children[0].geometry.setAttribute('color', new T.BufferAttribute(new Float32Array(12), 3))
    updateDaylight()
  } { // 우물천장: 가장자리는 낮고 가운데는 12cm 올라가며, 턱 안쪽에 간접조명. 매입등과 천장 에어컨, 창 쪽 커튼박스
    const up = .12, bx = .5, bz0 = .62, bz1 = .5, cw = w - bx * 2, cd = d - bz0 - bz1, cz = bz0 + cd / 2, sof = bm(0xf3f1ec), warm = new T.MeshBasicMaterial({ color: 0xfff0cf, toneMapped: false, fog: false, side: T.DoubleSide })
    const ct = document.createElement('canvas'); ct.width = 512; ct.height = 512; const x = ct.getContext('2d'); x.fillStyle = '#f6f4f0'; x.fillRect(0, 0, 512, 512)
    for (const [a, b, c2, d2, g0, g1] of [[0, 0, 0, 70, 0, 70], [0, 512, 0, 442, 512, 442], [0, 0, 70, 0, 0, 0], [512, 0, 442, 0, 512, 0]]) { const g = x.createLinearGradient(a, b, c2, d2); g.addColorStop(0, 'rgba(255,236,196,.95)'); g.addColorStop(1, 'rgba(255,236,196,0)'); x.fillStyle = g; x.fillRect(0, 0, 512, 512) }
    const ctT = new T.CanvasTexture(ct); ctT.colorSpace = T.SRGBColorSpace; const q = new T.Mesh(new T.PlaneGeometry(cw, cd), new T.MeshBasicMaterial({ map: ctT, side: T.DoubleSide, fog: false, toneMapped: false })); q.position.set(0, h + up, cz); q.rotation.x = Math.PI / 2; room.add(q)
    P(bx, d, sof, -(w - bx) / 2, h, d / 2, 0, Math.PI / 2); P(bx, d, sof, (w - bx) / 2, h, d / 2, 0, Math.PI / 2); P(cw, bz0, sof, 0, h, bz0 / 2, 0, Math.PI / 2); P(cw, bz1, sof, 0, h, d - bz1 / 2, 0, Math.PI / 2)
    const edge = bm(0xe6e2da); P(cd, up, edge, -cw / 2, h + up / 2, cz, Math.PI / 2); P(cd, up, edge, cw / 2, h + up / 2, cz, -Math.PI / 2); P(cw, up, edge, 0, h + up / 2, bz0, 0); P(cw, up, edge, 0, h + up / 2, bz0 + cd, Math.PI)
    for (const [a, b, c2, d2] of [[.03, cd, -cw / 2 + .02, cz], [.03, cd, cw / 2 - .02, cz], [cw, .03, 0, bz0 + .02], [cw, .03, 0, bz0 + cd - .02]]) P(a, b, warm, c2, h + up - .004, d2, 0, Math.PI / 2)
    const lamp = new T.CircleGeometry(.045, 16), ring = new T.CircleGeometry(.062, 16), rm = bm(0xd9d6cf); for (const sx of [-1, 1]) for (const z of [bz0 + cd * .2, bz0 + cd * .5, bz0 + cd * .8]) for (const [gq, m, o] of [[ring, rm, .003], [lamp, warm, .005]]) { const l = new T.Mesh(gq, m); l.position.set(sx * (w / 2 - bx / 2), h - o, z); l.rotation.x = Math.PI / 2; room.add(l) }
    // 천장 에어컨(1방향 카세트): 흰 판과 긴 토출구
    B(1.05, .012, .42, 0, h + up - .008, bz0 + cd * .68, bm(0xfbfaf7)); B(.9, .014, .05, 0, h + up - .012, bz0 + cd * .68 - .13, bm(0x8e9296)); B(.9, .014, .16, 0, h + up - .012, bz0 + cd * .68 + .07, bm(0xdddad3))
    // 커튼박스: 창 앞 천장의 깊은 홈
    B(w - .1, .01, .2, 0, h - .002, .2, bm(0xb9b4aa))
  } const sw = document.createElement('canvas'); sw.width = 128; sw.height = 8; const sx = sw.getContext('2d'), sg = sx.createLinearGradient(0, 0, 128, 0); sg.addColorStop(0, '#f1eee8'); sg.addColorStop(1, '#f1eee8'); sx.fillStyle = sg; sx.fillRect(0, 0, 128, 8); const st = new T.CanvasTexture(sw); st.colorSpace = T.SRGBColorSpace; const wm = new T.MeshBasicMaterial({ map: st, side: T.DoubleSide, fog: false, toneMapped: false })
  for (const sx of [1, -1]) { const q = new T.Mesh(new T.PlaneGeometry(d, h), wm); q.position.set(sx * w / 2, h / 2, d / 2); q.rotation.y = -Math.PI / 2; q.userData.sw = sx; room.add(q) } P(w, h, wall, 0, h / 2, d)
  // 창 벽: 평면도의 창 너비만큼만 뚫고 양옆은 벽. 거실 창은 3짝(좁게·넓게·좁게), 옆 창은 2짝, 검은 난간 1.1m
  const iw = winW(), sidew = spot === 'side', pw = (w - iw) / 2, rail = bm(0x25282c), pl = PLAN[u.t]
  const glassM = new T.MeshBasicMaterial({ color: 0xdfeef2, transparent: true, opacity: .13, side: T.DoubleSide, toneMapped: false })
  B(pw, h, .16, -(w + iw) / 4, h / 2, 0, wall); B(pw, h, .16, (w + iw) / 4, h / 2, 0, wall); B(w, .16, .16, 0, h - .08, 0, wall); B(iw, .04, .14, 0, .02, 0)
  for (const x of sidew ? [-iw / 2, 0, iw / 2] : [-iw / 2, -iw * .23, iw * .23, iw / 2]) B(.045, h - .2, .07, x, h / 2 - .06, 0); B(iw, .045, .07, 0, h - .18, 0); B(iw, .04, .06, 0, 1.1, 0) /* 창 아래쪽을 나누는 가로 선(난간 살은 없음) */
  const cu = bm(0xf6f3ec); for (const s of [-1, 1]) for (let i = 0; i < 4; i++)B(.07, h - .1, .07, s * (iw / 2 + .06 - i * .062), h / 2, .22 + (i % 2) * .06, i % 2 ? bm(0xe4dfd5) : cu)
  // 84B·102B: 거실의 다른 창을 옆벽에 낸다 (거실 2면 개방)
  const th = Math.atan2(-base.n[0], -base.n[1])
  if (u.corner && pl) {
    const o = sidew ? u.e : u.nr, sx = Math.cos(th) * o[0] - Math.sin(th) * o[1] > 0 ? 1 : -1, ow = sidew ? pl.win : pl.swin, len = sidew ? pl.room : pl.side, z0 = (len - ow) / 2 + .1, X = sx * w / 2
    const wp = (a, b2, y0, y1) => { const q = new T.Mesh(new T.PlaneGeometry(b2 - a, y1 - y0), wm); q.position.set(X, (y0 + y1) / 2, (a + b2) / 2); q.rotation.y = -Math.PI / 2; room.add(q) }
    wp(0, z0, 0, h); wp(z0 + ow, d, 0, h); wp(z0, z0 + ow, h - .2, h)
    for (const z of sidew ? [z0, z0 + ow * .27, z0 + ow * .73, z0 + ow] : [z0, z0 + ow / 2, z0 + ow]) B(.06, h - .2, .034, X, h / 2 - .1, z)
    B(.08, .05, ow, X, h - .22, z0 + ow / 2); B(.14, .07, ow, X, .035, z0 + ow / 2); B(.06, .04, ow, X, 1.1, z0 + ow / 2); 
    for (const q of room.children) if (q.userData.sw === -sx || q.userData.sw === sx) q.visible = q.userData.sw !== sx
  }
  room.position.copy(base.p); room.rotation.y = th
  // 우리 동 외벽이 거실 안으로 들어와 보이지 않게, 거실 상자 안쪽에 걸리는 외벽 면은 그리지 않는다
  room.updateMatrixWorld(true); [[1, 0, 0, w / 2 + .02], [-1, 0, 0, w / 2 + .02], [0, 1, 0, h + .3], [0, -1, 0, .3], [0, 0, 1, d + .5], [0, 0, -1, .12]].forEach(([x, y, z, c], i) => CLIP[i].set(new T.Vector3(x, y, z), -c).applyMatrix4(room.matrixWorld))
  towers[u.b].g.traverse(o => { for (const m of [].concat(o.material || [])) if (m.clippingPlanes !== CLIP) { m.clippingPlanes = CLIP; m.clipIntersection = true; m.needsUpdate = true } })
}

/* 선택 */
const pick = new T.Group(); S.add(pick); const pm = new T.MeshBasicMaterial({ color: 0xff4a1f, transparent: true, opacity: .78, toneMapped: false, depthWrite: false }), pl = new T.LineBasicMaterial({ color: 0xffffff, toneMapped: false })
const F = {}; const near = {}
const facing = u => win(u, 2).m.n
function mark() {
  pick.clear(); if (!cur) return
  const add = (y, h, k, m) => { const b = new T.BoxGeometry(cur.L + k, h, cur.fr + cur.bk + k), q = new T.Mesh(b, m); q.position.set(cur.c[0] + cur.nr[0] * (cur.fr - cur.bk) / 2, y, cur.c[1] + cur.nr[1] * (cur.fr - cur.bk) / 2); q.rotation.y = -Math.atan2(cur.al[1], cur.al[0]); pick.add(q); const l = new T.LineSegments(new T.EdgesGeometry(b), pl); l.position.copy(q.position); l.rotation.copy(q.rotation); pick.add(l) }
  add(cur.y + floorY(floor) + FLH / 2, FLH, 1.3, pm)
  const ny = cur.y + topOf(cur.f); sel.p.set(cur.c[0] + facing(cur)[0] * (cur.L / 2), cur.y + floorY(floor) + FLH + 2, cur.c[1] + facing(cur)[1] * (cur.L / 2)); sel.e.innerHTML = `${cur.b}동 ${floor}층 ${lineName(cur)}`; sel.w = 0
}
let dong = null
const MID = { 1: [-250, 590], 2: [110, 430], 3: [40, 215], 4: [5, 5], 5: [-250, 10], 6: [-390, 330] }, danji = b => Math.floor(b / 100), vis = () => ALL.filter(k => G[k].visible), solo = () => { const v = vis(); return v.length === 1 ? v[0] : 0 }
// 출입구 버튼(동 목록 아래): 누르면 그 출입구를 길 쪽에서 정면으로 본다. 부성역 버튼처럼 뒤로 가면 전 화면
const GATE = { 2: { main: { x: 205, y: 17.5, z: 418.5, d: 46, yaw: Math.PI / 2 - .34, tilt: 1.33 }, sub: { x: 170, y: 11, z: 581, d: 52, yaw: -.12, tilt: 1.3 } }, 4: { main: { x: 19.5, y: 8.5, z: 92, d: 40, yaw: 0, tilt: 1.33 }, sub: { x: -90, y: 9, z: 0, d: 40, yaw: -Math.PI / 2, tilt: 1.4 } }, 3: { main: { x: 20.5, y: 9, z: 128, d: 40, yaw: Math.PI, tilt: 1.33 }, sub: { x: -122, y: 15, z: 317, d: 42, yaw: -Math.PI / 2, tilt: 1.4 } } }
const goGate = (k, w) => { if (dong) showDong(null); if (!G[k].visible) show([k], true); if (!staFrom) staFrom = { ...view }; to(GATE[k][w]) }
// 오른쪽 동 목록: 한 단지만 켜져 있으면 그 단지, 여럿이면 4단지(또는 고른 동의 단지)
let listed = 0
function list() {
  const v = vis(), k = dong ? danji(dong) : v.length === 1 ? v[0] : v.includes(4) ? 4 : v[0] || 0
  if (k !== listed) { listed = k; const n = Object.keys(towers).map(Number).filter(b => danji(b) === k).sort((x, y) => x - y); const gt = GATE[k] ? '<button data-g="main" class="gt">주출입구</button><button data-g="sub" class="gt">부출입구</button>' : ''; $('dongs').style.setProperty('--n', n.length + (gt ? 2 : 0)); $('dongs').innerHTML = n.map(b => `<button data-b="${b}">${b}동</button>`).join('') + gt }
  for (const q of $('dongs').children) q.classList.toggle('on', +q.dataset.b === dong)
}
const lineName = u => u.no === false ? dirName(facing(u)) : u.n + '호'
function showDong(b, go = true) {
  if (b && !G[danji(b)].visible) show([danji(b)], true)
  dong = b; cur = null; pick.clear(); $('unit').hidden = $('info').hidden = !b
  list()
  if (b) { const t = towers[b]; $('lines').innerHTML = t.us.map(u => `<button data-n="${u.n}"><small>${u.t || u.f + '층'}</small>${lineName(u)}</button>`).join(''); setUnit(t.us[0], Math.min(floor, t.us[0].f), go) } draw()
}
function setUnit(u, f = floor, go = true) {
  cur = u; dong = u.b; floor = cl(f, 2, u.f); for (const b of $('lines').children) b.classList.toggle('on', +b.dataset.n === u.n); setFloor(floor)
  if (go && mode === 'sky') { const n = facing(u); to({ x: u.c[0], y: u.y + topOf(u.f) * .52, z: u.c[1], d: W < H ? 290 : 225, yaw: Math.atan2(n[0], n[1]) + .28, tilt: 1.2 }) }
}
let ft = 0
function setFloor(f) {
  floor = cl(f, 2, cur.f); $('fnum').textContent = floor + '층'; mark(); clearTimeout(ft); ft = setTimeout(info, 60); if (mode === 'home') { enter() } draw()
}
let last
function info() {
  if (!cur) return
  const x = last = facts(cur, floor), n = mode === 'home' && spot === 'side' ? base.n : facing(cur)
  const fr = x.front && x.front.d < 600 ? `앞 ${x.front.b}동 ${Math.round(x.front.d)}m` : '앞 막힘 없음'
  $('info').innerHTML = `<b>${cur.b}동 ${floor}층${cur.no === false ? '' : ' ' + cur.n + '호'}</b>${cur.t ? cur.t + ' · ' : ''}${dirName(n)} · ${fr} · 겨울 햇빛 ${hm(x.min)}`
}

/* 거실로 */
const mem = {}; function enter(move) {
  const fresh = mode !== 'home', was = base;
  const w = win(cur, floor); if (spot === 'side' && !w.s) spot = 'in'; base = spot === 'side' ? w.s : w.m
  if (mode !== 'home') { for (const k of ALL) { mem[k] = G[k].visible; G[k].visible = true } mode = 'home'; document.body.classList.add('in'); $('out').hidden = $('pos').hidden = $('map').hidden = false; setSun() }
  for (const t of Object.values(towers)) if (t.det) t.det.visible = t.b !== cur.b; pick.visible = false; if (fresh) stand(true); else if (move) stand(was.n !== base.n && (was.n[0] !== base.n[0] || was.n[1] !== base.n[1]))
  if (fresh) lightTypes(lit, false); document.querySelector('[data-p=side]').hidden = !w.s; for (const b of $('pos').children) b.classList.toggle('on', b.dataset.p === spot); makeRoom(cur); room.visible = true; $('in84').hidden = !(APPT.includes(cur.t) && danji(cur.b) === 4); info(); draw()
}
function leave() { setOut(false); mode = 'sky'; CLIP[0].set(new T.Vector3(0, 1, 0), 1e9); room.visible = false; pick.visible = true; document.body.classList.remove('in'); $('out').hidden = $('pos').hidden = $('map').hidden = true; for (const k in mem) G[k].visible = mem[k]; for (const t of Object.values(towers)) if (t.det) t.det.visible = true; spot = 'in'; setSun(); types(); setUnit(cur, floor) }
let nt; function note(t) { $('note').textContent = t; $('note').classList.add('on'); clearTimeout(nt); nt = setTimeout(() => $('note').classList.remove('on'), 2600) }

/* 작은 지도 */
function map() {
  const c = $('map').getContext('2d'), s = 400 / 760, ox = cur.c[0], oz = cur.c[1], X = x => 200 + (x - ox) * s, Z = z => 200 + (z - oz) * s; c.fillStyle = '#dfe8dc'; c.fillRect(0, 0, 400, 400); const poly = (p, f) => { c.beginPath(); p.forEach(q => c.lineTo(X(q[0]), Z(q[1]))); c.closePath(); c.fillStyle = f; c.fill() }
  for (const l of D.far.lakes) poly(l, '#8fbedb'); for (const k in D.pad) poly(D.pad[k], k === '4' ? '#f7efe0' : '#eef0ea'); c.strokeStyle = '#8d959b'; c.lineWidth = 7; c.beginPath(); [[112, -749], [178, -162], [215, 58], [239, 176], [312, 679]].forEach(q => c.lineTo(X(q[0]), Z(q[1]))); c.stroke()
  const a = Math.atan2(base.n[1], base.n[0]) + look.yaw, f = cam.fov * Math.PI / 360 * cam.aspect * .9; c.fillStyle = 'rgba(212,52,28,.28)'; c.beginPath(); c.moveTo(200, 200); c.arc(200, 200, 260, a - f, a + f); c.fill()
  for (const b of boxes) { c.save(); c.translate(X(b.x), Z(b.z)); c.rotate(Math.atan2(b.uz, b.ux)); c.fillStyle = b.b === cur.b ? '#d4341c' : b.b > 400 && b.b < 500 ? '#44525f' : '#9aa5ad'; c.fillRect(-b.hw * s, -b.hd * s, b.hw * 2 * s, b.hd * 2 * s); c.restore() }
  c.fillStyle = '#15202b'; c.font = '800 36px Pretendard,sans-serif'; c.textAlign = 'center'; const at = (t, x, z) => { const u = cl(X(x), 60, 336), v = cl(Z(z), 60, 384); c.lineWidth = 6; c.strokeStyle = '#fff'; c.strokeText(t, u, v); c.fillText(t, u, v) }; at('부성역', STATION.x, STATION.z); at('호수', -700, 60); c.textAlign = 'left'; at('북 ▲', -9999 / s, -9999)
}

/* 손가락 조작: 한 손가락 돌리기, 두 손가락 이동·확대 */
let moved = 0; const cv = $('cv')
cv.addEventListener('contextmenu', e => e.preventDefault())
const pan = (dx, dy) => { const k = 2 * view.d * Math.tan(cam.fov * Math.PI / 360) / H, s = Math.sin(view.yaw), c = Math.cos(view.yaw), v = dy / Math.max(Math.cos(view.tilt), .45); view.x = cl(view.x - (dx * c + v * s) * k, -900, 520); view.z = cl(view.z + (dx * s - v * c) * k, -450, 850) }
const turn = (dx, dy) => { view.yaw -= dx * .0055; view.tilt = cl(view.tilt - dy * .0045, .02, 1.5) }
const zoom = k => { if (mode === 'sky') view.d = cl(view.d * k, 60, 2000); else at.z = cl(at.z / k, .55, 6) }
// 방 안에서는 좌우 72도까지. 그 끝에서 같은 쪽으로 더 밀면(약 15도 분량) 창밖으로 나가서 이어서 돌아간다. 창밖에서는 좌우 120도씩, 아래까지(팀장님 1/1: 손가락으로 돌릴 때 각도가 안 나온다)
const gaze = (dx, dy) => { const k = cam.fov / 60 * .0026, ym = outv ? 2.1 : 1.25, ny = look.yaw - dx * k; if (!outv && Math.abs(ny) > ym) { push += Math.abs(ny) - ym; if (push > .26) { setOut(true, true); look.yaw = cl(ny, -2.1, 2.1); return } } else if (!outv) push = 0; look.yaw = cl(ny, -ym, ym); look.tilt = cl(look.tilt + dy * k, outv ? -1.25 : -.75, .5) }
const one = (dx, dy) => mode === 'home' ? gaze(dx, dy) : turn(dx, dy)
// 손가락은 매번 화면에 실제로 닿아 있는 것만 센다. 떼어진 손가락이 남아 확대로 바뀌는 일이 없다.
let prevT = null, most = 0, act = ''
const fingers = e => { const t = [...e.touches], [p, q] = t; if (!p) return null; return q ? { n: 2, id: p.identifier + '/' + q.identifier, x: (p.clientX + q.clientX) / 2, y: (p.clientY + q.clientY) / 2, d: Math.hypot(q.clientX - p.clientX, q.clientY - p.clientY) } : { n: 1, id: '' + p.identifier, x: p.clientX, y: p.clientY } }
let firstT = null, far = 0, t0 = null
let gest = false
const touchOn = e => { if (e.target !== cv && e.touches.length < 2 && !gest) return; gest = true; e.preventDefault(); fly = null; settle(); if (e.touches.length === e.changedTouches.length) { moved = 0; most = 0; far = 0; t0 = fingers(e) } prevT = firstT = fingers(e); act = ''; most = Math.max(most, prevT.n) }
document.addEventListener('touchstart', touchOn, { passive: false, capture: true })
document.addEventListener('touchmove', e => {
  if (!gest) return; e.preventDefault(); const t = fingers(e); if (!t) return
  if (!prevT || t.id !== prevT.id) { prevT = firstT = t; act = ''; return }
  const dx = t.x - prevT.x, dy = t.y - prevT.y; moved += Math.abs(dx) + Math.abs(dy); if (t0 && t.n === 1 && most === 1) far = Math.max(far, Math.hypot(t.x - t0.x, t.y - t0.y)); else far = 99
  if (t.n === 1) { if (far < 10) return; one(dx, dy) }
  else {
    // 두 손가락 동작은 처음 움직임으로 하나를 정해, 밀다가 확대되지 않게 한다
    // 두 손가락: 가운데 점이 움직인 만큼 옮기고, 손가락 사이가 처음보다 7% 넘게 달라지면 그때부터 확대·축소도 한다
    if (!act && Math.abs(t.d / Math.max(firstT.d, 20) - 1) > .07) act = 'pinch'
    if (act === 'pinch') zoom(prevT.d / Math.max(t.d, 20)); if (mode === 'home') gaze(dx, dy); else pan(dx, dy)
  }
  prevT = t; draw()
}, { passive: false })
const touchOff = e => { if (!gest) return; e.preventDefault(); const p = prevT; prevT = firstT = fingers(e); act = ''; if (!e.touches.length) gest = false; if (e.type === 'touchend' && !e.touches.length && p && most === 1 && far < 10) (mode === 'sky' ? tap : step)(t0.x, t0.y) }
document.addEventListener('touchend', touchOff, { passive: false, capture: true }); document.addEventListener('touchcancel', touchOff, { passive: false, capture: true })
// 마우스: 왼쪽 끌기 돌리기, 오른쪽 끌기 이동
let drag = null
cv.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; cv.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, r: e.button === 2 || e.shiftKey }; moved = 0; fly = null })
cv.addEventListener('pointermove', e => { if (!drag || e.pointerType !== 'mouse') return; if (!e.buttons) { drag = null; return } const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (drag.r && mode === 'sky') pan(dx, dy); else one(dx, dy); draw() })
cv.addEventListener('pointerup', e => { if (!drag) return; const r = drag.r; drag = null; if (!r && moved < 9) (mode === 'sky' ? tap : step)(e.clientX, e.clientY) }); cv.addEventListener('pointercancel', () => { drag = null })
cv.addEventListener('wheel', e => { e.preventDefault(); fly = null; zoom(Math.exp(e.deltaY * .001)); draw() }, { passive: false })
const ray = new T.Raycaster()
const settle = () => { if (walk) { const { yaw, tilt, ...p } = walk.e; Object.assign(at, p); look.yaw = yaw; look.tilt = tilt; walk = null } }
// 거실에서 누른 곳으로: 안쪽에서는 누른 창 칸 앞으로, 창가에서는 화면 왼쪽·가운데·오른쪽으로
function step(x, y) {
  if (outv) { setOut(false); if (spot === 'side') { SPOTS.side[0] = 2.3; SPOTS.side[3] = DOWN } stand(); return } // 창밖에서 화면을 누르면 다시 안으로
  ray.setFromCamera({ x: x / W * 2 - 1, y: 1 - y / H * 2 }, cam); const n = base.n, d = ray.ray.direction, f = d.x * n[0] + d.z * n[1], w = roomW()
  // 바닥을 누르면 누른 자리까지 걸어간다
  if (d.y < -.04) { const t = 1.52 / -d.y, b = at.back - f * t, l = at.lat + (d.z * n[0] - d.x * n[1]) * t; if (b > .2 && b < 5.4 && Math.abs(l) < w / 2) { const back = cl(b, .4, 5), k = cl((back - .5) / 1.8, 0, 1); if (spot !== 'side') spot = 'free'; for (const q of $('pos').children) q.classList.toggle('on', q.dataset.p === spot); walk = { s: { ...at, ...look }, e: { back, lat: cl(l, -w / 2 + .45, w / 2 - .45), z: 1 - .3 * k, yaw: look.yaw * k, tilt: DOWN * k }, t: performance.now() }; draw(); return } }
  // 양창 호실: 옆벽에 난 다른 창을 누르면 그 창 앞으로 간다(정면 창 ↔ 옆 창)
  if (cur.corner && PLAN[cur.t]) { const o = spot === 'side' ? cur.e : cur.nr, sx = -n[1] * o[0] + n[0] * o[1] > 0 ? 1 : -1, dl = d.z * n[0] - d.x * n[1]; if (dl * sx > 1e-3) { const t = (sx * w / 2 - at.lat) / dl, b = at.back - f * t, y = 1.52 + d.y * t; const pl = PLAN[cur.t], sd = spot === 'side', ow = sd ? pl.win : pl.swin, z0 = ((sd ? pl.room : pl.side) - ow) / 2 + .1; if (t > 0 && b > z0 - .25 && b < z0 + ow + .25 && y > .1 && y < 2.6) { if (spot === 'side') spot = 'mid'; else { spot = 'side'; SPOTS.side[0] = .3; SPOTS.side[3] = 0 } enter(true); return } } }
  // 창을 누르면 창가로, 창가에서 창을 한 번 더 누르면 창밖으로(팀장님 1/1: 손가락 터치로도 창밖으로)
  if (spot === 'side') { if (at.back > 1) { SPOTS.side[0] = .3; SPOTS.side[3] = 0; stand() } else setOut(true); return }
  let s = x / W * 3 - 1.5
  if (at.back > 1) { if (f < .05) return; s = (at.lat + (d.z * n[0] - d.x * n[1]) / f * at.back) / winW() * 3 }
  const ns = s < -.5 ? 'left' : s > .5 ? 'right' : 'mid'; if (at.back <= 1 && ns === spot) { setOut(true); return } spot = ns; enter(true)
}
function tap(x, y) {
  { const r = cv.getBoundingClientRect(); if (r.width > 0) { x = (x - r.left) * W / r.width; y = (y - r.top) * H / r.height } }
  { const t = staTag; if (t && t.on && Math.abs(x - t.sx) < (t.w || 90) / 2 + 16 && Math.abs(y - (t.sy - 20)) < 36) { goSta(); return } }
  // 동 번호 글자를 누르면 그 동. 글자가 건물 위에 떠 있어 뒤의 다른 동이 눌리던 것을 막는다
  { let best = null, m = 1e9; for (const t of tags) if (t.b && t.on) { const w = (t.w || 90) / 2 + 14, dx = Math.abs(x - t.sx), dy = y - (t.sy - 20); if (dx < w && Math.abs(dy) < 34) { const v = dx + Math.abs(dy); if (v < m) { m = v; best = t } } } if (best) { showDong(best.b, false); draw(); return } }
  ray.setFromCamera({ x: x / W * 2 - 1, y: 1 - y / H * 2 }, cam); const L = []; for (const k of ALL) if (G[k].visible) L.push(G[k]); const h = ray.intersectObjects(L, true).find(h => h.object.userData.b); if (!h) { let best = null, m = 70; for (const t of tags) if (t.b && t.on) { const v = Math.hypot(x - t.sx, y - (t.sy - 20)); if (v < m) { m = v; best = t } } if (best) { showDong(best.b, false); draw() } return }
  const b = h.object.userData.b, us = towers[b].us; let u = us[0], m = 1e9; for (const q of us) { const dx = h.point.x - q.c[0], dz = h.point.z - q.c[1], s = Math.max(Math.abs(dx * q.al[0] + dz * q.al[1]) - q.L / 2, 0), n = dx * q.nr[0] + dz * q.nr[1], v = Math.hypot(s, Math.max(n - q.fr, -q.bk - n, 0)); if (v < m) { m = v; u = q } }
  const f = Math.floor((h.point.y - u.y - 3.8) / FLH) + 2; showDong(b, false); setUnit(u, f)
}

/* 버튼 */
$('dongs').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.g) return goGate(listed, b.dataset.g); if (+b.dataset.b === dong) { showDong(null); wide(vis()) } else showDong(+b.dataset.b) }
$('lines').onclick = e => { const b = e.target.closest('button'); if (b) setUnit(towers[dong].us.find(u => u.n === +b.dataset.n)) }
// 층: 누르면 한 층, 길게 누르면 계속
for (const [id, s] of [['fup', 1], ['fdn', -1]]) { const b = $(id); let t; const stop = () => clearTimeout(t); b.onpointerdown = e => { e.preventDefault(); stop(); setFloor(floor + s); const go = () => { setFloor(floor + s); t = setTimeout(go, 90) }; t = setTimeout(() => { t = setTimeout(go, 80) }, 480) }; b.onpointerup = b.onpointercancel = b.onpointerleave = stop; b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setFloor(floor + s) } }; b.oncontextmenu = e => e.preventDefault() }
const FS = document.documentElement; if (!FS.requestFullscreen || !document.fullscreenEnabled) $('full').hidden = true
$('full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : FS.requestFullscreen()).catch(() => { $('full').hidden = true })
document.addEventListener('fullscreenchange', () => { $('full').textContent = document.fullscreenElement ? '화면 줄이기' : '전체화면' })
$('go').onclick = () => { spot = 'in'; enter(true) }; $('out').onclick = leave;
$('pos').onclick = e => { const b = e.target.closest('button'); if (b && b.id === 'outv') { if (outv) { setOut(false); stand() } else setOut(true) } else if (b && b.dataset.p) { setOut(false); spot = b.dataset.p; enter(true) } }
// 타입 버튼: 켜진 단지에 있는 타입만 보여 주고, 누르면 그 타입 라인에만 색 불이 켜진다
const ORDER = ['84A', '84B', '84C', '102', '102A', '102B', '116', '118', '120'], lit = new Set()
function types() {
  const have = new Set(); for (const t of Object.values(towers)) if (G[danji(t.b)].visible) for (const u of t.us) have.add(u.t)
  for (const t of [...lit]) if (!have.has(t)) lit.delete(t)
  const key = ORDER.filter(t => have.has(t)); if ($('types').dataset.have !== key.join()) { $('types').dataset.have = key.join(); $('types').innerHTML = '<button data-t="all" aria-pressed="false">타입 전체</button>' + key.map(t => `<button data-t="${t}" style="--c:#${TYPES[t].toString(16).padStart(6, '0')}" aria-pressed="false"><i></i>${t}</button>`).join('') }
  for (const b of $('types').children) b.setAttribute('aria-pressed', b.dataset.t === 'all' ? key.length > 0 && key.every(t => lit.has(t)) : lit.has(b.dataset.t))
  lightTypes(lit, mode === 'sky'); document.documentElement.style.setProperty('--nh', $('near').offsetHeight + 8 + 'px'); draw()
}
$('types').onclick = e => { const b = e.target.closest('button'); if (!b) return; const t = b.dataset.t; if (t === 'all') { const k = $('types').dataset.have.split(',').filter(Boolean), on = k.every(q => lit.has(q)); lit.clear(); if (!on) k.forEach(q => lit.add(q)) } else lit.has(t) ? lit.delete(t) : lit.add(t); types() }
// 단지 켜고 끄기: '전체'는 여섯 단지를 한꺼번에
function show(ks, on) {
  const ch = ks.filter(k => G[k].visible !== on); for (const k of ch) G[k].visible = on
  if (dong && !G[danji(dong)].visible) showDong(null)
  const v = vis(); for (const b of $('near').querySelectorAll('[data-k]')) b.setAttribute('aria-pressed', b.dataset.k === 'all' ? v.length === 6 : G[b.dataset.k].visible)
  setSun(); if (on) ch.forEach(k => grow(G[k])); list(); types(); return v
}
function wide(v) { if (v.length === 1 && v[0] !== 4) { const [x, z] = MID[v[0]]; return to({ x, z, y: 32, d: v[0] === 5 ? 560 : 680, yaw: .5, tilt: 1 }) } const o = v.filter(k => k !== 4), s = o.includes(1) || o.includes(2); to(o.length ? { x: o.some(k => k === 5 || k === 6 || k === 1) ? -110 : 0, z: s ? 210 : o.includes(3) || o.includes(6) ? 110 : 10, y: 32, d: s ? 1250 : o.includes(6) ? 1050 : 860 } : PRE.all) }
// 태블릿의 뒤로 가기: 앱 안에서 한 단계씩 되돌아가고, 더 되돌아갈 것이 없는 첫 화면에서는 그대로 밖으로 나간다.
// 되돌아갈 단계 수만큼만 기록을 쌓아 둔다(첫 화면에서는 0칸이라 브라우저가 바로 나감).
let staFrom = null; const goSta = () => { if (dong) showDong(null); if (!staFrom) staFrom = { ...view }; to(PRE.sta) }
const past = []; let depth = history.state?.g || 0, skip = 0
const steps = () => Math.min(15, (mode === 'home' ? (spot === 'in' ? 1 : 2) : 0) + (dong ? 1 : 0) + (lit.size ? 1 : 0) + past.length + (staFrom ? 1 : 0) + (appOn ? 1 : 0))
// 3D 실내: 집 안 앱(app/ 폴더, 타입은 주소 끝 #84A·#84B·#102B)을 같은 화면 위에 띄우고, 닫으면 보던 조감도 그대로
const APPT = ['84A', '84B', '102B']; let appOn = false
function openApp(t) { closeApp(); appOn = true; const f = document.createElement('iframe'); f.id = 'appf'; f.title = '3D 실내'; f.allow = 'fullscreen; autoplay'; f.src = 'app/index.html#' + t; $('app').prepend(f); $('app').hidden = false } // 새 틀을 만들어 넣어야 뒤로 가기 기록에 남지 않는다
function closeApp() { appOn = false; $('app').hidden = true; $('appf')?.remove(); draw() }
const pickApp = on => { for (const b of document.querySelectorAll('#cams .ap')) b.hidden = !on; $('app0').classList.toggle('on', on) }; $('app0').onclick = () => pickApp($('cams').querySelector('.ap').hidden); for (const b of document.querySelectorAll('#cams .ap')) b.onclick = () => { pickApp(false); openApp(b.dataset.a) }; $('in84').onclick = () => openApp(cur.t); $('appx').onclick = closeApp
function back() {
  if (appOn) { closeApp(); return true }
  if (mode === 'sky' && staFrom && !dong) { const v = staFrom; staFrom = null; to(v); return true }
  if (mode === 'home') { if (spot === 'in') leave(); else { spot = 'in'; enter(true) } return true }
  if (dong) { showDong(null); wide(vis()); return true }
  if (lit.size) { lit.clear(); types(); return true }
  if (past.length) { const v = past.pop(); show(ALL.filter(k => !v.includes(k)), false); show(v, true); wide(v); return true }
  return false
}
// 크롬은 손을 댄 뒤에 쌓은 기록만 인정하므로, 누를 때마다 단계 수에 맞춘다
const want2 = () => Math.min(2, steps())
// 뒤로 가기 기록은 많아야 2칸. 첫 번째 뒤로 = 바로 전 화면, 두 번째 = 첫 화면, 세 번째 = 밖으로
function home() { if (mode === 'home') leave(); if (dong) showDong(null); lit.clear(); past.length = 0; staFrom = null; show(ALL.filter(k => k !== 4), false); show([4], true); types(); to(PRE.all) }
const trim = () => { try { const want = want2(); if (depth > want && !skip) { skip = 1; const n = want - depth; depth = want; history.go(n); setTimeout(() => { skip = 0 }, 700) } } catch { } }
const arm = () => setTimeout(() => { try { const want = want2(); while (depth < want) history.pushState({ g: ++depth }, ''); trim() } catch { } }, 0)
addEventListener('popstate', e => { const d = e.state?.g || 0, n = depth; if (skip) { skip = 0; depth = d; return } depth = d; if (d < n) { if (appOn) back(); else if (d === 0) { if (steps() > 1) home(); else back() } else back(); setTimeout(trim, 0) } })
for (const t of ['pointerup', 'touchend', 'click', 'keyup']) addEventListener(t, arm, true)
$('near').onclick = e => {
  const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k; past.push(vis()); if (past.length > 12) past.shift()
  if (k === 'all') { const on = !ALL.every(k => G[k].visible); if (dong) showDong(null); show(ALL, on); wide(ALL); return }
  const v = show([+k], !G[k].visible); if (!cur && v.length) wide(v)
}
function grow(g) { if (RM) return; const t0 = performance.now(), y = 8; (function f(t) { const k = cl((t - t0) / 650, 0, 1), e = 1 - (1 - k) ** 3; g.scale.y = .02 + .98 * e; g.position.y = y * (1 - e) * .2; if (k < 1) { draw(); requestAnimationFrame(f) } else { g.scale.y = 1; g.position.y = 0; shadow() } })(t0) }
$('cams').onclick = e => { const b = e.target.closest('button'); if (!b || !b.dataset.c) return; const c = b.dataset.c, k = solo(); if (c === 'sta') return goSta(); staFrom = null; if (c === 'all') { if (dong) showDong(null); wide(vis()); return } to(c !== 'sta' && k && k !== 4 ? { ...PRE[c], x: MID[k][0], z: MID[k][1] } : PRE[c]) }
$('season').onclick = e => { const b = e.target.closest('button'); if (!b) return; day = +b.dataset.d; for (const q of $('season').children) q.classList.toggle('on', q === b); setSun() }
$('tm').oninput = e => { hour = +e.target.value; setSun() }
addEventListener('keydown', e => { if (e.key === 'Escape' && mode === 'home') leave() })

function size() { W = innerWidth; H = innerHeight; R.setSize(W, H, false); draw() } addEventListener('resize', () => { size(); if (G[4]) types() })
export function frame(now) {
  if (fly) { const k = cl((now - fly.t) / fly.ms, 0, 1), e = k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; for (const q in fly.e) view[q] = fly.s[q] + (fly.e[q] - fly.s[q]) * e; if (k === 1) fly = null; dirty = true }
  if (walk) { const k = cl((now - walk.t) / 700, 0, 1), e = k * k * (3 - 2 * k), v = q => walk.s[q] + (walk.e[q] - walk.s[q]) * e; at.back = v('back'); at.lat = v('lat'); at.z = v('z'); look.yaw = v('yaw'); look.tilt = v('tilt'); if (k === 1) walk = null; dirty = true }
  if (dirty) { dirty = false; place(); ghost(); SK.position.copy(cam.position); R.render(S, cam); label(); if (mode === 'home') map() }
}
// 느린 태블릿이면 해상도를 낮춰 부드럽게
let slow = 0, prev = 0; let trainT = 0; function loop(t) { if (PF.frames.length < 240) { const p0 = PF.last; PF.last = performance.now(); if (p0) PF.frames.push(Math.round(PF.last - p0)) } if (!RM && !document.hidden && t - trainT > 30) { trainT = t; if (moveTrains(t / 1000) !== false) dirty = true } const busy = fly || walk || t - touched < 600; frame(t); if (busy && prev && t - prev < 400) { slow = slow * .92 + (t - prev) * .08; if (slow > 42 && R.getPixelRatio() > 1) { R.setPixelRatio(Math.max(1, R.getPixelRatio() * .8)); slow = 0; size() } } prev = busy ? t : 0; requestAnimationFrame(loop) }
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); note('화면을 다시 불러옵니다.'); setTimeout(() => location.reload(), 800) })

;(async () => {
  try {
    size(); let done = 0; const bar = p => { const b = $('lb'); if (b) b.style.width = Math.min(100, p) + '%' }
    const tl = new T.TextureLoader(), load = n => new Promise((ok, no) => tl.load((m => m + '?a=' + AV[m])(WEAK && n === 'mid.webp' ? 'mid_s.webp' : n), t => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = R.capabilities.getMaxAnisotropy(); bar(5 + ++done * 13); const im = t.image; (im.decode && !document.hidden ? Promise.race([im.decode().catch(() => { }), new Promise(r => { const f = () => { if (document.hidden) { document.removeEventListener('visibilitychange', f); r() } }; document.addEventListener('visibilitychange', f) })]) : Promise.resolve()).then(() => ok(t)) /* 그림은 다 풀릴 때까지 기다린다(덜 풀린 채 올리면 화면이 멈춤). 탭이 뒤에 있으면 풀기가 끝나지 않으므로 그때만 기다리지 않는다 */ }, undefined, no)) // 그림은 미리 풀어 둔다(첫 그리기 때 한꺼번에 풀면 화면이 멈춤)
    // 그림이 오기 전에 먼저 쓸 수 있는 빈 그림판. s(작은 그림)가 있으면 그것부터 끼우고, 3D가 뜬 뒤 t.later()로 선명한 그림을 받아 바꾼다(크기가 달라지므로 dispose 뒤 교체)
    load.lazy = (n, s) => { const t = new T.Texture(); t.colorSpace = T.SRGBColorSpace; t.anisotropy = R.capabilities.getMaxAnisotropy(); const kids = []; t.clone = function () { const c = T.Texture.prototype.clone.call(this); kids.push(c); return c }; const put = l => { t.dispose(); t.image = l.image; t.needsUpdate = true; for (const c of kids) { c.dispose(); c.needsUpdate = true } draw() }, full = () => load(n).then(put).catch(e => console.error(e)); t.ready = s ? load(s).then(l => { put(l); t.later = full }).catch(() => full()) : full(); return t }
    let n = 0; G = await build(S, load, () => bar(58 + n++ * 8), () => { PF.t['화면 준비(글자표 등)'] ??= Math.round(performance.now()); setSun(); shadow(); frame(performance.now()); R.getContext().finish(); PF.t['첫 그리기 끝'] = Math.round(performance.now()); if (!window.__test) requestAnimationFrame(loop); window.__late = performance.now(); const L = $('load'); if (L) { L.style.opacity = 0; L.style.pointerEvents = 'none'; setTimeout(() => L.remove(), 500) } }) // 첫 장면 그림(poster.webp)은 주변까지 다 채워진 뒤에 걷는다
    const pmr = new T.PMREMGenerator(R), es = new T.Scene(), s2 = sky(); s2.material.uniforms.sun.value.set(.4, .6, .7); es.add(s2); S.environment = pmr.fromScene(es, 0, 1, 9000).texture; 
    for (let b = 401; b <= 408; b++) { const t = towers[b]; const g = tag(b + '동', '', V(t.c[0], t.top + 3, t.c[1]), () => mode === 'home' ? cur.b !== b : G[4].visible && !(cur && cur.b === b)); g.b = b }
    sel = tag('', 's', V(0, 0, 0), () => !!cur && mode === 'sky'); sel.pri = 1; tags.unshift(tags.pop())
    const place3 = (h, x, y, z, show, r = 40) => { const t = tag(h + '<small></small>', 'x', V(x, y, z), show); t.r = r; t.dist = t.e.querySelector('small'); return t }
    const h = () => mode === 'home'; place3('부성역', STATION.x, 26, STATION.z, h); place3('성성호수공원', -760, 8, 40, h, 500); staTag = tag('부성역', 'x', V(STATION.x, 24, STATION.z), () => mode === 'sky'); tag('성성호수공원', 'x', V(-640, 10, 40), () => mode === 'sky')
    for (const [n, x, z, r] of PLACES) { const y = ground(x, z) + r + 6; place3(n, x, y, z, h, r * 2); tag(n, 'x', V(x, y, z), () => mode === 'sky') }
    for (const m of MAIN) tag('주출입구', 'x', V(m.c[0], PADY[m.k] + 9, m.c[1]), () => mode === 'sky' && G[m.k].visible && view.d < 520)
    tag('주출입구', 'x', V(214, PADY[2] + 9, 417), () => mode === 'sky' && G[2].visible && view.d < 520)
    tag('셔틀 승하차장', 'x', V(158, PADY[2] + 6, 574), () => mode === 'sky' && G[2].visible && view.d < 300)
    for (const [k, x, z] of [[4, -90, 0], [3, -122, 317], [2, 177, 595]]) tag('부출입구', 'x', V(x, PADY[k] + 12, z), () => mode === 'sky' && G[k].visible && view.d < 520)
    for (const k in MID) tag(k + '단지', 'x', V(MID[k][0], 45, MID[k][1]), () => mode === 'sky' && !G[k].visible)
    for (const t of Object.values(towers)) if (t.b < 400 || t.b > 500) { const g = tag(t.b + '동', 'n', V(t.c[0], t.top + 2, t.c[1]), () => { const k = Math.floor(t.b / 100); return G[k].visible && !(cur && cur.b === t.b) }); g.b = t.b }
    setSun(); list(); types(); bar(90); place(); try { R.compile(S, cam) } catch (e) { console.error(e) } PF.t['화면 준비(글자표 등)'] = Math.round(performance.now()) // 셰이더를 미리 만들기 시작해 둔다(주변 시설을 세우는 동안 그래픽 쪽에서 준비)
    Object.assign(window, { __app: { view, look, at, spot: () => spot, frame, draw, showDong, setUnit, moveTrains, LIFE, tags, dong: () => dong, towers, units, enter, leave, step, types, lit, G, facts, place, to, PRE, setSun, cam, R, S, hit, win, set: o => { if (o.day) day = o.day; if (o.hour) hour = o.hour; setSun() }, land: () => { if (fly) { Object.assign(view, fly.e); fly = null } dirty = true; frame(performance.now()) } } })
  } catch (e) { console.error(e); $('lt').textContent = '화면을 불러오지 못했습니다. 새로고침해 주세요.' }
})()
