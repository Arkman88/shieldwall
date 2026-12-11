import { createChestOffer } from './createChestOffer'
import { type FactionId } from '../army/armyTypes'
import { type RewardCard, type ChestOffer } from './progressionTypes'

type ChestCardsInput = { factionId: FactionId; seed: number; level: number; chestId: string; extraChoices?: number; recruitBonusPercent?: number; offer?: ChestOffer }

// Isolated LCG stream; never consumes Simulation RNG. Weights apply per catalog entry.
export const generateChestCards = ({ factionId, seed, level, chestId, extraChoices = 0, recruitBonusPercent = 0, offer }: ChestCardsInput): RewardCard[] => {
  const { entries, cardCount, uniqueClasses = false } = offer ?? createChestOffer({ factionId, level, extraChoices, recruitBonusPercent })
  const cards: RewardCard[] = []
  let state = seed >>> 0

  for (let index = 0; index < cardCount; index++) {
    const available = uniqueClasses ? entries.filter(({ classId, chance }) => chance > 0 && cards.every(card => card.classId !== classId)) : entries
    const total = uniqueClasses ? available.reduce((sum, { chance }) => sum + chance, 0) : 1
    let selected = available.length - 1
    let cumulative = 0

    if (available.length > 0 && total > 0) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0
      for (let entry = 0; entry < available.length; entry++) {
        cumulative += available[entry]!.chance
        if (state / 4294967296 * total < cumulative) {
          selected = entry
          break
        }
      }
      const { classId, rarity, count } = available[selected]!

      cards.push({ id: `${chestId}:card:${index}`, kind: 'recruit', classId, rarity, count })
    }
  }
  return cards
}
