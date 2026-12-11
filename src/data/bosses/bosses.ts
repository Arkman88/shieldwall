import { type FactionId } from '../../game/army/armyTypes'
import { type BossDefinition } from '../../game/bosses/bossTypes'

// Combat chassis and abilities come from the encounter; boss identity is independent of recruitment.
export const bosses: Record<FactionId, readonly [BossDefinition, BossDefinition, BossDefinition]> = {
  nvidra: [
    { id: 'nvidra:argus', name: 'АРГУС', visualScale: 2 },
    { id: 'nvidra:prism', name: 'ПРИЗМА', visualScale: 2 },
    { id: 'nvidra:singularity', name: 'СИНГУЛЯРНОСТЬ', visualScale: 2 }
  ],
  indeks: [
    { id: 'indeks:bulldozer', name: 'БУЛЬДОЗЕР', visualScale: 2 },
    { id: 'indeks:furnace', name: 'ДОМНА', visualScale: 2 },
    { id: 'indeks:quarry', name: 'КАРЬЕР', visualScale: 2 }
  ]
}
