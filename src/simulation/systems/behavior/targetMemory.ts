import { type UnitState } from '../../entities/units/unitState'
import { type SimulationContext } from '../../simulationContext'

export const targetMemory = ({ elapsed }: SimulationContext, unit: UnitState, { x, z, side }: Pick<UnitState, 'x' | 'z' | 'side'>): void => {
  unit.lastKnownTarget = { x, z, side }
  unit.lastKnownAt = elapsed
}
