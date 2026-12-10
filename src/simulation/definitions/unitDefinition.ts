export type UnitDefinition = {
  strength?: number
  agility?: number
  luck?: number
  accuracyBonus?: number
  evasionBonus?: number
  hitChanceBonus?: number
  hitChancePenalty?: number
  blockReduction?: number
  reflectionChance?: number
  reflectionRatio?: number
  hp: number
  dmg: number
  speed: number
  range: number
  // Seconds between actions, preserving the existing prototype's rate semantics.
  rate: number
  radius: number
  vision: number
  heal?: number
  magicDmg?: number
  armor?: number
  magicResistance?: number
  critChance?: number
  critMultiplier?: number
  evasionChance?: number
  blockChance?: number
  armorPenetration?: number
  magicPenetration?: number
  healRange?: number
  healRate?: number
  blessingPower?: number
  abilityCooldownSeconds?: number
  pushResistance?: number
  push?: number
}
