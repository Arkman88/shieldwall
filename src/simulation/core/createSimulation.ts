import { type SimulationSetupResult } from '../setup/armySetup'
import { resetSimulation } from './resetSimulation'
import { type SimulationConfig, type SimulationContext } from './simulationContext'

export const createSimulation = (config: SimulationConfig, options?: { onSetup?: (result: SimulationSetupResult) => void }): SimulationContext => {
  const context: SimulationContext = {
    config,
    units: [],
    unitById: new Map(),
    battleGroups: [],
    nextId: 1,
    nextGroupId: 1,
    elapsed: 0,
    finished: false,
    winner: null,
    tacticalSpatialIndex: new Map(),
    occupancyCosts: new Map()
  }

  const result = resetSimulation(context, config)

  options?.onSetup?.(result)
  return context
}
