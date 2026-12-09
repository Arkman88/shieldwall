import { type UnitDefinition } from '../../definitions/unitDefinition'
import { type UnitState } from '../../entities/units/unitState'

export const applyDamage = (target: UnitState, { dmg }: UnitDefinition): void => {
  target.hp -= dmg
}
