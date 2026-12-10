import { strictEqual, deepStrictEqual, ok, throws } from 'node:assert'
import { createModuleLoader } from '../rendering/loadModule.mjs'

const load = createModuleLoader({ structuredClone })
const { factions } = load('src/data/factions/factions.ts')
const { unitClasses } = load('src/game/units/unitClasses.ts')
const { unitAppearances } = load('src/data/visuals/unitAppearances.ts')
const { factionAppearances } = load('src/data/visuals/factionAppearances.ts')
const { behaviorDefinitions } = load('src/game/units/behaviorDefinitions.ts')
const { campaigns } = load('src/data/campaigns/campaigns.ts')
const { evolutions } = load('src/data/evolutions/evolutions.ts')
const { progressionConfig } = load('src/game/progression/progressionConfig.ts')
const { createPlayerSave } = load('src/game/progression/createPlayerSave.ts')
const { createProgressionGame } = load('src/game/progression/createProgressionGame.ts')
const { serializePlayerSave } = load('src/game/progression/serializePlayerSave.ts')
const { parsePlayerSave } = load('src/game/progression/parsePlayerSave.ts')
const { createArmyCommander } = load('src/game/army/createArmyCommander.ts')
const { createArmyBattleController } = load('src/integration/createArmyBattleController.ts')
const { validateGameCatalogs } = load('src/game/catalog/validateGameCatalogs.ts')
const { validateCampaign } = load('src/game/campaigns/validateCampaign.ts')
const { validateAbilities } = load('src/simulation/abilities/validateAbilities.ts')
const { updateUnitAbilities } = load('src/simulation/abilities/updateUnitAbilities.ts')
const { resolveUnitDefinition } = load('src/simulation/definitions/resolveUnitDefinition.ts')
const { simulationStep } = load('src/simulation/core/simulationStep.ts')
const { settleReward } = load('src/game/progression/settleReward.ts')
const plain = value => JSON.parse(JSON.stringify(value))
const game = createProgressionGame({ save: createPlayerSave() })

game.selectFaction('rus')
for (const chest of game.progress().chests) {
  game.chooseCard(chest.id, chest.cards[0].id)
}
settleReward({ progress: game.progress(), transaction: { id: 'fixture-xp', gold: 100, xp: 100, reason: 'fixture' } })
createProgressionGame({ save: game.save })
const checkpoint = serializePlayerSave(game.save)
const legacy = JSON.parse(checkpoint)

legacy.schemaVersion = 1
delete legacy.contentVersion
for (const progress of Object.values(legacy.factions)) {
  if (progress !== null) {
    delete progress.xpCurve
    delete progress.campaignDefinition
    for (const transaction of progress.wallet.transactions) {
      transaction.id = transaction.id.replace('gold-chest:', 'purchase:')
    }
    for (const chest of progress.chests) {
      delete chest.offer
    }
  }
}
const legacyJson = JSON.stringify(legacy)
const originalConfig = plain(progressionConfig)
const originalRusUnits = { ...factions.rus.units }

// Simulate a content update: different pool order/rarities, prices, XP and campaign length.
progressionConfig.cards = 5
progressionConfig.chestBasePrice = 999
progressionConfig.chestPriceIncrease = 100
progressionConfig.xpBase = 999
progressionConfig.xpPerLevel = 777
progressionConfig.recruitCounts.common = 40
factions.rus.units.archer = { ...factions.rus.units.archer, rarity: 'legendary' }
campaigns.borderlands.encounters = [campaigns.borderlands.encounters.at(-1)]
const restored = parsePlayerSave(checkpoint)
const migrated = parsePlayerSave(legacyJson)

deepStrictEqual(plain(restored), JSON.parse(checkpoint))
strictEqual(migrated.schemaVersion, 2)
strictEqual(migrated.factions.rus.chests[0].cards[0].count, legacy.factions.rus.chests[0].cards[0].count)
strictEqual(migrated.factions.rus.xpCurve.base, 30)
strictEqual(migrated.factions.rus.campaignDefinition.encounters.length, 3)
strictEqual(JSON.stringify(legacy), legacyJson)
settleReward({ progress: restored.factions.rus, transaction: { id: 'after-update', gold: 0, xp: 50, reason: 'fixture' } })
ok(restored.factions.rus.hero.level > JSON.parse(checkpoint).factions.rus.hero.level)
const corrupt = JSON.parse(checkpoint)

corrupt.factions.rus.chests[0].cards[0].count++
throws(() => parsePlayerSave(JSON.stringify(corrupt)), /invalid-player-save/)
corrupt.schemaVersion = 99
throws(() => parsePlayerSave(JSON.stringify(corrupt)), /invalid-player-save/)
Object.assign(progressionConfig, originalConfig)
factions.rus.units = originalRusUnits
campaigns.borderlands = JSON.parse(checkpoint).factions.rus.campaignDefinition
console.log('PASS v1 → v2 migration and v2 saves survive changed offers, rarity, prices, XP and campaign catalog; corrupt saves rejected')

