import { type ArmyRoster, type FactionId } from './armyTypes'

export const createArmyRoster = (id: string, factionId: FactionId): ArmyRoster => ({ id, factionId, revision: 0, formationRevision: 0, units: {}, unassignedUnitIds: [], groups: [], appliedBattleIds: [], acquisitions: {}, formationEditable: true, activeBattleId: null })
