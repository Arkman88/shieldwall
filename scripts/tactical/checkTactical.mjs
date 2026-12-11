import { strictEqual, deepStrictEqual, ok, throws } from 'node:assert'
import { createModuleLoader } from '../rendering/loadModule.mjs'

const load = createModuleLoader({ structuredClone })
const { legacyTacticalCampaign } = load('src/data/campaigns/tacticalEncounterTemplates.ts')
const campaigns = { borderlands: legacyTacticalCampaign }
const { legacyCampaign } = load('scripts/tactical/fixtures/previousCampaign.ts')
const { getCampaignProgress } = load('src/game/campaigns/getCampaignProgress.ts')
const { getEncounterBriefing } = load('src/game/campaigns/getEncounterBriefing.ts')
const { createPlayerSave } = load('src/game/progression/createPlayerSave.ts')
const { createProgressionGame } = load('src/game/progression/createProgressionGame.ts')
const { createArmyBattleController } = load('src/integration/createArmyBattleController.ts')
const { simulationStep } = load('src/simulation/core/simulationStep.ts')
const { serializePlayerSave } = load('src/game/progression/serializePlayerSave.ts')
const { parsePlayerSave } = load('src/game/progression/parsePlayerSave.ts')
const { isBattleReport } = load('src/game/battles/reports/isBattleReport.ts')
const { createArmyV1Scenario } = load('src/integration/createArmyV1Scenario.ts')
const { createBattleReportCollector } = load('src/game/battles/reports/createBattleReportCollector.ts')
const plain = value => JSON.parse(JSON.stringify(value))
const paths = []
const walk = (id, path = []) => {
  const index = campaigns.borderlands.encounters.findIndex(encounter => encounter.id === id)
  const encounter = campaigns.borderlands.encounters[index]
  const next = encounter.nextEncounterIds ?? [campaigns.borderlands.encounters[index + 1]?.id].filter(Boolean)

  if (next.length > 0) {
    for (const nextId of next) {
      walk(nextId, [...path, id])
    }
  } else {
    strictEqual(encounter.kind, 'boss')
    paths.push([...path, id])
  }
}

walk(campaigns.borderlands.encounters[0].id)
strictEqual(paths.length, 2)
for (const path of paths) {
  strictEqual(path.length, 5)
  strictEqual(new Set(path).size, 5)
}
for (const factionId of ['nvidra', 'indeks']) {
  const game = createProgressionGame({ save: createPlayerSave() })

  game.selectFaction(factionId)
  const before = serializePlayerSave(game.save)

  for (const encounter of campaigns.borderlands.encounters) {
    const briefing = getEncounterBriefing({ playerFactionId: factionId, campaign: 2, encounter })

    strictEqual(briefing.total, encounter.groups.reduce((sum, { count, growthPerCampaign }) => sum + count + 2 * growthPerCampaign, 0))
    ok(briefing.factionName.length > 0)
    ok(encounter.description.length > 0)
    ok(encounter.tacticalHint.length > 0)
  }
  strictEqual(serializePlayerSave(game.save), before)
}
console.log('PASS two routes of five encounters; both factions have complete, side-effect-free scouting with exact scaled counts')

// The collector includes real healing, reflected damage, deaths, and groups existing at battle start.
const input = createArmyV1Scenario({ seed: 77, classes: ['spearman', 'healer'], unitsPerClass: 3 })
const controller = createArmyBattleController({ ...input, playtest: { ...input.playtest, ruleset: 'army-progression-v1' } })

strictEqual(controller.prepare().ok, true)
const initialHp = controller.context.units.reduce((sum, { hp }) => sum + hp, 0)
const original = plain(controller.context.units.map(({ hp, x, z }) => ({ hp, x, z })))
const independentCollector = createBattleReportCollector({ context: controller.context, binding: controller.binding })
const observedKills = new Map()
const observer = {
  ...controller.observer,
  onKill: (unit, target) => {
    controller.observer.onKill(unit, target)
    observedKills.set(target.id, controller.context.elapsed)
  }
}
let steps = 0

independentCollector.collect()
deepStrictEqual(plain(controller.context.units.map(({ hp, x, z }) => ({ hp, x, z }))), original)
while (controller.context.finished === false && steps < 6000) {
  simulationStep(controller.context, .05, observer)
  steps++
}
strictEqual(controller.context.finished, true)
const result = controller.finalize(controller.battleId)
const { report } = result
const damage = report.groups.reduce((sum, row) => sum + row.damage, 0)
const healing = report.groups.reduce((sum, row) => sum + row.healing, 0)
const finalHp = controller.context.units.reduce((sum, { hp }) => sum + hp, 0)

ok(isBattleReport(report))
ok(healing > 0)
ok(Math.abs(damage - (initialHp + healing - finalHp)) < 1e-6)
strictEqual(report.groups.reduce((sum, row) => sum + row.losses, 0), result.participants.filter(({ alive }) => alive === false).length)
for (const group of report.groups) {
  const binding = controller.binding.groups.find(row => row.armyId === group.armyId && row.groupId === group.groupId)
  const units = controller.context.units.filter(({ groupId }) => groupId === binding.runtimeGroupId)
  const expectedLife = units.reduce((sum, unit) => sum + (observedKills.get(unit.id) ?? report.durationSeconds), 0) / units.length

  ok(Math.abs(group.averageLifetimeSeconds - expectedLife) < 1e-9)
}
deepStrictEqual(plain(controller.finalize(controller.battleId)), plain(result))
const corrupt = plain(report)

