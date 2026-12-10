import { usesArmyRules } from '../rules/usesArmyRules'
import { resolveUnitDefinition } from '../definitions/resolveUnitDefinition'
import { type UnitState } from '../entities/units/unitState'
import { type SimulationContext } from '../core/simulationContext'

export const targetSelection = ({ unitById, config: { unitDefinitions, behaviorDefinitions, armySetup } }: SimulationContext, { targetId, side, kind, behaviorId, x, z, definition }: UnitState, enemies: UnitState[], groupCombatActive: boolean): UnitState | null => {
  const armyV1 = armySetup.mode === 'prepared' && usesArmyRules(armySetup.ruleset)
  const currentCandidate = targetId === null ? null : unitById.get(targetId)
  const current = currentCandidate && currentCandidate.alive && currentCandidate.side !== side ? currentCandidate : null
  const acquireDistance = armyV1 ? Infinity : behaviorDefinitions[behaviorId ?? kind]!.targeting === 'standoff'
    ? resolveUnitDefinition({ kind, definition }, unitDefinitions).range + 1.5
    : (groupCombatActive ? resolveUnitDefinition({ kind, definition }, unitDefinitions).vision : 5.2)
  const visibleCandidates = enemies.filter(e => Math.hypot(e.x - x, e.z - z) <= acquireDistance)

  // A living assigned enemy takes precedence even outside visibility; equal distances retain candidate order.
  return (armyV1 ? null : current) ?? visibleCandidates.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0] ?? null
}
