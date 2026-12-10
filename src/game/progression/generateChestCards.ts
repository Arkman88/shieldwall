import { createChestOffer } from './createChestOffer'
import { type FactionId } from '../army/armyTypes'
import { type RewardCard, type ChestOffer } from './progressionTypes'

type ChestCardsInput = { factionId: FactionId; seed: number; level: number; chestId: string; extraChoices?: number; recruitBonusPercent?: number; offer?: ChestOffer }

// Isolated LCG stream; never consumes Simulation RNG. Weights apply per catalog entry.
export const generateChestCards = ({ factionId, seed, level, chestId, extraChoices = 0, recruitBonusPercent = 0, offer }: ChestCardsInput): RewardCard[] => {
  const { entries, cardCount } = offer ?? createChestOffer({ factionId, level, extraChoices, recruitBonusPercent })
  const cards: RewardCard[] = []
  let state = seed >>> 0

  for (let index = 0; index < cardCount; index++) {
    let selected = entries.length - 1
    let cumulative = 0

    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    for (let entry = 0; entry < entries.length; entry++) {
      cumulative += entries[entry]!.chance
      if (state / 4294967296 < cumulative) {
        selected = entry
        break
      }
    }
    const { classId, rarity, count } = entries[selected]!

    cards.push({ id: `${chestId}:card:${index}`, kind: 'recruit', classId, rarity, count })
  }
  return cards
}
