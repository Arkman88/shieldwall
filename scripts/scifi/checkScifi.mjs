import { strictEqual, deepStrictEqual, throws, ok } from 'node:assert'
import { readFileSync } from 'node:fs'
import { Sprite, SpriteMaterial, BufferGeometry, Group } from 'three'
import { createModuleLoader } from '../rendering/loadModule.mjs'

const load = createModuleLoader({ structuredClone })
const { factions } = load('src/data/factions/factions.ts')
const corporations = JSON.parse(readFileSync('src/data/corporations/corporations.json', 'utf8'))
const { robotVisualAssets } = load('src/data/visuals/robotVisualAssets.ts')
const { validateRobotVisualAssets } = load('src/game/catalog/validateRobotVisualAssets.ts')
const { resolveFactionVisual } = load('src/integration/resolveFactionVisual.ts')
const { updateUnitSprite } = load('src/rendering/animation/updateUnitSprite.ts')
const { createAnimationController } = load('src/rendering/animation/animationController.ts')
const { createPlayerSave } = load('src/game/progression/createPlayerSave.ts')
const { createProgressionGame } = load('src/game/progression/createProgressionGame.ts')
const { createArmyBattleController } = load('src/integration/createArmyBattleController.ts')
const { serializePlayerSave } = load('src/game/progression/serializePlayerSave.ts')
const { parsePlayerSave } = load('src/game/progression/parsePlayerSave.ts')
const plain = value => JSON.parse(JSON.stringify(value))
const units = Object.values(factions).flatMap(({ units }) => Object.values(units))

const obsoleteSave = createPlayerSave()

obsoleteSave.selectedFactionId = 'rus'
throws(() => parsePlayerSave(JSON.stringify(obsoleteSave)), /invalid-player-save/)
strictEqual(Object.keys(corporations).length, 9)
strictEqual(units.length, 20)
validateRobotVisualAssets()
for (const { id, units } of Object.values(factions)) {
  const game = createProgressionGame({ save: createPlayerSave() })

  game.selectFaction(id)
  for (const chest of game.progress().chests) {
    game.chooseCard(chest.id, chest.cards[0].id)
  }
  const checkpoint = serializePlayerSave(game.save)
  const restored = parsePlayerSave(checkpoint)

  strictEqual(serializePlayerSave(restored), checkpoint)
  strictEqual(restored.selectedFactionId, id)
  const restoredGame = createProgressionGame({ save: restored })
  const input = restoredGame.prepare()
  const controller = createArmyBattleController(input)

  strictEqual(controller.prepare().ok, true)
  strictEqual(input.blueArmyId, `player:${id}`)
  for (const participant of controller.binding.participants) {
    const { side, factionId, classId, runtimeId } = participant
    const visual = controller.getVisualDefinition({ id: runtimeId })
    const asset = robotVisualAssets[factions[factionId].units[classId].id]

    if (side === 'blue') {
      strictEqual(factionId, id)
    } else {
      ok(factionId !== id)
    }
    strictEqual(visual.sprite?.assetId, asset.sprite?.assetId)
    strictEqual(asset.corporationId, factionId)
  }
  for (const definition of Object.values(units)) {
    const asset = robotVisualAssets[definition.id]
    const visual = resolveFactionVisual({ factionId: id, classId: definition.classId, radius: .4 })

    if (asset.status === 'awaiting-art') {
      strictEqual(visual.sprite, undefined)
    } else {
      strictEqual(visual.sprite, asset.sprite)
    }
    ok(definition.description.length > 0)
  }
}
console.log('PASS both pilot saves round-trip exactly; 20 machines use corporate IDs; pending art never selects an unavailable sprite')
console.log('PASS selected corporation survives reload and owns player battle participants and sprites; opponents use the other corporation')

const pending = robotVisualAssets['nvidra:assault-platform']
const spriteDefinition = {
  assetId: 'test-only-robot', frameFiles: ['idle.png', 'walk.png', 'attack.png', 'hit.png', 'block.png', 'death-1.png', 'death-2.png'],
  size: 3, groundAnchor: .05, idle: 0, walk: [1], walkFrameSeconds: .1,
  attack: [2], attackFrameSeconds: .1, hit: [3], hitFrameSeconds: .1, block: 4,
  death: { frames: [5, 6], frameSeconds: .4 }
}

robotVisualAssets['nvidra:assault-platform'] = { ...pending, status: 'ready', sprite: spriteDefinition }
validateRobotVisualAssets()
strictEqual(resolveFactionVisual({ factionId: 'nvidra', classId: 'swordsman', radius: .4 }).sprite, spriteDefinition)
spriteDefinition.death.frames = [999]
throws(validateRobotVisualAssets, /invalid-robot-sprite/)
spriteDefinition.death.frames = [5, 6]
const materials = spriteDefinition.frameFiles.map(() => new SpriteMaterial())
const sprite = new Sprite(materials[0])
const rightGeometry = new BufferGeometry()
const leftGeometry = new BufferGeometry()
const spriteAnimation = {
  spriteDefinition, sprite, materials, rightGeometry, leftGeometry,
  lastCooldown: 0, lastHp: 100, lastHealCooldown: 0, healAt: -Infinity,
  attackAt: -Infinity, hitAt: -Infinity, walkAt: 0, moving: false, deathAt: undefined
}
const unit = { id: 1, x: 0, hp: 0, alive: false, vx: 0, vz: 0, cooldown: 0, attackFlash: 0, knockVx: 0, knockVz: 0 }
const before = plain(unit)
const visual = { mesh: new Group(), model: new Group(), bar: { visible: true }, spriteAnimation }
const animation = createAnimationController()

updateUnitSprite({ unit, spriteAnimation, elapsed: 10 })
strictEqual(sprite.material, materials[5])
updateUnitSprite({ unit, spriteAnimation, elapsed: 10.5 })
strictEqual(sprite.material, materials[6])
updateUnitSprite({ unit, spriteAnimation, elapsed: 10.5 })
strictEqual(sprite.material, materials[6], 'pause uses the same simulation timestamp')
animation.update({ unit, visual, elapsed: 10.5, deltaSeconds: .5 })
strictEqual(visual.mesh.visible, true, 'robot remains visible for the authored death duration')
strictEqual(visual.model.rotation.z, 0, 'authored death is not rotated a second time')
animation.update({ unit, visual, elapsed: 10.9, deltaSeconds: .4 })
strictEqual(visual.mesh.visible, false)
deepStrictEqual(plain(unit), before)
for (const material of materials) {
  material.dispose()
}
rightGeometry.dispose()
leftGeometry.dispose()
robotVisualAssets['nvidra:assault-platform'] = pending
console.log('PASS ready manifest selection, invalid frames rejected, authored death timing/pause and no simulation writes; fixture uses no image files or WebGL')
