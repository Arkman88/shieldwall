import { type Kind } from '../entities/units/unitTypes'
import { type UnitDefinition } from './unitDefinition'

export const unitDefinitions: Record<Kind, UnitDefinition> = {
  infantry: { hp: 150, dmg: 15, speed: 2.25, range: 1.35, rate: .9, radius: .43, vision: 10 },
  spearman: { hp: 112, dmg: 13, speed: 2.35, range: 1.95, rate: 1, radius: .42, vision: 11, push: 1.15 },
  cavalry: { hp: 180, dmg: 22, speed: 3.45, range: 1.65, rate: 1.15, radius: .58, vision: 14, push: 1.45 },
  archer: { hp: 88, dmg: 11, speed: 1.95, range: 8.2, rate: 1.35, radius: .38, vision: 15 },
  healer: { hp: 78, dmg: 2, speed: 2.2, range: 1.25, rate: 1.45, radius: .38, vision: 10, heal: 18 }
}
