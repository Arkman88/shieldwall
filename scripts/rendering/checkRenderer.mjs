import { strictEqual, deepStrictEqual, ok } from 'node:assert'
import { BoxGeometry, MeshBasicMaterial, Scene, Texture, WebGLRenderTarget } from 'three'
import { createProgram, ModuleKind, ModuleResolutionKind, ScriptTarget, flattenDiagnosticMessageText } from 'typescript'
import { createModuleLoader } from './loadModule.mjs'

const program = createProgram(['scripts/rendering/checkRenderTypes.ts'], {
  noEmit: true, strict: true, noUncheckedIndexedAccess: true, skipLibCheck: true,
  target: ScriptTarget.ES2022, module: ModuleKind.ESNext, moduleResolution: ModuleResolutionKind.Bundler
})
const diagnostics = [...program.getSyntacticDiagnostics(), ...program.getSemanticDiagnostics()]
const callbacks = new Map()
let sequence = 0
const load = createModuleLoader({ performance: { now: () => 0 }, requestAnimationFrame: callback => { callbacks.set(++sequence, callback); return sequence }, cancelAnimationFrame: id => callbacks.delete(id) })
const { legacySpriteDefinitions } = load('scripts/rendering/fixtures/legacySpriteDefinitions.ts')
const { createResourceManager } = load('src/rendering/resources/resourceManager.ts')
const { createUnitRenderer } = load('src/rendering/units/unitRenderer.ts')
const { createAnimationController } = load('src/rendering/animation/animationController.ts')
const { createUnitVisual } = load('src/rendering/units/createUnitVisual.ts')
const { createSimulation } = load('src/simulation/core/createSimulation.ts')
const { resetSimulation } = load('src/simulation/core/resetSimulation.ts')
const { simulationStep } = load('src/simulation/core/simulationStep.ts')
const { defaultSimulationConfig } = load('src/game/balance/defaultSimulationConfig.ts')
const { createSimulationRenderView } = load('src/integration/createSimulationRenderView.ts')
const { unitVisualDefinitions } = load('src/rendering/units/unitVisualDefinitions.ts')
const { createRenderLoop } = load('src/rendering/core/renderLoop.ts')
const resources = createResourceManager()
const first = resources.createScope()
const second = resources.createScope()
const shared = first.share('test', () => new BoxGeometry())
let disposals = 0

strictEqual(diagnostics.length, 0, diagnostics.map(({ messageText }) => flattenDiagnosticMessageText(messageText, '\n')).join('\n'))
console.log('PASS: compile-time read-only HP/routes/Maps/Sets/groups; no scheduler or spatial cache in render view')

shared.addEventListener('dispose', () => { disposals++ })
strictEqual(second.share('test', () => { throw new Error('duplicate shared allocation') }), shared)
first.own(shared)
first.dispose()
first.dispose()
strictEqual(disposals, 0, 'one scope cannot release another scope resource')
second.dispose()
strictEqual(disposals, 1)
for (const resource of [new Texture(), new WebGLRenderTarget(1, 1), new MeshBasicMaterial()]) {
  const scope = resources.createScope()
  let count = 0

  resource.addEventListener('dispose', () => { count++ })
  scope.own(resource)
  scope.dispose()
  scope.dispose()
  strictEqual(count, 1)
}
console.log('PASS: reference-counted shared geometry; idempotent scope release; texture/material/render-target ownership')

const config = { ...defaultSimulationConfig, armySize: 100 }
const context = createSimulation(config)
const twin = createSimulation(config)
const view = createSimulationRenderView(context)
const scene = new Scene()
let alternate = false
const renderer = createUnitRenderer({ scene, resources, getVisualDefinition: unit => alternate ? alternateDefinition : unitVisualDefinitions[unit.kind] })
const alternateDefinition = { ...unitVisualDefinitions.infantry, scale: 1.7, heightOffset: .2 }
const snapshot = value => JSON.stringify(value, (key, item) => item instanceof Map || item instanceof Set || Object.prototype.toString.call(item) === '[object Map]' || Object.prototype.toString.call(item) === '[object Set]' ? [...item] : item)
const initial = snapshot(context)

