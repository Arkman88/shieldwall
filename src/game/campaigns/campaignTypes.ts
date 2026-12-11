import { type ClassId, type FactionId, type ArmyGroup, type StatModifier } from '../army/armyTypes'
import { type AbilityDefinition } from '../../simulation/abilities/abilityTypes'
import { type TerrainDefinition } from '../terrain/terrainTypes'

export type EncounterDefinition = {
  terrain?: TerrainDefinition
  id: string
  name: string
  description?: string
  tacticalHint?: string
  kind: 'battle' | 'elite' | 'boss'
  nextEncounterIds?: readonly string[]
  enemyFaction: 'opponent' | 'player' | FactionId
  groups: readonly {
    boss?: boolean
    classId: ClassId
    count: number
    growthPerCampaign: number
    placement?: ArmyGroup['placement']
    modifiers?: readonly StatModifier[]
    leaderAbilities?: readonly AbilityDefinition[]
  }[]
  arena: { x: number; z: number }
  reward: { gold: number; firstVictoryGold: number }
}
export type CampaignRouteVariant = { id: string; nextEncounterOverrides: Readonly<Record<string, readonly string[]>> }
export type CampaignMissionDefinition = {
  id: string
  name: string
  objective: string
  waveCount: number
  encounters: readonly EncounterDefinition[]
  reward: { gold: number; xp: number; chests: number }
  routeVariants?: readonly CampaignRouteVariant[]
}
export type CampaignChapterDefinition = {
  id: string
  name: string
  objective: string
  missions: readonly CampaignMissionDefinition[]
}
export type CampaignDefinition = {
  chapters?: readonly CampaignChapterDefinition[]
  completionReward?: { gold: number; xp: number; chests: number }
  routeVariants?: readonly CampaignRouteVariant[]
  routeVariantId?: string
  id: string
  version: number
  name: string
  encounters: readonly EncounterDefinition[]
  reward: { gold: number; xp: number; chests: number }
  allowReformation?: boolean
  nextCampaignId?: string
}
