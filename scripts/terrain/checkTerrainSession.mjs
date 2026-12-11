import { strictEqual, notStrictEqual, ok } from 'node:assert'
import { createBrowserEnvironment } from '../regression/createBrowserEnvironment.mjs'
import { createModuleLoader } from '../rendering/loadModule.mjs'
import { loadSession } from '../army/loadSession.mjs'

const load = createModuleLoader({ structuredClone })
const { createProgressionGame } = load('src/game/progression/createProgressionGame.ts')
const { createPlayerSave } = load('src/game/progression/createPlayerSave.ts')
const { globals, HeadlessRenderer } = createBrowserEnvironment()
const game = createProgressionGame({ save: createPlayerSave() })
const frames = new Map()
let frameId = 0
let now = 0
let renderedScene
class TerrainRenderer extends HeadlessRenderer {
  render(scene) { renderedScene = scene }
}
const advance = () => {
  const callbacks = [...frames.values()]

  now += 1000 / 60
  frames.clear()
  for (const callback of callbacks) {
    callback(now)
  }
}
const getGround = () => {
  let ground

  renderedScene.traverse(object => {
    if (object.name === 'battlefield-ground') {
      ground = object
    }
  })
  return ground
}

Object.assign(globals, { structuredClone, performance: { now: () => now }, requestAnimationFrame: callback => { frames.set(++frameId, callback); return frameId }, cancelAnimationFrame: id => frames.delete(id) })
game.selectFaction('nvidra')
for (const chest of game.progress().chests) {
  game.chooseCard(chest.id, chest.cards[0].id)
}
{
  const input = game.prepare()
  const createBattleSession = loadSession(globals, TerrainRenderer)
  const session = createBattleSession({ container: globals.document.querySelector('#battle'), config: { armySize: 0, armyBattle: input } })

  session.start()
  advance()
  for (let reset = 0; reset < 5; reset++) {
    const previous = getGround()
    const originalHeights = [...previous.geometry.getAttribute('position').array]
    let disposals = 0

    previous.geometry.addEventListener('dispose', () => disposals++)
    ok(previous.geometry.getAttribute('position').count > 4)
    session.abandonArmyBattle()
    session.nextArmyBattle(`terrain-reset:${reset}`)
    advance()
    strictEqual(disposals, 0, 'Retry retains the shared full-road geometry')
    strictEqual(getGround(), previous)
    strictEqual(JSON.stringify([...getGround().geometry.getAttribute('position').array]), JSON.stringify(originalHeights), 'Retry keeps exactly the same heightfield')
  }
  {
    const geometry = getGround().geometry
    let disposals = 0

    geometry.addEventListener('dispose', () => disposals++)
    session.dispose()
    session.dispose()
    strictEqual(disposals, 1)
    strictEqual(frames.size, 0)
  }
}
console.log('PASS production session heightfield lifecycle: five resets preserve full-road geometry identity, final dispose releases terrain once; no browser or WebGL')
