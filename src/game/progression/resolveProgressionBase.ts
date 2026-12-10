import { type FactionUnitDefinition } from '../army/armyTypes'
import { progressionStatDefaults, progressionUnitStats } from './progressionConfig'

export const resolveProgressionBase = ({ baseStats, factionId, classId }: FactionUnitDefinition) => ({ ...progressionStatDefaults, ...baseStats, ...progressionUnitStats[factionId][classId] })
