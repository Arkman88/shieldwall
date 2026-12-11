export type HeightMap = {
  columns: number
  rows: number
  originX: number
  originZ: number
  spacingX: number
  spacingZ: number
  heights: readonly number[]
  textureOffsetX?: number
  textureWidth?: number
  worldOffsetX?: number
  routeMap?: HeightMap
  routeId?: string
}
