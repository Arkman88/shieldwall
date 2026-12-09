import { type UnitDefinition } from '../definitions/unitDefinition'
import { type UnitState } from '../entities/units/unitState'
import { type CombatObserver } from '../observation/combatObserver'

export const applyKnockback = (unit: UnitState, target: UnitState, { push }: UnitDefinition, observer?: CombatObserver): boolean => {
  if (push && unit.knocked.has(target.id) === false) {
    observer?.onPush?.(unit, target)
    unit.knocked.add(target.id)
    const dx = target.x - unit.x, dz = target.z - unit.z, d = Math.hypot(dx, dz) || 1

    target.knockVx += dx / d * Math.min(2.6, push * 1.9)
    target.knockVz += dz / d * Math.min(2.6, push * 1.9)
    target.route = []
    return true
  }
  return false
}
