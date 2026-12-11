import { resolveUnitDefinition } from '../definitions/resolveUnitDefinition'
import { type UnitState } from '../entities/units/unitState'
import { type SimulationContext } from '../core/simulationContext'
import { buildSpatialIndex } from '../world/spatial/buildSpatialIndex'
import { querySpatial } from '../world/spatial/querySpatial'
import { groupBoundsNear } from './groupBoundsNear'
import { updateGroupBounds } from './updateGroupBounds'
import { usesArmyRules } from '../rules/usesArmyRules'

export const updateBattleGroups = (context: SimulationContext, dt: number): void => {
  const { armySetup } = context.config
  const armyRules = armySetup.mode === 'prepared' && usesArmyRules(armySetup.ruleset)

  context.tacticalSpatialIndex = buildSpatialIndex(context.units, context.config.spatialCellSize)
  for (const group of context.battleGroups) {
    const members = group.memberIds.map(id => context.unitById.get(id)).filter((u): u is UnitState => !!u && u.alive)

    if (members.length > 0) {
      updateGroupBounds(group, members)
      const opposingGroups = context.battleGroups.filter(g => g.side !== group.side && g.memberIds.some(id => {
        const u = context.unitById.get(id)

        return !!u && u.alive
      }))

      // Bounds must be read sequentially: later groups still have their previous bounds.
      if (opposingGroups.length > 0) {
        const enemyFrontX = opposingGroups.reduce((sum, g) => sum + g.pos.x, 0) / opposingGroups.length
        const nearbyEnemyGroups = opposingGroups.filter(enemyGroup => groupBoundsNear(group, enemyGroup, 8.5))

        if (nearbyEnemyGroups.length > 0) {
          const nearbyEnemyIds = new Set(nearbyEnemyGroups.flatMap(g => g.memberIds))
          let engagedMembers = 0
          let approachReadyMembers = 0

          for (const member of members) {
            const nearby = querySpatial(context, context.tacticalSpatialIndex, member.x, member.z, Math.max(8, resolveUnitDefinition(member, context.config.unitDefinitions).vision * .8))
            const enemies = nearby.filter(enemy => nearbyEnemyIds.has(enemy.id) && enemy.side !== group.side && enemy.alive)

            if (enemies.some(enemy => Math.hypot(enemy.x - member.x, enemy.z - member.z) < 4.6)) {
              engagedMembers++
            }
            // Approach range refreshes memory; only close contact of every member stops advance.
            if (enemies.some(enemy => Math.hypot(enemy.x - member.x, enemy.z - member.z) <= Math.max(7.5, resolveUnitDefinition(member, context.config.unitDefinitions).vision * .8))) {
              approachReadyMembers++
            }
          }
          group.contactRatio = engagedMembers / members.length
          if (approachReadyMembers > 0) {
            group.combatUntil = context.elapsed + 3.5
          }
          group.engaged = engagedMembers >= members.length
        } else {
          group.contactRatio = 0
          group.engaged = false
        }
        if (group.engaged === false) {
          const nearest = armyRules ? opposingGroups.reduce((best, candidate) => {
            const candidateDistance = Math.hypot(candidate.pos.x - group.pos.x, candidate.pos.z - group.pos.z)
            const bestDistance = Math.hypot(best.pos.x - group.pos.x, best.pos.z - group.pos.z)

            return candidateDistance < bestDistance ? candidate : best
          }) : undefined
          const dx = (nearest?.pos.x ?? enemyFrontX) - group.anchor.x
          const dz = nearest === undefined ? 0 : nearest.pos.z - group.anchor.z
          const distance = Math.hypot(dx, dz)
          const step = Math.min(distance, 1.75 * dt)

          // Army formations must turn toward flank enemies so the leash does not pull fighters away.
          if (distance > 0) {
            group.anchor.x += dx / distance * step
            group.anchor.z += dz / distance * step
          }
        }
      }
    }
  }
}
