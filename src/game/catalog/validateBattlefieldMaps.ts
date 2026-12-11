import { battlefieldMaps } from '../../data/terrain/battlefieldMaps'

export const validateBattlefieldMaps = (): void => {
  const reference = battlefieldMaps['border-road'].heightMap

  for (const [id, map] of Object.entries(battlefieldMaps)) {
    const { heightMap: { columns, rows, originX, originZ, spacingX, spacingZ, heights }, arena, route } = map
    const valid = map.id === id && Number.isSafeInteger(map.version) && map.version > 0 && map.name.length > 0
      && Number.isSafeInteger(columns) && columns > 1 && Number.isSafeInteger(rows) && rows > 1
      && columns === reference.columns && rows === reference.rows && spacingX === reference.spacingX && spacingZ === reference.spacingZ && originX === reference.originX && originZ === reference.originZ
      && Number.isFinite(originX) && Number.isFinite(originZ) && Number.isFinite(spacingX) && spacingX > 0 && Number.isFinite(spacingZ) && spacingZ > 0
      && Number.isFinite(arena.x) && arena.x > 0 && Number.isFinite(arena.z) && arena.z > 0
      && heights.length === columns * rows && heights.every(Number.isFinite)
      && Number.isSafeInteger(route.sections) && route.sections > 0 && Number.isFinite(route.stepMeters) && route.stepMeters > 0
      && originX + (columns - 1) * spacingX >= arena.x + 2 + (route.sections - 1) * route.stepMeters
      && originX < -arena.x && originZ < -arena.z
      && originX + (columns - 1) * spacingX > arena.x && originZ + (rows - 1) * spacingZ > arena.z

    if (valid === false) {
      throw new Error(`invalid-battlefield-map:${id}`)
    }
  }
}
