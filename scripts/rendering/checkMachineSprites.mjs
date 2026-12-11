import { strictEqual, deepStrictEqual, ok } from 'node:assert'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { Scene, Vector3 } from 'three'
import { createModuleLoader } from './loadModule.mjs'

const load = createModuleLoader({ structuredClone })
const { robotVisualAssets } = load('src/data/visuals/robotVisualAssets.ts')
const { bosses } = load('src/data/bosses/bosses.ts')
const { resolveFactionVisual } = load('src/integration/resolveFactionVisual.ts')
const { createArmyV1Scenario } = load('src/integration/createArmyV1Scenario.ts')
const { createArmyBattleController } = load('src/integration/createArmyBattleController.ts')
const { simulationStep } = load('src/simulation/core/simulationStep.ts')
const { createSimulationRenderView } = load('src/integration/createSimulationRenderView.ts')
const { createUnitRenderer } = load('src/rendering/units/unitRenderer.ts')
const { createUnitVisual } = load('src/rendering/units/createUnitVisual.ts')
const { updateUnitSprite } = load('src/rendering/animation/updateUnitSprite.ts')
const { createResourceManager } = load('src/rendering/resources/resourceManager.ts')
const fixtures = [
  { machine: 'quarry', unitId: 'indeks:quarry', classId: 'spearman', bossId: 'indeks:quarry' },
  { machine: 'furnace', unitId: 'indeks:furnace', classId: 'spearman', bossId: 'indeks:furnace' },
  { machine: 'bulldozer', unitId: 'indeks:bulldozer', classId: 'spearman', bossId: 'indeks:bulldozer' },
  { machine: 'singularity', unitId: 'nvidra:singularity', classId: 'spearman', bossId: 'nvidra:singularity' },
  { machine: 'prism', unitId: 'nvidra:prism', classId: 'spearman', bossId: 'nvidra:prism' },
  { machine: 'argus', unitId: 'nvidra:argus', classId: 'spearman', bossId: 'nvidra:argus' },
  { machine: 'proboy', unitId: 'indeks:proboy', classId: 'spearman' },
  { machine: 'rezak', unitId: 'indeks:rezak', classId: 'axeman' },
  { machine: 'molot', unitId: 'indeks:molot', classId: 'maceman' },
  { machine: 'pritsel', unitId: 'indeks:pritsel', classId: 'archer' },
  { machine: 'kasseta', unitId: 'indeks:kasseta', classId: 'thrower' },
  { machine: 'ryvok', unitId: 'indeks:ryvok', classId: 'light-cavalry' },
  { machine: 'taran', unitId: 'indeks:taran', classId: 'heavy-cavalry' },
  { machine: 'kochevnik', unitId: 'indeks:kochevnik', classId: 'horse-archer' },
  { machine: 'gorn', unitId: 'indeks:gorn', classId: 'mage' },
  { machine: 'latka', unitId: 'indeks:latka', classId: 'healer' },
  { machine: 'assault-platform', unitId: 'nvidra:assault-platform', classId: 'swordsman' },
  { machine: 'impulse-interceptor', unitId: 'nvidra:impulse-interceptor', classId: 'spearman' },
  { machine: 'anti-armor-platform', unitId: 'nvidra:anti-armor-platform', classId: 'pikeman' },
  { machine: 'heavy-assault', unitId: 'nvidra:heavy-assault', classId: 'axeman' },
  { machine: 'long-range-platform', unitId: 'nvidra:long-range-platform', classId: 'archer' },
  { machine: 'mobile-mech', unitId: 'nvidra:mobile-mech', classId: 'light-cavalry' },
  { machine: 'heavy-mech', unitId: 'nvidra:heavy-mech', classId: 'heavy-cavalry' },
  { machine: 'command-machine', unitId: 'nvidra:command-machine', classId: 'priest' },
  { machine: 'energy-platform', unitId: 'nvidra:energy-platform', classId: 'mage' },
  { machine: 'repair-drone', unitId: 'nvidra:repair-drone', classId: 'healer' }
]
const requested = process.argv.indexOf('--asset')
const selected = fixtures.filter(({ machine }) => requested < 0 || machine === process.argv[requested + 1])
const snapshot = value => JSON.stringify(value, (key, item) => Object.prototype.toString.call(item) === '[object Map]' || Object.prototype.toString.call(item) === '[object Set]' ? [...item] : item)
const originalDocument = globalThis.document

