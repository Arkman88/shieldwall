import { createFormationOffset } from '../systems/formation/createFormationOffset'
import { createUnitState } from '../entities/units/createUnitState'
import { type GroupState } from '../entities/groups/groupState'
import { type Kind, type Side } from '../entities/units/unitTypes'
import { type SimulationContext } from '../simulationContext'

export const createArmyState = (context: SimulationContext, side: Side, count: number): void => {
  const kinds: Kind[] = ['spearman','infantry','infantry','spearman','infantry','cavalry','archer','infantry','spearman','infantry','archer','healer','infantry','cavalry','infantry','archer','infantry','spearman','healer','infantry']
  const rows = Math.ceil(count / 5)
  const dir = side === 'blue' ? 1 : -1
  const origin = side === 'blue' ? -23 : 23

  // Preserve column-major insertion and five technical groups per side.
  for (let col = 0; col < 5; col++) {
    const groupId = context.nextGroupId++
    const anchorX = origin + dir * (col * .82)
    const group: GroupState = { id: groupId, side, anchor: { x: anchorX, z: 0 }, pos: { x: anchorX, y: 0, z: 0 }, size: { x: 1, y: 1, z: 1 }, memberIds: [], engaged: false, contactRatio: 0, combatUntil: 0 }

    context.battleGroups.push(group)
    for (let row = 0; row < rows; row++) {
      const i = row * 5 + col

      if (i < count) {
        const offset = createFormationOffset(row, rows)
        const kind = kinds[i % kinds.length]!
        const unit = createUnitState({ id: context.nextId++, side, kind, x: anchorX + offset.x, z: offset.z, groupId, formationOffset: offset, definition: context.config.unitDefinitions[kind] })

        context.units.push(unit)
        group.memberIds.push(unit.id)
      }
    }
  }
}
