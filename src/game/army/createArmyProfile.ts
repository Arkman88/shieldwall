import { defaultFactionId } from '../../data/factions/factions'
import { type ArmyProfile, type FactionId } from './armyTypes'

export const createArmyProfile = (selectedFactionId: FactionId = defaultFactionId): ArmyProfile => ({ schemaVersion: 1, gameDataVersion: 'army-v1', selectedFactionId, armies: {}, receipts: [] })
