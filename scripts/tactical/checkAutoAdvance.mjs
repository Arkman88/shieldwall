import { strictEqual, ok } from 'node:assert'
import { randomUUID } from 'node:crypto'
import { createModuleLoader } from '../rendering/loadModule.mjs'
import { createBrowserEnvironment } from '../regression/createBrowserEnvironment.mjs'
import { loadSession } from '../army/loadSession.mjs'

const load = createModuleLoader({ structuredClone })
const { createPlayerSave } = load('src/game/progression/createPlayerSave.ts')
const { createProgressionGame } = load('src/game/progression/createProgressionGame.ts')
const { createArmyBattleController } = load('src/integration/createArmyBattleController.ts')
const { advanceCampaignBattle } = load('src/integration/advanceCampaignBattle.ts')
const { serializePlayerSave } = load('src/game/progression/serializePlayerSave.ts')
const createGame = () => {
  const game = createProgressionGame({ save: createPlayerSave() })

  game.selectFaction('nvidra')
  for (const chest of game.progress().chests) {
    const card = chest.cards.find(({ classId }) => classId === 'archer') ?? chest.cards[0]

    game.chooseCard(chest.id, card.id)
  }
  return game
}
const complete = (game, input, existing) => {
  const controller = existing ?? createArmyBattleController(input)

  strictEqual(controller.prepare(input).ok, true)
  for (const unit of controller.context.units.filter(({ side }) => side === 'red')) {
    unit.hp = 0
    unit.alive = false
  }
  controller.context.finished = true
  controller.context.winner = 'blue'
  const result = controller.finalize(input.battleId)
  const advance = advanceCampaignBattle({ game, result })
  const after = serializePlayerSave(game.save)

  strictEqual(advanceCampaignBattle({ game, result }).kind, 'ignored')
  strictEqual(serializePlayerSave(game.save), after)
  return advance
}

// Transition coverage includes wave → wave, boss → mission, chapter → chapter and final victory.
const game = createGame()
let input = game.prepare()
const persistentController = createArmyBattleController(input)
const worldPositions = new Map()
let waves = 0
let missionTransitions = 0

while (waves < 120) {
  const advance = complete(game, input, persistentController)

  for (const unit of persistentController.context.units.filter(({ side }) => side === 'blue')) {
    const key = persistentController.getUnitKey(unit)
    const worldX = unit.x + persistentController.context.config.heightMap.worldOffsetX

    if (worldPositions.has(key)) {
      ok(Math.abs(worldPositions.get(key) - worldX) < .00001, 'All mission/chapter boundaries retain world positions')
    } else {
      worldPositions.set(key, worldX)
    }
  }

  waves++
  if (advance.kind === 'next-battle') {
    strictEqual(game.save.activeAttempt.battleId, advance.input.battleId)
    if (game.progress().battles.at(-1).missionCompleted === true) {
      strictEqual(waves % 20, 0)
      missionTransitions++
    }
    input = advance.input
  } else {
    strictEqual(advance.kind, 'campaign-completed')
    strictEqual(waves, 120)
    strictEqual(game.save.activeAttempt, null)
  }
}
strictEqual(missionTransitions, 5)
strictEqual(game.progress().campaignStatus, 'completed')
console.log('PASS 120 waves: automatic wave handoffs, five automatic mission transitions, no forks, final stop and stale callback rejection')

const defeated = createGame()
const defeatedInput = defeated.prepare()
const defeatedController = createArmyBattleController(defeatedInput)

strictEqual(defeatedController.prepare().ok, true)
const defeat = defeatedController.finalize(defeatedInput.battleId, 'abandoned')

strictEqual(advanceCampaignBattle({ game: defeated, result: defeat }).kind, 'defeat')
strictEqual(defeated.save.activeAttempt, null)
strictEqual(defeated.progress().encounter, 0)
console.log('PASS defeat does not automatically start another attempt')

// Run the actual Session/runner/store/renderer composition, without browser or WebGL.
const { globals, HeadlessRenderer } = createBrowserEnvironment()
const frames = new Map()
const live = createGame()
let now = 0
let frameId = 0
let nextInput
let finished = 0
let session

