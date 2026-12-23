// Halle 3: the factory hall, drawn as one SVG string from plain state.
// Pure: no DOM, no clock. Motion is SMIL inside the SVG (the pane draws it
// with isInteractive, which runs SMIL). Eleven designs share one layout:
// the belt leaves the chat at the front, runs right, turns left (back),
// runs up the right side, turns left again and returns to the chat.

import { is3d, renderForge } from './forge.js'

const S = 68, OX = 80, OY = 906, KX = 0.18, KD = 0.58, VW = 900, VH = 1000
// A portrait scene for a tall side pane: the hall runs deep, a wall with the
// progress board closes it at the back, a header carries the texts.
const VX = 0
// The floor in world units (x across, d deep) and the back wall's height.
const FX0 = -0.6, FX1 = 9.6, FD0 = -1.6, FD1 = 11, WALL = 4.6
let SNAP = 0

function P(x, d, z = 0) {
  let sx = OX + x * S + d * S * KX, sy = OY - d * S * KD - z * S
  if (SNAP) { sx = Math.round(sx / SNAP) * SNAP; sy = Math.round(sy / SNAP) * SNAP }
  return [sx, sy]
}
const r1 = n => Math.round(n * 10) / 10
const pts = a => a.map(p => r1(p[0]) + ',' + r1(p[1])).join(' ')
const esc = s => String(s).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s)
function attrs(o) {
  let s = ''
  if (o.stroke) s += ` stroke="${o.stroke}" stroke-width="${o.sw || 1}" stroke-linejoin="round"`
  if (o.op != null) s += ` opacity="${o.op}"`
  if (o.filter) s += ` filter="url(#${o.filter})"`
  return s
}
const poly = (a, fill, o = {}) => `<polygon points="${pts(a)}" fill="${fill}"${attrs(o)}/>`
const line = (a, b, c, w = 1, extra = '') =>
  `<line x1="${r1(a[0])}" y1="${r1(a[1])}" x2="${r1(b[0])}" y2="${r1(b[1])}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"${extra}/>`
function rgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h.slice(0, 6), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255] }
function shade(h, f) {
  if (!h || h[0] !== '#') return h
  const m = v => Math.max(0, Math.min(255, Math.round(f >= 0 ? v + (255 - v) * f : v * (1 + f))))
  return '#' + rgb(h).map(m).map(v => v.toString(16).padStart(2, '0')).join('')
}
function box(x, d, z, w, dd, h, c, o = {}) {
  const col = typeof c === 'string' ? { top: shade(c, 0.14), front: shade(c, -0.1), side: shade(c, -0.3) } : c
  const A = P(x, d, z), B = P(x + w, d, z), C = P(x + w, d + dd, z)
  const At = P(x, d, z + h), Bt = P(x + w, d, z + h), Ct = P(x + w, d + dd, z + h), Dt = P(x, d + dd, z + h)
  return poly([A, B, Bt, At], col.front, o) + poly([B, C, Ct, Bt], col.side, o) + poly([At, Bt, Ct, Dt], col.top, o)
}
const cbox = (x, d, z, w, dd, h, c, o) => box(x - w / 2, d - dd / 2, z, w, dd, h, c, o)
const bob = (svg, amp = 4) =>
  `<g>${svg}<animateTransform attributeName="transform" type="translate" values="0 0;0 ${-amp};0 0" dur="0.7s" repeatCount="indefinite"/></g>`

// ---------- belt path (x = right, d = depth, larger d further back) ----------
const XS = 0.42, Y0 = 0.9, Y1 = 9.4, XR = 7.5, RR = 0.9, HW = 0.45, ZT = 0.55
const PATH = (() => {
  const p = []
  const seg = (a, b) => { const n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.1)); for (let i = 0; i < n; i++) { const t = i / n; p.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]) } }
  const arc = (cx, cy, a0, a1) => { for (let i = 0; i < 14; i++) { const a = a0 + (a1 - a0) * i / 14; p.push([cx + RR * Math.cos(a), cy + RR * Math.sin(a)]) } }
  seg([XS, Y0], [XR - RR, Y0]); arc(XR - RR, Y0 + RR, -Math.PI / 2, 0)
  seg([XR, Y0 + RR], [XR, Y1 - RR]); arc(XR - RR, Y1 - RR, 0, Math.PI / 2)
  seg([XR - RR, Y1], [XS, Y1]); p.push([XS, Y1])
  const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]))
  const tan = p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l] })
  const inner = p.map((q, i) => [q[0] - tan[i][1] * HW, q[1] + tan[i][0] * HW])
  const outer = p.map((q, i) => [q[0] + tan[i][1] * HW, q[1] - tan[i][0] * HW])
  return { p, s, tan, inner, outer, L: s[s.length - 1] }
})()
function at(s) {
  s = Math.max(0, Math.min(PATH.L, s))
  let i = 0; while (i < PATH.s.length - 2 && PATH.s[i + 1] < s) i++
  const u = (s - PATH.s[i]) / ((PATH.s[i + 1] - PATH.s[i]) || 1)
  const a = PATH.p[i], b = PATH.p[i + 1]
  return { x: a[0] + (b[0] - a[0]) * u, d: a[1] + (b[1] - a[1]) * u, i }
}
function nearestS(x, d) { let best = 1e9, bs = 0; PATH.p.forEach((q, i) => { const v = (q[0] - x) ** 2 + (q[1] - d) ** 2; if (v < best) { best = v; bs = PATH.s[i] } }); return bs }

// ---------- fixed stations ----------
export const STATIONS = [
  { m: 'fable', name: 'Fable', role: 'plant den Auftrag', x: 2.6, d: -0.6, hat: 'crown', hold: 'book', look: { hair: 'white', glasses: 'round', stache: true, suit: true, icon: 'chart' } },
  { m: 'opus', name: 'Opus', role: 'plant mit', x: 4.8, d: -0.6, hat: 'beret', hold: 'palette', look: { hat: 'beret', scarf: true, icon: 'gear' } },
  { m: 'haiku', name: 'Haiku', role: 'einfache Aufgaben', x: 8.75, d: 2.3, hat: 'cap', hold: 'paper', look: { hat: 'cap', icon: 'code' } },
  { m: 'sonnet', name: 'Sonnet', role: 'erster Entwurf', x: 8.75, d: 5.1, hat: 'shades', hold: 'clip', look: { hat: 'beanie', phones: true, icon: 'play' } },
  { m: 'opus', name: 'Opus', role: 'überarbeitet', x: 8.75, d: 7.9, hat: 'beret', hold: 'pen', look: { glasses: 'square', hood: true, icon: 'doc' } },
  { m: 'fable', name: 'Fable', role: 'Sicherheit + Abnahme', x: 5.4, d: 10.25, hat: 'crown', hold: 'glass', look: { glasses: 'shades', hood: true, icon: 'bug' } },
]
const ST = STATIONS
const ORCH = { m: 'orch', name: 'Orchestrator', role: 'verteilt', x: 3.9, d: 5.0, scale: 1.3, orch: true, hat: 'tophat', hold: 'clapper', look: { glasses: 'shades', square: true, icon: 'star' }, bx: 3.9, bd: 0.9 }
ST.forEach(F => { F.s = nearestS(F.x, F.d); const q = at(F.s); F.bx = q.x; F.bd = q.d })
const MC = { fable: '#e2a93b', opus: '#d9683f', sonnet: '#4f7be0', haiku: '#3fae7c', orch: '#8f74d6' }
const sAt = i => (i < 0 ? 0 : i > 5 ? PATH.L : ST[i].s)

