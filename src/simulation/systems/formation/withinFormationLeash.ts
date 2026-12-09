import { type UnitState } from '../../entities/units/unitState'

export const withinFormationLeash = ({ x, z, kind }: UnitState, slot: UnitState['formationOffset']): boolean => {
  const fromAnchor = Math.hypot(slot.x - x, slot.z - z)
  const leash = kind === 'archer' ? 13 : 9.5

  return fromAnchor < leash
}
