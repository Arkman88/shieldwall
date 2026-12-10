import { resolveUnitDefinition } from '../definitions/resolveUnitDefinition'
import { type SimulationContext } from '../core/simulationContext'
import { buildSpatialIndex } from '../world/spatial/buildSpatialIndex'
import { querySpatial } from '../world/spatial/querySpatial'
import { clamp } from '../../core/math/clamp'

export const separate = (context: SimulationContext): void => {
  const alive = context.units.filter(u => u.alive)

  for (let pass = 0; pass < 4; pass++) {
    const index = buildSpatialIndex(alive, context.config.separationCellSize)

    for (const a of alive) {
      const candidates = querySpatial(context, index, a.x, a.z, context.config.separationCellSize * 1.5, context.config.separationCellSize)

      for (const b of candidates) {
        if (b.id > a.id) {
          let dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz)
          const min = resolveUnitDefinition(a, context.config.unitDefinitions).radius + resolveUnitDefinition(b, context.config.unitDefinitions).radius

          if ((d >= min) === false) {
            if (d < .001) {
              dx = .01
              d = .01
            }
            const overlap = Math.min((min - d) * .35, .07), nx = dx / d, nz = dz / d

            a.x -= nx * overlap
            a.z -= nz * overlap
            b.x += nx * overlap
            b.z += nz * overlap
          }
        }
      }
    }
  }
  for (const u of alive) {
    const r = resolveUnitDefinition(u, context.config.unitDefinitions).radius

    u.x = clamp(u.x, -context.config.arena.x + r, context.config.arena.x - r)
    u.z = clamp(u.z, -context.config.arena.z + r, context.config.arena.z - r)
  }
}
