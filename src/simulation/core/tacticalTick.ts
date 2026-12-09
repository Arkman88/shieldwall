import { type SimulationContext } from './simulationContext'
import { decide } from '../behavior/decide'
import { rebuildOccupancyCosts } from '../movement/navigation/rebuildOccupancyCosts'
import { buildSpatialIndex } from '../world/spatial/buildSpatialIndex'
import { type SimulationObserver } from '../observation/simulationObserver'

export const tacticalTick = (context: SimulationContext, observer?: SimulationObserver): void => {
  context.tacticalSpatialIndex = buildSpatialIndex(context.units, context.config.spatialCellSize)
  rebuildOccupancyCosts(context)
  for (const u of context.units) {
    if (u.alive && context.elapsed + 1e-6 >= u.nextThinkAt) {
      decide(context, u, observer)
      u.nextThinkAt += 1
    }
  }
}
