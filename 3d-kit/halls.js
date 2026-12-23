// Four halls without a belt. Each builds a room, says where the four figures
// stand (fable, opus, sonnet, haiku), where jobs arrive (portal) and where the
// board hangs. Night: the lamps are on. Day: daylight only, nothing shines.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const V = (x, y, z) => new THREE.Vector3(x, y, z)
function kit(scene, n) {
  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0.1, ...o })
  const put = (g, m, x, y, z, ry = 0, parent = scene) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; parent.add(o); return o }
  const box = (w, h, d, m, x, y, z, ry = 0, p) => put(new THREE.BoxGeometry(w, h, d), m, x, y, z, ry, p)
  const rbox = (w, h, d, m, x, y, z, ry = 0, r = 0.06, p) => put(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), m, x, y, z, ry, p)
  const cyl = (r, h, m, x, y, z, r2 = r, seg = 48, p) => put(new THREE.CylinderGeometry(r2, r, h, seg), m, x, y, z, 0, p)
  // A light source: glows at night, a dull cover by day.
  const lamp = (night, day = 0x8c8f92) => (n ? new THREE.MeshBasicMaterial({ color: night }) : mat(day, { roughness: 0.5 }))
  const point = (c, i, x, y, z, dist = 9) => { if (!n) return; const l = new THREE.PointLight(c, i, dist, 1.8); l.position.set(x, y, z); scene.add(l) }
  const spot = (c, i, x, y, z, tx, tz, angle = 0.5, shadow = false) => { if (!n) return; const l = new THREE.SpotLight(c, i, 24, angle, 0.7, 1.5); l.position.set(x, y, z); l.target.position.set(tx, 0, tz); l.castShadow = shadow; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.0005; scene.add(l, l.target) }
  const ringFlat = (r1, r2, m, x, y, z) => { const o = put(new THREE.RingGeometry(r1, r2, 96), m, x, y, z); o.rotation.x = -Math.PI / 2; o.castShadow = false; return o }
  // A screen or window: bright content at night, by day a matt panel.
  const screen = (w, h, c, x, y, z, ry = 0, rows = 4) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g)
    rbox(w + 0.12, h + 0.12, 0.08, mat(0x17181b, { roughness: 0.4 }), 0, 0, -0.045, 0, 0.04, g)
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), n ? new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(0.16) }) : mat(0x3b4148, { roughness: 0.25 })); g.add(face)
    const ink = n ? new THREE.MeshBasicMaterial({ color: c }) : mat(0x8f99a3)
    for (let i = 0; i < rows; i++) { const l = w * [0.72, 0.45, 0.6, 0.3, 0.55][i % 5], b = new THREE.Mesh(new THREE.PlaneGeometry(l, h * 0.07), ink); b.position.set(-w * 0.42 + l / 2, h * (0.32 - i * 0.62 / rows), 0.01); g.add(b) }
    return g
  }
  const arm = (x, z, s, ry, m1, m2) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(s); scene.add(g)
    cyl(0.5, 0.25, m2, 0, 0.12, 0, 0.42, 32, g); cyl(0.3, 0.6, m1, 0, 0.5, 0, 0.26, 32, g)
    const seg = (a, b, r) => { const d = b.clone().sub(a), o = new THREE.Mesh(new THREE.CapsuleGeometry(r, d.length(), 6, 16), m1); o.position.copy(a).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); o.castShadow = true; g.add(o) }
    const joint = (p, r) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, r * 1.7, 28), m2); o.rotation.x = Math.PI / 2; o.position.copy(p); o.castShadow = true; g.add(o) }
    const a = V(0, 0.85, 0), b = V(-0.35, 2.3, 0), c = V(1.0, 2.95, 0), e = V(1.55, 2.35, 0)
    seg(a, b, 0.17); seg(b, c, 0.13); seg(c, e, 0.09); joint(a, 0.27); joint(b, 0.23); joint(c, 0.17)
    for (const k of [-1, 1]) seg(e, V(1.66 + k * 0.1, 2.08, 0), 0.03)
  }
  const sun = (c, i, x, y, z, sky, ground, amb) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); Object.assign(l.shadow.camera, { left: -11, right: 11, top: 12, bottom: -11, far: 50 }); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.03; l.shadow.radius = 4; scene.add(l, new THREE.HemisphereLight(sky, ground, amb)) }
  return { mat, put, box, rbox, cyl, lamp, point, spot, ringFlat, screen, arm, sun }
}
const camera = (fov, px, py, pz, tx, ty, tz) => { const c = new THREE.PerspectiveCamera(fov, 0.9, 0.1, 120); c.position.set(px, py, pz); c.lookAt(tx, ty, tz); return c }

