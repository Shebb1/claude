import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import type { FloorLeg, FloorModel, FloorState, FloorWorker } from '../types'
import { makeColors } from './make-colors.js'
import { addLeg, crewOf, isFull } from './forge.js'
import { ASPECT, DEFAULT_DESIGN, DESIGNS, STATIONS, describeScene, renderScene, statusText, taskText } from './scene.js'

// Tag: helle, natürliche Claude-Farben (warmes Papier, Ton-Orange).
// Abend: Mitternachtsblau/-lila mit Neon-Komplementärakzenten.
const { theme, problems } = makeColors({
  label: 'Midnight Neon',
  roles: { accent: '#c2603c', danger: '#b3392f', success: '#4e7d3a', warning: '#a86f14', pro: '#7a5ea8' },
  light: {
    gray: {
      anchors: {
        'surface-0': '#f0ebe0',
        'surface-1': '#f6f2e9',
        'surface-2': '#fbf9f3',
        'text-primary': '#28231c',
        'text-secondary': '#51483c',
        'text-muted': '#6b6153',
      },
    },
  },
  dark: {
    roles: { accent: '#ff9d3c', danger: '#ff5577', success: '#3dffa0', warning: '#ffd84a', pro: '#c58bff' },
    gray: {
      anchors: {
        'surface-0': '#0d0e24',
        'surface-1': '#14163a',
        'surface-2': '#1b1d48',
        'surface-3': '#252853',
        'text-primary': '#eceeff',
        'text-secondary': '#c3c7f0',
        'text-muted': '#9ea4d6',
      },
    },
  },
})

const LOOK: ThemeSetArgs = { colors: theme }
const PANE = 'halle'
const TITLE = 'Halle 3'

const EMPTY: FloorState = {
  phase: 'idle',
  task: '',
  orchTool: '',
  pkg: -1,
  from: -1,
  moving: false,
  movedAt: 0,
  playbook: false,
  lead: -1,
  route: [],
  main: false,
  seen: 0,
  stamps: [],
  workers: [],
  counts: { done: 0, tools: 0 },
  log: [],
}

const floor = atom({ plugin: 'midnight-neon', key: 'floor' } as const, EMPTY, { shape: 'floor-7' })
const design = atom({ plugin: 'midnight-neon', key: 'design' } as const, DEFAULT_DESIGN, { shape: 'design-1' })
// The drawing's size in percent of what the pane's cells suggest. The engine
// gives a pane's size in text cells, not pixels: CELL_W and CELL_H are the
// desktop's cell as measured, and this lets the person correct the rest.
const ZOOMS = [50, 75, 100, 125, 150, 175, 200]
const CELL_W = 8
const CELL_H = 20
const zoom = atom({ plugin: 'midnight-neon', key: 'zoom' } as const, 100, { shape: 'zoom-1' })
const isZoom = (v: unknown): v is number => typeof v === 'number' && ZOOMS.includes(v)
// Light or dark hall: every design has both, its own and the flipped one.
type Mode = 'hell' | 'dunkel'
const mode = atom({ plugin: 'midnight-neon', key: 'mode' } as const, 'dunkel' as Mode, { shape: 'mode-1' })
const isMode = (v: unknown): v is Mode => v === 'hell' || v === 'dunkel'
const isDesign = (v: unknown): v is string => typeof v === 'string' && DESIGNS.some(d => d.k === v)

const family = (model: string): FloorModel => {
  const m = model.toLowerCase()

  return m.includes('fable') ? 'fable' : m.includes('opus') ? 'opus' : m.includes('sonnet') ? 'sonnet' : m.includes('haiku') ? 'haiku' : 'other'
}

// Each model has a fixed place on the belt. Opus and Fable stand twice: early
// in a job they plan (front), once drafting has started they revise or sign off.
const stationFor = (model: FloorModel, s: FloorState): number => {
  const late = s.pkg >= 2

  switch (model) {
    case 'haiku':
      return 2
    case 'opus':
      return late ? 4 : 1
    case 'fable':
      return late ? 5 : 0
    default:
      return 3
  }
}

const stationName = (i: number): string => STATIONS[i]?.name ?? 'Agent'
const logged = (s: FloorState, line: string): string[] => [...s.log, line].slice(-5)
const worker = (s: FloorState, id: string, fn: (w: FloorWorker) => FloorWorker): FloorWorker[] =>
  s.workers.map(w => (w.id === id ? fn(w) : w))
