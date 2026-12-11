import { strictEqual, deepStrictEqual, throws } from 'node:assert'
import { createModuleLoader } from '../rendering/loadModule.mjs'

const load = createModuleLoader({ structuredClone })
const { campaigns } = load('src/data/campaigns/campaigns.ts')
const { legacyTacticalCampaign } = load('src/data/campaigns/tacticalEncounterTemplates.ts')
const actualCampaign = campaigns.borderlands

campaigns.borderlands = structuredClone(legacyTacticalCampaign)
const { createPlayerSave } = load('src/game/progression/createPlayerSave.ts')
const { createProgressionGame } = load('src/game/progression/createProgressionGame.ts')
const { createCampaignRun } = load('src/game/campaigns/createCampaignRun.ts')
const { getCampaignProgress } = load('src/game/campaigns/getCampaignProgress.ts')
const { validateCampaign } = load('src/game/campaigns/validateCampaign.ts')
const { createArmyBattleController } = load('src/integration/createArmyBattleController.ts')
const { parsePlayerSave } = load('src/game/progression/parsePlayerSave.ts')
const { serializePlayerSave } = load('src/game/progression/serializePlayerSave.ts')
const definition = campaigns.borderlands
const expectedVariants = ['archers-road', 'crossroads', 'cavalry-road']
const source = JSON.stringify(definition)

for (let completed = 0; completed < 6; completed++) {
  const run = createCampaignRun({ definition, completedCampaigns: completed })

  strictEqual(run.routeVariantId, expectedVariants[completed % 3])
  strictEqual(run.encounters[0].nextEncounterIds.length, completed % 3 === 1 ? 2 : 1)
  strictEqual(getCampaignProgress({ campaignDefinition: run, encounter: 0 }).total, 5)
  validateCampaign(run)
}
strictEqual(JSON.stringify(definition), source)
throws(() => validateCampaign({ ...definition, routeVariants: [] }), /invalid-campaign-routes/)
throws(() => validateCampaign({ ...definition, routeVariants: [{ id: 'broken', nextEncounterOverrides: { missing: ['warlord'] } }] }), /invalid-campaign-route/)
throws(() => validateCampaign({ ...definition, routeVariants: [{ id: 'loop', nextEncounterOverrides: { vanguard: ['vanguard'] } }] }), /invalid-encounter/)
console.log('PASS first run is linear; deterministic variants include both linear orders and occasional fork, with five stages and immutable source')

const game = createProgressionGame({ save: createPlayerSave() })

game.selectFaction('nvidra')
for (const chest of game.progress().chests) {
  game.chooseCard(chest.id, chest.cards[0].id)
}
for (let run = 0; run < 3; run++) {
  const variantId = game.progress().campaignDefinition.routeVariantId

  strictEqual(variantId, expectedVariants[run])
  game.endCampaignAttempt()
  strictEqual(game.progress().campaignDefinition.routeVariantId, variantId)
  for (let stage = 0; stage < 5; stage++) {
    const input = game.prepare()
    const controller = createArmyBattleController(input)

    strictEqual(controller.prepare().ok, true)
    // This is a transition test: combat balance is exercised by checkTactical/playtestTactical.
    for (const unit of controller.context.units.filter(({ side }) => side === 'red')) {
      unit.hp = 0
      unit.alive = false
    }
    controller.context.finished = true
    controller.context.winner = 'blue'
    game.finish(controller.finalize(input.battleId))
    const hasChoice = (game.progress().pendingEncounterIds?.length ?? 0) > 0

    strictEqual(hasChoice, run === 1 && stage === 0)
    if (stage < 4) {
      const checkpoint = serializePlayerSave(game.save)
      const restored = createProgressionGame({ save: parsePlayerSave(checkpoint) })

      strictEqual(restored.progress().campaignDefinition.routeVariantId, variantId)
      deepStrictEqual(JSON.parse(JSON.stringify(restored.progress().campaignDefinition)), JSON.parse(JSON.stringify(game.progress().campaignDefinition)))
      if (hasChoice) {
        throws(() => game.prepare())
        const choice = game.progress().pendingEncounterIds[1]

        game.chooseEncounter(choice)
        strictEqual(game.progress().campaignDefinition.encounters[game.progress().encounter].id, choice)
      }
    }
  }
  strictEqual(game.progress().campaign, run + 1)
  strictEqual(game.progress().campaignStatus, 'completed')
  if (run < 2) {
    game.selectCampaign('borderlands')
  }
}
console.log('PASS normal progression alternates linear/fork/linear; only actual forks require input, retry and saved runs keep the chosen variant')

// Updating route rules must not alter an existing saved expedition.
const checkpoint = serializePlayerSave(game.save)
const originalVariants = campaigns.borderlands.routeVariants

campaigns.borderlands.routeVariants = [...originalVariants].reverse()
const restored = createProgressionGame({ save: parsePlayerSave(checkpoint) })

strictEqual(JSON.stringify(restored.progress().campaignDefinition), JSON.stringify(game.progress().campaignDefinition))
campaigns.borderlands.routeVariants = originalVariants
const oldSave = JSON.parse(checkpoint)

delete oldSave.factions.nvidra.campaignDefinition.routeVariants
delete oldSave.factions.nvidra.campaignDefinition.routeVariantId
oldSave.factions.nvidra.campaignDefinition.encounters = structuredClone(definition.encounters)
oldSave.factions.nvidra.campaignDefinition.version = 2
const oldRun = createProgressionGame({ save: parsePlayerSave(JSON.stringify(oldSave)) })

strictEqual(oldRun.progress().campaignDefinition.encounters[0].nextEncounterIds.length, 2)
strictEqual(oldRun.progress().campaignDefinition.routeVariantId, undefined)
console.log('PASS new catalog rules leave existing snapshots intact; older expeditions without variant fields still load')

campaigns.borderlands = actualCampaign