ok(selected.length > 0)
// Real Three.js sprites/materials with inert image I/O; no browser, image generation or GPU.
globalThis.document = { createElementNS: () => ({ addEventListener() {}, removeEventListener() {}, set src(value) {} }) }
try {
  for (const { machine, unitId, classId, bossId } of selected) {
    const asset = robotVisualAssets[unitId]
    const [factionId] = unitId.split(':')
    const definition = resolveFactionVisual({ factionId, classId, bossId, radius: .4 })
    const manifest = JSON.parse(readFileSync(`public/assets/${asset.sprite.assetId}/manifest.json`, 'utf8'))
    const source = readFileSync(manifest.source)
    const scene = new Scene()
    const resources = createResourceManager()
    const observed = { id: 1, side: 'red', x: 0, z: 0, hp: 100, max: 100, alive: true, cooldown: 0, attackFlash: 0, vx: 0, vz: 0, healCooldown: 0, defenseFlash: 0 }
    const visual = createUnitVisual({ unit: observed, visualDefinition: definition, scene, resources: resources.createScope() })
    const { spriteAnimation } = visual
    const { sprite, materials, spriteDefinition: { idle, walk, attack, hit } } = spriteAnimation
    const worldScale = new Vector3()
    const update = elapsed => {
      const before = snapshot(observed)

      updateUnitSprite({ unit: observed, spriteAnimation, elapsed, targetX: -2 })
      strictEqual(snapshot(observed), before)
    }
    const input = (() => {
      const scenario = createArmyV1Scenario({ seed: 77, classes: ['maceman', 'thrower', 'horse-archer', 'healer', 'swordsman', 'pikeman', 'priest'].includes(classId) ? [classId, 'spearman'] : [classId], unitsPerClass: bossId === undefined ? 3 : 1 })

      if (bossId !== undefined) {
        const { blueArmyId, redArmyId } = scenario
        const bossArmyId = factionId === 'nvidra' ? blueArmyId : redArmyId
        const unit = Object.values(scenario.profile.armies[bossArmyId].units)[0]
        const boss = bosses[factionId].find(({ id }) => id === bossId)

        ok(boss !== undefined)
        scenario.blueArmyId = factionId === 'nvidra' ? redArmyId : blueArmyId
        scenario.redArmyId = bossArmyId
        scenario.boss = { ...boss, factionId, unitInstanceId: unit.id }
      }
      return scenario
    })()
    const rendered = createArmyBattleController(structuredClone(input))
    const headless = createArmyBattleController(structuredClone(input))
    const renderer = createUnitRenderer({ scene, resources, getVisualDefinition: rendered.getVisualDefinition })
    let steps = 0

    strictEqual(createHash('sha256').update(source).digest('hex'), manifest.sourceSha256)
    if (manifest.processedSource !== undefined) {
      const processed = readFileSync(manifest.processedSource)

      strictEqual(createHash('sha256').update(processed).digest('hex'), manifest.processedSourceSha256)
    }
    strictEqual(asset.status, 'partial')
    deepStrictEqual([...asset.missingAnimations], ['block', 'death'])
    strictEqual(definition.scale, 2)
    for (const filename of definition.sprite.frameFiles) {
      const png = readFileSync(`public/assets/${asset.sprite.assetId}/${filename}`)

      strictEqual(png.readUInt32BE(16), manifest.frameSize[0])
      strictEqual(png.readUInt32BE(20), manifest.frameSize[1])
      strictEqual(png[25], 6, 'sprite PNG contains a real RGBA alpha channel')
    }
    scene.updateMatrixWorld(true)
    sprite.getWorldScale(worldScale)
    strictEqual(worldScale.x, definition.sprite.size * 2)
    ok(Math.abs(sprite.center.y - (1 - manifest.groundY / manifest.frameSize[1])) < 1e-12)
    update(0)
    strictEqual(sprite.material, materials[idle])
    strictEqual(sprite.geometry, spriteAnimation.leftGeometry)
    observed.vx = 1
    update(1)
    update(1.25)
    strictEqual(sprite.material, materials[walk[2]])
    observed.vx = 0
    update(1.3)
    strictEqual(sprite.material, materials[idle])
    observed.cooldown = 1
    observed.attackFlash = .16
    update(2)
    strictEqual(sprite.material, materials[attack[0]])
    observed.cooldown = .75
    update(2.25)
    strictEqual(sprite.material, materials[attack[2]])
    update(2.25)
    strictEqual(sprite.material, materials[attack[2]], 'paused simulation time preserves attack pose')
    observed.hp -= 5
    update(2.3)
    strictEqual(sprite.material, materials[hit[0]])
    update(2.43)
    strictEqual(sprite.material, materials[hit[2]])
    update(2.8)
    strictEqual(sprite.material, materials[idle])
    if (definition.sprite.heal !== undefined) {
      const { frames } = definition.sprite.heal

      observed.healCooldown = 1
      update(3)
      strictEqual(sprite.material, materials[frames[0]])
      update(3.25)
      strictEqual(sprite.material, materials[frames[2]])
      update(3.25)
      strictEqual(sprite.material, materials[frames[2]], 'paused repair preserves pose')
      update(3.8)
      strictEqual(sprite.material, materials[idle])
    }
    visual.resources.dispose()
    console.log(`PASS ${machine}: source hashes, ${definition.sprite.frameFiles.length} RGBA frames, ×2, baseline, poses, facing, pause and no writes to observed state`)
    strictEqual(rendered.prepare().ok, true)
    strictEqual(headless.prepare().ok, true)
    for (; rendered.context.finished === false && steps < 2000; steps++) {
      simulationStep(rendered.context, .05, rendered.observer)
      simulationStep(headless.context, .05, headless.observer)
      renderer.update(createSimulationRenderView(rendered.context), .05)
      strictEqual(snapshot(rendered.context), snapshot(headless.context))
    }
    ok(rendered.context.finished)
    deepStrictEqual(JSON.parse(snapshot(rendered.finalize(input.battleId))), JSON.parse(snapshot(headless.finalize(input.battleId))))
    renderer.clear()
    strictEqual(resources.stats().textures, 0)
    strictEqual(resources.stats().materials, 0)
    strictEqual(resources.stats().geometries, 0)
    resources.dispose()
    console.log(`PASS ${machine}: ${steps} exact battle state comparisons, identical BattleResult and zero retained unit resources`)
  }
} finally {
  globalThis.document = originalDocument
}
