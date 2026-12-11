import { type BehaviorDefinition } from '../behavior/behaviorDefinition'
import { type HeightMap } from '../world/terrain/heightMap'
import { type ArmySetup } from '../setup/armySetup'
import { type UnitDefinition } from '../definitions/unitDefinition'
import { type GroupState } from '../entities/groups/groupState'
import { type UnitState } from '../entities/units/unitState'
import { type Kind, type Side } from '../entities/units/unitTypes'

// Configuration invariant: every spawned kind has both a unit and behavior definition.
// Catalog lookups rely on this invariant, preserving the existing branch-free execution.
export type SimulationConfig = {
  heightMap?: HeightMap
  behaviorDefinitions: Readonly<Record<Kind, BehaviorDefinition>>
  armySetup: ArmySetup
  armySize: number
  hexSize: number
  fixedStep: number
  arena: { x: number; z: number }
  spatialCellSize: number
  separationCellSize: number
  unitDefinitions: Record<Kind, UnitDefinition>
}

export type SpatialIndex = Map<string, UnitState[]>

export type SimulationContext = {
  randomState?: number
  maximumUnitRadius?: number
  config: SimulationConfig
  units: UnitState[]
  unitById: Map<number, UnitState>
  battleGroups: GroupState[]
  nextId: number
  nextGroupId: number
  elapsed: number
  finished: boolean
  winner: Side | null
  tacticalSpatialIndex: SpatialIndex
  occupancyCosts: Map<string, number>
}
