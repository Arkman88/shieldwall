import { type battlefieldMaps } from '../../data/terrain/battlefieldMaps'

export type TerrainDefinition = { mapId: keyof typeof battlefieldMaps; section?: number }
