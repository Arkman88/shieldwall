import { type UnitDefinition } from '../definitions/unitDefinition'
import { type DamageOutcome } from './calculateArmyDamage'
import { armyProgressionRules } from '../rules/armyProgressionRules'

export type ProgressionOutcome = DamageOutcome & { hit: boolean; blocked: boolean; reflected: number; hitChance: number }
type ProgressionDamageInput = { attacker: UnitDefinition; defender: UnitDefinition; rolls: readonly [number, number, number, number] }

// Fixed draw order: hit, block, critical, reflection. Evasion is included once in hit chance.
export const calculateProgressionDamage = ({ attacker, defender, rolls }: ProgressionDamageInput): ProgressionOutcome => {
  const { strength = 0, agility = 0, luck = 0, accuracyBonus = 0, hitChanceBonus = 0, hitChancePenalty = 0, dmg, magicDmg = 0, armorPenetration = 0, magicPenetration = 0, critChance = armyProgressionRules.defaultCritical, critMultiplier = armyProgressionRules.defaultCriticalMultiplier } = attacker
  const { evasionChance = 0, evasionBonus = 0, blockChance = 0, blockReduction = 0, reflectionChance = 0, reflectionRatio = 0, armor = 0, magicResistance = 0 } = defender
  const { defenseScale, strengthDamage, baseHit, agilityHit, minimumHit, maximumHit, luckCritical, maximumCritical, maximumBlock, maximumBlockReduction, maximumReflection, maximumReflectionRatio } = armyProgressionRules
  const hitChance = Math.max(minimumHit, Math.min(maximumHit, baseHit + (agility - (defender.agility ?? 0)) * agilityHit + accuracyBonus + hitChanceBonus - hitChancePenalty - evasionChance - evasionBonus))
  const hit = rolls[0] < hitChance
  const blocked = hit && rolls[1] < Math.min(maximumBlock, blockChance)
  const critical = hit && rolls[2] < Math.min(maximumCritical, critChance + luck * luckCritical)
  const multiplier = (critical ? critMultiplier : 1) * (blocked ? 1 - Math.min(maximumBlockReduction, blockReduction) : 1)
  const physical = hit ? dmg * (1 + strength * strengthDamage) * multiplier * defenseScale / (defenseScale + Math.max(0, armor * (1 - Math.min(1, attacker.armorPenetrationRatio ?? 0)) - armorPenetration)) : 0
  const magical = hit ? magicDmg * multiplier * defenseScale / (defenseScale + Math.max(0, magicResistance * (1 - Math.min(1, attacker.magicPenetrationRatio ?? 0)) - magicPenetration)) : 0
  const total = physical + magical
  const reflected = hit && rolls[3] < Math.min(maximumReflection, reflectionChance) ? Math.min(maximumReflectionRatio, reflectionRatio) : 0

  return { physical, magical, total, hit, hitChance, blocked, critical, reflected }
}
