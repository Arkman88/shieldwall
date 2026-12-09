import { type UnitState } from '../../../entities/units/unitState'
import { type SimulationContext } from '../../../simulationContext'
import { key, worldToAxial } from '../../../world/hex/hex'
import { findPath } from './findPath'

export type RoutePlanningResult = { pathRequested: boolean; pathFailed: boolean }

export const planMovementRoute = (context: SimulationContext, u: UnitState, { x, z }: Pick<UnitState, 'x' | 'z'>, targetId: number | null): RoutePlanningResult => {
  const endpoint = worldToAxial(x, z, context.config)
  const routeTaskKey = `${targetId ?? 'last_known'}:${key(endpoint)}`

  u.routeTaskKey = routeTaskKey
  u.routeIndex = 0
  if (u.directApproachKey === routeTaskKey) {
    // The grid part of this task is complete; continue toward its exact destination.
    u.route = []
    return { pathRequested: false, pathFailed: false }
  } else {
    u.directApproachKey = null
    u.route = findPath(context, u, { x, z })
    return { pathRequested: true, pathFailed: u.route.length === 0 }
  }
}
