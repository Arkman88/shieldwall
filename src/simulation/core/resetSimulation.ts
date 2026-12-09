import { type SimulationConfig, type SimulationContext } from './simulationContext'
import { createArmyState } from '../setup/createArmyState'
import { buildSpatialIndex } from '../world/spatial/buildSpatialIndex'

export const resetSimulation = (context: SimulationContext, { behaviorDefinitions, armySetup, armySize, hexSize, fixedStep, arena: { x, z }, spatialCellSize, separationCellSize, unitDefinitions }: SimulationConfig): void => {
  const definitions = { ...unitDefinitions }

  for (const kind of Object.keys(definitions) as (keyof typeof definitions)[]) {
    definitions[kind] = { ...unitDefinitions[kind]! }
  }
  const behaviors = { ...behaviorDefinitions }

  for (const kind of Object.keys(behaviors) as (keyof typeof behaviors)[]) {
    behaviors[kind] = { ...behaviorDefinitions[kind]!, rules: [...behaviorDefinitions[kind]!.rules] }
  }
  context.config = { behaviorDefinitions: behaviors, armySetup: { ...armySetup, kinds: [...armySetup.kinds] }, armySize, hexSize, fixedStep, arena: { x, z }, spatialCellSize, separationCellSize, unitDefinitions: definitions }
  context.units = []
  context.battleGroups = []
  context.nextId = 1
  context.nextGroupId = 1
  context.elapsed = 0
  context.finished = false
  context.winner = null
  // Legacy occupancy survives reset and is rebuilt by the first tactical tick.
  createArmyState(context, 'blue', armySize)
  createArmyState(context, 'red', armySize)
  context.unitById = new Map(context.units.map(u => [u.id, u]))
  context.tacticalSpatialIndex = buildSpatialIndex(context.units, spatialCellSize)
}
