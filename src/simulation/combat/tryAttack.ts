import { resolveUnitDefinition } from '../definitions/resolveUnitDefinition'
import { type UnitState } from '../entities/units/unitState'
import { type SimulationContext } from '../core/simulationContext'
import { applyDamage } from './applyDamage'
import { applyKnockback } from './applyKnockback'
import { type CombatObserver } from '../observation/combatObserver'
import { markDead } from './markDead'

export type AttackResult = 'not-attacked' | 'attacked' | 'killed'

export const tryAttack = (
  { config: { unitDefinitions } }: SimulationContext,
  unit: UnitState,
  target: UnitState | null | undefined,
  observer?: CombatObserver
): AttackResult => {
  const def = resolveUnitDefinition(unit, unitDefinitions)

  if (unit.alive && target && target.alive && target.side !== unit.side &&
    Math.hypot(target.x - unit.x, target.z - unit.z) <= def.range + resolveUnitDefinition(target, unitDefinitions).radius * .45 && unit.cooldown <= 0) {
    observer?.onAttack?.(unit, target)
    unit.cooldown = def.rate
    unit.attackFlash = .16
    applyDamage(target, def)
    applyKnockback(unit, target, def, observer)
    if (target.hp <= 0) {
      observer?.onKill?.(unit, target)
      markDead(target)
      return 'killed'
    }
    return 'attacked'
  }
  return 'not-attacked'
}
