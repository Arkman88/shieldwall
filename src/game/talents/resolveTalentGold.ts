import { type EconomyEffect } from '../economy/economyTypes'
import { roundTalentGold } from './roundTalentGold'
import { resolveTalentEconomy } from './resolveTalentEconomy'

type TalentGoldInput = { learnedIds: readonly string[]; factionEffects?: readonly EconomyEffect[]; gold: number; reason: string; rewardId?: string }

export const resolveTalentGold = ({ learnedIds, factionEffects = [], gold, reason, rewardId = '' }: TalentGoldInput): number => {
  const bonus = reason === 'Победа' ? resolveTalentEconomy(learnedIds, factionEffects)['victory-gold'] : 0

  return gold > 0 ? roundTalentGold({ amount: gold * (100 + bonus) / 100, rewardId }) : gold
}
