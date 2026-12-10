import { type ClassId, type FactionId } from '../army/armyTypes'
import { type UnitDefinition } from '../../simulation/definitions/unitDefinition'

export const progressionConfig = {
  status: 'playtest', source: 'Progression specification; docs/GAME_MECHANICS.md HERO/ECO/REC/START',
  startingChests: 3, chestBasePrice: 20, chestPriceIncrease: 10, cards: 3,
  xpBase: 30, xpPerLevel: 20, killGold: 10, killXp: 15, victoryGold: 15,
  firstVictoryGold: 30, campaignGold: 60, campaignXp: 60, campaignChests: 1,
  encountersPerCampaign: 3,
  encounterClasses: [['spearman'], ['spearman', 'archer'], ['spearman', 'axeman', 'archer']] as readonly (readonly ClassId[])[],
  enemyBaseCount: 2, enemyCampaignGrowth: 1, enemyEncounterGrowth: 1,
  arena: { x: 52, z: 25 },
  formation: { originX: -17, rowDepth: 9, lanes: 5, laneSpacing: 7, gapMeters: .3 },
  rarityWeights: { common: 50, uncommon: 30, rare: 14, epic: 5, legendary: 1 },
  recruitCounts: { common: 4, uncommon: 3, rare: 2, epic: 1, legendary: 1 },
  levelRarityBonus: .03,
} as const

export const progressionUnitStatsSource = { status: 'playtest', source: 'User specification sections 8–11, 19; provisional per-faction class values' } as const

// Each row has the same explicit playtest provenance; catalogs remain unmapped, never approved here.
export const progressionUnitStats: Record<FactionId, Partial<Record<ClassId, Partial<UnitDefinition>>>> = {
  rus: {
    swordsman: { strength: 12, agility: 9, luck: 5, blockChance: .15, blockReduction: .35 },
    spearman: { strength: 9, agility: 10, luck: 4 },
    pikeman: { strength: 13, agility: 7, luck: 4 },
    axeman: { strength: 15, agility: 8, luck: 5 },
    archer: { strength: 7, agility: 14, luck: 6 },
    'light-cavalry': { strength: 12, agility: 13, luck: 5 },
    'heavy-cavalry': { strength: 17, agility: 6, luck: 5, blockChance: .12, blockReduction: .4 },
    mage: { strength: 3, agility: 7, luck: 10, reflectionChance: .08, reflectionRatio: .15 },
    priest: { strength: 4, agility: 8, luck: 9, reflectionChance: .12, reflectionRatio: .2 },
    healer: { strength: 3, agility: 8, luck: 7 },
  },
  'mongol-horde': {
    spearman: { strength: 8, agility: 12, luck: 4 },
    axeman: { strength: 14, agility: 10, luck: 5 },
    maceman: { strength: 14, agility: 8, luck: 6, blockChance: .08, blockReduction: .25 },
    archer: { strength: 7, agility: 15, luck: 6 },
    thrower: { strength: 11, agility: 12, luck: 5 },
    'light-cavalry': { strength: 11, agility: 16, luck: 6 },
    'heavy-cavalry': { strength: 16, agility: 8, luck: 5, blockChance: .1, blockReduction: .35 },
    'horse-archer': { strength: 9, agility: 17, luck: 7 },
    mage: { strength: 3, agility: 8, luck: 10, reflectionChance: .08, reflectionRatio: .15 },
    healer: { strength: 3, agility: 9, luck: 7 },
  },
}
export const progressionStatDefaults = { strength: 0, agility: 0, luck: 0, accuracyBonus: 0, evasionBonus: 0, hitChanceBonus: 0, hitChancePenalty: 0, evasionChance: 0, blockChance: 0, blockReduction: 0, reflectionChance: 0, reflectionRatio: 0, armorPenetration: 0, magicPenetration: 0, pushResistance: 0 }