// ---------- belt ----------
function beltItems(st) {
  const b = st.belt, zb = b.zb ?? 0.2, items = [], N = PATH.p.length, step = 4
  const o = { stroke: b.stroke, sw: b.sw, filter: b.filter ? st.k + '-' + b.filter : null }
  for (let i = 0; i < N - 1; i += step) {
    const j = Math.min(i + step, N - 1), tn = PATH.tan[(i + j) >> 1]
    let s = ''
    for (const [E, sign] of [[PATH.outer, 1], [PATH.inner, -1]]) {
      const nx = tn[1] * sign, nd = -tn[0] * sign
      if (nx * 0.6 - nd > 0.05) {
        const e = E.slice(i, j + 1)
        s += poly([...e.map(q => P(q[0], q[1], zb)), ...e.slice().reverse().map(q => P(q[0], q[1], ZT))], b.side, o)
      }
    }
    s += poly([...PATH.outer.slice(i, j + 1).map(q => P(q[0], q[1], ZT)), ...PATH.inner.slice(i, j + 1).reverse().map(q => P(q[0], q[1], ZT))], b.top, o)
    if (b.stripe) {
      const gap = b.gap || 0.3
      for (let ss = Math.ceil(PATH.s[i] / gap) * gap; ss <= PATH.s[j]; ss += gap) {
        const q = at(ss), a = PATH.inner[q.i], c = PATH.outer[q.i]
        s += line(P(a[0], a[1], ZT), P(c[0], c[1], ZT), b.stripe, b.stripeW || 1.2)
      }
    }
    if (b.rail) for (const E of [PATH.outer, PATH.inner]) s += `<polyline points="${pts(E.slice(i, j + 1).map(q => P(q[0], q[1], ZT)))}" fill="none" stroke="${b.rail}" stroke-width="${b.railW || 1.5}"${b.railFilter ? ` filter="url(#${st.k}-${b.railFilter})"` : ''}/>`
    if (b.center) s += `<polyline points="${pts(PATH.p.slice(i, j + 1).map(q => P(q[0], q[1], ZT)))}" fill="none" stroke="${b.center}" stroke-width="1" stroke-dasharray="7 4"/>`
    const avg = PATH.p.slice(i, j + 1).reduce((a, q) => [a[0] + q[0], a[1] + q[1]], [0, 0])
    items.push({ d: avg[1] / (j - i + 1), x: avg[0] / (j - i + 1), svg: s })
  }
  if (b.legs) for (let s = 0.6; s < PATH.L; s += 1.6) {
    const q = at(s)
    for (const E of [PATH.inner, PATH.outer]) { const e = E[q.i]; items.push({ d: e[1] + 0.05, x: e[0], svg: cbox(e[0], e[1], 0, 0.1, 0.1, zb, b.legs) }) }
  }
  return items
}

// ---------- figures ----------
function headTop(st, F) {
  return (st.fig.kind === 'crew' ? 1.65 : 1.15) * (F.scale || 1)
}
function figure(st, F, col, act) {
  let s = ''
  const B = P(F.x, F.d, 0)
  if (act && st.activeUnder) s += st.activeUnder(st.k, F, B, col)
  const body = st.fig.kind === 'crew' ? crew(st, F, col) : clawd(st, F)
  return s + (act ? bob(body, 4) : body)
}

// The crew of the "Claude Workforce" pictures: a big rounded orange head with
// two upright eyes, a small body in a hoodie (or a suit), sitting behind a
// laptop. Drawn upright at the figure's foot point, in pixels for scale 1;
// what each one wears comes from its station's `look`.
const SKIN = '#e58a3c'
const DARK = '#2a1608'
function crew(st, F, col) {
  const L = F.look || {}, k = st.k, u = (F.scale || 1) * S / 60
  const B = P(F.x, F.d, 0), hw = L.square ? 31 : 28
  const cloth = L.suit || L.hood || F.orch ? '#2c2a31' : col
  let g = `<ellipse cx="0" cy="0" rx="30" ry="9" fill="#000" opacity=".28"/>`
  // body: hoodie or suit, with a hood behind the head when it has one
  if (L.hood) g += `<path d="M-27,-30 Q-28,-90 0,-92 Q28,-90 27,-30 Z" fill="${shade(cloth, 0.12)}"/>`
  g += `<rect x="-24" y="-36" width="48" height="36" rx="12" fill="${cloth}"/>`
  g += `<rect x="-24" y="-36" width="48" height="36" rx="12" fill="url(#${k}-soft)"/>`
  if (L.suit) g += `<path d="M-7,-36 L0,-22 L7,-36 Z" fill="#f4efe6"/><path d="M-2.5,-32 L2.5,-32 L3.5,-14 L0,-10 L-3.5,-14 Z" fill="${col}"/>`
  if (L.scarf) g += `<rect x="-20" y="-40" width="40" height="9" rx="4.5" fill="#efe2c4"/><rect x="8" y="-34" width="8" height="16" rx="3" fill="#e6d6b2"/>`
  // head
  const ht = L.square ? -84 : -80
  g += `<rect x="${-hw}" y="${ht}" width="${2 * hw}" height="${-34 - ht}" rx="${L.square ? 7 : 13}" fill="url(#${k}-skin)"/>`
  g += `<ellipse cx="${r1(-hw * 0.45)}" cy="${ht + 9}" rx="${r1(hw * 0.4)}" ry="5" fill="#fff" opacity=".28"/>`
  // hair, eyes, glasses, moustache
  if (L.hair === 'white') g += `<ellipse cx="0" cy="${ht + 1}" rx="${hw + 2}" ry="9" fill="#f3eee6"/><circle cx="${-hw}" cy="${ht + 14}" r="8" fill="#f3eee6"/><circle cx="${hw}" cy="${ht + 14}" r="8" fill="#f3eee6"/>`
  const ey = ht + 20
  if (L.glasses === 'shades') g += `<rect x="${-hw + 3}" y="${ey - 4}" width="${hw - 4}" height="13" rx="3" fill="#121014"/><rect x="1" y="${ey - 4}" width="${hw - 4}" height="13" rx="3" fill="#121014"/><rect x="-3" y="${ey - 2}" width="6" height="3" fill="#121014"/><rect x="${-hw + 6}" y="${ey - 2}" width="6" height="2.5" rx="1" fill="#fff" opacity=".35"/>`
  else g += `<rect x="-11" y="${ey - 3}" width="7" height="15" rx="3.5" fill="${DARK}"/><rect x="4" y="${ey - 3}" width="7" height="15" rx="3.5" fill="${DARK}"/><circle cx="-8.5" cy="${ey}" r="1.6" fill="#fff" opacity=".7"/><circle cx="6.5" cy="${ey}" r="1.6" fill="#fff" opacity=".7"/>`
  if (L.glasses === 'round') g += `<circle cx="-7.5" cy="${ey + 4}" r="9" fill="none" stroke="#1a1410" stroke-width="3"/><circle cx="7.5" cy="${ey + 4}" r="9" fill="none" stroke="#1a1410" stroke-width="3"/>`
  if (L.glasses === 'square') g += `<rect x="-17" y="${ey - 5}" width="15" height="17" rx="3" fill="none" stroke="#1a1410" stroke-width="3.2"/><rect x="2" y="${ey - 5}" width="15" height="17" rx="3" fill="none" stroke="#1a1410" stroke-width="3.2"/>`
  if (L.stache) g += `<path d="M-12,${ey + 17} Q-6,${ey + 11} 0,${ey + 15} Q6,${ey + 11} 12,${ey + 17} Q6,${ey + 20} 0,${ey + 17} Q-6,${ey + 20} -12,${ey + 17} Z" fill="#f3eee6"/>`
  // hats and headphones
  if (L.hat === 'beanie') g += `<path d="M${-hw - 1},${ht + 12} Q${-hw},${ht - 16} 0,${ht - 17} Q${hw},${ht - 16} ${hw + 1},${ht + 12} Z" fill="${col}"/><rect x="${-hw - 2}" y="${ht + 4}" width="${2 * hw + 4}" height="11" rx="5" fill="${shade(col, -0.18)}"/>`
  if (L.hat === 'cap') g += `<path d="M${-hw - 1},${ht + 10} Q${-hw},${ht - 12} 0,${ht - 13} Q${hw},${ht - 12} ${hw + 1},${ht + 10} Z" fill="${col}"/><path d="M${-hw - 1},${ht + 10} L${-hw - 15},${ht + 6} Q${-hw - 16},${ht + 13} ${-hw},${ht + 14} Z" fill="${shade(col, -0.22)}"/>`
  if (L.hat === 'beret') g += `<ellipse cx="3" cy="${ht + 1}" rx="${hw + 6}" ry="11" fill="#c8323e" transform="rotate(-8 3 ${ht + 1})"/><circle cx="6" cy="${ht - 10}" r="3" fill="#a52834"/>`
  if (L.phones) g += `<path d="M${-hw - 3},${ht + 26} Q${-hw - 3},${ht - 18} 0,${ht - 19} Q${hw + 3},${ht - 18} ${hw + 3},${ht + 26}" fill="none" stroke="#222126" stroke-width="5"/><rect x="${-hw - 8}" y="${ht + 18}" width="11" height="20" rx="5" fill="#2c2b31"/><rect x="${hw - 3}" y="${ht + 18}" width="11" height="20" rx="5" fill="#2c2b31"/>`
  // laptop with the station's icon, and the two hands on it
  g += `<path d="M-24,-34 L24,-34 L27,-8 L-27,-8 Z" fill="#35343b"/><path d="M-24,-34 L24,-34 L24.5,-31 L-24.5,-31 Z" fill="#4a4952"/>`
  g += `<path d="M-30,-8 L30,-8 L34,-1 L-34,-1 Z" fill="#26252b"/>`
  g += `<g transform="translate(0 -21)" fill="none" stroke="${F.orch ? '#ff8a3c' : col}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${ICON[L.icon] || ''}</g>`
  g += `<ellipse cx="-27" cy="-9" rx="6.5" ry="5" fill="${SKIN}"/><ellipse cx="27" cy="-9" rx="6.5" ry="5" fill="${SKIN}"/>`
  return `<g transform="translate(${r1(B[0])} ${r1(B[1])}) scale(${Math.round(u * 100) / 100})">${g}</g>`
}
const ICON = {
  chart: '<path d="M-8,6 L-8,0 M-2,6 L-2,-3 M4,6 L4,-6 M-9,-2 L-2,-7 L5,-4 L10,-9"/>',
  gear: '<circle r="4.5"/><path d="M0,-9 V-6 M0,6 V9 M-9,0 H-6 M6,0 H9 M-6.4,-6.4 L-4.3,-4.3 M4.3,4.3 L6.4,6.4 M-6.4,6.4 L-4.3,4.3 M4.3,-4.3 L6.4,-6.4"/>',
  code: '<path d="M-5,-6 L-11,0 L-5,6 M5,-6 L11,0 L5,6 M2,-8 L-2,8"/>',
  play: '<path d="M-5,-7 L7,0 L-5,7 Z"/>',
  doc: '<path d="M-6,-9 H3 L7,-5 V9 H-6 Z M-3,-2 H4 M-3,2 H4 M-3,6 H2"/>',
  bug: '<ellipse rx="5" ry="7"/><path d="M-5,-2 H-10 M5,-2 H10 M-5,4 H-9 M5,4 H9 M0,-7 V7"/>',
  star: '<path d="M0,-10 V10 M-8.7,-5 L8.7,5 M-8.7,5 L8.7,-5"/>',
}

