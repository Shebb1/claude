// The 3D designs (Schmiede, Sternkerne, Literatur): a room and one figure of its
// own per model. No belt: the figures fetch a job at the anvil, work on it, hand it to each other in
// person and bring it back. Room and figures are renders (forge-assets.js);
// every move is SMIL. Pure: no DOM, no clock.
//
// Moves are plain animations that begin one after the other. No keyTimes: the
// app has held such an animation at its first value and jumped at the end.
import { FORGE } from './forge-assets.js'

const W = 900, H = 1000, FEET = 0.878, FH = 375, FW = 300
const r1 = n => Math.round(n * 10) / 10
const esc = s => String(s).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s)
// One figure per model; the belt designs' six stations map onto these four.
const CREW = [{ name: 'Fable', col: '#f2b93b' }, { name: 'Opus', col: '#e2566a' }, { name: 'Sonnet', col: '#4f8df0' }, { name: 'Haiku', col: '#3fbf86' }]
const OF = [0, 1, 3, 2, 1, 0]
export const is3d = design => Object.hasOwn(FORGE, design)
// Where everything stands in one design's room.
function layout({ st, dock }) {
  const home = i => { const [x, y, u] = st[i]; return { x, y, u } }
  const DOCK = { x: dock[0], y: dock[1], u: dock[2] }
  const inward = i => (home(i).x > DOCK.x ? -1 : 1)
  const near = (i, from) => { const h = home(i), side = from.x < h.x ? -1 : 1; return { x: h.x + side * h.u * 1.85, y: h.y + h.u * 0.12, u: h.u } }
  return { home, DOCK, inward, near }
}

// How long each leg of a job's way takes, in seconds.
const LEN = { fetch: 3.6, share: 3.8, pass: 3.8, done: 5 }
export const crewOf = station => OF[station] ?? 2

// The job's way through the forge, a queue of legs that each play in full:
// fetch: the chosen model takes it from the anvil. share: that model hands out
// a part while others still work. pass: whoever finished hands it to the next.
// done: the last one brings it back. Finished legs are dropped, the last stays.
// With this many legs still waiting, a new model just starts to work.
export const isFull = (route, now) => route.filter(l => l.at > now).length >= 5

export function addLeg(route, leg, now) {
  const end = l => l.at + LEN[l.kind] * 1000
  const prev = route[route.length - 1], rest = route.filter((l, i) => end(l) > now || i === route.length - 1)
  // Answered before the job was even fetched: work on it for a moment first.
  const wait = prev && end(prev) > now ? end(prev) + (leg.kind === 'done' ? 1300 : 0) : now
  return [...rest, { ...leg, at: wait }]
}

