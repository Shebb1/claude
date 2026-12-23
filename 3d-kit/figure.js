// The model figure: a copper suit of armour with a starburst head. One figure
// for every model and every hall; only its pose changes.
import * as THREE from 'three'

const std = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, metalness: 0.62, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.25, ...o })
export const M = {
  armor: std(0xd0632e), deep: std(0x9c4220, { roughness: 0.4 }), burst: std(0xde6a3c, { metalness: 0.2, roughness: 0.45, clearcoat: 0.3 }),
  joint: std(0x2b1d19, { metalness: 0.7, roughness: 0.5, clearcoat: 0.2 }),
  glow: new THREE.MeshBasicMaterial({ color: 0xfff0d2 }), ring: new THREE.MeshBasicMaterial({ color: 0xffb066 }),
  holo: new THREE.MeshBasicMaterial({ color: 0xffa24d, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false }),
  holoLine: new THREE.MeshBasicMaterial({ color: 0xffe3b8, transparent: true, opacity: 0.95, side: THREE.DoubleSide }),
}
// Superellipsoid: a rounded armour block. e < 1 is boxier; taper widens the top.
export function block(w, h, d, { e = 0.55, taper = 0, belly = 0 } = {}) {
  const g = new THREE.SphereGeometry(1, 40, 28), p = g.attributes.position, s = (v, k) => Math.sign(v) * Math.abs(v) ** k
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const c = Math.hypot(x, z) || 1e-6, ring = c ** e
    const X = ring * s(x / c, e), Z = ring * s(z / c, e), Y = s(y, e), k = 1 + taper * Y
    p.setXYZ(i, X * k * w / 2, Y * h / 2, (Z * k + belly * (1 - Y * Y)) * d / 2)
  }
  g.computeVertexNormals()
  return g
}
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o }
const group = (x, y, z, ...kids) => { const o = new THREE.Group(); o.position.set(x, y, z); if (kids.length) o.add(...kids); return o }

