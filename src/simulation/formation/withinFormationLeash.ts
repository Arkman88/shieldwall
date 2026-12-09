import { type UnitState } from '../entities/units/unitState'

export const withinFormationLeash = ({ x, z }: UnitState, slot: UnitState['formationOffset'], leash: number): boolean => {
  const fromAnchor = Math.hypot(slot.x - x, slot.z - z)

  return fromAnchor < leash
}