strictEqual(view.units, context.units)
strictEqual(view.units, view.units, 'view does not copy units each read')
renderer.update(view, 0)
strictEqual(renderer.count(), 200)
strictEqual(snapshot(context), initial)
for (let index = 0; index < 300; index++) {
  simulationStep(context, .05)
  simulationStep(twin, .05)
  renderer.update(view, .016)
  strictEqual(snapshot(context), snapshot(twin), `rendering changed simulation at step ${index}`)
}
for (const unit of context.units) {
  const visual = scene.children.find(object => object.userData.unitId === unit.id)
  const bar = visual.children[2]

  strictEqual(visual.position.x, unit.x)
  strictEqual(visual.position.z, unit.z)
  strictEqual(bar.scale.x, Math.max(0, unit.hp / unit.max))
}
const beforeModelSwap = snapshot(context)

alternate = true
renderer.update(view, 0)
strictEqual(snapshot(context), beforeModelSwap, 'model swap cannot change HP/radius/speed/routes/targets')
strictEqual(scene.children[0].children[0].scale.x, 1.7)
renderer.clear()
alternate = false
for (let index = 0; index < 10; index++) {
  resetSimulation(context, config)
  renderer.update(view, 0)
  strictEqual(renderer.count(), 200)
  strictEqual(scene.children.length, 200)
  renderer.clear()
  strictEqual(scene.children.length, 0)
  strictEqual(resources.stats().geometries, 0)
  strictEqual(resources.stats().materials, 0)
  strictEqual(resources.stats().scopes, 0)
}
renderer.update(view, 0)
const removed = context.units.shift()

context.unitById.delete(removed.id)
renderer.update(view, 0)
strictEqual(renderer.count(), 199)
ok(renderer.pickable(view).every(object => object.userData.unitId !== removed.id))
renderer.clear()
console.log('PASS: 200 visuals; 300-step renderer-on/off exact states; positions/HP; model swap; removal/picking; 10 resets with zero retained unit resources')

const unit = context.units[0]
const visual = createUnitVisual({ unit, scene, resources: resources.createScope(), visualDefinition: unitVisualDefinitions[unit.kind] })
const animation = createAnimationController()
const updateAnimation = () => animation.update({ unit, visual, deltaSeconds: .016, elapsed: context.elapsed })

unit.vx = 0
unit.vz = 0
strictEqual(updateAnimation(), 'idle')
unit.vx = 1
strictEqual(updateAnimation(), 'movement')
unit.attackFlash = .16
strictEqual(updateAnimation(), 'attack')
unit.attackFlash = 0
unit.hp -= 10
strictEqual(updateAnimation(), 'hit')
unit.hp += 5
strictEqual(updateAnimation(), 'healing')
unit.knockVx = 2
strictEqual(updateAnimation(), 'knockback')
unit.alive = false
strictEqual(updateAnimation(), 'death')
for (let index = 0; index < 30; index++) { updateAnimation() }
strictEqual(visual.mesh.visible, false)
visual.resources.dispose()
visual.mesh.removeFromParent()
resources.dispose()
resources.dispose()
console.log('PASS: idle/movement/attack/hit/healing/knockback/death transitions and completed death visibility')

let renders = 0
const loop = createRenderLoop(() => { renders++ })
const advance = () => {
  const pending = [...callbacks]

  callbacks.clear()
  for (const [, callback] of pending) { callback(16 * (renders + 1)) }
}

loop.start()
loop.start()
strictEqual(callbacks.size, 1)
advance()
strictEqual(renders, 1)
strictEqual(callbacks.size, 1)
loop.stop()
loop.stop()
strictEqual(callbacks.size, 0)
loop.start()
advance()
strictEqual(renders, 2)
loop.dispose()
loop.dispose()
loop.start()
strictEqual(callbacks.size, 0)
console.log('PASS: independent RAF; repeated start/stop; restart; dispose prevents new frames')


// Selection remains visible independently of debug, and owns only its marker resources.
const { createSelectionRenderer } = load('src/rendering/units/createSelectionRenderer.ts')
const selectionScene = new Scene()
const selectionResources = createResourceManager()
const selectionRenderer = createSelectionRenderer({ scene: selectionScene, resources: selectionResources })
const selectionContext = createSimulation(config)
const selectionView = createSimulationRenderView(selectionContext)
const selectionUnit = selectionContext.units[0]
const beforeSelection = snapshot(selectionContext)

