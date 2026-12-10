import { type factions } from '../../data/factions/factions'
import { type unitClasses } from '../units/unitClasses'
import { type UnitClassDefinition as CatalogUnitClassDefinition, type FactionUnitDefinition as CatalogFactionUnitDefinition, type FactionDefinition as CatalogFactionDefinition } from '../catalogTypes'
import { type UnitDefinition } from '../../simulation/definitions/unitDefinition'

export type FactionId = keyof typeof factions
export type ClassId = keyof typeof unitClasses
export type StatModifier = { id: string; stat: keyof UnitDefinition; operation: 'add' | 'multiply'; value: number }
// Source layers retain their identity; the owning progression system supplies their modifiers.
export type StatSource = 'base' | 'faction' | 'individual' | 'talents' | 'evolutions'
export type EffectiveStats = Readonly<UnitDefinition>
export type UnitClassDefinition = CatalogUnitClassDefinition
export type FactionUnitDefinition = CatalogFactionUnitDefinition<ClassId>
export type FactionDefinition = CatalogFactionDefinition<ClassId>
export type UnitInstance = {
  id: string; factionId: FactionId; classId: ClassId; factionUnitId: string; acquisitionId: string
  individualModifiers: StatModifier[]
  life: 'alive' | 'dead' | 'retired'
  admission: 'eligible' | 'pending-next-battle'
  healthCheckpoint: { hp: number; maxHp: number }
  improvementIds: string[]; evolutionIds: string[]; progressionRef: string | null
}
export type ArmyGroup = {
  id: string; classId: ClassId; memberIds: string[]; recruitmentWeight: number
  placement: { anchor: { x: number; z: number }; columns: number; gapMeters: number }
}
export type ArmyRoster = {
  id: string; factionId: FactionId; revision: number; formationRevision: number
  talentModifiers?: StatModifier[]
  unassignedUnitIds: string[]
  units: Record<string, UnitInstance>; groups: ArmyGroup[]; appliedBattleIds: string[]
  acquisitions: Record<string, { factionUnitId: string; unitIds: string[] }>
  formationEditable: boolean
  activeBattleId: string | null
}
export type SettlementReceipt = { battleId: string; armyId: string; resultFingerprint: string; rosterRevisionAfter: number }
export type ArmyProfile = {
  schemaVersion: 1; gameDataVersion: 'army-v1'; selectedFactionId: FactionId
  armies: Record<string, ArmyRoster>; receipts: SettlementReceipt[]
}
export type ArmyProfileSave = ArmyProfile
