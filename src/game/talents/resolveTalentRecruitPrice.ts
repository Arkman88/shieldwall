import { type EconomyEffect } from '../economy/economyTypes'
import { resolveTalentEconomy } from './resolveTalentEconomy'

type TalentRecruitPriceInput = { learnedIds: readonly string[]; factionEffects?: readonly EconomyEffect[]; basePrice: number }

export const resolveTalentRecruitPrice = ({ learnedIds, factionEffects = [], basePrice }: TalentRecruitPriceInput): number => {
  const discount = resolveTalentEconomy(learnedIds, factionEffects)['recruit-discount']

  return Math.max(1, Math.floor(basePrice * (100 - discount) / 100))
}
