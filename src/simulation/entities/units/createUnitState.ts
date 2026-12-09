import { type UnitDefinition } from '../../definitions/unitDefinition'
import { type UnitState } from './unitState'
import { type Kind, type Side } from './unitTypes'

type CreateUnitStateInput = {
  id: number
  side: Side
  kind: Kind
  x: number
  z: number
  groupId: number
  formationOffset: UnitState['formationOffset']
  definition: UnitDefinition
}

export const createUnitState = ({ id, side, kind, x, z, groupId, formationOffset, definition: { hp } }: CreateUnitStateInput): UnitState => {
  // Legacy timers used nextId after assigning this unit's ID.
  return {
    diagnostic: {
      decisionReason: 'unknown',
      lastDecision: 'unknown',
      lastDecisionTime: null,
      movementBlockReason: 'none',
      movementBlockedDuration: 0,
      movementRequested: false,
      holdingAttackRange: false,
      stepX: x,
      stepZ: z
    },
    id, side, kind, x, z,
    vx: 0,
    vz: 0,
    knockVx: 0,
    knockVz: 0,
    groupId,
    formationOffset,
    hp,
    max: hp,
    cooldown: .2 + ((id + 1) % 5) * .09,
    targetId: null,
    route: [],
    routeIndex: 0,
    routeTaskKey: '',
    directApproachKey: null,
    nextThinkAt: ((id + 1) % 20) / 20,
    visibleHexes: new Set(),
    knocked: new Set(),
    alive: true,
    attackFlash: 0,
    lastKnownTarget: null,
    lastKnownAt: -Infinity
  }
}
