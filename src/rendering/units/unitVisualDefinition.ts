import { type UnitSpriteDefinition } from '../../core/types/unitSpriteDefinition'

export type UnitVisualDefinition = {
  sprite?: UnitSpriteDefinition
  color: number
  radius: number
  scale?: number
  heightOffset?: number
}
