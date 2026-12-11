import { type RobotSpriteDefinition } from '../../core/types/robotVisualAsset'
import { type UnitSpriteModel } from './unitSpriteDefinitions'

export type UnitVisualDefinition = {
  factionStyle?: 'rus' | 'horde'
  weapon?: 'blade' | 'polearm' | 'axe' | 'mace' | 'bow' | 'staff'
  robotSprite?: RobotSpriteDefinition
  color: number
  mounted?: boolean
  radius: number
  scale?: number
  heightOffset?: number
  model?: 'procedural' | UnitSpriteModel
}
