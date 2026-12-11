import { type BattleReport } from '../battles/reports/battleReportTypes'
import { type CampaignDefinition } from '../campaigns/campaignTypes'
import { type ArmyProfile, type ClassId, type FactionId } from '../army/armyTypes'

export type Hero = { simulationSpeed: 1 | 2 | 4; level: number; xp: number; talentPoints: number; levelHistory: { level: number; rewardId: string }[] }
export type Transaction = { id: string; gold: number; xp: number; reason: string }
export type RewardCard = { id: string; kind: 'recruit'; classId: ClassId; count: number; rarity: string }
export type ChestOffer = { uniqueClasses?: boolean; cardCount: number; entries: { classId: ClassId; rarity: string; count: number; chance: number }[] }
export type XpCurve = { base: number; perLevel: number }
export type Chest = { offer: ChestOffer; extraChoices?: number; recruitBonusPercent?: number; id: string; seed: number; offeredAtLevel: number; cards: RewardCard[]; chosen: string | null; price: number }
export type FactionProgress = {
  xpCurve: XpCurve
  // Historical name retained for save compatibility: number of gold thresholds already converted.
  hero: Hero; wallet: { gold: number; transactions: Transaction[] }; purchasedChests: number
  chests: Chest[]; talents: string[]; evolutions: string[]
  pendingEncounterIds?: string[]
  campaignStatus?: 'active' | 'completed'
  chapterIndex?: number
  missionIndex?: number
  completedMissionIds?: string[]
  campaignDefinition: CampaignDefinition
  campaign: number; encounter: number; attempts: number; firstVictories: string[]
  battles: { id: string; winner: string; reason: string; encounterName?: string; missionCompleted?: boolean; milestone?: string; report?: BattleReport }[]
}
export type PlayerSave = {
  schemaVersion: 2; contentVersion: 'catalogs-v1'; ruleset: 'army-progression-v1'; selectedFactionId: FactionId
  profile: ArmyProfile; factions: Record<FactionId, FactionProgress | null>; nextId: number
  activeAttempt: { battleId: string; factionId: FactionId; rewardIds: string[] } | null
}
