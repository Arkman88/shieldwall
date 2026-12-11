import { isRecord } from '../army/isRecord'
import { unitClasses } from '../units/unitClasses'
import { isAbilityDefinition } from '../../simulation/abilities/isAbilityDefinition'
import { unitStatKeys } from '../../simulation/definitions/unitStatKeys'
import { type CampaignDefinition } from './campaignTypes'
import { isTerrainDefinition } from '../terrain/isTerrainDefinition'

// Validate the saved snapshot before passing it to the typed catalog validator.
export const isCampaignDefinition = (input: unknown): input is CampaignDefinition => {
  if (isRecord(input) && typeof input.id === 'string' && typeof input.name === 'string' && typeof input.version === 'number'
    && (input.completionReward === undefined || (isRecord(input.completionReward) && typeof input.completionReward.gold === 'number' && typeof input.completionReward.xp === 'number' && typeof input.completionReward.chests === 'number'))
    && (input.chapters === undefined || (Array.isArray(input.chapters) && input.chapters.every(chapter => isRecord(chapter) && typeof chapter.id === 'string' && typeof chapter.name === 'string' && typeof chapter.objective === 'string'
      && Array.isArray(chapter.missions) && chapter.missions.every(mission => isRecord(mission) && typeof mission.objective === 'string' && typeof mission.waveCount === 'number'
        && isCampaignDefinition({ ...mission, version: 1 })))))
    && (input.routeVariantId === undefined || typeof input.routeVariantId === 'string')
    && (input.routeVariants === undefined || (Array.isArray(input.routeVariants) && input.routeVariants.every(variant => isRecord(variant)
      && typeof variant.id === 'string' && isRecord(variant.nextEncounterOverrides) && Object.values(variant.nextEncounterOverrides).every(ids => Array.isArray(ids) && ids.every(id => typeof id === 'string')))))
    && (input.allowReformation === undefined || typeof input.allowReformation === 'boolean')
    && (input.nextCampaignId === undefined || typeof input.nextCampaignId === 'string')
    && isRecord(input.reward) && typeof input.reward.gold === 'number' && typeof input.reward.xp === 'number' && typeof input.reward.chests === 'number'
    && Array.isArray(input.encounters)) {
    return input.encounters.every(encounter => isRecord(encounter) && typeof encounter.id === 'string' && typeof encounter.name === 'string'
      && (encounter.terrain === undefined || isTerrainDefinition(encounter.terrain))
      && (encounter.description === undefined || typeof encounter.description === 'string') && (encounter.tacticalHint === undefined || typeof encounter.tacticalHint === 'string')
      && (encounter.nextEncounterIds === undefined || (Array.isArray(encounter.nextEncounterIds) && encounter.nextEncounterIds.every(id => typeof id === 'string')))
      && ['battle', 'elite', 'boss'].includes(String(encounter.kind)) && typeof encounter.enemyFaction === 'string'
      && isRecord(encounter.arena) && typeof encounter.arena.x === 'number' && typeof encounter.arena.z === 'number'
      && isRecord(encounter.reward) && typeof encounter.reward.gold === 'number' && typeof encounter.reward.firstVictoryGold === 'number'
      && Array.isArray(encounter.groups) && encounter.groups.every(group => isRecord(group)
        && (group.boss === undefined || typeof group.boss === 'boolean')
        && typeof group.classId === 'string' && Object.hasOwn(unitClasses, group.classId)
        && typeof group.count === 'number' && typeof group.growthPerCampaign === 'number'
        && (group.leaderAbilities === undefined || (Array.isArray(group.leaderAbilities) && group.leaderAbilities.every(isAbilityDefinition)))
        && (group.modifiers === undefined || (Array.isArray(group.modifiers) && group.modifiers.every(modifier => isRecord(modifier)
          && typeof modifier.id === 'string' && typeof modifier.stat === 'string' && (unitStatKeys as readonly string[]).includes(modifier.stat)
          && ['add', 'multiply'].includes(String(modifier.operation)) && typeof modifier.value === 'number')))
        && (group.placement === undefined || (isRecord(group.placement) && isRecord(group.placement.anchor)
          && typeof group.placement.anchor.x === 'number' && typeof group.placement.anchor.z === 'number'
          && typeof group.placement.columns === 'number' && typeof group.placement.gapMeters === 'number'))))
  }
  return false
}
