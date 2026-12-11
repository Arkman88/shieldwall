import { type UnitDefinition } from '../../simulation/definitions/unitDefinition'
import { type BattleBoss } from './bossTypes'

type ResolveBossStatsInput = { definition: UnitDefinition; boss?: BattleBoss; unitInstanceId: string }

export const resolveBossStats = ({ definition, boss, unitInstanceId }: ResolveBossStatsInput): UnitDefinition => {
  if (boss !== undefined && boss.unitInstanceId === unitInstanceId) {
    return { ...definition, radius: definition.radius * boss.visualScale }
  }
  return definition
}
