import { getRecruitmentPool } from './getRecruitmentPool'
import { type FactionId } from '../army/armyTypes'
import { type RewardCard } from './progressionTypes'
import { progressionConfig } from './progressionConfig'

type ChestCardsInput = { factionId: FactionId; seed: number; level: number; chestId: string }

// Isolated LCG stream; never consumes Simulation RNG. Weights apply per catalog entry.
export const generateChestCards = ({ factionId, seed, level, chestId }: ChestCardsInput): RewardCard[] => {
  const entries = getRecruitmentPool({ factionId, level })
  const cards: RewardCard[] = []
  let state = seed >>> 0

  for (let index = 0; index < progressionConfig.cards; index++) {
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
    const { definition: { classId, rarity } } = entries[selected]!

    cards.push({ id: `${chestId}:card:${index}`, kind: 'recruit', classId, rarity, count: progressionConfig.recruitCounts[rarity] })
  }
  return cards
}
