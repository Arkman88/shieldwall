import { type UnitDefinition } from './definitions/unitDefinition'
import { type GroupState } from './entities/groups/groupState'
import { type UnitState } from './entities/units/unitState'
import { type Kind, type Side } from './entities/units/unitTypes'

export type SimulationConfig = {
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
