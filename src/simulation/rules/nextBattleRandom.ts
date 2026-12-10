import { type SimulationContext } from '../core/simulationContext'

// Numerical Recipes LCG: integer state belongs to this context and resets with its seed.
export const nextBattleRandom = (context: SimulationContext): number => {
  const state = (Math.imul(context.randomState ?? 0, 1664525) + 1013904223) >>> 0

  context.randomState = state
  return state / 4294967296
}
