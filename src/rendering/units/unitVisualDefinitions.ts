import { type Kind } from '../../simulation/entities/units/unitTypes'
import { type UnitVisualDefinition } from './unitVisualDefinition'

export const unitVisualDefinitions: Record<Kind, UnitVisualDefinition> = {
  infantry: { radius: .43, color: 0xb9c4ce },
  spearman: { radius: .42, color: 0x79b9e5 },
  cavalry: { radius: .58, color: 0xd4ad5b, mounted: true },
  archer: { radius: .38, color: 0x83b77b },
  healer: { radius: .38, color: 0x58b8a6 }
}
