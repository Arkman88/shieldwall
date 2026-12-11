import { getTerrainHeight } from './getTerrainHeight'
import { type HeightMap } from './heightMap'
import { terrainConfig } from './terrainConfig'

// Subdivide an authored control grid without adding noise or changing its world-space bounds.
export const createHeightMap = (source: HeightMap): HeightMap => {
  const { originX, originZ } = source
  const { cellSizeMeters, maximumCellsPerAxis } = terrainConfig
  const width = (source.columns - 1) * source.spacingX
  const depth = (source.rows - 1) * source.spacingZ
  const columns = Math.min(maximumCellsPerAxis, Math.ceil(width / cellSizeMeters)) + 1
  const rows = Math.min(maximumCellsPerAxis, Math.ceil(depth / cellSizeMeters)) + 1
  const spacingX = width / (columns - 1)
  const spacingZ = depth / (rows - 1)
  const heights: number[] = []

  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      heights.push(Math.fround(getTerrainHeight(source, originX + column * spacingX, originZ + row * spacingZ)))
    }
  }
  return { columns, rows, originX, originZ, spacingX, spacingZ, heights }
}
