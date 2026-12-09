import { type UnitState } from '../../entities/units/unitState'
import { type SimulationContext } from '../../simulationContext'
import { behaviorDefinitions } from './behaviorDefinitions'

export const targetSelection = ({ unitById, config: { unitDefinitions } }: SimulationContext, { targetId, side, kind, x, z }: UnitState, enemies: UnitState[], groupCombatActive: boolean): UnitState | null => {
  const currentCandidate = targetId === null ? null : unitById.get(targetId)
  const current = currentCandidate && currentCandidate.alive && currentCandidate.side !== side ? currentCandidate : null
  const acquireDistance = behaviorDefinitions[kind].targeting === 'archer'
    ? unitDefinitions[kind].range + 1.5
    : (groupCombatActive ? unitDefinitions[kind].vision : 5.2)
  const visibleCandidates = enemies.filter(e => Math.hypot(e.x - x, e.z - z) <= acquireDistance)

  // A living assigned enemy takes precedence even outside visibility; equal distances retain candidate order.
  return current ?? visibleCandidates.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0] ?? null
}
