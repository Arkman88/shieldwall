export type UnitSpriteDefinition = {
  groundAnchor?: number
  death?: { frames: readonly number[]; frameSeconds: number }
  assetId: string
  frameFiles: readonly string[]
  size: number
  idle: number
  walk: readonly number[]
  walkFrameSeconds: number
  attack: readonly number[]
  attackFrameSeconds: number
  hit: readonly number[]
  hitFrameSeconds: number
  block?: number
  heal?: { frames: readonly number[]; frameSeconds: number }
}
