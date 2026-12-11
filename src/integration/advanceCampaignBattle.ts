import { type ProgressionGame } from '../game/progression/createProgressionGame'
import { type BattleResult, type PrepareBattleInput } from '../game/battles/battleTypes'

type AdvanceCampaignBattleInput = { game: ProgressionGame; result: BattleResult }
export type CampaignBattleAdvance =
  | { kind: 'next-battle'; input: PrepareBattleInput }
  | { kind: 'campaign-completed' | 'defeat' | 'ignored' }

// Continue across wave, mission and chapter boundaries; stop on defeat or final victory.
export const advanceCampaignBattle = ({ game, result }: AdvanceCampaignBattleInput): CampaignBattleAdvance => {
  if (game.save.activeAttempt?.battleId === result.battleId) {
    const progress = game.progress()

    game.finish(result)

    if (result.winner === 'blue' && result.reason === 'elimination') {
      if (progress.campaignStatus === 'completed') {
        return { kind: 'campaign-completed' }
      }
      return { kind: 'next-battle', input: game.prepare() }
    }
    return { kind: 'defeat' }
  }
  return { kind: 'ignored' }
}