// Claude's own little block creature: orange body, ">  <" eyes, four legs,
// stub arms, and a prop per role (hat on top, item in the right hand).
const CL0 = { top: '#e8906f', front: '#d97757', side: '#b85f44' }
const CL_LEG0 = { top: '#e08a6b', front: '#c9654a', side: '#a9523b' }
function clawd(st, F) {
  const sc = F.scale || 1, x = F.x, d = F.d, fz = d - 0.21 * sc, CL = st.fig.cl || CL0, CL_LEG = st.fig.leg || CL_LEG0
  const Q = (dx, z) => P(x + dx * sc, fz, z * sc)
  let s = ''
  for (const lx of [-0.23, -0.08, 0.08, 0.23]) s += cbox(x + lx * sc, d - 0.08 * sc, 0, 0.09 * sc, 0.12 * sc, 0.3 * sc, CL_LEG)
  s += cbox(x - 0.37 * sc, d, 0.46 * sc, 0.1 * sc, 0.16 * sc, 0.13 * sc, CL)
  s += cbox(x, d, 0.3 * sc, 0.64 * sc, 0.42 * sc, 0.44 * sc, CL)
  s += cbox(x + 0.37 * sc, d, 0.46 * sc, 0.1 * sc, 0.16 * sc, 0.13 * sc, CL)
  if (st.fig.shine) s += poly([Q(-0.32, 0.3), Q(0.32, 0.3), Q(0.32, 0.74), Q(-0.32, 0.74)], `url(#${st.k}-shine)`)
  const eye = a => `<polyline points="${pts(a)}" fill="none" stroke="#2a170f" stroke-width="${r1(2.6 * sc)}" stroke-linecap="round" stroke-linejoin="round"/>`
  if (F.hat === 'shades') {
    s += poly([Q(-0.24, 0.6), Q(-0.03, 0.6), Q(-0.05, 0.49), Q(-0.22, 0.49)], '#16110e') + poly([Q(0.03, 0.6), Q(0.24, 0.6), Q(0.22, 0.49), Q(0.05, 0.49)], '#16110e') + line(Q(-0.03, 0.58), Q(0.03, 0.58), '#16110e', 2)
  } else {
    s += eye([Q(-0.17, 0.61), Q(-0.09, 0.545), Q(-0.17, 0.48)]) + eye([Q(0.17, 0.61), Q(0.09, 0.545), Q(0.17, 0.48)])
  }
  const tz = 0.74
  const T = (dx, z) => P(x + dx * sc, d, z * sc)
  if (F.hat === 'crown') s += poly([T(-0.2, tz), T(0.2, tz), T(0.22, tz + 0.2), T(0.11, tz + 0.1), T(0, tz + 0.23), T(-0.11, tz + 0.1), T(-0.22, tz + 0.2)], '#f2c14e', { stroke: '#b88a1e', sw: 1 })
  if (F.hat === 'beret') { const c = T(0.02, tz + 0.04); s += `<ellipse cx="${r1(c[0])}" cy="${r1(c[1])}" rx="${r1(0.3 * S * sc)}" ry="${r1(0.1 * S * sc)}" fill="#c84b5a"/><circle cx="${r1(c[0])}" cy="${r1(c[1] - 0.09 * S * sc)}" r="${r1(2.4 * sc)}" fill="#a83a48"/>` }
  if (F.hat === 'cap') { const c = T(0, tz); s += `<path d="M${r1(c[0] - 0.24 * S * sc)},${r1(c[1])} a${r1(0.24 * S * sc)},${r1(0.18 * S * sc)} 0 0 1 ${r1(0.48 * S * sc)},0 z" fill="#f2cf3f"/>` + poly([T(0.18, tz), T(0.46, tz - 0.02), T(0.4, tz + 0.04), T(0.16, tz + 0.05)], '#e0b92c') + `<circle cx="${r1(c[0])}" cy="${r1(c[1] - 0.18 * S * sc)}" r="${r1(2.2 * sc)}" fill="#e0b92c"/>` }
  if (F.hat === 'tophat') s += cbox(x, d, tz * sc, 0.48 * sc, 0.4 * sc, 0.04 * sc, '#1f1a18') + cbox(x, d, (tz + 0.04) * sc, 0.32 * sc, 0.28 * sc, 0.3 * sc, '#1f1a18') + cbox(x, d, (tz + 0.06) * sc, 0.33 * sc, 0.29 * sc, 0.06 * sc, '#c84b5a')
  if (F.hat === 'shades') s += cbox(x, d, tz * sc, 0.5 * sc, 0.36 * sc, 0.05 * sc, '#3a2c25')
  const H = P(x + 0.5 * sc, d - 0.05, 0.56 * sc), hx = r1(H[0]), hy = r1(H[1])
  const item = {
    book: `<rect x="${hx - 6}" y="${hy - 10}" width="14" height="17" rx="1.5" fill="#6b4fa8"/><rect x="${hx - 4}" y="${hy - 8}" width="10" height="13" fill="#efe6ff" opacity=".25"/>`,
    palette: `<ellipse cx="${hx}" cy="${hy}" rx="11" ry="8" fill="#f1e3c8"/><circle cx="${hx - 5}" cy="${hy - 2}" r="2" fill="#e25555"/><circle cx="${hx}" cy="${hy - 4}" r="2" fill="#4f7be0"/><circle cx="${hx + 5}" cy="${hy - 1}" r="2" fill="#3fae7c"/><circle cx="${hx + 1}" cy="${hy + 3}" r="2" fill="#f2c14e"/>`,
    paper: `<rect x="${hx - 6}" y="${hy - 11}" width="13" height="16" fill="#f6f1e7" transform="rotate(10 ${hx} ${hy})"/><line x1="${hx - 3}" y1="${hy - 6}" x2="${hx + 4}" y2="${hy - 5}" stroke="#b9ad99"/><line x1="${hx - 3}" y1="${hy - 2}" x2="${hx + 4}" y2="${hy - 1}" stroke="#b9ad99"/>`,
    clip: `<rect x="${hx - 7}" y="${hy - 11}" width="15" height="19" rx="1.5" fill="#a77a4a"/><rect x="${hx - 5}" y="${hy - 8}" width="11" height="14" fill="#f6f1e7"/><rect x="${hx - 3}" y="${hy - 13}" width="7" height="4" rx="1" fill="#8a8f96"/>`,
    pen: `<rect x="${hx - 6}" y="${hy - 11}" width="13" height="16" fill="#f6f1e7"/><line x1="${hx - 3}" y1="${hy - 5}" x2="${hx + 4}" y2="${hy - 5}" stroke="#d9534f" stroke-width="1.5"/><line x1="${hx + 2}" y1="${hy + 6}" x2="${hx + 11}" y2="${hy - 9}" stroke="#d9534f" stroke-width="2.5" stroke-linecap="round"/>`,
    glass: `<circle cx="${hx}" cy="${hy - 3}" r="7" fill="#bfe3ff" fill-opacity=".5" stroke="#5a5f66" stroke-width="2"/><line x1="${hx + 5}" y1="${hy + 2}" x2="${hx + 10}" y2="${hy + 8}" stroke="#5a5f66" stroke-width="3" stroke-linecap="round"/>`,
    clapper: `<rect x="${hx - 8}" y="${hy - 6}" width="17" height="12" fill="#1f1a18"/><path d="M${hx - 8},${hy - 6} l17,-5 l0,4 l-17,5 z" fill="#f6f1e7"/><line x1="${hx - 4}" y1="${hy - 8}" x2="${hx - 1}" y2="${hy - 4}" stroke="#1f1a18" stroke-width="2"/><line x1="${hx + 2}" y1="${hy - 10}" x2="${hx + 5}" y2="${hy - 6}" stroke="#1f1a18" stroke-width="2"/>`,
  }[F.hold] || ''
  return s + `<g transform="translate(${hx} ${hy}) scale(1.35) translate(${-hx} ${-hy})">${item}</g>`
}

