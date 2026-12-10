export type UnitVisualDefinition = {
  factionStyle?: 'rus' | 'horde'
  weapon?: 'blade' | 'polearm' | 'axe' | 'mace' | 'bow' | 'staff'
  color: number
  mounted?: boolean
  radius: number
  scale?: number
  heightOffset?: number
  model?: 'procedural'
}
