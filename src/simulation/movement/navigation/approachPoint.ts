import { resolveUnitDefinition } from '../../definitions/resolveUnitDefinition'
import { type UnitState } from '../../entities/units/unitState'
import { type SimulationContext } from '../../core/simulationContext'
import { querySpatial } from '../../world/spatial/querySpatial'

export const approachPoint = (context: SimulationContext, u: UnitState, target: UnitState): Pick<UnitState, 'x' | 'z'> => {
  const dx = target.x - u.x, dz = target.z - u.z, d = Math.hypot(dx, dz) || 1
  const nx = dx / d, nz = dz / d
  const tangent = { x: -nz, z: nx }
  const same = querySpatial(context, context.tacticalSpatialIndex, target.x, target.z, 3.5)
    .filter(v => v.alive && v.side === u.side && v.targetId === target.id).sort((a, b) => a.id - b.id)
  const index = Math.max(0, same.findIndex(v => v.id === u.id))
  const offset = ([-1, 0, 1][index % 3] ?? 0) * (resolveUnitDefinition(target, context.config.unitDefinitions).radius + resolveUnitDefinition(u, context.config.unitDefinitions).radius * .85)
  const reach = Math.max(resolveUnitDefinition(u, context.config.unitDefinitions).range * .82, resolveUnitDefinition(u, context.config.unitDefinitions).radius + resolveUnitDefinition(target, context.config.unitDefinitions).radius + .12)

  if (u.contactPush !== undefined && u.knocked.has(target.id) === false) {
    // Request contact; swept movement stops at the live body's boundary before the next contact pass.
    return { x: target.x, z: target.z }
  }
  return { x: target.x - nx * reach + tangent.x * offset, z: target.z - nz * reach + tangent.z * offset }
}
