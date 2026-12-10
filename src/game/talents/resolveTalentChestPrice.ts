import { type EconomyEffect } from '../economy/economyTypes'
import { resolveTalentEconomy } from './resolveTalentEconomy'

type TalentChestPriceInput = { learnedIds: readonly string[]; factionEffects?: readonly EconomyEffect[]; basePrice: number }

export const resolveTalentChestPrice = ({ learnedIds, factionEffects = [], basePrice }: TalentChestPriceInput): number => Math.max(1, Math.floor(basePrice * (100 - resolveTalentEconomy(learnedIds, factionEffects)['chest-discount']) / 100))