// ---------- package ----------
function pkgSvg(st, pk, stamps, col) {
  const p = st.pkg, w = 0.5, h = 0.4, z = ZT, x0 = pk.x - w / 2, d0 = pk.d - w / 2
  const o = { stroke: p.stroke, sw: p.sw }
  let s = box(x0, d0, z, w, w, h, { top: p.top, front: p.front, side: p.side }, o)
  if (p.tape) {
    s += poly([P(x0, pk.d - 0.06, z + h), P(x0 + w, pk.d - 0.06, z + h), P(x0 + w, pk.d + 0.06, z + h), P(x0, pk.d + 0.06, z + h)], p.tape)
    s += poly([P(pk.x - 0.06, d0, z), P(pk.x + 0.06, d0, z), P(pk.x + 0.06, d0, z + h), P(pk.x - 0.06, d0, z + h)], p.tape)
  }
  if (p.cross) s += line(P(x0, d0, z), P(x0 + w, d0, z + h), p.cross, 2) + line(P(x0, d0, z + h), P(x0 + w, d0, z), p.cross, 2)
  if (p.letter) { const c = P(pk.x, d0, z + h * 0.5); s += `<text x="${r1(c[0])}" y="${r1(c[1] + 6)}" text-anchor="middle" font-size="16" font-weight="800" fill="${p.letter}" font-family="${st.font}">A</text>` }
  if (p.seal) { const c = P(pk.x, pk.d, z + h); s += `<ellipse cx="${r1(c[0])}" cy="${r1(c[1])}" rx="6" ry="4" fill="${p.seal}"/>` }
  stamps.forEach((i, n) => { const c = P(x0 + 0.1 + n * 0.07, d0 + 0.12, z + h); s += `<circle cx="${r1(c[0])}" cy="${r1(c[1])}" r="2.6" fill="${col[ST[i].m]}" stroke="${p.stampStroke || 'none'}" stroke-width=".8"/>` })
  return s
}
// The trip from one station to the next, as an animateMotion path relative to
// where the package is drawn: its end point, or for the last ride its start.
function trip(from, to, elapsed = 0) {
  if (from === to) return { svg: '', dur: 0 }
  const s0 = sAt(from), s1 = sAt(to), e = at(to > 5 ? s0 : s1), end = P(e.x, e.d)
  const rel = s => { const q = at(s), a = P(q.x, q.d); return r1(a[0] - end[0]) + ' ' + r1(a[1] - end[1]) }
  const run = (a, b) => { const l = []; for (let s = a; s < b; s += 0.4) l.push(rel(s)); l.push(rel(b)); return 'M' + l.join(' L') }
  // Forward along the belt. A station behind is reached the long way round:
  // on to the chat, then out of it again at the start.
  const ahead = s1 > s0
  const path = ahead ? run(s0, s1) : run(s0, PATH.L) + ' ' + run(0, s1)
  const len = ahead ? s1 - s0 : PATH.L - s0 + s1
  // To a station: brisk. The last ride into the chat: at the belt's own pace.
  if (to > 5) {
    // The last ride starts when the answer lands, and the app shows that frame
    // late: timed by the clock it would open near the end and seem to jump. So
    // it starts when it is shown, rests a moment at the station, then rolls out.
    // The package is drawn at the station and the path leads away from it: the
    // rest is a plain delayed begin. (keyPoints and keyTimes would say the same,
    // but the app's frame holds them at the first point and jumps at the end.)
    const hold = 0.7, ride = Math.max(2.5, len / 2.2)
    return { dur: hold + ride, final: true, at: { x: e.x, d: e.d }, svg: `<animateMotion begin="${hold}s" dur="${ride.toFixed(2)}s" fill="freeze" calcMode="paced" path="${path}"/>` }
  }
  const dur = Math.max(0.8, Math.min(4.5, len / 3.2))
  // A negative begin resumes a trip already under way: a redraw never restarts it.
  return { dur, svg: `<animateMotion begin="${(-elapsed).toFixed(2)}s" dur="${dur.toFixed(2)}s" fill="freeze" calcMode="paced" path="${path}"/>` }
}

// ---------- chat terminal ----------
function chatSvg(st, state) {
  const c = st.chat, X = 0.352, o = { stroke: c.stroke, sw: c.sw }
  const face = (d0, d1, z0, z1) => [P(X, d0, z0), P(X, d1, z0), P(X, d1, z1), P(X, d0, z1)]
  // The screen is seen edge-on: bars stand in for the messages, the header has the words.
  const T = () => ''
  let s = box(0, 0.1, 0, 0.35, 10.0, 3.0, c.frame, o)
  s += poly(face(0.25, 9.95, 0.18, 2.85), c.screen, o)
  s += poly(face(0.25, 9.95, 2.52, 2.85), c.head || shade(c.screen, 0.08))
  s += T(0.45, 2.6, 'Chat', 13, c.text, 700)
  const task = state.task ? cut(state.task, 26) : 'Noch kein Auftrag'
  s += poly(face(4.2, 9.7, 2.0, 2.42), c.user); s += T(2.55, 2.1, task, 12.5, c.userText || '#fff', 600)
  const done = state.phase === 'done'
  s += poly(face(0.45, 6.0, 1.48, 1.9), done ? c.accent : c.ai, done ? {} : { stroke: c.aiStroke, sw: 1 })
  s += T(0.6, 1.58, done ? 'Fertig: Ergebnis geprüft' : state.phase === 'stopped' ? 'Abgebrochen' : state.phase === 'work' ? 'arbeitet …' : 'wartet', 12.5, done ? (c.accentText || '#111') : c.text, 600)
  const send = state.moving && state.from < 0
  s += poly(face(0.45, 9.7, 0.95, 1.32), c.input || shade(c.screen, 0.1), { stroke: send ? c.accent : (c.inputStroke || c.stroke), sw: send ? 2.5 : (c.sw || 1) })
  s += T(0.6, 1.05, send ? 'Auftrag gesendet' : 'Nachricht an Claude', 11.5, c.muted || c.text, 500)
  s += poly(face(0.45, 1.35, 0.24, 0.78), c.slot || '#000') + poly(face(8.95, 9.85, 0.24, 0.78), c.slot || '#000')
  return s
}

