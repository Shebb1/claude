import type { FloorLeg } from '../types'

export function crewOf(station: number): number
export function isFull(route: FloorLeg[], now: number): boolean
export function addLeg(route: FloorLeg[], leg: Omit<FloorLeg, 'at'>, now: number): FloorLeg[]
