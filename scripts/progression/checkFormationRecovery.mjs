import { strictEqual, deepStrictEqual, ok, throws } from 'node:assert'
import { createModuleLoader } from '../rendering/loadModule.mjs'

const load = createModuleLoader({ structuredClone })
const { createProgressionGame } = load('src/game/progression/createProgressionGame.ts')
const { createPlayerSave } = load('src/game/progression/createPlayerSave.ts')
const { createArmyCommander } = load('src/game/army/createArmyCommander.ts')
const { createArmyBattleController } = load('src/integration/createArmyBattleController.ts')
const { prepareBattle } = load('src/game/battles/prepareBattle.ts')
const { factions } = load('src/data/factions/factions.ts')
const { legacyTacticalCampaign } = load('src/data/campaigns/tacticalEncounterTemplates.ts')
const { serializePlayerSave } = load('src/game/progression/serializePlayerSave.ts')
const { parsePlayerSave } = load('src/game/progression/parsePlayerSave.ts')
const { fitProgressionArmy } = load('src/game/progression/fitProgressionArmy.ts')
const plain = value => JSON.parse(JSON.stringify(value))

for (const factionId of ['nvidra', 'indeks']) {
  for (const unitsPerClass of [12, 24]) {
    const game = createProgressionGame({ save: createPlayerSave() })
    let sequence = 0

    game.selectFaction(factionId)
    {
      const roster = game.roster()
      const commander = createArmyCommander({ roster, ruleset: 'army-progression-v1', createId: () => `legacy:${factionId}:${++sequence}` })

      for (const [index, classId] of Object.keys(factions[factionId].units).entries()) {
        const ids = commander.recruit(classId, unitsPerClass, `old:${classId}`)

        commander.createGroup(classId, ids, { anchor: { x: -17 - Math.floor(index / 5) * 9, z: (index % 5 - 2) * 7 }, columns: 4, gapMeters: .3 })
      }
      // Simulate a persisted locked expedition rather than requiring the player to abandon it.
      roster.formationEditable = false
      {
        const originalUnits = JSON.stringify(roster.units)
        const originalAcquisitions = JSON.stringify(roster.acquisitions)
        const originalGroupIds = roster.groups.map(({ id }) => id)
        const originalProgress = { campaign: game.progress().campaign, encounter: game.progress().encounter, gold: game.progress().wallet.gold }
        const input = game.prepare()
        const controller = createArmyBattleController(input)

        strictEqual(prepareBattle(input).ok, true)
        strictEqual(controller.prepare().ok, true)
        strictEqual(JSON.stringify(roster.units), originalUnits)
        strictEqual(JSON.stringify(roster.acquisitions), originalAcquisitions)
        deepStrictEqual(plain(roster.groups.map(({ id }) => id)), plain(originalGroupIds))
        deepStrictEqual({ campaign: game.progress().campaign, encounter: game.progress().encounter, gold: game.progress().wallet.gold }, originalProgress)
        strictEqual(controller.binding.participants.filter(({ side }) => side === 'blue').length, unitsPerClass * Object.keys(factions[factionId].units).length)
        game.finish(controller.finalize(input.battleId, 'abandoned'))
        parsePlayerSave(serializePlayerSave(game.save))
      }
    }
  }
}
{
  const game = createProgressionGame({ save: createPlayerSave() })

  game.selectFaction('nvidra')
  game.chooseCard(game.progress().chests[0].id, game.progress().chests[0].cards[0].id)
  game.organize()
  game.roster().groups[0].placement.anchor = { x: -10, z: 0 }
  {
    const original = JSON.stringify(game.roster().groups)
    const input = game.prepare()

    strictEqual(JSON.stringify(game.roster().groups), original, 'A valid custom layout remains intact')
    strictEqual(prepareBattle(input).ok, true)
  }
}
for (const factionId of ['nvidra', 'indeks']) {
  const game = createProgressionGame({ save: createPlayerSave() })

  game.selectFaction(factionId)
  for (const chest of game.progress().chests) {
    game.chooseCard(chest.id, chest.cards[0].id)
  }
  game.organize()
  game.progress().campaignDefinition = structuredClone(legacyTacticalCampaign)
  game.progress().encounter = legacyTacticalCampaign.encounters.length - 1
  // A legacy authored encounter can have invalid anchors after changing spacing/boss dimensions.
  for (const group of game.progress().campaignDefinition.encounters.at(-1).groups) {
    group.placement = { anchor: { x: -10, z: 0 }, columns: 1, gapMeters: 1.6 }
  }
  {
    const playerLayout = JSON.stringify(game.roster().groups)
    const input = game.prepare()
    const controller = createArmyBattleController(input)

    strictEqual(controller.prepare().ok, true)
    strictEqual(JSON.stringify(game.roster().groups), playerLayout, 'Enemy layout repair leaves the valid player layout alone')
    strictEqual(controller.binding.participants.filter(({ side }) => side === 'red').length, legacyTacticalCampaign.encounters.at(-1).groups.reduce((total, { count }) => total + count, 0))
    ok(controller.getBossSnapshot() !== null)
  }
}
{
  const game = createProgressionGame({ save: createPlayerSave() })

  game.selectFaction('nvidra')
  game.chooseCard(game.progress().chests[0].id, game.progress().chests[0].cards[0].id)
  game.organize()
  {
    const before = JSON.stringify(game.roster())

    strictEqual(fitProgressionArmy({ roster: game.roster(), arena: { x: .1, z: .1 } }), false)
    strictEqual(JSON.stringify(game.roster()), before, 'Impossible packing is atomic')
  }
  delete game.progress().campaignDefinition.encounters[0].terrain
  game.progress().campaignDefinition.encounters[0].arena = { x: .1, z: .1 }
  {
    const attempts = game.progress().attempts

    for (let retry = 0; retry < 3; retry++) {
      throws(() => game.prepare(), /Армия не помещается/)
      strictEqual(Object.keys(game.save.profile.armies).filter(id => id.startsWith('enemy:')).length, 0)
      strictEqual(game.progress().attempts, attempts)
      strictEqual(game.save.activeAttempt, null)
    }
  }
}
{
  const game = createProgressionGame({ save: createPlayerSave() })

  game.selectFaction('nvidra')
  game.chooseCard(game.progress().chests[0].id, game.progress().chests[0].cards[0].id)
  game.organize()
  Object.values(game.roster().units)[0].individualModifiers.push({ id: 'invalid-radius', stat: 'radius', operation: 'multiply', value: 0 })
  {
    const layout = JSON.stringify(game.roster().groups)

    throws(() => game.prepare(), /некорректный состав или характеристики/)
    strictEqual(JSON.stringify(game.roster().groups), layout, 'Layout repair must not mask invalid stats')
    strictEqual(game.progress().attempts, 0)
    strictEqual(game.save.activeAttempt, null)
    strictEqual(Object.keys(game.save.profile.armies).filter(id => id.startsWith('enemy:')).length, 0)
  }
}
console.log('PASS automatic recovery: 120/240-unit legacy armies, locked attempts, valid manual layouts, invalid enemy/boss layouts, exact army preservation, save round-trip and atomic impossible packing without enemy leaks')
