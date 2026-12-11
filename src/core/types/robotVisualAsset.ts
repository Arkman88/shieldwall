import { type UnitSpriteDefinition } from './unitSpriteDefinition'

// A ready asset owns all six required animation states. Pending art never triggers a network load.
export type RobotSpriteDefinition = UnitSpriteDefinition & {
  block: number
  death: { frames: readonly number[]; frameSeconds: number }
  groundAnchor: number
}

export type RobotVisualAsset = {
  scale?: number
  corporationId: string
  silhouette: string
  equipment: string
} & (
  { status: 'awaiting-art' }
  | { status: 'partial'; sprite: UnitSpriteDefinition & { groundAnchor: number }; missingAnimations: readonly ('block' | 'death')[] }
  | { status: 'ready'; sprite: RobotSpriteDefinition }
)
