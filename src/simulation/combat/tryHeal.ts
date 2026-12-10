import { applyTalentBlessing } from './applyTalentBlessing'
import { type UnitDefinition } from '../definitions/unitDefinition'
import { type UnitState } from '../entities/units/unitState'
import { type CombatObserver } from '../observation/combatObserver'

export const tryHeal = (unit: UnitState, target: UnitState | null | undefined, definition: UnitDefinition, observer?: CombatObserver): number | null => {
  const { heal, rate, healRange, healRate, protectiveEffectBonus = 0, blessingPowerBonus = 0, blessingDurationBonus = 0, blessingResistanceBonus = 0, blessingGuardBonus = 0, lowHealthHealingBonus = 0, emergencyGuardBonus = 0 } = definition

  if (unit.alive && heal !== undefined && unit.targetId === null && target && target.alive &&
    target.side === unit.side && target.id !== unit.id && target.hp < target.max - 1 &&
    Math.hypot(target.x - unit.x, target.z - unit.z) < (unit.definition === undefined ? 2 : healRange ?? 2) && (unit.healCooldown ?? unit.cooldown) <= 0) {
    observer?.onHeal?.(unit, target)
    const amount = Math.min((heal ?? 18) * (1 + blessingPowerBonus) * (target.hp / target.max < .25 ? 1 + lowHealthHealingBonus : 1), target.max - target.hp)

    if (protectiveEffectBonus + blessingPowerBonus + blessingDurationBonus + blessingResistanceBonus + blessingGuardBonus + emergencyGuardBonus > 0) {
      applyTalentBlessing({ target, definition })
    }
    target.hp += amount
    if (target.healFlash !== undefined) {
      target.healFlash = .35
    }
    if (unit.healCooldown !== undefined) {
      unit.healCooldown = healRate ?? rate
    } else {
      unit.cooldown = rate
    }
    return amount
  }
  return null
}
