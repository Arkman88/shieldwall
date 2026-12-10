import { factions } from '../../data/factions/factions'
import { unitClasses } from '../units/unitClasses'
import { validateAbilities } from '../../simulation/abilities/validateAbilities'
import { type CampaignDefinition } from './campaignTypes'

export const validateCampaign = ({ id, version, name, encounters, reward }: CampaignDefinition): void => {
  const ids = new Set<string>()
  const rewards = [reward.gold, reward.xp, reward.chests]

  if (id.length > 0 && name.length > 0 && Number.isSafeInteger(version) && version > 0 && encounters.length > 0 && encounters.at(-1)?.kind === 'boss' && rewards.every(value => Number.isSafeInteger(value) && value >= 0)) {
    for (const encounter of encounters) {
      const { id, enemyFaction, arena, groups, reward } = encounter
      const validFaction = enemyFaction === 'player' || enemyFaction === 'opponent' || Object.hasOwn(factions, enemyFaction)

      if (id.length > 0 && ids.has(id) === false && ['battle', 'elite', 'boss'].includes(encounter.kind) && validFaction && Number.isFinite(arena.x) && arena.x > 0 && Number.isFinite(arena.z) && arena.z > 0 && groups.length > 0 && [reward.gold, reward.firstVictoryGold].every(value => Number.isSafeInteger(value) && value >= 0)) {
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
  } else {
    throw new Error(`invalid-campaign:${id}`)
  }
}