// ---------- labels and speech bubbles ----------
function labelSvg(st, said, col, counts) {
  const L = st.label, B = st.bubble
  let s = ''
  for (const [idx, F] of [...ST.map((F, i) => [i, F]), [-1, ORCH]]) {
    const p = P(F.x, F.d, headTop(st, F) + 0.24)
    const n = counts.get(idx) || 0
    const name = (L.upper ? F.name.toUpperCase() : F.name) + (n > 1 ? ` ×${n}` : '')
    const say = said.get(idx)
    // One plate per figure: its name, and while it works what it does, so
    // close stations never stack two rows over each other.
    const on = say !== undefined
    const txt = on ? `${name} · ${cut(say || F.role, 20)}` : name
    const size = Math.round((L.size || 11) * 1.3), w = txt.length * size * (L.wf || 0.62) + 18 + (L.dot ? 10 : 0)
    const bg = on ? B.bg : L.bg, fg = on ? B.fg : L.fill
    if (bg) s += `<rect x="${r1(p[0] - w / 2)}" y="${r1(p[1] - size - 3)}" width="${r1(w)}" height="${size + 8}" rx="${on ? (B.rx ?? 11) : (L.rx ?? 6)}" fill="${bg}"${!on && L.stroke ? ` stroke="${L.stroke}"` : on && B.stroke ? ` stroke="${B.stroke}"` : ''}/>`
    if (on) s += `<path d="M${r1(p[0] - 4)},${r1(p[1] + 5)} l4,5 l4,-5 z" fill="${B.bg}"/>`
    if (L.dot) s += `<circle cx="${r1(p[0] - w / 2 + 9)}" cy="${r1(p[1] - size / 2 + 1)}" r="3" fill="${col[F.m]}"/>`
    s += `<text x="${r1(p[0] + (L.dot ? 5 : 0))}" y="${r1(p[1])}" text-anchor="middle" font-size="${size}" font-weight="${on ? 700 : (L.weight || 600)}" fill="${fg}" font-family="${L.font || st.font}" letter-spacing="${L.ls || 0}"${L.italic ? ' font-style="italic"' : ''}>${esc(txt)}</text>`
  }
  return s
}

// The header across the top: the hall's name, what was asked, and how far it
// is. Its top left corner stays free for the pane's design picker.
export const statusText = state => ({ idle: 'wartet auf Auftrag', work: 'arbeitet …', done: 'Fertig: Ergebnis geprüft', stopped: 'Abgebrochen' })[state.phase]
export const taskText = (state, design) => state.task ? 'Auftrag: ' + cut(state.task, 84) : is3d(design) ? 'Noch kein Auftrag. Schreib eine Nachricht, dann holt sich eine Figur den Auftrag.' : 'Noch kein Auftrag. Schreib eine Nachricht, dann rollt das Paket los.'
function headerSvg(st, state) {
  const c = st.chat, font = `font-family="${st.font}"`
  const status = statusText(state)
  const on = state.phase === 'done' || state.phase === 'work'
  const sw = status.length * 8.2 + 26
  let s = `<rect x="16" y="12" width="${VW - 32}" height="88" rx="12" fill="${c.screen}" stroke="${c.stroke || 'none'}" stroke-width="1"/>`
  s += `<text x="${r1(VW - 32 - sw - 16)}" y="46" text-anchor="end" font-size="24" font-weight="700" fill="${c.text}" ${font}>Halle 3</text>`
  s += `<rect x="${r1(VW - 32 - sw)}" y="24" width="${r1(sw)}" height="30" rx="15" fill="${on ? c.accent : c.ai}"${on ? '' : ` stroke="${c.aiStroke || c.stroke || 'none'}"`}/>`
  s += `<text x="${r1(VW - 32 - sw / 2)}" y="44" text-anchor="middle" font-size="14.5" font-weight="650" fill="${on ? (c.accentText || '#111') : c.text}" ${font}>${status}</text>`
  s += `<text x="32" y="84" font-size="15.5" font-weight="500" fill="${c.muted || c.text}" ${font}>${esc(taskText(state))}</text>`
  return s
}
const wallSvg = st => box(FX0, FD1, 0, FX1 - FX0, 0.2, WALL, st.wall || st.chat.frame, { stroke: st.chat.stroke, sw: st.chat.sw })

// The progress board on the back wall: every step of the job, done, at work
// or still to come. Its front face is flat to the viewer, so plain text fits.
const STEPS = [
  { name: 'Auftrag', at: [] },
  { name: 'Planung', at: [0, 1] },
  { name: 'Haiku: einfach', at: [2] },
  { name: 'Sonnet: Entwurf', at: [3] },
  { name: 'Opus: Überarbeitung', at: [4] },
  { name: 'Fable: Abnahme', at: [5] },
  { name: 'Ergebnis im Chat', at: [] },
]
function stepStatus(state, active, step, n) {
  if (state.phase === 'idle') return 'wait'
  if (n === 0) return 'done'
  if (n === STEPS.length - 1) return state.phase === 'done' ? 'done' : state.phase === 'stopped' ? 'stop' : 'wait'
  if (step.at.some(i => active.has(i))) return 'run'
  return step.at.some(i => state.stamps.includes(i)) ? 'done' : 'wait'
}
function boardSvg(st, state, active) {
  const c = st.chat, X0 = 1.5, X1 = 8.9, D = FD1 - 0.06, Z0 = 1.95, Z1 = 4.35
  const tl = P(X0, D, Z1), br = P(X1, D, Z0), W = br[0] - tl[0], H = br[1] - tl[1]
  let s = ''
  s += box(X0 - 0.1, D - 0.06, Z0 - 0.1, X1 - X0 + 0.2, 0.12, Z1 - Z0 + 0.2, shade(c.frame, 0.12), { stroke: c.stroke, sw: c.sw })
  s += `<rect x="${r1(tl[0])}" y="${r1(tl[1])}" width="${r1(W)}" height="${r1(H)}" fill="${c.screen}"/>`
  const font = `font-family="${st.font}"`
  s += `<text x="${r1(tl[0] + 18)}" y="${r1(tl[1] + 32)}" font-size="21" font-weight="700" fill="${c.text}" ${font}>Fortschritt</text>`
  const status = (step, n) => stepStatus(state, active, step, n)
  const finished = STEPS.filter((step, n) => status(step, n) === 'done').length
  s += `<text x="${r1(tl[0] + W - 18)}" y="${r1(tl[1] + 32)}" text-anchor="end" font-size="17" fill="${c.muted || c.text}" ${font}>${finished}/${STEPS.length}</text>`
  const colW = (W - 36) / 2, rowH = (H - 58) / 4
  STEPS.forEach((step, n) => {
    const x = tl[0] + 18 + (n < 4 ? 0 : colW), y = tl[1] + 48 + (n % 4) * rowH + rowH / 2
    const st8 = status(step, n)
    const mark = { done: '✓', run: '●', stop: '✕', wait: '○' }[st8]
    const mc = st8 === 'done' ? c.accent : st8 === 'run' ? st.bubble.bg : st8 === 'stop' ? '#e05555' : (c.muted || c.text)
    let m = `<text x="${r1(x + 8)}" y="${r1(y + 6)}" text-anchor="middle" font-size="17" font-weight="700" fill="${mc}" ${font}>${mark}</text>`
    if (st8 === 'run') m = `<g>${m}<animate attributeName="opacity" values="1;.3;1" dur="1s" repeatCount="indefinite"/></g>`
    s += m + `<text x="${r1(x + 26)}" y="${r1(y + 5)}" font-size="15" font-weight="${st8 === 'run' ? 700 : 500}" fill="${st8 === 'wait' ? (c.muted || c.text) : c.text}" ${font}>${esc(step.name)}</text>`
  })
  return s
}

