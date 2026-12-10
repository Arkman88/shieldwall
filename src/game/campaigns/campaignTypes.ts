import { type ClassId, type FactionId, type ArmyGroup, type StatModifier } from '../army/armyTypes'
import { type AbilityDefinition } from '../../simulation/abilities/abilityTypes'

export type EncounterDefinition = {
  id: string
  name: string
  kind: 'battle' | 'elite' | 'boss'
  enemyFaction: 'opponent' | 'player' | FactionId
  groups: readonly {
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
export type CampaignDefinition = {
  id: string
  version: number
  name: string
  encounters: readonly EncounterDefinition[]
  reward: { gold: number; xp: number; chests: number }
  nextCampaignId?: string
}
