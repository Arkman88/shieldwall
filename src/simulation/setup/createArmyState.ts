import { createFormationOffset } from '../formation/createFormationOffset'
import { createUnitState } from '../entities/units/createUnitState'
import { type GroupState } from '../entities/groups/groupState'
import { createPreparedArmyState } from './createPreparedArmyState'
import { type SimulationSetupResult } from './armySetup'
import { type Side } from '../entities/units/unitTypes'
import { type SimulationContext } from '../core/simulationContext'

export const createArmyState = (context: SimulationContext, side: Side, count: number, result: SimulationSetupResult = { units: [], groups: [] }): void => {
  if (context.config.armySetup.mode === 'prepared') {
    createPreparedArmyState(context, side, result)
  } else {
    const { kinds, columns, blueOrigin, redOrigin, columnSpacing, rowSpacing } = context.config.armySetup
    const rows = Math.ceil(count / columns)
    const dir = side === 'blue' ? 1 : -1
    const origin = side === 'blue' ? blueOrigin : redOrigin

    // Preserve column-major insertion and five technical groups per side.
    for (let col = 0; col < columns; col++) {
      const groupId = context.nextGroupId++
      const anchorX = origin + dir * (col * columnSpacing)
      const group: GroupState = { id: groupId, side, anchor: { x: anchorX, z: 0 }, pos: { x: anchorX, y: 0, z: 0 }, size: { x: 1, y: 1, z: 1 }, memberIds: [], engaged: false, contactRatio: 0, combatUntil: 0 }

      context.battleGroups.push(group)
      for (let row = 0; row < rows; row++) {
        const i = row * columns + col

        if (i < count) {
          const offset = createFormationOffset(row, rows, rowSpacing)
          const kind = kinds[i % kinds.length]!
          const unit = createUnitState({ id: context.nextId++, side, kind, x: anchorX + offset.x, z: offset.z, groupId, formationOffset: offset, definition: context.config.unitDefinitions[kind]! })

          context.units.push(unit)
          group.memberIds.push(unit.id)
        }
      }
    }
  }
}
