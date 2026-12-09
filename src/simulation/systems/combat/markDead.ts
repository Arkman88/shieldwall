import { type UnitState } from '../../entities/units/unitState'

export const markDead = (target: UnitState): void => {
  target.hp = 0
  target.alive = false
  target.targetId = null
}
