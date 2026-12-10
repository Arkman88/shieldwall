import { type AbilityDefinition } from '../abilities/abilityTypes'
import { type UnitDefinition } from '../definitions/unitDefinition'
import { type Side } from '../entities/units/unitTypes'
import { type Kind } from '../entities/units/unitTypes'

export type LegacyArmySetup = {
  mode?: 'legacy'
  kinds: readonly Kind[]
  columns: number
  blueOrigin: number
  redOrigin: number
  columnSpacing: number
  rowSpacing: number
}

export type PreparedUnitSetup = {
  behaviorId?: string
  abilities?: readonly AbilityDefinition[]
  spawnKey: string
  kind: Kind
  definition: UnitDefinition
  hp: number
  contactPush?: number
  formationOffset: { x: number; z: number }
}
export type PreparedGroupSetup = {
  spawnKey: string
  anchor: { x: number; z: number }
  units: readonly PreparedUnitSetup[]
}
export type PreparedArmySetup = {
  mode: 'prepared'
  ruleset: 'legacy-prototype' | 'army-v1' | 'army-progression-v1'
  seed?: number
  sides: Record<Side, { groups: readonly PreparedGroupSetup[] }>
}
export type ArmySetup = LegacyArmySetup | PreparedArmySetup
export type SimulationSetupResult = {
  units: { spawnKey: string; runtimeId: number }[]
  groups: { spawnKey: string; runtimeGroupId: number }[]
}
