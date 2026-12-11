import { battlefieldMaps } from '../../data/terrain/battlefieldMaps'
import { isRecord } from '../army/isRecord'
import { type TerrainDefinition } from './terrainTypes'

export const isTerrainDefinition = (input: unknown): input is TerrainDefinition => {
  if (isRecord(input) && typeof input.mapId === 'string' && Object.hasOwn(battlefieldMaps, input.mapId)) {
    const map = battlefieldMaps[input.mapId as keyof typeof battlefieldMaps]

    return input.section === undefined || (typeof input.section === 'number' && Number.isSafeInteger(input.section) && input.section >= 0 && input.section < map.route.sections)
  }
  return false
}
