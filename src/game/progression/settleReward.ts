import { type FactionProgress, type Transaction } from './progressionTypes'
import { xpForLevel } from './xpForLevel'

type RewardInput = { progress: FactionProgress; transaction: Transaction }

// Wallet and hero share one idempotent synchronous settlement, including debits.
export const settleReward = ({ progress, transaction }: RewardInput): boolean => {
  const { wallet, hero } = progress
  const { id, gold, xp } = transaction
  const previous = wallet.transactions.find(entry => entry.id === id)

  if (previous !== undefined) {
    if (JSON.stringify(previous) === JSON.stringify(transaction)) {
      return false
    }
    throw new Error('reward-id-conflict')
  }
  if (Number.isSafeInteger(gold) && Number.isSafeInteger(xp) && xp >= 0 && Number.isSafeInteger(hero.xp + xp) && Number.isSafeInteger(wallet.gold + gold) && wallet.gold + gold >= 0) {
    wallet.gold += gold
    hero.xp += xp
    while (hero.xp >= xpForLevel(hero.level, progress.xpCurve)) {
      hero.xp -= xpForLevel(hero.level, progress.xpCurve)
      hero.level++
      hero.talentPoints++
      hero.levelHistory.push({ level: hero.level, rewardId: id })
    }
    wallet.transactions.push({ ...transaction })
    return true
  }
  throw new Error('invalid-reward-or-insufficient-gold')
}