// Who does what, as one track of moments per figure, from the first leg on.
function choreograph(state, work, roles, active, { home, DOCK, inward, near }) {
  const route = state.route || [], t0 = route.length ? route[0].at : 0
  const gets = (i, from) => route.some(l => l.at >= from && l.to >= 0 && OF[l.to] === i)
  const lead = state.lead >= 0 ? OF[state.lead] : -1
  // What a figure does between legs, as seen at time `at`.
  const rest = (i, at) => {
    if (gets(i, at)) return { pose: 'idle', say: '' }
    if (work.has(i)) return { pose: 'work', say: work.get(i) }
    const last = route.find(l => l.kind === 'done' && l.at >= at && OF[l.from] === i)
    if (last) return { pose: 'work', say: roles(last.from) }
    if (state.phase === 'work' && state.playbook && i === lead) return { pose: 'idle', say: 'verteilt' }
    return { pose: 'idle', say: '' }
  }
  const tr = CREW.map((_, i) => [{ t: 0, ...home(i), flip: inward(i), ...rest(i, t0) }]), marks = []
  const last = i => tr[i][tr[i].length - 1]
  const put = (i, t, o) => tr[i].push({ ...last(i), ...o, t, move: 0 })
  const fly = (i, t, to, pose, dur = 1.25) => { put(i, t, { pose, flip: to.x < last(i).x - 2 ? -1 : 1 }); tr[i].push({ ...last(i), ...to, t, move: dur }); return t + dur }
  // The current job starts at the last fetch; legs before it finish an older one.
  const job = Math.max(0, route.findLastIndex(l => l.kind === 'fetch')), beats = [], ends = {}
  // The job has reached station `to` at t: from now on that step is at work. A model
  // that was done before the job even arrived still gets to show its work.
  const arrive = (l, n, t) => {
    const i = OF[l.to], next = route.slice(n + 1).find(m => OF[m.from] === i || OF[m.to] === i), stop = next ? (next.at - t0) / 1000 : Infinity
    let end = Infinity
    put(i, t, { flip: inward(i), ...rest(i, l.at + 1) })
    if (last(i).pose !== 'work' && !gets(i, l.at + 1) && last(i).say !== 'verteilt') {
      end = Math.min(t + 2.2, stop)
      put(i, t, { pose: 'work', say: roles(l.to) })
      if (end < stop) put(i, end, { flip: inward(i), ...rest(i, l.at + 1) })
    } else if (!active.has(l.to)) end = stop
    if (n >= job && !(l.kind === 'fetch' && state.playbook)) beats.push({ st: l.to, from: t, end })
  }
  for (const [n, l] of route.entries()) {
    const T = (l.at - t0) / 1000, after = l.at + 1, settle = (i, t) => put(i, t, { flip: inward(i), ...rest(i, after) })
    if (l.kind === 'fetch') {
      const b = OF[l.to]; marks.push({ t: T, end: T + 1.75 })
      let t = fly(b, T + 0.5, DOCK, 'fly'); put(b, t, { pose: 'carry', say: 'nimmt an' }); arrive(l, n, fly(b, t + 0.6, home(b), 'carry')); if (n >= job) ends.taken = T + 1.75
    } else if (l.kind === 'done') {
      const a = OF[l.from], ok = n < job || state.phase !== 'stopped'
      put(a, T, { pose: 'carry', say: ok ? 'schließt ab' : 'bricht ab' })
      const t = fly(a, T + 0.7, DOCK, 'carry', 1.5)
      if (n >= job) ends.given = t + 0.4
      marks.push({ t: t + 0.4, end: t + 2.2, ok }); put(a, t + 0.4, { pose: 'idle', say: ok ? 'fertig' : 'abgebrochen' })
      settle(a, fly(a, t + 1.2, home(a), 'fly', 1.5))
    } else {
      const a = OF[l.from], b = OF[l.to], share = l.kind === 'share'
      put(a, T, { pose: 'carry', say: share ? `verteilt an ${CREW[b].name}` : `übergibt an ${CREW[b].name}` })
      const t = fly(a, T + 0.3, near(b, home(a)), 'carry'), at = last(a)
      put(a, t, { flip: home(b).x < at.x ? -1 : 1, say: null }); put(b, t, { flip: at.x < home(b).x ? -1 : 1, pose: 'idle', say: share ? `bekommt Teil von ${CREW[a].name}` : `übernimmt von ${CREW[a].name}` })
      put(a, t + 0.5, { pose: 'idle' }); put(b, t + 0.5, { pose: 'carry' }); arrive(l, n, t + 1.3)
      settle(a, fly(a, t + 1.0, home(a), 'fly'))
    }
  }
  return { tr, marks, t0, beats, ends }
}

// active: station -> words; steps: the board's rows with their status.
// When each row of the board changes, in step with the figures: a step is at work
// once the job has reached its station and done once it has left it.
function rowTimes({ at, status }, n, count, { beats, ends }, stamps) {
  if (n === 0) return ends.taken === undefined ? [{ t: 0, s: status }] : [{ t: 0, s: 'run' }, { t: ends.taken, s: status }]
  if (n === count - 1) return ends.given === undefined ? [{ t: 0, s: status }] : [{ t: 0, s: 'wait' }, { t: ends.given, s: status }]
  const mine = beats.filter(b => at.includes(b.st))
  if (!mine.length) return [{ t: 0, s: status }]
  const seq = [{ t: 0, s: at.some(st => stamps.includes(st) && !mine.some(b => b.st === st)) ? 'done' : 'wait' }]
  for (const b of mine) { seq.push({ t: b.from, s: 'run' }); if (b.end < Infinity) seq.push({ t: b.end, s: 'done' }) }
  if (status === 'run' && seq[seq.length - 1].s !== 'run') seq.push({ t: seq[seq.length - 1].t + 0.01, s: 'run' })
  return seq
}

