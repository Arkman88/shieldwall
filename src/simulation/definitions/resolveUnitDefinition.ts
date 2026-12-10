import { type ReadOnly } from '../../core/types/readOnly'
import { type UnitState } from '../entities/units/unitState'
import { type UnitDefinition } from './unitDefinition'

export const resolveUnitDefinition = ({ definition, kind, talentArmorSeconds = 0, activeStatEffects = [] }: ReadOnly<Pick<UnitState, 'definition' | 'kind' | 'talentArmorSeconds' | 'activeStatEffects'>>, unitDefinitions: Readonly<Record<string, UnitDefinition>>): UnitDefinition => {
  const base = definition ?? unitDefinitions[kind]!

  const resolved = talentArmorSeconds > 0 ? { ...base, armor: (base.armor ?? 0) * (1 + (base.pushArmorBonus ?? 0)) } : base

  if (activeStatEffects.length > 0) {
    const stats = { ...resolved }

    for (const { stat, operation, value } of [...activeStatEffects].sort((a, b) => a.key.localeCompare(b.key))) {
      stats[stat] = operation === 'add' ? (stats[stat] ?? 0) + value : (stats[stat] ?? 0) * value
    }
    return stats
  }
  return resolved
}
