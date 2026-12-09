import { type UnitState } from '../../entities/units/unitState'
import { type SimulationContext } from '../../simulationContext'
import { approachPoint } from '../movement/navigation/approachPoint'
import { behaviorDefinitions } from './behaviorDefinitions'

export const targetApproachPoint = (context: SimulationContext, unit: UnitState, target: UnitState): Pick<UnitState, 'x' | 'z'> => {
  if (behaviorDefinitions[unit.kind].targeting === 'archer') {
    const dx = unit.x - target.x, dz = unit.z - target.z, d = Math.hypot(dx, dz) || 1
    const range = Math.max(4.8, context.config.unitDefinitions[unit.kind].range * .72)

    return { x: target.x + dx / d * range, z: target.z + dz / d * range }
  }
  return approachPoint(context, unit, target)
}
