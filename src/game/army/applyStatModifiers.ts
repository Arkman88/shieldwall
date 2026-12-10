import { type StatModifier } from './armyTypes'
import { type UnitDefinition } from '../../simulation/definitions/unitDefinition'

type StatLayersInput = { baseStats: Partial<UnitDefinition>; layers: readonly (readonly StatModifier[])[] }

export const applyStatModifiers = ({ baseStats, layers }: StatLayersInput): Partial<UnitDefinition> => {
  const stats = { ...baseStats }

  for (const layer of layers) {
    const ids = new Set<string>()

    for (const { id, stat, value } of layer) {
      if (ids.has(id) || Number.isFinite(value) === false || stats[stat] === undefined) {
        throw new Error(`Invalid modifier: ${id}`)
      }
      ids.add(id)
    }
    for (const stat of Object.keys(stats) as (keyof UnitDefinition)[]) {
      const modifiers = [...layer].filter(modifier => modifier.stat === stat).sort((a, b) => a.id.localeCompare(b.id))
      const add = modifiers.filter(({ operation }) => operation === 'add').reduce((sum, { value }) => sum + value, 0)
      const multiply = modifiers.filter(({ operation }) => operation === 'multiply').reduce((product, { value }) => product * value, 1)

      stats[stat] = (stats[stat]! + add) * multiply
    }
  }
  if (Object.values(stats).every(value => Number.isFinite(value) && value >= 0) && (stats.hp === undefined || stats.hp > 0) && (stats.rate === undefined || stats.rate > 0)) {
    return stats
  }
  throw new Error('invalid-effective-stat')
}
