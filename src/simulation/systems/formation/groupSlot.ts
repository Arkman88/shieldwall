import { type UnitState } from '../../entities/units/unitState'
import { type SimulationContext } from '../../simulationContext'
import { formationSlot } from './formationSlot'

export const groupSlot = ({ battleGroups }: SimulationContext, u: UnitState): UnitState['formationOffset'] => {
  const group = battleGroups.find(v => v.id === u.groupId)

  if (group) {
    return formationSlot(group, u)
  }
  return { x: u.x, z: u.z }
}
