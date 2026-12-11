import { defaultSimulationConfig } from '../balance/defaultSimulationConfig'
import { factions } from '../../data/factions/factions'
import { unitClasses } from '../units/unitClasses'
import { resolveEffectiveStats } from '../army/resolveEffectiveStats'
import { resolveEvolutionModifiers } from '../evolutions/resolveEvolutionModifiers'
import { resolveTalentModifiers } from '../talents/resolveTalentModifiers'
import { resolveBossStats } from '../bosses/resolveBossStats'
import { type BattleBoss } from '../bosses/bossTypes'
import { type ArmyRoster, type ArmyGroup } from '../army/armyTypes'
import { resolveProgressionBase } from './resolveProgressionBase'
import { progressionConfig } from './progressionConfig'

type FitProgressionArmyInput = { roster: ArmyRoster; arena: { x: number; z: number }; boss?: BattleBoss; learnedTalents?: readonly string[] }

// Pack group footprints in the army's own half. Commit only a complete layout; preserve membership and receipts.
export const fitProgressionArmy = ({ roster, arena, boss, learnedTalents = [] }: FitProgressionArmyInput): boolean => {
  const { gapMeters, originX } = progressionConfig.formation
  const faction = factions[roster.factionId]
  const preferredFrontDistance = Math.min(Math.abs(originX), arena.x / 2)
  const availableWidth = arena.z * 2 - gapMeters * 2
  const groups = roster.groups.map(group => {
    const members = group.memberIds.map(id => roster.units[id]!).filter(({ life }) => life === 'alive')
    const radius = members.reduce((maximum, unit) => {
      const { classId, id, individualModifiers } = unit
      const { technicalKind } = unitClasses[classId]
      const technicalStats = defaultSimulationConfig.unitDefinitions[technicalKind as keyof typeof defaultSimulationConfig.unitDefinitions]
      const definition = resolveEffectiveStats({ baseStats: resolveProgressionBase(faction.units[classId]!), factionModifiers: faction.combatModifiers, individualModifiers, evolutionModifiers: resolveEvolutionModifiers(unit), talentModifiers: [...(roster.talentModifiers ?? []), ...resolveTalentModifiers({ learnedIds: learnedTalents, classId })], technicalStats: { radius: technicalStats.radius, vision: technicalStats.vision } })
      const stats = resolveBossStats({ definition, boss, unitInstanceId: id })

      return Math.max(maximum, stats.radius)
    }, 0)
    const gap = Math.max(gapMeters, group.placement.gapMeters)
    const spacing = radius * 2 + gap
    const maximumColumns = Math.max(0, Math.floor((availableWidth - radius * 2) / spacing) + 1)

    return { group, count: members.length, radius, gap, spacing, maximumColumns }
  }).filter(({ count }) => count > 0)
  const columnLimits = [0, ...Array.from({ length: groups.reduce((maximum, { maximumColumns }) => Math.max(maximum, maximumColumns), 0) }, (_, index) => index + 1)]
  let placements: Map<string, ArmyGroup['placement']> | undefined

  for (const frontDistance of [preferredFrontDistance, gapMeters]) {
    for (const columnLimit of columnLimits) {
      if (placements === undefined) {
        const candidate = new Map<string, ArmyGroup['placement']>()
        const availableDepth = arena.x - frontDistance - gapMeters
        let frontEdge = -frontDistance
        let cursorZ = -arena.z + gapMeters
        let rowDepth = 0
        let fits = true

        for (const { group, count, radius, gap, spacing, maximumColumns } of groups) {
          const maximumRows = Math.max(1, Math.floor((availableDepth - radius * 2) / spacing) + 1)
          const preferredColumns = columnLimit === 0 ? Math.ceil(Math.sqrt(count)) : columnLimit
          const columns = Math.min(count, maximumColumns, Math.max(preferredColumns, Math.ceil(count / maximumRows)))
          const rows = columns > 0 ? Math.ceil(count / columns) : 0
          const width = (columns - 1) * spacing + radius * 2
          const depth = (rows - 1) * spacing + radius * 2

          if (cursorZ + width > arena.z - gapMeters) {
            cursorZ = -arena.z + gapMeters
            frontEdge -= rowDepth + gapMeters
            rowDepth = 0
          }
          if (columns > 0 && width <= availableWidth && frontEdge - depth >= -arena.x + gapMeters) {
            candidate.set(group.id, { columns, gapMeters: gap, anchor: { x: frontEdge - depth + radius, z: cursorZ + width / 2 } })
            cursorZ += width + gapMeters
            rowDepth = Math.max(rowDepth, depth)
          } else {
            fits = false
          }
        }
        if (fits) {
          placements = candidate
        }
      }
    }
  }
  if (placements !== undefined) {
    for (const group of roster.groups) {
      const placement = placements.get(group.id)

      if (placement !== undefined) {
        group.placement = placement
      }
    }
    roster.revision++
    roster.formationRevision++
    return true
  }
  return false
}
