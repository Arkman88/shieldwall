import { type UnitState } from '../../entities/units/unitState'
import { type SpatialIndex } from '../../core/simulationContext'
import { spatialKey } from './spatialKey'

export const buildSpatialIndex = (source: UnitState[], cellSize: number): SpatialIndex => {
  const index: SpatialIndex = new Map()

  for (const u of source) {
    if (u.alive) {
      const k = spatialKey(u.x, u.z, cellSize)
      const bucket = index.get(k)

      if (bucket) {
        bucket.push(u)
      } else {
        index.set(k, [u])
      }
    }
  }
  return index
}
