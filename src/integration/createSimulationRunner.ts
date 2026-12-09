import { type SimulationContext } from '../simulation/core/simulationContext'
import { type SimulationObserver } from '../simulation/observation/simulationObserver'
import { advanceSimulationRunner, type SimulationRunner } from './simulationRunner'
import { type BattleSpeed } from './battleSessionTypes'

type SimulationRunnerInput = {
  context: SimulationContext
  observer?: SimulationObserver
  onFrame: (deltaSeconds: number) => void
}

export const createSimulationRunner = ({ context, observer, onFrame }: SimulationRunnerInput) => {
  const clock: SimulationRunner = { simulationSpeed: 1, paused: false, accumulator: 0, last: 0 }
  let frameId: number | null = null
  let disposed = false
  const frame = (now: number): void => {
    if (disposed === false) {
      const deltaSeconds = advanceSimulationRunner(clock, context, now, observer)

      onFrame(deltaSeconds)
      if (disposed === false) {
        frameId = requestAnimationFrame(frame)
      }
    }
  }

  return {
    clock,
    start: () => {
      if (disposed === false && frameId === null) {
        clock.last = performance.now()
        frameId = requestAnimationFrame(frame)
      }
    },
    pause: () => { clock.paused = true },
    resume: () => {
      clock.last = performance.now()
      clock.paused = false
    },
    setSpeed: (speed: BattleSpeed) => { clock.simulationSpeed = speed },
    reset: () => {
      clock.last = performance.now()
      clock.accumulator = 0
      clock.paused = false
    },
    dispose: () => {
      disposed = true
      if (frameId !== null) {
        cancelAnimationFrame(frameId)
        frameId = null
      }
    }
  }
}
