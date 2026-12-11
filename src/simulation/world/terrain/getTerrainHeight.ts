import { clamp } from '../../../core/math/clamp'
import { type HeightMap } from './heightMap'

// Match the mesh's b-c triangle diagonal exactly, including points between grid vertices.
export const getTerrainHeight = (heightMap: HeightMap | undefined, x: number, z: number): number => {
  if (heightMap !== undefined) {
    const { columns, rows, originX, originZ, spacingX, spacingZ, heights } = heightMap
    const gridX = clamp((x - originX) / spacingX, 0, columns - 1)
    const gridZ = clamp((z - originZ) / spacingZ, 0, rows - 1)
    const column = Math.min(columns - 2, Math.floor(gridX))
    const row = Math.min(rows - 2, Math.floor(gridZ))
    const tx = gridX - column
    const tz = gridZ - row
    const a = heights[row * columns + column]!
    const b = heights[row * columns + column + 1]!
    const c = heights[(row + 1) * columns + column]!
    const d = heights[(row + 1) * columns + column + 1]!

    return tx + tz <= 1 ? a + (b - a) * tx + (c - a) * tz : d + (c - d) * (1 - tx) + (b - d) * (1 - tz)
  }
  return 0
}
