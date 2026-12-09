import { type UnitState } from '../entities/units/unitState'

export const createFormationOffset = (row: number, rows: number, rowSpacing: number): UnitState['formationOffset'] => ({
  x: 0,
  z: (row - (rows - 1) / 2) * rowSpacing
})