corrupt.groups[0].losses++
strictEqual(isBattleReport(corrupt), false)
console.log('PASS report conserves actual HP damage/healing, exact casualties/lifetimes and idempotent finalization; collector has no simulation side effects')

// A counterattack can reduce the reflected hit's recipient below the precomputed reflection.
const { tryAttack } = load('src/simulation/combat/tryAttack.ts')
const reflectionInput = createArmyV1Scenario({ seed: 9, classes: ['spearman'], unitsPerClass: 1 })
const reflected = createArmyBattleController({ ...reflectionInput, playtest: { ...reflectionInput.playtest, ruleset: 'army-progression-v1' } })

strictEqual(reflected.prepare().ok, true)
const [attacker, defender] = reflected.context.units

attacker.definition = { ...attacker.definition, dmg: 40, strength: 0, agility: 0, luck: 0, armor: 0, critChance: 0, accuracyBonus: 10 }
defender.definition = { ...defender.definition, dmg: 1, strength: 0, agility: 0, luck: 0, armor: 0, blockChance: .8, blockReduction: .5, counterattackBonus: 1, reflectionChance: .6, reflectionRatio: .5 }
attacker.hp = 10
attacker.max = 10
defender.hp = 1000
defender.max = 1000
attacker.x = 0
attacker.z = 0
defender.x = 1
defender.z = 0
attacker.cooldown = 0
reflected.context.elapsed = 1
tryAttack(reflected.context, attacker, defender, reflected.observer)
const reflectionResult = reflected.observer
const reflectedReport = reflected.finalize(reflected.battleId, 'abandoned').report
const reflectedDamage = reflectedReport.groups.reduce((sum, { damage }) => sum + damage, 0)

ok(Math.abs(reflectedDamage - (1010 - attacker.hp - defender.hp)) < 1e-9)
ok(reflectionResult !== undefined)
console.log('PASS reflection/counterattack report uses actual remaining HP, including lethal damage')


// Complete both actual routes, spend only earned gold, preserve the report across saves.
for (const path of paths) {
  const game = createProgressionGame({ save: createPlayerSave() })

  game.selectFaction('nvidra')
  // Exercise both authored fork paths explicitly; normal runs also include linear variants.
  game.progress().campaignDefinition = structuredClone(campaigns.borderlands)
  for (const chest of game.progress().chests) {
    const card = chest.cards.find(card => card.classId === 'archer') ?? chest.cards[0]

    game.chooseCard(chest.id, card.id)
  }
  for (const [stage, id] of path.entries()) {
    if ((game.progress().pendingEncounterIds?.length ?? 0) > 0) {
      game.chooseEncounter(id)
    }
    strictEqual(game.progress().campaignDefinition.encounters[game.progress().encounter].id, id)
    deepStrictEqual(plain(getCampaignProgress(game.progress())), { total: 5, completed: stage })
    const input = game.prepare()
    const battle = createArmyBattleController(input)
    let steps = 0

    strictEqual(battle.prepare().ok, true)
    const onKill = (unit, target) => {
      battle.observer.onKill(unit, target)
      if (target.side === 'red') {
        const participant = battle.getParticipant(input.battleId, target.id)

        game.rewardKill(input.battleId, participant.unitInstanceId)
      }
    }
    while (battle.context.finished === false && steps < 6000) {
      simulationStep(battle.context, .05, { ...battle.observer, onKill })
      const chest = game.progress().chests.find(({ chosen }) => chosen === null)

      if (chest !== undefined) {
        const card = chest.cards.find(card => card.classId === 'archer') ?? chest.cards[0]

        game.chooseCard(chest.id, card.id)
      }
      steps++
    }
    strictEqual(battle.context.finished, true)
    const result = battle.finalize(input.battleId)

    strictEqual(result.winner, 'blue', `${path.join(' -> ')}: defeat at ${id}`)
    game.finish(result)
    strictEqual(game.roster().formationEditable, true)
    ok(game.progress().battles.at(-1).report.groups.length > 0)
    deepStrictEqual(plain(parsePlayerSave(serializePlayerSave(game.save))), plain(game.save))
    console.log(`PASS route ${path[1]} stage ${stage + 1}: ${id}, ${(steps * .05).toFixed(1)}s, ${Object.keys(game.roster().units).length} acquired warriors`)
  }
  strictEqual(game.progress().campaign, 1)
  strictEqual(game.progress().battles.length, 5)
  const invalidSave = plain(game.save)

  invalidSave.factions.nvidra.battles[0].report.groups[0].damage = -1
  throws(() => parsePlayerSave(JSON.stringify(invalidSave)), /invalid-player-save/)
}
const legacyGame = createProgressionGame({ save: createPlayerSave() })

legacyGame.selectFaction('nvidra')
legacyGame.progress().campaignDefinition = structuredClone(legacyCampaign)
const restoredLegacy = parsePlayerSave(serializePlayerSave(legacyGame.save))

strictEqual(restoredLegacy.factions.nvidra.campaignDefinition.encounters.length, 3)
strictEqual(restoredLegacy.factions.nvidra.campaignDefinition.allowReformation, undefined)
console.log('PASS report persistence/corruption detection and unchanged legacy campaign snapshot')
