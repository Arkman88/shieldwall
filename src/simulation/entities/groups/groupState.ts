import { type Side } from '../units/unitTypes'

export type GroupState = {
  id: number
  side: Side
  anchor: { x: number; z: number }
  pos: { x: number; y: number; z: number }
  size: { x: number; y: number; z: number }
  memberIds: number[]
  engaged: boolean
  contactRatio: number
  combatUntil: number
}
