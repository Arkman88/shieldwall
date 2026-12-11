import { mkdirSync, writeFileSync } from 'node:fs'
import { strictEqual, ok } from 'node:assert'
import { createModuleLoader } from '../rendering/loadModule.mjs'

const load = createModuleLoader({ structuredClone })
const { createPlayerSave } = load('src/game/progression/createPlayerSave.ts')
const { createProgressionGame } = load('src/game/progression/createProgressionGame.ts')
const { createArmyCommander } = load('src/game/army/createArmyCommander.ts')
const { createArmyBattleController } = load('src/integration/createArmyBattleController.ts')
const { simulationStep } = load('src/simulation/core/simulationStep.ts')
const { legacyTacticalCampaign } = load('src/data/campaigns/tacticalEncounterTemplates.ts')
const { factions } = load('src/data/factions/factions.ts')
const { unitClasses } = load('src/game/units/unitClasses.ts')
const encounters = process.env.TACTICAL_ENCOUNTERS?.split(',') ?? ['vanguard', 'archers-second', 'cavalry-second', 'support', 'warlord']
const builds = {
  shield: [['swordsman', 6], ['archer', 6]],
  spears: [['spearman', 8], ['archer', 10]],
  raiders: [['light-cavalry', 4], ['archer', 6]],
  support: [['swordsman', 4], ['archer', 7], ['healer', 1]],
  archers: [['archer', 18]]
}
const results = []

for (const seed of [1, 77, 20261210]) {
  for (const encounterId of encounters) {
    for (const [build, composition] of Object.entries(builds)) {
      for (const deployment of ['screened', 'exposed']) {
        const game = createProgressionGame({ save: createPlayerSave() })
        let nextId = 10000

        game.selectFaction('nvidra')
        game.progress().campaignDefinition = structuredClone(legacyTacticalCampaign)
        const army = game.roster()
        const commander = createArmyCommander({ roster: army, createId: () => `playtest:${nextId++}`, ruleset: 'army-progression-v1' })
        const budget = composition.reduce((sum, [classId, count]) => sum + count * 20 * (['common', 'uncommon', 'rare', 'epic', 'legendary'].indexOf(factions.nvidra.units[classId].rarity) + 1), 0)

        strictEqual(budget, 360)
        for (const [classId, count] of composition) {
          commander.recruit(classId, count, `playtest:${classId}`)
        }
        game.organize()
        for (const group of army.groups) {
          const { role } = unitClasses[group.classId]
          const ranged = role === 'ranged' || role === 'support'
          const x = deployment === 'screened' ? ranged ? -22 : -10 : ranged ? -9 : -23
          const z = role === 'support' ? 7 : 0

          commander.moveGroup(group.id, { x, z })
        }
        game.progress().encounter = legacyTacticalCampaign.encounters.findIndex(({ id }) => id === encounterId)
        const input = game.prepare()
        const controller = createArmyBattleController({ ...input, playtest: { ...input.playtest, seed } })
        let steps = 0

        strictEqual(controller.prepare().ok, true)
        while (controller.context.finished === false && steps < 6000) {
          simulationStep(controller.context, .05, controller.observer)
          steps++
        }
        const finished = controller.context.finished
        const result = finished ? controller.finalize(input.battleId) : controller.finalize(input.battleId, 'abandoned')
        const rows = result.report.groups.filter(({ side }) => side === 'blue')

        results.push({ seed, encounterId, build, deployment, budget, finished, winner: result.winner, seconds: Number((steps * .05).toFixed(2)), losses: rows.reduce((sum, { losses }) => sum + losses, 0), damage: Math.round(rows.reduce((sum, { damage }) => sum + damage, 0)), healing: Math.round(rows.reduce((sum, { healing }) => sum + healing, 0)) })
      }
    }
  }
}
ok(results.every(({ finished }) => finished), 'Every sampled encounter must finish within the observation window')
if (encounters.includes('cavalry-second')) {
  ok(results.some(row => row.deployment === 'screened' && row.winner === 'blue' && results.some(other => other.seed === row.seed && other.encounterId === row.encounterId && other.build === row.build && other.deployment === 'exposed' && other.winner === 'red')), 'Deployment must change the outcome of at least one sampled battle')
  ok(results.some(row => row.build === 'archers' && row.winner === 'red' && results.some(other => other.seed === row.seed && other.encounterId === row.encounterId && other.deployment === row.deployment && other.build !== 'archers' && other.winner === 'blue')), 'A mixed army must beat a sampled encounter that defeats all archers at the same budget')
}
mkdirSync('diagnostics/tactical', { recursive: true })
writeFileSync('diagnostics/tactical/playtest.json', JSON.stringify({ note: 'Headless, budget 360 from rarity-based recruitment cost; no talents, fixed army, no mid-battle purchases; 300 simulated seconds is an observation limit, not a game timer.', results }, null, 2) + '\n')
for (const encounterId of encounters) {
  console.log(encounterId, JSON.stringify(Object.fromEntries(Object.keys(builds).map(build => {
    const rows = results.filter(row => row.encounterId === encounterId && row.build === build)

    return [build, { wins: rows.filter(row => row.winner === 'blue' && row.finished).length, screenedLosses: rows.filter(row => row.deployment === 'screened').map(row => row.losses), exposedLosses: rows.filter(row => row.deployment === 'exposed').map(row => row.losses) }]
  }))))
}
console.log(`Headless playtest: ${results.length} battles, ${results.filter(({ finished }) => finished === false).length} observation timeouts.`)
