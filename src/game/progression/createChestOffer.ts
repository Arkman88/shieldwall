import { getRecruitmentPool } from './getRecruitmentPool'
import { progressionConfig } from './progressionConfig'
import { type FactionId } from '../army/armyTypes'
import { type ChestOffer } from './progressionTypes'

type ChestOfferInput = { factionId: FactionId; level: number; extraChoices?: number; recruitBonusPercent?: number }

export const createChestOffer = ({ factionId, level, extraChoices = 0, recruitBonusPercent = 0 }: ChestOfferInput): ChestOffer => ({
  cardCount: progressionConfig.cards + extraChoices,
  entries: getRecruitmentPool({ factionId, level }).map(({ definition: { classId, rarity }, chance }) => ({
    classId, rarity, chance, count: Math.ceil(progressionConfig.recruitCounts[rarity] * (100 + recruitBonusPercent) / 100)
  }))
})
