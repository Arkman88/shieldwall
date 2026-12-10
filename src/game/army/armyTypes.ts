import { type UnitDefinition } from '../../simulation/definitions/unitDefinition'

export type FactionId = 'rus' | 'mongol-horde'
export type ClassId = 'swordsman' | 'spearman' | 'pikeman' | 'axeman' | 'maceman' | 'archer' | 'thrower' | 'light-cavalry' | 'heavy-cavalry' | 'horse-archer' | 'mage' | 'priest' | 'healer'
export type StatModifier = { id: string; stat: keyof UnitDefinition; operation: 'add' | 'multiply'; value: number }
// Source layers retain their identity; the owning progression system supplies their modifiers.
export type StatSource = 'base' | 'faction' | 'individual' | 'talents' | 'evolutions'
export type EffectiveStats = Readonly<UnitDefinition>
export type UnitClassDefinition = {
  id: ClassId
  name: string
  role: 'melee' | 'ranged' | 'mounted-melee' | 'mounted-ranged' | 'support'
  technicalKind: string
  behaviorId: string
  visualId: string
  requiredCapabilities: readonly string[]
}
export type FactionUnitDefinition = {
  id: string
  factionId: FactionId
  classId: ClassId
  name: string
  rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary'
  baseStats: Partial<UnitDefinition>
  unresolvedStats: readonly (keyof UnitDefinition)[]
  visualId: string
  source: { document: 'docs/UNITS.md'; section: string; row: string; ruleIds: readonly string[]; approval: 'approved' | 'proposed' | 'unmapped' }
}
export type FactionDefinition = {
  id: FactionId
  name: string
  description: string
  units: Partial<Record<ClassId, FactionUnitDefinition>>
  features: readonly { id: string; description: string; modifierIds: readonly string[] }[]
  economyModifierIds: readonly string[]
  combatModifiers: readonly StatModifier[]
  modifierValuesStatus: 'unconfirmed' | 'approved'
  contentStatus: 'draft' | 'approved'
  visualId: string
}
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
