import { type ReadOnly } from '../../core/types/readOnly'
import { type GroupState } from '../entities/groups/groupState'
import { type ObservedUnit } from '../observation/simulationView'

export const formationSlot = ({ anchor }: ReadOnly<GroupState>, { formationOffset }: ObservedUnit): ObservedUnit['formationOffset'] => ({
  x: anchor.x + formationOffset.x,
  z: anchor.z + formationOffset.z
})
