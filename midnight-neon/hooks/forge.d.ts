import type { FloorLeg } from '../types'

export function crewOf(station: number): number
export function addLeg(route: FloorLeg[], leg: Omit<FloorLeg, 'at'>, now: number): FloorLeg[]
