import { type UnitState } from '../../entities/units/unitState'
import { type SimulationContext } from '../../simulationContext'

export const canFollowLastKnown = ({ elapsed }: SimulationContext, unit: UnitState, groupCombatActive: boolean): unit is UnitState & { lastKnownTarget: NonNullable<UnitState['lastKnownTarget']> } => (
  groupCombatActive && unit.lastKnownTarget !== null && unit.lastKnownTarget.side !== unit.side &&
  elapsed - unit.lastKnownAt <= 2.5 && Math.hypot(unit.lastKnownTarget.x - unit.x, unit.lastKnownTarget.z - unit.z) > .9
)
