import { type UnitState } from '../entities/units/unitState'
import { clamp } from '../../core/math/clamp'

export const followFormationSlot = (u: UnitState, slot: Pick<UnitState, 'x' | 'z'>, speed: number, dt: number): void => {
  const d = Math.hypot(slot.x - u.x, slot.z - u.z)

  if (d < .12) {
    u.vx *= Math.exp(-9 * dt)
    u.vz *= Math.exp(-9 * dt)
  } else {
    u.diagnostic.movementRequested = true
    if (u.diagnostic.decisionReason === 'idle') {
      u.diagnostic.decisionReason = 'repositioning'
    }
    const desiredSpeed = Math.min(speed, d * 2.2), dx = (slot.x - u.x) / d, dz = (slot.z - u.z) / d, maxA = 7 * dt

    u.vx += clamp(dx * desiredSpeed - u.vx, -maxA, maxA)
    u.vz += clamp(dz * desiredSpeed - u.vz, -maxA, maxA)
    const v = Math.hypot(u.vx, u.vz)

    if (v > speed) {
      u.vx *= speed / v
      u.vz *= speed / v
    }
    u.x += u.vx * dt
    u.z += u.vz * dt
  }
}