// The panel takes at most 131072 characters and shows nothing beyond. A very busy
// hall is drawn again with fewer poses per figure.
export function renderForge(scene) {
  for (const lean of [0, 1]) { const out = draw(scene, lean); if (out.length < 130000) return out }
  return draw(scene, 2)
}
function draw({ design, state, mode, now, note, active, counts, roles, steps, words }, lean) {
  const A = FORGE[design], META = A.meta, room = layout(META), { home } = room
  const n = mode !== 'hell', work = new Map()
  for (const [st, say] of active) if (!work.has(OF[st])) work.set(OF[st], (say || roles[st]) + ((counts.get(st) || 0) > 1 ? ` ×${counts.get(st)}` : ''))
  const plan = choreograph(state, work, words, active, room), { tr, marks, t0 } = plan
  // Timed from the first leg's start: a redraw picks every figure up where it is.
  const gone = t0 && now ? Math.max(0, (now - t0) / 1000) : 0
  const beg = t => `begin="${(t - gone).toFixed(2)}s"`
  const flip2 = (from, to, t) => (from === to ? '' : `<set attributeName="opacity" to="${to}" ${beg(t)} fill="freeze"/>`)
  // Shows its content whenever test holds along the track.
  const shown = (q, test, svg) => {
    if (!q.some(test)) return ''
    if (typeof svg === 'function') svg = svg()
    let on = test(q[0]) ? 1 : 0, s = '', any = on
    const first = on
    for (let i = 1; i < q.length; i++) { const v = test(q[i]) ? 1 : 0; if (i + 1 < q.length && q[i + 1].t === q[i].t) continue; s += flip2(on, v, q[i].t); on = v; any = any || v }
    return any ? `<g opacity="${first}">${svg}${s}</g>` : ''
  }
  // Eased by its values alone, evenly spaced.
  const glide = (type, a, b, t, dur, f) => `<animateTransform attributeName="transform" type="${type}" ${beg(t)} dur="${dur}s" fill="freeze" values="${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(k => { const e = k / 8, m = e * e * (3 - 2 * e); return f(a, b, m) }).join(';')}"/>`
  const mix = (a, b, m) => a + (b - a) * m
  // Only the poses this state shows go into the drawing: it has to stay small.
  const needs = new Set()
  const use = (i, p) => { const k = A.figs[i][p] && (lean === 0 || lean === 1 && p !== 'type2' && p !== 'fly') ? p : 'idle'; needs.add(`${i}-${k}`); return `<use href="#f${i}-${k}"/>` }
  // The job as a sheet of light, held or worked on, with a stamp per finished step.
  const stamps = [...new Set(state.stamps.map(crewOf))].map((c, k) => `<circle cx="${-34 + k * 17}" cy="26" r="7" fill="${CREW[c].col}" stroke="#fff" stroke-width="2"/>`).join('')
  const sheet = busy => {
    const w = busy ? 116 : 78, h = busy ? 80 : 56, ln = [0.72, 0.5, 0.62].slice(0, busy ? 3 : 2)
    const text = ln.map((l, k) => { const L = r1(w * l); return `<path d="M${-w / 2 + 10} ${r1(-h / 2 + 15 + k * 16)}h${L}" stroke="${n ? '#fff3dc' : '#7a3514'}" stroke-width="4" stroke-linecap="round"${busy ? ` stroke-dasharray="${L}"><animate attributeName="stroke-dashoffset" values="${L};0;0;0" dur="${1.8 + k * 0.5}s" repeatCount="indefinite"/></path>` : '/>'}` }).join('')
    return `<g transform="translate(${A.figs[0].hold ? 44 : 72} ${busy ? -150 : -138}) skewY(-7)"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="5" fill="${n ? '#ffb05c' : '#ffd9a8'}" fill-opacity="${n ? 0.5 : 0.82}" stroke="${n ? '#ffe9c8' : '#b5491f'}" stroke-width="3"/>${text}${stamps && `<g transform="scale(${busy ? 1 : 0.8})">${stamps}</g>`}</g>`
  }
  const plate = (i, say) => {
    const c = CREW[i], h = home(i), txt = say ? `${c.name} · ${cut(say, 26)}` : c.name, on = !!say
    const w = txt.length * 12.4 + 56, half = w * h.u / 200 + 8, dx = r1((Math.max(0, half - h.x) - Math.max(0, h.x + half - W)) * 100 / h.u), y = r1(FH * (A.top[i] - FEET) - 32)
    return `<g transform="translate(${dx} ${y})"><rect x="${r1(-w / 2)}" y="-14" width="${r1(w)}" height="38" rx="19" fill="${on ? (n ? '#fff3e4' : '#2b211c') : (n ? '#17110e' : '#fffaf4')}" fill-opacity="${on ? 1 : 0.88}"/><circle cx="${r1(-w / 2 + 20)}" cy="5" r="6.5" fill="${c.col}"/><text x="11" y="13" text-anchor="middle" font-size="23" font-weight="650" fill="${on ? (n ? '#2a170f' : '#fff6ec') : (n ? '#f3e7dc' : '#2c2018')}">${esc(txt)}</text></g>`
  }
  const figure = i => {
    const q = tr[i], h = q[0]
    const can = p => A.figs[i][p] && !lean
    let body = shown(q, k => k.pose === 'idle', () => use(i, 'idle'))
    body += shown(q, k => k.pose === 'fly', () => (can('fly') ? use(i, 'fly') : `<g transform="rotate(9 0 -150)">${use(i, 'idle')}</g>`))
    body += shown(q, k => k.pose === 'carry', () => use(i, 'hold') + sheet(false))
    // Armour types with both arms in turn; the others nod over their work.
    body += shown(q, k => k.pose === 'work', () => (can('type2')
      ? `<g>${use(i, 'type1')}<animate attributeName="opacity" values="1;0" dur="0.9s" calcMode="discrete" repeatCount="indefinite"/></g><g opacity="0">${use(i, 'type2')}<animate attributeName="opacity" values="0;1" dur="0.9s" calcMode="discrete" repeatCount="indefinite"/></g>`
      : `<g>${use(i, 'type1')}<animateTransform attributeName="transform" type="rotate" values="-2.5;0;2.5;0;-2.5" dur="1.5s" repeatCount="indefinite"/></g>`) + sheet(true))
    body = `<g>${body}<animateTransform attributeName="transform" type="translate" values="0 0;0 -1.5;0 -4;0 -5;0 -4;0 -1.5;0 0" dur="${r1(2.6 + i * 0.3)}s" repeatCount="indefinite"/></g>`
    let turn = '', go = '', grow = ''
    for (let k = 1; k < q.length; k++) {
      const a = q[k - 1], b = q[k]
      if (a.flip !== b.flip) turn += `<animateTransform attributeName="transform" type="scale" ${beg(b.t)} dur="0.01s" fill="freeze" from="${b.flip} 1" to="${b.flip} 1"/>`
      if (b.move) { go += glide('translate', a, b, b.t, b.move, (x, y, m) => `${r1(mix(x.x, y.x, m))} ${r1(mix(x.y, y.y, m))}`); if (a.u !== b.u) grow += glide('scale', a, b, b.t, b.move, (x, y, m) => (mix(x.u, y.u, m) / 100).toFixed(3)) }
    }
    const says = [...new Set(q.map(k => k.say))].filter(v => v !== null).map(v => shown(q, k => k.say === v, plate(i, v))).join('')
    const y = Math.max(...q.map(k => k.y))
    return { y, svg: `<g transform="translate(${h.x} ${h.y})">${go}<g transform="scale(${(h.u / 100).toFixed(3)})">${grow}<ellipse rx="65" ry="21" opacity="${n ? 0.5 : 0.28}"/><g transform="scale(${h.flip} 1)">${turn}${body}</g>${says}</g></g>` }
  }
  // The ring under whoever works, in that model's colour. By day it does not glow.
  const rings = CREW.map((c, i) => { const h = home(i); return shown(tr[i], k => k.pose === 'work', `<ellipse cx="${h.x}" cy="${h.y}" rx="${r1(h.u * 0.98)}" ry="${r1(h.u * 0.44)}" fill="${n ? c.col : 'none'}" fill-opacity=".22" stroke="${c.col}" stroke-width="4" stroke-dasharray="14 9"><animate attributeName="stroke-dashoffset" from="0" to="-46" dur="1.4s" repeatCount="indefinite"/></ellipse>`) }).join('')
  const [px, py] = META.portal
  const job = marks.map(m => `<g opacity="${m.ok === undefined && !m.t ? 1 : 0}"><g transform="translate(${px} ${r1(py - 34)})"><rect x="-27" y="-19" width="54" height="38" rx="4" fill="${n ? '#ffb05c' : '#fff6e8'}" fill-opacity="${n ? 0.55 : 1}" stroke="${n ? '#ffe9c8' : '#b5491f'}" stroke-width="2.5"/><path d="${m.ok === undefined ? 'M-17 -8h30M-17 1h20M-17 10h26' : m.ok ? 'M-11 1l8 8l15-17' : 'M-9 -9l18 18M9 -9l-18 18'}" fill="none" stroke="${m.ok === undefined ? (n ? '#fff3dc' : '#b5491f') : m.ok ? (n ? '#ffffff' : '#2f8a57') : '#d8433b'}" stroke-width="${m.ok === undefined ? 3 : 5}" stroke-linecap="round" stroke-linejoin="round"/></g>${m.ok === undefined && !m.t ? '' : flip2(0, 1, m.t)}${flip2(1, 0, m.end)}</g>`).join('')
  // The board on the wall: always every step, ticked as the figures get there.
  const [x0, y0, x1, y1] = META.board, bw = x1 - x0, bh = y1 - y0, ink = n ? '#f3e7dc' : '#2c2018', soft = n ? '#a8988c' : '#7d6b5a', acc = n ? '#ffa35c' : '#b5491f'
  const cols = steps.length > 4 ? 2 : 1, rh = (bh - 48) / 4, fs = Math.min(17, r1(rh * 0.72))
  let board = `<rect x="${x0 - 7}" y="${y0 - 7}" width="${r1(bw + 14)}" height="${r1(bh + 14)}" rx="9" fill="${n ? '#0d0a09' : '#8a7560'}"/><rect x="${x0}" y="${y0}" width="${r1(bw)}" height="${r1(bh)}" rx="5" fill="${n ? '#1b1411' : '#fffaf2'}"/><text x="${r1(x0 + 16)}" y="${r1(y0 + 29)}" font-size="21" font-weight="700" fill="${ink}">Fortschritt</text>`
  const times = steps.map((step, k) => rowTimes(step, k, steps.length, plan, state.stamps))
  const doneAt = t => times.filter(q => q.filter(k => k.t <= t).pop().s === 'done').length
  const count = [...new Set(times.flat().map(k => k.t))].sort((a, b) => a - b).map(t => ({ t, s: doneAt(t) }))
  for (const v of new Set(count.map(k => k.s))) board += shown(count, k => k.s === v, `<text x="${r1(x1 - 16)}" y="${r1(y0 + 29)}" text-anchor="end" font-size="17" fill="${soft}">${v}/${steps.length}</text>`)
  steps.forEach(({ name }, k) => {
    const x = x0 + 16 + (k > 3 ? (bw - 16) / cols : 0), y = r1(y0 + 44 + (k % 4) * rh + rh / 2 + 6)
    for (const v of new Set(times[k].map(q => q.s))) board += shown(times[k], q => q.s === v, `<text x="${r1(x + 7)}" y="${y}" text-anchor="middle" font-size="${fs}" font-weight="700" fill="${v === 'wait' ? soft : v === 'stop' ? '#e05555' : acc}">${{ done: '✓', run: '●', stop: '✕', wait: '○' }[v]}${v === 'run' ? '<animate attributeName="opacity" values="1;.3;1" dur="1s" repeatCount="indefinite"/>' : ''}</text><text x="${r1(x + 22)}" y="${y}" font-size="${fs}" font-weight="${v === 'run' ? 700 : 500}" fill="${v === 'wait' ? soft : ink}">${esc(name)}</text>`)
  })
  const log = state.log.slice(-3).map((e, i, all) => { const txt = cut(e.replace('Paket rollt aus', 'Auftrag wird abgeliefert'), 44), y = H - 16 - (all.length - 1 - i) * 27; return `<g opacity="${(0.6 + 0.2 * i).toFixed(1)}"><rect x="10" y="${y - 17}" width="${r1(txt.length * 7.9 + 20)}" height="24" rx="8" fill="${n ? '#17110e' : '#fffaf4'}" fill-opacity=".88"/><text x="20" y="${y}" font-size="14" fill="${ink}">${esc(txt)}</text></g>` }).join('')
  const figures = CREW.map((_, i) => figure(i)).sort((a, b) => a.y - b.y).map(o => o.svg).join('')
  const defs = [...needs].map(k => { const [i, p] = k.split('-'); return `<image id="f${k}" x="${-FW / 2}" y="${r1(-FH * FEET)}" width="${FW}" height="${FH}" href="${A.figs[i][p]}"/>` }).join('')
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" font-family="'Segoe UI', system-ui, sans-serif"><defs>${defs}</defs><image width="${W}" height="${H}" href="${A.bg[n ? 'dunkel' : 'hell']}"/>${board}${rings}${job}${figures}${log}${note ? `<text x="${W - 12}" y="${H - 8}" text-anchor="end" font-size="11" fill="${ink}" opacity=".45">${esc(note)}</text>` : ''}</svg>`
}