// 1. The forge: a workshop with tool walls, benches and robot arms.
function schmiede(scene, n) {
  const k = kit(scene, n), { mat, box, rbox, cyl, lamp, point, spot, arm, sun } = k
  scene.background = new THREE.Color(n ? 0x0d0a09 : 0xd9cfc2)
  if (n) sun(0x8296c8, 0.35, -4, 10, 8, 0x8a7260, 0x3a281c, 1.5); else sun(0xfff2dc, 3.1, -4, 13, 9, 0xe9f1f8, 0xb59c80, 1.5)
  const floor = mat(n ? 0x3a322d : 0xb8a894, { roughness: 0.55, metalness: 0.25 }), wall = mat(n ? 0x2b2522 : 0xcdbfad), steel = mat(n ? 0x4c4a49 : 0x7c8388, { metalness: 0.7, roughness: 0.4 }), wood = mat(n ? 0x6b4327 : 0xa87445, { roughness: 0.6 }), dark = mat(n ? 0x1b1817 : 0x4b4f54, { metalness: 0.4 })
  box(14, 0.3, 14, floor, 0, -0.15, 0); for (let i = -3; i <= 3; i++) { box(0.03, 0.012, 14, dark, i * 2, 0.003, 0); box(14, 0.012, 0.03, dark, 0, 0.003, i * 2) }
  box(14, 7.4, 0.3, wall, 0, 3.7, -6.6); box(0.3, 7.4, 14, wall, -6.9, 3.7, 0); box(0.3, 7.4, 14, wall, 6.9, 3.7, 0)
  for (const x of [-6.6, -3.4, 3.4, 6.6]) rbox(0.34, 7.4, 0.36, steel, x, 3.7, -6.3)
  for (const s of [-1, 1]) { // tool walls
    rbox(2.6, 1.9, 0.1, dark, s * 5, 2.95, -6.35); for (let i = 0; i < 7; i++) { const x = s * 5 - 1.05 + i * 0.35, h = 0.55 + (i * 37 % 5) * 0.1; rbox(0.07, h, 0.05, steel, x, 3.4 - h / 2, -6.26, 0, 0.02); const t = k.put(new THREE.TorusGeometry(0.085, 0.032, 10, 20, 4.6), steel, x, 3.46, -6.26); t.rotation.z = 2.4; if (i < 6) rbox(0.12, 0.3, 0.06, i % 2 ? wood : steel, x + 0.05, 2.42, -6.26, 0, 0.02) }
    rbox(2.9, 0.16, 0.95, wood, s * 5, 1.15, -5.7); for (const x of [-1.25, 1.25]) rbox(0.14, 1.1, 0.8, steel, s * 5 + x, 0.55, -5.7); for (let i = 0; i < 3; i++) rbox(0.62, 0.32, 0.45, i % 2 ? dark : mat(0xb14a22, { metalness: 0.4, roughness: 0.45 }), s * 5 - 0.85 + i * 0.8, 1.4, -5.75)
  }
  const st = [[-2.35, -3.9], [2.35, -3.9], [3.75, 2.3], [-3.75, 2.3]]
  st.forEach(([x, z], i) => { const s = Math.sign(x); cyl(1.05, 0.1, steel, x, 0.05, z, 0.98); k.ringFlat(0.86, 0.93, lamp(0xff8a3c, 0xb4552c), x, 0.108, z)
    if (i > 1) { rbox(0.95, 0.14, 2.0, wood, x + s * 1.95, 1.05, z); for (const q of [-0.8, 0.8]) rbox(0.75, 1, 0.12, steel, x + s * 1.95, 0.5, z + q); rbox(0.4, 0.26, 0.55, dark, x + s * 1.95, 1.24, z - 0.45) }
    spot(0xffb877, 105, x * 0.92, 6.6, z + 1.2, x, z, 0.42, i < 2) })
  arm(-6.0, -1.0, 0.95, 0.35, mat(0xb5491f, { metalness: 0.55, roughness: 0.35 }), dark); arm(6.0, -1.0, 0.95, Math.PI - 0.35, mat(0xb5491f, { metalness: 0.55, roughness: 0.35 }), dark)
  for (const x of [-3.6, 0, 3.6]) { cyl(0.02, 1.2, dark, x, 6.7, 0.2); cyl(0.55, 0.35, dark, x, 6.0, 0.2, 0.14); cyl(0.34, 0.05, lamp(0xffe0b0), x, 5.82, 0.2) }
  // the anvil in the middle takes the jobs in
  cyl(0.95, 0.5, dark, 0, 0.25, -1.0, 0.8); rbox(1.25, 0.34, 0.8, steel, 0, 0.68, -1.0, 0, 0.1); k.ringFlat(0.98, 1.1, lamp(0xffa050, 0xb4552c), 0, 0.02, -1.0); point(0xff8436, 26, 0, 1.9, -0.8, 7); point(0xff7a30, 18, 0, 2.5, -5.6, 7)
  return { cam: camera(37, 0, 10.2, 16.6, 0, 1.75, -0.8), stations: st.map(([x, z]) => V(x, 0.1, z)), portal: V(0, 0.86, -1.0), dock: V(0, 0, 0.35), board: [V(-3.55, 7.0, -6.4), V(3.55, 4.25, -6.4)] }
}
// 2. The control room: figures in a circle round a holo table.
function leitstand(scene, n) {
  const k = kit(scene, n), { mat, box, rbox, cyl, lamp, point, spot, ringFlat, screen, sun } = k
  scene.background = new THREE.Color(n ? 0x050b10 : 0xdfe8ea)
  if (n) sun(0x7fb8d8, 0.3, 3, 10, 8, 0x4b8098, 0x12242c, 1.7); else sun(0xffffff, 2.9, 6, 13, 8, 0xeaf6ff, 0xaebcc0, 1.6)
  const floor = mat(n ? 0x16252e : 0xc3d0d3, { metalness: 0.45, roughness: 0.32 }), wall = mat(n ? 0x12212a : 0xd3dee0), trim = mat(n ? 0x2b4350 : 0x93a7ad, { metalness: 0.6, roughness: 0.35 }), teal = lamp(0x4fe3e6, 0x2c7f86), warm = lamp(0xffa155, 0xc0582c)
  cyl(8.2, 0.3, floor, 0, -0.15, 0, 8.2, 96); cyl(3.0, 0.14, trim, 0, 0.07, -0.6, 2.9, 96)
  for (const r of [3.12, 5.3, 7.6]) ringFlat(r, r + 0.06, teal, 0, 0.012, -0.6); for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; box(0.03, 0.01, 2.0, trim, Math.sin(a) * 6.4, 0.006, -0.6 + Math.cos(a) * 6.4, a) }
  const cw = new THREE.Mesh(new THREE.CylinderGeometry(8.3, 8.3, 7.6, 96, 1, true, Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: wall.color, side: THREE.BackSide, roughness: 0.6, metalness: 0.2 })); cw.position.set(0, 3.8, 0); cw.receiveShadow = true; scene.add(cw)
  for (const a of [-1.36, -0.98, -0.62, 0.62, 0.98, 1.36]) { const x = Math.sin(a) * 7.9, z = -Math.cos(a) * 7.9; screen(2.1, 1.35, 0x4fe3e6, x, 3.9, z, -a); screen(2.1, 0.85, 0x4fe3e6, x, 2.35, z, -a, 3) }
  for (const a of [-1.17, -0.8, 0.8, 1.17]) rbox(0.14, 7.4, 0.2, trim, Math.sin(a) * 8, 3.7, -Math.cos(a) * 8, -a)
  for (const a of [-1.2, -0.8, 0.8, 1.2]) { const g = new THREE.Group(); g.position.set(Math.sin(a) * 6.6, 0, -Math.cos(a) * 6.6); g.rotation.y = -a; scene.add(g); rbox(2.0, 0.85, 0.7, trim, 0, 0.42, 0, 0, 0.1, g); const t = rbox(2.0, 0.08, 0.6, mat(n ? 0x0c161c : 0x5d7077, { roughness: 0.3 }), 0, 0.92, 0.05, 0, 0.03, g); t.rotation.x = 0.25; box(1.7, 0.03, 0.05, teal, 0, 0.62, 0.36, 0, g) }
  const st = [[-2.4, -4.2], [2.4, -4.2], [3.85, 2.3], [-3.85, 2.3]]
  st.forEach(([x, z], i) => { cyl(1.1, 0.16, trim, x, 0.08, z, 1.0, 64); ringFlat(0.86, 0.94, warm, x, 0.168, z); const L = Math.hypot(x, z + 0.6), a = Math.atan2(x, z + 0.6); box(0.07, 0.012, L - 4.1, teal, Math.sin(a) * (L / 2 + 1.0), 0.012, -0.6 + Math.cos(a) * (L / 2 + 1.0), a); spot(0xd8f2ff, 70, x * 0.8, 7, z + 1, x, z, 0.4, i < 2) })
  cyl(1.0, 0.85, trim, 0, 0.55, -0.6, 1.3, 64); cyl(1.38, 0.09, mat(n ? 0x0b151b : 0x52646b, { roughness: 0.2, metalness: 0.5 }), 0, 1.02, -0.6, 1.38, 64); ringFlat(1.05, 1.15, teal, 0, 1.072, -0.6); ringFlat(0.5, 0.55, warm, 0, 1.072, -0.6)
  if (n) for (const r of [0.45, 0.7, 0.95]) { const o = new THREE.Mesh(new THREE.TorusGeometry(r, 0.012, 8, 80), new THREE.MeshBasicMaterial({ color: 0x74f0f0, transparent: true, opacity: 0.7 })); o.rotation.x = Math.PI / 2; o.position.set(0, 1.15 + r * 0.5, -0.6); scene.add(o) }
  point(0x45d8e0, 34, 0, 2.2, -0.6, 8); point(0x3fc9d6, 22, 0, 5, -5.5, 9)
  const top = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.13, 14, 90), trim); top.rotation.x = Math.PI / 2; top.position.set(0, 7.7, -0.6); scene.add(top); const tl = new THREE.Mesh(new THREE.TorusGeometry(3.45, 0.06, 10, 90), teal); tl.rotation.x = Math.PI / 2; tl.position.set(0, 7.6, -0.6); scene.add(tl)
  return { cam: camera(37.5, 0, 10.2, 16.8, 0, 1.75, -0.8), stations: st.map(([x, z]) => V(x, 0.16, z)), portal: V(0, 1.3, -0.6), dock: V(0, 0.14, 1.25), board: [V(-3.7, 6.5, -7.7), V(3.7, 3.7, -7.7)] }
}
// 3. The hangar: landing pads before an open gate.
function hangar(scene, n) {
  const k = kit(scene, n), { mat, box, rbox, cyl, lamp, point, spot, ringFlat, sun } = k
  scene.background = new THREE.Color(n ? 0x0a1026 : 0x9fc9ea)
  if (n) sun(0x93a8ff, 0.75, 4, 9, -12, 0x5a69a8, 0x2a2430, 1.5); else sun(0xfff0d0, 3.3, 7, 12, 5, 0xd6ecff, 0xa99d8c, 1.5)
  const floor = mat(n ? 0x2c303c : 0xb9bcbd, { metalness: 0.3, roughness: 0.42 }), wall = mat(n ? 0x272b38 : 0xc9cdd0), steel = mat(n ? 0x4a5062 : 0x7d8890, { metalness: 0.65, roughness: 0.4 }), hull = mat(n ? 0x59607a : 0xe4e7e8, { metalness: 0.5, roughness: 0.32 }), dark = mat(n ? 0x161925 : 0x3f474e), yellow = mat(n ? 0xb9811c : 0xe5a823, { roughness: 0.6 }), rust = mat(0xb5491f, { metalness: 0.45, roughness: 0.4 })
  box(15, 0.3, 26, floor, 0, -0.15, -5)
  // sky and skyline behind the gate
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256); (n ? [[0, '#0b1030'], [0.6, '#2c2a5e'], [1, '#c25a3c']] : [[0, '#6fb2e6'], [0.65, '#bfe0f4'], [1, '#f4ead2']]).forEach(q => g.addColorStop(...q)); x.fillStyle = g; x.fillRect(0, 0, 512, 256)
  if (n) for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(255,255,255,${0.3 + (i * 7 % 10) / 15})`; x.fillRect(i * 97 % 512, i * 53 % 130, 1.6, 1.6) }
  for (let i = 0; i < 30; i++) { const h = 24 + (i * 47 % 62), w = 15, X = i * 17.5; x.fillStyle = n ? '#12142c' : '#93aec2'; x.fillRect(X, 256 - h, w, h); if (n) { x.fillStyle = '#ffc069'; for (let a = 0; a < h / 9 - 1; a++) for (let b = 0; b < 3; b++) if ((a * 3 + b + i) % 4 < 2) x.fillRect(X + 2 + b * 4.4, 260 - h + a * 9, 2, 3) } }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; const sky = new THREE.Mesh(new THREE.PlaneGeometry(46, 23), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); sky.position.set(0, 7.6, -26); scene.add(sky)
  for (const s of [-1, 1]) { box(0.35, 8, 14, wall, s * 7.3, 4, 0.2); box(1.7, 8, 0.4, wall, s * 6.4, 4, -6.9); for (let i = 0; i < 4; i++) rbox(0.4, 8, 0.4, steel, s * 7.0, 4, -5 + i * 3.4); rbox(0.5, 0.22, 11, steel, s * 6.9, 3.4, 0); box(0.05, 0.05, 11, lamp(0xffb35a), s * 6.62, 3.26, 0) }
  box(15, 1.2, 0.5, wall, 0, 7.6, -6.9); box(11.2, 0.35, 0.3, yellow, 0, 6.95, -6.65); for (let i = 0; i < 14; i++) { const o = box(0.34, 0.35, 0.31, dark, -5.2 + i * 0.8, 6.95, -6.64); o.rotation.z = 0.5 }
  // a ship outside the gate
  const ship = new THREE.Group(); ship.position.set(4.3, 1.35, -11.5); ship.rotation.y = -0.5; scene.add(ship); const fus = new THREE.Mesh(new THREE.CapsuleGeometry(0.85, 3.6, 12, 32), hull); fus.rotation.z = Math.PI / 2; fus.scale.set(1, 1, 1.15); fus.castShadow = true; ship.add(fus); rbox(1.4, 0.12, 5, hull, 0.5, -0.1, 0, 0, 0.05, ship); rbox(1, 1.3, 0.12, rust, 1.9, 0.9, 0, 0, 0.05, ship); const glass = new THREE.Mesh(new THREE.SphereGeometry(0.62, 28, 20), mat(n ? 0xffb869 : 0x3d5a70, { roughness: 0.1, emissive: n ? 0xc97a30 : 0 })); glass.position.set(-1.5, 0.42, 0); ship.add(glass); for (const q of [-1, 1]) cyl(0.09, 1.1, dark, q, -0.85, 0, 0.09, 12, ship)
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { rbox(1.0, 0.85, 0.95, [rust, steel, yellow, dark][(i + (s > 0 ? 1 : 0)) % 4], s * 6.25, 0.43 + (i === 3 ? 0.87 : 0), -5.6 + (i % 3) * 1.12) }
  const st = [[-2.4, -4.0], [2.4, -4.0], [3.75, 2.3], [-3.75, 2.3]]
  st.forEach(([a, z], i) => { cyl(1.35, 0.1, dark, a, 0.05, z, 1.3, 64); ringFlat(1.08, 1.2, yellow, a, 0.106, z); ringFlat(0.7, 0.75, lamp(0xffc27a, 0xf0f0f0), a, 0.107, z); for (let q = 0; q < 8; q++) { const w = q * Math.PI / 4; cyl(0.055, 0.07, lamp(0xffa23c, 0xb5491f), a + Math.sin(w) * 1.32, 0.12, z + Math.cos(w) * 1.32, 0.05, 12) } spot(0xffdfb8, 95, a * 0.85, 7.2, z + 1.4, a, z, 0.42, i < 2) })
  for (let i = 0; i < 9; i++) { rbox(0.16, 0.012, 0.7, yellow, 0, 0.006, 5.6 - i * 1.35 - (i > 3 ? 1.6 : 0)); for (const s of [-1, 1]) cyl(0.05, 0.05, lamp(0x7fa8ff, 0x6b7680), s * 1.35, 0.03, 5.6 - i * 1.5, 0.05, 10) }
  rbox(1.7, 0.75, 1.0, steel, 0, 0.38, -1.0, 0, 0.1); rbox(1.5, 0.1, 0.8, dark, 0, 0.8, -1.0); box(1.3, 0.05, 0.05, lamp(0xffa23c, 0xb5491f), 0, 0.55, -0.48); point(0xffa04a, 22, 0, 2, -0.6, 7); point(0xffb061, 26, -5.5, 4.4, -2, 8); point(0xffb061, 26, 5.5, 4.4, -2, 8)
  for (const z of [-3.6, 0.6]) { rbox(14, 0.3, 0.3, steel, 0, 7.9, z); for (const a of [-3.5, 3.5]) { rbox(1.5, 0.12, 0.4, dark, a, 7.55, z); box(1.35, 0.03, 0.3, lamp(0xfff0d8), a, 7.48, z) } }
  rbox(0.1, 1.5, 0.1, steel, -1.9, 6.4, -6.4); rbox(0.1, 1.5, 0.1, steel, 1.9, 6.4, -6.4)
  return { cam: camera(37, 0, 9.9, 17.0, 0, 1.85, -0.9), stations: st.map(([a, z]) => V(a, 0.1, z)), portal: V(0, 0.95, -1.0), dock: V(0, 0, 0.45), board: [V(-3.55, 6.65, -6.4), V(3.55, 3.95, -6.4)] }
}
// 4. The storeys: a cut-open tower, one room per figure, a light shaft between.
function etagen(scene, n) {
  const k = kit(scene, n), { mat, box, rbox, cyl, lamp, point, ringFlat, screen, sun } = k
  scene.background = new THREE.Color(n ? 0x14101c : 0xe6eee4)
  if (n) sun(0x8f8fd0, 0.35, 5, 9, 12, 0x7a6c98, 0x30222c, 1.5); else sun(0xfff4de, 2.9, 7, 11, 13, 0xf2f8ff, 0xc2b79f, 1.5)
  const slab = mat(n ? 0x4a3d45 : 0xefe9dc, { roughness: 0.6 }), wood = mat(n ? 0x7a4e2f : 0xc08e5b, { roughness: 0.55 }), wallA = mat(n ? 0x3a2f45 : 0xdfe6d6), wallB = mat(n ? 0x2c3a44 : 0xd3e0e4), dark = mat(n ? 0x1d1922 : 0x57605c), leaf = mat(n ? 0x2f5b3a : 0x5c9a55, { roughness: 0.8 }), pot = mat(0xb5562f), sofa = mat(n ? 0x2f6470 : 0x3b8a94, { roughness: 0.9 })
  const Y = [0, 3.75], D = 3.4
  box(30, 0.4, 20, mat(n ? 0x1a1520 : 0xcfd8c6, { roughness: 0.9 }), 0, -0.6, 0)
  for (const y of [-0.2, 3.55, 7.3]) rbox(13.4, 0.34, D + 0.4, slab, 0, y, 0, 0, 0.08); for (const y of Y) for (const s of [-1, 1]) { box(5.1, 0.04, D, wood, s * 4, y + 0.0, 0); for (let i = 0; i < 9; i++) box(0.015, 0.045, D, dark, s * 4 - 2.4 + i * 0.6, y + 0.001, 0); box(5.2, 3.4, 0.2, (y > 0) === (s > 0) ? wallA : wallB, s * 4, y + 1.72, -D / 2); rbox(0.24, 3.5, D + 0.3, slab, s * 6.6, y + 1.7, 0) }
  // the shaft
  const glass = new THREE.MeshPhysicalMaterial({ color: n ? 0xffb56b : 0xdff1f2, transparent: true, opacity: n ? 0.13 : 0.3, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false }); const tube = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.08, 7.2, 48, 1, true), glass); tube.position.set(0, 3.55, -0.3); scene.add(tube)
  for (const y of [0.0, 1.85, 3.72, 5.5, 7.1]) { const o = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.055, 12, 60), lamp(0xffa95c, 0x8fa39c)); o.rotation.x = Math.PI / 2; o.position.set(0, y, -0.3); scene.add(o) } box(2.7, 7.2, 0.14, dark, 0, 3.5, -1.72)
  cyl(0.95, 0.16, dark, 0, 0.05, -0.3); ringFlat(0.6, 0.72, lamp(0xffd9a0, 0xb5562f), 0, 0.14, -0.3)
  const plant = (x, y, z, s) => { cyl(0.17 * s, 0.34 * s, pot, x, y + 0.17 * s, z, 0.22 * s, 24); for (let i = 0; i < 9; i++) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.17 * s, 14, 10), leaf); o.scale.set(0.45, 1.7, 0.45); o.position.set(x + Math.sin(i * 2.4) * 0.17 * s, y + (0.62 + (i % 3) * 0.13) * s, z + Math.cos(i * 2.4) * 0.17 * s); o.rotation.set(Math.cos(i * 2.4) * 0.5, 0, -Math.sin(i * 2.4) * 0.5); o.castShadow = true; scene.add(o) } }
  const hang = (x, y) => { cyl(0.015, 0.5, dark, x, y + 3.1, 0.2); cyl(0.36, 0.24, pot, x, y + 2.8, 0.2, 0.1, 32); cyl(0.2, 0.04, lamp(0xffe6bd), x, y + 2.68, 0.2); point(0xffc181, 17, x, y + 2.3, 0.7, 6.5) }
  hang(-3.4, 0); hang(3.4, 0); hang(-3.4, 3.75); hang(3.4, 3.75)
  // rooms: library, studio, desk lab, workshop
  for (let r = 0; r < 3; r++) { rbox(2.0, 0.07, 0.42, wood, -5.2, 4.35 + r * 0.72, -1.4); for (let i = 0; i < 9; i++) rbox(0.13, 0.4 + (i * 3 % 4) * 0.045, 0.3, mat([0xb5562f, 0x3b7f88, 0xd9a441, 0x6b5a7a][(i + r) % 4]), -6.02 + i * 0.2, 4.6 + r * 0.72, -1.4, 0, 0.015) } plant(-5.9, 3.75, 0.7, 1.15)
  rbox(1.5, 1.15, 0.08, mat(n ? 0xcfc3b2 : 0xffffff), 5.3, 5.5, -1.5); rbox(0.5, 0.7, 0.03, pot, 5.1, 5.5, -1.44); cyl(0.24, 0.03, mat(0xd9a441), 5.6, 5.65, -1.43).rotation.x = Math.PI / 2; rbox(1.6, 0.42, 0.8, sofa, 5.4, 4.0, -0.7, 0, 0.14); rbox(1.6, 0.7, 0.24, sofa, 5.4, 4.3, -1.12, 0, 0.1); plant(6.0, 3.75, 0.75, 0.95)
  screen(1.6, 0.95, 0x74d9e6, 5.2, 1.95, -1.5); rbox(2.1, 0.1, 0.8, wood, 5.3, 0.95, -1.05); for (const q of [-0.9, 0.9]) rbox(0.09, 0.9, 0.6, dark, 5.3 + q, 0.46, -1.05); plant(6.1, 0, 0.7, 0.9)
  rbox(2.0, 0.12, 0.85, wood, -5.3, 0.95, -1.05); for (const q of [-0.85, 0.85]) rbox(0.12, 0.9, 0.65, dark, -5.3 + q, 0.46, -1.05); for (let i = 0; i < 6; i++) rbox(0.07, 0.5, 0.05, i % 2 ? pot : dark, -6.0 + i * 0.28, 2.1, -1.52, 0, 0.02); rbox(0.6, 0.35, 0.4, pot, -5.6, 1.18, -1.05); plant(-6.1, 0, 0.75, 0.8)
  // roof garden with the board
  rbox(13.4, 0.5, 0.2, slab, 0, 7.6, 1.8); plant(-5.8, 7.45, 0.6, 1.3); plant(5.8, 7.45, 0.6, 1.3); plant(-4.7, 7.45, 0.9, 0.95); plant(4.7, 7.45, 0.9, 0.95); for (const q of [-2.5, 2.5]) rbox(0.14, 1, 0.14, dark, q, 7.9, 0.2); point(0xffa050, 20, 0, 2, 0.5, 6); point(0xffa050, 18, 0, 5.6, 0.5, 6)
  return { cam: camera(30, 0, 6.4, 27, 0, 5.0, 0), stations: [V(-3.0, 3.77, 0.55), V(3.0, 3.77, 0.55), V(3.0, 0.02, 0.55), V(-3.0, 0.02, 0.55)], portal: V(0, 0.9, -0.3), dock: V(0, 0.15, 0.6), shaft: true, board: [V(-3.4, 11.2, 0.3), V(3.4, 8.45, 0.3)] }
}
// 5. The library: the forge's floor plan, with shelves, rugs and a lectern.
function bibliothek(scene, n) {
  const k = kit(scene, n), { mat, box, rbox, cyl, lamp, point, spot, ringFlat, sun } = k
  scene.background = new THREE.Color(n ? 0x140d0a : 0xe6dac6)
  if (n) sun(0x8296c8, 0.4, -4, 10, 8, 0x94795f, 0x3f2a1b, 1.6); else sun(0xfff0d6, 3.0, -4, 13, 9, 0xeef4fa, 0xbfa07c, 1.5)
  const wood = mat(n ? 0x5e3b25 : 0x9c6a42, { roughness: 0.55 }), dark = mat(n ? 0x3a2417 : 0x6e4629, { roughness: 0.5 }), wall = mat(n ? 0x33433c : 0xb9c7b4), brass = mat(0xc99a45, { metalness: 0.8, roughness: 0.3 })
  const books = [0x8e3040, 0x2f4f8f, 0xc08a35, 0x35705a, 0x6b4a72, 0xd9c9a8].map(c => mat(new THREE.Color(c).multiplyScalar(n ? 0.75 : 1), { roughness: 0.75 }))
  box(14, 0.3, 14, wood, 0, -0.15, 0); for (let i = 0; i < 20; i++) box(0.02, 0.01, 14, dark, -6.65 + i * 0.7, 0.003, 0)
  box(14, 7.4, 0.3, wall, 0, 3.7, -6.6); for (const s of [-1, 1]) box(0.3, 7.4, 14, wall, s * 6.9, 3.7, 0)
  const shelf = (x, z, w, ry) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); rbox(w, 5.6, 0.12, dark, 0, 2.8, -0.3, 0, 0.03, g); for (const s of [-1, 1]) rbox(0.14, 5.7, 0.72, wood, s * w / 2, 2.85, 0, 0, 0.03, g); rbox(w + 0.3, 0.2, 0.85, wood, 0, 5.75, 0, 0, 0.05, g)
    for (let r = 0; r < 6; r++) { rbox(w, 0.09, 0.66, wood, 0, 0.35 + r * 0.9, 0, 0, 0.02, g); for (let x0 = -w / 2 + 0.14, i = r * 5; x0 < w / 2 - 0.2; i++) { const t = 0.11 + (i * 7 % 4) * 0.025, h = 0.5 + (i * 5 % 5) * 0.055; if (i % 9 !== 4) box(t, h, 0.44, books[(i * 3 + r) % 6], x0 + t / 2, 0.4 + r * 0.9 + h / 2, 0.04, 0, g); x0 += t + 0.012 } } }
  shelf(-4.9, -6.05, 3.5, 0); shelf(4.9, -6.05, 3.5, 0); shelf(-6.45, -2.2, 3.8, Math.PI / 2); shelf(6.45, -2.2, 3.8, -Math.PI / 2)
  // the window between the shelves
  const pane = n ? new THREE.MeshBasicMaterial({ color: 0x27406f }) : new THREE.MeshBasicMaterial({ color: 0xcfe6f5 }); box(3.0, 3.1, 0.1, pane, 0, 2.3, -6.42); for (const x of [-1.5, -0.5, 0.5, 1.5]) rbox(0.1, 3.3, 0.16, wood, x, 2.3, -6.36); for (const y of [0.75, 1.8, 2.85, 3.85]) rbox(3.2, 0.1, 0.16, wood, 0, y, -6.36); if (n) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.34, 40), new THREE.MeshBasicMaterial({ color: 0xfff0cf })); m.position.set(0.9, 3.2, -6.3); scene.add(m) }
  const st = [[-2.35, -3.9], [2.35, -3.9], [3.75, 2.3], [-3.75, 2.3]], rug = [0xb98a35, 0x8e3040, 0x2f4f8f, 0x35705a]
  st.forEach(([x, z], i) => { cyl(1.12, 0.04, mat(new THREE.Color(rug[i]).multiplyScalar(n ? 0.7 : 1), { roughness: 0.95 }), x, 0.02, z); ringFlat(0.9, 0.97, mat(0xe6cf9c, { roughness: 0.9 }), x, 0.045, z); spot(0xffd09a, 100, x * 0.92, 6.6, z + 1.2, x, z, 0.44, i < 2) })
  for (const x of [-3.6, 0, 3.6]) { cyl(0.02, 1.2, dark, x, 6.7, 0.2); cyl(0.42, 0.34, brass, x, 6.0, 0.2, 0.16); cyl(0.3, 0.05, lamp(0xffe6bd), x, 5.82, 0.2) }
  // the lectern takes the jobs in
  cyl(1.7, 0.03, mat(n ? 0x5a2430 : 0x9c4350, { roughness: 0.95 }), 0, 0.015, -1.0); ringFlat(1.45, 1.52, mat(0xe6cf9c), 0, 0.034, -1.0); cyl(0.6, 0.14, dark, 0, 0.1, -1.0, 0.5); cyl(0.16, 0.75, wood, 0, 0.5, -1.0, 0.13); const top = rbox(1.25, 0.1, 0.85, wood, 0, 0.93, -1.0, 0, 0.04); top.rotation.x = 0.2; box(1.2, 0.05, 0.05, brass, 0, 0.88, -0.58)
  for (const s of [-1, 1]) { cyl(0.05, 0.3, brass, s * 0.5, 1.12, -1.25); const o = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 14), lamp(0xffd992, 0xe9dfc8)); o.position.set(s * 0.5, 1.34, -1.25); scene.add(o) } point(0xffb765, 24, 0, 2.0, -0.7, 7); point(0xffb765, 16, 0, 3.6, -5.2, 7)
  for (const [x, z] of [[-5.6, 4.6], [5.7, 4.4]]) for (let i = 0; i < 4; i++) rbox(1.0 - i * 0.08, 0.2, 0.7, books[(i * 2 + (x > 0 ? 1 : 0)) % 6], x, 0.1 + i * 0.2, z, i * 0.3, 0.03)
  return { cam: camera(37, 0, 10.2, 16.6, 0, 1.75, -0.8), stations: st.map(([x, z]) => V(x, 0.05, z)), portal: V(0, 1.05, -1.0), dock: V(0, 0, 0.35), board: [V(-3.55, 7.0, -6.4), V(3.55, 4.25, -6.4)] }
}
export const HALLS = [
  { k: 'schmiede', name: 'Schmiede', build: schmiede }, { k: 'leitstand', name: 'Leitstand', build: leitstand },
  { k: 'bibliothek', name: 'Bibliothek', build: bibliothek }, { k: 'hangar', name: 'Hangar', build: hangar }, { k: 'etagen', name: 'Etagen', build: etagen },
]
