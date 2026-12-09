import { type UnitState } from '../../entities/units/unitState'
import { type SimulationContext, type SpatialIndex } from '../../core/simulationContext'

export const querySpatial = (
  { config: { spatialCellSize } }: SimulationContext,
  index: SpatialIndex,
  x: number,
  z: number,
  radius: number,
  cellSize = spatialCellSize
): UnitState[] => {
  const minX = Math.floor((x - radius) / cellSize), maxX = Math.floor((x + radius) / cellSize)
  const minZ = Math.floor((z - radius) / cellSize), maxZ = Math.floor((z + radius) / cellSize)
  const found: UnitState[] = []
  const seen = new Set<number>()

  // Preserve rectangular bucket traversal and first occurrence by id; no circle filter.
  for (let cx = minX; cx <= maxX; cx++) {
    for (let cz = minZ; cz <= maxZ; cz++) {
      for (const u of index.get(`${cx},${cz}`) ?? []) {
        if (seen.has(u.id) === false) {
          seen.add(u.id)
          found.push(u)
        }
      }
    }
  }
  return found
}
