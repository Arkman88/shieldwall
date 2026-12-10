import { talentRewardRoll } from './talentRewardRoll'

type RoundTalentGoldInput = { amount: number; rewardId: string }

// Integer wallets retain the expected value of small percentage rewards.
export const roundTalentGold = ({ amount, rewardId }: RoundTalentGoldInput): number => {
  const whole = Math.floor(amount)
  const fraction = amount - whole

  return whole + (fraction > 0 && talentRewardRoll(`${rewardId}:round`) < fraction ? 1 : 0)
}