// ---------- shared pieces ----------
function baseDefs(k) {
  return `<filter id="${k}-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter>` +
    `<filter id="${k}-glow" filterUnits="userSpaceOnUse" x="0" y="0" width="${VW}" height="${VH}"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>` +
    `<filter id="${k}-drop" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="3" dy="4" stdDeviation="2.5" flood-color="#5b4630" flood-opacity=".35"/></filter>` +
    `<radialGradient id="${k}-shine" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#3a1d10" stop-opacity=".28"/></radialGradient>`
}
const FLOOR = [P(FX0, FD0), P(FX1, FD0), P(FX1, FD1), P(FX0, FD1)]
const slab = (c, o) => box(FX0, FD0, -0.3, FX1 - FX0, FD1 - FD0, 0.3, c, o)
function grid(step, c, w = 1, op = 1) {
  let s = ''
  for (let x = FX0; x <= FX1 + 0.01; x += step) s += line(P(x, FD0), P(x, FD1), c, w, ` opacity="${op}"`)
  for (let d = FD0; d <= FD1 + 0.01; d += step) s += line(P(FX0, d), P(FX1, d), c, w, ` opacity="${op}"`)
  return s
}
const checker = b => { let s = ''; for (let x = FX0, i = 0; x < FX1 - 0.01; x += 1, i++) for (let d = FD0, j = 0; d < FD1 - 0.01; d += 1, j++) if ((i + j) % 2) s += poly([P(x, d), P(Math.min(FX1, x + 1), d), P(Math.min(FX1, x + 1), Math.min(FD1, d + 1)), P(x, Math.min(FD1, d + 1))], b); return s }
const scan = (step, op) => { let s = ''; for (let y = 0; y < VH; y += step) s += `<rect y="${y}" width="${VW}" height="1" fill="#000" opacity="${op}"/>`; return s }

// ---------- the eleven designs ----------
// Every design has a night and a day palette. Night is dark and its lights
// are on; day is bright, lit by nothing, built from a complementary pair
// (belt and rail against the figures or the floor) and one separate accent.
// The figures and the package keep their colours in both.
//
// Palette keys: bg1 bg2 background, fT fF fS floor top/front/side, line grid
// and outlines, bT bS bStripe rail belt, wall, panel panel2 text muted the
// header, board and chat, accent accentText, comp compText the complement,
// labelBg labelFg the name plates, shadow, slot.
const bgDef = (k, p, radial) => radial
  ? `<radialGradient id="${k}-bg" cx="50%" cy="45%" r="80%"><stop offset="0" stop-color="${p.bg1}"/><stop offset="1" stop-color="${p.bg2}"/></radialGradient>`
  : `<linearGradient id="${k}-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.bg1}"/><stop offset="1" stop-color="${p.bg2}"/></linearGradient>`
const bgRect = k => `<rect width="${VW}" height="${VH}" fill="url(#${k}-bg)"/>`
const vigDef = (k, c, op) => `<radialGradient id="${k}-vig" cx="50%" cy="55%" r="72%"><stop offset=".55" stop-color="${c}" stop-opacity="0"/><stop offset="1" stop-color="${c}" stop-opacity="${op}"/></radialGradient>`
const vig = k => `<rect width="${VW}" height="${VH}" fill="url(#${k}-vig)"/>`
const poolDef = (k, c, op = 0.5) => `<radialGradient id="${k}-pool" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="${c}" stop-opacity="${op}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`
// Night only: a pool of light on the floor under every station.
const pools = k => [...ST, ORCH].map(F => { const B = P(F.x, F.d, 0); return `<ellipse cx="${r1(B[0])}" cy="${r1(B[1])}" rx="105" ry="46" fill="url(#${k}-pool)"/>` }).join('')
const slabOf = (p, o) => slab({ top: p.fT, front: p.fF, side: p.fS }, o)
const ring = (k, B, c, glow) => `<ellipse cx="${r1(B[0])}" cy="${r1(B[1])}" rx="${r1(0.62 * S)}" ry="${r1(0.24 * S)}" fill="none" stroke="${c}" stroke-width="2.6" stroke-dasharray="7 6"${glow ? ` filter="url(#${k}-glow)"` : ''}><animate attributeName="stroke-dashoffset" from="0" to="-26" dur="1s" repeatCount="indefinite"/></ellipse>`

