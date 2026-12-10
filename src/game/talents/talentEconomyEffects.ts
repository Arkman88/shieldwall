import { type EconomyTalentEffect } from './talentEffect'

export const talentEconomyEffects: Readonly<Record<string, readonly EconomyTalentEffect[]>> = {
  'TROPHY-001': [{ kind: 'economy', event: 'victory-gold', value: 5 }],
  'TROPHY-002': [{ kind: 'economy', event: 'elite-gold', value: 8 }],
  'TROPHY-003': [{ kind: 'economy', event: 'small-reward-chance', value: 5 }],
  'TROPHY-004': [{ kind: 'economy', event: 'small-reward-value', value: 10 }],
  'TROPHY-005': [{ kind: 'economy', event: 'extra-choice-chance', value: 15 }],
  'TROPHY-006': [{ kind: 'economy', event: 'victory-gold', value: 10 }],
  'TROPHY-007': [{ kind: 'economy', event: 'boss-gold', value: 25 }],
  'TROPHY-008': [{ kind: 'economy', event: 'campaign-choice', value: 1 }],
  'SUPPLY-001': [{ kind: 'economy', event: 'victory-gold', value: 5 }],
  'SUPPLY-002': [{ kind: 'economy', event: 'victory-gold', value: 8 }],
  'SUPPLY-003': [{ kind: 'economy', event: 'recruit-discount', value: 3 }],
  'SUPPLY-004': [{ kind: 'economy', event: 'chest-discount', value: 3 }],
  'SUPPLY-005': [{ kind: 'economy', event: 'chest-value', value: 5 }],
  'SUPPLY-006': [{ kind: 'economy', event: 'victory-gold', value: 10 }],
  'SUPPLY-007': [{ kind: 'economy', event: 'recruit-discount', value: 5 }],
  'SUPPLY-008': [{ kind: 'economy', event: 'between-battle-gold', value: 5 }],
}
