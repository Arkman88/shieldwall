import { type UnitDiagnosticState } from '../../../diagnostics/unitDiagnosticState'
import { type Hex } from '../../world/hex/hex'
import { type Kind, type Side } from './unitTypes'

export type UnitState = {
  diagnostic: UnitDiagnosticState
  id: number
  side: Side
  kind: Kind
  x: number
  z: number
  vx: number
  vz: number
  knockVx: number
  knockVz: number
  groupId: number
  formationOffset: { x: number; z: number }
  hp: number
  max: number
  cooldown: number
  targetId: number | null
  route: Hex[]
  routeIndex: number
  routeTaskKey: string
  directApproachKey: string | null
  nextThinkAt: number
  visibleHexes: Set<string>
  knocked: Set<number>
  alive: boolean
  lastKnownAt: number
  attackFlash: number
  lastKnownTarget: { x: number; z: number; side: Side } | null
}
