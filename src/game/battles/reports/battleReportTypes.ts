import { type Side } from '../../../simulation/entities/units/unitTypes'

export type BattleGroupReport = {
  armyId: string
  groupId: string
  className: string
  side: Side
  deployed: number
  survivors: number
  losses: number
  damage: number
  healing: number
  averageLifetimeSeconds: number
}
export type BattleReport = { durationSeconds: number; groups: BattleGroupReport[] }
