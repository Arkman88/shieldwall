import { getTerrainHeight } from './getTerrainHeight'
import { type HeightMap } from './heightMap'
import { terrainConfig } from './terrainConfig'

export const getTerrainSpeedFactor = (heightMap: HeightMap | undefined, x: number, z: number): number => {
  if (heightMap !== undefined) {
    const { spacingX, spacingZ } = heightMap
    const slopeX = (getTerrainHeight(heightMap, x + spacingX, z) - getTerrainHeight(heightMap, x - spacingX, z)) / (spacingX * 2)
    const slopeZ = (getTerrainHeight(heightMap, x, z + spacingZ) - getTerrainHeight(heightMap, x, z - spacingZ)) / (spacingZ * 2)

    return Math.max(terrainConfig.minimumSpeedFactor, 1 / (1 + Math.hypot(slopeX, slopeZ) * terrainConfig.slopeSpeedPenalty))
  }
  return 1
}
