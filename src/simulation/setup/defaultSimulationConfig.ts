import { unitDefinitions } from '../definitions/unitDefinitions'
import { HEX_SIZE, STEP, ARENA, SPATIAL_CELL_SIZE, SEPARATION_CELL_SIZE } from './battleConfiguration'

export const defaultSimulationConfig = {
  hexSize: HEX_SIZE,
  fixedStep: STEP,
  arena: ARENA,
  spatialCellSize: SPATIAL_CELL_SIZE,
  separationCellSize: SEPARATION_CELL_SIZE,
  unitDefinitions
}
