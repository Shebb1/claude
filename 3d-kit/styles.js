// Ten ways to show the four models. Each style builds one group per model
// (0 Fable, 1 Opus, 2 Sonnet, 3 Haiku), feet at y = 0, about 2.4 units tall.
import * as THREE from 'three'
import { block, makeFigure, M } from './figure.js'
const C = [0xe5a52e, 0xc9405a, 0x3f74dd, 0x2fa674], SOFT = [0xf3cf82, 0xeb9aa6, 0x9dbcf5, 0x96d9b8]
const P = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.4, metalness: 0, ...o })
const gold = () => P(0xd9a548, { metalness: 0.95, roughness: 0.24 }), dark = () => P(0x201a1c, { roughness: 0.35, clearcoat: 0.6 })
const lit = c => new THREE.MeshBasicMaterial({ color: c })
const at = (g, m, x = 0, y = 0, z = 0, s) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); if (s) o.scale.set(...s); o.castShadow = o.receiveShadow = true; return o }
const sph = (r, m, x, y, z, s) => at(new THREE.SphereGeometry(r, 48, 32), m, x, y, z, s)
const cyl = (r, h, m, x, y, z, r2 = r) => at(new THREE.CylinderGeometry(r2, r, h, 48), m, x, y, z)
const tor = (r, t, m, x, y, z, rx = 0, ry = 0) => { const o = at(new THREE.TorusGeometry(r, t, 18, 80), m, x, y, z); o.rotation.set(rx, ry, 0); return o }
const lathe = (pts, m, seg = 64) => at(new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(p => new THREE.Vector2(...p))).getPoints(70), seg), m)
const rod = (a, b, r, m) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), o = at(new THREE.CapsuleGeometry(r, d.length(), 8, 20), m); o.position.copy(A).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return o }
const G = (...k) => { const g = new THREE.Group(); if (k.length) g.add(...k); return g }
const put = (o, x, y, z, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o }
// The starburst all of them carry.
function burst(R, m, depth = 0.3) {
  const g = G(sph(R * 0.2, m, 0, 0, 0, [1, 1, 0.8]))
  for (let i = 0; i < 12; i++) { const l = R * [1, 0.9, 1.04, 0.88, 0.98, 0.93][i % 6], a = i * Math.PI / 6 + [0.05, -0.04, 0.03][i % 3], o = at(block(R * 0.19, l, R * depth, { e: 0.45, taper: 0.12 }), m, Math.sin(a) * l / 2, Math.cos(a) * l / 2, 0); o.rotation.z = -a; g.add(o) }
  return g
}
const eyes = (x, y, z, r, m = dark()) => G(sph(r, m, -x, y, z, [0.8, 1.15, 0.5]), sph(r, m, x, y, z, [0.8, 1.15, 0.5]), sph(r * 0.32, lit(0xffffff), -x + r * 0.2, y + r * 0.4, z + r * 0.45), sph(r * 0.32, lit(0xffffff), x + r * 0.2, y + r * 0.4, z + r * 0.45))
const size = (g, s) => { g.scale.setScalar(s); return g }

