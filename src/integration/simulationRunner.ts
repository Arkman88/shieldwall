import { usesArmyRules } from '../simulation/rules/usesArmyRules'
import { type SimulationContext } from '../simulation/core/simulationContext'
import { simulationStep } from '../simulation/core/simulationStep'
import { type SimulationObserver } from '../simulation/observation/simulationObserver'

export type SimulationRunner = {
 simulationSpeed: 1 | 2 | 4
 paused: boolean
 accumulator: number
 last: number
}

// Caller supplies wall time. Legacy preserves finished batches; army-v1 stops at the exact terminal step.
export const advanceSimulationRunner = (runner: SimulationRunner, context: SimulationContext, now: number, observer?: SimulationObserver): number => {
 const armyV1 = context.config.armySetup.mode === 'prepared' && usesArmyRules(context.config.armySetup.ruleset)
 const dt = Math.min((now - runner.last) / 1000, .1)

 runner.last = now
 if (runner.paused === false && context.finished === false) {
  runner.accumulator += dt * runner.simulationSpeed
  while (runner.accumulator >= context.config.fixedStep && (armyV1 === false || context.finished === false)) {
   simulationStep(context, context.config.fixedStep, observer)
   runner.accumulator -= context.config.fixedStep
  }
  if (armyV1 && context.finished) {
   runner.accumulator = 0
  }
 }
 return dt
}
