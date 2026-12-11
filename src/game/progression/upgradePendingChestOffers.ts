import { type FactionId } from '../army/armyTypes'
import { type FactionProgress } from './progressionTypes'
import { generateChestCards } from './generateChestCards'

type UpgradePendingChestOffersInput = { factionId: FactionId; progress: FactionProgress }

// Replace duplicate choices only in unopened legacy offers; chosen cards and acquisition receipts stay immutable.
export const upgradePendingChestOffers = ({ factionId, progress }: UpgradePendingChestOffersInput): void => {
  for (const chest of progress.chests) {
    const distinctCards = new Set(chest.cards.map(({ classId }) => classId))

    if (chest.chosen === null && chest.offer.uniqueClasses !== true && distinctCards.size < chest.cards.length) {
      const availableClasses = new Set(chest.offer.entries.filter(({ chance }) => chance > 0).map(({ classId }) => classId))
      const offer = { ...chest.offer, uniqueClasses: true, cardCount: Math.min(chest.offer.cardCount, availableClasses.size) }
      const cards = generateChestCards({ factionId, seed: chest.seed, level: chest.offeredAtLevel, chestId: chest.id, offer })

      chest.offer = offer
      chest.cards = cards
    }
  }
}
