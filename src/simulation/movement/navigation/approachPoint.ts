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
  const offset = ([-1, 0, 1][index % 3] ?? 0) * (context.config.unitDefinitions[target.kind]!.radius + context.config.unitDefinitions[u.kind]!.radius * .85)
  const reach = Math.max(context.config.unitDefinitions[u.kind]!.range * .82, context.config.unitDefinitions[u.kind]!.radius + context.config.unitDefinitions[target.kind]!.radius + .12)

  return { x: target.x - nx * reach + tangent.x * offset, z: target.z - nz * reach + tangent.z * offset }
}
