import { type GroupState } from '../../entities/groups/groupState'
import { type UnitState } from '../../entities/units/unitState'

export const updateGroupBounds = (group: GroupState, members: UnitState[]): void => {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity

  for (const u of members) {
    minX = Math.min(minX, u.x)
    maxX = Math.max(maxX, u.x)
    minZ = Math.min(minZ, u.z)
    maxZ = Math.max(maxZ, u.z)
  }
  group.pos.x = (minX + maxX) / 2
  group.pos.y = .5
  group.pos.z = (minZ + maxZ) / 2
  group.size.x = Math.max(1, maxX - minX)
  group.size.y = 1
  group.size.z = Math.max(1, maxZ - minZ)
}
