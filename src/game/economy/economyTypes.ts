export type EconomyEffect = {
  kind: 'economy'
  event: 'victory-gold' | 'elite-gold' | 'small-reward-chance' | 'small-reward-value' | 'extra-choice-chance' | 'boss-gold' | 'campaign-choice' | 'recruit-discount' | 'chest-discount' | 'chest-value' | 'between-battle-gold'
  value: number
}
