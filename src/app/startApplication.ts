import { createBattleRenderer } from '../rendering/core/createBattleRenderer'
import { updateInspect } from '../ui/updateInspect'
import { updateUI } from '../ui/updateUI'
import { createDiagnosticCollector } from '../diagnostics/createDiagnosticCollector'
import { downloadDiagnostics } from '../integration/downloadDiagnostics'
import { createSimulationRenderView } from '../integration/createSimulationRenderView'
import { advanceSimulationRunner, type SimulationRunner } from '../integration/simulationRunner'
import { type SimulationObserver } from '../simulation/observation/simulationObserver'
import { createSimulation } from '../simulation/core/createSimulation'
import { resetSimulation } from '../simulation/core/resetSimulation'
import { defaultSimulationConfig } from '../game/balance/defaultSimulationConfig'

import './style.css'

const context = createSimulation({ ...defaultSimulationConfig, armySize: 0 })
const mount = document.querySelector<HTMLDivElement>('#battle')!
const logEl = document.querySelector<HTMLDivElement>('#log')!
const pauseButton = document.querySelector<HTMLButtonElement>('#pause')!
const status = document.querySelector<HTMLElement>('#status')!
const armySize = document.querySelector<HTMLSelectElement>('#army-size')!
const speed = document.querySelector<HTMLSelectElement>('#sim-speed')!
const debug = document.querySelector<HTMLInputElement>('#debug')!
const runner: SimulationRunner = { simulationSpeed: 1, paused: false, accumulator: 0, last: 0 }
const diagnostics = createDiagnosticCollector({ context, getSpeed: () => runner.simulationSpeed })
const events = new AbortController()
let selectedId: number | null = null
let logThrottle = 0
let uiClock = 0
let simulationFrame: number | null = null
let disposed = false
const battleRenderer = createBattleRenderer({
  container: mount,
  simulationView: createSimulationRenderView(context),
  onUnitSelect: unitId => {
    selectedId = unitId
    updateInspect({ context, selectedId })
  }
})
const log = (message: string): void => {
  const paragraph = document.createElement('p')

  paragraph.textContent = message
  logEl.prepend(paragraph)
  while (logEl.children.length > 16) {
    logEl.lastElementChild?.remove()
  }
}
const exportDiagnostics = (): void => {
  downloadDiagnostics(diagnostics.serialize(runner.paused))
  log('Диагностический лог скачан.')
}
const reset = (count: number): void => {
  runner.paused = false
  runner.accumulator = 0
  selectedId = null
  logEl.innerHTML = ''
  resetSimulation(context, { ...context.config, armySize: count })
  battleRenderer.reset()
  diagnostics.reset()
  log(`Начался бой ${count} на ${count}. Групповое наступление + индивидуальный бой.`)
  pauseButton.textContent = 'Пауза'
  status.textContent = 'ИДЁТ СРАЖЕНИЕ'
  updateUI({ context, selectedId, simulationSpeed: runner.simulationSpeed })
}
const simulationObserver: SimulationObserver = {
  ...diagnostics.observer,
  onDeath: () => { log('Подразделение уничтожено.') },
  onHealed: (_unit, _target, amount) => {
    if (logThrottle <= 0) {
      log(`Лекарь восстановил ${Math.round(amount)} HP.`)
      logThrottle = .3
    }
  },
  onBattleFinished: ({ winner }) => {
    status.textContent = winner === 'blue' ? 'ПОБЕДА СИНИХ' : 'ПОБЕДА КРАСНЫХ'
    log(winner === 'blue' ? 'Победа синей армии' : 'Победа красной армии')
  },
  onStepCompleted: (_context, dt) => {
    diagnostics.observer.onStepCompleted?.(context, dt)
    logThrottle = Math.max(0, logThrottle - dt)
  }
}
const frame = (now: number): void => {
  if (disposed === false) {
    const dt = advanceSimulationRunner(runner, context, now, simulationObserver)

    uiClock += dt
    if (uiClock > .2) {
      updateUI({ context, selectedId, simulationSpeed: runner.simulationSpeed })
      uiClock = 0
    }
    simulationFrame = requestAnimationFrame(frame)
  }
}
const dispose = (): void => {
  if (disposed === false) {
    disposed = true
    if (simulationFrame !== null) {
      cancelAnimationFrame(simulationFrame)
    }
    events.abort()
    battleRenderer.dispose()
    window.removeEventListener('pagehide', dispose)
  }
}

pauseButton.addEventListener('click', () => {
  runner.paused = runner.paused === false
  pauseButton.textContent = runner.paused ? 'Продолжить' : 'Пауза'
  status.textContent = runner.paused ? 'ПАУЗА' : context.finished ? (context.winner === 'blue' ? 'ПОБЕДА СИНИХ' : 'ПОБЕДА КРАСНЫХ') : 'ИДЁТ СРАЖЕНИЕ'
}, { signal: events.signal })
document.querySelector<HTMLButtonElement>('#reset')!.addEventListener('click', () => reset(Number(armySize.value)), { signal: events.signal })
document.querySelector<HTMLButtonElement>('#export-log')!.addEventListener('click', exportDiagnostics, { signal: events.signal })
speed.addEventListener('change', () => {
  runner.simulationSpeed = Number(speed.value) as 1 | 2 | 4
  document.querySelector<HTMLElement>('#speed-label')!.textContent = `${runner.simulationSpeed}×`
  log(`Скорость симуляции: ${runner.simulationSpeed}×`)
}, { signal: events.signal })
armySize.addEventListener('change', () => reset(Number(armySize.value)), { signal: events.signal })
debug.addEventListener('change', () => battleRenderer.setDebug(debug.checked), { signal: events.signal })
window.addEventListener('pagehide', dispose)
reset(20)
runner.last = performance.now()
simulationFrame = requestAnimationFrame(frame)
battleRenderer.start()

if (import.meta.hot) {
  import.meta.hot.dispose(dispose)
}
