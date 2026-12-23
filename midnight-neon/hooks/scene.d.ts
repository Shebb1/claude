import type { FloorState } from '../types'

export const DESIGNS: ReadonlyArray<{ k: string; name: string }>
export const DEFAULT_DESIGN: string
export const STATIONS: ReadonlyArray<{ m: string; name: string; role: string }>
export const ASPECT: number
export function renderScene(state: FloorState, design: string, note?: string, mode?: 'hell' | 'dunkel', now?: number, header?: boolean): string
export function statusText(state: FloorState): string
export function taskText(state: FloorState, design?: string): string
export function describeScene(state: FloorState, design?: string): string
