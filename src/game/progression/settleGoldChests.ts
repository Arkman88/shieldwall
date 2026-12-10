import { grantProgressionChest } from './grantProgressionChest'
import { getGoldChestThreshold } from './getGoldChestThreshold'
import { settleReward } from './settleReward'
import { type PlayerSave } from './progressionTypes'
import { type FactionId } from '../army/armyTypes'

type SettleGoldChestsInput = { save: PlayerSave; factionId: FactionId }

// Converts every completed gold threshold in one synchronous command, carrying the remainder forward.
export const settleGoldChests = ({ save, factionId }: SettleGoldChestsInput): void => {
  const progress = save.factions[factionId]

  if (progress !== null) {
    let threshold = getGoldChestThreshold({ factionId, progress })

    while (progress.wallet.gold >= threshold) {
      const id = `gold-chest:${factionId}:${progress.purchasedChests}`

      settleReward({ progress, transaction: { id, gold: -threshold, xp: 0, reason: 'Сундук за накопленное золото' } })
      grantProgressionChest({ save, factionId, price: threshold })
      progress.purchasedChests++
      threshold = getGoldChestThreshold({ factionId, progress })
    }
  }
}
