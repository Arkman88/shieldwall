import { evolutions } from '../../data/evolutions/evolutions'
import { type UnitInstance, type StatModifier } from '../army/armyTypes'

export const resolveEvolutionModifiers = ({ evolutionIds, classId }: Pick<UnitInstance, 'evolutionIds' | 'classId'>): StatModifier[] => {
  const result: StatModifier[] = []

  for (const id of new Set(evolutionIds)) {
    const definition = evolutions[id]

    if (definition !== undefined && (definition.classes.length === 0 || definition.classes.includes(classId))) {
      result.push(...definition.modifiers.map(modifier => ({ ...modifier, id: `evolution:${id}:${modifier.id}` })))
    } else {
      throw new Error(`invalid-unit-evolution:${id}`)
    }
  }
  return result
}
