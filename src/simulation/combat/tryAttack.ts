import { calculateArmyDamage } from './calculateArmyDamage'
import { nextBattleRandom } from '../rules/nextBattleRandom'
import { resolveUnitDefinition } from '../definitions/resolveUnitDefinition'
import { type UnitState } from '../entities/units/unitState'
import { type SimulationContext } from '../core/simulationContext'
import { applyDamage } from './applyDamage'
import { applyKnockback } from './applyKnockback'
import { type CombatObserver } from '../observation/combatObserver'
import { markDead } from './markDead'

export type AttackResult = 'not-attacked' | 'attacked' | 'killed'

export const tryAttack = (
  context: SimulationContext,
  unit: UnitState,
  target: UnitState | null | undefined,
  observer?: CombatObserver
): AttackResult => {
  const { config: { unitDefinitions, armySetup } } = context
  const def = resolveUnitDefinition(unit, unitDefinitions)
  const armyV1 = armySetup.mode === 'prepared' && armySetup.ruleset === 'army-v1'

  if (unit.alive && target && target.alive && target.side !== unit.side &&
    Math.hypot(target.x - unit.x, target.z - unit.z) <= def.range + resolveUnitDefinition(target, unitDefinitions).radius * .45 && unit.cooldown <= 0 && (unit.interruptedUntil === undefined || unit.interruptedUntil < context.elapsed)) {
    observer?.onAttack?.(unit, target)
    unit.cooldown = def.rate
    unit.attackFlash = .16
    if (armyV1) {
      const outcome = calculateArmyDamage({ attacker: def, defender: resolveUnitDefinition(target, unitDefinitions), roll: nextBattleRandom(context) })
      const actual = applyDamage(target, def, outcome)

      observer?.onDamage?.(unit, target, { ...outcome, actual })
      if (unit.contactPush === undefined && (def.push ?? 0) > 0) {
        applyKnockback(unit, target, def, observer)
      }
    } else {
      applyDamage(target, def)
      applyKnockback(unit, target, def, observer)
    }
    if (target.hp <= 0) {
      observer?.onKill?.(unit, target)
      markDead(target)
      return 'killed'
    }
    return 'attacked'
  }
  return 'not-attacked'
}
