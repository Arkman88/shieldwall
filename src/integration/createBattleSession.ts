import { createBattleRenderer } from '../rendering/core/createBattleRenderer'
import { createSimulation } from '../simulation/core/createSimulation'
import { resetSimulation } from '../simulation/core/resetSimulation'
import { type SimulationObserver } from '../simulation/observation/simulationObserver'
import { defaultSimulationConfig } from '../game/balance/defaultSimulationConfig'
import { createDiagnosticCollector } from '../diagnostics/createDiagnosticCollector'
import { createSimulationRenderView } from './createSimulationRenderView'
import { createSimulationRunner } from './createSimulationRunner'
import { createBattleSnapshot } from './createBattleSnapshot'
import { createBattleStore } from './createBattleStore'
import { downloadDiagnostics } from './downloadDiagnostics'
import { type BattleConfig, type BattleSession, type BattleSnapshot } from './battleSessionTypes'

type BattleSessionInput = { container: HTMLElement; config?: BattleConfig }

// The only composition root. React owns this session; the session owns all systems.
export const createBattleSession = ({ container, config = { armySize: 20 } }: BattleSessionInput): BattleSession => {
  const context = createSimulation({ ...defaultSimulationConfig, ...config })
  const messages: { id: number; text: string }[] = []
  let messageId = 0
  let selectedId: number | null = null
  let selectedGroupId: number | null = null
  let debug = false
  let disposed = false
  let logThrottle = 0
  let attackLogThrottle = 0
  let uiClock = 0
  let finishPending = false
  const log = (text: string): void => {
    messages.unshift({ id: ++messageId, text })
    messages.length = Math.min(messages.length, 16)
  }
  const diagnostics = createDiagnosticCollector({ context, getSpeed: () => runner.clock.simulationSpeed })
  const snapshot = (): BattleSnapshot => createBattleSnapshot({
    context, paused: runner.clock.paused, speed: runner.clock.simulationSpeed,
    debug, selectedId, selectedGroupId, messages, counters: diagnostics.counters
  })
  const publish = (): void => {
    if (disposed === false) {
      store.publish(snapshot())
    }
  }
  const selectUnit = (id: number | null): void => {
    if (disposed === false) {
      const unit = id === null ? undefined : context.unitById.get(id)

      selectedId = unit?.alive ? unit.id : null
      selectedGroupId = unit?.alive ? unit.groupId : null
      battleRenderer.setSelectedUnit(selectedId)
      publish()
    }
  }
  const observer: SimulationObserver = {
    ...diagnostics.observer,
    onAttack: (unit, target) => {
      diagnostics.observer.onAttack?.(unit, target)
      if (attackLogThrottle <= 0) {
        log(`#${unit.id} атакует #${target.id}.`)
        attackLogThrottle = .3
      }
    },
    onDeath: () => { log('Подразделение уничтожено.') },
    onHealed: (_unit, _target, amount) => {
      if (logThrottle <= 0) {
        log(`Лекарь восстановил ${Math.round(amount)} HP.`)
        logThrottle = .3
      }
    },
    onBattleFinished: ({ winner }) => {
      if (finishPending === false) {
        log(winner === 'blue' ? 'Победа синей армии' : 'Победа красной армии')
      }
      finishPending = true
    },
    onStepCompleted: (_context, dt) => {
      diagnostics.observer.onStepCompleted?.(context, dt)
      logThrottle = Math.max(0, logThrottle - dt)
      attackLogThrottle = Math.max(0, attackLogThrottle - dt)
    }
  }
  const runner = createSimulationRunner({ context, observer, onFrame: deltaSeconds => {
    uiClock += deltaSeconds
    if (selectedId !== null && context.unitById.get(selectedId)?.alive !== true) {
      selectedId = null
      battleRenderer.setSelectedUnit(null)
      publish()
    }
    // Publish completion after the legacy batch, not from inside simulationStep.
    if (uiClock > .2) {
      uiClock = 0
      if (runner.clock.paused === false && context.finished === false) {
        publish()
      }
    }
    if (finishPending) {
      finishPending = false
      publish()
    }
  } })
  const store = createBattleStore(snapshot())
  const battleRenderer = createBattleRenderer({ container, simulationView: createSimulationRenderView(context), onUnitSelect: selectUnit })
  const reset = (nextConfig: BattleConfig = { armySize: context.config.armySize }): void => {
    if (disposed === false) {
      selectedId = null
      selectedGroupId = null
      finishPending = false
      attackLogThrottle = 0
      messages.length = 0
      runner.reset()
      resetSimulation(context, { ...context.config, ...nextConfig })
      battleRenderer.setSelectedUnit(null)
      battleRenderer.reset()
      diagnostics.reset()
      log(`Начался бой ${nextConfig.armySize} на ${nextConfig.armySize}. Групповое наступление + индивидуальный бой.`)
      publish()
    }
  }

  diagnostics.reset()
  log(`Начался бой ${config.armySize} на ${config.armySize}. Групповое наступление + индивидуальный бой.`)
  publish()
  return {
    subscribe: store.subscribe, getSnapshot: store.getSnapshot,
    start: () => {
      if (disposed === false) {
        runner.start()
        battleRenderer.start()
      }
    },
    pause: () => {
      if (disposed === false) {
        runner.pause()
        publish()
      }
    },
    resume: () => {
      if (disposed === false) {
        runner.resume()
        publish()
      }
    },
    reset,
    setSpeed: speed => {
      if (disposed === false) {
        runner.setSpeed(speed)
        log(`Скорость симуляции: ${speed}×`)
        publish()
      }
    },
    selectUnit,
    selectGroup: id => {
      if (disposed === false) {
        selectedGroupId = context.battleGroups.some(group => group.id === id) ? id : null
        selectedId = null
        battleRenderer.setSelectedUnit(null)
        publish()
      }
    },
    setDebug: enabled => {
      if (disposed === false) {
        debug = enabled
        battleRenderer.setDebug(enabled)
        publish()
      }
    },
    exportDiagnostics: () => {
      if (disposed === false) {
        downloadDiagnostics(diagnostics.serialize(runner.clock.paused))
        log('Диагностический лог скачан.')
        publish()
      }
    },
    dispose: () => {
      if (disposed === false) {
        disposed = true
        runner.dispose()
        store.dispose()
        battleRenderer.dispose()
        messages.length = 0
        selectedId = null
        selectedGroupId = null
      }
    }
  }
}