// Where a plain question goes: the station of the model chosen in the chat.
const HOME: Record<FloorModel, number> = { fable: 0, opus: 1, haiku: 2, sonnet: 3, other: 3 }
// Sends the package on to a station further down the belt, in the board's
// order; it never runs backwards. The drawing times the trip from `movedAt`.
const moveTo = (s: FloorState, to: number): FloorState =>
  to <= s.pkg ? s : { ...s, from: s.pkg, pkg: to, moving: true, movedAt: Date.now(), stamps: s.pkg >= 0 && !s.stamps.includes(s.pkg) ? [...s.stamps, s.pkg] : s.stamps }

// Who has the job now: the last figure it was given to.
const holder = (s: FloorState): number => s.route[s.route.length - 1]?.to ?? s.lead
// A model joins. If the holder is done, it passes the job on; while others
// still work, the model chosen in the chat hands out the next part.
const handOver = (s: FloorState, to: number): FloorLeg[] => {
  const has = holder(s)
  const busy = s.workers.some(w => w.status === 'run')
  const from = busy || !s.playbook ? s.lead : has

  if (from < 0 || crewOf(from) === crewOf(to)) {
    // The same figure goes on by itself; it now stands for its new step.
    return s.route.map((l, i) => (i === s.route.length - 1 && crewOf(l.to) === crewOf(to) ? { ...l, to } : l))
  }

  if (isFull(s.route, Date.now())) return s.route

  return addLeg(s.route, { kind: busy ? 'share' : 'pass', from, to }, Date.now())
}

// The scene is decoration: a failed write must never get in the way of a turn or a tool.
const safely = async ($: EngineInterface, fn: (s: FloorState) => FloorState): Promise<void> => {
  try {
    await update($, floor, s => fn(s ?? EMPTY))
  } catch (error) {
    $.ui.log(`midnight-neon: ${String(error)}`)
  }
}