export const DESIGNS = [
{
  // Claude: the same warm workshop with Claude's block creatures.
  // The warm workshop of the "Claude Workforce" pictures. Plush,
  // big-headed crew at their laptops, wooden plank floor,
  // pendant lamps whose light cones fall onto the hall.
  k: 'claude', name: 'Claude', font: "'Segoe UI', system-ui, sans-serif",
  col: { fable: '#f2c14e', opus: '#c84b5a', sonnet: '#4f7be0', haiku: '#5fbf4a', orch: '#d97757' },
  fig: {
    kind: 'clawd', shine: true,
    cl: { top: '#f5a77d', front: '#e3895f', side: '#b8653f' },
    leg: { top: '#e99470', front: '#cf7350', side: '#a85a39' },
  },
  pkg: { top: '#f6e6cf', front: '#ead3b2', side: '#cfb28a', tape: '#e3895f', stroke: '#9c7a52', sw: 0.6, stampStroke: '#fff' },
  opts: { gap: 0.3, railW: 1.6, glow: true }, lab: { size: 11, weight: 700, rx: 11 },
  night: { bg1: '#7a4a2a', bg2: '#2a160c', fT: '#8a5a36', fF: '#5e3a20', fS: '#4a2c18', line: '#6e4528', bT: '#3b2416', bS: '#2a190f', bStripe: '#5a3a24', rail: '#ffb468', wall: '#5a3a26', panel: '#2a180d', panel2: '#46301f', text: '#fff1e0', muted: '#d2b294', accent: '#ff9a3c', accentText: '#2a1205', comp: '#8fd16a', compText: '#13240a', labelBg: '#f6e3c8f0', labelFg: '#2a1a10', shadow: '#1e0f06' },
  day: { bg1: '#fff6e8', bg2: '#f0dcc0', fT: '#e9c79c', fF: '#c99c6c', fS: '#b0855a', line: '#d4ad7f', bT: '#7a5236', bS: '#5c3c26', bStripe: '#94694a', rail: '#e3895f', wall: '#f1dcc0', panel: '#fffaf2', panel2: '#f5e6d0', text: '#2c1d12', muted: '#8a6a50', accent: '#e3895f', accentText: '#ffffff', comp: '#4f7be0', labelBg: '#fffaf2f0', labelFg: '#2c1d12', shadow: '#9a7450' },
  paint: (p, n) => ({
    defs: k => bgDef(k, p, true) + vigDef(k, n ? '#140803' : '#a07850', n ? 0.6 : 0.25) + poolDef(k, '#ffc27a', n ? 0.5 : 0.3) +
      `<linearGradient id="${k}-skin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8b874"/><stop offset=".65" stop-color="#e58a3c"/><stop offset="1" stop-color="#c96a26"/></linearGradient>` +
      `<linearGradient id="${k}-soft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient>` +
      `<linearGradient id="${k}-cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd9a0" stop-opacity="${n ? 0.32 : 0.16}"/><stop offset="1" stop-color="#ffd9a0" stop-opacity="0"/></linearGradient>`,
    bg: k => bgRect(k),
    floor: k => {
      // Warm wooden planks, a little grain, a glowing pool under every station.
      let s = slabOf(p)
      for (let d = FD0 + 0.5; d < FD1; d += 0.5) s += line(P(FX0, d), P(FX1, d), shade(p.fT, -0.18), 1, ' opacity=".55"')
      for (let x = FX0 + 1.3, i = 0; x < FX1; x += 1.7, i++) for (let d = FD0 + (i % 2) * 0.5; d < FD1 - 0.01; d += 1) s += line(P(x, d), P(x, Math.min(FD1, d + 0.5)), shade(p.fT, -0.22), 1, ' opacity=".5"')
      return s + pools(k)
    },
    overlay: k => {
      let s = ''
      for (const x of [180, 450, 720]) {
        s += `<polygon points="${x - 14},96 ${x + 14},96 ${x + 150},${VH - 80} ${x - 150},${VH - 80}" fill="url(#${k}-cone)"/>`
        s += `<line x1="${x}" y1="0" x2="${x}" y2="78" stroke="${n ? '#2a170c' : '#7a5236'}" stroke-width="2"/>`
        s += `<path d="M${x - 26},98 Q${x},62 ${x + 26},98 Z" fill="${n ? '#3a2416' : '#8a5e3c'}"/>`
        s += `<ellipse cx="${x}" cy="98" rx="14" ry="5" fill="#ffe2b0"${n ? ` filter="url(#${k}-glow)"` : ''}/>`
      }
      return s + vig(k)
    },
  }),
},
{
  // Claude Figuren: the warm workshop of the "Claude Workforce" pictures. Plush,
  // big-headed crew at their laptops, wooden plank floor,
  // pendant lamps whose light cones fall onto the hall.
  k: 'figuren', name: 'Claude Figuren', font: "'Segoe UI', system-ui, sans-serif",
  col: { fable: '#f2c14e', opus: '#c84b5a', sonnet: '#4f7be0', haiku: '#5fbf4a', orch: '#d97757' },
  fig: { kind: 'crew' },
  pkg: { top: '#f6e6cf', front: '#ead3b2', side: '#cfb28a', tape: '#e3895f', stroke: '#9c7a52', sw: 0.6, stampStroke: '#fff' },
  opts: { gap: 0.3, railW: 1.6, glow: true }, lab: { size: 11, weight: 700, rx: 11 },
  night: { bg1: '#7a4a2a', bg2: '#2a160c', fT: '#8a5a36', fF: '#5e3a20', fS: '#4a2c18', line: '#6e4528', bT: '#3b2416', bS: '#2a190f', bStripe: '#5a3a24', rail: '#ffb468', wall: '#5a3a26', panel: '#2a180d', panel2: '#46301f', text: '#fff1e0', muted: '#d2b294', accent: '#ff9a3c', accentText: '#2a1205', comp: '#8fd16a', compText: '#13240a', labelBg: '#f6e3c8f0', labelFg: '#2a1a10', shadow: '#1e0f06' },
  day: { bg1: '#fff6e8', bg2: '#f0dcc0', fT: '#e9c79c', fF: '#c99c6c', fS: '#b0855a', line: '#d4ad7f', bT: '#7a5236', bS: '#5c3c26', bStripe: '#94694a', rail: '#e3895f', wall: '#f1dcc0', panel: '#fffaf2', panel2: '#f5e6d0', text: '#2c1d12', muted: '#8a6a50', accent: '#e3895f', accentText: '#ffffff', comp: '#4f7be0', labelBg: '#fffaf2f0', labelFg: '#2c1d12', shadow: '#9a7450' },
  paint: (p, n) => ({
    defs: k => bgDef(k, p, true) + vigDef(k, n ? '#140803' : '#a07850', n ? 0.6 : 0.25) + poolDef(k, '#ffc27a', n ? 0.5 : 0.3) +
      `<linearGradient id="${k}-skin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8b874"/><stop offset=".65" stop-color="#e58a3c"/><stop offset="1" stop-color="#c96a26"/></linearGradient>` +
      `<linearGradient id="${k}-soft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient>` +
      `<linearGradient id="${k}-cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd9a0" stop-opacity="${n ? 0.32 : 0.16}"/><stop offset="1" stop-color="#ffd9a0" stop-opacity="0"/></linearGradient>`,
    bg: k => bgRect(k),
    floor: k => {
      // Warm wooden planks, a little grain, a glowing pool under every station.
      let s = slabOf(p)
      for (let d = FD0 + 0.5; d < FD1; d += 0.5) s += line(P(FX0, d), P(FX1, d), shade(p.fT, -0.18), 1, ' opacity=".55"')
      for (let x = FX0 + 1.3, i = 0; x < FX1; x += 1.7, i++) for (let d = FD0 + (i % 2) * 0.5; d < FD1 - 0.01; d += 1) s += line(P(x, d), P(x, Math.min(FD1, d + 0.5)), shade(p.fT, -0.22), 1, ' opacity=".5"')
      return s + pools(k)
    },
    overlay: k => {
      let s = ''
      for (const x of [180, 450, 720]) {
        s += `<polygon points="${x - 14},96 ${x + 14},96 ${x + 150},${VH - 80} ${x - 150},${VH - 80}" fill="url(#${k}-cone)"/>`
        s += `<line x1="${x}" y1="0" x2="${x}" y2="78" stroke="${n ? '#2a170c' : '#7a5236'}" stroke-width="2"/>`
        s += `<path d="M${x - 26},98 Q${x},62 ${x + 26},98 Z" fill="${n ? '#3a2416' : '#8a5e3c'}"/>`
        s += `<ellipse cx="${x}" cy="98" rx="14" ry="5" fill="#ffe2b0"${n ? ` filter="url(#${k}-glow)"` : ''}/>`
      }
      return s + vig(k)
    },
  }),
},
// Drawn by forge.js from renders, not from a palette.
{ k: 'schmiede', name: 'Schmiede' },
{ k: 'sternkerne', name: 'Sternkerne' },
{ k: 'literatur', name: 'Literatur' },
]
// A design in one mode: its palette turned into what the drawing code reads.
function resolve(d, mode) {
  const n = mode !== 'hell', p = n ? d.night : d.day, o = d.opts || {}
  const glow = n && o.glow === true
  return {
    ...d,
    beltShadow: o.noBeltShadow ? undefined : p.shadow + '66',
    shadow: o.noShadow ? undefined : p.shadow,
    console: p.bS.slice(0, 7),
    consoleO: o.consoleSw ? { stroke: o.puffy ? p.bS : p.line, sw: o.consoleSw } : {},
    belt: { top: p.bT, side: p.bS, stripe: p.bStripe, gap: o.gap, stripeW: o.stripeW, rail: p.rail, railW: o.railW, railFilter: glow ? 'glow' : undefined, legs: o.legs ? shade(p.bS, -0.2) : undefined, stroke: o.beltSw ? (o.puffy ? p.bT : p.line) : undefined, sw: o.beltSw, center: o.center ? p.line : undefined, filter: o.beltFilter },
    wall: p.wall,
    chat: { frame: p.wall, screen: p.panel, head: p.panel2, text: p.text, muted: p.muted, user: p.comp, userText: p.compText || '#ffffff', ai: p.panel2, aiStroke: p.line, accent: p.accent, accentText: p.accentText, input: p.panel2, inputStroke: p.line, slot: p.slot || (n ? '#000000' : shade(p.wall, -0.35)), stroke: o.puffy ? p.panel : p.line, sw: o.chatSw || 1 },
    label: { ...(d.lab || {}), fill: p.labelFg, bg: p.labelBg, stroke: o.labelStroke ? p.line : undefined },
    bubble: { ...(d.bub || {}), bg: p.accent, fg: p.accentText },
    link: p.comp,
    pkg: { ...d.pkg, filter: n ? d.pkg.filter : undefined },
    activeUnder: (k, F, B) => ring(k, B, n ? p.accent : p.comp, glow),
    ...d.paint(p, n),
  }
}
export const DEFAULT_DESIGN = 'claude'
// Width over height of the drawing.
export const ASPECT = VW / VH

