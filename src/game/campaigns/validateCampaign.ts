import { getMissionPathLengths } from './getMissionPathLengths'
import { battlefieldMaps } from '../../data/terrain/battlefieldMaps'
import { isTerrainDefinition } from '../terrain/isTerrainDefinition'
import { factions } from '../../data/factions/factions'
import { unitClasses } from '../units/unitClasses'
import { validateAbilities } from '../../simulation/abilities/validateAbilities'
import { type CampaignDefinition } from './campaignTypes'

export const validateCampaign = ({ id, version, name, encounters, reward, routeVariants, routeVariantId, chapters, completionReward }: CampaignDefinition): void => {
  const ids = new Set<string>()
  const rewards = [reward.gold, reward.xp, reward.chests]

  if (id.length > 0 && name.length > 0 && Number.isSafeInteger(version) && version > 0 && encounters.length > 0 && encounters.at(-1)?.kind === 'boss' && rewards.every(value => Number.isSafeInteger(value) && value >= 0) && (completionReward === undefined || Object.values(completionReward).every(value => Number.isSafeInteger(value) && value >= 0))) {
    for (const [index, encounter] of encounters.entries()) {
      const { id, enemyFaction, arena, groups, reward, terrain } = encounter
      const validTerrain = terrain === undefined || (isTerrainDefinition(terrain) && battlefieldMaps[terrain.mapId].arena.x === arena.x && battlefieldMaps[terrain.mapId].arena.z === arena.z)
      const nextIds = encounter.nextEncounterIds ?? (encounters[index + 1] === undefined ? [] : [encounters[index + 1]!.id])
      const validRoute = new Set(nextIds).size === nextIds.length && nextIds.every(nextId => encounters.findIndex(({ id }) => id === nextId) > index)
        && (nextIds.length > 0 || encounter.kind === 'boss')
      const validFaction = enemyFaction === 'player' || enemyFaction === 'opponent' || Object.hasOwn(factions, enemyFaction)
      const bossGroups = groups.filter(({ boss }) => boss === true)
      const validBoss = bossGroups.length === 0 || (encounter.kind === 'boss' && bossGroups.length === 1 && bossGroups.every(({ count, growthPerCampaign }) => count === 1 && growthPerCampaign === 0))

      if (id.length > 0 && ids.has(id) === false && ['battle', 'elite', 'boss'].includes(encounter.kind) && validRoute && validFaction && validBoss && validTerrain && Number.isFinite(arena.x) && arena.x > 0 && Number.isFinite(arena.z) && arena.z > 0 && groups.length > 0 && [reward.gold, reward.firstVictoryGold].every(value => Number.isSafeInteger(value) && value >= 0)) {
        ids.add(id)
        for (const { classId, count, growthPerCampaign, leaderAbilities = [], modifiers = [], placement } of groups) {
          const valid = Object.hasOwn(unitClasses, classId) && Number.isSafeInteger(count) && count > 0 && Number.isSafeInteger(growthPerCampaign) && growthPerCampaign >= 0
            && modifiers.every(({ value, operation }) => Number.isFinite(value) && ['add', 'multiply'].includes(operation))
            && (placement === undefined || (Number.isFinite(placement.anchor.x) && Number.isFinite(placement.anchor.z) && Number.isSafeInteger(placement.columns) && placement.columns > 0 && Number.isFinite(placement.gapMeters) && placement.gapMeters >= 0))

          if (valid) {
            validateAbilities(leaderAbilities)
          } else {
            throw new Error(`invalid-encounter-group:${id}`)
          }
        }
      } else {
        throw new Error(`invalid-encounter:${id}`)
      }
    }
    if (chapters !== undefined) {
      const chapterIds = new Set<string>()
      const missionIds = new Set<string>()

      if (chapters.length > 0) {
        for (const chapter of chapters) {
          if (chapter.id.length > 0 && chapter.name.length > 0 && chapter.objective.length > 0 && chapterIds.has(chapter.id) === false && chapter.missions.length > 0) {
            chapterIds.add(chapter.id)
            for (const mission of chapter.missions) {
              const lengths = getMissionPathLengths(mission.encounters)
              const valid = missionIds.has(mission.id) === false && mission.objective.length > 0 && Number.isSafeInteger(mission.waveCount) && mission.waveCount > 0
                && lengths.length === 1 && lengths[0] === mission.waveCount
                && (mission.routeVariants ?? []).every(variant => {
                  const variantLengths = getMissionPathLengths(mission.encounters.map(encounter => ({ ...encounter, nextEncounterIds: variant.nextEncounterOverrides[encounter.id] ?? encounter.nextEncounterIds })))

                  return variantLengths.length === 1 && variantLengths[0] === mission.waveCount
                })

              if (valid) {
                missionIds.add(mission.id)
                validateCampaign({ ...mission, version: 1 })
              } else {
                throw new Error(`invalid-campaign-mission:${mission.id}`)
              }
            }
          } else {
            throw new Error(`invalid-campaign-chapter:${chapter.id}`)
          }
        }
      } else {
        throw new Error('empty-campaign-chapters')
      }
    }
    if (routeVariants !== undefined) {
      const variantIds = new Set<string>()

      if (routeVariants.length > 0 && (routeVariantId === undefined || routeVariants.some(variant => variant.id === routeVariantId))) {
        for (const variant of routeVariants) {
          if (variant.id.length > 0 && variantIds.has(variant.id) === false && Object.keys(variant.nextEncounterOverrides).every(encounterId => ids.has(encounterId))) {
            const variantEncounters = encounters.map(encounter => ({ ...encounter, nextEncounterIds: variant.nextEncounterOverrides[encounter.id] ?? encounter.nextEncounterIds }))

            variantIds.add(variant.id)
            validateCampaign({ id, version, name, reward, encounters: variantEncounters })
          } else {
            throw new Error(`invalid-campaign-route:${variant.id}`)
          }
        }
      } else {
        throw new Error(`invalid-campaign-routes:${id}`)
      }
    } else if (routeVariantId !== undefined) {
      throw new Error(`missing-campaign-routes:${id}`)
    }
  } else {
    throw new Error(`invalid-campaign:${id}`)
  }
}
