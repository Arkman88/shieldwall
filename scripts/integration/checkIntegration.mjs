import { strictEqual, notStrictEqual, ok } from 'node:assert'
import { createModuleLoader } from '../rendering/loadModule.mjs'

const callbacks = new Map()
let now = 1000
let sequence = 0
const load = createModuleLoader({
  performance: { now: () => now },
  requestAnimationFrame: callback => { callbacks.set(++sequence, callback); return sequence },
  cancelAnimationFrame: id => callbacks.delete(id)
})
const { createSimulation } = load('src/simulation/core/createSimulation.ts')
const { defaultSimulationConfig } = load('src/game/balance/defaultSimulationConfig.ts')
const { createSimulationRunner } = load('src/integration/createSimulationRunner.ts')
const { simulationStep } = load('src/simulation/core/simulationStep.ts')
const { createBattleStore } = load('src/integration/createBattleStore.ts')
const { createBattleSnapshot } = load('src/integration/createBattleSnapshot.ts')
const context = createSimulation({ ...defaultSimulationConfig, armySize: 20 })
const twin = createSimulation({ ...defaultSimulationConfig, armySize: 20 })
let steps = 0
let frames = 0
const runner = createSimulationRunner({ context, observer: { onStepCompleted: () => { steps++ } }, onFrame: () => { frames++ } })
const tick = milliseconds => {
  const pending = [...callbacks.values()]

  now = milliseconds
  callbacks.clear()
  for (const callback of pending) {
    callback(now)
  }
}
const serialize = value => JSON.stringify(value, (_, item) => {
  const tag = Object.prototype.toString.call(item)

  return tag === '[object Map]' || tag === '[object Set]' ? [...item] : item
})

runner.start()
runner.start()
strictEqual(callbacks.size, 1)
tick(1040)
strictEqual(steps, 0)
tick(1060)
strictEqual(steps, 1)
runner.pause()
tick(100000)
strictEqual(steps, 1)
runner.resume()
tick(100060)
strictEqual(steps, 2, 'pause/resume must discard paused wall time')
runner.setSpeed(4)
tick(100160)
strictEqual(steps, 10)
runner.setSpeed(2)
tick(100260)
strictEqual(steps, 14)
runner.setSpeed(1)
tick(200260)
strictEqual(steps, 16, 'wall delta is clamped to .1 seconds')
for (let index = 0; index < steps; index++) {
  simulationStep(twin, twin.config.fixedStep)
}
strictEqual(serialize(context), serialize(twin), 'speed changes step count, never dt or gameplay')
runner.reset()
strictEqual(runner.clock.accumulator, 0)
strictEqual(runner.clock.last, now)
strictEqual(runner.clock.paused, false)
strictEqual(callbacks.size, 1)
runner.dispose()
runner.dispose()
runner.start()
strictEqual(callbacks.size, 0)
ok(frames >= 6)
console.log('PASS: runner accumulator/fixed step, one RAF, pause/resume wall clock, ×1/×2/×4, .1 lag clamp, reset, idempotent dispose; exact direct-core twin')

const counters = { decisions: 0, attacks: 0, kills: 0, heals: 0, pushes: 0, pathFailures: 0 }
const messages = [{ id: 1, text: 'initial' }]
const snapshot = createBattleSnapshot({ context, paused: false, speed: 1, debug: false, selectedId: context.units[0].id, selectedGroupId: context.battleGroups[0].id, messages, counters })
const saved = serialize(snapshot)
const store = createBattleStore(snapshot)
let notifications = 0
const unsubscribe = store.subscribe(() => { notifications++ })

strictEqual(store.getSnapshot(), snapshot)
strictEqual(store.getSnapshot(), store.getSnapshot())
context.units[0].hp--
context.battleGroups[0].anchor.x++
context.battleGroups[0].memberIds.length = 0
messages.unshift({ id: 2, text: 'later' })
counters.attacks++
strictEqual(serialize(snapshot), saved, 'snapshot must detach nested mutable unit/group/log/counter data')
strictEqual(notifications, 0)
store.publish({ ...snapshot, paused: true })
notStrictEqual(store.getSnapshot(), snapshot)
strictEqual(notifications, 1)
unsubscribe()
store.publish(snapshot)
strictEqual(notifications, 1)
store.subscribe(() => { notifications++ })
store.dispose()
store.dispose()
store.publish({ ...snapshot, speed: 4 })
store.subscribe(() => { throw new Error('disposed subscription invoked') })
store.publish(snapshot)
strictEqual(notifications, 1)
strictEqual(store.getSnapshot(), snapshot)
console.log('PASS: stable snapshot identity, detached nested data, event publication/unsubscribe, disposed store stops publication and subscriptions')

let reentrant
reentrant = createSimulationRunner({ context, onFrame: () => reentrant.dispose() })
reentrant.start()
tick(now + 20)
strictEqual(callbacks.size, 0, 'dispose during callback cannot resurrect the RAF')
console.log('PASS: reentrant runner disposal cannot schedule another frame')

for (const hz of [30, 60, 144]) {
  for (const speed of [1, 2, 4]) {
    const scheduled = createSimulation({ ...defaultSimulationConfig, armySize: 20 })
    const direct = createSimulation({ ...defaultSimulationConfig, armySize: 20 })
    let compared = 0
    const scheduler = createSimulationRunner({ context: scheduled, observer: { onStepCompleted: () => {
      simulationStep(direct, direct.config.fixedStep)
      compared++
      strictEqual(serialize(scheduled), serialize(direct), `${hz} Hz ×${speed} step ${compared}`)
    } }, onFrame: () => {} })

    now = 0
    scheduler.setSpeed(speed)
    scheduler.start()
    while (compared < 300) {
      tick(now + 1000 / hz)
      strictEqual(callbacks.size, 1)
    }
    scheduler.dispose()
    strictEqual(callbacks.size, 0)
  }
}
console.log('PASS: 30/60/144 Hz × speeds 1/2/4; at least 300 exact per-step state comparisons in each of nine production scheduler runs')
