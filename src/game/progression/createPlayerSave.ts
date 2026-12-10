import { createArmyProfile } from '../army/createArmyProfile'
import { type PlayerSave } from './progressionTypes'

export const createPlayerSave = (): PlayerSave => ({ schemaVersion: 1, ruleset: 'army-progression-v1', selectedFactionId: 'rus', profile: createArmyProfile(), factions: { rus: null, 'mongol-horde': null }, nextId: 1, activeAttempt: null })
