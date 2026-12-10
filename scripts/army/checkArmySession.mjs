import { strictEqual, ok } from 'node:assert'
import { randomUUID } from 'node:crypto'
import { createBrowserEnvironment } from '../regression/createBrowserEnvironment.mjs'
import { createModuleLoader } from '../rendering/loadModule.mjs'
import { loadSession } from './loadSession.mjs'

const { globals, HeadlessRenderer } = createBrowserEnvironment()
const frames = new Map()
const load = createModuleLoader({ structuredClone })
const { createArmyTechnicalScenario } = load('src/integration/createArmyTechnicalScenario.ts')
const input = createArmyTechnicalScenario()
let now = 0
let nextFrameId = 0
let publications = 0
const advance = () => {
  const callbacks = [...frames.values()]

  now += 1000 / 60
  frames.clear()
  for (const callback of callbacks) {
    callback(now)
  }
}

Object.assign(globals, {
  structuredClone, crypto: { randomUUID },
  performance: { now: () => now },
  requestAnimationFrame: callback => {
    const id = ++nextFrameId

    frames.set(id, callback)
    return id
  },
  cancelAnimationFrame: id => frames.delete(id)
})
const createBattleSession = loadSession(globals, HeadlessRenderer)
const session = createBattleSession({ container: globals.document.querySelector('#battle'), config: { armySize: 1000, armyBattle: input } })
const unsubscribe = session.subscribe(() => publications++)

strictEqual(session.getSnapshot().blue.total, 4)
strictEqual(session.getSnapshot().red.total, 4)
session.start()
session.start()
strictEqual(frames.size, 2, 'one simulation RAF and one renderer RAF')
for (let index = 0; index < 60; index++) {
  advance()
}
session.pause()
const pausedAt = session.getSnapshot().elapsed

for (let index = 0; index < 120; index++) {
  advance()
}
strictEqual(session.getSnapshot().elapsed, pausedAt)
session.resume()
for (let index = 0; index < 6000 && session.getBattleResult() === undefined; index++) {
  advance()
}
const result = session.getBattleResult()

ok(result !== undefined)
strictEqual(result.participants.length, 8)
strictEqual(input.profile.receipts.length, 2)
strictEqual(session.getSnapshot().armyBattle.state, 'settled')
strictEqual(session.getSnapshot().paused, true)
session.abandonArmyBattle()
strictEqual(session.getSnapshot().winner, result.winner)
strictEqual(session.getBattleResult().reason, 'elimination')
session.nextArmyBattle('session-next')
strictEqual(session.getSnapshot().finished, false)
strictEqual(session.getSnapshot().elapsed, 0)
strictEqual(session.getSnapshot().blue.total, result.winner === 'blue' ? result.participants.filter(({ side, alive }) => side === 'blue' && alive).length : 4)
strictEqual(session.getSnapshot().red.total, result.winner === 'red' ? result.participants.filter(({ side, alive }) => side === 'red' && alive).length : 4)
strictEqual(session.getSnapshot().armyBattle.battleId, 'session-next')
session.abandonArmyBattle()
strictEqual(session.getBattleResult().reason, 'abandoned')
strictEqual(session.getBattleResult().winner, 'red')
ok(Object.values(input.profile.armies[input.blueArmyId].units).every(({ life }) => life === 'alive'))
session.nextArmyBattle('session-after-defeat')
strictEqual(session.getSnapshot().blue.total, 4)
session.reset()
strictEqual(input.profile.receipts.length, 4, 'technical reset discards without settlement')
strictEqual(session.getSnapshot().blue.total, 4)
ok(publications > 0)
unsubscribe()
session.dispose()
session.dispose()
strictEqual(frames.size, 0)
console.log('PASS: production Army BattleSession + existing runner/store/renderer; pause/resume, batch completion/settlement, next battle, defeat recovery, technical reset, one RAF per owner, idempotent dispose; no browser or WebGL')