const ruestung = (i, pose = i === 3 ? 'fly' : 'idle') => {
  const f = makeFigure(), arm = P([0xd9a13a, 0xb63a30, 0x3f6fae, 0x2f8f68][i], { metalness: 0.75, roughness: 0.26, clearcoat: 0.7 }), deep = P([0x8a5a1c, 0x6d1e22, 0x233f70, 0x17553f][i], { metalness: 0.7, roughness: 0.36 }), br = P([0xffdc8f, 0xe8785a, 0x9cc4ff, 0x8fe3bb][i], { metalness: 0.2, roughness: 0.4 })
  f.traverse(o => { if (o.material === M.armor) o.material = arm; else if (o.material === M.deep) o.material = deep; else if (o.material === M.burst) o.material = br })
  f.pose(pose); f.rotation.y = 0.3
  if (i === 0) f.add(tor(0.46, 0.022, lit(0xffe2a0), 0, 2.66, 0, 1.35))
  if (i === 1) { const g = new THREE.CylinderGeometry(0.42, 0.86, 1.62, 40, 12, true, Math.PI * 0.62, Math.PI * 0.76), p = g.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, p.getZ(k) * 0.62 + Math.sin(p.getX(k) * 16) * 0.035); g.computeVertexNormals(); f.add(at(g, P(0x5a1420, { side: THREE.DoubleSide, roughness: 0.85, sheen: 1, sheenColor: new THREE.Color(0xc9405a) }), 0, 1.02, -0.1)) }
  if (i === 2) { f.add(tor(0.86, 0.018, br, 0, 1.45, 0, 1.25, 0.25)); f.add(sph(0.085, lit(0xcfe2ff), 0.8, 1.62, 0.3)) }
  return size(put(G(f), 0, pose === 'fly' ? 0.36 : 0, 0), [1, 1.06, 0.98, 0.78][i])
}
const porzellan = i => {
  const w = P(0xf7f2ea, { roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08 }), g = gold(), c = P(C[i], { roughness: 0.25, clearcoat: 1 })
  const o = G(lathe([[0.001, 0.62], [0.2, 0.66], [0.33, 0.95], [0.36, 1.3], [0.27, 1.58], [0.1, 1.68], [0.001, 1.69]], w), tor(0.345, 0.018, g, 0, 1.0, 0, Math.PI / 2), tor(0.3, 0.014, g, 0, 1.52, 0, Math.PI / 2), cyl(0.07, 0.14, g, 0, 1.72, 0), sph(0.36, w, 0, 2.05, 0, [1, 0.96, 0.92]))
  o.add(put(burst(0.24, c, 0.22), 0, 2.05, 0.33), put(burst(0.11, g), 0, 1.3, 0.36))
  for (const s of [-1, 1]) o.add(sph(0.1, g, s * 0.36, 1.45, 0), rod([s * 0.4, 1.4, 0], [s * 0.52, 1.1, 0.06], 0.07, w), sph(0.075, g, s * 0.53, 1.05, 0.07), rod([s * 0.53, 1.0, 0.08], [s * 0.48, 0.76, 0.2], 0.065, w), sph(0.085, w, s * 0.47, 0.68, 0.24), rod([s * 0.15, 0.6, 0], [s * 0.16, 0.2, 0], 0.09, w), sph(0.09, g, s * 0.155, 0.42, 0.01), at(block(0.2, 0.13, 0.32), w, s * 0.16, 0.07, 0.05))
  if (i === 0) for (let k = 0; k < 9; k++) { const a = (k - 4) * 0.3; o.add(rod([Math.sin(a) * 0.42, 2.05 + Math.cos(a) * 0.42, -0.08], [Math.sin(a) * 0.62, 2.05 + Math.cos(a) * 0.62, -0.1], 0.018, g)) }
  if (i === 1) o.add(lathe([[0.36, 1.2], [0.42, 0.9], [0.62, 0.3], [0.7, 0.04]], P(C[1], { roughness: 0.25, clearcoat: 1, side: THREE.DoubleSide })), tor(0.7, 0.02, g, 0, 0.04, 0, Math.PI / 2))
  if (i === 2) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const q = at(block(0.13, 0.62 - k * 0.09, 0.03), k % 2 ? c : w, s * (0.4 + k * 0.13), 1.62 + k * 0.1, -0.22); q.rotation.z = -s * (0.45 + k * 0.24); o.add(q) }
  if (i === 3) o.add(rod([0, 2.38, 0], [0.03, 2.56, 0], 0.016, g), put(at(block(0.16, 0.26, 0.05), c), 0.12, 2.64, 0, 0, 0, -0.9), put(at(block(0.14, 0.2, 0.05), c), -0.06, 2.64, 0, 0, 0, 0.8))
  return size(o, [1, 1.05, 0.98, 0.76][i])
}
const glas = i => {
  const gl = new THREE.MeshPhysicalMaterial({ color: SOFT[i], transmission: 0.96, thickness: 0.5, roughness: 0.05, ior: 1.35, attenuationColor: new THREE.Color(C[i]), attenuationDistance: 1.1, clearcoat: 1, envMapIntensity: 1.6 }), o = G()
  const S = [[[0.001, 0.2], [0.3, 0.24], [0.5, 0.7], [0.46, 1.2], [0.26, 1.7], [0.1, 2.1], [0.001, 2.42]], [[0.001, 0.12], [0.5, 0.16], [0.66, 0.62], [0.6, 1.2], [0.44, 1.75], [0.36, 2.1], [0.2, 2.38], [0.001, 2.44]], [[0.001, 0.2], [0.24, 0.22], [0.44, 0.55], [0.26, 1.05], [0.4, 1.55], [0.34, 1.98], [0.001, 2.2]], [[0.001, 0.2], [0.3, 0.22], [0.46, 0.55], [0.44, 0.9], [0.28, 1.2], [0.001, 1.32]]][i]
  o.add(lathe(S, gl)); const y = [0.98, 1.15, 1.6, 0.74][i]
  const b = put(burst([0.3, 0.42, 0.25, 0.27][i], lit(new THREE.Color(C[i]).lerp(new THREE.Color(0xffffff), 0.35)), 0.3), 0, y, 0); o.add(b, sph(0.07, lit(0xffffff), 0, y, 0.06))
  o.add(tor([0.62, 0.8, 0.56, 0.58][i], 0.022, P(C[i], { metalness: 0.9, roughness: 0.2 }), 0, 0.1, 0, Math.PI / 2), cyl([0.56, 0.74, 0.5, 0.52][i], 0.06, dark(), 0, 0.05, 0))
  for (let k = 0; k < 7; k++) o.add(sph(0.025 + (k % 3) * 0.012, lit(0xffffff), Math.sin(k * 2.3) * 0.16, y + (k - 3) * 0.13, Math.cos(k * 2.3) * 0.16))
  return o
}
const tiere = i => {
  const f = (c, o = {}) => P(c, { flatShading: true, roughness: 0.7, ...o }), ico = (r, m, x, y, z, s, d = 1) => at(new THREE.IcosahedronGeometry(r, d), m, x, y, z, s), cone = (r, h, m, x, y, z, rx = 0, rz = 0, n = 5) => { const q = at(new THREE.ConeGeometry(r, h, n), m, x, y, z); q.rotation.set(rx, 0.3, rz); return q }
  const w = f(0xfff3e2), k = dark(), o = G()
  if (i === 0) { const c = f(0xe0782c), d = f(0x5b2d1c); o.add(cone(0.56, 1.35, c, 0, 0.68, 0, 0, 0, 7), ico(0.32, w, 0, 0.78, 0.26, [0.8, 1.3, 0.6]), ico(0.42, c, 0, 1.6, 0.06, [1.1, 0.86, 0.95]), cone(0.2, 0.46, w, 0, 1.5, 0.52, 1.6, 0, 6), sph(0.055, k, 0, 1.5, 0.76), cone(0.17, 0.46, c, -0.27, 2.02, 0, 0, 0.22, 4), cone(0.17, 0.46, c, 0.27, 2.02, 0, 0, -0.22, 4), cone(0.09, 0.26, d, -0.27, 1.98, 0.08, 0, 0.22, 4), cone(0.09, 0.26, d, 0.27, 1.98, 0.08, 0, -0.22, 4)); for (const s of [-1, 1]) o.add(ico(0.14, d, s * 0.2, 0.1, 0.42, [0.9, 0.7, 1.3])); o.add(put(G(ico(0.34, c, 0, 0, 0, [0.85, 1.7, 0.85]), ico(0.2, w, 0, 0.58, 0, [0.85, 1.4, 0.85])), 0.72, 0.62, -0.2, 0, 0, -0.5), eyes(0.17, 1.68, 0.41, 0.06)) }
  if (i === 1) { const c = f(0x9c4a42), d = f(0x6d2f2e); o.add(ico(0.78, c, 0, 0.86, 0, [1, 1.08, 0.86], 2), ico(0.46, f(0xe6b39a), 0, 0.82, 0.4, [1, 1.15, 0.72], 2), ico(0.5, c, 0, 1.86, 0.08, [1.08, 0.94, 0.95], 2), ico(0.22, f(0xe6b39a), 0, 1.74, 0.52, [1.15, 0.82, 0.8], 2), sph(0.07, k, 0, 1.82, 0.7, [1.3, 0.85, 0.8])); for (const s of [-1, 1]) o.add(ico(0.18, d, s * 0.42, 2.22, 0, [1, 1, 0.6]), ico(0.27, d, s * 0.4, 0.24, 0.38, [1, 0.95, 1.3]), ico(0.23, d, s * 0.78, 1.08, 0.2, [0.8, 1.75, 0.9])); o.add(eyes(0.2, 1.96, 0.5, 0.06)) }
  if (i === 2) { const c = f(0x3f74dd), d = f(0x2a4c9c); o.add(ico(0.5, c, 0, 1.05, 0, [0.9, 1.25, 0.95], 2), ico(0.34, w, 0, 0.98, 0.26, [0.85, 1.3, 0.72], 2), ico(0.36, c, 0, 1.78, 0.08, 0, 2), cone(0.1, 0.36, f(0xf2a83b), 0, 1.74, 0.55, 1.57, 0, 5), cone(0.07, 0.34, c, 0, 2.2, -0.04, -0.4, 0, 4), cone(0.06, 0.26, d, 0.09, 2.14, -0.06, -0.5, -0.4, 4)); for (const s of [-1, 1]) o.add(put(ico(0.3, d, 0, 0, 0, [0.35, 1.7, 0.95]), s * 0.5, 1.1, -0.06, 0.3, 0, s * 0.28), rod([s * 0.15, 0.45, 0], [s * 0.15, 0.06, 0.02], 0.026, f(0xf2a83b)), at(block(0.18, 0.05, 0.26), f(0xf2a83b), s * 0.15, 0.03, 0.08)); o.add(put(ico(0.26, d, 0, 0, 0, [0.7, 0.3, 2.1]), 0, 0.72, -0.6, 0.6), eyes(0.15, 1.86, 0.38, 0.055)) }
  if (i === 3) { const c = f(0x49b377), d = f(0x2f8157); o.add(ico(0.6, c, 0, 0.5, 0, [1.08, 0.78, 1], 2), ico(0.42, f(0xe9f3c9), 0, 0.42, 0.28, [1.1, 0.8, 0.82], 2)); for (const s of [-1, 1]) o.add(ico(0.2, c, s * 0.3, 0.98, 0.22, undefined, 2), sph(0.13, w, s * 0.31, 1.02, 0.32), sph(0.075, k, s * 0.31, 1.03, 0.42), ico(0.32, d, s * 0.56, 0.3, -0.08, [0.75, 0.9, 1.35]), at(block(0.34, 0.07, 0.32), d, s * 0.5, 0.04, 0.42), rod([s * 0.3, 0.42, 0.42], [s * 0.3, 0.07, 0.56], 0.06, c)); const m = tor(0.24, 0.018, k, 0, 0.7, 0.5, -0.2); m.geometry = new THREE.TorusGeometry(0.24, 0.018, 10, 40, Math.PI); m.rotation.set(-0.25, 0, Math.PI); o.add(m) }
  o.add(put(burst([0.17, 0.26, 0.17, 0.17][i], P(0xd97757, { roughness: 0.5 }), 0.3), 0, [0.8, 0.86, 1.02, 0.4][i], [0.45, 0.72, 0.5, 0.62][i], -0.1)); return o
}
const vinyl = i => {
  const c = P([0xf0b03c, 0xd9536a, 0x5b8bea, 0x4dbd88][i], { roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.3 }), w = P(0xfff6ea, { roughness: 0.4, clearcoat: 0.6 }), g = gold(), o = G()
  const tall = [0.95, 1.15, 0.95, 0.62][i], r = [0.52, 0.62, 0.5, 0.5][i], y = 0.24 + r + tall / 2 - 0.1
  o.add(at(new THREE.CapsuleGeometry(r, tall * 0.72, 20, 48), c, 0, y, 0)); const top = y + tall * 0.36 + r, ey = top - r * 0.95
  o.add(sph(r * 0.78, w, 0, y - tall * 0.24, r * 0.34, [0.85, 0.95, 0.82]), eyes(r * 0.36, ey, r * 0.9, r * 0.13)); for (const s of [-1, 1]) o.add(sph(r * 0.13, P(0xff9d8a, { roughness: 0.6 }), s * r * 0.6, ey - r * 0.24, r * 0.76, [1.1, 0.7, 0.5]), rod([s * r * 0.98, y + 0.02, 0.06], [s * r * 1.3, y - 0.24, 0.16], r * 0.17, c), rod([s * r * 0.4, 0.34, 0.02], [s * r * 0.42, 0.16, 0.06], r * 0.24, c))
  const mo = at(new THREE.TorusGeometry(r * 0.13, r * 0.028, 10, 30, Math.PI), dark(), 0, ey - r * 0.16, r * 0.97); mo.rotation.z = Math.PI; o.add(mo, put(burst(r * 0.3, P(0xd97757, { roughness: 0.35, clearcoat: 0.6 }), 0.35), 0, y - tall * 0.22, r * 1.0))
  if (i === 0) { o.add(cyl(0.27, 0.15, g, 0, top + 0.03, 0, 0.31)); for (let k = 0; k < 7; k++) { const a = k * Math.PI * 2 / 7; o.add(rod([Math.sin(a) * 0.28, top + 0.08, Math.cos(a) * 0.28], [Math.sin(a) * 0.34, top + 0.24, Math.cos(a) * 0.34], 0.03, g), sph(0.045, P(C[1], { roughness: 0.2 }), Math.sin(a) * 0.35, top + 0.3, Math.cos(a) * 0.35)) } }
  if (i === 1) { o.add(tor(r * 0.96, 0.1, w, 0, ey - r * 0.62, 0, Math.PI / 2 - 0.08), put(at(block(0.2, 0.56, 0.1), w), 0.3, ey - r * 1.05, r * 0.92, -0.1, 0, 0.12)); const h = sph(0.42, P(0x3b2030, { roughness: 0.8 }), 0.08, top - 0.02, 0, [1.12, 0.32, 1.12]); h.rotation.z = -0.16; o.add(h, sph(0.045, P(0x3b2030), 0.1, top + 0.14, 0)) }
  if (i === 2) { const b = at(new THREE.TorusGeometry(r * 1.06, 0.045, 14, 60, Math.PI), dark(), 0, ey + 0.06, 0); o.add(b); for (const s of [-1, 1]) { const q = cyl(0.17, 0.13, w, s * r * 1.05, ey + 0.02, 0); q.rotation.z = Math.PI / 2; o.add(q) } }
  if (i === 3) o.add(rod([0, top - 0.02, 0], [0, top + 0.2, 0], 0.025, P(0x2a7a50)), put(sph(0.15, P(0x7be0a8, { roughness: 0.4 }), 0, 0, 0, [1.25, 0.28, 0.7]), 0.17, top + 0.26, 0, 0, 0, 0.45), put(sph(0.13, P(0x7be0a8, { roughness: 0.4 }), 0, 0, 0, [1.25, 0.28, 0.7]), -0.14, top + 0.24, 0, 0, 0, -0.5))
  return o
}
const kerne = (i, bare) => {
  const m = P(C[i], { metalness: 0.85, roughness: 0.18, clearcoat: 1 }), o = G(), y = [1.35, 1.35, 1.25, 0.95][i], R = [0.52, 0.62, 0.48, 0.36][i], n = [4, 3, 2, 1][i]
  o.add(put(burst(R, m, 0.4), 0, y, 0), sph(R * 0.26, lit(new THREE.Color(C[i]).lerp(new THREE.Color(0xffffff), 0.75)), 0, y, 0.05)); const g = gold()
  for (let k = 0; k < n; k++) { const q = R * 1.28 + k * 0.1, rx = 1.2 - k * 0.62, ry = 0.35 + k * 0.7; o.add(tor(q, 0.016, k % 2 ? m : g, 0, y, 0, rx, ry)); const v = new THREE.Vector3(Math.cos(0.8 + k * 2.1) * q, Math.sin(0.8 + k * 2.1) * q, 0).applyEuler(new THREE.Euler(rx, ry, 0)); o.add(sph(0.065, P(0xfff4e2, { roughness: 0.15, clearcoat: 1 }), v.x, y + v.y, v.z)) }
  if (!bare) o.add(cyl(0.42, 0.09, dark(), 0, 0.045, 0, 0.38), tor(0.36, 0.014, lit(SOFT[i]), 0, 0.095, 0, Math.PI / 2)); return o
}
const literatur = i => {
  const o = G(), g = gold(), pg = P(0xfaf0dc, { roughness: 0.85 }), c = P(C[i], { roughness: 0.55 }), b = P(0xd97757, { roughness: 0.4 })
  if (i === 0) { for (const s of [-1, 1]) { o.add(put(at(block(0.98, 1.42, 0.07, { e: 0.18 }), c), s * 0.45, 1.05, 0, 0, -s * 0.42), put(at(block(0.86, 1.28, 0.16, { e: 0.2 }), pg), s * 0.42, 1.07, 0.1, 0, -s * 0.42)); for (let k = 0; k < 5; k++) o.add(put(at(new THREE.BoxGeometry(0.5 - (k % 3) * 0.1, 0.02, 0.01), P(0xb89c78)), s * 0.45, 0.78 - k * 0.09, 0.2, 0, -s * 0.42)) } o.add(rod([0, 0.4, 0.0], [0, 1.72, 0.0], 0.05, g), put(burst(0.36, b), 0, 2.12, 0.15), put(eyes(0.36, 0, 0, 0.075), 0, 1.3, 0.24)); for (let k = 0; k < 8; k++) o.add(sph(0.026, lit(0xffe3a3), Math.sin(k * 2.2) * 0.55, 1.8 + (k % 4) * 0.16, 0.2)) }
  if (i === 1) { const cs = [0x7a2233, 0xc9405a, 0x4a1a2a]; for (let k = 0; k < 3; k++) { const w = 1.5 - k * 0.16, q = G(at(block(w, 0.44, 1.0, { e: 0.16 }), P(cs[k], { roughness: 0.5 })), at(block(w * 0.94, 0.34, 1.02, { e: 0.14 }), pg, w * 0.045, 0, 0.02)); for (const s of [-0.38, 0.38]) q.add(at(new THREE.BoxGeometry(0.035, 0.45, 1.01), g, s * w - 0.05, 0, 0)); o.add(put(q, 0, 0.23 + k * 0.45, 0, 0, [0.12, -0.16, 0.08][k])) } o.add(put(burst(0.44, b, 0.4), 0, 1.86, 0), cyl(0.2, 0.1, g, 0, 1.41, 0), put(eyes(0.2, 0, 0, 0.075), 0, 0.69, 0.56, 0, -0.16)) }
  if (i === 2) { o.add(lathe([[0.001, 0.02], [0.5, 0.03], [0.6, 0.3], [0.5, 0.62], [0.26, 0.76], [0.24, 0.9], [0.31, 0.95], [0.29, 1.0], [0.2, 0.98]], P(0x2b4fa8, { roughness: 0.08, clearcoat: 1, metalness: 0.1 })), tor(0.27, 0.028, g, 0, 0.88, 0, Math.PI / 2), put(burst(0.2, b, 0.3), 0, 0.3, 0.6), eyes(0.16, 0.56, 0.57, 0.06)); const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(0.36, 0.36, 0.34, 1.1, 0.05, 1.66); s.bezierCurveTo(-0.2, 1.1, -0.22, 0.4, 0, 0); const q = at(new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 40 }), P(0xf4f7ff, { roughness: 0.7, side: THREE.DoubleSide })); const f = G(q, rod([0, -0.42, 0.01], [0.03, 1.5, 0.01], 0.017, g)); for (let k = 0; k < 9; k++) f.add(put(at(new THREE.BoxGeometry(0.2, 0.008, 0.052), P(C[2])), 0.12, 0.3 + k * 0.12, 0.01, 0, 0, 0.75)); o.add(put(f, 0.03, 1.0, 0, 0, 0.2, -0.28)) }
  if (i === 3) { const pap = P(0xe9f7dd, { roughness: 0.75, emissive: 0x9ad9a5, emissiveIntensity: 0.35 }); o.add(lathe([[0.2, 0.3], [0.42, 0.42], [0.52, 0.72], [0.42, 1.02], [0.2, 1.14]], pap), cyl(0.24, 0.09, dark(), 0, 0.27, 0), cyl(0.24, 0.09, dark(), 0, 1.17, 0)); for (let k = 0; k < 6; k++) { const y = 0.42 + k * 0.12, r = Math.sqrt(Math.max(0, 1 - ((y - 0.72) / 0.5) ** 2)) * 0.5 + 0.02; o.add(tor(r, 0.008, P(0x7fb88a), 0, y, 0, Math.PI / 2)) } o.add(put(burst(0.19, b, 0.2), 0, 0.6, 0.53), eyes(0.15, 0.88, 0.47, 0.055)); const h = at(new THREE.TorusGeometry(0.17, 0.016, 10, 40, Math.PI), dark(), 0, 1.22, 0); o.add(h, rod([0, 0.22, 0], [0, 0.08, 0], 0.012, P(C[1])), at(new THREE.ConeGeometry(0.05, 0.14, 20), P(C[1]), 0, 0.07, 0)) }
  return o
}
const schach = i => {
  const m = [gold(), P(0x6d1830, { roughness: 0.14, clearcoat: 1 }), P(0x27407e, { roughness: 0.14, clearcoat: 1 }), P(0x1f6b4c, { roughness: 0.14, clearcoat: 1 })][i], g = i ? gold() : P(0xfff2dc, { roughness: 0.15, clearcoat: 1 }), h = [1.75, 1.85, 1.6, 1.12][i], w = [0.95, 1.05, 0.92, 0.84][i], o = G()
  o.add(lathe([[0.001, 0], [0.56, 0], [0.58, 0.1], [0.5, 0.2], [0.42, 0.26], [0.38, 0.34], [0.24, 0.52], [0.18, h * 0.62], [0.2, h * 0.8], [0.33, h * 0.86], [0.22, h * 0.92], [0.24, h]].map(([x, y]) => [x * w, y]), m), tor(0.52 * w, 0.03, g, 0, 0.17, 0, Math.PI / 2), tor(0.33 * w, 0.028, g, 0, h * 0.865, 0, Math.PI / 2))
  if (i === 0) { o.add(lathe([[0.2, h], [0.24, h + 0.12], [0.36, h + 0.34], [0.3, h + 0.33], [0.001, h + 0.24]], m)); for (let k = 0; k < 9; k++) o.add(sph(0.045, g, Math.sin(k * 0.698) * 0.36, h + 0.37, Math.cos(k * 0.698) * 0.36)); o.add(put(burst(0.27, g), 0, h + 0.6, 0)) }
  if (i === 1) o.add(lathe([[0.22, h], [0.26, h + 0.16], [0.33, h + 0.34], [0.2, h + 0.42], [0.001, h + 0.44]], m), tor(0.32, 0.024, g, 0, h + 0.33, 0, Math.PI / 2), put(burst(0.3, g), 0, h + 0.76, 0))
  if (i === 2) { const q = lathe([[0.001, h - 0.02], [0.2, h + 0.02], [0.29, h + 0.24], [0.2, h + 0.5], [0.001, h + 0.66]], m); o.add(q, sph(0.06, g, 0, h + 0.7, 0), put(at(new THREE.BoxGeometry(0.4, 0.04, 0.34), g), 0.14, h + 0.4, 0.06, 0, 0, 0.8), put(burst(0.17, g), 0, h + 0.2, 0.28)) }
  if (i === 3) o.add(sph(0.32, m, 0, h + 0.22, 0), put(burst(0.24, g), 0, h + 0.22, 0.27)); return o
}
const astro = i => {
  const w = P(0xeeebe6, { roughness: 0.6 }), c = P(C[i], { roughness: 0.45 }), k = dark(), gr = P(0x9b9a9c, { roughness: 0.5, metalness: 0.4 }), o = G()
  o.add(at(block(0.86, 0.86, 0.6, { e: 0.6, taper: 0.06 }), w, 0, 1.12, 0), at(block(0.74, 0.12, 0.62, { e: 0.6 }), c, 0, 0.78, 0), at(block(0.72, 0.86, 0.32, { e: 0.4 }), gr, 0, 1.2, -0.38), sph(0.5, w, 0, 1.92, 0, [1, 0.96, 0.98]), sph(0.44, P(0x141827, { roughness: 0.04, metalness: 0.5, clearcoat: 1, envMapIntensity: 1.7 }), 0, 1.92, 0.14, [0.95, 0.82, 0.92]), tor(0.36, 0.05, c, 0, 1.5, 0, Math.PI / 2), at(block(0.42, 0.26, 0.1, { e: 0.4 }), gr, 0, 1.18, 0.3))
  o.add(put(burst(0.2, lit(new THREE.Color(C[i]).lerp(new THREE.Color(0xffffff), 0.45)), 0.2), 0, 1.93, 0.55)); for (let q = 0; q < 3; q++) o.add(sph(0.032, lit(C[(i + q) % 4]), -0.11 + q * 0.11, 1.2, 0.36))
  for (const s of [-1, 1]) { const up = i === 0 && s === 1 || i === 3; const e = up ? [s * 0.78, 1.52, 0.1] : [s * 0.62, 0.98, 0.1], h = up ? [s * 0.8, 1.98, 0.14] : [s * 0.54, 0.72, 0.28]; o.add(rod([s * 0.42, 1.36, 0], e, 0.145, w), rod(e, h, 0.13, w), tor(0.135, 0.032, c, (e[0] + h[0]) / 2, (e[1] + h[1]) / 2, (e[2] + h[2]) / 2, Math.PI / 2), sph(0.14, k, ...h), rod([s * 0.2, 0.7, 0], [s * 0.23, 0.32, 0], 0.175, w), tor(0.18, 0.032, c, s * 0.22, 0.45, 0, Math.PI / 2), at(block(0.32, 0.22, 0.48), gr, s * 0.23, 0.11, 0.06)) }
  if (i === 1) o.add(rod([-0.74, 0, 0.3], [-0.74, 2.42, 0.3], 0.022, gr), at(block(0.4, 0.28, 0.03, { e: 0.15 }), c, -0.94, 2.26, 0.3)); if (i === 2) for (const s of [-1, 1]) { const q = cyl(0.13, 0.12, c, s * 0.5, 1.92, 0); q.rotation.z = Math.PI / 2; o.add(q, rod([s * 0.52, 1.98, 0], [s * 0.6, 2.4, 0], 0.014, gr), sph(0.04, lit(SOFT[2]), s * 0.6, 2.42, 0)) }
  if (i === 3) for (const s of [-1, 1]) o.add(at(new THREE.ConeGeometry(0.09, 0.42, 20), lit(0xffd9a0), s * 0.2, 0.42, -0.42, [1, -1, 1]))
  return size(put(G(o), 0, i === 3 ? 0.5 : 0, 0), [0.98, 1.06, 0.98, 0.74][i])
}
const bots = i => {
  const w = P(0xf5f1ea, { roughness: 0.2, clearcoat: 1 }), c = P(C[i], { roughness: 0.25, clearcoat: 1 }), k = P(0x12131a, { roughness: 0.06, clearcoat: 1 }), e = lit(SOFT[i]), o = G(), R = [0.6, 0.72, 0.58, 0.46][i], y = [1.3, 1.35, 1.3, 1.0][i]
  o.add(sph(R, w, 0, y, 0, [1, i === 1 ? 0.94 : 1, 0.96]), sph(R * 0.8, k, 0, y + R * 0.06, R * 0.36, [1, 0.72, 0.8]), tor(R * 1.0, R * 0.06, c, 0, y - R * 0.1, 0, Math.PI / 2 + 0.1)); const z = R * 0.99, Y = y + R * 0.08
  const arcE = (s, up) => { const q = at(new THREE.TorusGeometry(R * 0.12, R * 0.035, 10, 30, Math.PI), e, s * R * 0.32, Y, z); if (!up) q.rotation.z = Math.PI; return q }
  for (const s of [-1, 1]) { if (i === 0) o.add(put(burst(R * 0.17, e, 0.2), s * R * 0.32, Y, z)); if (i === 1) o.add(at(block(R * 0.24, R * 0.1, 0.03), e, s * R * 0.32, Y, z)); if (i === 2) o.add(arcE(s, true)); if (i === 3) o.add(sph(R * 0.13, e, s * R * 0.34, Y, z, [1, 1.25, 0.3])); const h = sph(R * 0.2, c, s * R * 1.32, y - R * 0.42, R * 0.3, [0.85, 1.1, 0.85]); o.add(h, sph(R * 0.09, gold(), s * R * 1.32, y - R * 0.14, R * 0.26)) }
  o.add(rod([0, y + R * 0.95, 0], [0, y + R * 1.22, 0], 0.022, gold()), put(burst(R * [0.36, 0.42, 0.32, 0.34][i], P(0xd97757, { roughness: 0.3, clearcoat: 0.8 })), 0, y + R * 1.55, 0))
  if (i === 0) for (const s of [-1, 1]) o.add(put(at(new THREE.TorusGeometry(R * 0.34, R * 0.045, 10, 40, Math.PI * 1.1), gold()), s * R * 0.72, y + R * 0.72, -0.1, 0, 0, s > 0 ? -0.9 : 0.9)); if (i === 1) o.add(tor(R * 1.36, 0.028, gold(), 0, y - R * 0.05, 0, 1.3, 0.25)); if (i === 2) for (const s of [-1, 1]) { const q = cyl(R * 0.3, R * 0.2, c, s * R * 1.0, y + R * 0.1, 0); q.rotation.z = Math.PI / 2; o.add(q) }
  o.add(at(new THREE.ConeGeometry(R * 0.42, R * 0.9, 36, 1, true), new THREE.MeshBasicMaterial({ color: SOFT[i], transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }), 0, y - R * 1.4, 0), tor(R * 0.3, R * 0.05, e, 0, y - R * 0.96, 0, Math.PI / 2)); o.children[o.children.length - 2].castShadow = false; return o
}
export const STYLES = [
  ['ruestung', 'Rüstung mit Charakter', ruestung, 0x2a1f1a, 'Die jetzige Figur, aber je Modell eigenes Metall und Merkmal: Heiligenschein, Umhang, Orbit, Düsen.'],
  ['porzellan', 'Porzellan und Gold', porzellan, 0x3a3040, 'Glatte weiße Androiden mit Goldgelenken. Strahlenkranz, Robe, Flügel und Spross.'],
  ['glas', 'Glaswesen', glas, 0x1d2430, 'Durchsichtige Körper, in denen der Claude-Stern leuchtet. Jede Form steht für ein Modell.'],
  ['tiere', 'Fabeltiere', tiere, 0xe9dcc6, 'Kantige Tiere: Fable ist der Fuchs, Opus der Bär, Sonnet der Singvogel, Haiku der Frosch.'],
  ['vinyl', 'Sammelfiguren', vinyl, 0xf0d9cb, 'Runde Vinylfiguren mit Gesicht: Krone, Baskenmütze, Kopfhörer und Blatt.'],
  ['kerne', 'Sternkerne', kerne, 0x17151f, 'Abstrakt: schwebende Sterne. Größe und Zahl der Umlaufbahnen unterscheiden die Modelle.'],
  ['literatur', 'Aus der Literatur', literatur, 0x4a3527, 'Die Namen wörtlich: Fabelbuch, Bücherstapel, Tintenfass mit Feder und Papierlaterne.'],
  ['schach', 'Schachfiguren', schach, 0xd8d3cc, 'Edle Spielsteine: Dame, König, Läufer und Bauer, gekrönt vom Stern.'],
  ['astro', 'Astronauten', astro, 0x141a2e, 'Raumfahrer mit Stern im Visier. Farbe, Haltung und Ausrüstung unterscheiden sie.'],
  ['bots', 'Schwebe-Bots', bots, 0x243238, 'Kugelroboter mit leuchtenden Augen. Jeder Blick und jede Form ist anders.'],
]
