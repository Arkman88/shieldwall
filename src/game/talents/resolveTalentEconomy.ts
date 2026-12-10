import { talentEconomyEffects } from './talentEconomyEffects'
import { type EconomyTalentEffect } from './talentEffect'

// Percentage values are integer percentage points; fixed rewards are integer gold.
export const resolveTalentEconomy = (learnedIds: readonly string[], factionEffects: readonly EconomyTalentEffect[] = []): Record<EconomyTalentEffect['event'], number> => {
  const result: Record<EconomyTalentEffect['event'], number> = {
    'victory-gold': 0, 'elite-gold': 0, 'small-reward-chance': 0, 'small-reward-value': 0,
    'extra-choice-chance': 0, 'boss-gold': 0, 'campaign-choice': 0, 'recruit-discount': 0,
    'chest-discount': 0, 'chest-value': 0, 'between-battle-gold': 0
  }

  for (const id of new Set(learnedIds)) {
    for (const { event, value } of talentEconomyEffects[id] ?? []) {
      result[event] += value
    }
  }
  for (const { event, value } of factionEffects) {
    result[event] += value
  }
  return result
}
