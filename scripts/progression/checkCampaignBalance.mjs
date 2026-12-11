import { strictEqual, ok } from 'node:assert'
import { mkdirSync, writeFileSync } from 'node:fs'
import { createModuleLoader } from '../rendering/loadModule.mjs'

const load = createModuleLoader({ structuredClone })
const { createPlayerSave } = load('src/game/progression/createPlayerSave.ts')
const { createProgressionGame } = load('src/game/progression/createProgressionGame.ts')
const { createArmyBattleController } = load('src/integration/createArmyBattleController.ts')
const { simulationStep } = load('src/simulation/core/simulationStep.ts')
const results = []

for (const factionId of ['nvidra', 'indeks']) {
  for (const seed of [1, 77, 20261210]) {
    const game = createProgressionGame({ save: createPlayerSave() })
    const rows = []
    let defeats = 0

    game.selectFaction(factionId)
    for (let attempt = 0; attempt < 60 && game.progress().campaign === 0; attempt++) {
      const chests = game.progress().chests.filter(({ chosen }) => chosen === null)

      for (const chest of chests) {
        const units = Object.values(game.roster().units)
        const ranged = units.filter(({ classId }) => classId === 'archer').length
        const card = chest.cards.find(({ classId }) => classId === (ranged < units.length / 2 ? 'archer' : 'spearman')) ?? chest.cards[0]

        game.chooseCard(chest.id, card.id)
      }
      game.organize()
      const wave = game.progress().encounter + 1
      const input = game.prepare()
      const controller = createArmyBattleController({ ...input, playtest: { ...input.playtest, seed } })
      let steps = 0

      strictEqual(controller.prepare().ok, true)
      while (controller.context.finished === false && steps < 6000) {
        simulationStep(controller.context, .05, { onKill: (_unit, target) => {
          if (target.side === 'red') {
            game.rewardKill(input.battleId, controller.getParticipant(input.battleId, target.id).unitInstanceId)
          }
        } })
        steps++
      }
      ok(controller.context.finished, `${factionId}/${seed}/wave ${wave}: battle stalled`)
      const result = controller.finalize(input.battleId)

      game.finish(result)
      rows.push({ wave, winner: result.winner, level: game.progress().hero.level, chests: game.progress().purchasedChests, units: Object.keys(game.roster().units).length })
      if (result.winner === 'red') {
        defeats++
        game.endCampaignAttempt()
      }
    }
    ok(game.progress().campaign > 0, `${factionId}/${seed}: basic recruitment must complete the first mission within three attempts without talents`)
    ok(game.progress().hero.level <= 12, `${factionId}/${seed}: first-mission XP snowball`)
    ok(game.progress().purchasedChests <= 18, `${factionId}/${seed}: first-mission recruitment snowball`)
    results.push({ factionId, seed, defeats, completed: game.progress().campaign > 0, rows })
  }
}
mkdirSync('diagnostics/progression', { recursive: true })
writeFileSync('diagnostics/progression/campaign-balance.json', JSON.stringify({ note: 'First mission, automatic formation, mixed recruitment, no talents; three combat seeds per faction. Later missions are not simulated here.', results }, null, 2) + '\n')
for (const { factionId, seed, defeats, completed, rows } of results) {
  console.log(JSON.stringify({ factionId, seed, defeats, completed, final: rows.at(-1) }))
}
console.log('PASS first-mission reachability and bounded XP/recruitment across both factions')
