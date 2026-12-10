import { strictEqual, ok } from 'node:assert'
import { randomUUID } from 'node:crypto'
import { createBrowserEnvironment } from '../regression/createBrowserEnvironment.mjs'
import { createModuleLoader } from '../rendering/loadModule.mjs'
import { loadSession } from '../army/loadSession.mjs'

// Exercise the real Session observer composition without opening a browser or creating WebGL.
const { globals, HeadlessRenderer } = createBrowserEnvironment()
const frames = new Map()
const load = createModuleLoader({ structuredClone })
const { createArmyV1Scenario } = load('src/integration/createArmyV1Scenario.ts')
const input = createArmyV1Scenario({ seed: 77, classes: ['spearman', 'healer'], unitsPerClass: 3 })
let now = 0
let nextFrameId = 0
let resultCount = 0
let rewards = 0
let result

input.playtest.ruleset = 'army-progression-v1'
Object.assign(globals, {
  structuredClone, crypto: { randomUUID }, performance: { now: () => now },
  requestAnimationFrame: callback => { frames.set(++nextFrameId, callback); return nextFrameId },
  cancelAnimationFrame: id => frames.delete(id)
})
const createBattleSession = loadSession(globals, HeadlessRenderer)
const session = createBattleSession({ container: globals.document.querySelector('#battle'), config: {
  armySize: 0, armyBattle: input,
  onResult: value => { result = value; resultCount++ },
  onRewardKill: () => rewards++
} })

session.start()
session.resume()
for (let frame = 0; frame < 24000 && result === undefined; frame++) {
  const callbacks = [...frames.values()]

  now += 1000 / 60
  frames.clear()
  for (const callback of callbacks) {
    callback(now)
  }
}
ok(result !== undefined)
strictEqual(resultCount, 1)
ok(result.report.groups.reduce((sum, { damage }) => sum + damage, 0) > 0)
ok(result.report.groups.reduce((sum, { healing }) => sum + healing, 0) > 0)
strictEqual(rewards, result.participants.filter(({ side, alive }) => side === 'red' && alive === false).length)
strictEqual(session.getSnapshot().paused, true)
const snapshot = session.getBattleResult()

snapshot.report.groups[0].damage = -1
ok(session.getBattleResult().report.groups[0].damage >= 0)
session.dispose()
strictEqual(frames.size, 0)
console.log('PASS Session forwards damage/heal/kill events to report and rewards, publishes one result, returns detached snapshots and disposes RAF')
