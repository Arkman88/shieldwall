import { factions } from '../../data/factions/factions'
import { isRecord } from '../army/isRecord'
import { legacyProgressionData, legacyCampaign } from './legacyProgressionData'

// JSON input is private to the parser. Migrations never write storage or mutate the caller's save.
export const migratePlayerSave = (input: unknown): unknown => {
  if (isRecord(input) && input.schemaVersion === 1 && isRecord(input.factions)) {
    const { config, pools } = legacyProgressionData

    for (const [factionId, progress] of Object.entries(input.factions)) {
      if (isRecord(progress)) {
        const pool = pools[factionId as keyof typeof pools]

        if (pool !== undefined && Array.isArray(progress.chests)) {
          progress.xpCurve = { base: config.xpBase, perLevel: config.xpPerLevel }
          progress.campaignDefinition = structuredClone(legacyCampaign)
          for (const chest of progress.chests) {
            if (isRecord(chest) && typeof chest.offeredAtLevel === 'number') {
              const { offeredAtLevel } = chest
              const entries = pool.map(({ classId, rarity }) => ({ classId, rarity,
                weight: config.rarityWeights[rarity] * (1 + (offeredAtLevel - 1) * config.levelRarityBonus * ['common', 'uncommon', 'rare', 'epic', 'legendary'].indexOf(rarity))
              }))
              const total = entries.reduce((sum, { weight }) => sum + weight, 0)
              const extraChoices = Number(chest.extraChoices ?? 0)
              const recruitBonusPercent = Number(chest.recruitBonusPercent ?? 0)

              chest.offer = { cardCount: config.cards + extraChoices, entries: entries.map(({ classId, rarity, weight }) => ({ classId, rarity, chance: weight / total, count: Math.ceil(config.recruitCounts[rarity] * (100 + recruitBonusPercent) / 100) })) }
            }
          }
        }
      }
    }
    for (const factionId of Object.keys(factions)) {
      if (Object.hasOwn(input.factions, factionId) === false) {
        input.factions[factionId] = null
      }
    }
    input.schemaVersion = 2
    input.contentVersion = 'catalogs-v1'
  }
  return input
}