// Register content only: no production switch statements or save parser edits.
unitClasses.sentinel = { ...unitClasses.swordsman, id: 'sentinel', behaviorId: 'fixture-standoff', visualId: 'fixture-sentinel' }
unitAppearances['fixture-sentinel'] = { color: 0xabcdef, weapon: 'mace' }
behaviorDefinitions['fixture-standoff'] = { ...behaviorDefinitions.archer }
factionAppearances['fixture-clan'] = { style: 'horde', colorXor: 0x101010 }
factions['fixture-clan'] = {
  ...factions.rus, id: 'fixture-clan', name: 'Fixture clan', visualId: 'fixture-clan',
  economyEffects: [{ kind: 'economy', event: 'chest-discount', value: 10 }, { kind: 'economy', event: 'chest-value', value: 10 }],
  units: { sentinel: { ...factions.rus.units.swordsman, id: 'custom-unit-id', factionId: 'fixture-clan', classId: 'sentinel', visualId: 'fixture-sentinel' } }
}
evolutions['fixture-evolution'] = {
  id: 'fixture-evolution', name: 'Fixture', classes: ['sentinel'], visualId: 'fixture-sentinel',
  modifiers: [{ id: 'damage', stat: 'dmg', operation: 'multiply', value: 2 }],
  abilities: [{ id: 'renew', trigger: 'interval', cooldownSeconds: 2, target: 'self', range: 0, maxTargets: 1, effects: [{ type: 'heal', amount: 5 }] }]
}
const phase = {
  id: 'fixture-rage', trigger: 'health-below', healthRatio: .5, once: true, cooldownSeconds: 1,
  target: 'self', range: 0, maxTargets: 1,
  effects: [{ type: 'stat', stat: 'dmg', operation: 'multiply', value: 3, durationSeconds: 2 }]
}
const encounter = {
  id: 'duel', name: 'Duel', kind: 'battle', enemyFaction: 'fixture-clan',
  groups: [{ classId: 'sentinel', count: 1, growthPerCampaign: 0, placement: { anchor: { x: -15, z: 0 }, columns: 1, gapMeters: .3 } }],
  arena: { x: 45, z: 24 }, reward: { gold: 23, firstVictoryGold: 31 }
}

campaigns.fixture = { id: 'fixture', version: 1, name: 'Fixture campaign', encounters: [encounter, { ...encounter, id: 'boss', kind: 'boss', groups: [{ ...encounter.groups[0], leaderAbilities: [phase] }] }], reward: { gold: 17, xp: 21, chests: 0 } }
validateGameCatalogs()
throws(() => validateCampaign({ ...campaigns.fixture, encounters: [encounter] }), /invalid-campaign/)
throws(() => validateCampaign({ ...campaigns.fixture, encounters: [encounter, encounter] }), /invalid-campaign/)
throws(() => validateAbilities([{ ...phase, cooldownSeconds: 0 }]), /invalid-ability/)
throws(() => validateAbilities([{ ...phase, effects: [{ type: 'stat', stat: 'radius', operation: 'multiply', value: 2, durationSeconds: 3 }] }]), /invalid-ability/)
const fixtureGame = createProgressionGame({ save: createPlayerSave() })

fixtureGame.selectFaction('fixture-clan')
strictEqual(fixtureGame.chestThreshold, 18)
for (const chest of fixtureGame.progress().chests) {
  fixtureGame.chooseCard(chest.id, chest.cards[0].id)
}
fixtureGame.organize()
fixtureGame.selectCampaign('fixture')
const commander = createArmyCommander({ roster: fixtureGame.roster(), createId: () => 'unused', ruleset: 'army-progression-v1' })
const evolvedId = Object.keys(fixtureGame.roster().units)[0]
const evolvedUnit = fixtureGame.roster().units[evolvedId]

evolvedUnit.healthCheckpoint.hp /= 2
commander.evolve(evolvedId, 'fixture-evolution')
commander.evolve(evolvedId, 'fixture-evolution')
strictEqual(evolvedUnit.evolutionIds.length, 1)
strictEqual(evolvedUnit.healthCheckpoint.hp / evolvedUnit.healthCheckpoint.maxHp, .5)
deepStrictEqual(plain(parsePlayerSave(serializePlayerSave(fixtureGame.save))), plain(fixtureGame.save))
for (let index = 0; index < 2; index++) {
  const input = fixtureGame.prepare()
  const controller = createArmyBattleController(input)

  strictEqual(input.arena.x, 45)
  strictEqual(controller.prepare().ok, true)
  const context = controller.context
  const evolvedRuntimeId = controller.getRuntimeId(input.battleId, fixtureGame.roster().id, evolvedId)
  const evolved = context.unitById.get(evolvedRuntimeId)
  const enemy = context.units.find(unit => unit.side === 'red')
  const ordinary = context.units.find(unit => unit.side === 'blue' && unit.id !== evolvedRuntimeId)

  strictEqual(evolved.behaviorId, 'fixture-standoff')
  strictEqual(evolved.definition.dmg, ordinary.definition.dmg * 2)
  strictEqual(evolved.abilities[0].id, 'evolution:fixture-evolution:renew')
  strictEqual(controller.getVisualDefinition(evolved).weapon, 'mace')
  throws(() => fixtureGame.selectCampaign('borderlands'), /locked/)
  if (index === 1) {
    enemy.hp = enemy.max * .4
    updateUnitAbilities({ context, unit: enemy })
    strictEqual(resolveUnitDefinition(enemy, context.config.unitDefinitions).dmg, enemy.definition.dmg * 3)
    context.elapsed = 3
    updateUnitAbilities({ context, unit: enemy })
    strictEqual(resolveUnitDefinition(enemy, context.config.unitDefinitions).dmg, enemy.definition.dmg)
    strictEqual(enemy.abilityRuntime['fixture-rage'].uses, 1)
  }
  enemy.hp = 0
  enemy.alive = false
  simulationStep(context, .05)
  const result = controller.finalize(input.battleId)

  fixtureGame.finish(result)
  const gold = fixtureGame.progress().wallet.gold

  fixtureGame.finish(result)
  strictEqual(fixtureGame.progress().wallet.gold, gold)
  deepStrictEqual(plain(parsePlayerSave(serializePlayerSave(fixtureGame.save))), plain(fixtureGame.save))
}
strictEqual(fixtureGame.progress().campaign, 1)
strictEqual(fixtureGame.progress().encounter, 0)
console.log('PASS third faction, new class/behavior/appearance, faction economy, evolution, custom placements, two-encounter campaign and boss phase through production pipeline')

