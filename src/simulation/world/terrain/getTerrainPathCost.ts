import { axialToWorld, type Hex } from '../hex/hex'
import { type WorldConfiguration } from '../worldConfiguration'
import { getTerrainHeight } from './getTerrainHeight'
import { terrainConfig } from './terrainConfig'

export const getTerrainPathCost = ({ heightMap, hexSize, arena }: WorldConfiguration, start: Hex, end: Hex): number => {
  if (heightMap !== undefined) {
    const from = axialToWorld(start, { hexSize, arena })
    const to = axialToWorld(end, { hexSize, arena })
    const distance = Math.hypot(to.x - from.x, to.z - from.z)
    const rise = Math.abs(getTerrainHeight(heightMap, to.x, to.z) - getTerrainHeight(heightMap, from.x, from.z))

    return distance > 0 ? terrainConfig.slopePathCost * rise / distance : 0
  }
  return 0
}
