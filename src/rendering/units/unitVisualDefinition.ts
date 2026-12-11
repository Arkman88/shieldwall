import { type UnitSpriteDefinition } from '../../core/types/unitSpriteDefinition'

export type UnitVisualDefinition = {
  factionStyle?: 'rus' | 'horde'
  weapon?: 'blade' | 'polearm' | 'axe' | 'mace' | 'bow' | 'staff'
  sprite?: UnitSpriteDefinition
  color: number
  mounted?: boolean
  radius: number
  scale?: number
  heightOffset?: number
}
