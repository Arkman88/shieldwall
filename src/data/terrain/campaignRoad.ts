import { battlefieldMaps } from './battlefieldMaps'

// A single immutable surface connects the six authored roads at their flat edges.
const maps = Object.values(battlefieldMaps)
const first = maps[0]!
const columns = maps.reduce((sum, map) => sum + map.heightMap.columns - 1, 1)
const heights = Array.from({ length: first.heightMap.rows }, (_, row) => maps.flatMap((map, index) => map.heightMap.heights.slice(row * map.heightMap.columns + Number(index > 0), (row + 1) * map.heightMap.columns))).flat()

export const campaignRoad = { ...first.heightMap, columns, heights }
export const campaignRoadOrigins = Object.fromEntries(maps.map((map, index) => [map.id, index * (first.heightMap.columns - 1) * first.heightMap.spacingX]))
