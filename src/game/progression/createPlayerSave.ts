import { factions, defaultFactionId } from '../../data/factions/factions'
import { createArmyProfile } from '../army/createArmyProfile'
import { type PlayerSave } from './progressionTypes'

export const createPlayerSave = (): PlayerSave => ({ schemaVersion: 2, contentVersion: 'catalogs-v1', ruleset: 'army-progression-v1', selectedFactionId: defaultFactionId, profile: createArmyProfile(), factions: Object.fromEntries(Object.keys(factions).map(id => [id, null])) as PlayerSave['factions'], nextId: 1, activeAttempt: null })
