import { type ClassId, type StatModifier } from '../army/armyTypes'
import { talentStatEffects } from './talentStatEffects'

type ResolveTalentModifiersInput = { learnedIds: readonly string[]; classId: ClassId }

// Rebuilt from IDs on every resolution; never mutates base stats or accumulated modifiers.
export const resolveTalentModifiers = ({ learnedIds, classId }: ResolveTalentModifiersInput): StatModifier[] => {
  const result: StatModifier[] = []

  for (const id of new Set(learnedIds)) {
    const effects = talentStatEffects[id] ?? []

    for (const [index, { stat, operation, value, classes }] of effects.entries()) {
      if (classes.length === 0 || classes.includes(classId)) {
        result.push({ id: `talent:${id}:${index}`, stat, operation, value })
      }
    }
  }
  return result
}