// Asks the engine; undefined where it cannot say (an older one lacks some calls).
const ask = async <T,>(call: () => Promise<T>): Promise<T | undefined> => {
  try {
    return await call()
  } catch {
    return undefined
  }
}
// The agents still at work, as the engine knows them.
const liveAgents = async ($: EngineInterface) => {
  const all = await ask(() => $.agent.list())

  return all?.filter(a => a.status === 'running' || a.status === 'waiting' || a.status === 'pending')
}
// All work is done: the last holder brings the job back.
const finish = (s: FloorState, ok: boolean, line: string): FloorState => ({
  ...moveTo(s, 6),
  route: holder(s) < 0 ? s.route : addLeg(s.route, { kind: 'done', from: holder(s), to: -1 }, Date.now()),
  phase: ok ? 'done' : 'stopped',
  orchTool: '',
  log: logged(s, line),
})
// Someone comes back to the chat: the hall may have missed something, or show a
// drawing whose moves would play again. Take the engine's word and draw afresh.
const catchUp = async ($: EngineInterface): Promise<void> => {
  const live = await liveAgents($)
  const status = (await ask(() => $.session.info()))?.state?.status
  const chosen = family((await ask(() => $.session.model())) ?? '')

  await safely($, s => {
    const now = Date.now()
    let next: FloorState = { ...s, seen: now, moving: s.moving && now - s.movedAt < 15000 }

    if (live !== undefined) {
      const known = new Set(next.workers.map(w => w.id))
      const gone = next.workers.filter(w => w.status === 'run' && !live.some(a => a.id === w.id))
      const missed = live.filter(a => !known.has(a.id)).map(a => {
        const model = family(a.model ?? '')

        return { id: a.id, model, label: a.description.slice(0, 40), station: stationFor(model, s), status: 'run' as const, tool: '' }
      })

      next = {
        ...next,
        playbook: next.playbook || missed.length > 0,
        stamps: [...new Set([...next.stamps, ...gone.map(w => w.station)])],
        workers: [...next.workers.map(w => (gone.includes(w) ? { ...w, status: 'done' as const } : w)), ...missed].slice(-12),
      }
    }
    const busy = status === undefined ? (live?.length ?? 0) > 0 : status !== 'idle'
    const idle = status === undefined ? live?.length === 0 && !s.main : status === 'idle'

    if (busy && next.phase !== 'work') {
      // Work is going on that the hall does not know of: show who is at it.
      const at = next.workers.find(w => w.status === 'run')?.station ?? HOME[chosen]

      return { ...next, phase: 'work', main: !next.playbook, lead: next.lead >= 0 ? next.lead : HOME[chosen], pkg: at, from: -1, moving: false, route: [] }
    }

    return idle && next.phase === 'work' ? { ...finish(next, true, 'Auftrag ist fertig'), main: false } : next
  })
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    // Register the command first: a failing theme must never take /halle down with it.
    await $.command.register({ name: 'halle', description: 'Zeigt die Fabrikhalle mit Orchestrator und Agenten' })
    try {
      const stored = await $.store.get('design')

      if (isDesign(stored)) {
        await update($, design, () => stored)
      }
      const lit = await $.store.get('mode')

      if (isMode(lit)) {
        await update($, mode, () => lit)
      }
      const size = await $.store.get('zoom')

      if (isZoom(size)) {
        await update($, zoom, () => size)
      }
    } catch (error) {
      $.ui.log(`midnight-neon design: ${String(error)}`)
    }
    try {
      const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

      if (unpainted !== undefined) {
        $.ui.toast(unpainted)
      }
      const set = await $.theme.set(LOOK)

      if (!set.isDrawn) {
        $.ui.status(set.reason)
      }
    } catch (error) {
      $.ui.log(`midnight-neon theme: ${String(error)}`)
    }
    void $.ui.open({ id: PANE, title: TITLE })
    void catchUp($)

    return next(e)
  })

  on('session.attach', async ($, e, next) => {
    await catchUp($)

    return next(e)
  })

  on('command.run', { command: 'halle' }, async $ => {
    await $.ui.open({ id: PANE, title: TITLE })
    await catchUp($)

    return { text: 'Halle 3 ist geöffnet.' }
  })

  // Your message lands on the belt as a package. A plain question goes straight
  // to the model chosen in the chat and waits there while it works.
  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) {
      const chosen = family(await $.session.model().catch(() => ''))
      const live = await liveAgents($)

      await safely($, s => ({
        ...EMPTY,
        phase: 'work',
        task: e.text.replace(/\s+/g, ' ').slice(0, 80),
        pkg: HOME[chosen],
        lead: HOME[chosen],
        main: true,
        seen: s.seen,
        // Agents of an earlier job may still be at it, and a job on its way back gets there.
        workers: s.workers.filter(w => w.status === 'run' && live?.some(a => a.id === w.id)),
        route: addLeg(isFull(s.route, Date.now()) ? [] : s.route, { kind: 'fetch', from: -1, to: HOME[chosen] }, Date.now()),
        from: -1,
        moving: true,
        movedAt: Date.now(),
        counts: s.counts,
        log: logged(s, `Auftrag geht an ${stationName(HOME[chosen])}`),
      }))
    }

    return next(e)
  })

  // A subagent makes the job a playbook: the package starts over at the chat
  // and visits the models' stations in the board's order, one after the other.
  on('agent.spawn', async ($, e, next) => {
    const started = await next(e)
    const id = 'agentId' in started ? started.agentId : undefined

    if (typeof id === 'string') {
      const model = family('model' in started && typeof started.model === 'string' ? started.model : '')

      await safely($, s => {
        const base: FloorState = s.playbook ? s : { ...s, playbook: true, pkg: -1, from: -1, stamps: [] }
        const station = stationFor(model, base)

        return {
          ...moveTo(base, station),
          route: handOver(s, station),
          phase: 'work',
          workers: [...base.workers.filter(w => w.id !== id), { id, model, label: e.description.slice(0, 40), station, status: 'run' as const, tool: '' }].slice(-12),
          log: logged(base, `${stationName(station)}: ${e.description.slice(0, 40)}`),
        }
      })
    }

    return started
  })

  // Tool calls are not drawn: every change reloads the drawing, and a reload
  // per tool made it stutter. A plate says what its figure's job is instead.

  // A turn ends. A subagent's: its station is done and stamps the package.
  // The main loop's: the answer is in the chat already, and the package rides
  // the rest of the belt back to it at its own pace.
  on('turn.complete', async ($, e, next) => {
    const id = e.agentId

    if (id === undefined) {
      const ok = e.reason === 'answer'

      await safely($, s => {
        // Agents in the background go on after the answer: the hall stays at work.
        if (ok && s.workers.some(w => w.status === 'run')) {
          return { ...s, main: false, playbook: true, log: logged(s, 'Antwort im Chat, Agenten arbeiten weiter') }
        }

        return { ...finish(s, ok, ok ? 'Antwort im Chat, Paket rollt aus' : 'Auftrag abgebrochen'), main: false, workers: s.workers.filter(w => w.status !== 'run') }
      })

      return next(e)
    }
    const isDone = e.reason === 'answer'

    await safely($, s => {
      const who = s.workers.find(w => w.id === id)

      if (who === undefined || who.status !== 'run') {
        return s
      }

      const after = {
        ...s,
        workers: worker(s, id, w => ({ ...w, status: isDone ? ('done' as const) : ('failed' as const), tool: '' })),
        stamps: isDone && !s.stamps.includes(who.station) ? [...s.stamps, who.station] : s.stamps,
        counts: { ...s.counts, done: s.counts.done + (isDone ? 1 : 0) },
        log: logged(s, `${stationName(who.station)} ${isDone ? 'liefert ab' : 'wurde gestoppt'}`),
      }
      // The package goes on to whoever is still working on the job.
      const still = after.workers.filter(w => w.status === 'run').pop()

      if (still === undefined && !s.main) return finish(after, true, 'Letzter Agent ist fertig')

      return still !== undefined && after.pkg === who.station ? moveTo(after, still.station) : after
    })

    return next(e)
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const state = await read($, floor)
    const chosen = await read($, design)
    const current = isDesign(chosen) ? chosen : DEFAULT_DESIGN
    const litNow = await read($, mode)
    const shade: Mode = isMode(litNow) ? litNow : 'dunkel'
    const sized = await read($, zoom)
    const percent = isZoom(sized) ? sized : 100
    const { Box, Button, Select, Text } = $.ui.resolve(e)
    // With a single design there is nothing to pick.
    const picker = DESIGNS.length < 2 ? null : (
      <Select
        key="design"
        label="Design"
        options={DESIGNS.map((d, i) => ({ value: d.k, label: `${i + 1} ${d.name}` }))}
        value={current}
        onSelect={k => {
          if (!isDesign(k)) return
          void update($, design, () => k)
          // Remembered for the next session; a failed save keeps the choice for this one.
          void $.store.set('design', k).catch(() => undefined)
        }}
      />
    )

    if (e.surface === 'desktop' || e.surface === 'mobile') {
      const { Svg } = $.ui.resolve(e)
      // Fit the pane: as wide as its cells say, no taller than its room, then the person's percent.
      const cols = e.props.bodyColumns
      const rows = Math.max(4, e.props.scroll.bodyRows - 4) // 4 rows go to the header
      const fit = Math.min(cols * CELL_W, rows * CELL_H * ASPECT)
      const width = Math.max(160, Math.round((fit * percent) / 100))
      const height = Math.round(width / ASPECT)

      // Drawn as an image, not in an interactive frame: a frame reloads, and
      // flashes white, on every new drawing; an image swaps in place and its
      // SMIL animations still play. The hall needs no hover.
      // The header is a real row above the drawing, not laid over it: cells and
      // drawing pixels scale apart, so an overlay never lines up at every size.
      return (
        <Box flexDirection="column">
          <Box flexDirection="column" borderStyle="round" paddingX={1}>
          <Box flexDirection="row" gap={1} flexWrap="wrap">
            {picker}
            <Select
              key="zoom"
              label="Größe"
              options={ZOOMS.map(z => ({ value: String(z), label: `${z} %` }))}
              value={String(percent)}
              onSelect={v => {
                const z = Number(v)

                if (!isZoom(z)) return
                void update($, zoom, () => z)
                void $.store.set('zoom', z).catch(() => undefined)
              }}
            />
            <Button
              key="mode"
              onPress={() => {
                const next: Mode = shade === 'dunkel' ? 'hell' : 'dunkel'

                void update($, mode, () => next)
                void $.store.set('mode', next).catch(() => undefined)
              }}
            >
              {shade === 'dunkel' ? '☀ Hell' : '☾ Dunkel'}
            </Button>
            <Box flexGrow={1} />
            <Text bold>Halle 3</Text>
            <Text inverse={state.phase === 'work' || state.phase === 'done'}> {statusText(state)} </Text>
          </Box>
          <Text dimColor wrap="truncate-end">{taskText(state, current)}</Text>
          </Box>
          <Svg source={renderScene(state, current, `${cols}×${rows}`, shade, Date.now(), false)} alt={describeScene(state, current)} width={width} height={height} />
        </Box>
      )
    }
    const running = state.workers.filter(w => w.status === 'run')

    return (
      <Box flexDirection="column">
        {picker}
        <Text>{describeScene(state, current)}</Text>
        {running.slice(-6).map(w => (
          <Text key={w.id}>
            {stationName(w.station)} · {w.label} · {w.tool || 'arbeitet'}
          </Text>
        ))}
        {state.log.slice(-3).map((entry, i) => (
          <Text key={`log-${i}`} dimColor>{entry}</Text>
        ))}
      </Box>
    )
  })
}
