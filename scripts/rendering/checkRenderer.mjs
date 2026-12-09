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
