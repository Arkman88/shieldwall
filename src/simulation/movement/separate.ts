import { resolveUnitDefinition } from '../definitions/resolveUnitDefinition'
import { type SimulationContext } from '../core/simulationContext'
import { buildSpatialIndex } from '../world/spatial/buildSpatialIndex'
import { querySpatial } from '../world/spatial/querySpatial'
import { clamp } from '../../core/math/clamp'
import { armyProgressionRules } from '../rules/armyProgressionRules'
import { collisionRules } from './collisionRules'
import { resolveUnitMovement } from './resolveUnitMovement'

export const separate = (context: SimulationContext): void => {
  const alive = context.units.filter(u => u.alive)
  const { armySetup, separationCellSize } = context.config
  const allyGapMeters = armySetup.mode === 'prepared' && armySetup.ruleset === 'army-progression-v1' ? armyProgressionRules.allyGapMeters : 0
  const { contactEpsilonMeters, separationPasses, spacingPasses } = collisionRules
  let overlapsRemain = true

  for (let pass = 0; pass < separationPasses && (pass < spacingPasses || overlapsRemain); pass++) {
    const index = buildSpatialIndex(alive, context.config.separationCellSize)

    overlapsRemain = false
    for (const a of alive) {
      const candidates = querySpatial(context, index, a.x, a.z, separationCellSize * 1.5 + allyGapMeters, separationCellSize)

      for (const b of candidates) {
        if (b.id > a.id) {
          const dx = b.x - a.x
          const dz = b.z - a.z
          const distance = Math.hypot(dx, dz)
          const physicalDistance = resolveUnitDefinition(a, context.config.unitDefinitions).radius + resolveUnitDefinition(b, context.config.unitDefinitions).radius
          const preferredDistance = physicalDistance + (a.side === b.side ? allyGapMeters : 0)
          const physicalOverlap = distance < physicalDistance - contactEpsilonMeters
          const nx = distance > contactEpsilonMeters ? dx / distance : 1
          const nz = distance > contactEpsilonMeters ? dz / distance : 0
          const correction = physicalOverlap ? (physicalDistance - distance) / 2 + contactEpsilonMeters : Math.min((preferredDistance - distance) * .35, .07)
          const startAX = a.x
          const startAZ = a.z
          const startBX = b.x
          const startBZ = b.z

          if (physicalOverlap || (pass < spacingPasses && distance < preferredDistance)) {
            a.x -= nx * correction
            a.z -= nz * correction
            resolveUnitMovement(context, a, startAX, startAZ)
            {
              const bCorrection = physicalOverlap ? Math.max(0, physicalDistance - Math.hypot(b.x - a.x, b.z - a.z)) + contactEpsilonMeters : correction

              b.x += nx * bCorrection
              b.z += nz * bCorrection
              resolveUnitMovement(context, b, startBX, startBZ)
            }
            if (physicalOverlap) {
              const remainingDistance = Math.hypot(b.x - a.x, b.z - a.z)
              const remainingOverlap = physicalDistance - remainingDistance
              const currentX = a.x
              const currentZ = a.z

              if (remainingOverlap > contactEpsilonMeters) {
                a.x -= nx * (remainingOverlap + contactEpsilonMeters)
                a.z -= nz * (remainingOverlap + contactEpsilonMeters)
                resolveUnitMovement(context, a, currentX, currentZ)
              }
            }
            overlapsRemain ||= physicalOverlap
          }
        }
      }
    }
  }
  for (const u of alive) {
    const r = resolveUnitDefinition(u, context.config.unitDefinitions).radius

    u.x = clamp(u.x, -context.config.arena.x + r, context.config.arena.x - r)
    u.z = clamp(u.z, -context.config.arena.z + r, context.config.arena.z - r)
  }
}
