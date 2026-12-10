import { type FactionUnitDefinition } from '../army/armyTypes'
import { progressionStatDefaults } from './progressionConfig'

export const resolveProgressionBase = ({ baseStats, progressionStats }: FactionUnitDefinition) => ({ ...progressionStatDefaults, ...baseStats, ...progressionStats })
