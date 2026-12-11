import { type BattleReport } from './reports/battleReportTypes'
import { type BattleBoss } from '../bosses/bossTypes'
import { type TerrainDefinition } from '../terrain/terrainTypes'
import { type AbilityDefinition } from '../../simulation/abilities/abilityTypes'
import { type ArmyProfile, type FactionId, type ClassId } from '../army/armyTypes'
import { type Side } from '../../simulation/entities/units/unitTypes'
import { type PreparedArmySetup } from '../../simulation/setup/armySetup'
import { type UnitDefinition } from '../../simulation/definitions/unitDefinition'

export type BattleArmyRevision = { armyId: string; rosterRevision: number; formationRevision: number }
export type BattleParticipant = { armyId: string; unitInstanceId: string; factionId: FactionId; classId: ClassId; side: Side; runtimeId: number }
export type BattleBinding = {
  battleId: string; gameDataVersion: 'army-v1'; armyRevisions: BattleArmyRevision[]
  participants: BattleParticipant[]
  groups: { armyId: string; groupId: string; side: Side; runtimeGroupId: number }[]
}
export type BattleResult = {
  report?: BattleReport
  battleId: string; gameDataVersion: 'army-v1'; armyRevisions: BattleArmyRevision[]
  winner: Side; reason: 'elimination' | 'abandoned'
  participants: { armyId: string; unitInstanceId: string; side: Side; runtimeId: number; alive: boolean; hp: number; maxHp: number }[]
}
export type PreparationIssue = { code: 'unsupported-capability' | 'unresolved-stat' | 'unapproved-content' | 'placement-unresolved' | 'invalid-roster'; armyId: string; unitInstanceId?: string; detail: string }
export type TechnicalBattleOptions = {
  mode: 'technical-neutral'
  technicalStats: Record<string, Pick<UnitDefinition, 'radius' | 'vision'>>
}
export type PrepareBattleInput = {
  terrain?: TerrainDefinition
  boss?: BattleBoss
  profile: ArmyProfile; battleId: string; blueArmyId: string; redArmyId: string
  abilitiesByUnit?: Readonly<Record<string, readonly AbilityDefinition[]>>
  learnedTalentsByArmy?: Readonly<Record<string, readonly string[]>>
  arena: { x: number; z: number }; playtest?: { seed: number; factionModifiers: 'neutral-baseline'; ruleset?: 'army-v1' | 'army-progression-v1' }; technical?: TechnicalBattleOptions
}
export type PreparedBattle = {
  battleId: string; setup: PreparedArmySetup; armyRevisions: BattleArmyRevision[]
  participants: Omit<BattleParticipant, 'runtimeId'>[]
  groups: { armyId: string; groupId: string; side: Side }[]
}
export type PreparationResult = { ok: true; battle: PreparedBattle } | { ok: false; issues: PreparationIssue[] }
