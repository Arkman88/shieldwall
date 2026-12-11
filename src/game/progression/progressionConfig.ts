import { armyProgressionRules } from '../../simulation/rules/armyProgressionRules'

export const progressionConfig = {
  status: 'playtest', source: 'Progression specification; docs/GAME_MECHANICS.md HERO/ECO/REC/START',
  startingChests: 3, chestBasePrice: 20, chestPriceIncrease: 10, cards: 3,
  // Victory rewards fund reinforcements; individual kills should not snowball into an army every wave.
  xpBase: 30, xpPerLevel: 20, killGold: 4, killXp: 5,
  formation: { originX: -14, rowDepth: 12, lanes: 3, laneSpacing: 12, gapMeters: armyProgressionRules.allyGapMeters },
  enemyCountRatio: .5,
  enemyLaneSpacingMultiplier: 1.6,
  rarityWeights: { common: 50, uncommon: 30, rare: 14, epic: 5, legendary: 1 },
  recruitCounts: { common: 2, uncommon: 2, rare: 1, epic: 1, legendary: 1 },
  levelRarityBonus: .03,
} as const

export const progressionUnitStatsSource = { status: 'playtest', source: 'User specification sections 8–11, 19; provisional per-faction class values' } as const

// Each row has the same explicit playtest provenance; catalogs remain unmapped, never approved here.
export const progressionStatDefaults = { protectiveEffectBonus: 0, spellPowerBonus: 0, spellDurationBonus: 0, spellDebuffChance: 0, spellResistance: 0, firstDebuffDurationBonus: 0, blessingPowerBonus: 0, blessingDurationBonus: 0, blessingResistanceBonus: 0, blessingGuardBonus: 0, lowHealthHealingBonus: 0, emergencyGuardBonus: 0,  counterattackBonus: 0, firstPushBonus: 0, movingChargeBonus: 0, pushHasteBonus: 0, firstMountedContactBonus: 0, pushStrengthDamage: 0, blockGuardBonus: 0, blockPushChance: 0, mountedContactBonus: 0, pushArmorBonus: 0, highArmorBonus: 0, procChanceBonus: 0, luckyHasteBonus: 0,  armorBreakChance: 0, slowChance: 0, magicSurgeChance: 0, weakenedArmorBonus: 0, afterArmorBreakBonus: 0, criticalExecuteBonus: 0, criticalDeepExecuteBonus: 0, criticalArmorIgnore: 0, repeatTargetCriticalBonus: 0, thirdHitAccuracy: 0, movingTargetAccuracy: 0, armoredCriticalChance: 0, pierceChance: 0, pierceArmorBreak: 0, luckyGuardChance: 0, criticalAvoidChance: 0, deathSaveChance: 0,  firstAttackBonus: 0, fifthAttackBonus: 0, executeBonus: 0, armoredTargetBonus: 0, magicProtectedTargetBonus: 0, blockNextAttackBonus: 0, armorPenetrationRatio: 0, magicPenetrationRatio: 0, strength: 0, agility: 0, luck: 0, accuracyBonus: 0, evasionBonus: 0, hitChanceBonus: 0, hitChancePenalty: 0, evasionChance: 0, blockChance: 0, blockReduction: 0, reflectionChance: 0, reflectionRatio: 0, armorPenetration: 0, magicPenetration: 0, pushResistance: 0 }
