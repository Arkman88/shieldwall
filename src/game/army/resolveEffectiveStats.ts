import { applyStatModifiers } from './applyStatModifiers'
import { type EffectiveStats, type StatModifier } from './armyTypes'
import { type UnitDefinition } from '../../simulation/definitions/unitDefinition'

type ResolveStatsInput = { baseStats: Partial<UnitDefinition>; factionModifiers: readonly StatModifier[]; individualModifiers: readonly StatModifier[]; talentModifiers?: readonly StatModifier[]; evolutionModifiers?: readonly StatModifier[]; technicalStats?: Pick<UnitDefinition, 'radius' | 'vision'> }

export const resolveEffectiveStats = ({ baseStats, factionModifiers, individualModifiers, talentModifiers = [], evolutionModifiers = [], technicalStats }: ResolveStatsInput): EffectiveStats => {
  const stats = applyStatModifiers({ baseStats: { ...baseStats, ...technicalStats }, layers: [factionModifiers, individualModifiers, talentModifiers, evolutionModifiers] })

  if (['hp', 'dmg', 'speed', 'range', 'rate', 'radius', 'vision'].every(key => typeof stats[key as keyof UnitDefinition] === 'number') && Object.values(stats).every(value => Number.isFinite(value) && value >= 0) && Number(stats.hp) > 0 && Number(stats.rate) > 0 && Number(stats.radius) > 0 && Number(stats.vision) > 0) {
    return Object.freeze(stats as UnitDefinition)
  }
  throw new Error('unresolved-stat: valid hp/dmg/speed/range/rate/radius/vision required')
}