selectionRenderer.update(selectionView, selectionUnit.id)
strictEqual(selectionScene.children[0].visible, true)
strictEqual(selectionScene.children[0].position.x, selectionUnit.x)
strictEqual(selectionScene.children[0].position.z, selectionUnit.z)
strictEqual(snapshot(selectionContext), beforeSelection)
selectionRenderer.update(selectionView, null)
strictEqual(selectionScene.children[0].visible, false)
selectionRenderer.update(selectionView, -1)
strictEqual(selectionScene.children[0].visible, false)
selectionRenderer.dispose()
selectionRenderer.dispose()
strictEqual(selectionScene.children.length, 0)
strictEqual(selectionResources.stats().geometries, 0)
strictEqual(selectionResources.stats().materials, 0)
console.log('PASS: debug-independent selection marker follows unit without mutating simulation, clears invalid selection and releases resources')

// Sprite poses follow simulation time and share textures across units.
const spriteResources = createResourceManager()
const spriteScene = new Scene()
const spriteDefinition = { radius: .43, color: 0xb9c4ce, sprite: legacySpriteDefinitions['rus-swordsman-sprite'] }
const spriteUnit = { ...unit, alive: true, hp: 100, max: 100, cooldown: 0, attackFlash: 0, vx: 0, vz: 0, defenseFlash: 0 }
const originalDocument = globalThis.document

globalThis.document = { createElementNS: () => ({ addEventListener: () => {}, removeEventListener: () => {}, set src(value) {} }) }
const spriteVisual = createUnitVisual({ unit: spriteUnit, scene: spriteScene, resources: spriteResources.createScope(), visualDefinition: spriteDefinition })
const secondSpriteVisual = createUnitVisual({ unit: spriteUnit, scene: spriteScene, resources: spriteResources.createScope(), visualDefinition: spriteDefinition })
const { updateUnitSprite } = load('src/rendering/animation/updateUnitSprite.ts')
const spriteBefore = snapshot(spriteUnit)
const updatePose = elapsed => updateUnitSprite({ unit: spriteUnit, spriteAnimation: spriteVisual.spriteAnimation, elapsed, targetX: spriteUnit.x - 2 })

strictEqual(spriteResources.stats().textures, 16)
strictEqual(spriteVisual.spriteAnimation.materials[0], secondSpriteVisual.spriteAnimation.materials[0])
updatePose(0)
strictEqual(snapshot(spriteUnit), spriteBefore, 'sprite animation cannot mutate combat state')
strictEqual(spriteVisual.spriteAnimation.sprite.geometry, spriteVisual.spriteAnimation.leftGeometry, 'sprite faces its target')
strictEqual(spriteVisual.spriteAnimation.leftGeometry.getAttribute('uv').getX(0), 1 - spriteVisual.spriteAnimation.rightGeometry.getAttribute('uv').getX(0), 'left facing mirrors texture coordinates')
spriteUnit.cooldown = 1
spriteUnit.attackFlash = .16
updatePose(1)
strictEqual(spriteVisual.spriteAnimation.sprite.material, spriteVisual.spriteAnimation.materials[1])
updatePose(1.2)
const pausedMaterial = spriteVisual.spriteAnimation.sprite.material

for (let index = 0; index < 60; index++) {
  updatePose(1.2)
}
strictEqual(spriteVisual.spriteAnimation.sprite.material, pausedMaterial, 'paused simulation cannot advance sprite frames')
updatePose(1.6)
strictEqual(spriteVisual.spriteAnimation.sprite.material, spriteVisual.spriteAnimation.materials[0], 'attack finishes after its flash expires')
spriteUnit.hp = 90
updatePose(1.7)
strictEqual(spriteVisual.spriteAnimation.sprite.material, spriteVisual.spriteAnimation.materials[6])
spriteUnit.defenseFlash = .3
spriteUnit.defenseEvent = 'block'
updatePose(1.71)
strictEqual(spriteVisual.spriteAnimation.sprite.material, spriteVisual.spriteAnimation.materials[7])
spriteUnit.defenseFlash = 0
spriteUnit.vx = 1
updatePose(2.1)
strictEqual(spriteVisual.spriteAnimation.sprite.material, spriteVisual.spriteAnimation.materials[8], 'movement starts at the first walk pose')
updatePose(2.35)
const pausedWalkMaterial = spriteVisual.spriteAnimation.sprite.material

