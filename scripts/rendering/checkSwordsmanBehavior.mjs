import { strictEqual } from 'node:assert'
import { mkdirSync, writeFileSync } from 'node:fs'
import { Scene } from 'three'
import { createModuleLoader } from './loadModule.mjs'

const load = createModuleLoader({ structuredClone })
const { legacySpriteDefinitions } = load('scripts/rendering/fixtures/legacySpriteDefinitions.ts')
const { createPlayerSave } = load('src/game/progression/createPlayerSave.ts')
const { createProgressionGame } = load('src/game/progression/createProgressionGame.ts')
const { createArmyCommander } = load('src/game/army/createArmyCommander.ts')
const { createArmyBattleController } = load('src/integration/createArmyBattleController.ts')
const { simulationStep } = load('src/simulation/core/simulationStep.ts')
const { createUnitRenderer } = load('src/rendering/units/unitRenderer.ts')
const { createResourceManager } = load('src/rendering/resources/resourceManager.ts')
const { createSimulationRenderView } = load('src/integration/createSimulationRenderView.ts')
const { legacyTacticalCampaign } = load('src/data/campaigns/tacticalEncounterTemplates.ts')
const firstOnly = process.argv.includes('--first-battle')
const builds = firstOnly ? { starter: [['swordsman', 3]], starterMixed: [['swordsman', 3], ['archer', 4]], spearsFirst: [['spearman', 4], ['swordsman', 3]], healerFirst: [['healer', 1], ['swordsman', 3]], archersFirst: [['archer', 4], ['swordsman', 3]], large: [['swordsman', 9]], corner: [['swordsman', 3], ['archer', 4]] } : { swordsmen: [['swordsman', 8]], mixed: [['swordsman', 6], ['archer', 6]], support: [['swordsman', 4], ['archer', 7], ['healer', 1]], axes: [['axeman', 6], ['healer', 1], ['archer', 4]], cavalry: [['light-cavalry', 3], ['heavy-cavalry', 2], ['healer', 1], ['archer', 4]], pikes: [['pikeman', 6], ['healer', 1], ['archer', 4]] }
const results = []
const originalDocument = globalThis.document
const snapshot = value => JSON.stringify(value, (key, item) => Object.prototype.toString.call(item) === '[object Map]' || Object.prototype.toString.call(item) === '[object Set]' ? [...item] : item)

// TextureLoader uses real Three.js materials with inert image I/O; this is not a WebGL test.
globalThis.document = { createElementNS: () => ({ addEventListener: () => {}, removeEventListener: () => {}, set src(value) {} }) }
for (const encounter of (firstOnly ? legacyTacticalCampaign.encounters.slice(0, 1) : legacyTacticalCampaign.encounters)) {
  for (const [build, composition] of Object.entries(builds)) {
    const game = createProgressionGame({ save: createPlayerSave() })
    let nextId = 10000

    game.selectFaction('nvidra')
    game.progress().campaignDefinition = structuredClone(legacyTacticalCampaign)
    const commander = createArmyCommander({ roster: game.roster(), createId: () => `sprite-test:${nextId++}`, ruleset: 'army-progression-v1' })

    for (const [classId, count] of composition) {
      commander.recruit(classId, count, `sprite-test:${classId}`)
    }
    game.organize()
    if (build === 'corner') {
      commander.moveGroup(game.roster().groups.find(group => group.classId === 'swordsman').id, { x: -22, z: -22 })
    }
    game.progress().encounter = legacyTacticalCampaign.encounters.findIndex(({ id }) => id === encounter.id)
    const input = game.prepare()
    const rendered = createArmyBattleController(structuredClone(input))
    const headless = createArmyBattleController(structuredClone(input))
    const resources = createResourceManager()
    const scene = new Scene()
    const renderer = createUnitRenderer({ scene, resources, getVisualDefinition: unit => {
      const definition = rendered.getVisualDefinition(unit)
      const participant = rendered.getParticipant(input.battleId, unit.id)
      const sprite = participant?.factionId === 'nvidra' ? legacySpriteDefinitions[`rus-${participant.classId}-sprite`] : undefined

      return { ...definition, sprite }
    } })
    const stationary = new Map()
    const stalls = []
    let steps = 0
    let comparisons = 0

    strictEqual(rendered.prepare().ok, true)
    strictEqual(headless.prepare().ok, true)
    const view = createSimulationRenderView(rendered.context)

    renderer.update(view, 0)
    strictEqual(snapshot(rendered.context), snapshot(headless.context))
    while (rendered.context.finished === false && steps < 4000) {
      simulationStep(rendered.context, .05, rendered.observer)
      simulationStep(headless.context, .05, headless.observer)
      renderer.update(view, .05)
      steps++
      if (steps % 20 === 0) {
        const context = rendered.context

        strictEqual(snapshot(context), snapshot(headless.context), `${encounter.id}/${build} differs after sprite rendering at ${context.elapsed}s`)
        comparisons++
        for (const unit of context.units.filter(unit => unit.alive && rendered.getParticipant(input.battleId, unit.id)?.classId === 'swordsman' && unit.side === 'blue')) {
          const previous = stationary.get(unit.id)
          const enemies = context.units.filter(enemy => enemy.alive && enemy.side !== unit.side)
          const nearest = Math.min(...enemies.map(enemy => Math.hypot(enemy.x - unit.x, enemy.z - unit.z)))
          const still = previous !== undefined && Math.hypot(unit.x - previous.x, unit.z - previous.z) < .12 && unit.hp === previous.hp && nearest > 2
          const seconds = still ? previous.seconds + 1 : 0
          const group = context.battleGroups.find(group => group.id === unit.groupId)

          stationary.set(unit.id, { x: unit.x, z: unit.z, hp: unit.hp, seconds })
          if (seconds === 5) {
            stalls.push({ time: context.elapsed, id: unit.id, x: unit.x, z: unit.z, nearestEnemy: nearest, targetId: unit.targetId, diagnostic: { ...unit.diagnostic }, groupAnchor: { ...group?.anchor }, groupPosition: { ...group?.pos }, formationOffset: unit.formationOffset })
          }
        }
      }
    }
    renderer.clear()
    strictEqual(resources.stats().textures, 0)
    resources.dispose()
    results.push({ encounter: encounter.id, build, seconds: steps * .05, finished: rendered.context.finished, winner: rendered.context.winner, comparisons, stalls })
    console.log(JSON.stringify({ ...results.at(-1), stalls: stalls.length }))
  }
}
globalThis.document = originalDocument
strictEqual(results.every(({ finished }) => finished), true, 'sampled armies must finish without formation-leash stalemates')
if (firstOnly) {
  strictEqual(results.find(({ build }) => build === 'starter').stalls.length, 0, 'three starting swordsmen must not stall outside attack range')
}
mkdirSync('diagnostics/sprite-regression', { recursive: true })
writeFileSync(`diagnostics/sprite-regression/${firstOnly ? 'first-battle' : 'behavior'}-report.json`, JSON.stringify({ kind: 'headless real simulation and sprite renderer; no WebGL or browser', results }, null, 2) + '\n')
console.log(`PASS: ${results.length} sprite/headless battle pairs, ${results.reduce((sum, result) => sum + result.comparisons, 0)} exact full-state comparisons`)
