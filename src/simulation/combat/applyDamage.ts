import { type UnitDefinition } from '../definitions/unitDefinition'
import { type UnitState } from '../entities/units/unitState'
import { type DamageOutcome } from './calculateArmyDamage'

export const applyDamage = (target: UnitState, { dmg }: UnitDefinition, outcome?: DamageOutcome): number => {
  const amount = outcome?.total ?? dmg
  const actual = outcome === undefined ? amount : Math.min(target.hp, amount)

  target.hp -= actual
  if (outcome !== undefined) {
    target.damageFlash = actual > 0 ? .3 : target.damageFlash ?? 0
    target.criticalFlash = outcome.critical && actual > 0 ? .4 : target.criticalFlash ?? 0
  }
  return actual
}
