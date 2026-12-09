import { type SimulationContext } from '../simulation/core/simulationContext'
import { simulationStep } from '../simulation/core/simulationStep'
import { type SimulationObserver } from '../simulation/observation/simulationObserver'

export type SimulationRunner = {
 simulationSpeed: 1 | 2 | 4
 paused: boolean
 accumulator: number
 last: number
}

// Caller supplies wall time. Preserve the original finished-batch semantics.
export const advanceSimulationRunner = (runner: SimulationRunner, context: SimulationContext, now: number, observer?: SimulationObserver): number => {
 const dt = Math.min((now - runner.last) / 1000, .1)

 runner.last = now
 if (runner.paused === false && context.finished === false) {
  runner.accumulator += dt * runner.simulationSpeed
  while (runner.accumulator >= context.config.fixedStep) {
   simulationStep(context, context.config.fixedStep, observer)
   runner.accumulator -= context.config.fixedStep
  }
 }
 return dt
}
