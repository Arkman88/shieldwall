import { type ObservedUnit } from '../observation/simulationView'
import { type SimulationView } from '../observation/simulationView'
import { formationSlot } from './formationSlot'

export const groupSlot = ({ battleGroups }: SimulationView, u: ObservedUnit): ObservedUnit['formationOffset'] => {
  const group = battleGroups.find(v => v.id === u.groupId)

  if (group) {
    return formationSlot(group, u)
  }
  return { x: u.x, z: u.z }
}
