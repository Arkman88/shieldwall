import { type GroupState } from '../../entities/groups/groupState'

export const groupBoundsNear = (a: GroupState, b: GroupState, padding: number): boolean => (
  Math.abs(a.pos.x - b.pos.x) <= (a.size.x + b.size.x) / 2 + padding &&
  Math.abs(a.pos.z - b.pos.z) <= (a.size.z + b.size.z) / 2 + padding
)
