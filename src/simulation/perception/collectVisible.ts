import { resolveUnitDefinition } from '../definitions/resolveUnitDefinition'
import { type UnitState } from '../entities/units/unitState'
import { type SimulationContext } from '../core/simulationContext'
import { hexDistance, key, worldToAxial } from '../world/hex/hex'
import { querySpatial } from '../world/spatial/querySpatial'

export type PerceptionResult = {
  enemies: UnitState[]
  allies: UnitState[]
  visibleHexes: ReadonlySet<string>
}

export const collectVisible = (
  context: SimulationContext,
  { id, kind, x, z, side, visibleHexes, definition }: UnitState
): PerceptionResult => {
  const { config, tacticalSpatialIndex } = context
  const { hexSize, spatialCellSize, unitDefinitions } = config
  const def = resolveUnitDefinition({ kind, definition }, unitDefinitions)
  const center = worldToAxial(x, z, config)
  const radius = Math.ceil(def.vision / (hexSize * 1.5))
  const enemies: UnitState[] = []
  const allies: UnitState[] = []

  visibleHexes.clear()
  for (let dq = -radius; dq <= radius; dq++) {
    for (let dr = -radius; dr <= radius; dr++) {
      const h = { q: center.q + dq, r: center.r + dr }

      if (hexDistance(center, h) * hexSize * 1.5 <= def.vision + hexSize) {
        visibleHexes.add(key(h))
      }
    }
  }
  // Candidates retain spatial traversal order; visibility is hex-based, without line-of-sight.
  for (const other of querySpatial(context, tacticalSpatialIndex, x, z, def.vision + spatialCellSize)) {
    if (other.alive && other.id !== id) {
      const h = worldToAxial(other.x, other.z, config)

      if (visibleHexes.has(key(h))) {
        (other.side === side ? allies : enemies).push(other)
      }
    }
  }
  return { enemies, allies, visibleHexes }
}
