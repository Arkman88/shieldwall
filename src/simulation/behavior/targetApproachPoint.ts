import { resolveUnitDefinition } from '../definitions/resolveUnitDefinition'
import { type UnitState } from '../entities/units/unitState'
import { type SimulationContext } from '../core/simulationContext'
import { approachPoint } from '../movement/navigation/approachPoint'

export const targetApproachPoint = (context: SimulationContext, unit: UnitState, target: UnitState): Pick<UnitState, 'x' | 'z'> => {
  if (unit.contactPush !== undefined && unit.knocked.has(target.id) === false) {
    return approachPoint(context, unit, target)
  }
  if (context.config.behaviorDefinitions[unit.behaviorId ?? unit.kind]!.targeting === 'standoff') {
    const dx = unit.x - target.x, dz = unit.z - target.z, d = Math.hypot(dx, dz) || 1
    const range = Math.max(4.8, resolveUnitDefinition(unit, context.config.unitDefinitions).range * .72)

    return { x: target.x + dx / d * range, z: target.z + dz / d * range }
  }
  return approachPoint(context, unit, target)
}