ok(pausedWalkMaterial !== spriteVisual.spriteAnimation.materials[8], 'walking advances through the supplied poses')
for (let index = 0; index < 60; index++) {
  updatePose(2.35)
}
strictEqual(spriteVisual.spriteAnimation.sprite.material, pausedWalkMaterial, 'walk playback freezes with simulation time')
updatePose(2.91)
strictEqual(spriteVisual.spriteAnimation.sprite.material, spriteVisual.spriteAnimation.materials[8], 'walk cycle loops')
spriteUnit.cooldown = 2
updatePose(3)
strictEqual(spriteVisual.spriteAnimation.sprite.material, spriteVisual.spriteAnimation.materials[1], 'attack overrides walking')
spriteUnit.vx = 0
updatePose(4)
strictEqual(spriteVisual.spriteAnimation.sprite.material, spriteVisual.spriteAnimation.materials[0], 'stopping returns to idle')
spriteUnit.vx = 1
updatePose(5)
strictEqual(spriteVisual.spriteAnimation.sprite.material, spriteVisual.spriteAnimation.materials[8], 'new movement restarts the walk cycle')
// Cadence follows speed without resetting the gait; brief navigation stops retain the step.
spriteUnit.vx = .5
updatePose(5.22)
strictEqual(spriteVisual.spriteAnimation.sprite.material, spriteVisual.spriteAnimation.materials[9], 'half speed advances gait by half the simulation interval')
strictEqual(spriteVisual.spriteAnimation.sprite.geometry, spriteVisual.spriteAnimation.rightGeometry, 'walking faces travel even when the target is behind')
spriteUnit.vx = 2
updatePose(5.33)
strictEqual(spriteVisual.spriteAnimation.sprite.material, spriteVisual.spriteAnimation.materials[11], 'acceleration advances the existing phase')
spriteUnit.vx = 0
updatePose(5.38)
strictEqual(spriteVisual.spriteAnimation.sprite.material, spriteVisual.spriteAnimation.materials[11], 'brief stops hold the planted step')
spriteUnit.vx = .04
updatePose(5.4)
strictEqual(spriteVisual.spriteAnimation.moving, false, 'tiny velocity cannot restart a stopped gait')
spriteUnit.vx = 1
updatePose(5.41)
strictEqual(spriteVisual.spriteAnimation.sprite.material, spriteVisual.spriteAnimation.materials[11], 'short stop resumes the same step')
updatePose(5.52)
strictEqual(spriteVisual.spriteAnimation.sprite.material, spriteVisual.spriteAnimation.materials[12], 'resumed gait continues advancing')
spriteUnit.vx = -.01
updatePose(5.53)
strictEqual(spriteVisual.spriteAnimation.sprite.geometry, spriteVisual.spriteAnimation.leftGeometry, 'idle can face its target')
spriteUnit.vx = 0
updatePose(5.8)
strictEqual(spriteVisual.spriteAnimation.sprite.material, spriteVisual.spriteAnimation.materials[0], 'settled stop returns to idle')
const gaitAtFrameRate = frameRate => {
  const state = { ...spriteVisual.spriteAnimation, moving: false, lastElapsed: undefined, lastMovingAt: -Infinity, walkTime: 0 }

  spriteUnit.vx = .7
  for (let index = 0; index <= frameRate; index++) {
    updateUnitSprite({ unit: spriteUnit, spriteAnimation: state, elapsed: 10 + index / frameRate })
  }
  return state.walkTime
}

ok(Math.abs(gaitAtFrameRate(30) - gaitAtFrameRate(144)) < 1e-10, 'cadence covers the same cycle fraction at different render frame rates')
console.log('PASS: speed-dependent continuous gait, travel facing, brief stop recovery, movement threshold and frame-rate independence')
spriteVisual.resources.dispose()
strictEqual(spriteResources.stats().textures, 16, 'second unit retains shared textures')
secondSpriteVisual.resources.dispose()
strictEqual(spriteResources.stats().textures, 0)
strictEqual(spriteResources.stats().materials, 0)
strictEqual(spriteResources.stats().geometries, 0)
// Archer uses the same playback owner with its own eight-shot and six-hit frames.
const archerUnit = { ...spriteUnit, hp: 100, cooldown: 0, attackFlash: 0, vx: 0, vz: 0, defenseFlash: 0 }
const archerVisual = createUnitVisual({ unit: archerUnit, scene: spriteScene, resources: spriteResources.createScope(), visualDefinition: { radius: .38, color: 0x83b77b, sprite: legacySpriteDefinitions['rus-archer-sprite'] } })
const archerState = archerVisual.spriteAnimation
const updateArcher = elapsed => updateUnitSprite({ unit: archerUnit, spriteAnimation: archerState, elapsed, targetX: archerUnit.x + 2 })
const archerBefore = snapshot(archerUnit)

