import { type ArmyProfile, type ClassId, type FactionId } from '../army/armyTypes'

export type Hero = { level: number; xp: number; talentPoints: number; levelHistory: { level: number; rewardId: string }[] }
export type Transaction = { id: string; gold: number; xp: number; reason: string }
export type RewardCard = { id: string; kind: 'recruit'; classId: ClassId; count: number; rarity: string }
export type Chest = { id: string; seed: number; offeredAtLevel: number; cards: RewardCard[]; chosen: string | null; price: number }
export type FactionProgress = {
  hero: Hero; wallet: { gold: number; transactions: Transaction[] }; purchasedChests: number
  chests: Chest[]; talents: string[]; evolutions: string[]
  campaign: number; encounter: number; attempts: number; firstVictories: string[]
  battles: { id: string; winner: string; reason: string }[]
}
export type PlayerSave = {
  schemaVersion: 1; ruleset: 'army-progression-v1'; selectedFactionId: FactionId
  profile: ArmyProfile; factions: Record<FactionId, FactionProgress | null>; nextId: number
  activeAttempt: { battleId: string; factionId: FactionId; rewardIds: string[] } | null
}
