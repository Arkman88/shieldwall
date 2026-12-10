import { armyV1Rules } from '../rules/armyV1Rules'
import { type UnitDefinition } from '../definitions/unitDefinition'

export type DamageOutcome = { physical: number; magical: number; total: number; critical: boolean }
type ArmyDamageInput = { attacker: UnitDefinition; defender: UnitDefinition; roll: number }

export const calculateArmyDamage = ({ attacker: { dmg, magicDmg = 0, armorPenetration = armyV1Rules.defaultPenetration, magicPenetration = armyV1Rules.defaultPenetration, critChance = armyV1Rules.criticalChance, critMultiplier = armyV1Rules.criticalMultiplier }, defender: { armor = 0, magicResistance = 0 }, roll }: ArmyDamageInput): DamageOutcome => {
  const critical = roll < critChance
  const multiplier = critical ? critMultiplier : 1
  const physical = dmg * multiplier * armyV1Rules.defenseScale / (armyV1Rules.defenseScale + Math.max(0, armor - armorPenetration))
  const magical = magicDmg * multiplier * armyV1Rules.defenseScale / (armyV1Rules.defenseScale + Math.max(0, magicResistance - magicPenetration))

  return { physical, magical, total: physical + magical, critical }
}
