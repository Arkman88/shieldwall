import { behaviorDefinitions } from '../units/behaviorDefinitions'
import { armySetup } from '../../data/armySetup'
import { unitDefinitions } from '../../data/unitDefinitions'
import { HEX_SIZE, STEP, ARENA, SPATIAL_CELL_SIZE, SEPARATION_CELL_SIZE } from '../../data/battleConfiguration'

export const defaultSimulationConfig = {
  behaviorDefinitions,
  armySetup,
  hexSize: HEX_SIZE,
  fixedStep: STEP,
  arena: ARENA,
  spatialCellSize: SPATIAL_CELL_SIZE,
  separationCellSize: SEPARATION_CELL_SIZE,
  unitDefinitions
}