// Exercise generic effect execution and its isolation from other battles.
fixtureGame.selectCampaign('fixture')
const abilityInput = fixtureGame.prepare()
const abilityController = createArmyBattleController(abilityInput)

strictEqual(abilityController.prepare().ok, true)
const context = abilityController.context
const source = context.units.find(unit => unit.side === 'blue')
const target = context.units.find(unit => unit.side === 'red')
let kills = 0
let healed = 0

source.abilities = [
  { id: 'strike', trigger: 'interval', cooldownSeconds: 2, target: 'enemies', range: 100, maxTargets: 1, effects: [{ type: 'damage', amount: 99999 }] },
  { id: 'restore', trigger: 'interval', cooldownSeconds: 2, target: 'self', range: 0, maxTargets: 1, effects: [{ type: 'heal', amount: 5 }] }
]
source.hp = source.max / 2
updateUnitAbilities({ context, unit: source, observer: { onKill: () => kills++, onHealed: (_u, _t, actual) => healed += actual } })
strictEqual(target.alive, false)
strictEqual(target.hp, 0)
strictEqual(kills, 1)
strictEqual(healed, 5)
updateUnitAbilities({ context, unit: source, observer: { onKill: () => kills++, onHealed: (_u, _t, actual) => healed += actual } })
strictEqual(kills, 1)
strictEqual(healed, 5)
console.log('PASS bounded ability targets, direct damage/healing, cooldown, death attribution and once-only phases')

const branchGame = createProgressionGame({ save: createPlayerSave() })
const boss = { ...campaigns.fixture.encounters[1], id: 'final-boss' }

campaigns.branching = {
  ...campaigns.fixture, id: 'branching', nextCampaignId: 'fixture',
  encounters: [
    { ...encounter, id: 'entry', nextEncounterIds: ['left', 'right'] },
    { ...encounter, id: 'left', nextEncounterIds: ['final-boss'] },
    { ...encounter, id: 'right', nextEncounterIds: ['final-boss'] },
    boss
  ]
}
validateGameCatalogs()
throws(() => validateCampaign({ ...campaigns.branching, encounters: [{ ...encounter, nextEncounterIds: ['missing'] }, boss] }), /invalid-encounter/)
throws(() => validateCampaign({ ...campaigns.branching, encounters: [{ ...encounter, nextEncounterIds: [] }, boss] }), /invalid-encounter/)
branchGame.selectFaction('fixture-clan')
for (const chest of branchGame.progress().chests) {
  branchGame.chooseCard(chest.id, chest.cards[0].id)
}
branchGame.organize()
branchGame.selectCampaign('branching')
for (const expectedIndex of [0, 2, 3]) {
  const input = branchGame.prepare()
  const controller = createArmyBattleController(input)

  strictEqual(branchGame.progress().encounter, expectedIndex)
  strictEqual(controller.prepare().ok, true)
  for (const unit of controller.context.units.filter(unit => unit.side === 'red')) {
    unit.hp = 0
    unit.alive = false
  }
  simulationStep(controller.context, .05)
  branchGame.finish(controller.finalize(input.battleId))
  if (expectedIndex === 0) {
    throws(() => branchGame.prepare())
    throws(() => branchGame.chooseEncounter('final-boss'), /invalid-encounter-choice/)
    const restored = parsePlayerSave(serializePlayerSave(branchGame.save))

    deepStrictEqual(plain(restored.factions['fixture-clan'].pendingEncounterIds), ['left', 'right'])
    branchGame.chooseEncounter('right')
  }
}
strictEqual(branchGame.progress().campaignDefinition.id, 'fixture')
strictEqual(branchGame.progress().campaign, 1)
console.log('PASS forward-only branching, mandatory boss on every terminal path, saved choice, invalid route rejection and next-campaign transition')