strictEqual(spriteResources.stats().textures, 22)
updateArcher(0)
strictEqual(snapshot(archerUnit), archerBefore, 'archer poses cannot mutate simulation state')
archerUnit.vx = 1
updateArcher(.1)
updateArcher(.35)
strictEqual(archerState.sprite.material, archerState.materials[2], 'archer walks through its own frames')
archerUnit.vx = 0
archerUnit.cooldown = 1
archerUnit.attackFlash = .16
updateArcher(1)
strictEqual(archerState.sprite.material, archerState.materials[8])
archerUnit.attackFlash = 0
updateArcher(1.32)
strictEqual(archerState.sprite.material, archerState.materials[12], 'archer keeps drawing after attackFlash expires')
updateArcher(1.32)
strictEqual(archerState.sprite.material, archerState.materials[12], 'archer shooting freezes while paused')
updateArcher(1.61)
strictEqual(archerState.sprite.material, archerState.materials[0], 'archer recovers after the full shot sequence')
archerUnit.hp = 90
updateArcher(2)
strictEqual(archerState.sprite.material, archerState.materials[16])
updateArcher(2.15)
strictEqual(archerState.sprite.material, archerState.materials[18], 'archer plays multiple hit poses')
updateArcher(2.37)
strictEqual(archerState.sprite.material, archerState.materials[0], 'archer recovers after hit reaction')
archerVisual.resources.dispose()
strictEqual(spriteResources.stats().textures, 0)
strictEqual(spriteResources.stats().materials, 0)
strictEqual(spriteResources.stats().geometries, 0)
console.log('PASS: archer walk/shot/hit sequences, paused shot, idle recovery, simulation independence and texture cleanup')
const healerUnit = { ...archerUnit, hp: 100, max: 120, cooldown: 0, attackFlash: 0, healCooldown: 0 }
const healerVisual = createUnitVisual({ unit: healerUnit, scene: spriteScene, resources: spriteResources.createScope(), visualDefinition: { radius: .38, color: 0x58b8a6, sprite: legacySpriteDefinitions['rus-healer-sprite'] } })
const healerState = healerVisual.spriteAnimation
const updateHealer = elapsed => updateUnitSprite({ unit: healerUnit, spriteAnimation: healerState, elapsed })

updateHealer(0)
healerUnit.hp = 110
updateHealer(.1)
strictEqual(healerState.sprite.material, healerState.materials[0], 'receiving healing cannot start a healer cast')
healerUnit.healCooldown = 1
const healerBefore = snapshot(healerUnit)

updateHealer(1)
strictEqual(snapshot(healerUnit), healerBefore, 'healer cast presentation cannot mutate combat state')
strictEqual(healerState.sprite.material, healerState.materials[8], 'healer cast starts from its own heal cooldown')
healerUnit.healCooldown = .73
updateHealer(1.27)
strictEqual(healerState.sprite.material, healerState.materials[11], 'decreasing cooldown advances rather than restarts the cast')
updateHealer(1.27)
strictEqual(healerState.sprite.material, healerState.materials[11], 'healing animation freezes while paused')
updateHealer(1.7)
strictEqual(healerState.sprite.material, healerState.materials[0], 'healer returns to idle after casting')
healerUnit.healCooldown = 1
updateHealer(2)
strictEqual(healerState.sprite.material, healerState.materials[8], 'another heal restarts the cast')
healerUnit.hp = 95
updateHealer(2.1)
strictEqual(healerState.sprite.material, healerState.materials[16], 'damage reaction overrides healing poses')
healerVisual.resources.dispose()
strictEqual(spriteResources.stats().textures, 0)
strictEqual(spriteResources.stats().materials, 0)
strictEqual(spriteResources.stats().geometries, 0)
console.log('PASS: healer casts from own cooldown; receiving healing, pause, repeated casts, damage priority and resource cleanup')
spriteResources.dispose()
globalThis.document = originalDocument
console.log('PASS: swordsman target facing; attack completion; paused playback; hit/block poses; walk/stop/loop/pause and attack priority; shared textures released after last unit')
