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

  game.selectFaction('rus')
  for (const chest of game.progress().chests) {
    const card = chest.cards.find(({ classId }) => classId === 'archer') ?? chest.cards[0]

    game.chooseCard(chest.id, card.id)
  }
  return game
}
const complete = (game, input) => {
  const controller = createArmyBattleController(input)

  strictEqual(controller.prepare().ok, true)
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

// Transition coverage includes wave → wave, boss → mission, chapter → chapter, fork and final victory.
const game = createGame()
let input = game.prepare()
let waves = 0
let forks = 0
let missionStops = 0

while (waves < 120) {
  const advance = complete(game, input)

  waves++
  if (advance.kind === 'next-battle') {
    strictEqual(game.save.activeAttempt.battleId, advance.input.battleId)
    input = advance.input
  } else if (advance.kind === 'mission-completed') {
    strictEqual(waves % 20, 0)
    strictEqual(game.save.activeAttempt, null)
    strictEqual(game.progress().battles.at(-1).missionCompleted, true)
    missionStops++
    input = game.prepare() // Explicit player start after reviewing the map.
  } else if (advance.kind === 'route-choice') {
    strictEqual(game.save.activeAttempt, null)
    forks++
    const choice = game.progress().pendingEncounterIds[0]

    game.chooseEncounter(choice)
    input = game.prepare()
  } else {
    strictEqual(advance.kind, 'campaign-completed')
    strictEqual(waves, 120)
    strictEqual(game.save.activeAttempt, null)
  }
}
strictEqual(missionStops, 5)
strictEqual(forks, 2)
strictEqual(game.progress().campaignStatus, 'completed')
console.log('PASS 120 waves: automatic wave handoffs, five mission stops, two forks, final stop and stale callback rejection')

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
const createBattleSession = loadSession(globals, HeadlessRenderer)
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

    nextInput = undefined
    session.dispose()
    strictEqual(frames.size, 0)
    start(input)
    strictEqual(frames.size, 2)
  }
}
strictEqual(finished, 3)
strictEqual(live.progress().battles.length, 3)
ok(live.progress().battles.every(({ report }) => report.groups.some(({ damage }) => damage > 0)))
strictEqual(live.progress().encounter, 3)
session.dispose()
strictEqual(frames.size, 0)
console.log('PASS three real automatically chained Session battles, stored reports, no continuation clicks and no retained RAF generations')
