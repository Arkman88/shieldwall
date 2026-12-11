import { clamp } from '../../core/math/clamp'
import { type SimulationContext } from '../core/simulationContext'
import { resolveUnitDefinition } from '../definitions/resolveUnitDefinition'
import { type UnitState } from '../entities/units/unitState'
import { collisionRules } from './collisionRules'
import { sweepCircleTime } from './sweepCircleTime'

// Resolve the requested segment against current live positions, including bodies moved earlier this step.
export const resolveUnitMovement = ({ units, config: { unitDefinitions, arena } }: SimulationContext, unit: UnitState, startX: number, startZ: number, allowAvoidance = false): void => {
  const { radius } = resolveUnitDefinition(unit, unitDefinitions)
  const { contactEpsilonMeters, movementPasses } = collisionRules
  let deltaX = clamp(unit.x, -arena.x + radius, arena.x - radius) - startX
  let deltaZ = clamp(unit.z, -arena.z + radius, arena.z - radius) - startZ

  unit.x = startX
  unit.z = startZ
  for (let pass = 0; pass < movementPasses && Math.hypot(deltaX, deltaZ) > contactEpsilonMeters; pass++) {
    const boundedX = clamp(unit.x + deltaX, -arena.x + radius, arena.x - radius)
    const boundedZ = clamp(unit.z + deltaZ, -arena.z + radius, arena.z - radius)
    const length = Math.hypot(boundedX - unit.x, boundedZ - unit.z)
    let time = 1
    let obstacle: UnitState | undefined

    deltaX = boundedX - unit.x
    deltaZ = boundedZ - unit.z
    for (const other of units) {
      if (other.alive && other.id !== unit.id) {
        const combinedRadius = radius + resolveUnitDefinition(other, unitDefinitions).radius
        const nearSegment = other.x + combinedRadius >= Math.min(unit.x, unit.x + deltaX)
          && other.x - combinedRadius <= Math.max(unit.x, unit.x + deltaX)
          && other.z + combinedRadius >= Math.min(unit.z, unit.z + deltaZ)
          && other.z - combinedRadius <= Math.max(unit.z, unit.z + deltaZ)

        if (nearSegment) {
          const candidateTime = sweepCircleTime(unit.x, unit.z, deltaX, deltaZ, other.x, other.z, combinedRadius)

          if (candidateTime < time || (candidateTime === time && candidateTime < 1 && obstacle !== undefined && other.id < obstacle.id)) {
            time = candidateTime
            obstacle = other
          }
        }
      }
    }
    if (obstacle !== undefined) {
      const travel = Math.max(0, time - contactEpsilonMeters / length)
      const contactX = unit.x + deltaX * time - obstacle.x
      const contactZ = unit.z + deltaZ * time - obstacle.z
      const contactDistance = Math.hypot(contactX, contactZ)
      const normalX = contactDistance > 0 ? contactX / contactDistance : -deltaX / length
      const normalZ = contactDistance > 0 ? contactZ / contactDistance : -deltaZ / length
      const remainderX = deltaX * (1 - time)
      const remainderZ = deltaZ * (1 - time)
      const inward = Math.min(0, remainderX * normalX + remainderZ * normalZ)
      const velocityInward = Math.min(0, unit.vx * normalX + unit.vz * normalZ)
      const knockbackInward = Math.min(0, unit.knockVx * normalX + unit.knockVz * normalZ)

      unit.x += deltaX * travel
      unit.z += deltaZ * travel
      deltaX = remainderX - normalX * inward
      deltaZ = remainderZ - normalZ * inward
      unit.vx -= normalX * velocityInward
      unit.vz -= normalZ * velocityInward
      unit.knockVx -= normalX * knockbackInward
      unit.knockVz -= normalZ * knockbackInward
      unit.diagnostic.movementBlockReason = 'collision'
      if (allowAvoidance && pass === 0 && obstacle.id !== unit.targetId && Math.hypot(deltaX, deltaZ) < contactEpsilonMeters) {
        // A head-on obstruction gets a deterministic sideways step, never an impulse through the blocker.
        deltaX = -normalZ * Math.hypot(remainderX, remainderZ)
        deltaZ = normalX * Math.hypot(remainderX, remainderZ)
      }
    } else {
      unit.x += deltaX
      unit.z += deltaZ
      deltaX = 0
      deltaZ = 0
    }
  }
}
