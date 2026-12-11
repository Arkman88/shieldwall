import { usesArmyRules } from '../rules/usesArmyRules'
import { cloneArmySetup } from '../setup/cloneArmySetup'
import { validatePreparedSetup } from '../setup/validatePreparedSetup'
import { type SimulationSetupResult } from '../setup/armySetup'
import { updateGroupBounds } from '../formation/updateGroupBounds'
import { type SimulationConfig, type SimulationContext } from './simulationContext'
import { createArmyState } from '../setup/createArmyState'
import { buildSpatialIndex } from '../world/spatial/buildSpatialIndex'

export const resetSimulation = (context: SimulationContext, { behaviorDefinitions, armySetup, armySize, hexSize, fixedStep, arena: { x, z }, spatialCellSize, separationCellSize, unitDefinitions, heightMap }: SimulationConfig): SimulationSetupResult => {
  const result: SimulationSetupResult = { units: [], groups: [] }
  const definitions = { ...unitDefinitions }
  const behaviors = { ...behaviorDefinitions }

  validatePreparedSetup({ armySetup, behaviorDefinitions, armySize, hexSize, fixedStep, arena: { x, z }, spatialCellSize, separationCellSize, unitDefinitions })
  for (const kind of Object.keys(definitions) as (keyof typeof definitions)[]) {
    definitions[kind] = { ...unitDefinitions[kind]! }
  }
  for (const kind of Object.keys(behaviors) as (keyof typeof behaviors)[]) {
    behaviors[kind] = { ...behaviorDefinitions[kind]!, rules: [...behaviorDefinitions[kind]!.rules] }
  }
  context.config = { behaviorDefinitions: behaviors, armySetup: cloneArmySetup(armySetup), armySize, hexSize, fixedStep, arena: { x, z }, spatialCellSize, separationCellSize, unitDefinitions: definitions, ...(heightMap === undefined ? {} : { heightMap: { ...heightMap, heights: [...heightMap.heights] } }) }
  context.units = []
  context.battleGroups = []
  context.nextId = 1
  context.nextGroupId = 1
  context.elapsed = 0
  context.finished = false
  context.winner = null
  if (armySetup.mode === undefined || armySetup.mode === 'legacy') {
    delete context.randomState
    delete context.maximumUnitRadius
  }
  // Legacy occupancy survives reset and is rebuilt by the first tactical tick.
  createArmyState(context, 'blue', armySize, result)
  createArmyState(context, 'red', armySize, result)
  context.unitById = new Map(context.units.map(u => [u.id, u]))
  context.tacticalSpatialIndex = buildSpatialIndex(context.units, spatialCellSize)
  if (armySetup.mode === 'prepared') {
    if (usesArmyRules(armySetup.ruleset)) {
      context.randomState = armySetup.seed! >>> 0
      context.maximumUnitRadius = context.units.reduce((maximum, unit) => Math.max(maximum, unit.definition!.radius), 0)
    } else {
      delete context.randomState
      delete context.maximumUnitRadius
    }
    context.occupancyCosts = new Map()
    for (const group of context.battleGroups) {
      updateGroupBounds(group, context.units.filter(unit => unit.groupId === group.id))
    }
  }
  return result
}