// The last log lines, drawn into the hall's bottom left corner.
function logSvg(st, log) {
  const L = st.label, lines = log.slice(-3)
  let s = ''
  lines.forEach((entry, i) => {
    const txt = cut(entry, 44), y = VH - 14 - (lines.length - 1 - i) * 24, w = txt.length * 7.3 + 18
    s += `<rect x="${VX + 8}" y="${y - 16}" width="${r1(w)}" height="22" rx="${L.rx ?? 6}" fill="${L.bg || '#00000088'}"${L.stroke ? ` stroke="${L.stroke}"` : ''} opacity="${(0.55 + 0.15 * i).toFixed(2)}"/>`
    s += `<text x="${VX + 16}" y="${y}" font-size="13" font-weight="500" fill="${L.fill}" font-family="${L.font || st.font}" opacity="${(0.7 + 0.15 * i).toFixed(2)}">${esc(txt)}</text>`
  })
  return s
}

// Which stations work right now, and what each one says.
// What a model does when it is used directly, with no playbook around it.
const SOLO = { fable: 'glänzt', opus: 'führt aus', sonnet: 'kümmert sich', haiku: 'setzt um' }
// The words on the working station's plate: in a playbook its role there,
// on a direct job what that model does on its own.
const soloText = state => (state.playbook ? '' : SOLO[ST[state.pkg].m] || '')
function activity(state) {
  const active = new Map(), counts = new Map()
  for (const w of state.workers) {
    if (w.status !== 'run') continue
    counts.set(w.station, (counts.get(w.station) || 0) + 1)
    if (!active.has(w.station) || w.tool) active.set(w.station, w.tool)
  }
  if (state.phase === 'work' && active.size === 0 && state.pkg >= 0 && state.pkg <= 5) active.set(state.pkg, soloText(state))
  return { active, counts }
}

// The 3D designs draw themselves (forge.js); a direct job shows only its one model.
function forge(design, state, note, mode, now) {
  const { active, counts } = activity(state)
  const all = STEPS.map((step, n) => ({ name: step.name, status: stepStatus(state, active, step, n) }))
  const who = state.pkg > 5 ? state.from : state.pkg
  const solo = !state.playbook && who >= 0 && state.phase !== 'idle'
  const steps = solo ? [all[0], { name: ST[who].name, status: state.phase === 'work' ? 'run' : state.phase === 'stopped' ? 'stop' : 'done' }, all[all.length - 1]] : all
  return renderForge({ design, state, mode, now, note, active, counts, roles: ST.map(F => F.role), steps, words: i => (state.playbook ? ST[i].role : SOLO[ST[i].m]) })
}

// header = false: the panel draws the header itself, with its controls in it.
export function renderScene(state, design, note = '', mode = '', now = 0, header = true) {
  if (is3d(design)) return forge(design, state, note, mode, now)
  const st = resolve(DESIGNS.find(d => d.k === design) || DESIGNS[0], mode)
  SNAP = st.snap || 0
  try {
    const k = st.k, col = Object.assign({}, MC, st.col || {})
    const { active, counts } = activity(state)
    const orchOn = state.phase === 'work'
    const items = beltItems(st)
    ST.forEach((F, i) => items.push({ d: F.d, x: F.x, fig: true, svg: figure(st, F, col[F.m], active.has(i)) }))
    items.push({ d: ORCH.d, x: ORCH.x, fig: true, svg: figure(st, ORCH, col.orch, orchOn) })
    // The package: at a station, or riding back into the chat once. While it
    // travels it is drawn above the belt, so the rails never cover it.
    let riding = ''
    // The trip is timed from `movedAt` alone: no timer has to end it, and a
    // redraw picks it up where it is. Without a clock (a preview) it starts fresh.
    const elapsed = state.moving && state.movedAt && now ? Math.max(0, (now - state.movedAt) / 1000) : 0
    const t = state.moving ? trip(state.from, state.pkg, elapsed) : { svg: '', dur: 0 }
    // The last ride plays from its start whenever it is shown, for a minute.
    const live = state.moving && t.dur > 0 && elapsed < (t.final ? 60 : t.dur + 0.6)
    if (state.pkg >= 0 && (state.pkg <= 5 || live)) {
      const end = state.pkg > 5 ? (t.at || { x: XS, d: Y1 }) : { x: ST[state.pkg].bx, d: ST[state.pkg].bd }
      let g = pkgSvg(st, end, state.stamps, col)
      if (live) g += t.svg
      if (state.pkg > 5) g += `<animate attributeName="opacity" from="1" to="0" begin="${(t.dur - 0.3).toFixed(2)}s" dur="0.5s" fill="freeze"/>`
      const svg = `<g${st.pkg.filter ? ` filter="url(#${k}-${st.pkg.filter})"` : ''}>${g}</g>`
      if (live) riding = svg
      else items.push({ d: end.d - 0.3, x: end.x, svg })
    }
    items.sort((a, b) => b.d - a.d || a.x - b.x)
    let out = `<svg viewBox="0 0 ${VW} ${VH}" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg"${st.snap ? ' shape-rendering="crispEdges"' : ''}>`
    out += `<defs>${baseDefs(k)}${st.defs ? st.defs(k) : ''}</defs>`
    out += st.bg(k) + st.floor(k)
    if (st.beltShadow) out += `<polygon points="${pts([...PATH.outer.map(q => P(q[0] + 0.15, q[1] - 0.1, 0)), ...PATH.inner.slice().reverse().map(q => P(q[0] + 0.15, q[1] - 0.1, 0))])}" fill="${st.beltShadow}" filter="url(#${k}-blur)"/>`
    out += wallSvg(st) + boardSvg(st, state, active)
    out += chatSvg(st, state)
    // The riding package goes over the belt but under the figures that stand
    // beside it, so it passes behind them instead of over their heads. Only
    // figures behind the back of the belt stay under it.
    const front = i => i.fig && i.d < Y1
    out += items.filter(i => !front(i)).map(i => i.svg).join('') + riding + items.filter(front).map(i => i.svg).join('')
    if (st.link) {
      const a = P(ORCH.x, ORCH.d, headTop(st, ORCH) - 0.2)
      for (const idx of active.keys()) {
        const b = P(ST[idx].x, ST[idx].d, headTop(st, ST[idx]) - 0.2)
        out += `<line x1="${r1(a[0])}" y1="${r1(a[1])}" x2="${r1(b[0])}" y2="${r1(b[1])}" stroke="${st.link}" stroke-width="1.6" stroke-dasharray="5 5" opacity=".85"><animate attributeName="stroke-dashoffset" from="0" to="-20" dur="0.8s" repeatCount="indefinite"/></line>`
      }
    }
    if (st.overlayMid) out += st.overlayMid(k, active)
    const said = new Map(active)
    if (orchOn && state.orchTool) said.set(-1, state.orchTool)
    out += labelSvg(st, said, col, counts)
    if (st.overlay) out += st.overlay(k, state)
    out += logSvg(st, state.log) + (header ? headerSvg(st, state) : '')
    if (note) out += `<text x="${VW - 12}" y="${VH - 8}" text-anchor="end" font-size="11" fill="${st.label.fill}" opacity=".45" font-family="${st.font}">${esc(note)}</text>`
    return out + '</svg>'
  } finally {
    SNAP = 0
  }
}

export function describeScene(state, design) {
  if (state.phase === 'idle') return is3d(design) ? 'Halle 3: Alle warten, kein Auftrag.' : 'Halle 3: Das Band steht, kein Auftrag.'
  const { active } = activity(state)
  const where = state.pkg < 0 ? 'am Chat' : state.pkg > 5 ? 'zurück im Chat' : `bei ${ST[state.pkg].name} (${soloText(state) || ST[state.pkg].role})`
  const busy = [...active.keys()].map(i => ST[i].name).join(', ')
  return `Halle 3: Auftrag ${where}.` + (busy ? ` Es arbeiten: ${busy}.` : '') + (state.phase === 'done' ? ' Fertig.' : state.phase === 'stopped' ? ' Abgebrochen.' : '')
}
