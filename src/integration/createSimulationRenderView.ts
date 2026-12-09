import { type SimulationView } from '../simulation/observation/simulationView'
import { type SimulationRenderView } from '../rendering/core/simulationRenderView'

export const createSimulationRenderView = (context: SimulationView): SimulationRenderView => ({
  get units() { return context.units },
  get battleGroups() { return context.battleGroups },
  get unitById() { return context.unitById },
  get elapsed() { return context.elapsed },
  get config() { return context.config }
})
