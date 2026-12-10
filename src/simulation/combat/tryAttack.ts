import { calculateProgressionDamage } from './calculateProgressionDamage'
import { armyProgressionRules } from '../rules/armyProgressionRules'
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
    if (armySetup.mode === 'prepared' && armySetup.ruleset === 'army-progression-v1') {
      const defense = resolveUnitDefinition(target, unitDefinitions)
      const outcome = calculateProgressionDamage({ attacker: def, defender: defense, rolls: [nextBattleRandom(context), nextBattleRandom(context), nextBattleRandom(context), nextBattleRandom(context)] })
      const actual = applyDamage(target, def, outcome)
      // Reflection is based on effective damage, mitigated once by the attacker's armor.
      const reflected = Math.min(unit.hp, actual * outcome.reflected * armyProgressionRules.defenseScale / (armyProgressionRules.defenseScale + (def.armor ?? 0)))

      observer?.onDamage?.(unit, target, { ...outcome, actual })
      if (outcome.hit === false) {
        target.defenseFlash = .3
        target.defenseEvent = 'miss'
        observer?.onDefense?.(unit, target, 'miss', 0)
      }
      if (outcome.blocked) {
        target.defenseFlash = .3
        target.defenseEvent = 'block'
        observer?.onDefense?.(unit, target, 'block', actual)
      }
      if (reflected > 0) {
        unit.defenseFlash = .3
        unit.defenseEvent = 'reflection'
        unit.hp -= reflected
        unit.damageFlash = .3
        observer?.onDefense?.(target, unit, 'reflection', reflected)
        if (unit.hp <= 0) {
          observer?.onKill?.(target, unit)
          markDead(unit)
        }
      }
      if (outcome.hit && unit.contactPush === undefined && (def.push ?? 0) > 0) {
        applyKnockback(unit, target, def, observer)
      }
    } else if (armyV1) {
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
