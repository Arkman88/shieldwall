import { factions } from '../../../data/factions/factions'
import { type SimulationContext } from '../../../simulation/core/simulationContext'
import { type SimulationObserver } from '../../../simulation/observation/simulationObserver'
import { type BattleBinding } from '../battleTypes'
import { type BattleBoss } from '../../bosses/bossTypes'
import { type BattleReport, type BattleGroupReport } from './battleReportTypes'

type ReportCollectorInput = { context: SimulationContext; binding: BattleBinding; boss?: BattleBoss }

// Owns lifetime counters for one battle. Observing events never changes the simulation or RNG.
export const createBattleReportCollector = ({ context, binding, boss }: ReportCollectorInput) => {
  const startedAt = context.elapsed
  const groups = new Map<number, BattleGroupReport>()
  const members = new Map<number, number[]>()
  const unitGroups = new Map<number, BattleGroupReport>()
  const deaths = new Map<number, number>()
  const observer: SimulationObserver = {
    onDamage: ({ id }, _target, { actual }) => {
      const group = unitGroups.get(id)

      if (group !== undefined) {
        group.damage += actual
      }
    },
    onDefense: ({ id }, _target, event, amount) => {
      const group = unitGroups.get(id)

      if (group !== undefined && event === 'reflection') {
        group.damage += amount
      }
    },
    onHealed: ({ id }, _target, amount) => {
      const group = unitGroups.get(id)

      if (group !== undefined) {
        group.healing += amount
      }
    },
    onKill: (_unit, { id }) => {
      if (deaths.has(id) === false) {
        deaths.set(id, context.elapsed - startedAt)
      }
    }
  }

  for (const { runtimeGroupId, armyId, groupId, side } of binding.groups) {
    groups.set(runtimeGroupId, { armyId, groupId, side, className: '', deployed: 0, survivors: 0, losses: 0, damage: 0, healing: 0, averageLifetimeSeconds: 0 })
    members.set(runtimeGroupId, [])
  }
  for (const { runtimeId, classId, factionId, unitInstanceId } of binding.participants) {
    const unit = context.unitById.get(runtimeId)
    const group = unit === undefined ? undefined : groups.get(unit.groupId)

    if (unit !== undefined && group !== undefined) {
      group.className = boss?.unitInstanceId === unitInstanceId ? boss.name : factions[factionId].units[classId]?.name ?? classId
      group.deployed++
      unitGroups.set(runtimeId, group)
      members.get(unit.groupId)?.push(runtimeId)
    }
  }
  return {
    observer,
    collect: (): BattleReport => {
      const durationSeconds = context.elapsed - startedAt

      return {
        durationSeconds,
        groups: [...groups.entries()].map(([runtimeGroupId, group]) => {
          const ids = members.get(runtimeGroupId) ?? []
          const survivors = ids.filter(id => context.unitById.get(id)?.alive === true).length
          const lifetime = ids.reduce((sum, id) => sum + (deaths.get(id) ?? durationSeconds), 0)

          return { ...group, survivors, losses: group.deployed - survivors, averageLifetimeSeconds: ids.length > 0 ? lifetime / ids.length : 0 }
        })
      }
    }
  }
}
