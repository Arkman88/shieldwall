import { type UnitDefinition } from '../definitions/unitDefinition'
import { type UnitState } from '../entities/units/unitState'
import { type CombatObserver } from '../observation/combatObserver'

export const tryHeal = (unit: UnitState, target: UnitState | null | undefined, { heal, rate }: UnitDefinition, observer?: CombatObserver): number | null => {
  if (unit.alive && heal !== undefined && unit.targetId === null && target && target.alive &&
    target.side === unit.side && target.id !== unit.id && target.hp < target.max - 1 &&
    Math.hypot(target.x - unit.x, target.z - unit.z) < 2.0 && unit.cooldown <= 0) {
    observer?.onHeal?.(unit, target)
    const amount = Math.min(heal ?? 18, target.max - target.hp)

    target.hp += amount
    unit.cooldown = rate
    return amount
  }
  return null
}
