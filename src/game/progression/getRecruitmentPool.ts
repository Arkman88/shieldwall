import { factions } from '../../data/factions/factions'
import { type FactionId } from '../army/armyTypes'
import { progressionConfig } from './progressionConfig'

type RecruitmentPoolInput = { factionId: FactionId; level: number }

export const getRecruitmentPool = ({ factionId, level }: RecruitmentPoolInput) => {
  const entries = Object.values(factions[factionId].units).map(definition => {
    const { rarity } = definition
    const weight = progressionConfig.rarityWeights[rarity] * (1 + (level - 1) * progressionConfig.levelRarityBonus * ['common', 'uncommon', 'rare', 'epic', 'legendary'].indexOf(rarity))

    return { definition, weight }
  })
  const total = entries.reduce((sum, { weight }) => sum + weight, 0)

  return entries.map(({ definition, weight }) => ({ definition, weight, chance: weight / total }))
}
