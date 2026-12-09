import { type GroupState } from '../../entities/groups/groupState'
import { type UnitState } from '../../entities/units/unitState'

export const formationSlot = ({ anchor }: GroupState, { formationOffset }: UnitState): UnitState['formationOffset'] => ({
  x: anchor.x + formationOffset.x,
  z: anchor.z + formationOffset.z
})
