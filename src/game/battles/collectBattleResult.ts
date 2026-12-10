import { type SimulationContext } from '../../simulation/core/simulationContext'
import { type BattleBinding, type BattleResult } from './battleTypes'

type CollectResultInput = { context: SimulationContext; binding: BattleBinding; reason?: BattleResult['reason'] }

export const collectBattleResult = ({ context, binding, reason = 'elimination' }: CollectResultInput): BattleResult => {
  if ((context.finished && context.winner !== null) || reason === 'abandoned') {
    return {
      battleId: binding.battleId, gameDataVersion: binding.gameDataVersion, armyRevisions: structuredClone(binding.armyRevisions), winner: reason === 'abandoned' ? 'red' : context.winner!, reason,
      participants: binding.participants.map(({ armyId, unitInstanceId, runtimeId, side }) => {
        const unit = context.unitById.get(runtimeId)

        if (unit !== undefined && unit.side === side) {
          return { armyId, unitInstanceId, runtimeId, side, alive: unit.alive, hp: unit.hp, maxHp: unit.max }
        }
        throw new Error('missing-runtime-participant')
      })
    }
  }
  throw new Error('battle-not-finished')
}
