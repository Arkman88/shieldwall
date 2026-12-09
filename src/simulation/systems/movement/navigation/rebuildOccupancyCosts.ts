import { type SimulationContext } from '../../../simulationContext'
import { key, worldToAxial } from '../../../world/hex/hex'

export const rebuildOccupancyCosts = ({ units, config, occupancyCosts }: SimulationContext): void => {
  occupancyCosts.clear()
  for (const u of units) {
    if (u.alive) {
      const h = worldToAxial(u.x, u.z, config)
      const k = key(h)

      occupancyCosts.set(k, (occupancyCosts.get(k) ?? 0) + (u.side === 'blue' ? 3.0 : 2.0))
    }
  }
}
