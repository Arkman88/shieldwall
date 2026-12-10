import { type ProgressionGame } from '../game/progression/createProgressionGame'
import { type BattleResult, type PrepareBattleInput } from '../game/battles/battleTypes'

type AdvanceCampaignBattleInput = { game: ProgressionGame; result: BattleResult }
export type CampaignBattleAdvance =
  | { kind: 'next-battle'; input: PrepareBattleInput }
  | { kind: 'route-choice' | 'mission-completed' | 'campaign-completed' | 'defeat' | 'ignored' }

// Continue waves automatically, but leave mission boundaries for the report and campaign map.
export const advanceCampaignBattle = ({ game, result }: AdvanceCampaignBattleInput): CampaignBattleAdvance => {
  if (game.save.activeAttempt?.battleId === result.battleId) {
    const progress = game.progress()

    game.finish(result)

    if (result.winner === 'blue' && result.reason === 'elimination') {
      if (progress.campaignStatus === 'completed') {
        return { kind: 'campaign-completed' }
      }
      if (progress.battles.at(-1)?.missionCompleted === true) {
        return { kind: 'mission-completed' }
      }
      if ((progress.pendingEncounterIds?.length ?? 0) > 0) {
        return { kind: 'route-choice' }
      }
      return { kind: 'next-battle', input: game.prepare() }
    }
    return { kind: 'defeat' }
  }
  return { kind: 'ignored' }
}