Object.assign(globals, {
  structuredClone, crypto: { randomUUID }, performance: { now: () => now },
  requestAnimationFrame: callback => { frames.set(++frameId, callback); return frameId },
  cancelAnimationFrame: id => frames.delete(id)
})
let renderedScene
let renderedCamera
let rendererCount = 0
class PersistentRenderer extends HeadlessRenderer {
  constructor(...args) { super(...args); rendererCount++ }
  render(scene, camera) { renderedScene = scene; renderedCamera = camera; scene.updateMatrixWorld(true) }
}
const createBattleSession = loadSession(globals, PersistentRenderer)
const start = input => {
  session = createBattleSession({ container: globals.document.querySelector('#battle'), config: {
    armySize: 0, armyBattle: input, onRewardKill: live.rewardKill,
    onResult: result => {
      const advance = advanceCampaignBattle({ game: live, result })

      strictEqual(advance.kind, 'next-battle')
      nextInput = advance.input
      finished++
    }
  } })
  session.start()
  session.resume()
}

start(live.prepare())
for (let frame = 0; frame < 30000 && finished < 3; frame++) {
  const callbacks = [...frames.values()]

  now += 1000 / 60
  frames.clear()
  for (const callback of callbacks) {
    callback(now)
  }
  if (nextInput !== undefined && finished < 3) {
    const input = nextInput

    const previousGround = renderedScene.getObjectByName('battlefield-ground')
    const previousCameraX = renderedCamera.position.x
    const survivors = new Map()

    renderedScene.traverse(object => {
      if (typeof object.userData.unitKey === 'string' && object.userData.unitKey.includes('player:nvidra') && object.visible) {
        survivors.set(object.userData.unitKey, { object, x: object.getWorldPosition(object.position.clone()).x })
      }
    })
    ok(survivors.size > 0)
    nextInput = undefined
    session.continueCampaignBattle(input)
    strictEqual(frames.size, 2, 'Keep one runner and one render loop')
    strictEqual(session.getSnapshot().travel, 'waiting')
    for (let travelFrame = 0; travelFrame < 120 && session.getSnapshot().travel !== undefined; travelFrame++) {
      const pausedCallbacks = [...frames.values()]

      now += 1000 / 60
      frames.clear()
      for (const callback of pausedCallbacks) {
        callback(now)
      }
      strictEqual(session.getSnapshot().elapsed, 0, 'Incoming battle stays frozen throughout the pause and camera travel')
      strictEqual(renderedScene.getObjectByName('battlefield-ground'), previousGround)
      renderedScene.traverse(object => {
        const previous = survivors.get(object.userData.unitKey)

        if (previous !== undefined) {
          strictEqual(object, previous.object, 'Survivors keep their GPU objects')
          ok(Math.abs(object.getWorldPosition(object.position.clone()).x - previous.x) < .00001, 'Survivors never teleport during camera travel')
        }
      })
    }
    strictEqual(session.getSnapshot().travel, undefined)
    ok(Math.abs(renderedCamera.position.x - previousCameraX - 24) < .00001)
    strictEqual(rendererCount, 1, 'The same WebGL renderer serves every battle')
  }
}
strictEqual(finished, 3)
strictEqual(live.progress().battles.length, 3)
ok(live.progress().battles.every(({ report }) => report.groups.some(({ damage }) => damage > 0)))
strictEqual(live.progress().encounter, 3)
session.continueCampaignBattle(nextInput)
session.pause()
const stoppedCameraX = renderedCamera.position.x

for (let frame = 0; frame < 120; frame++) {
  const callbacks = [...frames.values()]

  now += 1000 / 60
  frames.clear()
  for (const callback of callbacks) {
    callback(now)
  }
  strictEqual(renderedCamera.position.x, stoppedCameraX)
  strictEqual(session.getSnapshot().travel, 'waiting')
}
session.dispose()
strictEqual(frames.size, 0)
console.log('PASS three real automatically chained Session battles, stored reports, one renderer, persistent survivor meshes/positions, shared road, real camera travel and no retained RAF generations')
