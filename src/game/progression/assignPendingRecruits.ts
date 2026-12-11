import { progressionConfig } from './progressionConfig'
import { type ArmyRoster } from '../army/armyTypes'
import { createArmyCommander } from '../army/createArmyCommander'

type AssignInput = { roster: ArmyRoster; createId: () => string; fixedGroupIds?: ReadonlySet<string> }

// Stable weighted filling; new class placement is a visible provisional layout, validated by prepareBattle.
export const assignPendingRecruits = ({ roster, createId, fixedGroupIds = new Set<string>() }: AssignInput): void => {
  const commander = createArmyCommander({ roster, createId })
  const { originX, rowDepth, lanes, laneSpacing, gapMeters } = progressionConfig.formation
  const queued = [...roster.unassignedUnitIds]

  for (const id of queued) {
    const { classId } = roster.units[id]!
    const groups = roster.groups.filter(group => group.classId === classId)
    const target = groups.sort((a, b) => a.memberIds.length / Math.max(1, a.recruitmentWeight) - b.memberIds.length / Math.max(1, b.recruitmentWeight) || a.id.localeCompare(b.id))[0]

    if (target !== undefined) {
      commander.assignRecruits(target.id, [id])
    } else {
      const index = roster.groups.length

      roster.groups.push({ id: createId(), classId, memberIds: [id], recruitmentWeight: 1, placement: { anchor: { x: originX - Math.floor(index / lanes) * rowDepth, z: (index % lanes - (lanes - 1) / 2) * laneSpacing }, columns: 4, gapMeters } })
      roster.unassignedUnitIds = roster.unassignedUnitIds.filter(unitId => unitId !== id)
      roster.revision++
      roster.formationRevision++
    }
  }
  for (const group of roster.groups) {
    const columns = Math.max(1, Math.ceil(Math.sqrt(group.memberIds.length)))

    if (fixedGroupIds.has(group.id) === false && (group.placement.columns !== columns || group.placement.gapMeters < gapMeters)) {
      group.placement.columns = columns
      group.placement.gapMeters = Math.max(group.placement.gapMeters, gapMeters)
      roster.revision++
      roster.formationRevision++
    }
  }
}
