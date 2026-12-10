import { factions } from '../../data/factions/factions'
import { resolveTalentChestPrice } from '../talents/resolveTalentChestPrice'
import { progressionConfig } from './progressionConfig'
import { type FactionId } from '../army/armyTypes'
import { type FactionProgress } from './progressionTypes'

type ThresholdInput = { factionId: FactionId; progress: FactionProgress }

export const getGoldChestThreshold = ({ factionId, progress: { talents, purchasedChests } }: ThresholdInput): number => resolveTalentChestPrice({
  learnedIds: talents,
  factionEffects: factions[factionId].economyEffects,
  basePrice: progressionConfig.chestBasePrice + purchasedChests * progressionConfig.chestPriceIncrease
})
