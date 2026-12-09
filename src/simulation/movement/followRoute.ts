import { type UnitState } from '../entities/units/unitState'
import { type SimulationContext } from '../core/simulationContext'
import { axialToWorld } from '../world/hex/hex'
import { clamp } from '../../core/math/clamp'

export const followRoute = ({ config }: SimulationContext, u: UnitState, speed: number, dt: number): boolean => {
  if (u.routeIndex < u.route.length) {
    while (u.routeIndex < u.route.length - 1) {
      const center = axialToWorld(u.route[u.routeIndex]!, config)

      if (Math.hypot(center.x - u.x, center.z - u.z) < .72) {
        u.routeIndex++
      } else {
        break
      }
    }
    const lookAhead = Math.min(u.route.length - 1, u.routeIndex + 4)
    const p = axialToWorld(u.route[lookAhead]!, config)
    const d = Math.hypot(p.x - u.x, p.z - u.z)

    if (d < .18) {
      if (lookAhead < u.route.length - 1) {
        u.routeIndex = lookAhead + 1
        return true
      }
      u.directApproachKey = u.routeTaskKey
      u.route = []
      u.routeIndex = 0
    } else {
      const dx = (p.x - u.x) / d, dz = (p.z - u.z) / d, desiredX = dx * speed, desiredZ = dz * speed, maxA = 8 * dt
      let v = 0

      u.diagnostic.movementRequested = true
      u.vx += clamp(desiredX - u.vx, -maxA, maxA)
      u.vz += clamp(desiredZ - u.vz, -maxA, maxA)
      v = Math.hypot(u.vx, u.vz)
      if (v > speed) {
        u.vx *= speed / v
        u.vz *= speed / v
      }
      u.x += u.vx * dt
      u.z += u.vz * dt
      return true
    }
  }
  // Finishing the grid route permits the original direct fallback in this same turn.
  return false
}
