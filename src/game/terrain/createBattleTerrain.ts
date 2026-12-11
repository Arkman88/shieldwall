import { battlefieldMaps } from '../../data/terrain/battlefieldMaps'
import { campaignRoad, campaignRoadOrigins } from '../../data/terrain/campaignRoad'
import { type TerrainDefinition } from './terrainTypes'
import { type HeightMap } from '../../simulation/world/terrain/heightMap'

// Combat coordinates follow the camera; the shared road remains in world space.
export const createBattleTerrain = ({ mapId, section = 0 }: TerrainDefinition): HeightMap => {
  const { route } = battlefieldMaps[mapId]
  const worldOffsetX = campaignRoadOrigins[mapId]! + section * route.stepMeters

  return { ...campaignRoad, originX: campaignRoad.originX - worldOffsetX, worldOffsetX, routeMap: campaignRoad, routeId: 'campaign-road' }
}