function arm(side) {
  const hand = group(0, -0.42, 0, mesh(block(0.13, 0.17, 0.09), M.armor, 0, -0.05, 0))
  for (let i = 0; i < 4; i++) hand.add(mesh(block(0.028, 0.12, 0.034, { e: 0.8 }), M.deep, (i - 1.5) * 0.033, -0.17 + Math.abs(i - 1.4) * 0.012, 0.012))
  const th = mesh(block(0.032, 0.11, 0.036, { e: 0.8 }), M.deep, -side * 0.085, -0.07, 0.03); th.rotation.z = -side * 0.6; hand.add(th)
  const fore = group(0, -0.4, 0,
    mesh(new THREE.SphereGeometry(0.085, 24, 16), M.joint), mesh(block(0.22, 0.38, 0.24, { e: 0.66, taper: 0.18 }), M.armor, 0, -0.2, 0),
    mesh(block(0.19, 0.045, 0.21), M.joint, 0, -0.385, 0), mesh(block(0.09, 0.22, 0.05), M.deep, 0, -0.18, 0.105), hand)
  const upper = group(side * 0.48, 1.69, 0,
    mesh(block(0.33, 0.33, 0.37, { e: 0.78 }), M.armor, side * 0.03, 0.02, 0), mesh(block(0.3, 0.05, 0.33, { e: 0.7 }), M.joint, side * 0.03, -0.12, 0),
    mesh(block(0.185, 0.36, 0.2, { taper: 0.08 }), M.deep, 0, -0.22, 0), fore)
  return { upper, fore, hand }
}
function leg(side) {
  const foot = group(0, -0.47, 0, mesh(block(0.21, 0.12, 0.4), M.armor, 0, -0.02, 0.07), mesh(block(0.225, 0.04, 0.42), M.joint, 0, -0.075, 0.07), mesh(block(0.17, 0.09, 0.17), M.joint, 0, 0.05, 0))
  const shin = group(0, -0.45, 0, mesh(new THREE.SphereGeometry(0.095, 24, 16), M.joint), mesh(block(0.17, 0.17, 0.12), M.armor, 0, 0.0, 0.085),
    mesh(block(0.24, 0.46, 0.28, { e: 0.66, taper: 0.17 }), M.armor, 0, -0.23, 0), mesh(block(0.1, 0.27, 0.05), M.deep, 0, -0.22, 0.125), foot)
  const thigh = group(side * 0.155, 0.98, 0, mesh(block(0.3, 0.5, 0.33, { e: 0.66, taper: 0.17 }), M.armor, 0, -0.2, 0), mesh(block(0.25, 0.04, 0.28), M.joint, 0, -0.37, 0), mesh(block(0.05, 0.26, 0.2), M.deep, side * 0.135, -0.18, 0), shin)
  return { thigh, shin, foot }
}
function head() {
  const g = group(0, 2.15, 0)
  const len = [0.37, 0.34, 0.39, 0.33, 0.37, 0.35, 0.38, 0.33, 0.36, 0.34, 0.38, 0.33]
  len.forEach((l, i) => {
    const a = i * Math.PI / 6 + [0.05, -0.04, 0.03, 0.06, -0.05, 0.02][i % 6]
    const r = mesh(block(0.072, l, 0.115, { e: 0.45, taper: 0.12 }), M.burst, Math.sin(a) * l / 2, Math.cos(a) * l / 2, 0); r.rotation.z = -a; g.add(r)
  })
  g.add(mesh(block(0.17, 0.17, 0.13, { e: 0.8 }), M.burst))
  return g
}
// A hologram sheet: the job, as the figures hold and work on it.
function sheet(w, h) {
  const g = new THREE.Group(), plane = (a, b, m, x, y) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(a, b), m); o.position.set(x, y, 0.004); g.add(o) }
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), M.holo))
  const t = 0.014
  plane(w, t, M.holoLine, 0, h / 2); plane(w, t, M.holoLine, 0, -h / 2); plane(t, h, M.holoLine, w / 2, 0); plane(t, h, M.holoLine, -w / 2, 0)
  for (let i = 0; i < 4; i++) plane(w * [0.7, 0.5, 0.62, 0.36][i], t * 1.3, M.holoLine, -w * (0.4 - [0.7, 0.5, 0.62, 0.36][i] / 2), h * (0.3 - i * 0.19))
  return g
}
export function makeFigure() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body)
  const torso = group(0, 0, 0)
  torso.add(mesh(block(0.42, 0.66, 0.28), M.joint, 0, 1.24, 0), mesh(block(0.42, 0.2, 0.3, { taper: 0.12 }), M.armor, 0, 0.99, 0), mesh(block(0.15, 0.2, 0.1), M.deep, 0, 0.95, 0.13))
  for (let i = 0; i < 4; i++) torso.add(mesh(block(0.42 + i * 0.045, 0.09, 0.31 + i * 0.014, { e: 0.6 }), i % 2 ? M.armor : M.deep, 0, 1.115 + i * 0.078, 0.012))
  torso.add(mesh(block(0.74, 0.46, 0.4, { e: 0.62, taper: 0.2 }), M.armor, 0, 1.6, 0))
  for (const k of [-1, 1]) { const pec = mesh(block(0.36, 0.28, 0.15, { e: 0.62 }), M.armor, k * 0.175, 1.6, 0.155); pec.rotation.z = k * 0.12; torso.add(pec, mesh(block(0.2, 0.1, 0.26), M.deep, k * 0.21, 1.81, -0.02)) }
  const disc = (r, h, m, z) => { const o = mesh(new THREE.CylinderGeometry(r, r, h, 40), m, 0, 1.6, z); o.rotation.x = Math.PI / 2; return o }
  torso.add(disc(0.125, 0.05, M.joint, 0.222), disc(0.108, 0.05, M.ring, 0.228), disc(0.078, 0.05, M.glow, 0.236))
  torso.add(mesh(new THREE.CylinderGeometry(0.085, 0.11, 0.16, 24), M.joint, 0, 1.86, 0), mesh(block(0.42, 0.42, 0.18), M.deep, 0, 1.58, -0.24), mesh(block(0.12, 0.3, 0.1), M.armor, -0.12, 1.58, -0.33), mesh(block(0.12, 0.3, 0.1), M.armor, 0.12, 1.58, -0.33))
  const hd = head(), L = arm(1), R = arm(-1), l = leg(1), r = leg(-1)
  torso.add(hd, L.upper, R.upper); body.add(torso, l.thigh, r.thigh)
  const small = sheet(0.44, 0.32), big = sheet(0.78, 0.54); body.add(small, big)
  const jets = new THREE.Group(); body.add(jets)
  for (const k of [-1, 1]) { const j = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.34, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false })); j.rotation.x = Math.PI; j.position.set(k * 0.165, -0.13, 0.02); jets.add(j) }
  const set = (a, sx, sz, e) => { a.upper.rotation.set(sx, 0, sz); a.fore.rotation.x = e }
  root.pose = name => {
    for (const o of [torso, l.thigh, r.thigh, l.shin, r.shin, l.foot, r.foot, hd, body]) o.rotation.set(0, 0, 0)
    small.visible = big.visible = jets.visible = false; l.thigh.rotation.z = 0.07; r.thigh.rotation.z = -0.07
    if (name === 'idle') { set(L, 0.05, 0.2, -0.35); set(R, 0.05, -0.2, -0.35) }
    if (name === 'carry') { set(L, -0.62, 0.02, -1.0); set(R, -0.62, -0.02, -1.0); L.upper.rotation.y = -0.25; R.upper.rotation.y = 0.25; small.visible = true; small.position.set(0, 1.36, 0.62); small.rotation.set(-0.35, 0, 0) }
    if (name === 'hold') { set(L, -0.7, -0.02, -1.0); set(R, -0.7, 0.02, -1.0); L.upper.rotation.y = -0.25; R.upper.rotation.y = 0.25 }
    if (/^(work|type)[12]$/.test(name)) { // type: the same arms, the sheet is drawn over it later
      const up = name.endsWith('1')
      set(L, up ? -1.0 : -0.6, -0.12, up ? -0.95 : -1.1); set(R, up ? -0.6 : -1.0, 0.12, up ? -1.1 : -0.95)
      torso.rotation.y = up ? 0.12 : -0.12; hd.rotation.z = up ? 0.08 : -0.08; big.visible = name.startsWith('work'); big.position.set(0, 1.44, 0.74); big.rotation.x = -0.2
    }
    if (name === 'fly') { body.rotation.x = 0.2; set(L, 0.45, 0.32, -0.3); set(R, 0.45, -0.32, -0.3); l.thigh.rotation.x = 0.12; r.thigh.rotation.x = -0.22; r.shin.rotation.x = 0.45; l.shin.rotation.x = 0.15; l.foot.rotation.x = r.foot.rotation.x = 0.5; jets.visible = true }
  }
  root.pose('idle')
  return root
}
export const POSES = ['idle', 'carry', 'work1', 'work2', 'fly']
