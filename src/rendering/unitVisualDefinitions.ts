import { type Kind } from '../simulation/entities/units/unitTypes'
import { type UnitVisualDefinition } from './unitVisualDefinition'

export const unitVisualDefinitions: Record<Kind, UnitVisualDefinition> = {
  infantry: { color: 0xb9c4ce },
  spearman: { color: 0x79b9e5 },
  cavalry: { color: 0xd4ad5b, mounted: true },
  archer: { color: 0x83b77b },
  healer: { color: 0x58b8a6 }
}
