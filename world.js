// 단지, 땅, 나무, 부성역을 세우는 부분. 좌표 1 = 1m, x 동쪽, z 남쪽, y = 해발높이 - 40
import * as T from './three.js?a=bd518892'
import D from './data.js?a=bd518892'
export const Y0 = 40
export const FL1 = 3.8, FLH = 2.8, PARA = 1.45          // 1층 3.8m, 기준층 2.8m, 파라펫 1.45m
export const topOf = f => FL1 + FLH * (f - 1)
export const floorY = f => f < 2 ? 0 : FL1 + FLH * (f - 2)
export const PADY = { 4: 45.3 - Y0, 3: 51.2 - Y0, 5: 50.3 - Y0, 6: 52.5 - Y0, 1: 57 - Y0, 2: 54.7 - Y0 }
// 2단지 부출입구 마당(공식 CG sub31-img06: 남쪽 18m 도로 높이, 데크보다 약 7m 낮음; 마당 바닥은 남쪽 바닥 덮개 위라 SUB2Y + 1.3). SUB2C = 공식 배치도에서 딴 마당 외곽(서쪽 돌봄센터 앞 ~ 지하1층 주차장 입구 ~ 201동 아래 옹벽)
export const SUB2Y = PADY[2] - 8.2, SUB2C = [[139.5, 608], [140, 598.5], [148, 590], [150.6, 586.5], [149, 580], [147.6, 574], [148.5, 571.5], [155.8, 563.6], [174.2, 558.8], [175.6, 559.6], [198, 584.3], [206, 580.8], [213.5, 580.1], [214, 608]]
export const baseOf = b => b >= 304 && b <= 307 ? 53.6 - Y0 : PADY[Math.floor(b / 100)]
export const boxes = []                                    // 햇빛·앞 동 거리 계산용 상자
const V = (x, y, z) => new T.Vector3(x, y, z)
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647

/* ---------- 땅 높이 ---------- */
// 1·2·5·6단지: 공식 홈페이지 단지배치도의 대지 경계와 그림 범위 (동 중심으로 맞춘 좌표)
const OFF = {"5":{"pad":[[-314.3,-80.2],[-121.7,-102.3],[-121.7,126.0],[-216.4,128.2],[-251.1,110.9],[-279.6,103.0],[-371.1,93.5],[-336.4,6.7]],"crop":[-374.1,-105.3,-118.7,131.1]},"6":{"pad":[[-409.6,187.0],[-346.5,201.2],[-284.0,212.2],[-283.0,471.8],[-380.3,503.4],[-476.6,517.6],[-487.6,506.5],[-482.9,426.6],[-468.7,348.0],[-440.3,275.4]],"crop":[-490.6,184.0,-280.0,520.6]},"2":{"pad":[[-51.6,404.0],[42.3,354.0],[183.6,308.1],[189.9,312.7],[219.7,419.5],[247.7,522.2],[257.8,569.4],[253.2,575.7],[193.5,593.8],[115.0,613.7],[54.9,597.2],[24.8,589.7],[22.8,427.4],[-51.3,428.3]],"crop":[-54.6,305.1,260.8,616.7]},"1":{"pad":[[-442.2,567.8],[-324.9,551.0],[-247.6,527.5],[-158.4,483.2],[-131.7,467.0],[-116.8,470.0],[-117.5,686.7],[-294.2,687.6],[-294.3,719.7],[-444.2,719.2]],"crop":[-447.2,464.0,-114.0,722.6]}}
for (const k in OFF) { D.pad[k] = OFF[k].pad; D.crop[k] = OFF[k].crop }
const padPoly = Object.entries(D.pad)
const padBox = padPoly.map(([, p]) => [Math.min(...p.map(q => q[0])) - 30.5, Math.max(...p.map(q => q[0])) + 30.5, Math.min(...p.map(q => q[1])) - 30.5, Math.max(...p.map(q => q[1])) + 30.5])
function inside(p, x, z) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [e, f] = p[j]; if ((b > z) !== (f > z) && x < (e - a) * (z - b) / (f - b) + a) c = !c } return c }
function edgeDist(p, x, z) { let m = 1e9; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[j], [e, f] = p[i], dx = e - a, dz = f - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz))); m = Math.min(m, Math.hypot(x - a - t * dx, z - b - t * dz)) } return m }
// 업성수변로 서쪽 가장자리(공식 5·6단지 배치도): 호수 윤곽이 도로를 덮지 않게 그 서쪽으로 민다
const WQ = [[-361.0, -141.7], [-361.0, -129.7], [-360.5, -99.3], [-358.2, -62.5], [-370.4, -25.9], [-384.2, 13.7], [-399.1, 53.2], [-415.4, 92.8], [-432.5, 132.6], [-450.1, 172.6], [-467.3, 212.9], [-483.6, 253.4], [-498.1, 294.3], [-510.2, 335.4], [-519.4, 376.6], [-525.5, 417.9], [-528.7, 459.1], [-529.6, 499.7], [-529.6, 525.0], [-531.6, 566]]
{ // 골프연습장 앞 물가를 네이버 지도(src/naver2.png)대로 서쪽으로: 그물이 물 위에 걸치지 않게(팀장님 12/27 "선이 잘못됐네, 사진 잘 보고 해")
  const L = D.far.lakes[0], fi = (x, z) => L.findIndex(p => Math.hypot(p[0] - x, p[1] - z) < 5), mv = (x, z, nx, nz) => { const i = fi(x, z); if (i >= 0) L[i] = [nx, nz]; return i }
  mv(-564, 320, -588, 335); mv(-564, 308, -585, 298); mv(-590, 267, -606, 250); mv(-501, 71, -508, 54); mv(-499, 39, -490, 34); const i = mv(-588, 197, -611, 207); if (i >= 0) L.splice(i + 1, 0, [-594, 163], [-566, 126], [-536, 89]) }
for (const l of D.far.lakes) { for (let i = l.length - 1; i >= 0; i--) { const a = l[i], b = l[(i + 1) % l.length], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 8); for (let k = n - 1; k > 0; k--) l.splice(i + 1, 0, [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]) } for (const q of l) { if (q[1] < WQ[0][1] - 60 || q[1] > WQ[WQ.length - 1][1]) continue; let x = WQ[0][0]; for (let i = 1; i < WQ.length; i++) if (q[1] >= WQ[i - 1][1] && q[1] <= WQ[i][1]) x = WQ[i - 1][0] + (WQ[i][0] - WQ[i - 1][0]) * (q[1] - WQ[i - 1][1]) / (WQ[i][1] - WQ[i - 1][1]); if (q[0] > x - 5) q[0] = x - 5 } }
const lakeP = D.far.lakes, lakeB = lakeP.map(l => [Math.min(...l.map(p => p[0])), Math.max(...l.map(p => p[0])), Math.min(...l.map(p => p[1])), Math.max(...l.map(p => p[1]))])
// 3단지 주출입구 앞은 조경도에 +45.0(앞 도로와 같은 높이). 단지 판(51.2)을 입구 쪽에서 그만큼 낮춘다(안쪽으로 26m에 걸쳐 올라감)
const padRaw = (k, x, z) => { if (k != 3 || z > 146 || z < 110) return 0; const a = x - 23, w = a < 0 && z > 133 ? Math.min(1, (z - 133) / 1.5) : 0, hw = a > 0 ? 23 : 23.5, b = Math.abs(a), f0 = b < hw ? 1 : b > hw + 1.5 ? 0 : (hw + 1.5 - b) / 1.5, f1 = b < 44.5 ? 1 : b > 46 ? 0 : (46 - b) / 1.5, fx = Math.max(f0, f1 * w), fz = z < 120 ? 1 : (146 - z) / 26; return 5.9 * fx * fz } // 3단지 주출입구: 도로 높이에서 단지 높이까지 완만한 비탈(배치도 그림이 늘어지지 않게), 옆은 옹벽
export function padDrop(k, x, z) { const r = padRaw(k, x, z); return r }
// 호수 안인지 빨리 보기(로딩 줄이기): 4m 칸마다 '확실히 안/확실히 밖/물가'를 한 번만 계산해 두고, 물가 칸만 정확히 따진다. 결과는 inside()와 같다
const lakeG = lakeP.map((l, i) => ({ x0: lakeB[i][0], z0: lakeB[i][2], nx: Math.ceil((lakeB[i][1] - lakeB[i][0]) / 4) + 1, nz: Math.ceil((lakeB[i][3] - lakeB[i][2]) / 4) + 1, c: null }))
function lakeIn(i, x, z) { const G = lakeG[i]; G.c ??= new Int8Array(G.nx * G.nz); const cx = Math.floor((x - G.x0) / 4), cz = Math.floor((z - G.z0) / 4), k = cz * G.nx + cx; let st = G.c[k]; if (!st) { const mx = G.x0 + cx * 4 + 2, mz = G.z0 + cz * 4 + 2; st = G.c[k] = edgeDist(lakeP[i], mx, mz) > 2.9 ? (inside(lakeP[i], mx, mz) ? 1 : 2) : 3 } return st === 1 || (st === 3 && inside(lakeP[i], x, z)) }
// 로딩 줄이기: 땅 판을 만들 때 부르는 땅 높이(약 4만 번, 계산이 무거움)는 미리 계산해 ground.bin에 넣어 둔다.
// 부르는 순서와 자리(x, z)가 파일과 같을 때만 그 값을 쓰고, 다르면 그 자리에서 계산한다. world.js의 땅·호수·단지 판을 고치면 ground.bin을 다시 만들 것(주소 끝에 ?bake=1, window.__groundBake)
let GM = null, gi = 0, GREC = null
export function ground(x, z) {
  if (GM) { const fx = Math.fround(x), fz = Math.fround(z); for (let j = gi, e = Math.min(GM.n, gi + 24); j < e; j++) if (GM.x[j] === fx && GM.z[j] === fz) { gi = j + 1; return GM.h[j] } }
  const h = ground0(x, z); if (GREC) GREC.push(x, z, h); return h
}
function ground0(x, z) {
  for (let i = 0; i < lakeP.length; i++) if (x > lakeB[i][0] && x < lakeB[i][1] && z > lakeB[i][2] && z < lakeB[i][3] && lakeIn(i, x, z)) return -1
  let a = 0, w = 0
  for (const [u, v, e] of D.ev) { const q = 1 / (((x - u) ** 2 + (z - v) ** 2) ** 1.5 + 60); a += e * q; w += q }
  let h = a / w - Y0
  for (let i = 0; i < padPoly.length; i++) { // 로딩 줄이기: 결과에 영향이 없는 경우(높이가 판보다 낮거나, 판에서 30m 넘게 떨어짐)는 거리 계산을 건너뛴다. 결과는 전과 같다
    const k = padPoly[i][0], p = padPoly[i][1], lim = PADY[k] - .45; if (!(h > lim)) continue
    const B = padBox[i]; if (x < B[0] || x > B[1] || z < B[2] || z > B[3]) continue
    const d = inside(p, x, z) ? 0 : edgeDist(p, x, z)
    if (d < 30) h = lim + (h - lim) * Math.max(0, d - 6) / 24
  }
  const sx = Math.max(0, Math.abs(x - D.station[0] + 18) - 45), sz = Math.max(0, Math.abs(z - D.station[1]) - 60), sd = Math.hypot(sx, sz) // 부성역 광장은 평평하게
  if (sd < 40) h = .5 + (h - .5) * sd / 40
  if (z > 335 && z < 478 && x > 150) { // 2단지 주출입구 앞: 공식 배치도는 회차로가 동쪽 도로에 바로 이어지므로 도로와 그 둘레 땅을 단지 높이로 올린다(남쪽 상가 앞은 다시 낮아짐)
    const xc = 236 + (z - 418) * .283, fz = z < 398 ? (z - 335) / 63 : z > 420 ? (478 - z) / 58 : 1, fx = x < xc + 11 ? 1 : Math.max(0, 1 - (x - xc - 11) / 16), f = fz * fz * (3 - 2 * fz) * fx, top = PADY[2] - .35
    if (h < top) h += (top - h) * f
  }
  { const dx = Math.max(0, 128 - x, x - 240), dz = Math.max(0, 546 - z, z - 614), ds = Math.hypot(dx, dz); if (ds < 45) { const k = 1 - ds / 45; h += (SUB2Y - h) * k * k * (3 - 2 * k) } } // 2단지 부출입구 마당과 그 앞 도로는 데크보다 7m 낮은 한 높이(공식 CG)
  return h
}

/* ---------- 밤 ---------- */
// night 0 낮 ~ 1 밤, lit 불 켜진 집의 비율. 값은 app.js의 setSun이 바꾼다
export const NIGHT = { night: { value: 0 }, lit: { value: 0 } }, nightOnly = []
const HASH = 'float hs(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}'
// 외벽: 창 그림(emissiveMap)의 초록 값 = 창 번호. 집마다 켜지고 꺼짐
function litWindows(m) {
  m.emissive.set(0xffffff)
  m.onBeforeCompile = s => {
    s.uniforms.uN = NIGHT.night; s.uniforms.uL = NIGHT.lit
    s.vertexShader = 'flat varying float vWall;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWall=floor(dot(position,normal)*.37+.21);')
    s.fragmentShader = 'flat varying float vWall;uniform float uN,uL;' + HASH + '\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `vec4 wm=texture2D(emissiveMap,vEmissiveMapUv);float fl=floor(vEmissiveMapUv.y*4.),un=floor(vEmissiveMapUv.x),r=hs(vec3(fl+vWall*7.,un*5.+floor(wm.g*10.+.5),vWall+3.)),r2=hs(vec3(un+9.,fl*3.+vWall,floor(wm.g*10.+.5)));
      totalEmissiveRadiance=mix(vec3(1.,.50,.18),vec3(1.,.74,.42),r2)*step(r,uL)*wm.r*uN*(.55+.6*r2);`)
  }
  return m
}
// 먼 도시: 위치로 불빛을 흩뿌림
function litCity(m) {
  m.onBeforeCompile = s => {
    s.uniforms.uN = NIGHT.night; s.uniforms.uL = NIGHT.lit
    s.vertexShader = 'varying vec3 vWp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;')
    s.fragmentShader = 'varying vec3 vWp;uniform float uN,uL;' + HASH + '\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', 'vec3 q=vec3((vWp.x+vWp.z*.7)/6.,vWp.y/3.2,(vWp.z-vWp.x*.7)/60.);vec2 fq=fract(q.xy);totalEmissiveRadiance=vec3(1.,.78,.5)*uN*(step(hs(floor(q)+40.),uL*.6)*step(.2,fq.x)*step(fq.x,.8)*step(.3,fq.y)*step(fq.y,.85)*.8+.015);')
  }
  return m
}
const glows = [] // 밤에만 스스로 빛나는 재질 [재질, 색, 세기]
const glow = (m, c, k) => { m.emissive.set(c); m.emissiveIntensity = 0; glows.push([m, k]); return m }
export function setNight(n, lit) { NIGHT.night.value = n; NIGHT.lit.value = lit; for (const [m, k] of glows) m.emissiveIntensity = n * k; for (const o of nightOnly) { o.visible = n > .02; o.material.opacity = n * o.userData.k } hills?.color.setHex(0xa3b9bd).lerp(new T.Color(0x111a26), n) }
let hills
// 가로등: 단지 둘레 길, 과선교, 부성역 앞
function lamps() {
  const L = [], put = (x, z, y = ground(x, z)) => { if (!L.some(q => Math.hypot(q[0] - x, q[2] - z) < 16)) L.push([x, y, z]) }
  for (const k in D.pad) { const p = D.pad[k], cx = p.reduce((s, q) => s + q[0], 0) / p.length, cz = p.reduce((s, q) => s + q[1], 0) / p.length; p.forEach((a, i) => { const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 30)); for (let j = 0; j < n; j++) { const x = a[0] + (b[0] - a[0]) * j / n, z = a[1] + (b[1] - a[1]) * j / n, r = Math.hypot(x - cx, z - cz); put(x + (x - cx) / r * 9, z + (z - cz) / r * 9) } }) }
  const c = CR(D.bridge.map(([x, z], i) => [x, z, [9.6, 10.2, 10.4, 10.4][i]])); for (let i = 0; i <= 5; i++) { const p = c.getPointAt(i / 5); L.push([p.x, p.y + .3, p.z]) }
  for (const z of [-22, 0, 22]) L.push([STATION.x - 46, 1, STATION.z + z])
  const sp = tex(canvas(64, 64, c => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,220,160,.55)'); g.addColorStop(1, 'rgba(255,190,110,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64) }), true, false), g = new T.Group()
  const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(L.flatMap(q => [q[0], q[1] + 8, q[2]]), 3))
  const o = { transparent: true, depthWrite: false, blending: T.AdditiveBlending, color: 0xffd9a0, map: sp }, pt = new T.Points(b, new T.PointsMaterial({ ...o, size: 9 })); pt.userData.k = 1
  const pg = new T.PlaneGeometry(38, 38).rotateX(-Math.PI / 2), pool = new T.InstancedMesh(pg, new T.MeshBasicMaterial({ ...o, polygonOffset: true, polygonOffsetFactor: -4 }), L.length); L.forEach((q, i) => pool.setMatrixAt(i, new T.Matrix4().makeTranslation(q[0], q[1] + .7, q[2]))); pool.userData.k = .75; pool.renderOrder = 4; pool.frustumCulled = false
  for (const m of [pt, pool]) { m.visible = false; nightOnly.push(m); g.add(m) } return g
}

/* ---------- 외벽 그림 ---------- */
const NOPAINT = new Set(['fill', 'stroke', 'fillRect', 'strokeRect', 'drawImage', 'fillText', 'strokeText', 'clearRect'])
// 구운 그림(calm0~3.webp)을 얹을 그림판이면, calm() 앞의 칠하기는 어차피 덮이므로 건너뛴다(선 모양·색 같은 상태와 난수 순서는 그대로 흘러가게 두고 칠하는 호출만 뺌)
function skipPaint(x) { let on = false; const p = new Proxy(x, { get(t, k) { if (k === '__real') { on = true; return t } const v = t[k]; return typeof v === 'function' ? (!on && NOPAINT.has(k) ? () => { } : v.bind(t)) : v }, set(t, k, v) { t[k] = v; return true } }); return p }
function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const bk = CB && CB[ci], x = c.getContext('2d', w * h > 3e6 ? { willReadFrequently: true } : undefined); draw(bk && bk.width === w && bk.height === h ? skipPaint(x) : x, w, h); return c } // 큰 지도 그림은 픽셀을 읽어 색을 바꾸므로(calm) 읽기가 빠른 방식으로
function tex(c, srgb = true, rep = true) { const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t }
// 한 칸 = 세대 하나 너비 x 4개 층. kind: g 큰 창, s 작은 창, w 흰 벽, b 갈색 벽, d 짙은 벽
function facade(cells, frame = '#ecece8', dark = '#46484d') {
  const W = 1024, H = 1024, F = 256, rough = canvas(W, H, () => { }), rc = rough.getContext('2d'), lamp = canvas(W / 2, H / 2, c => { c.fillStyle = '#000'; c.fillRect(0, 0, W, H) }), lc = lamp.getContext('2d')
  rc.fillStyle = 'rgb(255,215,0)'; rc.fillRect(0, 0, W, H)
  const col = canvas(W, H, (c) => {
    for (let f = 0; f < 4; f++) {
      const y = f * F; let x = 0, id = 0
      for (const [k, wd] of cells) {
        const w = wd * W
        c.fillStyle = k === 'w' ? frame : k === 'b' ? '#6f4c40' : dark; c.fillRect(x, y, w + 1, F)
        if (k === 'g' || k === 's') {
          const big = k === 'g', m = big ? 7 : w * .2, X = x + m, Wd = w - 2 * m, top = y + (big ? 34 : 62), ht = big ? 196 : 128
          c.fillStyle = '#e4e6e6'; c.fillRect(X - 5, top - 5, Wd + 10, ht + 10)
          const g = c.createLinearGradient(0, top, 0, top + ht), v = rnd() * 26
          g.addColorStop(0, `rgb(${36 + v},${50 + v},${66 + v})`); g.addColorStop(.55, `rgb(${70 + v},${92 + v},${112 + v})`); g.addColorStop(1, `rgb(${44 + v},${58 + v},${72 + v})`)
          c.fillStyle = g; c.fillRect(X, top, Wd, ht)
          if (rnd() < .5) { c.fillStyle = 'rgba(236,232,222,.5)'; const cw = Wd * (.14 + rnd() * .16); c.fillRect(X, top, cw, ht); if (rnd() < .6) c.fillRect(X + Wd - cw, top, cw, ht) }
          if (rnd() < .12) { c.fillStyle = 'rgba(255,214,150,.45)'; c.fillRect(X, top, Wd, ht) }
          c.fillStyle = '#cfd4d6'; const n = big ? (Wd > 260 ? 3 : 2) : 2
          for (let i = 1; i < n; i++) c.fillRect(X + Wd * i / n - 2.5, top, 5, ht)
          if (big) { c.fillRect(X, top + ht * .56, Wd, 5); c.fillStyle = 'rgba(210,222,228,.22)'; c.fillRect(X, top + ht * .58, Wd, ht * .42) }
          rc.fillStyle = 'rgb(255,45,0)'; rc.fillRect(X, top, Wd, ht)
          lc.fillStyle = `rgb(255,${id++ * 26},0)`; lc.fillRect(X / 2, top / 2, Wd / 2, (big ? ht * .56 : ht) / 2); lc.fillStyle = `rgb(150,${(id - 1) * 26},0)`; if (big) lc.fillRect(X / 2, (top + ht * .58) / 2, Wd / 2, ht * .21); lc.fillStyle = '#000'; for (let i = 1; i < (big ? (Wd > 260 ? 3 : 2) : 2); i++) lc.fillRect((X + Wd * i / (big ? (Wd > 260 ? 3 : 2) : 2)) / 2 - 1.5, top / 2, 3, ht / 2)
        }
        x += w
      }
      c.fillStyle = frame; c.fillRect(0, y, W, 15); c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(0, y + 15, W, 5)
      rc.fillStyle = 'rgb(255,215,0)'; rc.fillRect(0, y, W, 16)
    }
  })
  return litWindows(new T.MeshStandardMaterial({ map: tex(col), roughnessMap: tex(rough, false), emissiveMap: tex(lamp, false), roughness: 1, metalness: 0, envMapIntensity: 1.1 }))
}
// 평면도(브리핑북 22~30쪽)대로 그리는 외벽. 한 칸 = 세대 한 면 너비 x 4개 층
// spec [종류, 시작, 끝](너비 비율): g 거실 창(3짝) v 발코니 창 b 침실 창 h 거실 옆 창 s 작은 창 l 실외기실 루버.  bg [시작, 끝, 색]
const DK = '#4b4e53', BR = '#7b5a49'
function face(spec, bg = [], frame = '#9da1a4', share) {
  const W = 1024, H = 1024, F = 256, rough = canvas(W / 2, H / 2, c => { c.fillStyle = 'rgb(255,215,0)'; c.fillRect(0, 0, W, H) }), rc = rough.getContext('2d'), lamp = canvas(W / 2, H / 2, c => { c.fillStyle = '#000'; c.fillRect(0, 0, W, H) }), lc = lamp.getContext('2d')
  const col = canvas(W, H, c => {
    for (let f = 0; f < 4; f++) {
      const y = f * F; c.fillStyle = frame; c.fillRect(0, y, W, F)
      for (const [a, b, k] of bg) { c.fillStyle = k; c.fillRect(a * W, y, (b - a) * W, F) }
      // 공식 투시도(5블록)처럼 회색 벽에 흰 세로 띠: 세대 경계와 창 묶음 사이
      { c.fillStyle = '#f3f3f0'; c.fillRect(0, y, 13, F); c.fillRect(W - 13, y, 13, F); if (!share) for (let i = 1; i < spec.length; i++) { const g0 = spec[i - 1][2], g1 = spec[i][1]; if (g1 - g0 > .05) c.fillRect((g0 + g1) / 2 * W - 7, y, 14, F) } }
      spec.forEach(([k, a, b], id) => {
        const X = a * W, Wd = (b - a) * W
        if (k === 'l') { c.fillStyle = '#5b5e62'; c.fillRect(X, y + 30, Wd, 216); c.fillStyle = '#33363a'; for (let i = 0; i < 15; i++) c.fillRect(X + 3, y + 37 + i * 14, Wd - 6, 7); return }
        const sm = k === 's', top = y + (sm ? 72 : 36), ht = sm ? 100 : 208, cuts = k === 'g' ? [.27, .73] : Wd > 50 ? [.5] : []
        c.fillStyle = '#dcdfdf'; c.fillRect(X - 4, top - 4, Wd + 8, ht + 8)
        const g = c.createLinearGradient(0, top, 0, top + ht), v = rnd() * 26
        g.addColorStop(0, `rgb(${36 + v},${50 + v},${66 + v})`); g.addColorStop(.55, `rgb(${70 + v},${92 + v},${112 + v})`); g.addColorStop(1, `rgb(${44 + v},${58 + v},${72 + v})`)
        c.fillStyle = g; c.fillRect(X, top, Wd, ht)
        if (k !== 'v' && rnd() < .5) { c.fillStyle = 'rgba(236,232,222,.5)'; const cw = Wd * (.14 + rnd() * .16); c.fillRect(X, top, cw, ht); if (rnd() < .6) c.fillRect(X + Wd - cw, top, cw, ht) }
        if (rnd() < .1) { c.fillStyle = 'rgba(255,214,150,.4)'; c.fillRect(X, top, Wd, ht) }
        c.fillStyle = '#cfd4d6'; for (const q of cuts) c.fillRect(X + Wd * q - 2, top, 4, ht)
        if (!sm) { const ry = top + ht - 100; c.fillStyle = 'rgba(205,220,226,.2)'; c.fillRect(X, ry, Wd, 100); c.fillStyle = '#2c2f33'; c.fillRect(X, ry, Wd, 4); c.fillRect(X, top + ht - 5, Wd, 5); c.fillStyle = 'rgba(44,47,51,.55)'; for (let i = 0; i <= Wd; i += 9) c.fillRect(X + i, ry, 1.6, 100) }
        rc.fillStyle = 'rgb(255,45,0)'; rc.fillRect(X / 2, top / 2, Wd / 2, ht / 2)
        lc.fillStyle = `rgb(255,${id * 26},0)`; lc.fillRect(X / 2, top / 2, Wd / 2, (sm ? ht : ht - 100) / 2); if (!sm) { lc.fillStyle = `rgb(150,${id * 26},0)`; lc.fillRect(X / 2, (top + ht - 96) / 2, Wd / 2, 46) } lc.fillStyle = '#000'; for (const q of cuts) lc.fillRect((X + Wd * q) / 2 - 1.5, top / 2, 3, ht / 2)
      })
      const bh = f ? 13 : 26; c.fillStyle = frame; c.fillRect(0, y, W, bh); c.fillStyle = 'rgba(0,0,0,.26)'; c.fillRect(0, y + bh, W, 4); rc.fillStyle = 'rgb(255,215,0)'; rc.fillRect(0, y / 2, W, bh / 2)
    }
  })
  return litWindows(new T.MeshStandardMaterial({ map: tex(col), roughnessMap: share ? share.roughnessMap : tex(rough, false), emissiveMap: share ? share.emissiveMap : tex(lamp, false), roughness: 1, metalness: 0, envMapIntensity: 1.1 }))
}
// 타입별 평면: 정면을 밖에서 볼 때 왼쪽→오른쪽. core 현관(코어)이 있는 쪽(1 오른쪽), room 거실 너비, win 거실 창 너비, fin 방 사이 벽
// 84B·102B(모서리 세대): w 긴 면(끝면 쪽부터), end 끝면(긴 면 쪽 모서리부터), proj 주방·다용도실이 내민 구간, side·swin 거실 옆벽과 옆 창
export const PLAN = {
  '84A': { core: 1, room: 4.2, win: 3.15, w: [['l', .02, .135], ['v', .145, .255], ['g', .325, .535], ['b', .63, .725], ['b', .83, .935]], fin: [0, .27, .575, .77, 1], bg: [[.012, .262, DK], [.735, .82, BR]] },
  '102A': { core: 1, room: 4.8, win: 3.25, w: [['l', .016, .127], ['v', .135, .253], ['g', .32, .52], ['b', .62, .73], ['b', .83, .95]], fin: [0, .26, .58, .775, 1], bg: [[.01, .255, DK], [.74, .82, BR]] },
  '116': { core: -1, room: 5, win: 3.5, w: [['b', .04, .15], ['b', .21, .32], ['g', .41, .59], ['v', .665, .86], ['l', .875, .975]], fin: [0, .175, .35, .64, 1], bg: [[.648, .99, DK], [.158, .2, BR]] },
  '84B': { room: 4.5, win: 3.3, side: 3.65, swin: 1.8, w: [['h', .09, .2], ['b', .64, .75], ['b', .83, .95]], proj: [.26, .63], end: [['g', .08, .46], ['v', .58, .77], ['l', .8, .97]], mid: .53, bg: [[.76, .82, BR]], ebg: [[.545, .99, DK]] },
  '102B': { room: 4.95, win: 3.6, side: 3.85, swin: 1.9, w: [['h', .08, .2], ['b', .65, .77], ['b', .83, .955]], proj: [.22, .64], end: [['g', .06, .39], ['v', .49, .64], ['l', .65, .79]], mid: .44, bg: [[.78, .82, BR]], ebg: [[.455, .99, DK]] }
}
const mid = ([, a, b]) => (a + b) / 2
for (const k in PLAN) { const p = PLAN[k]; p.gc = mid((p.end || p.w).find(w => w[0] === 'g')); if (p.end) p.hc = mid(p.w[0]) }
const std = (color, roughness = .85, o = {}) => new T.MeshStandardMaterial({ color, roughness, ...o })
const M = {}
function mats() {
  const L = [['w', .022], ['g', .2], ['w', .022], ['g', .315], ['w', .022], ['g', .185], ['b', .03], ['g', .182], ['w', .022]]
  M.front = facade(L)
  // 홈페이지 CG처럼 흰 동과 짙은 동 두 가지 외벽
  const dk = l => (l || []).map(([a, b, c]) => [a, b, c === DK ? '#35383c' : c])
  for (const k in PLAN) { const p = PLAN[k]; M['t' + k] = face(p.w, p.bg); M['t' + k + 'd'] = face(p.w, dk(p.bg), '#4c4f54', M['t' + k]); if (p.end) { M['e' + k] = face(p.end, p.ebg); M['e' + k + 'd'] = face(p.end, dk(p.ebg), '#4c4f54', M['e' + k]) } }
  M.endW = face([['b', .07, .3], ['b', .7, .93]], [[.36, .64, '#b4b7b9']]); M.endWd = face([['b', .07, .3], ['b', .7, .93]], [[.36, .64, '#3f4247']], '#4c4f54', M.endW) // 1·2·5·6단지 날개 끝 면: 층마다 방 창 두 개, 가운데는 IPARK 글자 자리
  M.sideD = std(0x62656a, .8)
  M.proj = face([['s', .1, .3], ['s', .62, .8]], [[0, 1, '#aeb1b3']])
  M.front2 = facade([['w', .03], ['g', .2], ['w', .02], ['g', .3], ['w', .02], ['g', .18], ['d', .05], ['g', .18], ['w', .02]], '#eceae4', '#6a625b')
  M.end = facade([['w', .05], ['g', .5], ['w', .04], ['g', .36], ['w', .05]])
  M.back = facade([['w', .1], ['s', .15], ['d', .07], ['s', .2], ['w', .12], ['s', .2], ['d', .06], ['w', .1]], '#e9e9e5', '#8a8987')
  M.nb = facade([['w', .025], ['g', .21], ['w', .025], ['g', .29], ['w', .025], ['g', .19], ['d', .025], ['g', .19], ['w', .02]], '#e6e5e0', '#6d6b6a')
  M.side = new T.MeshStandardMaterial({ roughness: .8, map: tex(canvas(256, 256, (c, w, h) => { c.fillStyle = '#a3a7aa'; c.fillRect(0, 0, w, h); c.fillStyle = '#f1f1ee'; for (let i = 0; i < 2; i++)c.fillRect(i * 128, 0, 10, h); c.fillStyle = 'rgba(90,90,90,.20)'; for (let i = 0; i < 4; i++)c.fillRect(i * 64 + 31, 0, 2, h); c.fillStyle = 'rgba(90,90,90,.12)'; for (let i = 0; i < 4; i++)c.fillRect(0, i * 64, w, 2) })) })
  M.sideG = new T.MeshStandardMaterial({ roughness: .2, metalness: .3, envMapIntensity: 1, map: tex(canvas(256, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#aeb9c1'); g.addColorStop(.5, '#8f9ca6'); g.addColorStop(1, '#b6c0c7'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 4; i++) c.fillRect(i * 64, 0, 3, h); c.fillStyle = 'rgba(20,40,60,.35)'; for (let i = 0; i < 4; i++) c.fillRect(0, i * 64, w, 3) })) })
  M.slit = std(0x2c3742, .25, { envMapIntensity: 1.2 })
  M.white = std(0xe2e2df); M.dark = std(0x505358); M.stone = std(0x77716b); M.roof = std(0xb9bab8, .95)
  M.solar = std(0x2e3a48, .35); M.grass = std(0x6f9d4c, 1); M.wall = std(0xa39c92, .95); M.glass = std(0x8fb4c9, .12, { envMapIntensity: 1.5 })
  M.wood = std(0x8a7768, .8); M.asphalt = std(0x6c7075, .95); M.pave = std(0xc9c6bf, .95); M.blue = std(0x1f5fc4, .5); M.water = std(0x2f79c6, .9, { envMapIntensity: .15 })
}

/* ---------- 면을 모아 한 번에 그리기 ---------- */
class Bag {
  constructor() { this.m = new Map() }
  quad(mat, a, b, y0, y1, u0, u1, v0, v1) { // a→b: 밖에서 볼 때 왼쪽→오른쪽 바닥 두 점 [x,z]
    let g = this.m.get(mat); if (!g) this.m.set(mat, g = { p: [], n: [], u: [], i: [] })
    const k = g.p.length / 3, dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l
    g.p.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y1, a[1]); for (let i = 0; i < 4; i++)g.n.push(nx, 0, nz)
    g.u.push(u0, v0, u1, v0, u1, v1, u0, v1); g.i.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  flat(mat, pts, y) {
    let g = this.m.get(mat); if (!g) this.m.set(mat, g = { p: [], n: [], u: [], i: [] })
    const k = g.p.length / 3; for (const [x, z] of pts) { g.p.push(x, y, z); g.n.push(0, 1, 0); g.u.push(x / 8, z / 8) } g.i.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  build(o = {}) {
    const G = new T.Group()
    for (const [mat, g] of this.m) {
      const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(g.p, 3)); b.setAttribute('normal', new T.Float32BufferAttribute(g.n, 3)); b.setAttribute('uv', new T.Float32BufferAttribute(g.u, 2)); b.setIndex(g.i)
      const m = new T.Mesh(b, mat); m.castShadow = o.cast !== false; m.receiveShadow = true; G.add(m)
    } return G
  }
}
// 네 모서리(앞왼, 앞오, 뒤오, 뒤왼 : 밖에서 앞면을 볼 때)
function corners(c, al, nr, L, fr, bk) {
  // 앞면을 밖에서 보면 왼쪽 = 법선을 등지고 오른손 방향의 반대
  const s = al[0] * nr[1] - al[1] * nr[0] > 0 ? 1 : -1, a = [al[0] * s, al[1] * s], q = (t, n) => [c[0] + a[0] * t + nr[0] * n, c[1] + a[1] * t + nr[1] * n]
  return [q(-L / 2, fr), q(L / 2, fr), q(L / 2, -bk), q(-L / 2, -bk)]
}
const geo = new T.BoxGeometry(1, 1, 1)
let _gr, _pv
function grain() { return _gr ??= (() => { let s2 = 5; const r = () => (s2 = s2 * 16807 % 2147483647) / 2147483647, t = tex(canvas(256, 256, q => { q.fillStyle = '#e9e9e9'; q.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { const v = 200 + r() * 55 | 0; q.fillStyle = `rgb(${v},${v},${v})`; q.fillRect(r() * 256, r() * 256, 2 + r() * 3, 2 + r() * 3) } }), true, true); return t })() }
function paver() { return _pv ??= (() => { let s2 = 9; const r = () => (s2 = s2 * 16807 % 2147483647) / 2147483647, t = tex(canvas(256, 256, q => { q.fillStyle = '#a9a69f'; q.fillRect(0, 0, 256, 256); for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) { const v = 186 + r() * 30 | 0; q.fillStyle = `rgb(${v},${v - 2},${v - 7})`; q.fillRect(i * 32 + (j % 2) * 16 + 1, j * 16 + 1, 30, 14) } }), true, true); t.repeat.set(3, 6); return t })() }
const bushG = (() => { const g = new T.IcosahedronGeometry(.66, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + .2 * Math.sin(x * 9 + y * 5) * Math.cos(z * 8 + y * 3); P.setXYZ(i, x * k, Math.max(y * k, -.3), z * k) } g.computeVertexNormals(); return g })() // 관목: 둥글고 울퉁불퉁한 덩어리
class Inst { constructor() { this.l = [] } add(x, y, z, w, h, d, r = 0, rx = 0) { this.l.push(new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, r, 0, 'YXZ')), V(w, h, d))) } mesh(mat, cast = true, g = geo, vary = 0) { const m = new T.InstancedMesh(g, mat, this.l.length); this.l.forEach((a, i) => m.setMatrixAt(i, a)); if (vary) { const c = new T.Color(); this.l.forEach((a, i) => { const k = Math.sin(i * 12.9898) * 43758.5453, f = k - Math.floor(k), h = Math.sin(i * 78.233) * 9631.7, f2 = h - Math.floor(h); m.setColorAt(i, c.setRGB(1 - vary + f * vary * 1.5, 1 - vary * .6 + f2 * vary, 1 - vary + f * vary)) }) } m.castShadow = cast; m.receiveShadow = true; m.computeBoundingSphere(); return m } }

/* ---------- 3·4단지: 호 단위로 정밀하게 ---------- */
export const units = D.U, towers = {}
// 현관(코어)이 세대의 어느 쪽인지 보고 평면이 뒤집힌 세대(mir)를 가린다
for (const u of units) if (!u.corner) {
  const s = u.al[0] * u.nr[1] - u.al[1] * u.nr[0] > 0 ? 1 : -1, cs = D.C.filter(c => c.b === u.b).map(c => { const dx = c.c[0] - u.c[0], dz = c.c[1] - u.c[1], t = (dx * u.al[0] + dz * u.al[1]) * s, n = dx * u.nr[0] + dz * u.nr[1]; return { t, d: Math.hypot(dx, dz), near: c.w < 9 && Math.hypot(Math.max(Math.abs(t) - u.L / 2, 0), Math.max(n - u.fr, -u.bk - n, 0)) < 3 } }).sort((a, b) => b.near - a.near || a.d - b.d)[0]
  u.mir = cs ? (cs.t > 0 ? 1 : -1) !== PLAN[u.t].core : !!(u.n % 2)
}
function box(b, c, al, nr, L, fr, bk, y0, y1) { boxes.push({ b, x: c[0] + nr[0] * (fr - bk) / 2, z: c[1] + nr[1] * (fr - bk) / 2, ux: al[0], uz: al[1], hw: L / 2, nx: nr[0], nz: nr[1], hd: (fr + bk) / 2, y0, y1 }) }
const TMAP = { '84A': '84A', '84B': '84B', '84C': '84A', '102': '102A', '102A': '102A', '102B': '102B', '116': '116', '118': '116', '120': '116', '150': '116', '197': '116' }
for (const k in TMAP) if (!PLAN[k]) Object.defineProperty(PLAN, k, { value: PLAN[TMAP[k]], enumerable: false }) // 1·2·5·6단지 타입(102, 118 등)의 거실도 같은 계열 평면으로 그린다
const GLASS = new Set([203]) // 옆벽이 푸른 유리인 동 (3단지·2단지 공식 CG)
const DARK = new Set([401, 404, 407, 302, 305, 307, 202, 205, 207, 210, 211, 102, 104, 106, 108, 110, 502, 504, 506, 602, 605, 607, 609]) // 짙은 외벽 동 (404동은 홈페이지 첫 화면 CG, 나머지는 번갈아 배치)
function tower(b) {
  const g = new T.Group(), bag = new Bag(), fins = new Inst(), slabs = new Inst(), solar = new Inst(), us = units.filter(u => u.b === b), base = baseOf(b), low = PADY[Math.floor(b / 100)], dark = DARK.has(b) ? 'd' : ''
  for (const u of us) {
    const P = corners(u.c, u.al, u.nr, u.L, u.fr, u.bk), y1 = base + FL1, y2 = base + topOf(u.f), y3 = y2 + PARA, n = (u.f - 1) / 4, flip = u.n % 2, rot = -Math.atan2(u.al[1], u.al[0])
    u.y = base; u.P = P
    const pl = PLAN[u.t], sg = u.al[0] * u.nr[1] - u.al[1] * u.nr[0] > 0 ? 1 : -1, eR = u.corner && (u.e[0] * u.al[0] + u.e[1] * u.al[1]) * sg > 0
    const faces = [[0, 1], [1, 2], [2, 3], [3, 0]]
    faces.forEach(([i, j], k) => {
      const a = P[i], e = P[j], len = Math.hypot(e[0] - a[0], e[1] - a[1])
      const nx = -(e[1] - a[1]) / len, nz = (e[0] - a[0]) / len
      let mat = k === 0 ? M['t' + u.t + dark] : k === 2 ? M.back : GLASS.has(b) ? M.sideG : dark ? M.sideD : M.side, fl = u.corner ? eR : u.mir
      if (u.corner && nx * u.e[0] + nz * u.e[1] > .9) { mat = M['e' + u.t + dark]; fl = k === 3 }
      if (mat === M.side || mat === M.sideD || mat === M.sideG) bag.quad(mat, a, e, y1, y3, 0, len / 4, 0, (y3 - y1) / 4)
      else { bag.quad(mat, a, e, y1, y2, fl ? 1 : 0, fl ? 0 : 1, 0, n); bag.quad(M.white, a, e, y2, y3, 0, 1, 0, 1) }
      bag.quad(M.stone, a, e, low - .3, y1, 0, 1, 0, 1)
      bag.quad(M.white, e, a, y2, y3, 0, 1, 0, 1)
    })
    bag.flat(M.roof, [P[0], P[1], P[2], P[3]], y2 + .1)
    const cx = u.c[0], cz = u.c[1], at = (t, nn) => [cx + u.al[0] * t + u.nr[0] * nn, cz + u.al[1] * t + u.nr[1] * nn]
    if (!u.corner) {
      for (const t of pl.fin) { const q = at(sg * ((u.mir ? 1 - t : t) - .5) * (u.L - .3), u.fr + .12); fins.add(q[0], (y1 + y3) / 2, q[1], .3, y3 - y1, .34, rot) }
      for (let f = 2; f <= u.f + 1; f++) { const q = at(0, u.fr + .1), k = (f - 2) % 3 === 0; slabs.add(q[0], base + floorY(f) - .06, q[1], u.L, k ? .5 : .2, k ? .4 : .28, rot) } // 3개 층마다 굵은 흰 띠(공식 CG의 격자 틀)
      const pn = Math.floor(u.L / 5.2); for (let i = 0; i < pn; i++) { const q = at((i - (pn - 1) / 2) * 5, .4); solar.add(q[0], y2 + 2.05, q[1], 4.7, .14, 6.6, -Math.atan2(u.nr[0], -u.nr[1]) + Math.PI, 0) }
    } else {
      // 주방 쪽으로 내민 부분
      const pc = u.L * (.5 - (pl.proj[0] + pl.proj[1]) / 2), q = [cx + u.nr[0] * u.fr + u.e[0] * pc, cz + u.nr[1] * u.fr + u.e[1] * pc], R = corners(q, u.al, u.nr, u.L * (pl.proj[1] - pl.proj[0]), 2.1, 0)
      for (const [i, j] of [[0, 1], [1, 2], [3, 0]]) { if (i === 0) bag.quad(M.proj, R[i], R[j], y1, y2, eR ? 1 : 0, eR ? 0 : 1, 0, n); else bag.quad(M.side, R[i], R[j], y1, y2, 0, .5, 0, (y2 - y1) / 4) }
      bag.flat(M.roof, R, y2); bag.quad(M.stone, R[0], R[1], low, y1, 0, 1, 0, 1)
      for (const t of [-.5, .5 - pl.mid, .5]) { const w = u.fr + u.bk, o = (u.fr - u.bk) / 2, z = [cx + u.e[0] * (u.L / 2 + .12) + u.nr[0] * (o + t * (w - .3)), cz + u.e[1] * (u.L / 2 + .12) + u.nr[1] * (o + t * (w - .3))]; fins.add(z[0], (y1 + y3) / 2, z[1], .34, y3 - y1, .3, rot) }
      for (let f = 2; f <= u.f + 1; f++) { const o = (u.fr - u.bk) / 2, z = [cx + u.e[0] * (u.L / 2 + .1) + u.nr[0] * o, cz + u.e[1] * (u.L / 2 + .1) + u.nr[1] * o]; slabs.add(z[0], base + floorY(f) - .06, z[1], .28, .2, u.fr + u.bk, rot) }
    }
    box(b, u.c, u.al, u.nr, u.L, u.fr, u.bk, low, y3)
  }
  for (const c of D.C.filter(c => c.b === b)) {
    const nr = [-c.a[1], c.a[0]], P = corners(c.c, c.a, nr, c.w, c.d / 2, c.d / 2), y3 = base + topOf(c.f) + 5
    for (let i = 0; i < 4; i++) { const a = P[i], e = P[(i + 1) % 4]; bag.quad(i % 2 ? M.side : M.back, a, e, low, y3, 0, i % 2 ? 2 : .5, 0, i % 2 ? (y3 - low) / 4 : c.f / 4) }
    bag.flat(M.roof, P, y3); box(b, c.c, c.a, nr, c.w, c.d / 2, c.d / 2, low, y3)
  }
  // 옥상 장식 틀(회사 CG): 가장 높은 라인 위에 흰 틀과 짙은 루버, IPARK 글자
  const louv = new Inst(), tu = us.filter(u => !u.corner).sort((a, c) => c.f - a.f)[0]
  if (tu) {
    const D2 = tu.fr + tu.bk, o = (tu.fr - tu.bk) / 2, cx = tu.c[0] + tu.nr[0] * o, cz = tu.c[1] + tu.nr[1] * o, rot = -Math.atan2(tu.al[1], tu.al[0]), y = base + topOf(tu.f) + PARA, P2 = (t, n) => [cx + tu.al[0] * t + tu.nr[0] * n, cz + tu.al[1] * t + tu.nr[1] * n], H = 5
    for (const t of [-1, 1]) for (const n of [-1, 1]) { const q = P2(t * (tu.L / 2 - .3), n * (D2 / 2 - .3)); fins.add(q[0], y + H / 2, q[1], .6, H, .6, rot) }
    for (const n of [-1, 1]) { const q = P2(0, n * (D2 / 2 - .3)); fins.add(q[0], y + H - .4, q[1], tu.L, .8, .6, rot) } for (const t of [-1, 1]) { const q = P2(t * (tu.L / 2 - .3), 0); fins.add(q[0], y + H - .4, q[1], .6, .8, D2, rot) }
    louv.add(cx, y + 1.7, cz, tu.L - 2.6, 3.4, D2 - 2.6, rot)
    const st = signTex.top ??= tex(canvas(512, 128, c => { c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 104px Arial'; c.fillText('IPARK', 256, 68) }), true, false), sm = signTex.topM ??= glow(new T.MeshStandardMaterial({ map: st, emissiveMap: st, transparent: true, roughness: .6 }), 0xffffff, 1.6)
    for (const n of [1, -1]) { const m = new T.Mesh(new T.PlaneGeometry(8.4, 2.1), sm), q = P2(0, n * (D2 / 2 - 1.24)); m.position.set(q[0], y + 2, q[1]); m.rotation.y = Math.atan2(tu.nr[0] * n, tu.nr[1] * n); g.add(m) }
  }
  const solid = bag.build(); solid.traverse(o => { o.userData.b = b }); g.add(solid)
  const det = new T.Group(); det.add(fins.mesh(M.white), slabs.mesh(M.white, false), louv.mesh(M.dark)); g.add(det)
  if (solar.l.length) g.add(solar.mesh(M.solar))
  // 동 표시(옆면 위쪽) 글자
  const e = us.find(u => !u.corner), all = us.map(u => u.f), h = Math.max(...all), c = us.reduce((a, u) => [a[0] + u.c[0] / us.length, a[1] + u.c[1] / us.length], [0, 0])
  towers[b] = { b, g, det, us, h, base, top: base + topOf(h) + 6, c }
  sign(g, us, b)
  return g
}
const signTex = {}
function sign(g, us, b, noSlit) {
  const sl = new Inst(), fr = new Inst()
  // 바깥 끝 옆면에 IPARK와 동 번호
  for (const u of us.filter(u => !u.corner)) {
    for (const s of [-1, 1]) {
      const e = [u.c[0] + u.al[0] * s * (u.L / 2 + .3), u.c[1] + u.al[1] * s * (u.L / 2 + .3)]
      if (us.some(v => v !== u && inBox(v, e[0] + u.al[0] * s, e[1] + u.al[1] * s))) continue
      if (!GLASS.has(b) && !noSlit) { // 옆벽 세로 창 띠(계단실·작은 창)와 흰 틀
        const o = (u.fr - u.bk) / 2, y0 = u.y + FL1 + 3, y1 = u.y + topOf(u.f) - 16, rot = -Math.atan2(u.al[1], u.al[0])
        for (const [n, w] of [[2.4, 1.1], [-2.6, .7]]) { const x = e[0] - u.al[0] * s * .26 + u.nr[0] * (o + n), z = e[1] - u.al[1] * s * .26 + u.nr[1] * (o + n); if (y1 > y0) { sl.add(x, (y0 + y1) / 2, z, .16, y1 - y0, w, rot); fr.add(x, (y0 + y1) / 2, z, .12, y1 - y0 + .5, w + .5, rot) } }
      }
      const n = b, t = signTex[n] ??= tex(canvas(256, 768, (c) => { c.translate(128, 384); c.fillStyle = DARK.has(b) || GLASS.has(b) ? '#f4f4f1' : '#3a3d42'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.save(); c.rotate(Math.PI / 2); c.font = '800 118px Arial'; c.fillText('IPARK', -120, 0); c.restore(); c.font = '800 104px Arial'; c.fillText(n, 0, 300) }), true, false)
      const m = new T.Mesh(new T.PlaneGeometry(4.2, 12.6), new T.MeshStandardMaterial({ map: t, transparent: true, roughness: .7, polygonOffset: true, polygonOffsetFactor: -2 }))
      m.position.set(e[0] - u.al[0] * s * .22 + u.nr[0] * (u.fr - u.bk) / 2, u.y + topOf(u.f) - 8, e[1] - u.al[1] * s * .22 + u.nr[1] * (u.fr - u.bk) / 2); m.rotation.y = Math.atan2(u.al[0] * s, u.al[1] * s); g.add(m)
    }
  }
  if (sl.l.length) g.add(sl.mesh(M.slit, false), fr.mesh(DARK.has(b) ? M.dark : M.white, false))
}
const inBox = (u, x, z) => { const dx = x - u.c[0], dz = z - u.c[1]; const t = dx * u.al[0] + dz * u.al[1], n = dx * u.nr[0] + dz * u.nr[1]; return Math.abs(t) < u.L / 2 && n < u.fr && n > -u.bk }

/* ---------- 5·6·1·2단지: 날개 단위 ---------- */
// 날개(서쪽 끝 → 꺾이는 곳 → 동쪽 끝)마다 놓인 라인. '타입#호', *는 꺾이는 집, +는 앞 날개에 이어지는 같은 집
// 5·6단지: 공식 동호표(호 번호까지), 1·2단지: 배치도 타입 색(호 번호 자료 없음)
const A6 = '84C#1 84C#2|102B*#3 120#4', A5 = '84A#5 84B*#4|84A#3 84A#2 84A#1', A4 = '84A#4 84B*#3|84A#2 84A#1', A7 = '102A#4 102A#3|102B*#2 84A#1', B1 = '84A 84B*|102 102', B7 = '84A 84B*|84A 84A', B2 = '84A#4 84A#3 84B*#2|102#1'
const LINES = {
  501: '84C#1 102B*#2|102A#3 120#4', 502: A5, 503: A7, 504: '102A#4 102B*#3|84A#2 84A#1', 505: '102A#4 102A#3|84B*#2 84A#1', 506: A4, 507: '84C#1 84B*#2|102A#3 120#4',
  601: '84A#3 84B*#2|84A#1', 602: A6, 603: A6, 604: A4, 605: '84A#5 84B*#4|84A#3 102A#2 102A#1', 606: A6, 607: A6, 608: A6, 609: '84A#5 84B*#4|84A#3 102A#2 102A#1',
  101: '118 118', 102: B1, 103: B1, 104: B1, 105: B1, 106: B1, 107: B7, 108: B1, 109: B7, 110: B7, 111: '118 118',
  201: '102#3|84B*#2|+|102#1', 202: B2, 203: B2, 204: B2, 205: B2, 206: '84A#4 84B*#3|84A#2|84A#1', 207: '102#3|84B*#2|+|84A#1', 208: '84A#4|84A#3 84B*#2@29|84A#1', 209: '102#3|84B*#2|84A#1', 210: '118#4 118#3 84B*#2|+|102#1', 211: '102#4|102#3|84B*#2|+|102#1' // 2단지: 공식 홈페이지 동호배치도(호 번호, 타입, 층수). @층 = 그 집만 층수가 다름
}
const PENT = new Set([501, 602, 603, 607]) // 동쪽 날개 맨 위층은 펜트하우스(197)
function homes(b, ws) {
  const sp = LINES[b].split('|'), own = sp.findIndex(s => s.includes('*')), us = []
  ws.forEach((w, i) => {
    let a = 0, e = w.L // 꺾이는 집이 있는 날개와 겹치는 부분은 빼고 나눈다
    const o = ws[own]; if (o && i !== own && Math.abs(i - own) < 2 && sp[i] !== '+') { const P = t => [w.p[0] + w.al[0] * t, w.p[1] + w.al[1] * t], In = ([x, z]) => { const dx = x - o.p[0], dz = z - o.p[1], s = dx * o.al[0] + dz * o.al[1], n = dx * o.nr[0] + dz * o.nr[1]; return s > -.6 && s < o.L + .6 && Math.abs(n) < 5.9 }; if (i > own) while (a < e / 2 && In(P(a))) a += .4; else while (e > w.L / 2 && In(P(e))) e -= .4 }
    if (a === 0) a = -.3; if (e === w.L) e += .3
    const ls = sp[i].split(' '), l = (e - a) / ls.length
    ls.forEach((s, j) => {
      const m = a + l * (j + .5), u = { b, f: w.f - (PENT.has(b) && i > own - 0 && i === ws.length - 1 ? 1 : 0), c: [w.p[0] + w.al[0] * m, w.p[1] + w.al[1] * m], al: w.al, nr: w.nr, L: l, fr: 5.6, bk: 5.6, y: w.y }
      if (s === '+') { us.at(-1).more = [u]; return }
      const [t, n0] = s.split('#'), [n, fo] = (n0 || '').split('@'); if (fo) u.f = +fo; us.push({ ...u, t: t.replace('*', ''), n: +n || 0, no: !!n, star: t.includes('*') })
    })
  })
  if (us.some(u => u.no)) us.sort((x, y) => x.n - y.n); else us.forEach((u, i) => { u.n = i + 1 })
  return us
}
// 건물을 끈 단지의 바닥 배치도: 3단지처럼 동 자리와 타입 색, 동 번호가 바닥에 옅게 보인다
const PLANG = new T.Group(), planBag = new Bag(), planM = {}
function planOf(q, base) {
  const y = base + .1; M.planW ??= std(0xfbfaf6, 1); for (const w of q.w) planBag.flat(M.planW, corners([(w.p[0] + w.q[0]) / 2, (w.p[1] + w.q[1]) / 2], w.al, w.nr, w.L + 1.6, 6.1, 6.1), y)
  for (const u of q.us) for (const v of [u, ...(u.more || [])]) { const c = new T.Color(TYPES[u.t] ?? 0xbbbbbb).lerp(new T.Color(0xffffff), .28), m = planM[u.t] ??= std(c.getHex(), 1); planBag.flat(m, corners(v.c, v.al, v.nr, v.L - .5, 5.2, 5.2), y + .06) }
  const t = tex(canvas(128, 64, (c) => { c.font = '800 40px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 8; c.strokeStyle = '#fff'; c.strokeText(q.b, 64, 34); c.fillStyle = '#1c2a36'; c.fillText(q.b, 64, 34) }), true, false), m = new T.Mesh(new T.PlaneGeometry(30, 15), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }))
  m.rotation.x = -Math.PI / 2; m.position.set(q.c[0] / q.l, y + .3, q.c[1] / q.l); m.renderOrder = 4; PLANG.add(m)
}
function block(k) {
  const base = PADY[k], by = {}, bags = {}, G = new T.Group()
  for (const w of D.NB.filter(w => Math.floor(w.b / 100) === k)) {
    const { bag, roofs } = bags[w.b] ??= { bag: new Bag(), roofs: new Inst() }
    let [ax, az] = w.p, [bx, bz] = w.q, L = Math.hypot(bx - ax, bz - az); const al = [(bx - ax) / L, (bz - az) / L]; let nr = [-al[1], al[0]]; if (nr[1] < 0 || (Math.abs(al[1]) > Math.abs(al[0]) && nr[0] < 0)) nr = nr[1] < 0 ? [al[1], -al[0]] : nr
    const c = [(ax + bx) / 2, (az + bz) / 2], P = corners(c, al, nr, L + .6, 5.6, 5.6), y1 = base + FL1, y2 = base + topOf(w.f), y3 = y2 + PARA, n = (w.f - 1) / 4, m = Math.max(1, Math.round(L / 14.5))
    const rot = -Math.atan2(al[1], al[0])
    roofs.add(c[0] - nr[0] * 3.2, y3 + 1.1, c[1] - nr[1] * 3.2, 7, 3.2, 4.6, rot)
    box(w.b, c, al, nr, L + .6, 5.6, 5.6, base, y3)
    const q = by[w.b] ??= { b: w.b, c: [0, 0], l: 0, h: 0, us: [], w: [] }; q.w.push({ b: w.b, f: w.f, p: w.p, q: w.q, L, al, nr, fr: 5.6, bk: 5.6, y: base }); q.c[0] += c[0] * L; q.c[1] += c[1] * L; q.l += L; q.h = Math.max(q.h, w.f)
  }
  for (const q of Object.values(by)) {
    q.us = homes(q.b, q.w)
    // 꺾이는 자리의 집(84B·102B)은 2면 개방: 날개 끝 면에도 거실 창이 난다. 다른 집에 막히지 않은 끝을 찾는다
    { const all = q.us.flatMap(u => [u, ...(u.more || [])]), ends = q.w.flatMap(w => [w.p, w.q])
      for (const u of q.us) if (u.star && PLAN[TMAP[u.t]]?.end) {
        const c = [-1, 1].map(s => { const p = [u.c[0] + u.al[0] * s * (u.L / 2 + 2.5), u.c[1] + u.al[1] * s * (u.L / 2 + 2.5)]; return { s, free: !all.some(v => v !== u && inBox(v, p[0], p[1])), d: Math.min(...ends.map(e => Math.hypot(e[0] - p[0], e[1] - p[1]))) } }).sort((a, b) => (b.free - a.free) || (a.d - b.d))[0]
        u.corner = 1; u.e = [u.al[0] * c.s, u.al[1] * c.s]
      } }
    // 외관: 3·4단지와 같은 방식(타입별 창, 흰 틀과 기둥, 층 띠, 석재 저층, 옥상 틀). 짙은 동은 DARK
    const { bag } = bags[q.b], dk = DARK.has(q.b) ? 'd' : '', fins = new Inst(), slabs = new Inst(), louv = new Inst(); let tu = null
    q.us.forEach((u, j) => {
      for (const v of [u, ...(u.more || [])]) {
        const t = TMAP[u.t] ?? '84A', pl = PLAN[t], P = corners(v.c, v.al, v.nr, v.L, 5.6, 5.6), y1 = base + FL1, y2 = base + topOf(v.f), y3 = y2 + PARA, n = (v.f - 1) / 4, mir = j % 2, rot = -Math.atan2(v.al[1], v.al[0]), sg = v.al[0] * v.nr[1] - v.al[1] * v.nr[0] > 0 ? 1 : -1
        ;[[0, 1], [1, 2], [2, 3], [3, 0]].forEach(([i, e2], k) => {
          const a = P[i], e = P[e2], len = Math.hypot(e[0] - a[0], e[1] - a[1]), nx = -(e[1] - a[1]) / len, nz = (e[0] - a[0]) / len, tip = v === u && u.corner && nx * u.e[0] + nz * u.e[1] > .9
          const mat = k === 0 ? M['t' + t + dk] : k === 2 ? M.back : tip ? M['e' + t + dk] : GLASS.has(q.b) ? M.sideG : dk ? M.sideD : M.side
          if (tip) { const fl = k === 3; bag.quad(mat, a, e, y1, y2, fl ? 1 : 0, fl ? 0 : 1, 0, n); bag.quad(M.white, a, e, y2, y3, 0, 1, 0, 1) }
          else if (k % 2) bag.quad(mat, a, e, y1, y3, 0, len / 4, 0, (y3 - y1) / 4)
          else { bag.quad(mat, a, e, y1, y2, mir ? 1 : 0, mir ? 0 : 1, 0, n); bag.quad(M.white, a, e, y2, y3, 0, 1, 0, 1) }
          bag.quad(M.stone, a, e, base - .3, y1, 0, 1, 0, 1)
        })
        bag.flat(M.roof, P, y2 + .1)
        const at = (tt, nn) => [v.c[0] + v.al[0] * tt + v.nr[0] * nn, v.c[1] + v.al[1] * tt + v.nr[1] * nn]
        for (const tt of pl.fin || [.02, .98]) { const p = at(sg * ((mir ? 1 - tt : tt) - .5) * (v.L - .3), 5.72); fins.add(p[0], (y1 + y3) / 2, p[1], .3, y3 - y1, .34, rot) }
        for (let f = 2; f <= v.f + 1; f += 1) { const p = at(0, 5.7), k = (f - 2) % 3 === 0; slabs.add(p[0], base + floorY(f) - .06, p[1], v.L, k ? .5 : .2, k ? .4 : .28, rot) }
        if (!tu || v.f > tu.f || (v.f === tu.f && v.L > tu.L)) tu = v
      }
    })
    if (tu) {
      const rot = -Math.atan2(tu.al[1], tu.al[0]), y = base + topOf(tu.f) + PARA, P2 = (t, n) => [tu.c[0] + tu.al[0] * t + tu.nr[0] * n, tu.c[1] + tu.al[1] * t + tu.nr[1] * n], H = 5, D2 = 11.2
      for (const t of [-1, 1]) for (const n of [-1, 1]) { const p = P2(t * (tu.L / 2 - .3), n * (D2 / 2 - .3)); fins.add(p[0], y + H / 2, p[1], .6, H, .6, rot) }
      for (const n of [-1, 1]) { const p = P2(0, n * (D2 / 2 - .3)); fins.add(p[0], y + H - .4, p[1], tu.L, .8, .6, rot) } for (const t of [-1, 1]) { const p = P2(t * (tu.L / 2 - .3), 0); fins.add(p[0], y + H - .4, p[1], .6, .8, D2, rot) }
      louv.add(tu.c[0], y + 1.7, tu.c[1], Math.max(1, tu.L - 2.6), 3.4, D2 - 2.6, rot)
    }
    q.det = [fins.mesh(M.white), slabs.mesh(M.white, false), louv.mesh(M.dark)]
    const g = new T.Group(), s = bags[q.b].bag.build(); s.traverse(o => { o.userData.b = q.b }); const det = new T.Group(); det.add(...q.det); g.add(s, bags[q.b].roofs.mesh(M.white), det); sign(g, q.us.flatMap(u => [u, ...(u.more || [])]), q.b); G.add(g)
    towers[q.b] = { b: q.b, g, det, us: q.us, c: [q.c[0] / q.l, q.c[1] / q.l], h: q.h, base, top: base + topOf(q.h) + 6 }
  }
  if (k === 2) { // 동쪽 길가 상가(공식 CG sub31-img05·06): 석재 기둥과 윗띠, 따뜻한 빛의 유리 전면, 짙은 간판 띠. 길은 단지 땅보다 약 10m 낮다
    const st = new Inst(), gl = new Inst(), dkI = new Inst(), wh = new Inst(), gr = new Inst(), wd = new Inst(), sA = new Inst(), sB = new Inst(), gE = new Inst(), E = [[231.3, 462], [247.7, 522.2], [257.8, 569.4]] // 배치도: 상가는 주출입구 남쪽 길가에만
    for (let i = 0; i < 2; i++) { const [ax, az] = E[i], [bx, bz] = E[i + 1], L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L, nx = dz, nz = -dx, sgn = nx < 0 ? 1 : -1, ix = nx * sgn, iz = nz * sgn, r = -Math.atan2(dz, dx), nb = Math.round(L / 8), bw = L / nb
      const P = (t, o) => [ax + dx * t + ix * o, az + dz * t + iz * o] // o: 단지 안쪽으로 +, 길 쪽으로 -
      let q = P(L / 2, 2.4); dkI.add(q[0], base - 5.6, q[1], L - .6, 11.2, 7, r)
      q = P(L / 2, -1.25); st.add(q[0], base - 1.6, q[1], L, 3.2, .5, r); q = P(L / 2, -1.45); st.add(q[0], base + .15, q[1], L + .3, .35, .9, r) // 석재 윗띠와 두겁
      for (let j = 0; j <= nb; j++) { q = P(j * bw, -1.2); st.add(q[0], base - 6.6, q[1], .9, 6.8, .6, r) }
      for (let j = 0; j < nb; j++) { q = P((j + .5) * bw, -1.02); gl.add(q[0], base - 7.75, q[1], bw - .9, 4.5, .2, r); for (const o of [-1.4, 1.4]) { q = P((j + .5) * bw + o * bw / 4.2, -1.14); dkI.add(q[0], base - 7.75, q[1], .12, 4.5, .1, r) }
        q = P((j + .5) * bw, -1.14); (j % 3 === 1 ? sA : j % 3 ? sB : wh).add(q[0], base - 4.4, q[1], bw * .5, .9, .12, r) } // 간판
    }
    { // 주출입구 문주(공식 배치도의 흰 지붕 '경비실1' 자리). 외형은 2단지 공식 CG에서 본 요소(석재 띠 사이 밝은 패널, 흰 IPARK 글자, V자 흰 기둥, 유리 경비실)를 옮겨 씀. 높이·치수는 짐작
      const d = [.337, .942], n = [.942, -.337], r = -Math.atan2(d[1], d[0]), c = [204.2, 419], at = (t, o) => [c[0] + d[0] * t + n[0] * o, c[1] + d[1] * t + n[1] * o]
      let p = at(0, 0); wh.add(p[0], base + 6.45, p[1], 30.6, 2.1, 6.2, r); wh.add(p[0], base + 7.62, p[1], 31, .28, 6.6, r); st.add(p[0], base + 7.42, p[1], 31, .22, 6.64, r); st.add(p[0], base + 5.3, p[1], 31, .26, 6.6, r); wd.add(p[0], base + 5.15, p[1], 30.4, .1, 6, r)
      for (let t = -14.4; t <= 14.41; t += 1.2) for (const o of [-3.12, 3.12]) { p = at(t, o); st.add(p[0], base + 6.45, p[1], .08, 2.1, .1, r) }
      p = at(-13.6, 0); st.add(p[0], base + 2.6, p[1], 2.4, 5.2, 5.2, r)
      for (const sg of [-1, 1]) { p = at(-1.8 + sg * 1.05, 0); wh.add(p[0], base + 2.6, p[1], .7, 5.6, .7, r + Math.PI / 2, sg * .37) } p = at(-1.8, 0); st.add(p[0], base + .25, p[1], 3.4, .5, 1.6, r)
      p = at(11, 0); st.add(p[0], base + .45, p[1], 7.6, .9, 5.2, r); gE.add(p[0], base + 2.6, p[1], 7.2, 3.4, 4.8, r); st.add(p[0], base + 4.75, p[1], 7.6, .9, 5.2, r); for (let t = 7.4; t <= 14.61; t += 1.8) for (const o of [-2.42, 2.42]) { p = at(t, o); dkI.add(p[0], base + 2.6, p[1], .1, 3.4, .1, r) }
      const t = tex(canvas(512, 64, cc => { cc.fillStyle = '#8f8d87'; cc.fillRect(0, 0, 512, 64); cc.fillStyle = '#ffffff'; cc.font = '900 54px Arial'; cc.textAlign = 'center'; cc.textBaseline = 'middle'; cc.fillText('IPARK', 256, 34) }), true, false)
      const sg = new T.Mesh(new T.PlaneGeometry(9, 1.4), new T.MeshStandardMaterial({ map: t, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2 })); p = at(-4.6, 3.18); sg.position.set(p[0], base + 6.45, p[1]); sg.rotation.y = Math.atan2(n[0], n[1]); G.add(sg)
      // 차단기: 차가 다가오면 올라간다(moveTrains). 기둥에서 차로 가운데 쪽으로 뻗는 팔
      const armM = std(0xf2f1ec, .6), redM = std(0xd9532b, .6), arm = (px, pz, dx, dz, L, y) => { const g1 = new T.BoxGeometry(L, .14, .14); g1.translate(L / 2, 0, 0); const m = new T.Mesh(g1, armM); for (let j = 1; j < 4; j++) { const q = new T.Mesh(new T.BoxGeometry(.6, .16, .16), redM); q.position.x = L * j / 4; m.add(q) } m.rotation.order = 'YZX'; m.rotation.y = -Math.atan2(dz, dx); m.position.set(px, y + 1.05, pz); m.castShadow = true; G.add(m); dkI.add(px, y + .6, pz, .45, 1.2, .45, r); (LIFE.gates ??= []).push({ m, x: px + dx * L / 2, z: pz + dz * L / 2 }) }
      p = at(-9.7, 4); arm(p[0], p[1], d[0], d[1], 6.6, base); p = at(6.1, 4); arm(p[0], p[1], -d[0], -d[1], 6.6, base)
      // 부출입구(공식 CG sub31-img05·06, 배치도 남쪽 18m 도로): 도로 높이 마당, 데크 옹벽과 돌봄센터 전면, 지하1층 주차장 입구, 셔틀 승하차장 캐노피(V자 기둥·화단 섬·계단·승강기), 경비실2, 글자벽, 차단기
      const yc = SUB2Y + 1.3, HH = base - yc, CC = SUB2C, dkP = new Inst(), yl = new Inst()
      const jt = new Inst(), wallS = (a, b, shop = false) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; let nx = dz, nz = -dx; if ((mx + nx - 170) ** 2 + (mz + nz - 585) ** 2 < (mx - nx - 170) ** 2 + (mz - nz - 585) ** 2) { nx = -nx; nz = -nz } const r = -Math.atan2(dz, dx), P = (t, o) => [a[0] + dx * t - nx * o, a[1] + dz * t - nz * o]
        st.add(mx + nx * .4, yc + HH / 2 + .2, mz + nz * .4, L + .7, HH + 1.6, .8, r); let p = P(L / 2, .12); st.add(p[0], base + .45, p[1], L + .3, .5, .3, r) // 윗부분 돌출 띠
        const y0 = shop ? yc + 4.6 : yc; for (let y = yc + 1.2; y < base; y += 1.2) if (y > y0) { p = P(L / 2, .015); jt.add(p[0], y, p[1], L, .05, .05, r) } for (let t = 1.2; t < L - .6; t += 2.4) { p = P(t, .015); jt.add(p[0], (y0 + base) / 2, p[1], .05, base - y0, .05, r) } // 석재 패널 줄눈
        return { L, r, n: [-nx, -nz], P } }
      const W = []; for (let i = 1; i <= 11; i++) W[i] = wallS(CC[i], CC[i + 1], i <= 4); wallS(CC[1], [139.8, 603.2])
      for (let i = 1; i <= 4; i++) { const w = W[i]; if (w.L < 3) continue; let p = w.P(w.L / 2, .08); gl.add(p[0], yc + 1.8, p[1], w.L - 1, 3.4, .16, w.r); p = w.P(w.L / 2, .12); dkI.add(p[0], yc + 4.05, p[1], w.L + .2, .8, .2, w.r); if (w.L > 6) for (let t = 3; t < w.L - 1.5; t += 3) { p = w.P(t, .2); dkI.add(p[0], yc + 1.8, p[1], .1, 3.4, .1, w.r) } }
      { const w = W[7], t0 = 8.8, t1 = 18.2, tm = (t0 + t1) / 2; let p = w.P(tm, .06); dkP.add(p[0], yc + 1.8, p[1], t1 - t0, 3.6, .2, w.r); p = w.P(tm, .1); dkI.add(p[0], yc + 4.4, p[1], t1 - t0 + .6, 1.5, .24, w.r)
        const tp = tex(canvas(1024, 128, cc => { cc.fillStyle = '#3c3f44'; cc.fillRect(0, 0, 1024, 128); cc.fillStyle = '#f2f1ec'; cc.textAlign = 'center'; cc.textBaseline = 'middle'; cc.font = '700 64px Arial'; cc.fillText('OUT', 170, 68); cc.fillText('IN', 860, 68); cc.font = '900 104px Arial'; cc.fillText('P', 512, 68) }), true, false), spn = new T.Mesh(new T.PlaneGeometry(t1 - t0, 1.2), new T.MeshStandardMaterial({ map: tp, roughness: .8 })); p = w.P(tm, .24); spn.position.set(p[0], yc + 4.4, p[1]); spn.rotation.y = Math.atan2(w.n[0], w.n[1]); G.add(spn) }
      { const o0 = [(CC[6][0] + CC[7][0]) / 2, (CC[6][1] + CC[7][1]) / 2], u = [.734, .678], nn = [.678, -.734], r = -Math.atan2(u[1], u[0]), at = (t, o) => [o0[0] + u[0] * t + nn[0] * o, o0[1] + u[1] * t + nn[1] * o]
        let p = at(7.5, 0); wh.add(p[0], base - 1.15, p[1], 17, 1.9, 8.8, r); st.add(p[0], base + .02, p[1], 17.2, .44, 9, r); st.add(p[0], base - 2.25, p[1], 17.2, .3, 9, r); wd.add(p[0], base - 2.43, p[1], 16.6, .06, 8.4, r); gr.add(p[0], base + .27, p[1], 16.6, .08, 8.4, r)
        for (let t = -.6; t <= 15.7; t += 1.2) for (const o of [-4.42, 4.42]) { p = at(t, o); st.add(p[0], base - 1.15, p[1], .08, 1.9, .1, r) } for (let o = -3.6; o <= 3.61; o += 1.2) { p = at(16.02, o); st.add(p[0], base - 1.15, p[1], .1, 1.9, .08, r) }
        const cl = HH - 2.85; for (const sg of [-1, 1]) { p = at(13.8, sg * .8); wh.add(p[0], yc + .4 + cl / 2, p[1], .6, cl / Math.cos(.36), .6, r, -sg * .36) } // V자 기둥
        const isl = new T.Mesh(new T.CylinderGeometry(1, 1, .5, 28), M.stoneL ??= std(0xb4b2ab, .85)), isg = new T.Mesh(new T.CylinderGeometry(1, 1, .5, 28), M.turf2 ??= new T.MeshStandardMaterial({ color: 0x55773f, roughness: 1, map: grain() })); p = at(14.6, 0); isl.position.set(p[0], yc + .2, p[1]); isl.scale.set(4.3, 1, 2.5); isl.rotation.y = r; isg.position.set(p[0], yc + .26, p[1]); isg.scale.set(4.05, 1, 2.25); isg.rotation.y = r; isl.receiveShadow = isg.receiveShadow = true; G.add(isl, isg)
        const rs = (HH - 2.6) / 14; for (let i = 0; i < 14; i++) { const tt = 10 - i * .6; p = at(tt / 2, -2.4); st.add(p[0], yc + (i + .5) * rs, p[1], tt, rs, 3.6, r) } // 계단
        p = at(-1.4, -6.2); gE.add(p[0], yc + (HH + 3.4) / 2, p[1], 3, HH + 3.4, 3, r); dkI.add(p[0], base + 3.5, p[1], 3.3, .3, 3.3, r); for (const a of [-1.5, 1.5]) for (const b of [-1.5, 1.5]) { const q = at(-1.4 + a, -6.2 + b); dkI.add(q[0], yc + (HH + 3.4) / 2, q[1], .14, HH + 3.4, .14, r) } // 유리 승강기
        p = at(-5.5, 0); dkI.add(p[0], base + .7, p[1], 7, 1.4, 8.6, r) // 계단실 짙은 지붕
        p = at(7.5, -7.6); yl.add(p[0], yc + 1.2, p[1], 4.9, 1.5, 1.9, r); dkI.add(p[0], yc + 1.55, p[1], 4.3, .5, 1.94, r); dkI.add(p[0], yc + .32, p[1], 3.9, .5, 1.8, r) // 노란 셔틀
        const ti = tex(canvas(512, 128, cc => { cc.fillStyle = '#b3aa9a'; cc.fillRect(0, 0, 512, 128); cc.fillStyle = '#ffffff'; cc.strokeStyle = 'rgba(60,56,50,.6)'; cc.lineWidth = 3; cc.font = '900 96px Arial'; cc.textAlign = 'center'; cc.textBaseline = 'middle'; cc.strokeText('I PARK', 256, 68); cc.fillText('I PARK', 256, 68) }), true, false), sm2 = new T.MeshStandardMaterial({ map: ti, roughness: .8 })
        for (const [t, o, nx, nz] of [[16.09, 0, u[0], u[1]], [12.6, 4.47, nn[0], nn[1]]]) { const m = new T.Mesh(new T.PlaneGeometry(6.4, 1.6), sm2); p = at(t, o); m.position.set(p[0], base - 1.15, p[1]); m.rotation.y = Math.atan2(nx, nz); G.add(m) }
        let s9 = 5; const r9 = () => (s9 = s9 * 16807 % 2147483647) / 2147483647; G.userData.isl2 = []; for (let i = 0; i < 10; i++) { const a = r9() * 6.283, f = .25 + r9() * .6, q = at(15.6 + Math.cos(a) * 2.6 * f, Math.sin(a) * 1.9 * f); G.userData.isl2.push([q[0], q[1], .55 + r9() * .4]) }
      }
      st.add(185.5, yc + .4, 584.5, 3.6, .8, 3.6, .2); gE.add(185.5, yc + 2, 584.5, 3.2, 2.6, 3.2, .2); dkI.add(185.5, yc + 3.45, 584.5, 4.2, .25, 4.2, .2); for (const [ox, oz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) dkI.add(185.5 + ox * .98 + oz * .2, yc + 2, 584.5 - ox * .2 + oz * .98, .12, 2.6, .12, .2)
      for (let j = 0; j < 3; j++) st.add(189.8 + j * 2.6, yc + .95, 588.4 - j * .25, 2.2, 1.9, .45, .09) // 석재 글자벽
      for (const sg2 of [-1, 1]) arm(176.5, 589.3, sg2 * .976, -sg2 * .22, 3.9, yc)
      const pT = new Inst(), pL = new Inst(), pb = new Inst(), ph = new Inst(), pl = new Inst()
      for (const [x, z, h] of [[184.2, 574.5, 6.4], [187.6, 578.2, 7.2], [191.4, 582, 6.2], [185.6, 581.6, 5.6], [182.8, 578, 6.6]]) { pT.add(x, yc + h * .4, z, .3, h * .8, .3, x); pL.add(x + .3, yc + h * .72, z, 4.6, 1.3, 4, x); pL.add(x - .5, yc + h * .88, z + .3, 3.6, 1.1, 3.2, z); pL.add(x + .1, yc + h, z - .2, 2.4, 1, 2.2, x + z) } // 소나무
      for (const [x, z, a] of [[158, 587, 1], [159, 587.4, 2], [168.5, 586, .4], [184, 592, 2.2], [188.6, 591, 1], [189.4, 591.6, 4], [163, 584.4, 3], [181.4, 596.6, 5], [150.6, 592.5, 2.6]]) { pb.add(x, yc + 1.15, z, .36, .68, .24, a); ph.add(x, yc + 1.64, z, .22, .24, .22, a); pl.add(x, yc + .42, z, .3, .84, .2, a) } // 사람
      G.add(dkP.mesh(std(0x14161a, .9), false), yl.mesh(std(0xe7b416, .5)), jt.mesh(std(0x93918a, .9), false), pT.mesh(std(0x6b4a34, .9)), pL.mesh(std(0x3d6a3c, 1), true, bushG, .25), pb.mesh(std(0xd8d4cc, .8), true, geo, .45), ph.mesh(std(0xe2b999, .7), false), pl.mesh(std(0x2c3038, .8), false))
      const BASE2 = base, HG = new Inst(), F1 = new Inst(), F3 = new Inst(); let sd = 77; const rn = () => (sd = sd * 16807 % 2147483647) / 2147483647
      const bedP = (x0, z0, x1, z1, wd2, n2, base = BASE2) => { for (let i = 0; i < n2; i++) { const f = rn(), o = (rn() - .5) * wd2, x = x0 + (x1 - x0) * f + o, z = z0 + (z1 - z0) * f + (rn() - .5) * wd2 * .6, q = rn(), sz = .7 + rn() * .8; if (q < .55) { const s2 = sz * (.9 + rn() * .6); HG.add(x, base + s2 * .25, z, s2, s2 * (.7 + rn() * .3), s2, rn() * 3) } else (q < .8 ? F1 : F3).add(x, base + .14, z, sz * .7, .45, sz * .7, rn() * 3) } }
      bedP(182.5, 572.5, 193.5, 584, 2.6, 60, yc); bedP(153.5, 594.6, 167, 594.4, 3.2, 34, yc); bedP(188.5, 586.6, 196, 586, 1.2, 14, yc); bedP(178.8, 558.4, 200.6, 582.6, 1.3, 44); bedP(147, 589, 139.2, 597.3, 1.2, 16); bedP(146.4, 574.3, 149.3, 586.8, 1, 16); for (const [x, z, s2] of G.userData.isl2) HG.add(x, yc + .5 + s2 * .25, z, s2, s2 * .8, s2, x) // 부출입구: 201동 아래 화단, 잔디 섬, 글자벽 뒤, V자 기둥 섬
      bedP(183.5, 424, 190, 429, 6, 34); bedP(210.5, 404, 213.5, 408, 2.4, 22); bedP(213, 427.5, 219, 438, 3.4, 40) // 주출입구 양옆
      G.add(HG.mesh(M.shrub ??= std(0x7fae4e, 1), true, bushG, .3), F1.mesh(M.fl1 ??= std(0x9a86d8, .9), false, bushG, .2), F3.mesh(M.fl3 ??= std(0xf2e9c8, .9), false, bushG, .15))
    }
    if (0) { // (뺌: 공식 배치도에서 이 자리는 화단. 주출입구는 북쪽 회차로) 주출입구: 석재 띠 사이에 밝은 패널을 두른 캐노피, 잔디 지붕, IPARK 글자, V자 흰 기둥, 계단, 주차장 입구, 경비실
      const d = [.263, .965], n = [.965, -.263], r = -Math.atan2(d[1], d[0]), c = [226.7, 445], at = (t, o) => [c[0] + d[0] * t + n[0] * o, c[1] + d[1] * t + n[1] * o]
      let p = at(0, 3.5); st.add(p[0], base - 4.2, p[1], 18, .8, 12, r); wh.add(p[0], base - 2, p[1], 17.6, 3.6, 11.6, r); st.add(p[0], base + .4, p[1], 18, 1.2, 12, r); gr.add(p[0], base + 1.05, p[1], 16.8, .12, 10.8, r); wd.add(p[0], base - 4.63, p[1], 17, .08, 11, r)
      for (let t = -8.4; t <= 8.41; t += 1.2) { p = at(t, 9.33); st.add(p[0], base - 2, p[1], .1, 3.6, .1, r) } // 패널 세로 줄눈
      for (let o = -1.9; o <= 9; o += 1.2) for (const s of [-1, 1]) { p = at(s * 8.83, o); st.add(p[0], base - 2, p[1], .1, 3.6, .1, r) }
      for (const s of [-1, 1]) { p = at(s * 1.3, 7.4); wh.add(p[0], base - 6.6, p[1], .8, 5.4, .8, r + Math.PI / 2, s * .42) }
      p = at(0, 8); gr.add(p[0], base - 9.75, p[1], 10, .5, 4.2, r) // 기둥 아래 화단
      for (let i = 0; i < 8; i++) { p = at(5.5, 2.2 - i * .5); st.add(p[0], base - 9.7 + i * .62, p[1], 7, .62, .5, r) } // 계단
      p = at(-15, .4); dkI.add(p[0], base - 7.2, p[1], 13, 5.2, 1.2, r); p = at(-15, .9); st.add(p[0], base - 4.1, p[1], 14, 1, .5, r) // 주차장 입구
      p = at(10.5, -1.5); gE.add(p[0], base + 2.6, p[1], 3, 5.2, 3, r); dkI.add(p[0], base + 5.25, p[1], 3.2, .2, 3.2, r) // 단지 위 유리 승강기
      p = at(-25, 8.5); wh.add(p[0], base - 8.4, p[1], 3, 3.1, 3, r); dkI.add(p[0], base - 8.1, p[1], 3.1, 1.3, 3.1, r); p = at(-29.5, 8.5); st.add(p[0], base - 9, p[1], 5, 2, .5, r) // 경비실과 석재 문패
      const t = tex(canvas(512, 96, cc => { cc.fillStyle = '#b4b2ab'; cc.fillRect(0, 0, 512, 96); cc.fillStyle = '#ffffff'; cc.font = '800 66px Arial'; cc.textAlign = 'center'; cc.textBaseline = 'middle'; cc.fillText('IPARK', 256, 50) }), true, false)
      const sg = new T.Mesh(new T.PlaneGeometry(6.2, 1.1), new T.MeshStandardMaterial({ map: t, roughness: .8 })); p = at(-5, 9.53); sg.position.set(p[0], base + .4, p[1]); sg.rotation.y = Math.atan2(n[0], n[1]); G.add(sg)
    }
    G.add(st.mesh(M.stoneL ??= std(0xb4b2ab, .85)), gl.mesh(M.shopG ??= std(0xe6cf9c, .3, { emissive: new T.Color(0x5a4420), envMapIntensity: .6 }), false), dkI.mesh(M.shopD ??= std(0x3c3f44, .7)), wh.mesh(M.white), gr.mesh(M.turf2 ??= new T.MeshStandardMaterial({ color: 0x55773f, roughness: 1, map: grain() }), false), wd.mesh(M.wood ??= std(0xb98a5a, .8), false), sA.mesh(M.signA ??= std(0xd98a3c, .7), false), sB.mesh(M.signB ??= std(0x3f7f86, .7), false), gE.mesh(M.glass, false))
  }
  return G
}

/* ---------- 땅 ---------- */
const [[fa, fb, fc], [fd, fe, ff]] = D.mid.M, det = fa * fe - fb * fd
const midUV = (x, z) => { const X = x - fc, Z = z - ff; return [(fe * X - fb * Z) / det / D.mid.w, 1 - (-fd * X + fa * Z) / det / D.mid.h] }
// 1·2·5·6단지 바닥: 전체 조경도(브리핑북 37쪽)를 모델 좌표에 맞춰 편 그림 pn.jpg 의 범위
const PNC = [-492, -116, 252, 662.15]
function terrain(T_) {
  const g = new T.Group(), nx = 170, nz = 150, p = [], u = [], c = [], ix = []
  for (let j = 0; j <= nz; j++)for (let i = 0; i <= nx; i++) {
    const px = i / nx * D.mid.w, pz = j / nz * D.mid.h, x = fa * px + fb * pz + fc, z = fd * px + fe * pz + ff, e = Math.min(i / nx, 1 - i / nx, j / nz, 1 - j / nz) * 1000, k = Math.min(1, e / 60)
    p.push(x, (ground(x, z)) * k - 2.3 * (1 - k), z); u.push(i / nx, 1 - j / nz); c.push(1, 1, 1, Math.min(1, e / 45))
  }
  for (let j = 0; j < nz; j++)for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; ix.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2) }
  const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(p, 3)); b.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); b.setAttribute('color', new T.Float32BufferAttribute(c, 4)); b.setIndex(ix); b.computeVertexNormals()
  const m = new T.Mesh(b, new T.MeshStandardMaterial({ map: T_.mid, roughness: 1, vertexColors: true, transparent: true })); m.receiveShadow = true; m.renderOrder = 1; g.add(m)
  // 먼 땅
  const F = D.far.F, q = (x, y) => V(F[0][0] * x + F[0][1] * y + F[0][2], -2.5, F[1][0] * x + F[1][1] * y + F[1][2]), fw = D.far.w, fh = D.far.h
  // 가장자리는 서서히 옅어지게 해서 바깥 땅과 이어 붙인다
  { const n = 24, mz = 16, P = [], U = [], C = [], I = []; for (let j = 0; j <= mz; j++) for (let i = 0; i <= n; i++) { const v = q(i / n * fw, j / mz * fh); P.push(v.x, v.y, v.z); U.push(i / n, 1 - j / mz); C.push(1, 1, 1, i && j && i < n && j < mz ? 1 : 0) } for (let j = 0; j < mz; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; I.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2) }
    const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.Float32BufferAttribute(P, 3)); fg.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); fg.setAttribute('color', new T.Float32BufferAttribute(C, 4)); fg.setIndex(I); fg.computeVertexNormals(); g.add(new T.Mesh(fg, new T.MeshStandardMaterial({ map: T_.far, roughness: 1, vertexColors: true, transparent: true }))) }
  // 사진이 끝나는 바깥: 빈 땅 대신 같은 사진을 흐리게 이어 붙여 끝까지 땅 모습이 나오게 한다 (실제 지형은 아님)
  const soft = new T.CanvasTexture(canvas(192, 124, () => { })); T_.far.ready = T_.far.ready.then(() => { soft.image.getContext('2d').drawImage(T_.far.image, 0, 0, 192, 124); soft.needsUpdate = true }).catch(e => console.error(e)); // 먼 바탕 그림은 오는 대로 그린다(기다리지 않음)
  soft.colorSpace = T.SRGBColorSpace; soft.wrapS = soft.wrapT = T.MirroredRepeatWrapping; soft.generateMipmaps = true
  const R9 = 9000, bg = new T.BufferGeometry().setFromPoints([V(-R9, -4, -R9), V(-R9, -4, R9), V(R9, -4, R9), V(R9, -4, -R9)]), uvOf = (x, z) => [(x - F[0][2]) / (F[0][0] * fw), 1 - (z - F[1][2]) / (F[1][1] * fh)]
  bg.setAttribute('uv', new T.Float32BufferAttribute([...uvOf(-R9, -R9), ...uvOf(-R9, R9), ...uvOf(R9, R9), ...uvOf(R9, -R9)], 2)); bg.setIndex([0, 1, 2, 0, 2, 3]); bg.computeVertexNormals(); const big = new T.Mesh(bg, new T.MeshStandardMaterial({ map: soft, roughness: 1 })); big.receiveShadow = false; g.add(big)
  // 호수: 꺾인 윤곽을 둥글게(모서리 깎기 3번)
  const chk = l => l.flatMap((a, i) => { const b = l[(i + 1) % l.length]; return [[a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]] }), LK = D.far.lakes.map(l => chk(chk(chk(l))))
  for (const l of LK) { const s = new T.Shape(l.map(([x, z]) => new T.Vector2(x, -z))), w = new T.Mesh(new T.ShapeGeometry(s), M.water); w.rotation.x = -Math.PI / 2; w.position.y = 1.6; w.renderOrder = 2; g.add(w) }
  // 물가 갈대 띠(공식 투시도: 물가에 누런 풀과 갈대)
  { const P = [], C = [], I = []; let sd = 11; const rn = () => (sd = sd * 16807 % 2147483647) / 2147483647
    for (const l of LK) { const n = l.length; let area = 0; for (let i = 0; i < n; i++) { const a = l[i], b = l[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1] }
      const sg = area > 0 ? 1 : -1, b0 = P.length / 3
      const sm = l.map((_, i) => { let x = 0, z = 0; for (let j = -8; j <= 8; j++) { const q = l[(i + j + n) % n]; x += q[0]; z += q[1] } return [x / 17, z / 17] }); for (let i = 0; i < n; i++) { const a = sm[(i + n - 12) % n], c = sm[(i + 12) % n], p = sm[i]; let nx = (c[1] - a[1]) * sg, nz = -(c[0] - a[0]) * sg; const h = Math.hypot(nx, nz) || 1; nx /= h; nz /= h
        let wo = 7 + Math.sin(i * .11) * .5; if (onRoad(p[0] + nx * wo, p[1] + nz * wo, 3)) wo = 3.6; const k = rn(), ix = p[0] - nx * 3.5, iz = p[1] - nz * 3.5
        P.push(ix, 1.72, iz); C.push(.20 + k * .05, .25 + k * .05, .14 + k * .03)
        for (const f of [.25, .5, .75, 1]) { const ox = p[0] + nx * wo * f, oz = p[1] + nz * wo * f; P.push(ox, Math.max(ground(ox, oz) + .75, 1.72), oz); C.push(.24 + k * .1 - f * .03, .25 + k * .07 + f * .02, .13 + k * .04) } }
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; for (let r = 0; r < 4; r++) { const a = b0 + i * 5 + r, b = b0 + j * 5 + r; I.push(a, a + 1, b, b, a + 1, b + 1, a, b, a + 1, b, b + 1, a + 1) } } }
    const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(P, 3)); bg.setAttribute('color', new T.Float32BufferAttribute(C, 3)); bg.setIndex(I); bg.computeVertexNormals()
    const nm = bg.attributes.normal; for (let i = 0; i < nm.count; i++) nm.setXYZ(i, 0, 1, 0)
    const rm = new T.Mesh(bg, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); rm.renderOrder = 3; g.add(rm) }
  // 단지 판
  for (const [k, P] of padPoly) {
    const s = new T.Shape(P.map(([x, z]) => new T.Vector2(x, -z))), sg = new T.ShapeGeometry(s), pos = sg.attributes.position, uv = [], cr = D.crop[k]
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = -pos.getY(i); if (cr) uv.push((x - cr[0]) / (cr[2] - cr[0]), 1 - (z - cr[1]) / (cr[3] - cr[1])); else uv.push(...midUV(x, z)) }
    sg.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); let pg = sg
    if (k == 2) { // 부출입구 마당 자리를 판에서 도려낸다(가장자리만 잘게 나눔)
      const src = sg.toNonIndexed(), sp = src.attributes.position, su = src.attributes.uv, tri = [], PP = [], UU = []; for (let i = 0; i < sp.count; i += 3) tri.push([0, 1, 2].map(j => [sp.getX(i + j), sp.getY(i + j), su.getX(i + j), su.getY(i + j)]))
      while (tri.length) { const t = tri.pop(), cx = (t[0][0] + t[1][0] + t[2][0]) / 3, cz = -(t[0][1] + t[1][1] + t[2][1]) / 3; let L = 0, e = 0; for (let j = 0; j < 3; j++) { const a = t[j], b = t[(j + 1) % 3], l = Math.hypot(a[0] - b[0], a[1] - b[1]); if (l > L) { L = l; e = j } }
        if (L > .5 && edgeDist(SUB2C, cx, cz) < L) { const a = t[e], b = t[(e + 1) % 3], c = t[(e + 2) % 3], m2 = a.map((v, i) => (v + b[i]) / 2); tri.push([a, m2, c], [m2, b, c]) } else if (!inside(SUB2C, cx, cz)) for (const v of t) { PP.push(v[0], v[1], 0); UU.push(v[2], v[3]) } }
      pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute(PP, 3)); pg.setAttribute('uv', new T.Float32BufferAttribute(UU, 2)); pg.computeVertexNormals()
    }
    if (k == 3) { // 입구 경사 주변만 잘게 나눠 높이를 준다
      const src = sg.toNonIndexed(), sp = src.attributes.position, su = src.attributes.uv, tri = [], out = []; for (let i = 0; i < sp.count; i += 3) tri.push([0, 1, 2].map(j => [sp.getX(i + j), sp.getY(i + j), su.getX(i + j), su.getY(i + j)]))
      while (tri.length) { const t = tri.pop(), near = Math.min(...t.map(v => v[0])) < 62 && Math.max(...t.map(v => v[0])) > -46 && Math.min(...t.map(v => -v[1])) < 162; let L = 0, e = 0; for (let j = 0; j < 3; j++) { const a = t[j], b = t[(j + 1) % 3], l = Math.hypot(a[0] - b[0], a[1] - b[1]); if (l > L) { L = l; e = j } }
        if (near && L > 2.4 && out.length < 90000) { const a = t[e], b = t[(e + 1) % 3], c = t[(e + 2) % 3], m2 = a.map((v, i) => (v + b[i]) / 2); tri.push([a, m2, c], [m2, b, c]) } else out.push(t) }
      const PP = [], UU = []; for (const t of out) { const cx = (t[0][0] + t[1][0] + t[2][0]) / 3, cz = -(t[0][1] + t[1][1] + t[2][1]) / 3; if (Math.max(...t.map(v => padRaw(3, v[0], -v[1]))) > 0) continue; for (const v of t) { PP.push(v[0], v[1], 0); UU.push(v[2], v[3]) } }
      pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute(PP, 3)); pg.setAttribute('uv', new T.Float32BufferAttribute(UU, 2)); pg.computeVertexNormals()
      // 앞마당·경사·비탈: 도로 높이의 평평한 포장 마당, 안쪽으로 올라가는 길, 양옆 잔디 비탈
      const X0 = -41, X1 = 55, Z0 = 116.5, Z1 = 157, st = 1.5, nx = Math.round((X1 - X0) / st), nz = Math.round((Z1 - Z0) / st), VP = [], VC = [], VI = [], VJ = [], VU = [], col = new T.Color(), pv = new T.Color(0xc9c7c1), gr = new T.Color(0x5f8a4a)
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = X0 + i * st, z = Z0 + j * st, dr = padDrop(3, x, Math.max(z, 119.5)), flat = 1; VP.push(x, PADY[3] - dr + .04, z); col.copy(flat ? pv : gr); VC.push(col.r, col.g, col.b); VU.push((x - cr[0]) / (cr[2] - cr[0]), 1 - (z - cr[1]) / (cr[3] - cr[1])) }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = X0 + (i + .5) * st, z = Z0 + (j + .5) * st; if (z > 120 && !inside(P, x, z)) continue; if (z < 110 + (22.5 - x) * .152 + 10.9) continue; const a = j * (nx + 1) + i, hs = [a, a + 1, a + nx + 1, a + nx + 2].map(q => VP[q * 3 + 1]); (Math.max(...hs) - Math.min(...hs) > .7 ? VJ : VI).push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2) }
      const vg = new T.BufferGeometry(); vg.setAttribute('position', new T.Float32BufferAttribute(VP, 3)); vg.setAttribute('color', new T.Float32BufferAttribute(VC, 3)); vg.setAttribute('uv', new T.Float32BufferAttribute(VU, 2)); vg.setIndex(VI.concat(VJ)); vg.addGroup(0, VI.length, 0); vg.addGroup(VI.length, VJ.length, 1); vg.computeVertexNormals(); { const nn = vg.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, 1, 0) } const vm = new T.Mesh(vg, [new T.MeshStandardMaterial({ roughness: 1, map: T_.p3 }), new T.MeshStandardMaterial({ roughness: 1, color: 0xb9b2a6, map: grain() })]); vm.receiveShadow = true; vm.renderOrder = 2; g.add(vm) }
    const m = new T.Mesh(pg, new T.MeshStandardMaterial({ map: T_['p' + k], roughness: 1 })); m.rotation.x = -Math.PI / 2; m.position.y = PADY[k]; m.receiveShadow = true; m.renderOrder = 2; g.add(m)
    const bag = new Bag(); let area = 0; P.forEach((a, i) => { const e = P[(i + 1) % P.length]; area += a[0] * e[1] - e[0] * a[1] })
    P.forEach((a, i) => { const e = P[(i + 1) % P.length], N = Math.ceil(Math.hypot(e[0] - a[0], e[1] - a[1]) / (k == 2 ? 2 : 12)); for (let t = 0; t < N; t++) { if (k == 2 && inside(SUB2C, a[0] + (e[0] - a[0]) * (t + .5) / N, a[1] + (e[1] - a[1]) * (t + .5) / N)) continue; const A = [a[0] + (e[0] - a[0]) * t / N, a[1] + (e[1] - a[1]) * t / N], B = [a[0] + (e[0] - a[0]) * (t + 1) / N, a[1] + (e[1] - a[1]) * (t + 1) / N], [x, y] = area > 0 ? [B, A] : [A, B]; if (k == 3 && i == 1 && A[0] > -84 && B[0] < -12) { bag.quad(M.arc3 ??= new T.MeshStandardMaterial({ roughness: .85, map: tex(canvas(256, 256, c => { c.fillStyle = '#74625a'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#5d4e47'; c.fillRect(0, 0, 256, 34); c.fillStyle = '#8a7a70'; c.fillRect(0, 34, 256, 8); c.fillStyle = '#3a3330'; c.beginPath(); c.moveTo(38, 256); c.lineTo(38, 150); c.arc(128, 150, 90, Math.PI, 0); c.lineTo(218, 256); c.fill(); const gd = c.createLinearGradient(0, 70, 0, 256); gd.addColorStop(0, '#f0deb4'); gd.addColorStop(1, '#cdb88c'); c.fillStyle = gd; c.beginPath(); c.moveTo(48, 256); c.lineTo(48, 150); c.arc(128, 150, 80, Math.PI, 0); c.lineTo(208, 256); c.fill(); c.fillStyle = '#3a3330'; c.fillRect(125, 70, 6, 186); c.fillRect(48, 148, 160, 5) })) }), x, y, Math.max(ground(...A), ground(...B)) + .2, PADY[k], 0, 3, 0, 1); bag.quad(M.wall, x, y, Math.min(ground(...A), ground(...B)) - 3, Math.max(ground(...A), ground(...B)) + .2, 0, 1, 0, 1) } else bag.quad(M.wall, x, y, Math.min(ground(...A), ground(...B)) - 3, PADY[k] - Math.max(padDrop(k, ...A), padDrop(k, ...B)), 0, 1, 0, 1) } }); g.add(bag.build({ cast: false }))
  }
  // 상가(잔디 지붕), 문주
  const ex = (poly, y, h, top, side) => { const s = new T.Shape(poly.map(([x, z]) => new T.Vector2(x, -z))), e = new T.Mesh(new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }), [top, side]); e.rotation.x = -Math.PI / 2; e.position.y = y; e.castShadow = e.receiveShadow = true; g.add(e) }
  // 커뮤니티(홈페이지 CG): 길가의 긴 저층 석재 건물, 아치 창, 잔디 지붕
  const arch = tex(canvas(256, 256, (c) => { c.fillStyle = '#b7b0a4'; c.fillRect(0, 0, 256, 256); c.strokeStyle = 'rgba(70,64,56,.35)'; c.lineWidth = 2; for (let y = 0; y < 256; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(256, y); c.stroke() } c.fillStyle = '#8f887c'; c.fillRect(0, 0, 256, 20); c.fillStyle = '#9a9388'; c.beginPath(); c.moveTo(34, 256); c.lineTo(34, 128); c.arc(128, 128, 94, Math.PI, 0); c.lineTo(222, 256); c.fill(); const q = c.createLinearGradient(0, 40, 0, 256); q.addColorStop(0, '#2b3944'); q.addColorStop(.6, '#5d7482'); q.addColorStop(1, '#d9b98a'); c.fillStyle = q; c.beginPath(); c.moveTo(46, 250); c.lineTo(46, 128); c.arc(128, 128, 82, Math.PI, 0); c.lineTo(210, 250); c.fill(); c.fillStyle = '#3b3f43'; c.fillRect(126, 46, 4, 204); c.fillRect(46, 126, 164, 4) })); arch.repeat.set(1 / 6.2, -1 / 4.6); arch.offset.y = 1 / 4.6
  const lawn = new T.MeshStandardMaterial({ color: 0x55773f, roughness: 1, map: grain() }) // 잔디 지붕: 단색 연두 대신 배치도 잔디에 가까운 짙은 색 + 결
  const roofT = k => { const c = D.crop[k], t = T_['p' + k].clone(); t.needsUpdate = true; t.repeat.set(1 / (c[2] - c[0]), 1 / (c[3] - c[1])); t.offset.set(-c[0] / (c[2] - c[0]), 1 + c[1] / (c[3] - c[1])); return new T.MeshStandardMaterial({ map: t, roughness: 1 }) } // 지붕에 공식 배치도의 그 자리 그림을 그대로
  ex(D.shop, PADY[4], 4.6, roofT(4), new T.MeshStandardMaterial({ map: arch, roughness: .85 })); ex(D.shop3, PADY[3], 1.2, roofT(3), M.wood)
  // 문주(홈페이지 CG): 연회색 석재의 넓은 ㄷ자 문, 한쪽 기둥의 세로 조명 면, 유리 경비실, 위쪽 글자
  const stone = tex(canvas(256, 256, (c) => { c.fillStyle = '#cdcbc5'; c.fillRect(0, 0, 256, 256); c.strokeStyle = 'rgba(90,88,84,.4)'; c.lineWidth = 2; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(0, i * 64); c.lineTo(256, i * 64); c.stroke(); for (let j = 0; j < 2; j++) { c.beginPath(); c.moveTo(j * 128 + (i % 2) * 64, i * 64); c.lineTo(j * 128 + (i % 2) * 64, i * 64 + 64); c.stroke() } } })); stone.repeat.set(.5, .5)
  const gs = new T.MeshStandardMaterial({ map: stone, color: 0xdedbd3, roughness: .8 }), warm = glow(std(0xe9d9b8, .7), 0xffc680, 1.8), lampG = glow(std(0xfff2d0, .5), 0xffe0a0, 3), frame = std(0x2b2e32, .5)
  for (const [P, k] of [[D.gate, 4], [D.gate3, 3]]) {
    if (k === 4) { const hg = new Inst(); let s8 = 3; const r8 = () => (s8 = s8 * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 16; i++) { const s2 = .7 + r8() * .5; hg.add(5.2 + r8() * 1.6, PADY[4] + .12 + s2 * .25, 70.5 + i * .72, s2, s2 * .7, s2, r8() * 3) } for (let i = 0; i < 18; i++) { const a = -1.4 + r8() * 2.8, f = .15 + r8() * .7, s2 = .7 + r8() * .5; hg.add(18.3 + Math.cos(a) * 4.6 * f, PADY[4] + .12 + s2 * .25, 73.8 + Math.sin(a) * 4.6 * f, s2, s2 * .7, s2, a) } g.add(hg.mesh(M.shrub ??= std(0x7fae4e, 1), true, bushG, .3)) } // 주출입구 화단 섬의 낮은 관목
    if (k === 4 || k === 3) { // 중앙 잔디광장의 둥근 파빌리온(공식 배치도 자리, 3단지 공식 CG deployment3_img02의 밝은 둥근 지붕과 기둥), 3단지 바닥분수 물줄기
      const [px, pz] = k === 4 ? [4, -37] : [-6.1, 219.3], pm = M.pav ??= std(0xe4ddd0, .8), roof = new T.Mesh(new T.CylinderGeometry(4.8, 4.8, .35, 28), pm), cols = new Inst(); roof.position.set(px, PADY[k] + 3.5, pz); roof.castShadow = true; g.add(roof)
      for (let i = 0; i < 8; i++) cols.add(px + Math.cos(i * .785) * 3.9, PADY[k] + 1.7, pz + Math.sin(i * .785) * 3.9, .22, 3.4, .22, 0); g.add(cols.mesh(pm))
      if (k === 3) { const jets = new Inst(); for (let x = -17; x <= -9; x += 2) jets.add(x, PADY[k] + .9, 235.6 + (x + 13) ** 2 * .04, .3, 1.8, .3, 0); g.add(jets.mesh(new T.MeshStandardMaterial({ color: 0xeaf6ff, transparent: true, opacity: .85, roughness: .2 }), false)) }
    }
    const dx = P[2][0] - P[1][0], dz = P[2][1] - P[1][1], L = Math.hypot(dx, dz), al = [dx / L, dz / L], nr = [-al[1], al[0]], c = [(P[0][0] + P[1][0] + P[2][0] + P[3][0]) / 4, (P[0][1] + P[1][1] + P[2][1] + P[3][1]) / 4], rot = -Math.atan2(al[1], al[0]), y = PADY[k], Hh = 8.2, Dp = 5.6
    const I = { gs: new Inst(), warm: new Inst(), lamp: new Inst(), glass: new Inst(), frame: new Inst() }, put = (m, t0, t1, n0, n1, y0, y1) => { const t = (t0 + t1) / 2, n = (n0 + n1) / 2; I[m].add(c[0] + al[0] * t + nr[0] * n, y + (y0 + y1) / 2, c[1] + al[1] * t + nr[1] * n, t1 - t0, y1 - y0, n1 - n0, rot) }
    put('gs', -L / 2, -L / 2 + 6.4, -Dp / 2, Dp / 2, -.3, Hh); put(k == 3 ? 'frame' : 'gs', L / 2 - 2.6, L / 2, -Dp / 2, Dp / 2, -.3, k == 3 ? Hh - 2 : Hh); put('gs', -L / 2, L / 2, -Dp / 2, Dp / 2, Hh - 2, Hh)
    put('warm', -L / 2 + 6.4, -L / 2 + 6.55, -Dp / 2 + .3, Dp / 2 - .3, 0, Hh - 2); for (let i = 0; i < 5; i++) put('gs', -L / 2 + 6.4, -L / 2 + 6.7, -Dp / 2 + .3 + i * 1.1, -Dp / 2 + .5 + i * 1.1, 0, Hh - 2)
    for (let t = -L / 2 + 9; t < L / 2 - 8; t += 4.2) put('lamp', t, t + .5, -.25, .25, Hh - 2.06, Hh - 2)
    put('glass', L / 2 - 7.4, L / 2 - 2.6, -2, 2, 0, 5.2); put('frame', L / 2 - 7.5, L / 2 - 2.5, -2.1, 2.1, 5.2, 5.5); for (const t of [L / 2 - 7.45, L / 2 - 5, L / 2 - 2.65]) for (const n of [-2.05, 2.05]) put('frame', t - .08, t + .08, n - .08, n + .08, 0, 5.2); for (const n of [-2.05, 2.05]) for (const yy of [1.3, 2.6, 3.9]) put('frame', L / 2 - 7.4, L / 2 - 2.6, n - .05, n + .05, yy, yy + .12); for (const t of [L / 2 - 6.2, L / 2 - 3.8]) for (const n of [-2.05, 2.05]) put('frame', t - .05, t + .05, n - .06, n + .06, 0, 5.2); put('warm', L / 2 - 7.2, L / 2 - 2.8, -1.8, 1.8, 2.5, 2.6)
    g.add(I.gs.mesh(gs), I.warm.mesh(warm, false), I.lamp.mesh(lampG, false), I.glass.mesh(M.sideG, false), I.frame.mesh(frame, false))
    const st = tex(canvas(1024, 96, (q) => { q.fillStyle = '#fff'; q.textBaseline = 'middle'; q.font = '900 62px Arial'; q.fillText('IPARK', 8, 50); q.font = '300 62px Arial'; q.fillText('CITY', 232, 50); q.font = '700 40px Pretendard, "Noto Sans KR", sans-serif'; q.fillText('천안 아이파크 시티 ' + k + '단지', 400, 52) }), true, false), sm = glow(new T.MeshStandardMaterial({ map: st, emissiveMap: st, transparent: true, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2 }), 0xffffff, 1.4)
    for (const sgn of [1, -1]) { const m = new T.Mesh(new T.PlaneGeometry(12.8, 1.2), sm), t = sgn * (L / 2 - 7.6); m.position.set(c[0] + al[0] * t + nr[0] * sgn * (Dp / 2 + .04), y + Hh - 1, c[1] + al[1] * t + nr[1] * sgn * (Dp / 2 + .04)); m.rotation.y = Math.atan2(nr[0] * sgn, nr[1] * sgn); g.add(m) }
  }
  // 주출입구(공식 배치도 + 타운플라자 CG): 3·4단지 사이 20m 도로에서 마주 보는 차량 출입구.
  // 석재+나무 루버 경비실·셔틀스테이션, 윗선이 비스듬한 석재 글자벽, 차단기. 위치는 배치도, 크기는 CG를 보고 어림
  {
    const W = new Inst(), R = new Inst(), GL = new Inst(), ST = new Inst(), WH = new Inst(), YL = new Inst(), RD2 = new Inst(), WT = new Inst(), PV = new Inst(), TF = new Inst(), HG = new Inst()
    const yP = (k, x, z) => PADY[k] - padDrop(k, x, z)
    const F1 = new Inst(), F2 = new Inst(), F3 = new Inst(), SB = new Inst(); let gsd = 31; const gr = () => (gsd = gsd * 16807 % 2147483647) / 2147483647
    // 화단: 잔디 바닥 위에 낮은 관목과 꽃 무더기. low면 꽃만(글자벽 앞)
    const bed = (x, z, w, d, rot, y, low) => { TF.add(x, y + .15, z, w, .3, d, rot); const c = Math.cos(rot), sn = Math.sin(rot), n = Math.round(w * d / 1.5); for (let i = 0; i < n; i++) { const u = (gr() - .5) * (w - .9), v = (gr() - .5) * (d - .9), px = x + c * u + sn * v, pz = z - sn * u + c * v, r = gr(); if (r < .45 && !low) { const sz = .8 + gr() * .7; (r < .22 ? HG : SB).add(px, y + .3 + sz * .3, pz, sz, sz * .6, sz, gr() * 3) } else { const sz = .45 + gr() * .4; (r < .62 ? F1 : r < .8 ? F2 : F3).add(px, y + .3 + .16, pz, sz, .32, sz, gr() * 3) } } }
    const hut = (x, z, w, d, y) => { ST.add(x - w * .32, y + 1.7, z, w * .36, 3.4, d); W.add(x + w * .18, y + 1.7, z, w * .64, 3.4, d - .5); for (let i = 0; i < 9; i++) W.add(x - w * .1 + i * w * .07, y + 1.7, z, .12, 3.3, d + .1); GL.add(x + w * .2, y + 1.6, z, w * .5, 2.4, d + .12); R.add(x, y + 3.55, z, w + 1.6, .28, d + 1.6); R.add(x, y - .4, z, w + .1, 1.2, d + .1) }
    // 진입로: 도로에서 단지 안 길까지 잇고, 차선·화살표·횡단보도·정지선을 새로 그림. 안쪽 끝은 배치도 그림 속 길로 자연스럽게 스며들게 함
    const drv = tex(canvas(256, 1024, q => { q.fillStyle = '#4b4e53'; q.fillRect(0, 0, 256, 1024); q.fillStyle = '#c9c6bd'; q.fillRect(0, 0, 14, 1024); q.fillRect(242, 0, 14, 1024); q.fillStyle = '#e8c53a'; q.fillRect(124, 0, 3, 1024); q.fillRect(130, 0, 3, 1024)
      q.fillStyle = '#f2f1ec'; for (let x = 22; x < 236; x += 22) q.fillRect(x, 640, 12, 100); q.fillRect(18, 610, 104, 8); q.fillRect(134, 760, 104, 8)
      const arrow = (x, y, up) => { q.save(); q.translate(x, y); if (!up) q.rotate(Math.PI); q.fillRect(-3, -8, 6, 60); q.beginPath(); q.moveTo(-14, -8); q.lineTo(0, -40); q.lineTo(14, -8); q.fill(); q.restore() }; arrow(70, 420, true); arrow(186, 420, false); arrow(70, 900, true); arrow(186, 900, false) }), true, false)
    const dm = new T.MeshStandardMaterial({ map: drv, roughness: .95, vertexColors: true, transparent: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })
    const jm = new T.MeshStandardMaterial({ color: 0x4b4e53, roughness: .95, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })
    const drive = ({ k, c, n, hw, len, out, apron, fore, wall }) => { const sd = [-n[1], n[0]], o2 = out + 7, P = [], U = [], C = [], I = [], N = Math.round(len + 3), y0 = yP(k, c[0], c[1]) + .18, yR = (x, z) => Math.max(ground(x, z), 1.9) + .36
      for (let i = 0; i <= N; i++) { const t = -3 + i, cx = c[0] + n[0] * t, cz = c[1] + n[1] * t, yy = t >= 0 ? yP(k, cx, cz) + .18 : y0; for (const sg of [-1, 1]) { P.push(cx + sd[0] * sg * hw, yy, cz + sd[1] * sg * hw); U.push(sg > 0 ? 1 : 0, 1 - (t + out + 4) / 30); C.push(1, 1, 1, Math.min(1, (N - i) / 6, i / 2)) } if (i) { const a = i * 2; I.push(a - 2, a - 1, a, a, a - 1, a + 1) } }
      const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(P, 3)); bg.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); bg.setAttribute('color', new T.Float32BufferAttribute(C, 4)); bg.setIndex(I); bg.computeVertexNormals(); if (bg.attributes.normal.getY(0) < 0) { I.reverse(); bg.setIndex(I); bg.computeVertexNormals() }
      const m = new T.Mesh(bg, dm); m.receiveShadow = true; m.renderOrder = 4 // 덧판은 그리지 않음(공식 배치도 그림이 보이게)
      { const JP = [], JI = [], M2 = o2 + 1; for (let i = 0; i <= M2; i++) { const t = -o2 + i, f = Math.min(1, Math.max(0, (-t - 1) / Math.max(1, out - 1))), w2 = hw - .35 + 3.2 * f * f; for (const sg of [-1, 1]) { const x = c[0] + n[0] * t + sd[0] * sg * w2, z = c[1] + n[1] * t + sd[1] * sg * w2; JP.push(x, y0 - .03 + (yR(x, z) - y0 + .03) * Math.min(1, f * 1.15), z) } if (i) { const a = i * 2; JI.push(a - 2, a - 1, a, a, a - 1, a + 1) } }
        const jg = new T.BufferGeometry(); jg.setAttribute('position', new T.Float32BufferAttribute(JP, 3)); jg.setIndex(JI); jg.computeVertexNormals(); if (jg.attributes.normal.getY(0) < 0) { JI.reverse(); jg.setIndex(JI); jg.computeVertexNormals() } const j = new T.Mesh(jg, jm); j.receiveShadow = true; j.renderOrder = 4 }
      const rot = -Math.atan2(sd[1], sd[0]), bt = Math.min(len - 4, 9), bx = c[0] + n[0] * bt, bz = c[1] + n[1] * bt, y = yP(k, bx, bz) + .18; for (const sg of [-1, 1]) { const q = [bx + sd[0] * sg * hw * .55, bz + sd[1] * sg * hw * .55]; { const L = hw * .8, px = bx + sd[0] * sg * hw * .15, pz = bz + sd[1] * sg * hw * .15, g1 = new T.BoxGeometry(L, .12, .12); g1.translate(L / 2, 0, 0); const am = new T.Mesh(g1, M.armW ??= std(0xf2f1ec, .6)); for (let j = 1; j < 4; j++) { const rq = new T.Mesh(new T.BoxGeometry(hw * .1, .13, .13), M.armR ??= std(0xd9532b, .6)); rq.position.x = L * j / 4; am.add(rq) } am.rotation.order = 'YZX'; am.rotation.y = -Math.atan2(sd[1] * sg, sd[0] * sg); am.position.set(px, y + 1.0, pz); am.castShadow = true; g.add(am); (LIFE.gates ??= []).push({ m: am, x: px + sd[0] * sg * L / 2, z: pz + sd[1] * sg * L / 2 }) } RD2.add(bx, y - 4, bz, .01, .01, .01, rot); /* 차단기 팔: 차가 다가오면 올라간다 */ YL.add(q[0] - sd[0] * sg * hw * .42, y + .6, q[1] - sd[1] * sg * hw * .42, .4, 1.2, .4, rot) }
      ST.add(bx, y + .1, bz, 1, .22, 4, rot)
      const A = (sg, t, o, w, d, h, I2, dy = 0) => I2.add(c[0] + n[0] * t + sd[0] * sg * o, y0 - .18 + dy + h / 2, c[1] + n[1] * t + sd[1] * sg * o, w, h, d, rot), B = (sg, t, o, w, d, low) => bed(c[0] + n[0] * t + sd[0] * sg * o, c[1] + n[1] * t + sd[1] * sg * o, w, d, rot, y0 - .18, low)
      if (0 && apron) for (const sg of [-1, 1]) { const ws = wall && Math.sign((wall[0] - c[0]) * sd[0] + (wall[1] - c[1]) * sd[1]) == sg; A(sg, apron / 2 - .5, hw + 3.2, 6.4, apron + 1, .2, PV); if (ws) B(sg, 2.2, hw + 9.5, 9, 3, true); else B(sg, apron / 2 + .5, hw + 8.6, 4.4, apron - 1) }
      if (0 && fore) for (const sg of [-1, 1]) { A(sg, -fore / 2 - 1.5, hw + 2.6, 4.6, fore, .16, PV); B(sg, -fore / 2 - 1.5, hw + 6.6, 3.4, fore - 1) } }
    for (const d of [...MAIN.map(m => ({ ...m, hw: 6, len: 32, apron: m.k === 4 ? 13 : 0 })), { k: 4, c: [-93.6, -.3], n: [1, 0], hw: 6.2, len: 20, out: 12.5, fore: 8 }, { k: 3, c: [-126, 317], n: [1, 0], hw: 6.2, len: 20, out: 12, fore: 8 }]) drive(d)
    for (const { k, c, n, huts, wall } of MAIN) {
      for (const [x, z, w, d] of huts) hut(x, z, w, d, yP(k, x, z))
      // 글자벽: 윗선이 한쪽으로 매끈하게 솟는 거친 석재 벽 + 큰 글자, 옆에 낮은 물줄기
      const y = yP(k, wall[0], wall[1]), wr = Math.atan2(-n[0], -n[1]) + wall[2], sh = new T.Shape([new T.Vector2(-5.2, -.6), new T.Vector2(5.2, -.6), new T.Vector2(5.2, 4.3), new T.Vector2(-5.2, 1.5)]), wg = new T.ExtrudeGeometry(sh, { depth: 1.1, bevelEnabled: false }); wg.translate(0, 0, -.55)
      const wm = new T.Mesh(wg, gs); wm.position.set(wall[0], y, wall[1]); wm.rotation.y = wr; wm.castShadow = wm.receiveShadow = true; g.add(wm)
      const st = tex(canvas(1024, 256, q => { q.fillStyle = '#fff'; q.textBaseline = 'middle'; q.font = '900 112px Arial'; q.fillText('IPARK', 20, 84); q.font = '500 112px Arial'; q.fillText('CITY', 430, 84); q.font = '800 62px Pretendard, "Noto Sans KR", sans-serif'; q.fillText('천안 아이파크 시티 ' + k + '단지', 26, 196) }), true, false)
      const m = new T.Mesh(new T.PlaneGeometry(8.2, 2.05), glow(new T.MeshStandardMaterial({ map: st, emissiveMap: st, transparent: true, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2 }), 0xffffff, 1.3)); m.position.set(wall[0] + Math.cos(wr) * .9 + Math.sin(wr) * .58, y + 1.5, wall[1] - Math.sin(wr) * .9 + Math.cos(wr) * .58); m.rotation.y = wr; g.add(m)
      { const cc = MAIN.find(m => m.k == k).c, sp = Math.sign((wall[0] - cc[0]) * Math.cos(wr) - (wall[1] - cc[1]) * Math.sin(wr)) || 1, px = wall[0] + sp * Math.cos(wr) * 7.2 + Math.sin(wr) * .6, pz = wall[1] - sp * Math.sin(wr) * 7.2 + Math.cos(wr) * .6; ST.add(px, y + .15, pz, 3.4, .3, 2.6, wr); WT.add(px, y + .32, pz, 3, .06, 2.2, wr); for (let i = -1; i <= 1; i++) WH.add(px + Math.cos(wr) * i * .8, y + .9, pz - Math.sin(wr) * i * .8, .09, 1.2 - Math.abs(i) * .3, .09, wr) }
    }
    if (0) { const y = PADY[3] - 5.9; bed(-1.5, 126.5, 3, 11, 0, y); bed(46, 123.5, 3, 5, 0, y); bed(11, 130.6, 9, 2.4, 0, y); bed(34, 131, 8, 2.4, 0, y)
      for (let i = 0; i < 420; i++) { const x = -34 + gr() * 86, z = 120 + gr() * 22, r0 = padRaw(3, x, z), r = gr(); if (Math.abs(padRaw(3, x + 1, z) - padRaw(3, x - 1, z)) < 1 || r0 < .5) continue; const yy = PADY[3] - padDrop(3, x, z), sz = .7 + gr() * .8; if (r < .5) (r < .25 ? HG : SB).add(x, yy + sz * .25, z, sz, sz * .6, sz, gr() * 3); else (r < .7 ? F1 : r < .86 ? F2 : F3).add(x, yy + .12, z, sz * .6, .3, sz * .6, gr() * 3) } }
    g.add(F1.mesh(M.fl1 ??= std(0x9a86d8, .9), false, bushG, .2), F2.mesh(M.fl2 ??= std(0xe79ab5, .9), false, bushG, .2), F3.mesh(M.fl3 ??= std(0xf2e9c8, .9), false, bushG, .15), SB.mesh(M.shrub ??= std(0x7fae4e, 1), true, bushG, .3))
    g.add(W.mesh(M.wood), R.mesh(frame), GL.mesh(M.sideG, false), ST.mesh(gs), WH.mesh(M.white, false), RD2.mesh(M.red ??= std(0xc4574a, .8), false), YL.mesh(M.yl ??= std(0xe2b33c, .7), false), WT.mesh(M.water, false), PV.mesh(M.pvt ??= new T.MeshStandardMaterial({ map: paver(), roughness: .95 }), false), TF.mesh(M.turf ??= new T.MeshStandardMaterial({ map: grain(), color: 0x6f9d4c, roughness: 1 }), false), HG.mesh(M.hedge ??= std(0x4f7d3f, 1), true, bushG, .3))
  }
  return g
}
const CR = pts => new T.CatmullRomCurve3(pts.map(p => V(p[0], p[2] ?? 0, p[1])))
// 공식 전체 조감도처럼 주변 땅을 차분한 짙은 녹색 한 가지로: 밝은 땅·논·밭은 녹색, 길은 회색, 공원은 조금 밝은 녹색, 물은 그대로
let CB = null, ci = 0, CREC = null // 로딩 줄이기: 색을 바꾼 결과 그림을 미리 구워 둔 것(calm0~3.webp, 무손실)이 있으면 계산하지 않고 그대로 얹는다. 주변 지도 그림(nmap·emap·emap2·smap)이나 이 함수, 그 앞의 그리기를 고치면 ?bake=1 로 다시 구울 것
function calm(c) {
  const w = c.canvas.width, h = c.canvas.height, bk = CB && CB[ci++]
  if (bk && bk.width === w && bk.height === h) { c = c.__real || c; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'copy'; c.drawImage(bk, 0, 0); c.restore(); return }
  calm0(c); if (CREC) CREC.push(c.canvas.toDataURL('image/png'))
}
function calm0(c) {
  const w = c.canvas.width, h = c.canvas.height, im = c.getImageData(0, 0, w, h), d = im.data
  // 로딩 줄이기: 지도 그림은 같은 색이 길게 이어지므로, 바로 앞 픽셀과 색이 같으면 색 고르기를 다시 하지 않는다(결과는 전과 같다)
  const u = new Uint32Array(d.buffer, d.byteOffset, d.length >> 2); let last = -1, keep = true, R = 0, G = 0, B = 0
  for (let p = 0, i = 0; p < u.length; p++, i += 4) {
    const c = u[p]
    if (c !== last) {
      last = c; keep = true
      if (d[i + 3]) {
        const r = d[i], g = d[i + 1], b = d[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b)
        if (b > r + 22 && b >= g - 6) { } // 물
        else if (mx - mn < 12 && (mx < 96 || (mn > 202 && mx < 210) || (Math.abs(r - 133) < 4 && Math.abs(b - 136) < 4))) { } // 다듬어 둔 길(아스팔트·인도·차선)은 그대로
        else {
          keep = false
          if (g > r + 10 && g > b + 10) { const k = mx < 110 ? .82 : 1; R = 62 * k; G = 82 * k; B = 54 * k } // 공원·숲
          else if (mx - mn < 26) { const t = Math.max(0, Math.min(1, (mx - 118) / 40)); R = 104 + (56 - 104) * t; G = 107 + (72 - 107) * t; B = 110 + (49 - 110) * t } // 회색 길 ↔ 밝은 땅
          else { R = 56; G = 72; B = 49 } // 논·밭·마당·지붕
        }
      }
    }
    if (keep) continue
    const n = ((p * 2654435761 >>> 28) - 8) * .5
    d[i] = R + n; d[i + 1] = G + n; d[i + 2] = B + n
  }
  c.putImageData(im, 0, 0)
}
function ribbon(curve, w, mat, off = 0, y = null, n = 80) {
  const p = [], ix = [], u = []; for (let i = 0; i <= n; i++) { const a = curve.getPoint(i / n), t = curve.getTangent(i / n), l = Math.hypot(t.x, t.z), nx = -t.z / l, nz = t.x / l; for (const s of [-1, 1]) { p.push(a.x + nx * (off + s * w / 2), y ?? a.y, a.z + nz * (off + s * w / 2)); u.push(s > 0 ? 1 : 0, i) } if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k, k - 1, k + 1) } }
  const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(p, 3)); b.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); b.setIndex(ix); b.computeVertexNormals(); if (b.attributes.normal.getY(0) < 0) { ix.reverse(); b.setIndex(ix); b.computeVertexNormals() } const m = new T.Mesh(b, mat); m.receiveShadow = true; m.renderOrder = 3; return m
}
// 도로·인도 위인지: 도로 중심선에서 (차도 반폭 + 인도 3m + 여유) 안쪽이면 참
function onRoad(x, z, pad = 0) { for (const r of RD) { const lim = (r.cw / 2 + 3 + pad) ** 2, P = r.P; for (let i = 0; i < P.length; i += 2) { const dx = P[i].x - x, dz = P[i].z - z; if (dx * dx + dz * dz < lim) return true } } return false }
function trees() {
  const g = new T.Group(), base = new T.IcosahedronGeometry(1, 1), P = base.attributes.position; for (let i = 0; i < P.count; i++) { const v = V(P.getX(i), P.getY(i), P.getZ(i)), k = 1 + .16 * Math.sin(v.x * 7 + v.y * 5) * Math.cos(v.z * 6 + v.y * 3); P.setXYZ(i, v.x * k, v.y * k, v.z * k); base.attributes.normal.setXYZ(i, v.x, v.y, v.z) }
  const low = base, sx = D.station[0], sz = D.station[1], blocked = (x, z) => (Math.abs(x - sx + 18) < 50 && Math.abs(z - sz) < 42) || Math.abs(x - sx - (z - sz) * .195) < 15 || stream.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < 49) || LOTS.some(([a, b, c, d]) => x > a && x < b && z > c && z < d) || onRoad(x, z, 3) || inside(SUB2C, x, z) || ground(x, z) < 0 || D.far.lakes.some(l => inside(l, x, z)), stream = CR(D.stream).getPoints(160); const cols = [[0x5d8a3c, 0x6f9c47, 0x4c7a35, 0x86ab52], [0x4e7a3c, 0x5f8c48, 0x6b9450], [0xf3c3cf, 0xf7d5dc, 0xeeb0c0]]
  // 나무는 드문드문만: 단지 안은 셋 중 하나, 단지 밖은 여덟 중 하나 (팀장님: 너무 많고 복잡함)
  const nearT = [...D.TR.filter(t => t[3] !== 1).filter((t, i) => i % 3 === 0 && !blocked(t[0], t[1])), ...XT], farT = D.TR.filter(t => t[3] === 1 && !blocked(t[0], t[1])).filter((t, i) => i % 8 === 0)
  for (const [list, ge, sh] of [[nearT, base, true], [farT, low, false]]) {
    const m = new T.InstancedMesh(ge, new T.MeshStandardMaterial({ roughness: 1, flatShading: false }), list.length * (sh ? 2 : 1)), c = new T.Color(), M4 = new T.Matrix4(), E = new T.Euler(), Q = new T.Quaternion(); let k = 0
    for (const [x, z, h, kind] of list) {
      let y = ground(x, z); for (const [id, p] of padPoly) if (inside(p, x, z)) { y = PADY[id] - padDrop(id, x, z); break } if (inside(SUB2C, x, z)) y = SUB2Y + 1.3;
      const r = h * .34, col = cols[kind][Math.floor(rnd() * cols[kind].length)]
      E.set(rnd(), rnd() * 6, rnd()); m.setMatrixAt(k, M4.compose(V(x, y + h * (sh ? .68 : .58), z), Q.setFromEuler(E), V(r, h * (sh ? .34 : .42), r))); m.setColorAt(k++, c.setHex(col).offsetHSL(0, 0, (rnd() - .5) * .06))
      if (sh) { m.setMatrixAt(k, M4.compose(V(x + r * .45, y + h * .55, z + r * .35), Q.setFromEuler(E), V(r * .75, h * .26, r * .75))); m.setColorAt(k++, c.setHex(col).offsetHSL(0, 0, -.04)) }
    } m.castShadow = sh; m.receiveShadow = true; m.computeBoundingSphere(); g.add(m)
    if (sh) { // 단지 안 나무: 줄기와 가지 두 개(가까이에서 덩어리로만 보이지 않게)
      const tg = new T.CylinderGeometry(.6, 1, 1, 6); tg.translate(0, .5, 0); const tm = new T.InstancedMesh(tg, new T.MeshStandardMaterial({ color: 0x6b5a48, roughness: 1 }), list.length * 3); let j = 0
      for (const [x, z, h] of list) { let y = ground(x, z); for (const [id, p] of padPoly) if (inside(p, x, z)) { y = PADY[id] - padDrop(id, x, z); break } if (inside(SUB2C, x, z)) y = SUB2Y + 1.3; const r = Math.max(.12, h * .028)
        tm.setMatrixAt(j++, M4.compose(V(x, y, z), Q.identity(), V(r, h * .62, r))); for (const sg of [-1, 1]) { E.set(sg * .55, x * 7 % 6, sg * .35); tm.setMatrixAt(j++, M4.compose(V(x, y + h * .3, z), Q.setFromEuler(E), V(r * .55, h * .34, r * .55))) } }
      tm.castShadow = true; tm.computeBoundingSphere(); g.add(tm) }
  } return g
}
function city() { const w = new Inst(), t = new Inst(); for (const [x, z, a, b, r, h] of D.far.city) if (!cleared(x, z, Math.max(a, b) / 2) && !ROADS.some(r => r[3].some((p, i) => i && segD(x, z, r[3][i - 1], p) < r[2] / 2 + Math.max(a, b) * .75))) (h > 40 ? t : w).add(x, h / 2 - 3, z, a, h, b, r); for (const [x, z, r] of HALLA) t.add(x, 64 / 2 - 3, z, 32, 64, 13, r); const g = new T.Group(); g.add(w.mesh(litCity(std(0x56695a)), false)); const m = t.mesh(M.nbFar = litCity(std(0x596c5d)), false); g.add(m)
  // 먼 산
  const p = [], ix = [], N = 120; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, R = 3300 + 350 * Math.sin(a * 5), h = 70 + 55 * Math.sin(a * 3 + 1) + 38 * Math.sin(a * 11) + 22 * Math.sin(a * 23 + 2); p.push(Math.cos(a) * R, -5, Math.sin(a) * R, Math.cos(a) * (R + 500), Math.max(25, h), Math.sin(a) * (R + 500)); if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k, k - 1, k + 1) } }
  const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(p, 3)); b.setIndex(ix); b.computeVertexNormals(); g.add(new T.Mesh(b, hills = new T.MeshBasicMaterial({ color: 0xa3b9bd, fog: false, side: T.DoubleSide }))); return g }

/* ---------- 부성역 ---------- */
export const STATION = { x: D.station[0], z: D.station[1] }
D.stream = [[219, 268], ...D.stream.filter(p => p[1] > 300)] // 공식 배치도 범위(부성역 앞 잔디·주차장)에는 물길이 없어 뺌. // 26m 도로 북쪽 물길은 지도에서 딴 그림(북쪽 땅 블록)으로 대신함
const railLine = [[112, -749], [150, -410], [178, -162], [199, -59], [215, 58], [228, 120], [239, 176], [269, 378], [312, 679], [364, 1017]]
// 열차 움직임: 46초마다 한 번씩 380m 밖에서 천천히 들어와(17초) 6초 서고 천천히 나간다(17초)
const TRAINS = [], TR = {}, SHOW_TRAIN = false
function moveRail(t) {
  if (!TR.rail) return
  for (const tn of TRAINS) {
    const q = ((t + tn.ph) % 46 + 46) % 46; let s = q < 17 ? -380 * (1 - q / 17) ** 2 : q < 23 ? 0 : q < 40 ? 380 * ((q - 23) / 17) ** 2 : 1e4
    for (let i = 0; i < tn.cars.length; i++) {
      const d = s + ((tn.cars.length - 1) / 2 - i) * 20.6, u = TR.u + tn.dir * d / TR.len, c = tn.cars[i]; c.visible = s < 9e3 && u > .002 && u < .998; if (!c.visible) continue
      const p = TR.rail.getPointAt(u), g = TR.rail.getTangentAt(u); c.position.set(p.x - g.z * tn.off, TR.y, p.z + g.x * tn.off); c.rotation.y = Math.atan2(g.x * tn.dir, g.z * tn.dir)
    }
  }
}/* ---------- 자동차, 버스, 사람 ---------- */
function mergeG(list) { const p = [], n = []; for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array) } const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(p, 3)); b.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); return b }
// 옆모습(앞이 +z)을 폭만큼 밀어 만든 덩어리
const side = (pts, w) => { const g = new T.ExtrudeGeometry(new T.Shape(pts.map(([z, y]) => new T.Vector2(z, y))), { depth: w, bevelEnabled: false }); g.rotateY(-Math.PI / 2); g.translate(w / 2, 0, 0); return g }
const bx = (w, h, d, x, y, z) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y, z); return g }
const wheel = (r, w, x, z) => { const g = new T.CylinderGeometry(r, r, w, 14); g.rotateZ(Math.PI / 2); g.translate(x, r, z); return g }
function carGeo() {
  const body = mergeG([side([[-2.2, .3], [-2.25, .7], [-2.1, .88], [-1.35, .95], [-.85, 1.4], [.6, 1.4], [1.25, .98], [2.05, .85], [2.25, .62], [2.2, .3]], 1.8)])
  const dark = mergeG([side([[-1.2, .99], [-.82, 1.33], [.56, 1.33], [1.08, .99]], 1.84), side([[-1.36, .97], [-.86, 1.42], [-.72, 1.42], [-1.22, .97]], 1.5), side([[.5, 1.42], [.62, 1.42], [1.27, 1], [1.13, 1]], 1.5), ...[-1, 1].flatMap(s => [wheel(.33, .26, s * .82, 1.38), wheel(.33, .26, s * .82, -1.38)]), bx(1.5, .12, .06, 0, .5, 2.24)])
  return { body, dark }
}
function busGeo() {
  // 시내버스: 둥근 모서리 차체, 창 띠, 문틀, 행선지 표시, 휠
  const sh = new T.Shape([[-5.4, .45], [-5.4, 2.7], [-5.2, 2.98], [5.05, 2.98], [5.34, 2.66], [5.4, 1.3], [5.4, .45]].map(([z, y]) => new T.Vector2(z, y))), eg = new T.ExtrudeGeometry(sh, { depth: 2.26, bevelEnabled: true, bevelSize: .12, bevelThickness: .12, bevelSegments: 3 }); eg.rotateY(-Math.PI / 2); eg.translate(1.13, 0, 0)
  const body = mergeG([eg, bx(1.7, .26, 3.2, 0, 3.2, -1), bx(1.5, .18, 1.4, 0, 3.17, 3)])
  const X = 1.262, win = [], frame = [], doors = [4.5, -.7]
  for (const sgn of [-1, 1]) { let z = -5.0; for (const e of sgn < 0 ? [-1.35, -.05, 1.6, 3.85, 5.15] : [-3.5, -2, -.5, 1, 2.5, 4, 5.0]) { if (!(sgn < 0 && doors.some(d => Math.abs((z + e) / 2 - d) < .7))) win.push(bx(.03, 1.0, e - z - .14, sgn * X, 2.08, (z + e) / 2)); z = e } frame.push(bx(.035, .1, 10.5, sgn * X, 1.42, -.05), bx(.035, .06, 10.3, sgn * X, 2.66, -.05)) }
  for (const d of doors) { win.push(bx(.03, 1.85, .52, -X - .01, 1.6, d - .29), bx(.03, 1.85, .52, -X - .01, 1.6, d + .29)); frame.push(bx(.05, 2.06, .07, -X - .02, 1.6, d - .6), bx(.05, 2.06, .07, -X - .02, 1.6, d + .6), bx(.05, .07, 1.27, -X - .02, 2.6, d), bx(.05, 1.9, .04, -X - .02, 1.6, d)) }
  const hub = (x, z) => { const g = new T.CylinderGeometry(.27, .27, .06, 14); g.rotateZ(Math.PI / 2); g.translate(x, .5, z); return g }
  const dark = mergeG([...win, bx(2.24, 1.5, .06, 0, 1.98, 5.5), bx(2.0, .8, .06, 0, 2.2, -5.5), bx(2.3, .3, .06, 0, 2.78, 5.52), bx(.1, .34, .2, 1.43, 2.3, 5.1), bx(.1, .34, .2, -1.43, 2.3, 5.1), ...[-1, 1].flatMap(s => [wheel(.5, .34, s * 1.1, 3.4), wheel(.5, .34, s * 1.1, -3.3)]), bx(2.4, .3, 10.4, 0, .5, 0), bx(2.3, .16, .1, 0, .62, 5.5), bx(2.3, .16, .1, 0, .62, -5.5)])
  const trim = mergeG([...frame, ...[-1, 1].flatMap(s => [hub(s * 1.28, 3.4), hub(s * 1.28, -3.3)]), bx(.5, .2, .06, .8, 1.02, 5.53), bx(.5, .2, .06, -.8, 1.02, 5.53), bx(.6, .5, .06, 0, 1.0, 5.53)])
  const sign = mergeG([bx(1.9, .2, .04, 0, 2.78, 5.56), bx(.03, .2, 1.3, -X - .012, 2.5, 2.3), bx(.4, .16, .05, .85, 1.3, -5.53), bx(.4, .16, .05, -.85, 1.3, -5.53)])
  return { body, dark, trim, sign }
}
export const LIFE = { cars: [], ppl: [] }
function traffic(g, bc) {
  // 길: 도로 중심선을 그대로 따른다. 남쪽 큰 도로는 과선교까지 이어 붙인다
  const path = n => RD.find(r => r.name === n), S = path('남쪽 30m 도로'), bl = Math.round(bc.getLength()), bp = bc.getSpacedPoints(bl).map((p, i, a) => { const q = a[Math.min(bl, i + 1)], o = a[Math.max(0, i - 1)], l = Math.hypot(q.x - o.x, q.z - o.z); return { x: p.x, y: p.y + .1, z: p.z, tx: (q.x - o.x) / l, tz: (q.z - o.z) / l } })
  const big = { P: [...S.P, ...bp.slice(1)], cw: 26, lanes: 8 }, lines = [[big, 26, 1], [path('부성역 앞 24.5m 도로'), 12, 0], [path('3·4단지 사이 도로'), 8, 0], [path('4·5단지 사이 20m 도로'), 12, 0], [path('북쪽 26m 도로'), 10, 0], [path('업성수변로'), 22, 0], [path('5단지 남쪽 13.5m 도로'), 4, 0], [path('과선교 동쪽 도로'), 8, 0], [path('국도 1호선'), 14, 0], [path('1단지 동쪽 도로'), 6, 0], [path('2단지 동쪽 25m 도로'), 8, 0], [path('6단지 동쪽 16.5m 도로'), 3, 0]]
  const cs = [0xf4f4f2, 0xd8dade, 0x2b2e33, 0xf4f4f2, 0xa7adb5, 0xc22a2a, 0x2a4f9c, 0xf4f4f2, 0x6d737b, 0xe8e6e0], list = LIFE.cars
  for (const [r, n, bus] of lines) for (let i = 0; i < n; i++) { const dir = i % 2 ? 1 : -1, lw = (r.cw - .6) / r.lanes, k = (r.lanes > 2 ? (i % 4 < 2 ? 0 : 1) : 0) + (r.name === '업성수변로' ? 1 : 0), isBus = (bus && i % 7 === 5) || (r.name === '부성역 앞 24.5m 도로' && i === 3); list.push({ r, dir, lane: dir * (lw * (k + .5)), s0: rnd() * r.P.length, v: (isBus ? 8 : 10) + rnd() * 4, bus: isBus, taxi: !isBus && r.name === '부성역 앞 24.5m 도로' && i % 3 === 0, col: isBus ? (i % 2 ? 0x2f6fd0 : 0x3a9d5c) : cs[(i * 3 + list.length) % cs.length] }) }
  { // 2단지 주출입구(동쪽 도로의 캐노피 아래 주차장 입구)로 드나드는 차: 과선교 밑에서 내려와 들어가고, 나와서 과선교 쪽으로 올라간다
    const R2 = path('2단지 동쪽 25m 도로'), lw = (R2.cw - .6) / R2.lanes, off = (i, o) => { const q = R2.P[i]; return V(q.x - q.tz * o, 0, q.z + q.tx * o) }, i0 = 14, i1 = R2.P.findIndex(q => q.z > 412), ins = [], outs = []
    for (let i = i0; i <= i1; i += 6) ins.push(off(i, lw * 1.5)); ins.push(V(227.5, 0, 414), V(221, 0, 415.2), V(211, 0, 415.5), V(202, 0, 415), V(196, 0, 416.5), V(186.8, 0, 416.5), V(179.7, 0, 419.4), V(176.8, 0, 426.5), V(179.7, 0, 433.6), V(186.8, 0, 436.5), V(193.9, 0, 433.6), V(196.8, 0, 426.5))
    outs.push(V(196.8, 0, 426.5), V(198, 0, 421.5), V(203, 0, 419.4), V(211, 0, 419.6), V(222, 0, 419.6), V(231, 0, 417), V(235.5, 0, 408), off(i1 - 14, -lw * .5)); for (let i = i1 - 20; i >= i0; i -= 6) outs.push(off(i, -lw * .5))
    const GP = []; for (const pts of [ins, outs]) { const c = new T.CatmullRomCurve3(pts, false, 'centripetal'), n = Math.round(c.getLength()), sp = c.getSpacedPoints(n); sp.forEach((q, i) => { const a = sp[Math.max(0, i - 1)], b = sp[Math.min(n, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; let bi = 0, bd = 1e9; R2.P.forEach((w, j) => { const d = (w.x - q.x) ** 2 + (w.z - q.z) ** 2; if (d < bd) { bd = d; bi = j } }); GP.push({ x: q.x, y: R2.P[bi].y, z: q.z, tx: (b.x - a.x) / l, tz: (b.z - a.z) / l }) }) }
    for (let i = 0; i < 4; i++) list.push({ r: { P: GP }, dir: 1, lane: 0, s0: (i + .3) * GP.length / 4, v: 6.5, gate: 1, bus: false, col: cs[(i * 3 + 1) % cs.length] })
  }
  { // 2단지 부출입구: 동쪽에서 와서 지하주차장 입구로 들어가고, 나온 차는 서쪽으로 간다
    const R3 = path('2단지 남쪽 도로'), off = (i, o) => { const q = R3.P[i]; return V(q.x - q.tz * o, 0, q.z + q.tx * o) }, ig = R3.P.findIndex(q => q.x > 178), pts = []
    for (let i = R3.P.length - 4; i > ig + 6; i -= 6) pts.push(off(i, -2.2)); pts.push(V(180.3, 0, 598), V(178.6, 0, 590), V(176.4, 0, 580), V(173.6, 0, 570), V(171.3, 0, 563.5), V(169.8, 0, 556.5), V(167.6, 0, 553.5), V(165.6, 0, 556.5), V(167, 0, 563.5), V(169.5, 0, 571), V(172.3, 0, 580), V(174.5, 0, 590), V(175.6, 0, 597), V(171, 0, 603)); for (let i = ig - 10; i > 30; i -= 6) pts.push(off(i, -2.2))
    const c = new T.CatmullRomCurve3(pts, false, 'centripetal'), n = Math.round(c.getLength()), sp = c.getSpacedPoints(n), GP = sp.map((q, i) => { const a = sp[Math.max(0, i - 1)], b = sp[Math.min(n, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; let bi = 0, bd = 1e9; R3.P.forEach((w, j) => { const d = (w.x - q.x) ** 2 + (w.z - q.z) ** 2; if (d < bd) { bd = d; bi = j } }); return { x: q.x, y: R3.P[bi].y, z: q.z, tx: (b.x - a.x) / l, tz: (b.z - a.z) / l } })
    for (let i = 0; i < 3; i++) list.push({ r: { P: GP }, dir: 1, lane: 0, s0: (i + .5) * GP.length / 3, v: 6.5, gate: 1, bus: false, col: cs[(i * 3 + 2) % cs.length] })
  }
  { // 3·4단지 주출입구·부출입구로 드나드는 차: 우회전으로 들어가 안에서 돌아 나와 우회전으로 나간다
    const yb3 = ground(-158, 317.7) + .85, lerp = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t))
    const runs = [
      ['3·4단지 사이 도로', -1, 0, [[23.5, 104.2], [21.8, 100], [22, 92], [25.5, 84], [28.3, 75], [27, 66], [21, 61], [13, 60.5], [9.5, 65], [10, 75], [11.5, 86], [13.5, 95], [14.5, 101], [12.5, 105]], (x, z, ry) => z < 101.6 ? PADY[4] + .07 : z < 104.8 ? lerp(PADY[4] + .07, ry, (z - 101.6) / 3.2) : null],
      ['3·4단지 사이 도로', 1, 0, [[16.5, 117.3], [19.3, 122], [19.8, 131], [21, 140], [23.5, 150], [26.5, 158], [30.5, 162.5], [35, 158.5], [34, 149], [30.5, 139], [28, 130], [27.2, 122], [29.5, 117]], (x, z, ry) => { const yS = zz => PADY[3] - padDrop(3, x, Math.max(zz, 119.5)) + .13; return z > 121.3 ? yS(z) : z > 116.5 ? lerp(ry, yS(121.3), (z - 116.5) / 4.8) : null }],
      ['4·5단지 사이 20m 도로', 0, -1, [[-104, 5], [-99, 2.8], [-92, 2.6], [-84, 2.6], [-77.5, 2.6], [-73.3, 1.6], [-72.3, 0], [-73.3, -1.6], [-77.5, -2.6], [-84, -2.6], [-92, -2.6], [-99, -2.8], [-104, -5.5]], (x, z, ry) => x > -98.5 ? PADY[4] + .07 : x > -101.8 ? lerp(PADY[4] + .07, ry, (-98.5 - x) / 3.3) : null],
      ['4·5단지 사이 20m 도로', 0, -1, [[-137.5, 323], [-132, 320.5], [-125, 320.3], [-116, 320.3], [-104, 320.3], [-99.5, 319.3], [-98.5, 317.7], [-99.5, 316.1], [-104, 315.1], [-116, 315.1], [-125, 315.1], [-132, 315], [-137.5, 312.5]], (x, z, ry) => x > -125 ? PADY[3] + .09 : x > -133.6 ? lerp(PADY[3] + .09, yb3, (-125 - x) / 8.6) : x > -139.4 ? yb3 : null]]
    runs.forEach(([name, sx, sz, ins, yf], ri) => { const R = path(name), N = R.P.length, d = ((R.P[N - 1].x - R.P[0].x) * sx + (R.P[N - 1].z - R.P[0].z) * sz) > 0 ? 1 : -1, lo = (R.cw - .6) / R.lanes * (R.lanes / 2 - .5) * d, off = i => { const q = R.P[i]; return V(q.x - q.tz * lo, 0, q.z + q.tx * lo) }
      const near = ([x, z]) => { let bi = 0, bd = 1e9; R.P.forEach((w, j) => { const dd = (w.x - x) ** 2 + (w.z - z) ** 2; if (dd < bd) { bd = dd; bi = j } }); return bi }, ia = near(ins[0]), ib = near(ins[ins.length - 1]), pts = []
      const st = d > 0 ? Math.max(6, ia - 150) : Math.min(N - 7, ia + 150), en = d > 0 ? Math.min(N - 7, ib + 150) : Math.max(6, ib - 150)
      for (let i = st; (ia - 9 * d - i) * d > 0; i += 6 * d) pts.push(off(i)); for (const [x, z] of ins) pts.push(V(x, 0, z)); for (let i = ib + 9 * d; (en - i) * d > 0; i += 6 * d) pts.push(off(i))
      const c = new T.CatmullRomCurve3(pts, false, 'centripetal'), n = Math.round(c.getLength()), sp = c.getSpacedPoints(n), GP = sp.map((q, i) => { const a = sp[Math.max(0, i - 1)], b = sp[Math.min(n, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, ry = R.P[near([q.x, q.z])].y; return { x: q.x, y: yf(q.x, q.z, ry) ?? ry, z: q.z, tx: (b.x - a.x) / l, tz: (b.z - a.z) / l } })
      if (!(GP.length > 10) || GP.some(q => !(q.x === q.x && q.y === q.y))) { console.warn('GR bad', name, N, d, lo, ia, ib, st, en, pts.length, n, GP.length); return }
      for (let i = 0; i < 3; i++) list.push({ r: { P: GP }, dir: 1, lane: 0, s0: (i + .2 + ri * .17) * GP.length / 3, v: 6.5, gate: 1, bus: false, col: cs[(i * 3 + ri) % cs.length] }) })
  }
  for (const c of list) if (c.taxi) c.col = 0xf0a51e
  const cg = carGeo(), bg = busGeo(), nc = list.filter(c => !c.bus).length + PARKED.length, nb = list.filter(c => c.bus).length, paint = () => std(0xffffff, .35, { metalness: .25 }), dk = std(0x1c2630, .12, { metalness: .65 }), col = new T.Color()
  const cb = new T.InstancedMesh(cg.body, paint(), nc), cd = new T.InstancedMesh(cg.dark, dk, nc), bb = new T.InstancedMesh(bg.body, paint(), Math.max(1, nb)), bd = new T.InstancedMesh(bg.dark, dk, Math.max(1, nb)), bt = new T.InstancedMesh(bg.trim, std(0xdfe3e7, .3, { metalness: .5 }), Math.max(1, nb)), bs = new T.InstancedMesh(bg.sign, new T.MeshBasicMaterial({ color: 0xffb02e, toneMapped: false }), Math.max(1, nb)), N = list.length
  let ic = 0, ib = 0; for (const c of list) { c.i = c.bus ? ib++ : ic++; (c.bus ? bb : cb).setColorAt(c.i, col.setHex(c.col)) }
  const M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(); PARKED.forEach(([x, y, z, ry], k) => { E.set(0, ry, 0); cb.setMatrixAt(ic + k, M4.compose(V(x, y, z), Q.setFromEuler(E), V(1, 1, 1))); cd.setMatrixAt(ic + k, M4); cb.setColorAt(ic + k, col.setHex(cs[(k * 7) % cs.length])) })
  // 밤: 앞을 비추는 전조등 불빛과 빨간 미등
  const lit = new T.InstancedMesh(geo, new T.MeshBasicMaterial({ color: 0xfff1c4, toneMapped: false }), N), pg = new T.PlaneGeometry(1, 1); pg.rotateX(-Math.PI / 2)
  const beam = new T.InstancedMesh(pg, new T.MeshBasicMaterial({ map: tex(canvas(64, 128, (c) => { const q = c.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, 'rgba(255,238,190,1)'); q.addColorStop(.35, 'rgba(255,238,190,.45)'); q.addColorStop(1, 'rgba(255,238,190,0)'); c.fillStyle = q; c.fillRect(0, 0, 64, 128); const e = c.createLinearGradient(0, 0, 64, 0); e.addColorStop(0, '#000'); e.addColorStop(.3, 'rgba(0,0,0,0)'); e.addColorStop(.7, 'rgba(0,0,0,0)'); e.addColorStop(1, '#000'); c.globalCompositeOperation = 'destination-out'; c.fillStyle = e; c.fillRect(0, 0, 64, 128) }), true, false), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }), N), tail = new T.InstancedMesh(geo, new T.MeshBasicMaterial({ color: 0xff2a1e, transparent: true, opacity: 0, toneMapped: false }), N)
  beam.userData.k = .75; tail.userData.k = 1; beam.renderOrder = 6; nightOnly.push(beam, tail)
  for (const m of [cb, cd, bb, bd, bt, bs, lit, beam, tail]) { m.frustumCulled = false; g.add(m) } cb.castShadow = bb.castShadow = false; cb.material.side = bb.material.side = cd.material.side = T.DoubleSide
  Object.assign(LIFE, { cb, cd, bb, bd, bt, bs, lit, beam, tail })
  // 부성역 광장을 오가는 사람들
  const sx = D.station[0], sz = D.station[1], P = LIFE.ppl, shirts = [0x2f4f7f, 0x8a3b3b, 0x3d6b4f, 0xd9d4c7, 0x30343a, 0xb98a3c, 0x6a5a8c, 0xc7ccd3, 0x1f2a44, 0xa35d3a]
  for (let i = 0; i < 30; i++) { const a = [sx - 42 + rnd() * 8, sz - 30 + rnd() * 60], b = i % 3 ? [sx - 42 + rnd() * 8, sz - 30 + rnd() * 60] : [sx - 31, sz + (rnd() - .5) * 10]; P.push({ a, b, l: Math.hypot(b[0] - a[0], b[1] - a[1]), v: 1 + rnd() * .5, ph: rnd() * 100, h: .92 + rnd() * .14 }) }
  { // 호수 보행교를 양방향으로 걸어 건너는 사람들(팀장님 12/27 19:00 "다리에서 사람들이 지나다니게 연출해"). 다리 자리·높이는 facilities()의 보행교와 같은 식
    const L0 = D.far.lakes[0], A0 = [-750.7, 273.8], B0 = [-831.8, 4.8], L0b = Math.hypot(B0[0] - A0[0], B0[1] - A0[1]), ux = (B0[0] - A0[0]) / L0b, uz = (B0[1] - A0[1]) / L0b, at = d => [A0[0] + ux * d, A0[1] + uz * d]
    let d0 = 0, d1 = L0b; for (let d = L0b / 2; d > -60; d -= 2) { const q = at(d); if (!inside(L0, q[0], q[1])) { d0 = d - 9; break } d0 = d } for (let d = L0b / 2; d < L0b + 60; d += 2) { const q = at(d); if (!inside(L0, q[0], q[1])) { d1 = d + 9; break } d1 = d }
    const Lb = d1 - d0, yf = (x, z) => 3.9 + Math.sin(Math.min(1, Math.max(0, (((x - A0[0]) * ux + (z - A0[1]) * uz) - d0) / Lb)) * Math.PI) * 1.5 - .02
    { // 호수 둘레길(물가 산책로)을 걷는 사람들(팀장님 12/27 19:01 "둘레길도 사람들 배치해서 움직이게, 크기 비율 맞게"). 길 자리는 facilities()의 물가 산책로와 같은 식
      const chk = l => l.flatMap((a, i) => { const b = l[(i + 1) % l.length]; return [[a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]] }), l = chk(chk(chk(L0))), n = l.length, runs = []; let area = 0, run = []; for (let i = 0; i < n; i++) { const a = l[i], b = l[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1] } const sg = area > 0 ? 1 : -1
      for (let i = 0; i <= n; i += 3) { const a = l[(i + n - 6) % n], c = l[(i + 6) % n], q = l[i % n], h = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, x = q[0] + (c[1] - a[1]) / h * sg * 8.5, z = q[1] - (c[0] - a[0]) / h * sg * 8.5; if (inside(L0, x, z) || onRoad(x, z, 4) || ground(x, z) < 0) { if (run.length > 3) runs.push(run); run = [] } else run.push([x, z]) } if (run.length > 3) runs.push(run)
      const ty = (x, z) => Math.max(ground(x, z), 1.75) + .42
      for (const r of runs) { const cum = [0]; for (let i = 1; i < r.length; i++) cum.push(cum[i - 1] + Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1])); const tot = cum[cum.length - 1]; if (tot < 50) continue
        for (let k = 0, m = Math.round(tot / 26); k < m; k++) { const len = Math.min(tot, 90 + rnd() * 130), s0 = rnd() * (tot - len), i0 = Math.max(0, cum.findIndex(c => c > s0) - 1); let i1 = cum.findIndex(c => c >= s0 + len); if (i1 < 0) i1 = r.length - 1; if (i1 - i0 < 2) continue; const off = (rnd() - .5) * 1.4, path = r.slice(i0, i1 + 1).map(q => [q[0] + off, q[1] + off * .4]), pc = [0]; for (let i = 1; i < path.length; i++) pc.push(pc[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1])); P.push({ a: path[0], b: path[path.length - 1], path, pc, l: pc[pc.length - 1], v: 1.05 + rnd() * .6, ph: rnd() * 400, h: .92 + rnd() * .14, yf: ty }) } } }
    for (let i = 0; i < 26; i++) { const o = (i % 2 ? 1 : -1) * (.4 + rnd() * 1.2), a0 = at(d0 + 1), b0 = at(d1 - 1), a = [a0[0] - uz * o, a0[1] + ux * o], b = [b0[0] - uz * o, b0[1] + ux * o]; P.push({ a, b, l: Lb - 2, v: 1.1 + rnd() * .5, ph: rnd() * 2 * (Lb - 2), h: .92 + rnd() * .14, yf }) } }
  const tg = new T.CylinderGeometry(.15, .19, .62, 8); tg.translate(0, 1.2, 0); const hg = new T.SphereGeometry(.125, 10, 8); hg.translate(0, 1.66, 0); const lg = new T.BoxGeometry(.13, .86, .15); lg.translate(0, -.43, 0)
  const torso = new T.InstancedMesh(tg, std(0xffffff, .8), P.length), head = new T.InstancedMesh(hg, std(0xe2b999, .7), P.length), legs = new T.InstancedMesh(lg, std(0x2c3038, .8), P.length * 2)
  P.forEach((p, i) => torso.setColorAt(i, col.setHex(shirts[i % shirts.length]))); for (const m of [torso, head, legs]) { m.frustumCulled = false; m.castShadow = true; g.add(m) }
  Object.assign(LIFE, { torso, head, legs })
  if (1) { // 호수의 고래(팀장님 12/27 19:11 "고래도 배치해서 헤엄치게 해줘"): 넓은 물에서 큰 타원을 그리며 등이 물 위로 올라왔다 잠긴다. 빼려면 이 블록의 if (1)을 if (0)으로
    const W = new T.Group(), wm = new T.MeshStandardMaterial({ vertexColors: true, roughness: .5 }), dm = std(0x2c4258, .5), prof = [[0, -6.2], [.3, -6], [.5, -4.8], [.95, -3], [1.5, -1], [1.85, 1.2], [1.95, 3], [1.85, 4.6], [1.45, 5.7], [.7, 6.3], [0, 6.45]].map(([r, y]) => new T.Vector2(r, y)), bg = new T.LatheGeometry(prof, 20); bg.rotateZ(-Math.PI / 2); bg.scale(1, .9, 1)
    { const ps = bg.attributes.position, cs = []; for (let i = 0; i < ps.count; i++) { const y = ps.getY(i), kk = Math.min(1, Math.max(0, (-y - .15) / .7)); cs.push(.028 + kk * .65, .06 + kk * .64, .11 + kk * .62) } bg.setAttribute('color', new T.Float32BufferAttribute(cs, 3)) } /* 등은 짙은 남색, 배는 밝은색 */
    const body = new T.Mesh(bg, wm); body.castShadow = true; W.add(body)
    const fin = new T.Mesh(new T.ConeGeometry(.3, .55, 4), dm); fin.scale.set(1.6, 1, .25); fin.position.set(-2.4, 1.6, 0); fin.rotation.z = .6; W.add(fin)
    for (const sg of [-1, 1]) { const pf = new T.Mesh(new T.SphereGeometry(1, 10, 6), dm); pf.scale.set(1.5, .12, .55); pf.position.set(2.2, -.75, sg * 2.1); pf.rotation.set(sg * .35, -sg * .5, 0); W.add(pf) } /* 가슴지느러미 */
    const tail = new T.Group(); tail.position.set(-5.9, 0, 0); const fs = new T.Shape(); fs.moveTo(.2, 0); fs.quadraticCurveTo(-.9, .9, -2.0, 3.0); fs.quadraticCurveTo(-1.5, 1.4, -1.25, 0); fs.quadraticCurveTo(-1.5, -1.4, -2.0, -3.0); fs.quadraticCurveTo(-.9, -.9, .2, 0); const fg = new T.ExtrudeGeometry(fs, { depth: .2, bevelEnabled: false }); fg.rotateX(Math.PI / 2); const fl = new T.Mesh(fg, dm); fl.position.y = .1; tail.add(fl); W.add(tail) /* 꼬리지느러미는 가로로 누워 위아래로 움직임 */
    const sp = new T.Group(), sm = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8, depthWrite: false }); let sd = 9; const rn = () => (sd = sd * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 26; i++) { const h = rn(), b = new T.Mesh(new T.SphereGeometry(.1 + rn() * .16, 6, 5), sm), a = rn() * 6.283, r = h * h * 1.5 * (.4 + rn() * .6); b.position.set(Math.cos(a) * r - h * .5, h * 3.2, Math.sin(a) * r); sp.add(b) } sp.position.set(3.6, 1.6, 0); W.add(sp) /* 물 뿜기: 위로 갈수록 퍼지는 물방울 */
    const fm = new T.MeshBasicMaterial({ color: 0xeaf4fb, transparent: true, opacity: .5, depthWrite: false, side: T.DoubleSide }), foam = new T.Group(); for (const [ri, ro, op] of [[.86, 1, .6], [1.12, 1.2, .35], [1.34, 1.4, .2]]) { const rg = new T.Mesh(new T.RingGeometry(ri, ro, 40), op === .6 ? fm : Object.assign(fm.clone(), { opacity: op })); rg.rotation.x = -Math.PI / 2; rg.scale.set(6.6, 2.3, 1); foam.add(rg) } W.add(foam) /* 물에 잠기는 선의 흰 거품과 물결 */
    W.userData = { tail, spout: sp, foam }; g.add(W); LIFE.whale = W }
  if (1) { // 호수의 돌고래 가족(팀장님 12/27 19:50 "돌고래도 물 위로 튀어오르는 연출, 한 3마리, 엄마 돌고래 아기 돌고래"): 엄마 1 + 아기 2가 원을 그리며 헤엄치다 차례로 물 위로 튀어오른다. 빼려면 if (1)을 if (0)으로
    const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .45 }), dm = std(0x56687a, .45), prof = [[0, -1.5], [.05, -1.45], [.1, -1.15], [.2, -.75], [.31, -.2], [.36, .3], [.34, .75], [.27, 1.02], [.15, 1.14], [.085, 1.2], [.07, 1.42], [.045, 1.52], [0, 1.55]].map(([r, y]) => new T.Vector2(r, y)), bg = new T.LatheGeometry(prof, 14); bg.rotateZ(-Math.PI / 2)
    { const ps = bg.attributes.position, cs = []; for (let i = 0; i < ps.count; i++) { const kk = Math.min(1, Math.max(0, (-ps.getY(i) - .02) / .14)); cs.push(.1 + kk * .68, .15 + kk * .65, .21 + kk * .6) } bg.setAttribute('color', new T.Float32BufferAttribute(cs, 3)) } /* 등은 회청색, 배는 밝은색, 앞은 긴 주둥이 */
    const fs = new T.Shape(); fs.moveTo(.05, 0); fs.quadraticCurveTo(-.2, .2, -.5, .62); fs.quadraticCurveTo(-.36, .28, -.3, 0); fs.quadraticCurveTo(-.36, -.28, -.5, -.62); fs.quadraticCurveTo(-.2, -.2, .05, 0); const fg = new T.ExtrudeGeometry(fs, { depth: .05, bevelEnabled: false }); fg.rotateX(Math.PI / 2); fg.translate(-1.45, .025, 0)
    const ds = new T.Shape(); ds.moveTo(.28, 0); ds.quadraticCurveTo(.05, .32, -.28, .46); ds.quadraticCurveTo(-.12, .2, -.2, 0); ds.lineTo(.28, 0); const dg = new T.ExtrudeGeometry(ds, { depth: .05, bevelEnabled: false }); dg.translate(-.05, .32, -.025) /* 뒤로 휜 등지느러미 */
    const sm = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .85, depthWrite: false, side: T.DoubleSide }), DL = LIFE.dolph = []
    for (const [sc, lag, dr, ph] of [[1, 0, 0, 0], [.58, -.22, 2.2, .18], [.55, -.4, -1.8, .43]]) { const G2 = new T.Group(), b = new T.Mesh(bg, mat); b.castShadow = true; G2.add(b, new T.Mesh(fg, dm), new T.Mesh(dg, dm)); for (const sg of [-1, 1]) { const pf = new T.Mesh(new T.SphereGeometry(1, 8, 5), dm); pf.scale.set(.3, .03, .12); pf.position.set(.45, -.2, sg * .38); pf.rotation.set(sg * .5, -sg * .6, 0); G2.add(pf) } G2.scale.setScalar(sc * 1.25)
      const mkS = () => { const S = new T.Group(), rg = new T.Mesh(new T.RingGeometry(.55, 1, 24), sm.clone()); rg.rotation.x = -Math.PI / 2; S.add(rg); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + (i % 3) * .3, d = new T.Mesh(new T.SphereGeometry(.07 + (i % 3) * .03, 5, 4), sm); d.position.set(Math.cos(a) * .6, .25 + (i % 4) * .22, Math.sin(a) * .6); S.add(d) } S.visible = false; g.add(S); return S }
      g.add(G2); DL.push({ m: G2, sc, lag, dr, ph, s1: mkS(), s2: mkS() }) } }
  { // 호수의 오리들(팀장님 12/27 19:11 "호수공원에 오리들 배치하고"): 무리 지어 물 위를 천천히 돈다. 몸길이 약 0.8m(실제보다 조금 크게, 멀리서도 점으로 보이게)
    const L0 = D.far.lakes[0], DK = LIFE.ducks = [], bodyC = [0x8a6a4a, 0x9a7b58, 0xe8e4da, 0x7b6048, 0xb9b2a6], headC = [0x1f5a3a, 0x6b5138, 0x1f5a3a, 0x5d4632, 0xe8e4da]
    for (const [cx, cz] of [[-640, 150], [-700, 60], [-600, 330], [-780, 120], [-738, 92], [-520, -60], [-450, -120], [-462, -2], [-640, 262], [-720, 300], [-600, -150], [-800, 215], [-690, 380], [-770, 250], [-815, 40], [-560, 60], [-630, 215]]) { if (![[0, 0], [14, 0], [-14, 0], [0, 14], [0, -14]].every(([a, b]) => inside(L0, cx + a, cz + b))) continue
      const m = 5 + Math.floor(rnd() * 5), R = 4 + rnd() * 6, w = (rnd() < .5 ? 1 : -1) * (.035 + rnd() * .03); for (let i = 0; i < m; i++) DK.push({ cx: cx + (rnd() - .5) * 5, cz: cz + (rnd() - .5) * 5, r: R + (rnd() - .5) * 3, w, ph: i / m * 1.6 + rnd() * .5, k: Math.floor(rnd() * 5), s: .9 + rnd() * .25 }) }
    const bg = new T.SphereGeometry(1, 10, 8); bg.scale(.4, .17, .2); bg.translate(0, .1, 0); const tl = new T.ConeGeometry(.1, .22, 6); tl.rotateZ(Math.PI / 2 + .5); tl.translate(-.42, .2, 0)
    const hg2 = new T.SphereGeometry(.095, 8, 6); hg2.translate(.3, .34, 0); const nk = new T.CylinderGeometry(.05, .07, .22, 6); nk.translate(.27, .22, 0); const bk = new T.BoxGeometry(.13, .035, .08); bk.translate(.42, .32, 0)
    const dB = new T.InstancedMesh(bg, std(0xffffff, .85), DK.length), dT = new T.InstancedMesh(tl, std(0xffffff, .85), DK.length), dH = new T.InstancedMesh(hg2, std(0xffffff, .7), DK.length), dN = new T.InstancedMesh(nk, std(0xffffff, .7), DK.length), dK = new T.InstancedMesh(bk, std(0xd9a02b, .6), DK.length)
    DK.forEach((d, i) => { dB.setColorAt(i, col.setHex(bodyC[d.k])); dT.setColorAt(i, col.setHex(bodyC[d.k])); dH.setColorAt(i, col.setHex(headC[d.k])); dN.setColorAt(i, col.setHex(headC[d.k])) }); LIFE.duckM = [dB, dT, dH, dN, dK]; for (const m of LIFE.duckM) { m.frustumCulled = false; g.add(m) } }
}
export function moveTrains(t) {
  moveRail(t); const L = LIFE; if (!L.cb) return false
  const M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), one = V(1, 1, 1), night = L.beam.visible
  for (const c of L.cars) {
    const P = c.r.P, n = P.length - 1, s0 = (((c.s0 + t * c.v) % n) + n) % n, s = c.dir > 0 ? s0 : n - s0, i = Math.min(n - 1, Math.floor(s)), f = s - i, a = P[i], b = P[i + 1]
    const tx = a.tx + (b.tx - a.tx) * f, tz = a.tz + (b.tz - a.tz) * f, x = a.x + (b.x - a.x) * f - tz * c.lane, z = a.z + (b.z - a.z) * f + tx * c.lane, y = a.y + (b.y - a.y) * f + .06, ry = Math.atan2(tx * c.dir, tz * c.dir), sl = Math.atan2(b.y - a.y, 1) * c.dir
    if (c.gate) { c.gx = x; c.gz = z }
    E.set(-sl, ry, 0, 'YXZ'); Q.setFromEuler(E); M4.compose(V(x, y, z), Q, one); (c.bus ? L.bb : L.cb).setMatrixAt(c.i, M4); (c.bus ? L.bd : L.cd).setMatrixAt(c.i, M4); if (c.bus) { L.bt.setMatrixAt(c.i, M4); L.bs.setMatrixAt(c.i, M4) }
    const k = L.cars.indexOf(c), hl = c.bus ? 5.5 : 2.25, sn = Math.sin(ry), cs = Math.cos(ry), w = c.bus ? 2.1 : 1.5, hy = c.bus ? 1 : .7
    L.lit.setMatrixAt(k, M4.compose(V(x + sn * hl, y + hy, z + cs * hl), Q, V(w, .14, .1)))
    if (night) { L.beam.setMatrixAt(k, M4.compose(V(x + sn * (hl + 8), y + .1, z + cs * (hl + 8)), Q, V(w * 2.6, 1, 16))); L.tail.setMatrixAt(k, M4.compose(V(x - sn * hl, y + hy + .1, z - cs * hl), Q, V(w, .16, .1))) }
  }
  if (L.gates) for (const g of L.gates) { let dm = 1e9; for (const c of L.cars) if (c.gx !== undefined) { const dd = (c.gx - g.x) ** 2 + (c.gz - g.z) ** 2; if (dd < dm) dm = dd } const k = Math.max(0, Math.min(1, (12 - Math.sqrt(dm)) / 5)); g.m.rotation.z = 1.35 * k * k * (3 - 2 * k) }
  for (const m of [L.cb, L.cd, L.bb, L.bd, L.bt, L.bs, L.lit]) m.instanceMatrix.needsUpdate = true; if (night) L.beam.instanceMatrix.needsUpdate = L.tail.instanceMatrix.needsUpdate = true
  // 사람: 두 지점 사이를 걸어서 오간다. 다리는 걸음에 맞춰 앞뒤로
  L.ppl.forEach((p, i) => {
    const d = ((t * p.v + p.ph) % (2 * p.l)), f = (d < p.l ? d : 2 * p.l - d) / p.l, dir = d < p.l ? 1 : -1; let pa = p.a, pb = p.b, ff = f; if (p.path) { const dd = f * p.l; let j = 1; while (j < p.pc.length - 1 && p.pc[j] < dd) j++; pa = p.path[j - 1]; pb = p.path[j]; ff = (dd - p.pc[j - 1]) / ((p.pc[j] - p.pc[j - 1]) || 1) } const x = pa[0] + (pb[0] - pa[0]) * ff, z = pa[1] + (pb[1] - pa[1]) * ff, y = p.yf ? p.yf(x, z) : Math.max(ground(x, z), .5) + .42, ry = Math.atan2((pb[0] - pa[0]) * dir, (pb[1] - pa[1]) * dir), sw = Math.sin(t * p.v * 5.2 + p.ph) * .55
    E.set(0, ry, 0); Q.setFromEuler(E); M4.compose(V(x, y + Math.abs(Math.cos(t * p.v * 5.2 + p.ph)) * .03, z), Q, V(p.h, p.h, p.h)); L.torso.setMatrixAt(i, M4); L.head.setMatrixAt(i, M4)
    for (const s of [-1, 1]) { E.set(sw * s, ry, 0, 'YXZ'); Q.setFromEuler(E); L.legs.setMatrixAt(i * 2 + (s > 0 ? 1 : 0), M4.compose(V(x + Math.cos(ry) * .09 * s, y + .9 * p.h, z - Math.sin(ry) * .09 * s), Q, V(p.h, p.h, p.h))) }
  })
  L.torso.instanceMatrix.needsUpdate = L.head.instanceMatrix.needsUpdate = L.legs.instanceMatrix.needsUpdate = true
  if (L.whale) { const W = L.whale, a = t * .035, x = -640 + Math.cos(a) * 50, z = 20 + Math.sin(a) * 85, dx = -Math.sin(a) * 50, dz = Math.cos(a) * 85, u = t * .45, up = Math.sin(u), wy = 1.72 - .95 + up * .8, D2 = W.userData; W.position.set(x, wy, z); W.rotation.set(0, Math.atan2(-dz, dx), 0); D2.tail.rotation.z = Math.sin(t * 1.6) * .4; D2.spout.visible = up > .5; D2.spout.scale.set(.7 + (up - .5), .5 + (up - .5) * 2.4, .7 + (up - .5)); D2.foam.position.y = 1.775 - wy; const fk = Math.max(.25, Math.min(1, (up + 1.1) / 1.6)); D2.foam.scale.set(fk * (1 + Math.sin(t * 2) * .03), 1, fk); D2.foam.visible = up > -.75 }
  if (L.dolph) { const cx = -680, cz = 185, T0 = 5.2, w = .16, air = .36; for (const d of L.dolph) { const r = 24 + d.dr, ang = tt => tt * w + d.lag, cyc = t / T0 + d.ph, n = Math.floor(cyc), p = cyc - n, tA = (n - d.ph) * T0, tB = tA + air * T0, a = ang(t), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, q = p / air, H = 2.3 * d.sc + .5, up = q < 1
      const y = up ? 1.72 - .25 + 4 * H * q * (1 - q) : 1.72 - 1.4, vy = up ? 4 * H * (1 - 2 * q) / (air * T0) : 0, pitch = up ? Math.atan2(vy, w * r) : 0; d.m.position.set(x, y, z); d.m.rotation.set(0, Math.atan2(-Math.cos(a), -Math.sin(a)), pitch, 'YZX'); d.m.visible = up
      for (const [S, ts] of [[d.s1, tA], [d.s2, tB]]) { const e = (t - ts) / 1.3; if (e >= 0 && e < 1) { const sa = ang(ts); S.visible = true; S.position.set(cx + Math.cos(sa) * r, 1.76, cz + Math.sin(sa) * r); const k = (.7 + e * 1.9) * d.sc * 1.3; S.scale.set(k, (1 - e) * 1.6 * d.sc + .1, k); S.children[0].material.opacity = .8 * (1 - e) } else S.visible = false } } }
  if (L.ducks) { L.ducks.forEach((d, i) => { const a = d.ph + t * d.w, x = d.cx + Math.cos(a) * d.r, z = d.cz + Math.sin(a) * d.r, sgn = d.w > 0 ? 1 : -1, dx = -Math.sin(a) * sgn, dz = Math.cos(a) * sgn; E.set(Math.sin(t * 1.3 + i) * .04, Math.atan2(-dz, dx), 0, 'YXZ'); Q.setFromEuler(E); M4.compose(V(x, 1.74 + Math.sin(t * .9 + i * 1.7) * .015, z), Q, V(d.s, d.s, d.s)); for (const m of L.duckM) m.setMatrixAt(i, M4) }); for (const m of L.duckM) m.instanceMatrix.needsUpdate = true }
  return true
}

function station() {
  const g = new T.Group(), rail = CR(railLine), GY = .3
  g.add(ribbon(rail, 21, std(0x8c8780, 1), 0, GY + .25, 120))
  const steel = std(0x9a9da0, .4, { metalness: .5 }), tie = tex(canvas(8, 32, (c) => { c.fillStyle = '#7d776f'; c.fillRect(0, 0, 8, 32); c.fillStyle = '#b9b4ab'; c.fillRect(0, 0, 8, 12) })); tie.repeat.set(1, 14)
  for (const o of [-6.4, -2.2, 2.2, 6.4]) { g.add(ribbon(rail, 2.6, new T.MeshStandardMaterial({ map: tie, roughness: 1 }), o, GY + .32, 120)); for (const s of [-.72, .72]) g.add(ribbon(rail, .14, steel, o + s, GY + .5, 120)) }
  g.add(ribbon(CR(D.stream), 17, M.grass, 0, null, 60)); const st = CR(D.stream.map(([x, z]) => [x, z, Math.min(0.9, ground(x, z) + .3)])); g.add(ribbon(st, 9, M.water, 0, .75, 60)); g.children.at(-2).visible = false; g.children.at(-1).visible = false // 옛 하천 띠: 지도의 물길은 철길 동쪽(바닥 그림)이라 숨김
  const s = new T.Group(), a = rail.getPoint(.52); s.position.set(STATION.x, 0, STATION.z); s.rotation.y = Math.atan2(11, 56); g.add(s)
  const W = new Inst(), DK = new Inst(), GL = new Inst(), RF = new Inst(), PV = new Inst(), WD = new Inst(), CO = new Inst()
  const sg = tex(canvas(256, 256, (c) => { const q = c.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, '#6f96ab'); q.addColorStop(1, '#a9c6d3'); c.fillStyle = q; c.fillRect(0, 0, 256, 256); c.fillStyle = '#eef2f4'; for (let i = 0; i < 16; i++)c.fillRect(i * 16, 0, 2, 256); for (const y of [0, 84, 168, 250]) c.fillRect(0, y, 256, 5) })), sGL = new T.MeshStandardMaterial({ map: sg, roughness: .15, envMapIntensity: 1.4, emissiveMap: sg }); glow(sGL, 0xffd08a, 3)
  const sp = tex(canvas(256, 256, (c) => { c.fillStyle = '#e6e8e9'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#c3c8cb'; for (let i = 0; i < 12; i++)c.fillRect(i * 21.3, 0, 1.5, 256); for (let i = 0; i < 3; i++)c.fillRect(0, i * 85, 256, 1.5) })), sRF = new T.MeshStandardMaterial({ map: sp, color: 0xd3d9de, roughness: .32, metalness: .55, envMapIntensity: 1.2 })
  const pv = tex(canvas(256, 256, (c) => { for (let i = 0; i < 16; i++)for (let j = 0; j < 16; j++) { const v = 190 + rnd() * 28; c.fillStyle = `rgb(${v},${v - 2},${v - 6})`; c.fillRect(i * 16, j * 16, 15, 15) } })), sPV = new T.MeshStandardMaterial({ map: pv, roughness: .95 }); pv.repeat.set(3, 7)
  const wd = tex(canvas(64, 64, (c) => { c.fillStyle = '#85776c'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#6d6159'; c.fillRect(0, 0, 64, 7) })), sWD = new T.MeshStandardMaterial({ map: wd, roughness: .7 }); wd.repeat.set(1, 80)
  // 승강장 2개와 지붕, 기둥
  for (const x of [-7.1, 14.5]) { PV.add(x, 1.1, 0, 5, 1.6, 205); WD.add(x, 6.1, 0, 7, .3, 200); W.add(x, 5.85, 0, 7.3, .28, 200.5); for (let z = -95; z <= 95; z += 10) W.add(x, 3.9, z, .5, 4.2, .5); DK.add(x + (x < 0 ? -2.4 : 2.4), 2.5, 0, .08, 1.1, 204) }
  // 선로 위 역사 본체
  const y = 9.2
  RF.add(-3, y - .5, 0, 50, 1, 33); GL.add(-3, y + 3.1, 0, 47.5, 6.2, 30.5); RF.add(-3, y + 6.6, 0, 53, 1, 36.5); RF.add(-3, y + 7.4, 0, 51.5, .7, 35); DK.add(2, y + 7.8, -2, 15, .12, 10); for (const [x, z, w, d] of [[2, 3.2, 15.8, .4], [2, -7.2, 15.8, .4], [-5.7, -2, .4, 10.8], [9.7, -2, .4, 10.8]]) W.add(x, y + 7.95, z, w, .6, d)
  for (let i = 0; i < 7; i++) for (const z of [-15.9, 15.9]) W.add(-3, y + .7 + i * .62 + (i > 3 ? 1.3 : 0), z, 48.5, .16, .5)
  for (let i = 0; i < 7; i++) W.add(21.3, y + .7 + i * .62 + (i > 3 ? 1.3 : 0), 0, .5, .16, 31.5)
  for (let x = -24; x <= 20; x += 11) for (const z of [-13, 13]) if (Math.abs(x) !== 2) W.add(x, y / 2, z, 1, y, 1)
  // 서쪽 출입 홀, 유리 승강기, 경사 계단
  RF.add(-35, 5.4, -4, 15, 10.8, 20); W.add(-35, 11.1, -4, 17, .8, 22); GL.add(-38.5, 5.4, 9.5, 8, 10.6, 7); W.add(-38.5, 11.1, 9.5, 8.8, .7, 8); GL.add(-35, 14, 1, 15, 4.4, 21); RF.add(-35, 16.6, 1, 18, .9, 25); for (let i = 0; i < 5; i++) W.add(-42.8, 12.4 + i * .75, 1, .4, .16, 22)
  for (let i = 0; i < 14; i++) { const t = i / 13; W.add(-41, .8 + t * 8.4, -16.5 - (1 - t) * 14, 4.6, .5, 1.5); W.add(-43.5, 2 + t * 8.4, -16.5 - (1 - t) * 14, .2, 2.8, 1.4); W.add(-38.5, 2 + t * 8.4, -16.5 - (1 - t) * 14, .2, 2.8, 1.4); W.add(-41, 4.2 + t * 8.4, -16.5 - (1 - t) * 14, 5.6, .35, 1.6) }
  W.add(-43, 4.6, -34, 9, .5, 9); for (const [x, z] of [[-46.5, -37], [-46.5, -31], [-39.5, -37], [-39.5, -31]]) W.add(x, 2.4, z, .35, 4.4, .35)
  // 홈페이지 CG의 은색 금속 사선 외관: 비스듬한 유리 계단실 두 개와 서쪽 면의 사선 띠
  for (let i = 0; i < 14; i++) { const t = i / 13, z = 20.5 + (1 - t) * 14; W.add(-41, .8 + t * 8.4, z, 4.6, .5, 1.5); W.add(-41, 4.2 + t * 8.4, z, 5.6, .35, 1.6) }
  for (const k of [-1, 1]) { const zc = k < 0 ? -23.5 : 27.5, rx = k < 0 ? -.54 : .54; RF.add(-41, 9.6, zc, 7.2, .6, 18.5, 0, rx); for (const x of [-44.4, -37.6]) GL.add(x, 7.2, zc, .12, 3.6, 17.6, 0, rx); RF.add(-41, 3.6, zc, 7, .5, 18.5, 0, rx) }
  for (const [z, rx] of [[-9, -.42], [11, .42]]) RF.add(-44.2, 12.2, z, .7, 2.4, 24, 0, rx); RF.add(-44.3, 17.4, 1, .9, 1.6, 27)
  W.add(-43, 4.6, 38, 9, .5, 9); for (const [x, z] of [[-46.5, 41], [-46.5, 35], [-39.5, 41], [-39.5, 35]]) W.add(x, 2.4, z, .35, 4.4, .35)
  // 동쪽 출입 계단
  RF.add(27, 5, 0, 10, 9.6, 14); W.add(27, 10.2, 0, 12, .7, 16)
  // 광장과 정류장
  PV.add(-37.5, .72, 2, 11, .4, 62); for (const z of [22, 27, 32]) DK.add(-42, 3, z, 2.2, .14, 4.6); for (let z = 20; z < 35; z += 3) GL.add(-41.2, 1.9, z, .1, 2, 2.6)
  const LT = new Inst(); for (const x of [-7.1, 14.5]) LT.add(x, 5.66, 0, .45, .1, 196); s.add(LT.mesh(glow(std(0xf4efe2, .6), 0xffe9c0, 2.6), false))
  s.add(W.mesh(M.white), DK.mesh(M.dark), GL.mesh(sGL), RF.mesh(sRF), PV.mesh(sPV), WD.mesh(sWD))
  // 광장 나무와 화단
  const tg = new T.IcosahedronGeometry(1, 2), tm2 = std(0x6d9a48, 1), bed = new Inst(); for (const [x, z] of [[-39, -24], [-39, -15], [-36, 30], [-35, 12], [-39, 8], [-36, -6]]) { const m = new T.Mesh(tg, tm2); m.scale.set(2.1, 2.6, 2.1); m.position.set(x, 5.2, z); m.castShadow = true; const k = new T.Mesh(geo, M.wood); k.scale.set(.35, 3, .35); k.position.set(x, 2.2, z); s.add(m, k); bed.add(x, 1.1, z, 3.4, .5, 3.4) } s.add(bed.mesh(M.grass))
  // 역 이름
  const name = canvas(1024, 256, (c) => { c.fillStyle = '#1b55c2'; c.textAlign = 'center'; c.font = '900 150px Pretendard, "Noto Sans KR", sans-serif'; c.fillText('부성역', 512, 150); c.font = '600 46px Arial'; c.fillText('Buseong Station', 512, 218) })
  const nm = new T.Mesh(new T.PlaneGeometry(17, 4.25), new T.MeshBasicMaterial({ map: tex(name, true, false), transparent: true })); nm.position.set(-42.62, 7.4, -4); nm.rotation.y = -Math.PI / 2; s.add(nm); const nm2 = nm.clone(); nm2.position.set(-3, y + 4.3, 16.3); nm2.rotation.y = 0; nm2.scale.set(.8, .8, .8); s.add(nm2)
  // 전동차: 4칸짜리 미래형 열차 두 편성이 상행·하행으로 천천히 들어와 섰다가 천천히 나간다 (moveTrains가 움직임)
  // 옆면: 흰 차체, 검은 창 띠, 출입문 2개, 파란 허리띠와 짙은 남색 하부
  const tr = tex(canvas(1024, 160, (c) => { const q = c.createLinearGradient(0, 0, 0, 160); q.addColorStop(0, '#1a2a4a'); q.addColorStop(.2, '#1a2a4a'); q.addColorStop(.56, '#c3cad2'); q.addColorStop(1, '#aab3bd'); c.fillStyle = q; c.fillRect(0, 0, 1024, 160); c.fillStyle = '#16233f'; c.fillRect(0, 0, 1024, 34); c.fillStyle = '#0b1118'; c.fillRect(0, 34, 1024, 50); c.fillStyle = '#b9c1ca'; c.fillRect(0, 84, 1024, 14); c.fillStyle = '#243240'; for (let i = 0; i < 9; i++) c.fillRect(22 + i * 112, 40, 92, 38); c.fillStyle = '#c5ccd4'; c.fillRect(0, 84, 1024, 64); c.fillStyle = '#1668d8'; c.fillRect(0, 100, 1024, 12); c.fillStyle = '#20262d'; c.fillRect(0, 146, 1024, 14); for (const x of [250, 774]) { c.fillStyle = '#c9d0d7'; c.fillRect(x - 46, 26, 92, 112); c.strokeStyle = '#6f7a85'; c.lineWidth = 3; c.strokeRect(x - 46, 26, 92, 112); c.beginPath(); c.moveTo(x, 26); c.lineTo(x, 138); c.stroke(); c.fillStyle = '#16202a'; c.fillRect(x - 36, 40, 30, 40); c.fillRect(x + 6, 40, 30, 40) } c.fillStyle = '#ffb000'; c.fillRect(0, 96, 1024, 2) }), true, false)
  const trL = tex(canvas(1024, 160, (c) => { c.fillStyle = '#000'; c.fillRect(0, 0, 1024, 160); c.fillStyle = '#fff'; for (let i = 0; i < 9; i++) c.fillRect(22 + i * 112, 40, 92, 38); for (const x of [250, 774]) { c.fillStyle = '#000'; c.fillRect(x - 46, 26, 92, 112); c.fillStyle = '#fff'; c.fillRect(x - 36, 40, 30, 40); c.fillRect(x + 6, 40, 30, 40) } }), false, false)
  const tm = glow(new T.MeshStandardMaterial({ map: tr, emissiveMap: trL, roughness: .25, metalness: .5, envMapIntensity: 1.5 }), 0xffe2b0, 1.5), top = std(0x2a3550, .45), white = std(0x1a2a4a, .2, { metalness: .45, envMapIntensity: 1.6 }), navy = std(0x14233f, .4), silver = std(0xc3cad2, .25, { metalness: .6 }), visor = std(0x0b1016, .08, { envMapIntensity: 1.8 }), lampM = new T.MeshBasicMaterial({ color: 0xfff3c8, toneMapped: false }), tailM = new T.MeshBasicMaterial({ color: 0xff3b2f, toneMapped: false })
  const beamM = new T.MeshBasicMaterial({ map: tex(canvas(32, 128, (c) => { const q = c.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, 'rgba(255,240,200,0)'); q.addColorStop(1, 'rgba(255,240,200,1)'); c.fillStyle = q; c.fillRect(0, 0, 32, 128) }), true, false), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })
  const CARS = 4, CL = 20.6, BL = 19.6, BW = 3.1, BH = 3.5, cg = new T.BoxGeometry(BW, BH, BL), hg = new T.BoxGeometry(BW, BH, BL - 6.2)
  // 날렵한 앞머리: 옆모습(길이 z, 높이 y)을 폭만큼 밀어 만든 쐐기
  const prof = new T.Shape([[0, -1.75], [5.2, -1.75], [6.2, -1.2], [5.6, -.35], [3.3, 1.05], [1.3, 1.62], [0, 1.75]].map(([z, y]) => new T.Vector2(z, y))), ng = new T.ExtrudeGeometry(prof, { depth: BW, bevelEnabled: false }); ng.translate(0, 0, -BW / 2); ng.rotateY(-Math.PI / 2)
  const len = rail.getLength(), stU = (() => { let m = 1e9, u0 = 0; for (let i = 0; i <= 400; i++) { const q = rail.getPointAt(i / 400), d = (q.x - STATION.x) ** 2 + (q.z - STATION.z) ** 2; if (d < m) { m = d; u0 = i / 400 } } return u0 })()
  // 팀장님 말씀(12/26 밤)으로 열차는 화면에서 뺌. 다시 넣으려면 SHOW_TRAIN을 true로
  for (const dir of SHOW_TRAIN ? [1, -1] : []) {
    const cars = []
    for (let i = 0; i < CARS; i++) {
      const c = new T.Group(), end = i === 0 ? 1 : i === CARS - 1 ? -1 : 0, m = new T.Mesh(end ? hg : cg, [tm, tm, top, navy, navy, navy]); m.position.z = end ? -end * 3.1 : 0; c.add(m)
      const eq = new T.Mesh(geo, top); eq.scale.set(1.9, .32, 6.5); eq.position.set(0, BH / 2 + .16, end ? -end * 3 : 0); c.add(eq)
      if (end) {
        const n = new T.Mesh(ng, white); n.rotation.y = end > 0 ? 0 : Math.PI; n.position.set(0, 0, end * (BL / 2 - 6.2)); c.add(n)
        const v = new T.Mesh(new T.PlaneGeometry(2.5, 3.1), visor); v.rotation.set(-1.02 * 1, end > 0 ? 0 : Math.PI, 0, 'YXZ'); v.position.set(0, .62, end * (BL / 2 - 6.2 + 3.42)); c.add(v)
        const sk = new T.Mesh(geo, silver); sk.scale.set(BW + .06, .34, 5.5); sk.position.set(0, -.55, end * (BL / 2 - 3.4)); c.add(sk)
        for (const x of [-.95, .95]) { const l = new T.Mesh(geo, i === 0 ? lampM : tailM); l.scale.set(.62, .13, .2); l.position.set(x, -.72, end * (BL / 2 - .42)); c.add(l) }
        if (i === 0) { const bm = new T.Mesh(new T.PlaneGeometry(5, 26), beamM); bm.rotation.x = -Math.PI / 2; bm.position.set(0, -2.1, 24); bm.userData.k = .55; nightOnly.push(bm); c.add(bm) }
      }
      g.add(c); cars.push(c)
    }
    TRAINS.push({ dir, cars, off: dir * 6.4, ph: dir > 0 ? 0 : 23 })
  }
  if (SHOW_TRAIN) TR.rail = rail; TR.len = len; TR.u = stU; TR.y = GY + 2.55; moveTrains(8)
  // 버스, 택시, 승용차
  const car = (x, z, w, h, d, col) => { const m = new T.Mesh(geo, std(col, .35)); m.scale.set(w, h, d); m.position.set(x, .9 + h / 2, z); m.castShadow = true; s.add(m); const t = new T.Mesh(geo, M.dark); t.scale.set(w * .9, h * .55, d * (d > 7 ? .96 : .5)); t.position.set(x, .9 + h * (d > 7 ? .68 : 1.2), z); s.add(t) }
  // 과선교
  const B = D.bridge.map(([x, z], i) => [x, z, [9.6, 10.2, 10.4, 10.4][i]]); B.push([310, 250.5, 9.6], [390, 239.7, 6], [440, 233, 2.6], [470, 229.3, 1.4]); const bc = CR(B)
  g.add(ribbon(bc, 27, std(0x4d5054, .95), 0, null, 60)); { const up = CR(B.map(q => [q[0], q[1], q[2] + .06])); for (const o of [-1, 1]) { g.add(ribbon(up, 2, std(0x987b78, .95), o * 10.4, null, 60)); g.add(ribbon(up, 2.1, std(0x858487, .95), o * 12.45, null, 60)) } } for (const o of [-13.6, 13.6]) { for (let i = 0; i < 44; i++) { const p = bc.getPointAt((i + .5) / 44), t = bc.getTangentAt((i + .5) / 44), m = new T.Mesh(geo, M.pave); m.scale.set(.5, 2.4, bc.getLength() / 44 + .3); m.position.set(p.x - t.z * o, p.y - .3, p.z + t.x * o); m.rotation.y = Math.atan2(t.x, t.z); m.castShadow = true; g.add(m) } }
  for (const o of [-5.93, -2.97, 0, 2.97, 5.93]) g.add(ribbon(CR(B.map(q => [q[0], q[1], q[2] + .08])), o ? .18 : .3, std(o ? 0xcdcecf : 0xa8975a, .9), o, null, 60))
  { // 과선교 오르막: 배치도 큰길(본선)에서 다리 높이까지 올라가는 경사로와 옆 옹벽. 측도는 바닥 그림 그대로 옆으로 지나간다
    const g0 = (x, z) => Math.max(ground(x, z), 1.9) + .35, RPT = [[60, 301.6, 0], [78, 296.4, .12], [100, 289.6, .5], [124, 281.6, .88], [142, 275.7, 1]].map(([x, z, e]) => [x, z, g0(x, z) + Math.max(0, 9.5 - g0(x, z)) * e]), rc = CR(RPT), up2 = CR(RPT.map(q => [q[0], q[1], q[2] + .07])), am = std(0x4d5054, .95)
    g.add(ribbon(rc, 19.4, am, 0, null, 40)); for (const o of [-5.7, -2.9, 0, 2.9, 5.7]) g.add(ribbon(up2, o ? .18 : .3, std(o ? 0xcdcecf : 0xa8975a, .9), o, null, 40))
    for (const o of [-9.9, 9.9]) for (let i = 0; i < 36; i++) { const p = rc.getPointAt((i + .5) / 36), t = rc.getTangentAt((i + .5) / 36), x = p.x - t.z * o, z = p.z + t.x * o, y0 = g0(x, z) - .8, h = p.y + .9 - y0, m = new T.Mesh(geo, M.pave); m.scale.set(.5, h, rc.getLength() / 36 + .3); m.position.set(x, y0 + h / 2, z); m.rotation.y = Math.atan2(t.x, t.z); m.castShadow = true; g.add(m) } }
  // 과선교와 이어지는 큰 도로에만 차가 다닌다 (moveTrains가 움직임)
  TR.bc = bc
  for (const t of [.2, .33, .47, .6, .74]) for (const o of [-8, 8]) { const p = bc.getPointAt(t), q = bc.getTangentAt(t), m = new T.Mesh(new T.CylinderGeometry(1, 1, 10, 12), M.pave); m.position.set(p.x - q.z * o, p.y - 5.6, p.z + q.x * o); m.castShadow = true; g.add(m) }
  return g
}

/* ---------- 도로: 공식 배치도(3·4단지 주변, 도로 폭 표기)와 전체 조경도(1·2·5·6단지 주변), 지도(업성수변로)에서 딴 중심선 ---------- */
// [이름, 차로 수, 차도 폭(m), 중심선]. 인도는 양쪽 3m
export const ROADS = [
  ['업성수변로', 8, 29, [[-472.7, -330], [-444, -290], [-416, -250], [-387.3, -210], [-361.3, -170], [-351, -150], [-344.7, -130], [-342, -100], [-339.9, -60], [-352.9, -20], [-371.3, 20], [-386.4, 60], [-402.8, 100], [-420.0, 140], [-437.6, 180], [-454.7, 220], [-470.8, 260], [-485.0, 300], [-496.8, 340], [-505.7, 380], [-511.6, 420], [-514.7, 460], [-515.6, 500], [-515.6, 525], [-516, 566], [-516, 600], [-516, 640], [-516, 720], [-516, 800], [-516, 900], [-516, 1000], [-516, 1068]]],
  ['북쪽 26m 도로', 6, 19.5, [[-345, -103], [-297, -104.8], [-259.7, -109.5], [-227.8, -113.4], [-195.2, -117.1], [-162, -120.4], [-129, -123.8], [-28, -134.7], [8, -137.3], [111, -141.4], [125.6, -143]]],
  ['4·5단지 사이 20m 도로', 4, 13, [[-112.8, -127], [-112.8, 0], [-112.8, 128], [-120, 160], [-134, 205], [-143, 250], [-145, 312], [-141, 350], [-136.5, 382], [-128, 404], [-125, 413]]],
  ['5단지 남쪽 13.5m 도로', 2, 8, [[-411, 97], [-383.4, 98.2], [-349.9, 104.5], [-316.3, 109.3], [-278.1, 117.3], [-235.5, 130.1], [-200.4, 134.9], [-166.8, 135.7], [-136.7, 135.2], [-112.8, 131]]],
  ['3·4단지 사이 도로', 4, 13, [[-112.8, 128.2], [-40, 119.5], [22.5, 110], [110.8, 97], [160, 93]]],
  ['부성역 앞 24.5m 도로', 4, 18.4, [[117.5, -190], [124.1, -143], [130.2, -100], [137.3, -50], [145, 0], [152.9, 50], [160, 93], [167, 125], [171.2, 150], [178.8, 200], [186.4, 250], [188.5, 262]]],
  ['4단지 동쪽 11m 도로', 2, 7, [[139, -16], [110, -18], [99, -8], [98, 40], [101, 96]]],
  ['3단지 동쪽 11m 도로', 2, 7, [[113, 98], [117, 130], [120, 170], [130, 190], [179, 192]]],
  ['남쪽 30m 도로', 8, 26, [[-830, 541], [-650, 541], [-524, 541], [-476.0, 541.5], [-410.8, 534.0], [-365.3, 523.5], [-330.9, 514.1], [-296.7, 503.1], [-263.1, 489.4], [-236.3, 472.7], [-200, 450], [-148.5, 426.6], [-110.5, 404.6], [-53.5, 364.6], [-2, 326.7], [50, 304], [98, 292], [134.2, 278.2]]],
  ['하나로마트 남쪽 16.5m 도로', 2, 9, [[-450, 171.6], [-385.5, 185.2], [-302.4, 202.7], [-276, 207.7]]],
  ['6단지 동쪽 16.5m 도로', 2, 9, [[-275, 112], [-275.6, 153.7], [-277, 187], [-275.9, 220.5], [-274.5, 254.3], [-274.6, 288.1], [-276.5, 322], [-276.6, 356.2], [-276.5, 392]]],
  ['유치원 남쪽 도로', 2, 8, [[-276.5, 322], [-230.2, 321.8], [-197.7, 322.5], [-168.5, 322.1], [-146, 316]]],
  ['1단지 동쪽 도로', 4, 13, [[-111.5, 405], [-112, 450], [-111, 600], [-111, 690], [-111, 729]]],
  ['1단지 남쪽 15.5m 도로', 2, 9, [[-452, 729], [-300, 729], [-200, 729], [-111, 729]]],
  ['1단지 서쪽 15.5m 도로', 2, 9, [[-452, 729], [-452, 640], [-451, 575], [-450, 536]]],
  // 1·2단지 남쪽·서쪽 길: 자리는 네이버 지도(src/naver2.png, 동 15곳으로 맞춘 좌표)에서 읽음. 팀장님 확대 캡처 2장과 같은 길, 차선은 공식 전체 조감도
  ['1단지 동쪽 도로 남쪽', 2, 9, [[-111, 729], [-108, 760], [-97, 840], [-83, 900], [-73, 1000], [-63, 1050], [-60, 1068]]],
  ['업성수변로 서쪽 길', 2, 9, [[-830, 798], [-700, 798], [-524, 798]]],
  ['삼성대로', 6, 24, [[-830, 1069], [-700, 1069], [-511, 1070], [-250, 1071], [-60, 1072], [150, 1071], [284, 1066]]],
  ['2단지 남쪽 도로', 2, 9, [[-110, 590], [-49, 593], [17, 595.5], [80, 609], [122, 616], [175, 606], [238, 589.5], [275, 580]]],
  // 과선교를 넘어 부성역 남쪽을 지나 국도 1호선까지 (지도에서 딴 길, 동쪽으로 갈수록 오차가 커진다)
  ['2단지 동쪽 25m 도로', 4, 13, [[189, 262], [196, 285], [208, 318], [221, 364], [236, 418], [251, 470], [264, 520], [274, 568], [280, 640], [291, 700], [307, 800], [322, 900], [337, 1000], [346, 1060]]],
  ['삼성대로 철길 밑', 6, 22, [[284, 1066], [400, 1067]]],
  ['과선교 동쪽 도로', 6, 18.4, [[470, 229.3], [530, 223], [590, 210.5], [650, 194.2], [710, 173.2], [770, 143.3], [830, 113.5], [890, 86.2], [940, 71], [998, 57]]],
  ['국도 1호선', 6, 21, [[645, 1075], [671, 976], [711, 844], [744, 752], [790, 673], [856, 580], [916, 481], [942, 396], [963, 252], [998, 57], [1004, -114], [998, -215], [991, -353], [957, -505], [922, -637]]],
]
// 학교 자리(바닥 포장 범위 x0,x1,z0,z1): 먼 건물 상자를 비운다
const SCH = [[-640, 150, -770, -150], [240, 1040, -510, 292], [-270, 290, 600, 1125], [285, 650, 275, 1125]]
const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz) }
// 천안부성 한라비발디(철길 동쪽 기존 아파트): 카카오맵 동 자리, 층수와 방향은 어림
const HALLA = [] // 팀장님 지시(12/27): 한라비발디는 건물도 이름도 넣지 않음
// 주출입구: c 도로 쪽 입구 중심, n 단지 안쪽 방향, huts 경비실·셔틀스테이션 [x, z, 가로, 세로], wall 글자벽 [x, z, 비틀림]
export const MAIN = [{ k: 4, c: [19.5, 99.6], n: [0, -1], out: 4.2, huts: [[33, 87, 9, 4.2]], wall: [7.5, 92, .22] }, { k: 3, c: [20.5, 119.6], n: [0, 1], out: 3.4, huts: [[5, 130, 6, 4], [37, 127.5, 8, 4]], wall: [8.5, 123, .2] }]
const cleared = (x, z, pad) => SCH.some(([a, b, c, d]) => x > a - pad && x < b + pad && z > c - pad && z < d + pad) || [[239, 251], [310, 250.5], [390, 239.7], [470, 229.3]].some((p, i, a) => i && segD(x, z, a[i - 1], p) < 20 + pad) || ROADS.slice(-2).some(r => r[3].some((p, i) => i && segD(x, z, r[3][i - 1], p) < r[2] / 2 + 6 + pad))
const RD = [] // 촘촘히 나눈 중심선 (1m 간격): 차가 따라 달린다
// 공식 3·4단지 배치도가 바닥에 깔린 범위: 여기서는 따로 만든 도로를 그리지 않고 배치도의 도로·차선·횡단보도 그림을 그대로 보여 준다(팀장님: 공식 자료 1순위, "배치도 보고 그대로")
export const PLANP = [[-128, -152], [146, -152], [150, -51], [236, -51], [236, 262], [150, 290], [100, 309], [52, 320], [0, 342], [-50, 380], [-108, 420], [-128, 418], [-150, 385], [-158, 320], [-156, 250], [-146, 205], [-132, 160], [-128, 128]]
// 공식 5·6단지 배치도가 바닥에 깔린 범위(같은 이유로 3D 도로를 그리지 않는다)
export const PLANQ = [[-361.0, -141.7], [-361.0, -129.7], [-360.5, -99.3], [-358.2, -62.5], [-370.4, -25.9], [-384.2, 13.7], [-399.1, 53.2], [-415.4, 92.8], [-432.5, 132.6], [-450.1, 172.6], [-467.3, 212.9], [-483.6, 253.4], [-498.1, 294.3], [-510.2, 335.4], [-519.4, 376.6], [-525.5, 417.9], [-528.7, 459.1], [-529.6, 499.7], [-529.6, 525.0], [-531.6, 566], [-500, 566], [-474.9, 559.0], [-408.0, 551.3], [-361.1, 540.5], [-325.9, 530.9], [-290.7, 519.5], [-255.2, 505.0], [-227.0, 487.6], [-200, 468], [-150, 442], [-128, 418], [-150, 385], [-158, 320], [-156, 250], [-146, 205], [-132, 160], [-128, 128], [-128, -141.7], [-162, -133.9], [-195.2, -130.6], [-227.8, -126.9], [-259.7, -123.0], [-297, -118.3], [-322, -118], [-322, -141.7]]
// 바닥 그림(mid.jpg)에 직접 그려 둔 곳: 6단지 남쪽 큰길의 빈 구간(GAP 중심선)과 어린이공원 아래 네거리(JN). 여기서는 3D 도로 면을 겹쳐 그리지 않는다
// 차가 드나드는 입구: 이 자리의 인도·자전거길은 끊고 차도로 잇는다 [x, z, 반지름]
const OPEN = [[18.3, 103, 8.2], [20.5, 117, 9], [-103, -1.5, 13], [-133, 317.5, 13], [229.3, 417.2, 9.4, 1], [178.6, 600.5, 9], [-530, 369, 7], [-283, 330, 8], [-345, 199, 8], [-120, 593, 9], [-121, 0, 9], [-262, 116, 9]]
const XW = [[6, 112.5], [35.5, 108], [231.6, 402.5], [240.2, 432.5]] // 공식 배치도: 3·4단지 주출입구 양옆 큰길 횡단보도
const JX = [[-119, 406], [-518, 541], [998, 57]]
const GAP = [[-276, 495], [-263.1, 489.4], [-236.3, 472.7], [-200, 450], [-150, 424], [-124, 409]], JN = [[-148, 384], [-127, 384], [-127, 388], [-107, 413], [-105, 418], [-105, 428], [-119, 428], [-119, 416.5], [-128, 421.2], [-148, 412.4]]
function roads() {
  const yG = (x, z) => Math.max(ground(x, z), 1.9) + .3
  const g = new T.Group(), SW = 3, buf = {}, put = (m, a, b, c, d) => { const mx = (a[0] + d[0]) / 2, mz = (a[2] + d[2]) / 2; const q = buf[m] ??= { p: [], i: [] }, k = q.p.length / 3; q.p.push(...a, ...b, ...c, ...d); q.i.push(k, k + 2, k + 1, k + 1, k + 2, k + 3) }
  for (const [name, lanes, cw, pts] of ROADS) {
    const c = new T.CatmullRomCurve3(pts.map(([x, z]) => V(x, 0, z)), false, 'centripetal'), L = c.getLength(), n = Math.round(L), sp = c.getSpacedPoints(n), P = []
    for (let i = 0; i <= n; i++) { const a = sp[Math.max(0, i - 1)], b = sp[Math.min(n, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; P.push({ x: sp[i].x, z: sp[i].z, tx: (b.x - a.x) / l, tz: (b.z - a.z) / l }) }
    let bx0 = 1e9, bx1 = -1e9, bz0 = 1e9, bz1 = -1e9; for (const p of P) { if (p.x < bx0) bx0 = p.x; if (p.x > bx1) bx1 = p.x; if (p.z < bz0) bz0 = p.z; if (p.z > bz1) bz1 = p.z }
    RD.push({ name, lanes, cw, P, L, step: L / n, B: [bx0, bx1, bz0, bz1] }) // B: 길이 놓인 범위(멀리 떨어진 길끼리는 점 하나하나 견주지 않게, 결과는 같다)
  }
  const yOf = (x, z) => Math.max(ground(x, z), 1.9) + .3
  const up = RD.find(r => r.name === '남쪽 30m 도로'), un = up.P.length - 1
  // 다른 도로와 만나는 구간(교차로)은 인도와 차선을 끊는다
  for (const r of RD) for (const p of r.P) {
    p.y = Math.max(...[-1, -.5, 0, .5, 1].map(k => yOf(p.x - p.tz * k * (r.cw / 2 + 4.4), p.z + p.tx * k * (r.cw / 2 + 4.4)))) + (p.x > -96 && p.x < 290 && p.z > 560 ? 1 : p.z < -110 ? .95 : 0); p.cut = false; // 남쪽 바닥 덮개(높이 +.9) 위로 if (r === up) { const k = Math.max(0, 1 - (un - r.P.indexOf(p)) / 80), e = k * k * (3 - 2 * k); p.y += (9.7 - p.y) * e }
    for (const o of RD) if (o !== r) { const l1 = o.cw / 2 + SW + 1, lim = l1 ** 2; if (p.x < o.B[0] - l1 || p.x > o.B[1] + l1 || p.z < o.B[2] - l1 || p.z > o.B[3] + l1) continue; for (let j = 0; j < o.P.length; j += 2) { const q = o.P[j]; if ((q.x - p.x) ** 2 + (q.z - p.z) ** 2 < lim) { p.cut = true; break } } if (p.cut) break }
  }
  // 네거리: 만나는 길들의 실제 가장자리에서 모서리 곡선을 만들어 차도·자전거길·인도를 한 외곽선으로 잇는다
  const HUBS = []
  { // 길이 만나는 자리를 모두 찾는다(중심선이 4m 안으로 가까워지는 곳), 가까운 것끼리는 하나로
    for (let i = 0; i < RD.length; i++) for (let j = i + 1; j < RD.length; j++) { const A = RD[i].P, B = RD[j].P, Ba = RD[i].B, Bb = RD[j].B; if (Ba[0] > Bb[1] + 4 || Bb[0] > Ba[1] + 4 || Ba[2] > Bb[3] + 4 || Bb[2] > Ba[3] + 4) continue; let best = 16, bx = 0, bz = 0; for (let a = 0; a < A.length; a += 3) for (let b = 0; b < B.length; b += 3) { const d = (A[a].x - B[b].x) ** 2 + (A[a].z - B[b].z) ** 2; if (d < best) { best = d; bx = (A[a].x + B[b].x) / 2; bz = (A[a].z + B[b].z) / 2 } else if (d > 40000) b += 60 } if (best < 16 && !JX.some(([x, z]) => (x - bx) ** 2 + (z - bz) ** 2 < 1600)) JX.push([bx, bz]) }
  }
  for (const [cx, cz] of JX) {
    const arms = []
    for (const r of RD) { let im = -1, dm = 196; r.P.forEach((p, i) => { const d = (p.x - cx) ** 2 + (p.z - cz) ** 2; if (d < dm) { dm = d; im = i } }); if (im < 0) continue; const n = r.P.length - 1; for (const sg of [-1, 1]) if (sg < 0 ? im > 14 : im < n - 14) { const q = r.P[Math.max(0, Math.min(n, im + sg * 22))]; arms.push({ r, i0: im, sg, n, ang: Math.atan2(q.z - cz, q.x - cx), hw: r.cw / 2 + .2, sw: r.lanes >= 4 ? 4.2 : 2.6, big: r.lanes >= 4 }) } }
    if (arms.length < 3) continue
    arms.sort((a, b) => a.ang - b.ang)
    arms.forEach((a, k) => { let m = 9; for (const b of [arms[(k + 1) % arms.length], arms[(k + arms.length - 1) % arms.length]]) { const th = b.ang - a.ang, sn = Math.abs(Math.sin(th)); if (sn > .35) m = Math.max(m, (b.hw + b.sw) / sn + (a.hw + a.sw) * Math.max(0, Math.cos(th)) / sn + 3.5) } m = Math.min(m, 46)
      a.im = Math.max(1, Math.min(a.n - 1, a.i0 + a.sg * Math.round(m / a.r.step))); const P = a.r.P, p = P[a.im]; a.M = [p.x, p.z]; a.u = [p.tx * a.sg, p.tz * a.sg]
      for (let i = a.i0; i !== a.im; i += a.sg) P[i].cut = true; for (let i = a.im, c = 0; c < 45 && i > 0 && i < a.n; i += a.sg, c++) P[i].cut = false })
    HUBS.push({ c: [cx, cz], arms })
  }
  for (const r of RD) {
    const { P, cw, lanes } = r, n = P.length - 1, at = (i, o, dy) => { const p = P[i]; return [p.x - p.tz * o, p.y + dy, p.z + p.tx * o] }
    const strip = (m, i0, i1, o0, o1, dy) => { for (let i = i0; i < i1; i++) put(m, at(i, o0, dy), at(i, o1, dy), at(i + 1, o0, dy), at(i + 1, o1, dy)) }
    strip('asph', 0, n, -cw / 2 - .2, cw / 2 + .2, 0)
    // 교차로까지 남은 거리
    const gap = new Array(n + 1).fill(99); let d = 99; for (let i = 0; i <= n; i++) { d = P[i].cut ? 0 : d + 1; gap[i] = d } d = 99; for (let i = n; i >= 0; i--) { d = P[i].cut ? 0 : d + 1; gap[i] = Math.min(gap[i], d) }
    const dep = (i, s, D) => { const p = P[i]; let best = 0; for (const [x, z, r, sq] of OPEN) { const dx = x - p.x, dz = z - p.z, al = Math.abs(dx * p.tx + dz * p.tz), la = (dx * -p.tz + dz * p.tx) * s; if (la < -3 || la > cw / 2 + 14 || al > r) continue; const e = sq ? -1 : al - (r - 3.5); best = Math.max(best, e <= 0 ? 99 : D * (1 - Math.sqrt(1 - (1 - e / 3.5) ** 2))) } return best }
    for (let i = 0; i < n; i++) {
      if (P[i].cut || P[i + 1].cut) continue
      for (const s of [-1, 1]) { const big = lanes >= 4, e0 = cw / 2 + .2, D = big ? 4.2 : 2.6, m0 = e0 + (big ? 2 : 0), b0 = e0 + D, k0 = e0 + Math.min(D, dep(i, s, D)), k1 = e0 + Math.min(D, dep(i + 1, s, D)) // k: 입구에서 차도가 인도 안으로 둥글게 파고든 깊이
        const band = (mt, lo, hi, dy) => { const a0 = Math.max(lo, Math.min(hi, k0)), a1 = Math.max(lo, Math.min(hi, k1)); if (hi - a0 < .01 && hi - a1 < .01) return; put(mt, at(i, s * a0, dy), at(i, s * hi, dy), at(i + 1, s * a1, dy), at(i + 1, s * hi, dy)) }
        if (big) band('bike', e0, m0, .16); band('walk', m0, b0, .16)
        if (k0 > e0 || k1 > e0) put('asph', at(i, s * e0, .02), at(i, s * k0, .02), at(i + 1, s * e0, .02), at(i + 1, s * k1, .02))
        if (k0 < b0 - .01 || k1 < b0 - .01) put('curb', at(i, s * (k0 - .25), .17), at(i, s * k0, .17), at(i + 1, s * (k1 - .25), .17), at(i + 1, s * k1, .17)) }
      if (XW.some(([x, z]) => (P[i].x - x) ** 2 + (P[i].z - z) ** 2 < 4.5)) { for (let o = -cw / 2 + .6; o < cw / 2 - .9; o += 1.1) put('white', at(i, o, .04), at(i, o + .55, .04), at(i + 1, o, .04), at(i + 1, o + .55, .04)); continue }
      const g0 = Math.min(gap[i], gap[i + 1])
      if (g0 >= 2 && g0 <= 5) { for (let o = -cw / 2 + .6; o < cw / 2 - .9; o += 1.1) put('white', at(i, o, .04), at(i, o + .55, .04), at(i + 1, o, .04), at(i + 1, o + .55, .04)); continue } // 횡단보도
      if (g0 === 7) { put('white', at(i, -cw / 2 + .3, .04), at(i, cw / 2 - .3, .04), at(i + 1, -cw / 2 + .3, .04), at(i + 1, cw / 2 - .3, .04)); continue } // 정지선
      if (g0 < 7) continue
      if (r.name === '업성수변로' && P[i].z > -95 && P[i].z < 535 && g0 > 12) { put('green', at(i, -1, .2), at(i, 1, .2), at(i + 1, -1, .2), at(i + 1, 1, .2)); for (const o of [-1.15, 1]) put('curb', at(i, o, .22), at(i, o + .15, .22), at(i + 1, o, .22), at(i + 1, o + .15, .22)) } else
      if (r.name === '3·4단지 사이 도로' && P[i].x > -42 && P[i].x < -3) { const w = x => Math.min(1.6, Math.max(0, (x + 42) / 14 * 1.6)), w0 = w(P[i].x), w1 = w(P[i + 1].x), ln = (m, o0, o1) => put(m, at(i, o0 - .07, .04), at(i, o0 + .07, .04), at(i + 1, o1 - .07, .04), at(i + 1, o1 + .07, .04))
        if (P[i].x < -16) { ln('yellow', -w0, -w1); ln('yellow', w0, w1); if (i % 2 === 0 && w0 > .3) put('yellow', at(i, -w0, .04), at(i, -w0 + .0, .04), at(i + 1, w1, .04), at(i, -w0, .04)), put('yellow', at(i, -w0, .04), at(i + 1, w1, .04), at(i, -w0 + .25, .04), at(i + 1, w1 + .0, .04)) } // 빗금 안전지대
        else { ln('yellow', -1.6, -1.6); ln('white', 1.6, 1.6) } // 좌회전 차로(가운데)
      } else
      for (const o of lanes > 2 ? [-.22, .1] : [-.06]) put('yellow', at(i, o, .04), at(i, o + .12, .04), at(i + 1, o, .04), at(i + 1, o + .12, .04)) // 중앙선
      for (const s of [-1, 1]) put('white', at(i, s * (cw / 2 - .3) - .06, .04), at(i, s * (cw / 2 - .3) + .06, .04), at(i + 1, s * (cw / 2 - .3) - .06, .04), at(i + 1, s * (cw / 2 - .3) + .06, .04))
      if (i % 8 < 3) { const lw = (cw - .6) / lanes; for (let k = 1; k < lanes; k++) if (k !== lanes / 2) { const o = -cw / 2 + .3 + k * lw; put('white', at(i, o - .06, .04), at(i, o + .06, .04), at(i + 1, o - .06, .04), at(i + 1, o + .06, .04)) } }
    }
  }
  { // 2단지 주출입구·부출입구 바닥: 도로 가장자리에서 문주 밑을 지나 회차로(배치도 자리)까지 같은 차도로 새로 그림. 차선·화살표·횡단보도 포함
    let y = PADY[2] + .07; const e = z => 236 + (z - 418) * .283 - 6.6, Q = (m, a, b, c, d, dy = 0) => put(m, [a[0], y + dy, a[1]], [b[0], y + dy, b[1]], [c[0], y + dy, c[1]], [d[0], y + dy, d[1]])
    const arrow = (x, z, ux, uz) => { const vx = -uz, vz = ux, P = (t, o) => [x + ux * t + vx * o, z + uz * t + vz * o]; Q('white', P(-2, -.16), P(-2, .16), P(.6, -.16), P(.6, .16), .04); Q('white', P(.6, -.6), P(.6, .6), P(2, 0), P(2, 0), .04) }
    const zN = 408.2, zS = 426.2; put('asph', [206.6, y, zN], [206, y, zS], [e(zN) + .3, y - .08, zN], [e(zS) + .3, y - .08, zS]); Q('asph', [196.5, 413.6], [198.5, 427.5], [206.6, zN + .8], [206, zS - 1])
    { // 모서리: 도로 인도가 진입로 옆 인도로 둥글게 이어진다(차도 쪽은 곡선으로 파냄)
      const u = [.272, .962], rho = 3.6
      for (const [zs, sg] of [[zN, -1], [zS, 1]]) { const K = [e(zs), zs], d1 = [u[0] * sg, u[1] * sg], d2 = [-1, 0], cs = d1[0] * d2[0] + d1[1] * d2[1], th = Math.acos(cs), t = rho / Math.tan(th / 2), P1 = [K[0] + d1[0] * t, K[1] + d1[1] * t], P2 = [K[0] + d2[0] * t, K[1] + d2[1] * t], bl = Math.hypot(d1[0] + d2[0], d1[1] + d2[1]), Cc = [K[0] + (d1[0] + d2[0]) / bl * rho / Math.sin(th / 2), K[1] + (d1[1] + d2[1]) / bl * rho / Math.sin(th / 2)], a1 = Math.atan2(P1[1] - Cc[1], P1[0] - Cc[0]); let a2 = Math.atan2(P2[1] - Cc[1], P2[0] - Cc[0]); if (a2 - a1 > Math.PI) a2 -= 2 * Math.PI; if (a1 - a2 > Math.PI) a2 += 2 * Math.PI
        const arc = []; for (let k = 0; k <= 10; k++) { const a = a1 + (a2 - a1) * k / 10; arc.push([Cc[0] + Math.cos(a) * rho, Cc[1] + Math.sin(a) * rho]) }
        for (let k = 0; k < 10; k++) { Q('asph', K, arc[k], K, arc[k + 1], .12); const o = q => [Cc[0] + (q[0] - Cc[0]) * (1 - .3 / rho), Cc[1] + (q[1] - Cc[1]) * (1 - .3 / rho)]; Q('curb', arc[k], o(arc[k]), arc[k + 1], o(arc[k + 1]), .14) }
        Q('walk', [P2[0], zs], [P2[0], zs + sg * 2.6], [207.2, zs], [207.2, zs + sg * 2.6], .1) }
    }
    { // 회차로에서 남쪽 길(배치도의 셔틀스테이션·상가 주차장 쪽)과 지하2층 주차장 입구 쪽으로 열린 길. 선형은 배치도 그림을 따라 어림
      const strip = (L, hw) => { const sd = L.map((q, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] }), E = (i, o) => [L[i][0] + sd[i][0] * o, L[i][1] + sd[i][1] * o]; for (let i = 0; i < L.length - 1; i++) { Q('asph', E(i, -hw), E(i, hw), E(i + 1, -hw), E(i + 1, hw)); if (i) Q('yellow', E(i, -.07), E(i, .07), E(i + 1, -.07), E(i + 1, .07), .04) } }
      strip([[195.5, 433], [200.2, 437.6], [204, 444], [207.7, 450.1], [214.2, 459.5], [218.5, 471], [220.8, 485.7]], 3.6); strip([[179.5, 435], [174.5, 439.5], [169.5, 443.5]], 3.4)
    }
    const C = [186.8, 426.5]; for (let k = 0; k < 48; k++) { const a0 = k / 48 * Math.PI * 2, a1 = (k + 1) / 48 * Math.PI * 2, R = (a, r) => [C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r]
      Q('asph', R(a0, 6.4), R(a0, 13.6), R(a1, 6.4), R(a1, 13.6)); Q('curb', R(a0, 6.1), R(a0, 6.5), R(a1, 6.1), R(a1, 6.5), .1); Q('green', R(a0, 0), R(a0, 6.1), R(a1, 0), R(a1, 6.1), .12); const dg = a0 * 180 / Math.PI; if (k % 2 === 0 && !(dg > 20 && dg < 75) && !(dg > 105 && dg < 160) && !(dg > 300 && dg < 352)) Q('white', R(a0, 13.25), R(a0, 13.4), R(a1, 13.25), R(a1, 13.4), .04) }
    for (let k = 0; k < 9; k++) { const z0 = 410.4 + k * 1.5; Q('white', [219.2, z0], [219.2, z0 + .75], [222, z0], [222, z0 + .75], .03) }
    for (const o of [-.14, .14]) Q('yellow', [201, 418.3 + o - .06], [201, 418.3 + o + .06], [218.6, 417.2 + o - .06], [218.6, 417.2 + o + .06], .04)
    arrow(211, 413.6, -1, .05); arrow(211, 421.6, 1, -.05)
    // 부출입구: 도로 가장자리에서 지하주차장 입구까지
    y = SUB2Y + 1.3 // 부출입구 마당은 도로 높이(공식 CG)
    { const Zr = x => (x < 168 ? 605.5 - (x - 135) * .118 : x < 204 ? 601.6 - (x - 168) * .308 : 590.5 - (x - 204) * .2) + 1.2, F = [...SUB2C.slice(1, 13), [214, Zr(214)], [204, Zr(204)], [168, Zr(168)], [139.6, Zr(139.6)]]; /* 남쪽은 도로 인도 바깥선까지만 */  for (const [a2, b2, c2] of T.ShapeUtils.triangulateShape(F.map(([x, z]) => new T.Vector2(x, z)), [])) Q('pave', F[a2], F[b2], F[a2], F[c2], -.12); Q('pave', [212.8, 580.2], [212.8, Zr(213)], [240, 568.4], [240, Zr(240)], -.12)
      const ch = q => { for (let it = 0; it < 3; it++) { const o = []; q.forEach((a, i) => { const b = q[(i + 1) % q.length]; o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]) }); q = o } return q }
      for (const Gn of [[[151.5, 596.5], [152.5, 591.5], [157, 589.6], [163, 590.6], [168, 593], [168.4, 597.4], [160, 598.6]], [[181.2, 572.5], [183.2, 571], [195.2, 584.2], [190, 585.4], [184.5, 585], [181.4, 581]]].map(ch)) for (const [a2, b2, c2] of T.ShapeUtils.triangulateShape(Gn.map(([x, z]) => new T.Vector2(x, z)), [])) Q('green', Gn[a2], Gn[b2], Gn[a2], Gn[c2], .03) }
    const y2 = yOf(178.5, 604) + 1.02, L = [[178.6, 599], [176.7, 590], [174.2, 578], [170.3, 564.5]], hw = 4.1, sd = L.map((q, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(3, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] }), E = (i, o) => [L[i][0] + sd[i][0] * o, L[i][1] + sd[i][1] * o]
    { const pp = ((q) => { for (let it = 0; it < 2; it++) { const o = []; q.forEach((a, i) => { const b = q[(i + 1) % q.length]; if (i < 2) { o.push(a); return } o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]) }); q = o } return q })([[440, 560], [600, 545], [575, 470], [545, 330], [520, 215], [480, 65], [350, 65], [330, 150], [345, 250], [300, 300], [330, 335], [410, 420], [440, 500]]).map(([cx, cy]) => { const px = 980 + cx / 4, py = 900 + cy / 4; return [.31513 * px + .004 * py - 175.83, -.004 * px + .31513 * py + 276.39] }) // 공식 배치도에서 딴 부출입구 바닥 외곽(왼쪽 주차 공간, 지하1층 주차장 입구까지)
      for (const [a2, b2, c2] of T.ShapeUtils.triangulateShape(pp.map(([x, z]) => new T.Vector2(x, z)), [])) Q('asph', pp[a2], pp[b2], pp[a2], pp[c2], -.02)
      { let q = [[160.5, 588.5], [155, 587.5], [151.2, 583], [150, 576], [151.4, 573], [155.2, 573.8], [155.8, 578], [158, 581.5], [163, 582.5]]; for (let it = 0; it < 3; it++) { const o = []; q.forEach((a, i) => { const b = q[(i + 1) % q.length]; o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]) }); q = o } for (const [a2, b2, c2] of T.ShapeUtils.triangulateShape(q.map(([x, z]) => new T.Vector2(x, z)), [])) Q('asph', q[a2], q[b2], q[a2], q[c2], -.03) } // 셔틀이 서는 차로(캐노피 왼쪽까지)
      for (let i = 1; i < pp.length; i++) { const a = pp[i], b = pp[(i + 1) % pp.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * .16, nz = (b[0] - a[0]) / l * .16; Q('curb', [a[0] - nx, a[1] - nz], [a[0] + nx, a[1] + nz], [b[0] - nx, b[1] - nz], [b[0] + nx, b[1] + nz], .05) } // 경계석
      put('asph', [pp[0][0], y, pp[0][1]], [pp[1][0], y, pp[1][1]], [173.8, y2, 601.6], [183.4, y2, 599.6]) }
    for (let i = 0; i < 3; i++) { for (const o of [-.14, .14]) Q('yellow', E(i, o - .06), E(i, o + .06), E(i + 1, o - .06), E(i + 1, o + .06), .04); }
    for (let k = 0; k < 11; k++) { const o0 = -hw - 2.9 + k * 1.3; Q('white', E(0, o0), E(0, o0 + .7), [E(0, o0)[0] - .5, E(0, 0)[1] - 2.6 + (E(0, o0)[1] - E(0, 0)[1])], [E(0, o0 + .7)[0] - .5, E(0, 0)[1] - 2.6 + (E(0, o0 + .7)[1] - E(0, 0)[1])], .03) }
    arrow(178.4, 583, -.21, -.98); arrow(172.6, 584.5, .21, .98)
  }
  { // 4단지 주출입구 바닥: 공식 3·4단지 배치도(src/plan34.jpg)의 차도 외곽, 주차 칸, 화단 섬, 중앙선, 횡단보도를 그대로 따서 선명하게 그림(배치도 그림 속 멈춘 차도 가려짐)
    const y = PADY[4] + .07, Q = (m, a, b, c, d, dy = 0) => put(m, [a[0], y + dy, a[1]], [b[0], y + dy, b[1]], [c[0], y + dy, c[1]], [d[0], y + dy, d[1]]), sm = (q, n = 2, keep = 0) => { for (let it = 0; it < n; it++) { const o = []; q.forEach((a, i) => { const b = q[(i + 1) % q.length]; if (i < keep || (i + 1) % q.length < keep && i >= q.length - 1) { o.push(a); return } o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]) }); q = o } return q }, fill = (m, q, dy) => { for (const [a2, b2, c2] of T.ShapeUtils.triangulateShape(q.map(([x, z]) => new T.Vector2(x, z)), [])) Q(m, q[a2], q[b2], q[a2], q[c2], dy) }
    Q('pave', [8, 96.6], [8, 101.3], [10.9, 96.6], [10.9, 101.3], -.03); Q('pave', [25.6, 96.6], [25.6, 101.3], [28.5, 96.6], [28.5, 101.3], -.03)
    const A4 = sm([[25.5, 101.6], [11, 101.6], [10.9, 97], [10.6, 93.5], [9.5, 91], [7, 89.3], [3, 88.6], [-3, 88.8], [-7.5, 88], [-9, 86], [-9.3, 82], [-9.3, 68], [-8.5, 66], [-6, 65.2], [0, 65], [5, 64.7], [7.5, 63.5], [8.2, 61], [8, 58], [6.5, 55.5], [4.5, 53], [5.5, 49.5], [7.5, 47.5], [10, 49], [13, 52.5], [15, 55.5], [15.6, 58], [17, 60], [20, 60.5], [24, 61.5], [27.5, 63.5], [30, 66.5], [31, 70], [31, 75], [30, 79], [27.5, 82.5], [25.3, 85], [24.5, 88], [24.6, 93], [25, 97.5]], 2, 2)
    fill('asph', A4, 0); const y2 = yOf(18, 105) + .02; put('asph', [A4[0][0], y, A4[0][1]], [A4[1][0], y, A4[1][1]], [26.5, y2, 104.6], [10, y2, 104.6])
    for (let i = 1; i < A4.length; i++) { const a = A4[i], b = A4[(i + 1) % A4.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * .16, nz = (b[0] - a[0]) / l * .16; Q('curb', [a[0] - nx, a[1] - nz], [a[0] + nx, a[1] + nz], [b[0] - nx, b[1] - nz], [b[0] + nx, b[1] + nz], .04) }
    fill('green', sm([[4.2, 69], [7.8, 69], [7.8, 82.5], [4.2, 82.5]], 3), .05) // 주차장 옆 긴 화단
    const Dn = [[17.8, 68.5]]; for (let i = 0; i <= 14; i++) { const a = -Math.PI / 2 + i * Math.PI / 14; Dn.push([17.8 + Math.cos(a) * 5.3, 73.8 + Math.sin(a) * 5.3]) } Dn.push([17.8, 79.1]); fill('green', Dn, .05) // 반달 섬
    for (let i = 0; i < 14; i++) { const a0 = -Math.PI / 2 + i * Math.PI / 14, a1 = a0 + Math.PI / 14, P = (a, r) => [17.3 + Math.cos(a) * r, 73.8 + Math.sin(a) * r]; Q('yellow', P(a0, 6.3), P(a0, 6.45), P(a1, 6.3), P(a1, 6.45), .04) } Q('yellow', [17.2, 67.4], [17.35, 67.4], [17.2, 80.2], [17.35, 80.2], .04)
    for (let i = 0; i <= 6; i++) { const z = 66.8 + i * 3.53; Q('white', [-9.1, z - .06], [-9.1, z + .06], [-1.6, z - .06], [-1.6, z + .06], .04) } Q('white', [-1.66, 66.8], [-1.54, 66.8], [-1.66, 88], [-1.54, 88], .04) // 근린생활시설 주차 6칸
    for (const o of [-.14, .14]) Q('yellow', [18.2 + o - .05, 97.2], [18.2 + o + .05, 97.2], [13.2 + o - .05, 68.6], [13.2 + o + .05, 68.6], .04) // 중앙선
    Q('white', [11.2, 96.4], [11.2, 96.8], [17.8, 96.4], [17.8, 96.8], .04) // 정지선
    for (let x = 11.4; x < 24.6; x += 1.3) Q('white', [x, 97.7], [x + .7, 97.7], [x, 101.2], [x + .7, 101.2], .04) // 횡단보도
    const arrow = (x, z, ux, uz) => { const vx = -uz, vz = ux, P = (t, o) => [x + ux * t + vx * o, z + uz * t + vz * o]; Q('white', P(-2, -.16), P(-2, .16), P(.6, -.16), P(.6, .16), .04); Q('white', P(.6, -.6), P(.6, .6), P(2, 0), P(2, 0), .04) }
    arrow(21.6, 91, -.05, -1); arrow(12.7, 92.5, .12, .99); arrow(15.4, 92.5, .12, .99)
    for (let z = 71; z < 86; z += 4) Q('white', [11.3 + (z - 71) * .1, z], [11.42 + (z - 71) * .1, z], [11.5 + (z - 71) * .1, z + 2], [11.62 + (z - 71) * .1, z + 2], .04)
  }
  { // 3단지 주출입구 바닥(공식 배치도): 도로 높이에서 단지 안으로 올라가는 비탈을 따라 차도·중앙선·횡단보도를 그림. 서쪽·동쪽 주차 칸은 비탈 옆이라 배치도 그림 그대로
    const yS = (x, z) => PADY[3] - padDrop(3, x, Math.max(z, 119.5)) + .13, V3 = (q, dy) => [q[0], yS(q[0], q[1]) + dy, q[1]]
    const tri = (m, a, b, c, dy) => { const st = [[a, b, c]]; while (st.length) { const t = st.pop(); let L = 0, e = 0; for (let j = 0; j < 3; j++) { const l = Math.hypot(t[j][0] - t[(j + 1) % 3][0], t[j][1] - t[(j + 1) % 3][1]); if (l > L) { L = l; e = j } } if (L > 1.6) { const A = t[e], B = t[(e + 1) % 3], C = t[(e + 2) % 3], M2 = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; st.push([A, M2, C], [M2, B, C]) } else put(m, V3(t[0], dy), V3(t[1], dy), V3(t[0], dy), V3(t[2], dy)) } }
    const fill = (m, q, dy) => { for (const [a2, b2, c2] of T.ShapeUtils.triangulateShape(q.map(([x, z]) => new T.Vector2(x, z)), [])) tri(m, q[a2], q[b2], q[c2], dy) }, strip = (m, a, b, hw, dy) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * hw, nz = (b[0] - a[0]) / l * hw, n = Math.ceil(l / 1.5); for (let i = 0; i < n; i++) { const p = [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n], q = [a[0] + (b[0] - a[0]) * (i + 1) / n, a[1] + (b[1] - a[1]) * (i + 1) / n]; put(m, V3([p[0] - nx, p[1] - nz], dy), V3([p[0] + nx, p[1] + nz], dy), V3([q[0] - nx, q[1] - nz], dy), V3([q[0] + nx, q[1] + nz], dy)) } }
    let A3 = [[29.8, 121.3], [15.3, 121.3], [15.5, 126], [16, 131], [14.5, 134], [8, 134.5], [2, 136.5], [-3, 136.8], [-7.9, 138.6], [-18.4, 158.1], [-14, 160.5], [-9, 163], [-2.5, 150], [3, 144], [8, 141.5], [15, 141.5], [17.5, 146], [21, 152], [24.5, 160], [25.5, 164], [30, 170], [33, 167.5], [35.5, 163], [40.5, 158], [41, 150], [40.5, 141], [36.5, 135.5], [32, 131.5], [30.3, 126]]
    for (let it = 0; it < 1; it++) { const o = []; A3.forEach((a, i) => { const b = A3[(i + 1) % A3.length]; if (i < 2 || i === A3.length - 1) { o.push(a); if (i === A3.length - 1) return; if (i < 1) return } o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]) }); A3 = o }
    fill('asph', A3, 0); for (let i = 1; i < A3.length; i++) { const a = A3[i], b = A3[(i + 1) % A3.length]; strip('curb', a, b, .16, .04) }
    { const y2 = yOf(22, 114) + .14; put('ja', V3([29.8, 121.3], 0), V3([15.3, 121.3], 0), [31.5, y2, 115.2], [13.5, y2, 117.8]) } // 앞 도로까지 차도로 잇기
    for (let i = 0; i <= 9; i++) { const x = -3.5 - 1.167 * i, z = 141 + 2.167 * i; strip('white', [x, z], [x - 4.2, z - 2.26], .07, .04) } strip('white', [-7.7, 138.74], [-18.2, 158.24], .07, .04) // 상가 주차 9칸
    for (let i = 0; i <= 6; i++) strip('white', [35.6, 138.5 + i * 2.33], [40.2, 138.5 + i * 2.33], .07, .04); strip('white', [40.2, 138.5], [40.2, 152.5], .07, .04) // 오른쪽 주차 칸
    strip('white', [26.5, 166.3], [31.8, 163.6], .25, .05) // 지하주차장 입구 정지선
    for (const o of [-.14, .14]) { strip('yellow', [23.3 + o, 127.6], [26.3 + o, 146], .05, .04); strip('yellow', [26.3 + o, 146], [28.6 + o, 162], .05, .04) }
    strip('pave', [13.8, 123], [13.8, 126], 1.5, -.03); strip('pave', [31.5, 121.3], [31.5, 126], 1.5, -.03)
    strip('white', [15.8, 126.5], [23, 126.5], .2, .04)
    for (let x = 15.9; x < 29.2; x += 1.3) strip('white', [x + .35, 121.9], [x + .35, 125.4], .35, .04)
    const arrow = (x, z, ux, uz) => { const P = (t, o) => [x + ux * t - uz * o, z + uz * t + ux * o]; strip('white', P(-2, 0), P(.6, 0), .16, .04); put('white', V3(P(.6, -.6), .04), V3(P(.6, .6), .04), V3(P(2, 0), .04), V3(P(2, 0), .04)) }
    arrow(19.6, 131, .05, 1); arrow(27.6, 133, -.12, -.99)
  }
  { // 3·4단지 부출입구(서쪽 문주) 바닥: 공식 배치도의 차도 외곽, 중앙선, 횡단보도. 안쪽 끝은 배치도 길로 스며들게
    for (const [k, S, xr, zc, xe, cw] of [[4, [[-98.5, 8], [-98.5, -8], [-95, -6.5], [-93, -6], [-87, -6], [-84, -8], [-80, -12], [-74, -13.2], [-70, -13.2], [-70, 12], [-74, 11], [-78, 9], [-84, 6.5], [-87, 6], [-93, 6], [-95, 6.5]], -101.6, 0, -70, [-97.6, -94.6, -5.6, 5.4]], [3, [[-131, 326.5], [-131, 309], [-127, 310.5], [-125, 311], [-119, 311], [-116, 308], [-112, 305], [-105, 303.5], [-96, 304], [-96, 321.5], [-102, 322.5], [-110, 325], [-119, 324.5], [-125, 324.5], [-127, 325]], -139.4, 317.7, -96, [-130.6, -126.2, 312, 323.4]]]) {
      const y = PADY[k] + .07, Q = (m, a, b, c, d, dy = 0) => put(m, [a[0], y + dy, a[1]], [b[0], y + dy, b[1]], [c[0], y + dy, c[1]], [d[0], y + dy, d[1]]), y2 = yOf(xr - .5, zc) + (k === 3 ? .3 : .02)
      for (const [a2, b2, c2] of T.ShapeUtils.triangulateShape(S.map(([x, z]) => new T.Vector2(x, z)), [])) Q('asph', S[a2], S[b2], S[a2], S[c2])
      if (k === 3) { const yb = ground(-158, zc) + .8, x0 = -125, xm = -133.6, yR = x => y + .02 + (yb - y - .02) * Math.min(1, (x0 - x) / (x0 - xm)); put('ja', [x0, yR(x0), 324.5], [x0, yR(x0), 311], [xm, yb, 326.3], [xm, yb, 309.2]); put('ja', [xm, yb, 326.3], [xm, yb, 309.2], [xr, yb, 327.5], [xr, yb, 308]); put('ja', [xr, yb, 327.5], [xr, yb, 308], [xr - .9, yb - .42, 327.8], [xr - .9, yb - .42, 307.7]); for (let z = cw[2]; z < cw[3]; z += 1.3) put('white', [cw[0], yR(cw[0]) + .07, z], [cw[0], yR(cw[0]) + .07, z + .7], [cw[1], yR(cw[1]) + .07, z], [cw[1], yR(cw[1]) + .07, z + .7]); for (const o of [-.14, .14]) put('yellow', [x0, yR(x0) + .07, zc + o - .05], [x0, yR(x0) + .07, zc + o + .05], [xm, yb + .07, zc + o - .05], [xm, yb + .07, zc + o + .05]) } else put('asph', [S[0][0], y, S[0][1]], [S[1][0], y, S[1][1]], [xr, y2, S[0][1] + 3], [xr, y2, S[1][1] - 3]); for (const [za, zb] of [[zc - 10.5, zc - 5.9], [zc + 5.9, zc + 10.5]]) Q('pave', [S[0][0] - .4, za], [S[0][0] - .4, zb], [cw[1] + 9, za], [cw[1] + 9, zb], -.03)
      for (let i = 1; i < S.length; i++) { const a = S[i], b = S[(i + 1) % S.length]; if (a[0] === xe && b[0] === xe) { ['fa', 'fb', 'fc'].forEach((m, j) => Q(m, [xe + j * 1.5, a[1]], [xe + j * 1.5, b[1]], [xe + 1.5 + j * 1.5, a[1]], [xe + 1.5 + j * 1.5, b[1]])); continue } const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * .16, nz = (b[0] - a[0]) / l * .16; Q('curb', [a[0] - nx, a[1] - nz], [a[0] + nx, a[1] + nz], [b[0] - nx, b[1] - nz], [b[0] + nx, b[1] + nz], .04) }
      for (const o of [-.14, .14]) Q('yellow', [S[0][0], zc + o - .05], [S[0][0], zc + o + .05], [xe - 2, zc + o - .05], [xe - 2, zc + o + .05], .04)
      for (let z = cw[2]; z < cw[3]; z += 1.3) Q('white', [cw[0], z], [cw[0], z + .7], [cw[1], z], [cw[1], z + .7], .04)
    }
  }
  for (const { c, arms } of HUBS) {
    const R = u => [-u[1], u[0]], hy = Math.max(...arms.map(a => a.r.P[a.im].y)), Y = (x, z, dy) => [x, hy + dy, z], ring = []
    const edge = (a, o, s) => [a.M[0] + R(a.u)[0] * o * s, a.M[1] + R(a.u)[1] * o * s]
    const curve = (a, b, oa, ob) => { const A = edge(a, oa, 1), B = edge(b, ob, -1), cr = a.u[0] * b.u[1] - a.u[1] * b.u[0]; let C = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; if (Math.abs(cr) > .3) { const t = ((B[0] - A[0]) * b.u[1] - (B[1] - A[1]) * b.u[0]) / cr; C = [A[0] + a.u[0] * t, A[1] + a.u[1] * t] } const o = []; for (let k = 0; k <= 16; k++) { const t = k / 16, w = 1 - t; o.push([w * w * A[0] + 2 * w * t * C[0] + t * t * B[0], w * w * A[1] + 2 * w * t * C[1] + t * t * B[1]]) } return o }
    arms.forEach((a, k) => { const b = arms[(k + 1) % arms.length], both = a.big && b.big, I = curve(a, b, a.hw, b.hw), O = curve(a, b, a.hw + a.sw, b.hw + b.sw), Mi = both ? curve(a, b, a.hw + 2, b.hw + 2) : null
      for (let q = 0; q < 16; q++) { if (both) { put('bike', Y(...I[q], .16), Y(...Mi[q], .16), Y(...I[q + 1], .16), Y(...Mi[q + 1], .16)); put('walk', Y(...Mi[q], .16), Y(...O[q], .16), Y(...Mi[q + 1], .16), Y(...O[q + 1], .16)) } else put('walk', Y(...I[q], .16), Y(...O[q], .16), Y(...I[q + 1], .16), Y(...O[q + 1], .16)) }
      ring.push(...I) })
    for (const [a, b, d] of T.ShapeUtils.triangulateShape(ring.map(([x, z]) => new T.Vector2(x, z)), [])) put('asph', Y(...ring[a], .03), Y(...ring[b], .03), Y(...ring[a], .03), Y(...ring[d], .03))
  }
  const mat = { asph: std(0x4d5054, .95), walk: std(0x858487, .95), bike: std(0x987b78, .95), curb: std(0x858487, .95), white: std(0xcdcecf, .85), yellow: std(0xa8975a, .85), green: std(0x3f6238, 1), pave: new T.MeshStandardMaterial({ map: paver(), roughness: .95 }), ja: new T.MeshStandardMaterial({ color: 0x4d5054, roughness: .95, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), fa: new T.MeshStandardMaterial({ color: 0x4d5054, roughness: .95, transparent: true, opacity: .72 }), fb: new T.MeshStandardMaterial({ color: 0x4d5054, roughness: .95, transparent: true, opacity: .45 }), fc: new T.MeshStandardMaterial({ color: 0x4d5054, roughness: .95, transparent: true, opacity: .2 }) }, ord = { ja: 4, fa: 3, fb: 3, fc: 3, pave: 2, green: 5, asph: 3, walk: 4, bike: 4, curb: 4, white: 5, yellow: 5 }

  for (const k in buf) { const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(buf[k].p, 3)); { const ix = buf[k].i, q = buf[k].p; for (let t = 0; t < ix.length; t += 3) { const a = ix[t] * 3, c = ix[t + 1] * 3, d = ix[t + 2] * 3; if ((q[c + 2] - q[a + 2]) * (q[d] - q[a]) - (q[c] - q[a]) * (q[d + 2] - q[a + 2]) < 0) { const w = ix[t + 1]; ix[t + 1] = ix[t + 2]; ix[t + 2] = w } } } b.setIndex(buf[k].i); if (k === 'pave') { const q = buf[k].p, uv = []; for (let i = 0; i < q.length; i += 3) uv.push(q[i] / 12, q[i + 2] / 24); b.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)) } b.computeVertexNormals(); { const nn = b.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, 1, 0) } mat[k].side = T.DoubleSide; const m = new T.Mesh(b, mat[k]); m.receiveShadow = true; m.renderOrder = ord[k]; if (k !== 'asph' && k !== 'pave') { mat[k].polygonOffset = true; mat[k].polygonOffsetFactor = -2; mat[k].polygonOffsetUnits = -2 } g.add(m) }
  return g
}

/* ---------- 하늘 ---------- */
/* ---------- 학교 예정부지와 하나로마트 (전체 조경도 37쪽의 필지 위치) ---------- */
const LOTS = [[70, 122, -128, -62], [172, 224, 404, 442], [165, 188, 566, 601], ...SCH.map(([a, b, c, d]) => [a, b, c, d]), [26, 46, 78, 99], [-6, 14, 84, 99], [-2, 16, 120, 138], [26, 44, 119, 133], [15, 42, 119, 170], [-6, 16, 134, 146], [-12, 4, 140, 152], [-17, -1, 147, 158], [-21, -7, 153, 164], [-99, -70, -13, 12], [-131, -96, 304, 326], [-97, -82, -9, 9], [-129, -114, 309, 326], [-313, -32, -493, -129], [-570, -500, 250, 305], [-570, -520, 345, 410], [-572, -526, 485, 530], [-530, -420, 60, 240], [108, 140, 46, 90], [119, 155, 96, 148], [184, 216, 88, 144], [-345, -268, 140, 182], [-260, -136, 130, 264], [-240, -149, 265, 311], [-102, 18, 426, 560], [-420, -279, 96, 196], [-600, -440, 60, 250]]
export const PLACES = [['초등학교 예정', -197, 190, 20], ['유치원 예정', -177, 286, 12], ['초등학교 예정', -45, 470, 20], ['하나로마트', -322, 158, 15], ['골프연습장', -535, 140, 28], ['스타벅스', -546, 362, 14], ['더샵 천안라크원', -175, -320, 12], ['업성중학교 예정', -569, -572, 14], ['유치원 예정', 14, 640, 8], ['부성중학교', 505, 150, 8], ['국립공주대 천안캠퍼스', 610, -260, 6], ['부대초등학교', 692, -19, 6], ['잠자리공원', 462, 44, 5], ['한국기술교육대 제2캠퍼스', -52, 745, 24], ['천안오성고등학교', -170, 808, 18], ['1번 국도', 1040, 62, 14], ['과선교', 215, 256, 10], ['무당벌레공원', 422, 640, 8]]
// 주차장: 아스팔트, 주차선, 세워 둔 차. l 방향으로 긴 변, r은 긴 변의 방향(라디안)
const BSM = [[508, 27], [548, 62], [582, 110], [601, 150], [590, 188], [520, 204], [470, 196], [436, 176], [436, 145], [452, 108], [478, 68]], KG = [[-22, 602], [50, 609], [50, 668], [-22, 668]], PARKED = [], XT = [[156, 594.2, 6, 0], [162.4, 595, 7, 0], [166.2, 593.8, 5, 0]] // XT: 따로 지정해 심는 나무 [x, z, 높이, 종류]
function lot(g, I, cx, cz, l, d, r, y) {
  const u = [Math.cos(r), Math.sin(r)], v = [-u[1], u[0]], ob = (m, a, b, w, h, hh, y0) => (I[m] ??= new Inst()).add(cx + u[0] * a + v[0] * b, y0 + hh / 2, cz + u[1] * a + v[1] * b, w, hh, h, -r)
  ob('asph2', 0, 0, l, d, .2, y - .1)
  // 줄: 주차 5m + 통로 6m + 주차 5m 를 되풀이
  const rows = []; for (let b = -d / 2 + 2.8; b < d / 2 - 2.6;) { rows.push([b, 1]); b += 5 + 6; if (b < d / 2 - 2.6) { rows.push([b, -1]); b += 5.4 } }
  for (const [b, s] of rows) { ob('paint', 0, b - s * 2.5, l - 3, .12, .05, y + .1); for (let a = -l / 2 + 1.5; a <= l / 2 - 1.4; a += 2.5) { ob('paint', a, b, .12, 5, .05, y + .1); if (a + 2.5 <= l / 2 - 1.4 && rnd() < .3) PARKED.push([cx + u[0] * (a + 1.25) + v[0] * b, y + .1, cz + u[1] * (a + 1.25) + v[1] * b, Math.atan2(v[0] * s, v[1] * s)]) } }
}
function facilities(nm, em, em2, sm2, lkImg, hnImg) {
  const g = new T.Group(), I = {}, add = (m, x0, x1, z0, z1, y, h) => (I[m] ??= new Inst()).add((x0 + x1) / 2, y + h / 2, (z0 + z1) / 2, x1 - x0, h, z1 - z0)
  M.cream ??= std(0xe8e0cf); M.sand = std(0xd9c9a4, 1); M.turf = std(0x3f8f4a, 1); M.band = std(0x2f3a46, .6, { envMapIntensity: .3 }); M.lot = std(0x8b8f93, .95); M.nh = std(0x1f8a4c, .6); M.brick = std(0xb9856a, .9)
  // 건물: 층마다 창 띠를 두른 상자
  const bld = (x0, x1, z0, z1, y, fl, wall = 'cream', fh = 3.9) => { add(wall, x0, x1, z0, z1, y - 2, fl * fh + 2.6); add('roof', x0 + .5, x1 - .5, z0 + .5, z1 - .5, y + fl * fh + .6, .15); for (let f = 0; f < fl; f++) add('band', x0 - .08, x1 + .08, z0 - .08, z1 + .08, y + f * fh + 1.2, 1.6); for (let x = x0; x <= x1 + .1; x += Math.min(8, (x1 - x0))) { add(wall, x - .35, x + .35, z0 - .14, z1 + .14, y, fl * fh) } for (let z = z0; z <= z1 + .1; z += Math.min(8, (z1 - z0))) add(wall, x0 - .14, x1 + .14, z - .35, z + .35, y, fl * fh) }
  const flat = (m, x0, x1, z0, z1, y) => add(m, x0, x1, z0, z1, y - 3, 3)
  // 가운데 초등학교(2029년 3월 개교 예정): 북쪽 교사동, 남쪽 운동장, 동쪽 잔디 구장
  // 팀장님(12/27): 회색 판과 큰 상자는 안 됨. 필지는 잔디 바탕(바닥 그림 mid.jpg에 운동장·길을 그림), 건물은 공식 3·4단지 배치도의 건물 자리 안에 낮게.
  const gy = (x, z) => ground(x, z) + .15
  // 전체 조감도(공식)처럼 학교·유치원 예정 필지는 건물 없이 잔디와 둘레 나무, 글자만
  // 둘레 가로수(공식 조감도처럼 필지 가장자리에 한 줄)
  for (const P of [[[-262, 147], [-128, 147], [-124, 160], [-136, 205], [-146, 250], [-149, 310], [-262, 310]], [[-97, 432], [12, 432], [12, 554], [-97, 554]], KG.map(([x, z]) => [x + (x < 0 ? 3 : -3), z + (z < 640 ? 3 : -3)])]) P.forEach((a, i) => { const b = P[(i + 1) % P.length], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 13)); for (let k = 0; k < n; k++) XT.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, 6.2, 1]) })
  { // 호수공원 세부(팀장님 항공 사진 3장, official/호수공원): 물가 산책로, 동쪽 기슭 나무 데크와 물 위로 도는 데크, 북쪽 좁은 목의 긴 보행교, 인공 섬, 물 위 부유 시설. 자리는 사진을 보고 어림
    const P = [], C = [], I = [], col = new T.Color(), L0 = D.far.lakes[0]
    const chk = l => l.flatMap((a, i) => { const b = l[(i + 1) % l.length]; return [[a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]] }), LK = D.far.lakes.map(l => chk(chk(chk(l))))
    const rib = (pts, w, yf, hex, close) => { col.set(hex); const n = pts.length, b0 = P.length / 3; for (let i = 0; i < n; i++) { const a = pts[close ? (i + n - 1) % n : Math.max(0, i - 1)], c = pts[close ? (i + 1) % n : Math.min(n - 1, i + 1)], p = pts[i], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, nx = -(c[1] - a[1]) / l * w / 2, nz = (c[0] - a[0]) / l * w / 2; for (const sg of [-1, 1]) { const x = p[0] + nx * sg, z = p[1] + nz * sg; P.push(x, typeof yf === 'number' ? yf : yf(x, z), z); const k = .94 + ((i * 7 + sg) % 5) * .03; C.push(col.r * k, col.g * k, col.b * k) } } for (let i = 0; i < (close ? n : n - 1); i++) { const a = b0 + i * 2, b = b0 + ((i + 1) % n) * 2; I.push(a, b, a + 1, a + 1, b, b + 1) } }
    const smooth = (q, it = 2) => { for (let k = 0; k < it; k++) { const o = [q[0]]; for (let i = 0; i < q.length - 1; i++) { const a = q[i], b = q[i + 1]; o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]) } o.push(q[q.length - 1]); q = o } return q }
    const gy = (x, z) => Math.max(ground(x, z), 1.75) + .38
    { // 물가 산책로: 호수 윤곽에서 8m 바깥, 도로와 겹치는 곳은 건너뜀
      const l = LK[0], n = l.length; let area = 0; for (let i = 0; i < n; i++) { const a = l[i], b = l[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1] } const sg = area > 0 ? 1 : -1; let run = []
      for (let i = 0; i <= n; i += 3) { const a = l[(i + n - 6) % n], c = l[(i + 6) % n], p = l[i % n], h = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, x = p[0] + (c[1] - a[1]) / h * sg * 8.5, z = p[1] - (c[0] - a[0]) / h * sg * 8.5; if (inside(L0, x, z) || onRoad(x, z, 4) || ground(x, z) < 0) { if (run.length > 3) rib(run, 2.6, gy, 0xcfc7b4); run = [] } else run.push([x, z]) } if (run.length > 3) rib(run, 2.6, gy, 0xcfc7b4) }
    // 나무 데크(항공 사진 174953, 호수에서 동쪽을 본 사진): 북쪽 둥근 건물 앞에서 작은 만의 입구를 감싸 돌고, 물 쪽으로 뾰족하게 나온 전망 데크에서 꺾여, 골프연습장 바깥 물가를 따라 남서쪽 모서리 전망 데크까지
    const DK = 0x9a7d5e
    const dkP = [], dy = (x, z) => Math.max(2.15, ground(x, z) + .85) /* 데크: 두께(아래 짙은 보), 널, 양쪽 난간과 난간 기둥. 땅에 닿는 곳은 땅 위로 올라감 */
    const deck = (pts, w, rail = true) => { rib(pts, w + .5, (x, z) => dy(x, z) - .32, 0x5f4c38); rib(pts, w, dy, DK); if (!rail) return; const n = pts.length; for (const sg of [-1, 1]) { const off = pts.map((q, i) => { const a = pts[Math.max(0, i - 1)], c = pts[Math.min(n - 1, i + 1)], h = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return [q[0] - (c[1] - a[1]) / h * sg * (w / 2 - .12), q[1] + (c[0] - a[0]) / h * sg * (w / 2 - .12)] }); rib(off, .16, (x, z) => dy(x, z) + 1.1, 0xe9e6df); rib(off, .09, (x, z) => dy(x, z) + .58, 0xd6d2c8); let acc = 0; off.forEach((q, i) => { if (i) acc += Math.hypot(q[0] - off[i - 1][0], q[1] - off[i - 1][1]); if (!i || acc >= 3 || i === n - 1) { dkP.push([q[0], dy(q[0], q[1]) + .55, q[1]]); acc = 0 } }) } }
    { const l = LK[0], n = l.length, near = (x, z) => { let m = 1e9, k = 0; l.forEach((q, i) => { const d = Math.hypot(q[0] - x, q[1] - z); if (d < m) { m = d; k = i } }); return k }, i0 = near(-412, -34), i1 = near(-468, 6), st = ((i1 - i0 + n) % n) < n / 2 ? 1 : n - 1, run = [] /* 만 안쪽 물가를 따라 도는 데크: 실제 그려진 물가 선에서 물 쪽으로 5m */
      for (let i = i0, c = 0; c < n; i = (i + st) % n, c++) { const a = l[(i + n - 4) % n], e = l[(i + 4) % n], q = l[i], h = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1; let x = q[0] + (e[1] - a[1]) / h * 5, z = q[1] - (e[0] - a[0]) / h * 5; if (!inside(L0, x, z)) { x = q[0] - (e[1] - a[1]) / h * 5; z = q[1] + (e[0] - a[0]) / h * 5 } const u = run[run.length - 1]; if ((c % 3 === 0 || i === i1) && (!u || Math.hypot(u[0] - x, u[1] - z) > 3.5)) run.push([x, z]); if (i === i1) break }
      run.push([-477, -8]); { const q0 = l[i0], r0 = run[0]; run.unshift([q0[0] + (q0[0] - r0[0]) * 1.7, q0[1] + (q0[1] - r0[1]) * 1.7]) } deck(smooth(run, 1), 3.2); const m = run[Math.floor(run.length * .3)]; deck([m, [m[0] - 10, m[1] + 3]], 6, false) }
    deck([[-473, -13], [-483, -4]], 9, false)
    deck(smooth([[-479, -6], [-490, 8], [-503, 26], [-513, 44], [-522, 60], [-545, 92], [-574, 129], [-601, 165], [-617, 203]], 1), 3.2)
    deck([[-622, 205], [-613, 212]], 10, false); deck(smooth([[-617, 208], [-614, 236], [-609, 247], [-598, 253]], 1), 3.2) /* 남쪽 끝은 물가 둘레길에 닿는다 */
    { const im = new T.InstancedMesh(new T.BoxGeometry(.12, 1.1, .12), std(0xe2dfd7, .8), dkP.length), o = new T.Object3D(); dkP.forEach(([x, y, z], i) => { o.position.set(x, y, z); o.updateMatrix(); im.setMatrixAt(i, o.matrix) }); g.add(im) }
    { // 긴 보행교(팀장님 12/27 18:53 "여기야, 여기" 검은 선 + 위성 그림 far_orig.jpg의 가는 선): 남쪽에서 튀어나온 땅 끝 (-751,274)에서 호수를 건너 서쪽 물가 (-832,5)까지. "선만 긋지 말고 퀄리티 있게": 상판·난간·난간 기둥·교각·넓어진 쉼터 3곳·양 끝 접속 마당
      const A0 = [-750.7, 273.8], B0 = [-831.8, 4.8], L0b = Math.hypot(B0[0] - A0[0], B0[1] - A0[1]), ux = (B0[0] - A0[0]) / L0b, uz = (B0[1] - A0[1]) / L0b, at = d => [A0[0] + ux * d, A0[1] + uz * d]
      let d0 = 0, d1 = L0b; for (let d = L0b / 2; d > -60; d -= 2) { const q = at(d); if (!inside(L0, q[0], q[1])) { d0 = d - 9; break } d0 = d } for (let d = L0b / 2; d < L0b + 60; d += 2) { const q = at(d); if (!inside(L0, q[0], q[1])) { d1 = d + 9; break } d1 = d }
      const Lb = d1 - d0, N = Math.round(Lb / 4), hy = t => 3.9 + Math.sin(Math.min(1, Math.max(0, t)) * Math.PI) * 1.5, yAt = (x, z) => hy((((x - A0[0]) * ux + (z - A0[1]) * uz) - d0) / Lb), nx = -uz, nz = ux
      const bays = [.25, .5, .75], wAt = t => 4.6 + bays.reduce((m, b) => Math.max(m, Math.max(0, 1 - Math.abs(t - b) * Lb / 9) * 5.4), 0)
      { const b0 = P.length / 3; col.set(0xd8d4cb); for (let i = 0; i <= N; i++) { const t = i / N, q = at(d0 + Lb * t), w = wAt(t) / 2, y = hy(t); for (const sg of [-1, 1]) { P.push(q[0] + nx * w * sg, y, q[1] + nz * w * sg); const kk = i % 2 ? .93 : 1; C.push(col.r * kk, col.g * kk, col.b * kk) } } for (let i = 0; i < N; i++) { const a = b0 + i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) } /* 상판(나무 널 줄무늬) */
        const side = (sg, dy0, dy1, hex) => { const c0 = P.length / 3; col.set(hex); for (let i = 0; i <= N; i++) { const t = i / N, q = at(d0 + Lb * t), w = wAt(t) / 2 * sg, y = hy(t); P.push(q[0] + nx * w, y + dy0, q[1] + nz * w, q[0] + nx * w, y + dy1, q[1] + nz * w); C.push(col.r, col.g, col.b, col.r, col.g, col.b) } for (let i = 0; i < N; i++) { const a = c0 + i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3, a, a + 1, a + 2, a + 1, a + 3, a + 2) } }
        for (const sg of [-1, 1]) { side(sg, -.55, 0, 0x8c8f93); side(sg, 1.02, 1.2, 0xf3f2ee); side(sg, .5, .58, 0xdfe1e2) } } /* 상판 옆 보, 난간 손잡이, 가운데 가로대 */
      const mk = (geo, hex, list, ro = .8) => { const im = new T.InstancedMesh(geo, std(hex, ro), list.length), o = new T.Object3D(); list.forEach(([x, y, z, sx = 1, sy = 1, sz = 1], i) => { o.position.set(x, y, z); o.rotation.set(0, -Math.atan2(uz, ux), 0); o.scale.set(sx, sy, sz); o.updateMatrix(); im.setMatrixAt(i, o.matrix) }); im.castShadow = true; g.add(im) }
      const posts = [], piers = [], caps = [], frames = []
      for (let i = 0; i <= N; i++) { const t = i / N, q = at(d0 + Lb * t), w = wAt(t) / 2, y = hy(t); for (const sg of [-1, 1]) posts.push([q[0] + nx * w * sg, y + .6, q[1] + nz * w * sg]) }
      for (let d = 8; d < Lb - 4; d += 14) { const t = d / Lb, q = at(d0 + d), y = hy(t) - .55, h = y - .4; for (const sg of [-1, 1]) piers.push([q[0] + nx * 1.5 * sg, .4 + h / 2, q[1] + nz * 1.5 * sg, 1, h, 1]); caps.push([q[0], y - .25, q[1]]) }
      for (const b of bays) for (const dd of [-6, -3, 0, 3, 6]) { const t = b + dd / Lb, q = at(d0 + Lb * t), w = wAt(t) / 2, y = hy(t); for (const sg of [-1, 1]) frames.push([q[0] + nx * w * sg, y + 1.75, q[1] + nz * w * sg, 1, 3.5, 1]); frames.push([q[0], y + 3.5, q[1], w * 2 / .22, .08, 1]) } /* 쉼터의 문 모양 틀(사진에서 볼록하게 솟은 구조물) */
      mk(new T.BoxGeometry(.12, 1.2, .12), 0xe9e9e5, posts); mk(new T.CylinderGeometry(.42, .42, 1, 10), 0xb7b4ac, piers, .9); mk(new T.BoxGeometry(1.1, .5, 4.6), 0xa9a69e, caps, .9); mk(new T.BoxGeometry(.22, 1, .22), 0x6e757c, frames, .5)
      for (const b of bays) { const q = at(d0 + Lb * b), y = hy(b) + 3.62, rm = new T.Mesh(new T.BoxGeometry(13, .16, wAt(b) + .6), M.brRoof ??= std(0x7d858c, .55)); rm.position.set(q[0], y, q[1]); rm.rotation.y = -Math.atan2(uz, ux); rm.castShadow = true; g.add(rm) }
      for (const [d, dir] of [[d0, -1], [d1, 1]]) { const q = at(d), e = at(d + dir * 9); rib([at(d - dir * 2), at(d + dir * 4), e, at(d + dir * 14)], 5.2, (x, z) => Math.max(ground(x, z) + 1.05, Math.min(3.9, 3.9 - (((x - q[0]) * ux + (z - q[1]) * uz) * dir - 4) * .08)), 0xcfc7b4); rib([at(d + dir * 12), at(d + dir * 15)], 13, (x, z) => Math.max(ground(x, z), 1.75) + 1.05, 0xcfc7b4) }
      // 인공 섬(사진 174946: 다리 북쪽 끝 가까이 동쪽, 가운데 물이 든 길쭉한 갈대 섬)과 물 위 부유 시설
      const ell = (cx, cz, a, b, rot, w, hex) => rib(Array.from({ length: 28 }, (_, i) => { const u = i / 28 * 6.2832, ex = Math.cos(u) * a, ez = Math.sin(u) * b; return [cx + ex * Math.cos(rot) - ez * Math.sin(rot), cz + ex * Math.sin(rot) + ez * Math.cos(rot)] }), w, 1.9, hex, true)
      ell(-759, 71, 22, 9.5, 1.15, 8, 0xa89a63); ell(-759, 71, 23.5, 11, 1.15, 3, 0x8f8a52); ell(-752, 49, 7, 3.5, 1.15, 4, 0x9a915a)
      for (const [x, z, r] of [[-660, 150, .3], [-735, 205, 1.1], [-700, 40, .5], [-640, 330, .2]]) { const fm = new T.Mesh(new T.BoxGeometry(7, .5, 5), M.float ??= std(0x3a3f45, .7)); fm.position.set(x, 1.8, z); fm.rotation.y = r; g.add(fm) } }
    { // 국립공주대 천안캠퍼스(팀장님 12/27 "조금 더 디테일하게"): 네이버 지도(src/naver2.png)의 건물 자리대로 낮은 건물, 운동장 트랙과 잔디. [x, z, 가로, 높이], 세로 5m 띠
      const KJ = [[519.3,-475.2,39.1,14],[518.1,-470.2,39.1,14],[515.5,-465.2,39.1,14],[514.3,-460.1,39.1,14],[513.0,-455.1,36.6,14],[510.5,-450.0,36.6,14],[508.6,-445.0,35.3,14],[507.3,-439.9,32.8,14],[505.4,-434.9,31.5,14],[504.2,-429.8,31.5,14],[502.3,-424.8,30.3,14],[502.9,-419.8,24.0,14],[507.3,-414.7,10.1,14],[617.0,-436.2,15.1,18],[610.1,-431.1,29.0,18],[610.1,-426.1,29.0,18],[610.1,-421.0,29.0,18],[610.1,-416.0,29.0,18],[610.7,-410.9,27.7,18],[616.4,-405.9,16.4,18],[615.8,-400.8,17.7,18],[608.2,-395.8,32.8,18],[608.2,-390.8,32.8,18],[546.4,-419.8,12.6,11],[547.1,-414.7,13.9,11],[547.1,-409.7,13.9,11],[545.8,-404.6,11.3,11],[549.6,-399.6,34.0,11],[559.7,-394.5,39.1,11],[550.8,-389.5,18.9,11],[569.7,-389.5,8.8,11],[549.6,-384.5,3.8,11],[681.3,-403.4,17.7,16],[492.2,-397.1,7.6,14],[495.4,-392.0,13.9,14],[495.4,-387.0,13.9,14],[495.4,-381.9,13.9,14],[495.4,-376.9,13.9,14],[495.4,-371.8,13.9,14],[495.4,-366.8,13.9,14],[495.4,-361.8,13.9,14],[495.4,-356.7,13.9,14],[496.0,-351.7,12.6,14],[498.5,-346.6,5.0,14],[707.8,-387.0,12.6,18],[707.8,-381.9,12.6,18],[708.4,-376.9,13.9,18],[724.2,-371.8,15.1,18],[724.2,-366.8,15.1,18],[724.2,-361.8,15.1,18],[724.2,-356.7,15.1,18],[724.2,-351.7,15.1,18],[724.2,-346.6,15.1,18],[726.1,-341.6,13.9,18],[730.5,-336.5,25.2,18],[732.4,-331.5,21.4,18],[732.4,-326.5,21.4,18],[490.3,-329.0,8.8,11],[491.6,-323.9,41.6,11],[473.9,-318.9,16.4,11],[508.0,-318.9,21.4,11],[518.7,-313.8,17.7,11],[522.5,-308.8,7.6,11],[455.6,-315.1,7.6,22],[452.5,-310.1,18.9,22],[449.3,-305.0,7.6,22],[736.2,-315.1,21.4,16],[736.2,-310.1,36.6,16],[736.2,-305.0,36.6,16],[736.2,-300.0,36.6,16],[736.2,-294.9,36.6,16],[736.2,-289.9,36.6,16],[735.6,-284.8,30.3,16],[724.8,-279.8,3.8,16],[747.5,-279.8,3.8,16],[424.1,-297.5,22.7,14],[424.1,-292.4,35.3,14],[425.4,-287.4,32.8,14],[804.3,-286.1,44.1,18],[804.3,-281.1,44.1,18],[806.8,-276.0,36.6,18],[817.5,-271.0,7.6,18],[818.8,-265.9,7.6,18],[820.0,-260.9,5.0,18],[435.5,-268.5,60.5,11],[436.1,-263.4,61.8,11],[418.4,-258.4,24.0,11],[451.2,-258.4,13.9,11],[464.5,-258.4,5.0,11],[412.1,-253.3,6.3,11],[468.2,-253.3,5.0,11],[472.0,-248.3,5.0,11],[617.0,-257.1,5.0,22],[618.9,-252.1,39.1,22],[618.9,-247.0,39.1,22],[614.5,-242.0,47.9,22],[599.4,-236.9,20.2,22],[598.7,-231.9,16.4,22],[679.4,-253.3,36.6,14],[708.4,-253.3,8.8,14],[687.0,-248.3,51.7,14],[696.5,-243.2,32.8,14],[705.9,-238.2,13.9,14],[705.9,-233.2,13.9,14],[705.9,-228.1,13.9,14],[516.2,-248.3,15.1,22],[516.8,-243.2,16.4,22],[531.3,-238.2,45.4,22],[532.6,-233.2,47.9,22],[516.8,-228.1,16.4,22],[554.6,-228.1,11.3,22],[515.5,-223.1,13.9,22],[515.5,-218.0,13.9,22],[515.5,-213.0,13.9,22],[515.5,-207.9,11.3,22],[796.1,-235.7,10.1,16],[470.1,-207.9,13.9,22],[459.4,-202.9,35.3,22],[451.9,-197.8,20.2,22],[469.5,-197.8,12.6,22],[450.6,-192.8,17.7,22],[450.6,-187.8,17.7,22],[450.6,-182.7,17.7,22],[450.6,-177.7,17.7,22],[450.0,-172.6,18.9,22],[450.0,-167.6,18.9,22],[450.0,-162.5,18.9,22],[450.0,-157.5,18.9,22],[450.0,-152.5,18.9,22],[450.0,-147.4,18.9,22],[450.0,-142.4,18.9,22],[450.0,-137.3,18.9,22],[449.3,-132.3,17.7,22],[449.3,-127.2,17.7,22],[676.3,-176.4,5.0,11],[611.4,-171.4,13.9,11],[651.7,-171.4,54.2,11],[608.2,-166.3,7.6,11],[647.3,-166.3,60.5,11],[606.3,-161.3,3.8,11],[649.2,-161.3,56.7,11],[650.4,-156.2,54.2,11],[513.6,-173.9,10.1,22],[502.9,-168.8,41.6,22],[503.6,-163.8,42.9,22],[504.2,-158.8,44.1,22],[502.9,-153.7,41.6,22],[502.9,-148.7,41.6,22],[502.9,-143.6,41.6,22],[586.1,-173.9,13.9,16],[590.6,-168.8,12.6,16],[408.4,-166.3,3.8,11],[414.7,-161.3,24.0,11],[666.8,-132.3,13.9,14],[667.5,-127.2,15.1,14],[667.5,-122.2,15.1,14],[667.5,-117.1,15.1,14],[627.7,-112.1,89.5,14],[624.6,-107.1,90.8,14],[624.0,-102.0,92.0,14],[659.9,-97.0,17.7,14],[529.4,-114.6,29.0,11],[530.0,-109.6,15.1,11],[542.0,-109.6,3.8,11],[671.9,-59.1,6.3,18],[676.3,-54.1,7.6,18]], yK = (x, z) => Math.max(ground(x, z), 1.9) + .95, B = new Inst(), RF = new Inst(), WN = new Inst()
      for (const [x, z, w, h] of KJ) { const y = yK(x, z); B.add(x, y + h / 2, z, w, h, 5.2); RF.add(x, y + h + .25, z, w + .3, .5, 5.5); for (let f = 3.2; f < h - 1; f += 3.6) WN.add(x, y + f, z, w + .08, 1.3, 5.28) }
      g.add(B.mesh(M.kjW ??= std(0xcfc9bd, .85)), RF.mesh(M.kjR ??= std(0x767b82, .9), false), WN.mesh(M.kjG ??= std(0x55606e, .4), false))
      const ell = (cx, cz, rx, rz, w, hex) => rib(Array.from({ length: 40 }, (_, i) => [cx + Math.cos(i / 40 * 6.2832) * rx, cz + Math.sin(i / 40 * 6.2832) * rz]), w, yK, hex, true)
      ell(631.5, -317, 52, 31, 8, 0xb0644e); ell(631.5, -317, 30, 14, 34, 0x5f8c4c); rib([[631.5, -334], [631.5, -300]], .5, (x, z) => yK(x, z) + .05, 0xe9e6dc); ell(631.5, -317, 5, 5, .5, 0xe9e6dc)
      rib([[585, -362.5], [678, -362.5]], 6, (x, z) => yK(x, z) + 2.5, 0xa9a59b) }
    const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(P, 3)); bg.setAttribute('color', new T.Float32BufferAttribute(C, 3)); bg.setIndex(I); bg.computeVertexNormals(); { const nm = bg.attributes.normal; for (let i = 0; i < nm.count; i++) nm.setXYZ(i, 0, 1, 0) }
    const lm = new T.Mesh(bg, new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); lm.renderOrder = 4; lm.receiveShadow = true; g.add(lm)
  }
  // 부성중학교, 국립공주대 천안캠퍼스, 한국기술교육대 제2캠퍼스: 자리는 지도, 건물 모양은 일반적인 학교
  const gy2 = (x, z) => Math.max(ground(x, z), 1.9) + .3
  // 철길 동쪽 북부: 국립공주대 천안캠퍼스, 부대초, 부성중, 잠자리공원, 주택지 길. 카카오맵 지도 src/k8.jpg에서 딴 경계선·길·운동장·건물 자리를 바닥에 그림(입체 건물은 주택만 낮게).
  // K8 = 화면 px → 모델(3·4단지 동 7곳으로 맞춤, 동쪽 끝 오차 약 15m)
  {
    const K = (px, py) => [.87 * px - 27.2, .87 * py - 509.5]
    const X0 = 240, X1 = 1040, Z0 = -510, Z1 = 292, CW = 2048, S = CW / (X1 - X0), CH = Math.round((Z1 - Z0) * S)
    let sd = 41; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647
    const hS = (x, z) => { const u = (x + 729.2) / 1003.3, v = (z + 244) / 903, e = Math.min(u, 1 - u, v, 1 - v) * 1000; if (e <= 0) return -2.5; const k = Math.min(1, e / 60); return ground(x, z) * k - 2.3 * (1 - k) }
    const railX = z => { for (let i = 1; i < railLine.length; i++) if (z <= railLine[i][1]) { const a = railLine[i - 1], b = railLine[i]; return a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) } return 380 }
    const CAMP = [[415, 330], [480, 250], [560, 190], [600, 60], [640, 0], [1040, 0], [1060, 150], [1040, 300], [1150, 330], [1150, 470], [900, 490], [790, 510], [690, 515], [560, 500], [470, 430], [425, 380]]
    const ELEM = [[780, 520], [940, 520], [975, 640], [900, 662], [790, 640]], MID = [[560, 668], [640, 640], [735, 690], [745, 800], [560, 800]], PARK = [[527, 585], [640, 592], [600, 650], [560, 700], [527, 700]], EDU = [[690, 522], [770, 530], [782, 575], [700, 575]]
    const RD = [ // [점들, 폭]
      [[[300, 405], [430, 388], [480, 440], [560, 502], [690, 517], [790, 512], [900, 492], [1000, 482], [1150, 472]], 8], [[[340, 545], [520, 528], [610, 540], [700, 580], [760, 640], [800, 720], [830, 800], [800, 830]], 8], [[[345, 590], [525, 578]], 6], [[[318, 420], [350, 600], [375, 740], [390, 885]], 7],
      [[[940, 480], [960, 560], [985, 640], [1000, 740]], 10], [[[700, 520], [745, 600], [770, 690], [800, 720]], 7], [[[385, 420], [395, 535]], 5], [[[440, 400], [450, 532]], 5], [[[400, 595], [425, 800]], 5], [[[445, 590], [470, 810]], 5], [[[490, 585], [515, 815]], 5], [[[527, 580], [550, 830]], 6],
      [[[360, 650], [527, 640]], 5], [[[368, 700], [527, 690]], 5], [[[378, 760], [545, 750]], 5], [[[385, 820], [550, 810]], 5], [[[850, 660], [1000, 640], [1211, 560]], 6], [[[900, 662], [930, 760]], 5], [[[1040, 480], [1060, 600], [1100, 695]], 6], [[[1150, 472], [1211, 470]], 8]]
    const MAINR = [[560, 880], [700, 850], [800, 822], [900, 790], [1000, 740], [1100, 695], [1211, 655]]
    const cv = canvas(CW, CH, c => {
      const q = (px, py) => { const [x, z] = K(px, py); return [(x - X0) * S, (z - Z0) * S] }
      const path = pts => { c.beginPath(); pts.forEach((p, i) => { const [a, b] = q(p[0], p[1]); i ? c.lineTo(a, b) : c.moveTo(a, b) }) }
      const poly = (pts, fill, line, lw = .8) => { path(pts); c.closePath(); if (fill) { c.fillStyle = fill; c.fill() } if (line) { c.strokeStyle = line; c.lineWidth = lw * S; c.stroke() } }
      const rect = (a, b, d, e, fill, line) => poly([[a, b], [d, b], [d, e], [a, e]], fill, line, .5)
      const road = (pts, w, dash) => { c.lineJoin = c.lineCap = 'round'; path(pts); c.strokeStyle = '#d6d7d1'; c.lineWidth = (w + 3) * S; c.stroke(); path(pts); c.strokeStyle = '#6a6e74'; c.lineWidth = w * S; c.stroke(); if (dash) { c.lineCap = 'butt'; path(pts); c.setLineDash([3 * S, 3 * S]); c.strokeStyle = '#f1eedf'; c.lineWidth = .25 * S; c.stroke(); c.setLineDash([]) } }
      c.fillStyle = '#768a68'; c.fillRect(0, 0, CW, CH)
      for (let i = 0; i < 160; i++) { const a = 300 + rnd() * 950, b = rnd() * 900, w = 25 + rnd() * 50, h = 20 + rnd() * 40; rect(a, b, a + w, b + h, ['#7c906d', '#6f8562', '#80946f', '#718864'][i % 4]) }
      // 네이버 지도에서 딴 길·학교·공원 그림(emap.png, 범위 x 240~1040, z -510~292)
      if (em) c.drawImage(em, 0, 0, CW, CH)
      calm(c)
      { // 부성중학교(기존 학교): 네이버 지도(naver2)의 부지 경계와 운동장 자리. 차분한 색으로만
        const m = (x, z) => [(x - X0) * S, (z - Z0) * S], pl = pts => { c.beginPath(); pts.forEach((p, i) => { const [a, b] = m(p[0], p[1]); i ? c.lineTo(a, b) : c.moveTo(a, b) }); c.closePath() }
        pl(BSM); c.fillStyle = 'rgb(72,92,62)'; c.fill(); c.strokeStyle = 'rgba(196,202,186,.55)'; c.lineWidth = .7 * S; c.stroke()
        const [u, v] = m(508, 88); c.save(); c.translate(u, v); c.rotate(-.5); c.beginPath(); c.ellipse(0, 0, 33 * S, 20 * S, 0, 0, 7); c.fillStyle = '#857f69'; c.fill(); c.strokeStyle = '#9a8f7c'; c.lineWidth = 1.6 * S; c.stroke(); c.beginPath(); c.ellipse(0, 0, 24 * S, 12 * S, 0, 0, 7); c.fillStyle = '#5c7a52'; c.fill(); c.restore() }
    })
    const P = [], U = [], C = [], I2 = [], st = 6, nx = Math.round((X1 - X0) / st), nz = Math.round((Z1 - Z0) / st)
    const al = (x, z) => Math.max(0, Math.min(1, (x - railX(z) - 14) / 10, (X1 - x) / 40, (z - Z0) / 40))
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = X0 + (X1 - X0) * i / nx, z = Z0 + (Z1 - Z0) * j / nz; P.push(x, hS(x, z) + .9, z); U.push(i / nx, 1 - j / nz); C.push(1, 1, 1, al(x, z)) }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = X0 + (X1 - X0) * (i + .5) / nx, z = Z0 + (Z1 - Z0) * (j + .5) / nz; if (x < railX(z) + 10) continue; const a = j * (nx + 1) + i; I2.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2) }
    const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(P, 3)); bg.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); bg.setAttribute('color', new T.Float32BufferAttribute(C, 4)); bg.setIndex(I2); bg.computeVertexNormals()
    const sm = new T.Mesh(bg, new T.MeshStandardMaterial({ map: tex(cv, true, false), roughness: 1, vertexColors: true, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); sm.receiveShadow = true; sm.renderOrder = 2; g.add(sm)
    // 주택지의 낮은 집(자리와 층수는 어림): 길과 학교·공원을 피해 놓는다
    // 주택지의 낮은 집: 네이버 그림에서 빈 땅(길·학교·공원이 아닌 곳)에만 놓는다
    const ed = (() => { if (!em) return null; const e = document.createElement('canvas'); e.width = em.width; e.height = em.height; const x2 = e.getContext('2d', { willReadFrequently: true }); x2.drawImage(em, 0, 0); return x2.getImageData(0, 0, e.width, e.height) })()
    const free = (x, z) => { if (!ed) return false; const u = Math.floor((x - X0) / (X1 - X0) * ed.width), v = Math.floor((z - Z0) / (Z1 - Z0) * ed.height); return u >= 0 && v >= 0 && u < ed.width && v < ed.height && Math.abs(ed.data[(v * ed.width + u) * 4] - 204) < 5 && Math.abs(ed.data[(v * ed.width + u) * 4 + 2] - 193) < 5 && ed.data[(v * ed.width + u) * 4 + 3] > 240 }
    M.school ??= std(0x9ea39b, .9); for (const [a, b, d, e, f] of [[560, 574, 112, 188, 4], [444, 484, 133, 146, 3], [543, 556, 174, 192, 2]]) bld(a, b, d, e, hS((a + b) / 2, (d + e) / 2) + .9, f, 'school', 3.6)
    const inB = (x, z) => { let k = false; for (let i = 0, j = BSM.length - 1; i < BSM.length; j = i++) { const a = BSM[i], b = BSM[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) k = !k } return k }
    const zone = [[262, 440, -151, 215], [440, 925, -76, 170]]
    for (let i = 0, n = 0; i < 1500 && n < 120; i++) { const x = 260 + rnd() * 680, z = -160 + rnd() * 380; if (!zone.some(([a, b, c2, d2]) => x > a && x < b && z > c2 && z < d2) || x < railX(z) + 40 || cleared(x, z, 9) || inB(x, z) || [[12, 0], [-12, 0], [0, 12], [0, -12]].some(([a, b]) => inB(x + a, z + b))) continue; const w = 9 + rnd() * 5, d = 8 + rnd() * 4; if (![[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]].every(([a, b]) => free(x + a * (w / 2 + 3), z + b * (d / 2 + 3)))) continue; bld(x - w / 2, x + w / 2, z - d / 2, z + d / 2, hS(x, z) + .9, 1 + (rnd() * 3 | 0), n % 3 ? 'cream' : 'brick', 3.3); n++ }
  }
  // 2단지 남쪽 ~ 삼성대로: 카카오맵(지도·스카이뷰)에서 딴 도로, 한국기술교육대 제2캠퍼스, 천안오성고, 휴먼빌 예정지.
  // K = 지도 화면 px → 모델(1·2단지 동 12곳으로 맞춤, 오차 약 5m). 땅은 깨끗한 그림 한 장을 지형에 덮는다
  {
    const K = (px, py) => [.8225 * px - .00316 * py - 360.7, .00316 * px + .8225 * py + 398]
    const X0 = -270, X1 = 290, Z0 = 556, Z1 = 1125, S = 2048 / (X1 - X0), CH = Math.round((Z1 - Z0) * S)
    const hS = (x, z) => { const u = (x + 729.2) / 1003.3, v = (z + 244) / 903, e = Math.min(u, 1 - u, v, 1 - v) * 1000; if (e <= 0) return -2.5; const k = Math.min(1, e / 60); return ground(x, z) * k - 2.3 * (1 - k) }
    const cv = canvas(2048, CH, c => {
      const q = (px, py) => { const [x, z] = K(px, py); return [(x - X0) * S, (z - Z0) * S] }
      const path = pts => { c.beginPath(); pts.forEach((p, i) => { const [a, b] = q(p[0], p[1]); i ? c.lineTo(a, b) : c.moveTo(a, b) }) }
      const poly = (pts, fill, line) => { path(pts); c.closePath(); c.fillStyle = fill; c.fill(); if (line) { c.strokeStyle = line; c.lineWidth = .5 * S; c.stroke() } }
      const rect = (a, b, d, e, fill, line) => poly([[a, b], [d, b], [d, e], [a, e]], fill, line)
      const road = (pts, w, dash) => { c.lineJoin = c.lineCap = 'round'; path(pts); c.strokeStyle = '#d3d5d0'; c.lineWidth = (w + 3) * S; c.stroke(); c.strokeStyle = '#6a6e74'; c.lineWidth = w * S; c.stroke(); if (dash) { c.lineCap = 'butt'; c.setLineDash([3 * S, 3 * S]); c.strokeStyle = '#f1eedf'; c.lineWidth = .22 * S; c.stroke(); c.setLineDash([]) } }
      const stalls = (a, b, d, e) => { rect(a, b, d, e, '#7b7f85'); c.strokeStyle = 'rgba(245,245,240,.75)'; c.lineWidth = .15 * S; for (let x = a + 3; x < d - 1; x += 3.1) { const [u0, v0] = q(x, b + 1), [u1, v1] = q(x, e - 1); c.beginPath(); c.moveTo(u0, v0); c.lineTo(u1, v1); c.stroke() } }
      const dots = (a, b, d, e, n, col) => { for (let i = 0; i < n; i++) { const [u, v] = q(a + rnd() * (d - a), b + rnd() * (e - b)), r = (2.2 + rnd() * 2) * S; c.fillStyle = col[i % col.length]; c.beginPath(); c.arc(u, v, r, 0, 7); c.fill() } }
      c.fillStyle = '#8fa27d'; c.fillRect(0, 0, 2048, CH)
      // 밭과 풀밭
      for (const [a, b, d, e, k] of [[450, 245, 560, 330, '#9bad86'], [470, 340, 600, 430, '#869a74'], [640, 250, 780, 360, '#98aa84'], [650, 372, 790, 440, '#8a9d78'], [110, 590, 300, 660, '#98aa84'], [120, 670, 330, 760, '#879b75'], [400, 600, 450, 760, '#97a983'], [20, 860, 900, 900, '#8a9d78']]) rect(a, b, d, e, k)
      dots(445, 240, 795, 445, 46, ['#6f8a5f', '#7b9569', '#668257']); dots(110, 585, 335, 765, 34, ['#6f8a5f', '#7b9569']); dots(385, 590, 452, 765, 14, ['#6f8a5f', '#7b9569'])
      // 네이버 지도에서 딴 길·학교 부지·녹지·삼성대로(smap.png). 휴먼빌 예정지는 색 없이 옅은 경계선만(팀장님 지시)
      if (sm2) c.drawImage(sm2, 0, 0, 2048, CH)
      calm(c)
      { // 2단지 남쪽 유치원 예정 필지: 2단지 공식 배치도의 자리(15m 도로 남쪽, 한기대 제2캠퍼스 동쪽). 잔디만
        const m = (x, z) => [(x - X0) * S, (z - Z0) * S]; c.beginPath(); KG.forEach((p, i) => { const [a, b] = m(p[0], p[1]); i ? c.lineTo(a, b) : c.moveTo(a, b) }); c.closePath(); c.fillStyle = 'rgb(70,90,60)'; c.fill(); c.strokeStyle = 'rgba(190,196,180,.5)'; c.lineWidth = .6 * S; c.stroke() }
    })
    const P = [], U = [], C = [], I = [], st = 6, nx = Math.round((X1 - X0) / st), nz = Math.round((Z1 - Z0) / st), keep = (x, z) => !(x < -96 && z < 726) && !(x < 16 && z < 588)
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = X0 + (X1 - X0) * i / nx, z = Z0 + (Z1 - Z0) * j / nz; P.push(x, hS(x, z) + .9, z); U.push(i / nx, 1 - j / nz); C.push(1, 1, 1, Math.min(1, (x - X0) / 30, (X1 - x) / 18, x < -96 ? (z - 726) / 6 + 1 : 1)) }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = X0 + (X1 - X0) * (i + .5) / nx, z = Z0 + (Z1 - Z0) * (j + .5) / nz; if (!keep(x, z)) continue; const a = j * (nx + 1) + i; I.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2) }
    const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(P, 3)); bg.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); bg.setAttribute('color', new T.Float32BufferAttribute(C, 4)); bg.setIndex(I); bg.computeVertexNormals()
    const sm = new T.Mesh(bg, new T.MeshStandardMaterial({ map: tex(cv, true, false), roughness: 1, vertexColors: true, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); sm.receiveShadow = true; sm.renderOrder = 2; g.add(sm)
    // 건물: 지도의 건물 자리, 층수는 스카이뷰를 보고 어림
    const kb = (a, b, d, e, fl, wall, fh) => { const [x0, z0] = K(a, b), [x1, z1] = K(d, e); bld(x0, x1, z0, z1, hS((x0 + x1) / 2, (z0 + z1) / 2) + .9, fl, wall, fh) }
    kb(367, 272, 386, 318, 3); kb(338, 390, 360, 414, 2); kb(363, 388, 416, 422, 6); kb(340, 425, 400, 447, 4, 'brick'); kb(503, 432, 544, 452, 1) // 한국기술교육대 제2캠퍼스
    kb(182, 438, 242, 456, 4); kb(182, 456, 204, 503, 4); kb(247, 428, 288, 455, 2, 'brick', 5); kb(225, 540, 256, 565, 3) // 천안오성고
  }
  // 철길 동쪽(부성지구): 카카오맵 지도에서 딴 하천, 도로, 무당벌레공원, 천안중앙교회, 한라비발디 자리. 남쪽 끝은 삼성대로.
  // K6 = 지도 화면 px → 모델(1·2단지 동 13곳으로 맞춤, 오차 약 5m)
  {
    const K = (px, py) => [.83526 * px - .002514 * py - 364.2, .002514 * px + .83526 * py + 203.8]
    const X0 = 262, X1 = 1000, Z0 = 262, Z1 = 1125, CW = 2048, S = CW / (X1 - X0), CH = Math.round((Z1 - Z0) * S)
    let sd = 11; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647
    const hS = (x, z) => { const u = (x + 729.2) / 1003.3, v = (z + 244) / 903, e = Math.min(u, 1 - u, v, 1 - v) * 1000; if (e <= 0) return -2.5; const k = Math.min(1, e / 60); return ground(x, z) * k - 2.3 * (1 - k) }
    const railX = z => { for (let i = 1; i < railLine.length; i++) if (z <= railLine[i][1]) { const a = railLine[i - 1], b = railLine[i]; return a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) } return 380 }
    const cv = canvas(CW, CH, c => {
      const q = (px, py) => { const [x, z] = K(px, py); return [(x - X0) * S, (z - Z0) * S] }
      const path = pts => { c.beginPath(); pts.forEach((p, i) => { const [a, b] = q(p[0], p[1]); i ? c.lineTo(a, b) : c.moveTo(a, b) }) }
      const poly = (pts, fill, line) => { path(pts); c.closePath(); c.fillStyle = fill; c.fill(); if (line) { c.strokeStyle = line; c.lineWidth = .5 * S; c.stroke() } }
      const road = (pts, w, dash) => { c.lineJoin = c.lineCap = 'round'; path(pts); c.strokeStyle = '#d3d5d0'; c.lineWidth = (w + 3) * S; c.stroke(); c.strokeStyle = '#6a6e74'; c.lineWidth = w * S; c.stroke(); if (dash) { c.lineCap = 'butt'; c.setLineDash([3 * S, 3 * S]); c.strokeStyle = '#f1eedf'; c.lineWidth = .22 * S; c.stroke(); c.setLineDash([]) } }
      const dots = (a, b, d, e, n, col) => { for (let i = 0; i < n; i++) { const [u, v] = q(a + rnd() * (d - a), b + rnd() * (e - b)), r = (2.2 + rnd() * 2) * S; c.fillStyle = col[i % col.length]; c.beginPath(); c.arc(u, v, r, 0, 7); c.fill() } }
      c.fillStyle = '#768a68'; c.fillRect(0, 0, CW, CH)
      // 필지 얼룩(빈 땅과 풀밭)
      for (let i = 0; i < 90; i++) { const a = 780 + rnd() * 440, b = 60 + rnd() * 1030, w = 22 + rnd() * 40, h = 18 + rnd() * 30; poly([[a, b], [a + w, b], [a + w, b + h], [a, b + h]], ['#7c906d', '#6f8562', '#80946f', '#718864'][i % 4]) }
      // 네이버 지도에서 딴 길·하천·공원(emap2.png)
      if (em2) c.drawImage(em2, 0, 0, CW, CH)
      calm(c)
    })
    const P = [], U = [], C = [], I2 = [], st = 6, nx = Math.round((X1 - X0) / st), nz = Math.round((Z1 - Z0) / st)
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = X0 + (X1 - X0) * i / nx, z = Z0 + (Z1 - Z0) * j / nz; P.push(x, hS(x, z) + .9, z); U.push(i / nx, 1 - j / nz); C.push(1, 1, 1, Math.max(0, Math.min(1, (x - railX(z) - 14) / 10, (X1 - x) / 40, (z - Z0) / 30))) }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = X0 + (X1 - X0) * (i + .5) / nx, z = Z0 + (Z1 - Z0) * (j + .5) / nz; if (x < railX(z) + 10) continue; const a = j * (nx + 1) + i; I2.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2) }
    const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(P, 3)); bg.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); bg.setAttribute('color', new T.Float32BufferAttribute(C, 4)); bg.setIndex(I2); bg.computeVertexNormals()
    const sm = new T.Mesh(bg, new T.MeshStandardMaterial({ map: tex(cv, true, false), roughness: 1, vertexColors: true, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); sm.receiveShadow = true; sm.renderOrder = 2; g.add(sm)
    const kb = (a, b, d, e, fl, wall, fh) => { const [x0, z0] = K(a, b), [x1, z1] = K(d, e); bld(x0, x1, z0, z1, hS((x0 + x1) / 2, (z0 + z1) / 2) + .9, fl, wall, fh) }
    for (const [a, b] of [[905, 262], [925, 270], [955, 262], [905, 330], [935, 345], [965, 362], [960, 300], [985, 306], [1100, 395], [1030, 418], [1120, 330], [1062, 290], [1180, 300], [1190, 400]]) kb(a - 6, b - 5, a + 6, b + 5, 1 + (a % 2), a % 3 ? 'cream' : 'brick', 3.3) // 단독주택지
    kb(925, 700, 968, 745, 3, 'brick', 4.5) // 천안중앙교회
    kb(1050, 735, 1090, 758, 4); kb(1125, 765, 1165, 790, 5); kb(1050, 812, 1095, 845, 3); kb(1018, 860, 1036, 890, 7); kb(1170, 825, 1215, 850, 4); kb(930, 800, 990, 830, 2); kb(1060, 915, 1100, 950, 4); kb(940, 915, 985, 945, 3) // 남쪽 상가와 시설
  }
  // 4단지 북쪽(26m 도로 건너, 라크원 둘레~철길): 카카오맵 지도·스카이뷰(src/k7.jpg, k7s.jpg)에서 딴 지금 모습 = 논, 농로, 하천 두 줄기.
  // K7 = 화면 px → 모델(4단지 동 4곳, 라크원 경계, 철길로 맞춤, 오차 약 8m). 개발 계획은 자료로 확인된 것이 없어 그리지 않음.
  {
    const K = (px, py) => [.885 * px - 735, .885 * py - 804.4]
    const X0 = -700, X1 = 300, Z0 = -770, Z1 = -118, CW = 3072, S = CW / (X1 - X0), CH = Math.round((Z1 - Z0) * S)
    let sd = 23; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647
    const hS = (x, z) => { const u = (x + 729.2) / 1003.3, v = (z + 244) / 903, e = Math.min(u, 1 - u, v, 1 - v) * 1000; if (e <= 0) return -2.5; const k = Math.min(1, e / 60); return ground(x, z) * k - 2.3 * (1 - k) }
    const railX = z => { for (let i = 1; i < railLine.length; i++) if (z <= railLine[i][1]) { const a = railLine[i - 1], b = railLine[i]; return a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) } return 380 }
    const R26 = ROADS.find(r => r[0] === '북쪽 26m 도로')[3], zRoad = x => { if (x <= R26[0][0]) return R26[0][1]; for (let i = 1; i < R26.length; i++) if (x <= R26[i][0]) { const a = R26[i - 1], b = R26[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]) } return R26.at(-1)[1] }
    const LAKE = [[0, 400], [30, 408], [150, 430], [240, 520], [330, 640], [400, 690], [415, 790], [0, 790]] // 호수 쪽(업성수변로 서쪽)은 덮지 않음
    const DS = DSP
    const cv = canvas(CW, CH, c => {
      const q = (px, py) => { const [x, z] = K(px, py); return [(x - X0) * S, (z - Z0) * S] }
      const path = pts => { c.beginPath(); pts.forEach((p, i) => { const [a, b] = q(p[0], p[1]); i ? c.lineTo(a, b) : c.moveTo(a, b) }) }
      const line = (pts, w, col) => { c.lineJoin = c.lineCap = 'round'; path(pts); c.strokeStyle = col; c.lineWidth = w * S; c.stroke() }
      c.fillStyle = '#a9a67c'; c.fillRect(0, 0, CW, CH)
      // 논: 농로 방향(북동-남서)에 맞춘 긴 필지, 겨울 논 색
      const col = ['#aea984', '#a9a67c', '#a3a57c', '#aca680', '#9da078', '#a6a07a', '#a9aa82', '#a09d78'], ux = .8, uy = -.6, vx = .6, vy = .8
      for (let a = -1100; a < 1100; a += 74) for (let b = -200; b < 1500; b += 21) { const j = 0, P = [[a, b + j], [a + 74, b + j], [a + 74, b + 21 + j], [a, b + 21 + j]].map(([m, n]) => [(m * ux + n * vx) * S + CW * .3, (m * uy + n * vy) * S]); c.beginPath(); P.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fillStyle = col[rnd() * col.length | 0]; c.fill(); c.strokeStyle = '#8b8a66'; c.lineWidth = .7 * S; c.stroke()
        if (rnd() < .5) { c.strokeStyle = 'rgba(120,118,84,.35)'; c.lineWidth = .35 * S; for (let k = 1; k < 6; k++) { c.beginPath(); c.moveTo(P[0][0] + (P[3][0] - P[0][0]) * k / 6, P[0][1] + (P[3][1] - P[0][1]) * k / 6); c.lineTo(P[1][0] + (P[2][0] - P[1][0]) * k / 6, P[1][1] + (P[2][1] - P[1][1]) * k / 6); c.stroke() } } }
      // 밭과 풀밭, 비닐하우스 자리
      for (const [P, f] of [[[[560, 215], [640, 300], [612, 318], [545, 262]], '#c2a57c'], [[[640, 160], [735, 215], [722, 240], [628, 185]], '#c9cbc4'], [[[20, 300], [110, 290], [130, 400], [40, 410]], '#c7a377'], [[[230, 350], [320, 362], [305, 420], [225, 410]], '#c5b08a'], [[[780, 545], [905, 660], [910, 760], [785, 765]], '#93a070'], [[[880, 480], [945, 462], [1000, 640], [905, 650]], '#99a377']]) { path(P); c.closePath(); c.fillStyle = f; c.fill() }
      // 공장·식당 마당(북서쪽 길가)
      for (const P of [[[60, 50], [230, 40], [240, 120], [70, 130]], [[270, 120], [345, 130], [335, 185], [262, 175]], [[70, 200], [130, 200], [135, 262], [75, 262]]]) { path(P); c.closePath(); c.fillStyle = '#c9c8c0'; c.fill() }
      // 업성수변로(호숫가 큰길)
      // 네이버 지도(src/naver1.png, naver2.png → src/naver_mk.py)에서 색으로 딴 하천·둑·길·라크원 동쪽 조성지(공원, 물길, 필지). 3·4단지 15개 동으로 맞춤(오차 약 2m)
      if (nm) c.drawImage(nm, 0, (-707 - Z0) * S, CW, (-118 + 707) * S)
      // 더샵 천안라크원 공식 배치도(db_map.jpg, src/lakone_official.jpg → lk.jpg): 사업구역과 양쪽 하천, 유수지, 완충녹지, 동쪽 계획 구역. 글자·범례·구역선은 지우고 옅게. 26m 도로 교차로·라크원 경계로 맞춤(오차 5~10m)
      calm(c)
      if (lkImg) { c.save(); c.beginPath(); [[-327.7, -80.4], [-326.6, -203.8], [-350.0, -211.3], [-349.1, -316.0], [-304.8, -443.1], [-275.2, -547.7], [-253.4, -566.4], [-217.5, -566.3], [-146.3, -472.6], [-42.9, -360.2], [91.0, -449.7], [119.7, -449.6], [137.0, -359.8], [150.4, -247.6], [165.7, -135.4], [167.0, -79.3]].forEach(([x, z], i) => i ? c.lineTo((x - X0) * S, (z - Z0) * S) : c.moveTo((x - X0) * S, (z - Z0) * S)); c.closePath(); c.clip(); c.drawImage(lkImg, (-520 - X0) * S, (-640 - Z0) * S, 680 * S, 530 * S); c.restore() }
      // 하천: 라크원 서쪽 줄기(성환천 쪽으로)와 북동쪽 줄기(철길 옆으로 내려감)
      // 농로
    })
    const P = [], U = [], C = [], I2 = [], st = 6, nx = Math.round((X1 - X0) / st), nz = Math.round((Z1 - Z0) / st), lk = LAKE.map(([a, b]) => K(a, b))
    const al = (x, z) => inside(lk, x, z) ? 0 : Math.max(0, Math.min(1, (railX(z) - 9 - x) / 8, (zRoad(x) - 12.5 - z) / 6, (x - X0) / 60, (z - Z0) / 60))
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = X0 + (X1 - X0) * i / nx, z = Z0 + (Z1 - Z0) * j / nz; P.push(x, hS(x, z) + .9, z); U.push(i / nx, 1 - j / nz); C.push(1, 1, 1, al(x, z)) }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = X0 + (X1 - X0) * (i + .5) / nx, z = Z0 + (Z1 - Z0) * (j + .5) / nz; if (al(x, z) <= 0 && al(x - st, z - st) <= 0 && al(x + st, z + st) <= 0) continue; const a = j * (nx + 1) + i; I2.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2) }
    const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(P, 3)); bg.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); bg.setAttribute('color', new T.Float32BufferAttribute(C, 4)); bg.setIndex(I2); bg.computeVertexNormals()
    const sm = new T.Mesh(bg, new T.MeshStandardMaterial({ map: tex(cv, true, false), roughness: 1, vertexColors: true, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); sm.receiveShadow = true; sm.renderOrder = 2; g.add(sm)
    const kb = (a, b, d, e, fl, wall, fh) => { const [x0, z0] = K(a, b), [x1, z1] = K(d, e); bld(x0, x1, z0, z1, hS((x0 + x1) / 2, (z0 + z1) / 2) + .9, fl, wall, fh) }
    kb(85, 60, 150, 105, 1, 'cream', 6); kb(165, 62, 215, 100, 1, 'cream', 6); kb(282, 135, 322, 165, 1, 'cream', 5); kb(85, 212, 118, 240, 1, 'brick', 4) // 길가 공장과 식당(자리만 지도 기준)
  }
  // 하나로마트(천안농협 하나로마트 성성점, 업성수변로 94): 지도 위성 사진에서 딴 자리와 크기.
  // 서쪽 매장동(흰 외벽, 지붕 조경), 동쪽 옥상 주차장, 서쪽 길가의 넓은 주차장
  const ob = (m, cx, cz, l, d, r, y0, h, rx = 0) => (I[m] ??= new Inst()).add(cx, y0 + h / 2, cz, l, h, d, -r, rx), U = r => [Math.cos(r), Math.sin(r)]
  // 4단지 북동쪽 저류지: 공식 3·4단지 배치도대로 물 없이 잔디 저류지(팀장님: 파란색 금지, 공식 자료 표현 우선). 자리는 배치도의 도로·대지경계 사이
  M.deck = std(0xb9bcc0, .9); M.red = std(0xc4574a, .8); M.grey = std(0x80858b, .85); M.dk = std(0x2b2f34, .6); M.net = std(0x2f5a3c, .7); M.asph2 = std(0x55585d, .95); M.paint = std(0xf1f1ec, .8)
  {
    // 공식 5·6단지 배치도의 위성사진 그대로: 필지 바닥은 mid.jpg에 사진을 깔고, 건물은 사진의 자리(약 61×60m, 4.5도 기움)에 한 덩어리, 지붕은 사진을 바로 펴서 얹음(hn.jpg)
    const r = .078, cx = -314.3, cz = 156, y = Math.max(ground(-334, 156), ground(-300, 156)) + .2, u = U(r)
    ob('white', cx, cz, 61, 60, r, y - 2, 11.6); ob('band', cx, cz, 61.15, 60.15, r, y + .6, 3); ob('nh', cx, cz, 61.2, 60.2, r, y + 8.2, 1.4)
    { const rm = new T.Mesh(new T.PlaneGeometry(61, 60), new T.MeshStandardMaterial({ map: hnImg, roughness: .95 })); hnImg.colorSpace = T.SRGBColorSpace; hnImg.anisotropy = 8; rm.rotation.order = 'YXZ'; rm.rotation.y = -r; rm.rotation.x = -Math.PI / 2; rm.position.set(cx, y + 9.65, cz); rm.receiveShadow = true; g.add(rm) }
    for (const [a, b, w, d, h] of [[-23, -20, 13, 17, 2.4], [-23, 21, 13, 16, 2.4], [-3, -19, 9, 12, 1.6]]) ob('white', cx + u[0] * a - u[1] * b, cz + u[1] * a + u[0] * b, w, d, r, y + 9.6, h) // 옥상의 높은 덩어리
    const st = tex(canvas(1024, 160, (c) => { c.fillStyle = '#1f8a4c'; c.fillRect(0, 0, 1024, 160); c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.font = '900 96px Pretendard, "Noto Sans KR", sans-serif'; c.textAlign = 'center'; c.fillText('NH 하나로마트', 512, 84) }), true, false)
    const sm = new T.Mesh(new T.PlaneGeometry(30, 4.7), glow(new T.MeshStandardMaterial({ map: st, emissiveMap: st, roughness: .6 }), 0xffffff, 1)); sm.position.set(cx - u[0] * 30.9, y + 6.4, cz - u[1] * 30.9); sm.rotation.y = -Math.PI / 2 - r; g.add(sm)
    // 주차장: 사진의 주차 칸 자리에만 듬성듬성 (세로 열은 동서로, 아래 줄은 남북으로 선 차)
    for (const [x0, x1, z0, z1] of [[-363.5, -358.5, 130, 132.4], [-363.5, -358.5, 132.4, 134.8], [-363.5, -358.5, 134.8, 137.2], [-363.5, -358.5, 137.2, 139.6], [-363.5, -358.5, 139.6, 142.0], [-358.5, -353.5, 130, 132.4], [-358.5, -353.5, 132.4, 134.8], [-358.5, -353.5, 134.8, 137.2], [-358.5, -353.5, 137.2, 139.6], [-358.5, -353.5, 139.6, 142.0], [-385.5, -380.5, 153, 155.4], [-385.5, -380.5, 155.4, 157.8], [-385.5, -380.5, 157.8, 160.2], [-385.5, -380.5, 160.2, 162.6], [-385.5, -380.5, 162.6, 165.0], [-380.5, -375.5, 153, 155.4], [-380.5, -375.5, 155.4, 157.8], [-380.5, -375.5, 157.8, 160.2], [-380.5, -375.5, 160.2, 162.6], [-380.5, -375.5, 162.6, 165.0], [-367.5, -362.5, 153, 155.4], [-367.5, -362.5, 155.4, 157.8], [-367.5, -362.5, 157.8, 160.2], [-367.5, -362.5, 160.2, 162.6], [-367.5, -362.5, 162.6, 165.0], [-367.5, -362.5, 165.0, 167.4], [-362.5, -357.5, 153, 155.4], [-362.5, -357.5, 155.4, 157.8], [-362.5, -357.5, 157.8, 160.2], [-362.5, -357.5, 160.2, 162.6], [-362.5, -357.5, 162.6, 165.0], [-362.5, -357.5, 165.0, 167.4], [-380, -375, 128, 130.4], [-380, -375, 130.4, 132.8], [-380, -375, 132.8, 135.2], [-380, -375, 135.2, 137.6], [-380, -375, 137.6, 140.0], [-372, -369.5, 121.8, 126.8], [-369.5, -367.0, 121.8, 126.8], [-367.0, -364.5, 121.8, 126.8], [-364.5, -362.0, 121.8, 126.8], [-362.0, -359.5, 121.8, 126.8], [-359.5, -357.0, 121.8, 126.8], [-357.0, -354.5, 121.8, 126.8], [-354.5, -352.0, 121.8, 126.8], [-352.0, -349.5, 121.8, 126.8], [-349.5, -347.0, 121.8, 126.8], [-388, -385.5, 171.2, 176.2], [-385.5, -383.0, 171.2, 176.2], [-383.0, -380.5, 171.2, 176.2], [-380.5, -378.0, 171.2, 176.2], [-378.0, -375.5, 171.2, 176.2], [-375.5, -373.0, 171.2, 176.2], [-373.0, -370.5, 171.2, 176.2], [-370.5, -368.0, 171.2, 176.2], [-368.0, -365.5, 171.2, 176.2], [-365.5, -363.0, 171.2, 176.2], [-363.0, -360.5, 171.2, 176.2]]) if (rnd() < .36) PARKED.push([(x0 + x1) / 2, ground((x0 + x1) / 2, (z0 + z1) / 2) + .12, (z0 + z1) / 2, x1 - x0 > z1 - z0 ? Math.PI / 2 * (rnd() < .5 ? 1 : -1) : (rnd() < .5 ? 0 : Math.PI)])
    // 3·4단지 동쪽과 부성역 앞 주차장(공식 배치도의 자리)
    // (주차장 3곳은 공식 배치도 바닥 그림 그대로 보이게 둔다: 따로 만든 주차장은 자리가 달라 뺌)
  }
  // 골프연습장(업성수변로 건너 호숫가): 남서쪽 빨간 지붕 타석 건물에서 북동쪽으로 치는 그물 연습장. 위성 사진에서 딴 모양
  {
    const F = [[-580.2, 182.1], [-550.2, 136.5], [-525.2, 98.6], [-502.3, 67], [-474.2, 80.7], [-483.5, 94], [-504.8, 110.1], [-510.7, 148.1], [-517.9, 165], [-531.7, 205.1]], gy = Math.max(...F.map(p => ground(p[0], p[1])), 1.9) + .45, H = 28
    for (const [poly, m, dy] of [[F, std(0x2f7d43, 1), 0], [[F[0], F[1], [-512, 150], F[8], F[9]], std(0x256b39, 1), .05]]) { const sh = new T.Mesh(new T.ShapeGeometry(new T.Shape(poly.map(([x, z]) => new T.Vector2(x, -z)))), m); sh.rotation.x = -Math.PI / 2; sh.position.y = gy + dy; sh.receiveShadow = true; sh.renderOrder = 3; g.add(sh) }
    { const land = [[-512, 50], [-542.8, 92.8], [-574.2, 136.3], [-601, 174.2], [-604, 192.6], [-599, 240.6], [-572, 268], [-535, 272], [-500, 250], [-480, 150], [-468, 60]], sh = new T.Mesh(new T.ShapeGeometry(new T.Shape(land.map(([x, z]) => new T.Vector2(x, -z)))), std(0x4f6a41, 1)); sh.rotation.x = -Math.PI / 2; sh.position.y = 2.05; sh.receiveShadow = true; sh.renderOrder = 2; g.add(sh) } // 호숫가 땅(위성 사진의 물가 선)
    // 거리 표시선과 표지
    const hd = [.455, -.89], tc = [-556, 193.6]; for (const dd of [40, 70, 100]) ob('paint', tc[0] + hd[0] * dd, tc[1] + hd[1] * dd, dd > 80 ? 22 : 34, .5, .472, gy + .06, .06)
    // 타석 건물: 3층 타석(필드 쪽이 열림), 짙은 지붕(팀장님: 빨간 지붕은 너무 눈에 띔)
    const r = .472, c = [-559.5, 201], n = [-hd[0], -hd[1]]
    ob('cream', c[0], c[1], 52, 15, r, gy - 2, 12.5); ob('dk', c[0] + hd[0] * 7.3, c[1] + hd[1] * 7.3, 50, .6, r, gy + .3, 9.6); for (let f = 0; f <= 3; f++) ob('white', c[0] + hd[0] * 7.7, c[1] + hd[1] * 7.7, 52, 1.2, r, gy + f * 3.3 - .2, .5); for (let i = -6; i <= 6; i++) ob('white', c[0] + Math.cos(r) * i * 4.25 + hd[0] * 7.7, c[1] + Math.sin(r) * i * 4.25 + hd[1] * 7.7, .35, 1, r, gy, 10.2)
    for (const s of [-1, 1]) ob('dk', c[0] + hd[0] * s * 4.4, c[1] + hd[1] * s * 4.4, 54, 9.6, r, gy + 11.4, .5, s * .2 * 1)
    ob('dk', c[0] + n[0] * 14, c[1] + n[1] * 14, 30, 13, r, gy + 5.2, .5); ob('cream', c[0] + n[0] * 14, c[1] + n[1] * 14, 29, 12, r, gy - 2, 7.3)
    // 그물: 가장자리 기둥과 옆·위 그물
    const net = new T.MeshBasicMaterial({ color: 0x3f9a8c, transparent: true, opacity: .2, side: T.DoubleSide, depthWrite: false }), wall = [], hAt = p => { const dd = (p[0] - tc[0]) * hd[0] + (p[1] - tc[1]) * hd[1]; return 15 + Math.min(1, Math.max(0, dd / 45)) * (H - 15) }
    F.forEach((a, i) => { const b = F[(i + 1) % F.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(l / 16)); if (i === F.length - 1) return; for (let t = 0; t < k; t++) { const p = [a[0] + (b[0] - a[0]) * t / k, a[1] + (b[1] - a[1]) * t / k], q = [a[0] + (b[0] - a[0]) * (t + 1) / k, a[1] + (b[1] - a[1]) * (t + 1) / k], hp = hAt(p), hq = hAt(q); ob('net', p[0], p[1], .45, .45, 0, gy, hp); wall.push(p[0], gy, p[1], q[0], gy, q[1], q[0], gy + hq, q[1], p[0], gy, p[1], q[0], gy + hq, q[1], p[0], gy + hp, p[1]) } })
    { const top = [], cx = F.reduce((s, p) => s + p[0], 0) / F.length, cz = F.reduce((s, p) => s + p[1], 0) / F.length, cc = [cx, cz]; F.forEach((a, i) => { const b = F[(i + 1) % F.length]; top.push(a[0], gy + hAt(a), a[1], b[0], gy + hAt(b), b[1], cx, gy + hAt(cc), cz) }); wall.push(...top) }
    const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.Float32BufferAttribute(wall, 3)); const nm = new T.Mesh(wg, net); nm.renderOrder = 6; g.add(nm)
    // 길가 식당가와 주차장, 카페
    // 위성 사진(6단지 공식 배치도 그림, 지도)의 자리: 그물 옆 식당 6동과 넓은 주차장
    const shop = (x, z, l, d, r, y0, fl, wall = 'cream', top = 'grey') => { const h = fl * 4; ob(wall, x, z, l, d, r, y0 - 2, h + 2.4); ob(top, x, z, l + .8, d + .8, r, y0 + h + .4, .45); for (let f = 0; f < fl; f++) ob('band', x, z, l + .25, d + .25, r, y0 + f * 4 + .7, 2.4); for (const sx of [-1, 1]) for (const sz of [-1, 1]) ob(wall, x + Math.cos(r) * sx * l / 2 - Math.sin(r) * sz * d / 2, z + Math.sin(r) * sx * l / 2 + Math.cos(r) * sz * d / 2, .9, .9, r, y0, h) }
    const gh = (x, z) => Math.max(ground(x, z), 1.9) + .35
    shop(-447.5, 74, 20, 14, 2.5, gy, 2, 'brick', 'dk'); for (const [x, z] of [[-471, 93], [-484, 125.5], [-497.5, 158], [-508.5, 183.5], [-516.5, 203.5]]) shop(x, z, 24, 15, 2.06, gy, 2, 'cream', 'dk')
    shop(-478, 47, 30, 24, 2.06, gh(-478, 47), 2, 'cream', 'grey') /* 만과 골프연습장 사이 회색 지붕 큰 건물(사진 174953) */
    { const y = gh(-390, -36), cm = (r, h, y0, hex, ro = .7) => { const m = new T.Mesh(new T.CylinderGeometry(r, r, h, 36), std(hex, ro)); m.position.set(-390, y0 + h / 2, -36); m.castShadow = m.receiveShadow = true; g.add(m) } /* 만 북쪽 도로변 둥근 건물(사진 174953) */
      cm(13, 14.4, y - 2, 0xd9dcdd); for (let f = 0; f < 3; f++) cm(13.15, 2.3, y + .9 + f * 4, 0x55626d, .35); cm(13.5, .5, y + 12.4, 0xc4c8ca); cm(8, 1.6, y + 12.9, 0xaeb3b6) }
    ob('dk', -583.4, 237.9, 30, 20, 1.4, gy - 2, 9.5); ob('band', -583.4, 237.9, 30.3, 20.3, 1.4, gy + .5, 3)
    lot(g, I, -466.5, 150, 118, 33, 2.06, Math.max(ground(-468, 150), 1.9) + .3)
    // 그 남쪽 호숫가: 한우 식당, 스타벅스(드라이브스루), 6단지 남쪽 끝 맞은편 건물
    { const y = gh(-543, 283); shop(-545, 285, 32, 15, .8, y, 2, 'brick', 'dk'); lot(g, I, -523, 268, 40, 16, .8, y - .1) }
    { const y = gh(-546, 361), r = .15; shop(-548, 361, 30, 14, r, y, 2, 'grey', 'dk'); ob('wood', -536.5, 363, 8, 14.6, r, y - 2, 12.2); ob('band', -536.5, 363, 8.3, 14.9, r, y + .7, 6.2); ob('dk', -548, 369.6, 30, 3, r, y + 3.6, .3); lot(g, I, -544, 393, 36, 22, r, y - .1)
      const st = tex(canvas(512, 128, c => { c.fillStyle = '#0b5d3e'; c.fillRect(0, 0, 512, 128); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 62px Arial'; c.fillText('STARBUCKS DT', 256, 68) }), true, false), sm = glow(new T.MeshStandardMaterial({ map: st, emissiveMap: st, roughness: .6 }), 0xffffff, 1)
      const a = new T.Mesh(new T.PlaneGeometry(9, 2.25), sm); a.position.set(-532.3, y + 8.6, 363.7); a.rotation.y = Math.PI / 2 - r; g.add(a)
      ob('grey', -526, 380, .4, .4, 0, y, 9); for (const sx of [-1, 1]) { const p = new T.Mesh(new T.PlaneGeometry(6, 1.5), sm); p.position.set(-526 + sx * .25, y + 9.4, 380); p.rotation.y = sx * Math.PI / 2; g.add(p) } }
    { const y = gh(-553, 508); shop(-553, 508, 34, 16, 1.72, y, 2, 'cream', 'grey'); lot(g, I, -540.5, 506, 32, 13, 1.72, y - .1) }
  }
  for (const k in I) g.add(I[k].mesh(M[k]))
  return g
}
// 5단지 북쪽 더샵 천안라크원: 공식 홈페이지 단지배치도를 바닥에 옅게 (건물은 세우지 않는다). 자리는 26m 도로 교차로 기준 근사
// 더샵 천안라크원 대지 경계: 네이버 지도(서쪽은 하천 둑에 붙고, 북동쪽은 물길을 따라감)
const DSP = [[-260, -492], [-178, -492], [-62, -335], [-45, -150], [-290, -134], [-296, -212], [-322, -214], [-318, -300], [-316, -345], [-301, -400], [-280, -448]]
export function sharp(t, P0, B0) {
  // 더샵 자리: 카카오맵의 동 자리 7곳과 맞춤(오차 약 6m), 서쪽·북동쪽 하천 위치로 확인. A = 배치도 px → 모델 변환과 그림 범위
  const A = [0.666136, 0.012038, -534.052436, -622.129432, 682, 370, 1536, 1470], P = P0 || DSP
  const g = new T.ShapeGeometry(new T.Shape(P.map(([x, z]) => new T.Vector2(x, -z)))), p = g.attributes.position, uv = g.attributes.uv, dn = A[0] * A[0] + A[1] * A[1]
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = -p.getY(i); if (B0) uv.setXY(i, (x - B0[0]) / (B0[2] - B0[0]), 1 - (z - B0[1]) / (B0[3] - B0[1])); else { const dx = -309 + (x + 319) * (269 / 259) - A[2], dz = z - A[3], ox = (dx * A[0] + dz * A[1]) / dn * 2, oy = (dz * A[0] - dx * A[1]) / dn * 2; uv.setXY(i, (ox - A[4]) / (A[6] - A[4]), 1 - (oy - A[5]) / (A[7] - A[5])) } }
  t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8
  const cx = P.reduce((a, q) => a + q[0], 0) / P.length, cz = P.reduce((a, q) => a + q[1], 0) / P.length
  const y = Math.max(...P.map(q => ground(q[0], q[1])), ground(cx, cz)) + .5, m = new T.Mesh(g, new T.MeshStandardMaterial({ map: t, roughness: 1 })); m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true
  const G = new T.Group(), sk = new Bag(); M.skirt ??= std(0xb9b6ae, 1); P.forEach((a, i) => sk.quad(M.skirt, P[(i + 1) % P.length], a, y - 14, y, 0, 1, 0, 1)); G.add(m, sk.build({ cast: false })); G.userData.y = y
  return G
}
export function sky() {
  const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { sun: { value: V(0, 1, 0) }, warm: { value: 0 }, night: { value: 0 } }, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform vec3 sun;uniform float warm,night;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p*=2.03;a*=.5;}return s;}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 hor=mix(vec3(.80,.88,.93),vec3(.98,.80,.62),warm),top=mix(vec3(.24,.47,.76),vec3(.30,.42,.66),warm);vec3 c=mix(hor,top,pow(y,.52));
if(v.y>.015){vec2 p=v.xz/(v.y+.16)*1.5;float f=smoothstep(.5,.82,fb(p+3.));c=mix(c,mix(vec3(1.),vec3(1.,.9,.82),warm),f*.75*smoothstep(.015,.2,v.y));}
float s=max(dot(v,normalize(sun)),0.);c+=vec3(1.,.92,.75)*(pow(s,700.)*1.6+pow(s,24.)*.16);vec3 nc=mix(vec3(.075,.10,.17),vec3(.012,.022,.055),pow(y,.45));vec3 sv=floor(v*260.);float st=fract(sin(dot(sv,vec3(12.9898,78.233,37.719)))*43758.5453);nc+=vec3(.8,.86,1.)*step(.9985,st)*smoothstep(.06,.3,v.y)*(.35+.65*fract(st*7919.));c=mix(c,nc,night);gl_FragColor=vec4(c,1.);}` })
  const s = new T.Mesh(new T.SphereGeometry(7000, 32, 20), m); s.frustumCulled = false; s.renderOrder = -1; return s
}

// 구간 시간(ms, 페이지를 연 뒤): window.__perf.t 에 단계별로, window.__perf.frames 에 뜬 직후 화면 한 장씩 걸린 시간
export const PF = { t: {}, frames: [] }; const mk = n => { PF.t[n] = Math.round(performance.now()); try { performance.mark('ipark:' + n) } catch { } }; if (typeof window !== 'undefined') window.__perf = PF
export async function build(scene, load, step, late) {
  mk('build 시작')
  mats()
  // 첫 접속 줄이기: 그림을 다 받을 때까지 기다리지 않고, 받는 동안 땅·아파트·도로를 먼저 세운다. 그림은 오는 대로 끼워지고, 다 온 뒤에 첫 장면 그림을 걷는다.
  // 픽셀을 읽어 쓰는 작은 그림(far, 지도 4장, 호수, 하나로)은 먼저 청하고 필요한 자리에서만 기다린다
  const sw = typeof navigator !== 'undefined' && navigator.serviceWorker && navigator.serviceWorker.controller, bake = location.search.includes('bake=1')
  const gbP = !bake ? fetch('ground.bin?c=e60c7393').then(r => r.ok ? r.arrayBuffer() : null).catch(() => null) : null // 땅 높이 파일: 첫 접속에도 미리 받아 두고(index.html preload), 땅을 세울 때 와 있으면 쓴다
  const calmP = bake ? null : Promise.all([0, 1, 2, 3].map(i => load('calm' + i + '.webp').then(t => t.image))).catch(() => null)
  const farP = load.lazy('far.webp'), restP = Promise.all(['nmap.webp', 'emap.webp', 'emap2.webp', 'smap.webp', 'lk.webp', 'hn.webp'].map(n => load(n)))
  const [p4, mid, p3, p5, p6, p1, p2, p1k] = [['p4.webp'], ['mid.webp', 'mid_t.webp'], ['p3.webp', 'p3_t.webp'], ['p5.webp', 'p5_t.webp'], ['p6.webp', 'p6_t.webp'], ['p1.webp', 'p1_t.webp'], ['p2.webp', 'p2_t.webp'], ['p1k.webp']].map(([n, s]) => load.lazy(n, s)) // 메인인 4단지 그림만 처음부터 선명하게, 나머지는 작은 그림 먼저
  const far = farP, gb = gbP ? await Promise.race([gbP, new Promise(r => setTimeout(r, sw ? 300 : 150))]) : null
  mk('먼저 필요한 파일 받음'); const G = {}; const next = async t => { step(t); await new Promise(r => setTimeout(r)) }
  await next('땅과 도로'); if (gb) { const n = new Uint32Array(gb, 0, 1)[0]; GM = { n, h: new Float64Array(gb, 8, n), x: new Float32Array(gb, 8 + n * 8, n), z: new Float32Array(gb, 8 + n * 12, n) }; gi = 0 } else if (location.search.includes('bake=1')) { GREC = []; CREC = [] }
  scene.add(terrain({ mid, far, p4, p3, p5, p6, p1, p2 })); GM = null; if (GREC) GREC.done = GREC.slice() // 땅 높이 파일은 땅까지만(도로까지 넣으면 파일이 1MB 가까이 커지고 얻는 것은 0.1초)
  mk('땅')
  scene.add(city()); scene.add(lamps()); scene.add(sharp(p1k, [[-294, 687], [-112, 687], [-112, 719], [-294, 719]], [-294, 687, -112, 719])); 
  mk('주변 건물·가로등'); await next('4단지'); G[4] = new T.Group(); for (let b = 401; b <= 408; b++) G[4].add(tower(b)); scene.add(G[4])
  await next('주변 단지'); G[3] = new T.Group(); for (let b = 301; b <= 307; b++) G[3].add(tower(b)); G[5] = block(5); G[6] = block(6); G[1] = block(1); G[2] = block(2); for (const k of [1, 2, 3, 5, 6]) { G[k].visible = false; scene.add(G[k]) }
  mk('아파트'); await next('부성역과 나무'); const rg = roads(); mk('도로'); const sg = station(); scene.add(rg, sg); mk('역')
  // 로딩 줄이기: 아파트·도로·역이 먼저 보이고, 주변 시설·호수·나무·차·사람·동물은 첫 화면이 뜬 바로 뒤에 채운다(late가 없으면 예전처럼 한 번에)
  const rest = async () => { const [nmap, emap, emap2, smap, lkp, hnp] = await restP; CB = calmP ? await Promise.race([calmP, new Promise(r => setTimeout(r, 40))]) || null : null; ci = 0; /* 구운 그림이 아직 안 왔으면 기다리지 않고 계산 */ mk('나머지 시작'); const fg = facilities(nmap.image, emap.image, emap2.image, smap.image, lkp.image, hnp); mk('주변 시설·호수'); traffic(fg, TR.bc); mk('차·사람·동물'); scene.add(trees(), fg); mk('나무'); GM = CB = null; if (GREC) { GREC = GREC.done; const n = GREC.length / 3, b = new ArrayBuffer(8 + n * 16), h = new Float64Array(b, 8, n), X = new Float32Array(b, 8 + n * 8, n), Z = new Float32Array(b, 8 + n * 12, n); new Uint32Array(b, 0, 1)[0] = n; for (let i = 0; i < n; i++) { X[i] = GREC[i * 3]; Z[i] = GREC[i * 3 + 1]; h[i] = GREC[i * 3 + 2] } window.__groundBake = b; window.__calmBake = CREC; GREC = CREC = null } moveTrains(8); await Promise.all([p4, mid, p3, p5, p6, p1, p2, p1k, far].map(t => t.ready)); mk('파일 다 받음'); if (late) late(); for (const t of [mid, p3, p5, p6, p2, p1]) if (t.later) await t.later(); mk('선명한 그림으로 바꿈'); if (!sw && !bake) fetch('ground.bin?c=e60c7393').catch(() => { }) }
  if (late) setTimeout(() => rest().catch(e => { console.error(e); late() }), 30); else await rest()
  return G
}

/* ---------- 타입별로 라인에 불 켜기 ---------- */
export const TYPES = { '84A': 0x22b4ff, '84B': 0x4d7dff, '84C': 0x12c795, '102': 0xffb700, '102A': 0xffb700, '102B': 0xff7a14, '116': 0xff4fa3, '118': 0xff4fa3, '120': 0x9a55ff }
const tint = {}
export function lightTypes(on, vis) { // on: 켤 타입, vis: 보이는지
  for (const t of Object.values(towers)) for (const u of t.us) {
    const want = on.has(u.t)
    if (want && !u.glow) {
      const m = tint[u.t] ??= new T.MeshBasicMaterial({ color: TYPES[u.t], transparent: true, opacity: .62, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }), e = tint.edge ??= new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8, toneMapped: false })
      u.glow = new T.Group(); for (const q of [u, ...(u.more || [])]) {
        const y1 = q.y + topOf(q.f) + PARA + .5, h = y1 - q.y - FL1, b = new T.BoxGeometry(q.L + .5, h, q.fr + q.bk + 1.1), g = new T.Mesh(b, m), l = new T.LineSegments(new T.EdgesGeometry(b), e), k = (q.fr - q.bk) / 2
        g.position.set(q.c[0] + q.nr[0] * k, q.y + FL1 + h / 2, q.c[1] + q.nr[1] * k); g.rotation.y = -Math.atan2(q.al[1], q.al[0]); g.userData.b = u.b; g.renderOrder = 5; g.add(l); u.glow.add(g)
      } t.g.add(u.glow)
    }
    if (u.glow) u.glow.visible = want && vis
  }
  const k = on.size && vis ? .5 : 1; for (const n of ['front', 'front2', 'end', 'back', 'nb', 'side', 'white', 'dark', 'stone', 'roof', 'solar', 'proj', 'sideD', 'endW', 'endWd', ...Object.keys(PLAN).flatMap(k => ['t' + k, 'e' + k, 't' + k + 'd', 'e' + k + 'd'])].filter(n => M[n])) { const m = M[n]; m.userData.c ??= m.color.clone(); m.color.copy(m.userData.c).multiplyScalar(k) }
}
