import { type default as corporations } from '../data/corporations/corporations.json'
import { type EconomyEffect } from './economy/economyTypes'
import { type UnitDefinition } from '../simulation/definitions/unitDefinition'
import { type AbilityDefinition } from '../simulation/abilities/abilityTypes'

export type CatalogStatModifier = { id: string; stat: keyof UnitDefinition; operation: 'add' | 'multiply'; value: number }
export type UnitClassDefinition = {
  id: string
  name: string
  role: 'melee' | 'ranged' | 'mounted-melee' | 'mounted-ranged' | 'support'
  technicalKind: string
  behaviorId: string
  visualId: string
  contactPush?: number
  abilities?: readonly AbilityDefinition[]
  requiredCapabilities: readonly string[]
}
export type FactionUnitDefinition<ClassId extends string = string> = {
  id: string
  factionId: string
  classId: ClassId
  name: string
  description?: string
  rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary'
  abilities?: readonly AbilityDefinition[]
  progressionStats?: Partial<UnitDefinition>
  baseStats: Partial<UnitDefinition>
  unresolvedStats: readonly (keyof UnitDefinition)[]
  visualId: string
  source: { document: string; section: string; row: string; ruleIds: readonly string[]; approval: 'approved' | 'proposed' | 'unmapped' }
}
export type FactionDefinition<ClassId extends string = string> = {
  corporationId?: keyof typeof corporations
  id: string
  name: string
  description: string
  units: Partial<Record<ClassId, FactionUnitDefinition<ClassId>>>
  features: readonly { id: string; description: string; modifierIds: readonly string[] }[]
  economyEffects: readonly EconomyEffect[]
  combatModifiers: readonly CatalogStatModifier[]
  modifierValuesStatus: 'unconfirmed' | 'approved'
  contentStatus: 'draft' | 'approved'
  visualId: string
}

export type EvolutionDefinition<ClassId extends string = string> = {
  id: string
  name: string
  classes: readonly ClassId[]
  modifiers: readonly CatalogStatModifier[]
  abilities: readonly AbilityDefinition[]
  visualId?: string
}
