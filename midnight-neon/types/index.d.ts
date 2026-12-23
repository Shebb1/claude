export type FloorModel = 'fable' | 'sonnet' | 'opus' | 'haiku' | 'other'

// A subagent at its fixed station (0..5, see STATIONS in scene.js).
export type FloorWorker = {
  id: string
  model: FloorModel
  label: string
  station: number
  status: 'run' | 'done' | 'failed'
  tool: string
}

// One leg of a job's way through the forge, between stations; -1 is the anvil.
export type FloorLeg = { kind: 'fetch' | 'share' | 'pass' | 'done'; from: number; to: number; at: number }

export type FloorState = {
  phase: 'idle' | 'work' | 'done' | 'stopped'
  task: string
  orchTool: string
  // Where the job's package is: -1 at the chat input, 0..5 a station, 6 back in the chat.
  pkg: number
  // Where it came from; `moving` makes the drawing animate the trip once.
  from: number
  moving: boolean
  // When that trip began, in ms since the epoch: a redraw resumes it there.
  movedAt: number
  // True once a subagent joined: the job then follows the board's order.
  playbook: boolean
  // The station of the model chosen in the chat: it holds a job before a playbook starts.
  lead: number
  // The legs still to play or playing, in order. Only the forge draws them.
  route: FloorLeg[]
  // The main turn is running; agents may go on in the background after it.
  main: boolean
  // When someone last came back to look, in ms: a change draws the hall afresh.
  seen: number
  stamps: number[]
  workers: FloorWorker[]
  counts: { done: number; tools: number }
  log: string[]
}

declare module 'claude-code' {
  interface PluginState {
    'midnight-neon': { floor: Shaped<FloorState>; design: Shaped<string>; zoom: Shaped<number>; mode: Shaped<'hell' | 'dunkel'> }
  }
}
