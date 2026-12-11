import { strictEqual, ok, deepStrictEqual, throws } from 'node:assert'
import { writeFileSync, mkdirSync } from 'node:fs'
import { createModuleLoader } from '../rendering/loadModule.mjs'

const load = createModuleLoader({ structuredClone })
const { calculateProgressionDamage } = load('src/simulation/combat/calculateProgressionDamage.ts')
const { createPlayerSave } = load('src/game/progression/createPlayerSave.ts')
const { createProgressionGame } = load('src/game/progression/createProgressionGame.ts')
const { serializePlayerSave } = load('src/game/progression/serializePlayerSave.ts')
const { parsePlayerSave } = load('src/game/progression/parsePlayerSave.ts')
const { settleReward } = load('src/game/progression/settleReward.ts')
const { progressionConfig } = load('src/game/progression/progressionConfig.ts')
const { generateChestCards } = load('src/game/progression/generateChestCards.ts')
const { createArmyBattleController } = load('src/integration/createArmyBattleController.ts')
const { createArmyV1Scenario } = load('src/integration/createArmyV1Scenario.ts')
const { advanceSimulationRunner } = load('src/integration/simulationRunner.ts')
const { simulationStep } = load('src/simulation/core/simulationStep.ts')
const { createArmyCommander } = load('src/game/army/createArmyCommander.ts')
const { prepareBattle } = load('src/game/battles/prepareBattle.ts')
const { tryAttack } = load('src/simulation/combat/tryAttack.ts')
const base = { hp: 100, dmg: 20, magicDmg: 0, speed: 2, range: 2, rate: 1, radius: .4, vision: 12, critChance: 0, critMultiplier: 1.5 }
const damage = (attacker = {}, defender = {}, rolls = [.2, .99, .99, .99]) => calculateProgressionDamage({ attacker: { ...base, ...attacker }, defender: { ...base, ...defender }, rolls })
const plain = value => JSON.parse(JSON.stringify(value))
const report = { formulas: [], healing: [], schedules: [], campaign: [] }

strictEqual(damage().total, 20)
ok(damage({ strength: 10 }).total > damage().total)
ok(damage({ agility: 20 }).hitChance > damage().hitChance)
ok(damage({}, { agility: 20 }).hitChance < damage().hitChance)
strictEqual(damage({ agility: 1000 }).hitChance, .98)
strictEqual(damage({}, { agility: 1000 }).hitChance, .1)
strictEqual(damage({}, {}, [.99, 0, 0, 0]).total, 0)
strictEqual(damage({}, {}, [.99, 0, 0, 0]).critical, false)
strictEqual(damage({ luck: 100 }, {}, [.2, .99, .2, .99]).critical, true)
strictEqual(damage({ luck: 100000 }, {}, [.2, .99, .8, .99]).critical, false)
strictEqual(damage({}, { armor: 100 }).total, 10)
strictEqual(damage({ armorPenetration: 100 }, { armor: 100 }).total, 20)
strictEqual(damage({ dmg: 0, magicDmg: 40 }, { magicResistance: 100 }).total, 20)
strictEqual(damage({ dmg: 0, magicDmg: 40, magicPenetration: 100 }, { magicResistance: 100 }).total, 40)
strictEqual(damage({ critChance: .5 }, { armor: 100 }, [.2, .99, 0, .99]).total, 15)
strictEqual(damage({}, { blockChance: .5, blockReduction: .5 }, [.2, 0, .99, .99]).total, 10)
strictEqual(damage({}, { reflectionChance: .5, reflectionRatio: .3 }, [.2, .99, .99, 0]).reflected, .3)
report.formulas.push('Strength / Agility / Luck; hit bounds; evasion once; critical after hit; block; reflection; physical/magic defense and penetration')
console.log('PASS progression combat formulas')

const scenario = (seed = 77, classes, unitsPerClass = 2) => {
  const input = createArmyV1Scenario({ seed, classes, unitsPerClass })

  input.playtest.ruleset = 'army-progression-v1'
  return input
}
const run = input => {
  const controller = createArmyBattleController(input)
  const events = { damage: 0, healed: 0, misses: 0, blocks: 0 }
  let steps = 0

  strictEqual(controller.prepare().ok, true)
  while (controller.context.finished === false && steps < 24000) {
    simulationStep(controller.context, controller.context.config.fixedStep, {
      onDamage: (_unit, _target, { actual }) => { events.damage += actual },
      onHealed: (_unit, _target, amount) => { events.healed += amount },
      onDefense: (_unit, _target, event) => { events.misses += Number(event === 'miss'); events.blocks += Number(event === 'block') }
    })
    steps++
  }
  return { controller, steps, events }
}
const reference = run(scenario())

strictEqual(reference.controller.context.finished, true)
const expected = reference.controller.finalize(reference.controller.battleId)

for (const hz of [30, 60, 144]) {
  const controller = createArmyBattleController(scenario())
  const clock = { simulationSpeed: 1, paused: false, accumulator: 0, last: 0 }
  let frame = 0

  strictEqual(controller.prepare().ok, true)
  while (controller.context.finished === false && frame < 30000) {
    frame++
    advanceSimulationRunner(clock, controller.context, frame * 1000 / hz)
  }
  deepStrictEqual(plain(controller.finalize(controller.battleId)), plain(expected))
  strictEqual(controller.context.randomState, reference.controller.context.randomState)
  report.schedules.push({ hz, identical: true })
}
const reflectedBattle = createArmyBattleController(scenario(9, ['spearman'], 1))

strictEqual(reflectedBattle.prepare().ok, true)
const [attacker, defender] = reflectedBattle.context.units
let kills = 0
let reflections = 0

attacker.definition = { ...base, dmg: 1000, armor: 0, reflectionChance: 1, reflectionRatio: .5 }
defender.definition = { ...base, reflectionChance: 1, reflectionRatio: .5 }
attacker.x = 0; attacker.z = 0; defender.x = 1; defender.z = 0
attacker.hp = 1; defender.hp = 20; attacker.cooldown = 0
// Seed 9 provides hit and reflection draws below the bounded chances.
tryAttack(reflectedBattle.context, attacker, defender, { onKill: () => kills++, onDefense: (_u, _t, event) => { reflections += Number(event === 'reflection') } })
strictEqual(reflections, 1)
strictEqual(kills, 2)
strictEqual(attacker.hp, 0)
strictEqual(defender.hp, 0)
console.log('PASS deterministic scheduler at 30/60/144Hz and nonrecursive simultaneous lethal reflection')
const individualInput = scenario(77, ['spearman'], 2)
const individualRoster = individualInput.profile.armies[individualInput.blueArmyId]
const individualIds = Object.keys(individualRoster.units)
const individualCommander = createArmyCommander({ roster: individualRoster, createId: () => 'unused', ruleset: 'army-progression-v1' })

individualCommander.improve(individualIds[0], 'personal-stats', [
  { id: 'personal-strength', stat: 'strength', operation: 'add', value: 10 },
  { id: 'personal-agility', stat: 'agility', operation: 'add', value: 4 },
  { id: 'personal-luck', stat: 'luck', operation: 'add', value: 6 },
  { id: 'personal-block', stat: 'blockChance', operation: 'add', value: .2 },
  { id: 'personal-penetration', stat: 'armorPenetration', operation: 'add', value: 3 },
])
const individualController = createArmyBattleController(individualInput)

strictEqual(individualController.prepare().ok, true)
const personal = individualController.context.units.filter(unit => unit.side === 'blue')

strictEqual(personal[0].definition.strength - personal[1].definition.strength, 10)
strictEqual(personal[0].definition.agility - personal[1].definition.agility, 4)
strictEqual(personal[0].definition.luck - personal[1].definition.luck, 6)
strictEqual(personal[1].definition.blockChance, 0)
individualController.discard(individualController.battleId)
individualRoster.units[individualIds[1]].individualModifiers.push({ id: 'unsupported-blessing', stat: 'blessingPower', operation: 'add', value: 2 })
strictEqual(prepareBattle(individualInput).ok, false)
console.log('PASS individual progression modifiers isolate same-kind warriors; unmapped blessing capability still rejected')


for (const seed of [1, 77, 20261210]) {
  for (const classes of [['spearman'], ['spearman', 'healer'], undefined]) {
    const sample = run(scenario(seed, classes))

    report.healing.push({ seed, classes: classes ?? 'mixed', seconds: sample.steps * .05, finished: sample.controller.context.finished, winner: sample.controller.context.winner, ...sample.events, effectiveDamagePerSecond: sample.events.damage / (sample.steps * .05), healingPerSecond: sample.events.healed / (sample.steps * .05) })
    for (const unit of sample.controller.context.units.filter(unit => unit.kind === 'healer')) {
      strictEqual(unit.definition.heal, 10)
      strictEqual(unit.definition.healRange, 8)
      strictEqual(unit.definition.healRate, 1)
    }
  }
}
for (const healerCount of [1, 3]) {
  for (const seed of [1, 77, 20261210]) {
    const input = scenario(seed, ['spearman', 'healer'], healerCount === 1 ? 2 : 3)

    if (healerCount === 1) {
      for (const roster of Object.values(input.profile.armies)) {
        const healer = Object.values(roster.units).find(unit => unit.classId === 'healer')

        createArmyCommander({ roster, createId: () => 'unused' }).retire(healer.id)
      }
    }
    const sample = run(input)

    report.healing.push({ seed, classes: healerCount === 1 ? '2 spearmen + 1 healer' : '3 spearmen + 3 healers', seconds: sample.steps * .05, finished: sample.controller.context.finished, winner: sample.controller.context.winner, ...sample.events, effectiveDamagePerSecond: sample.events.damage / (sample.steps * .05), healingPerSecond: sample.events.healed / (sample.steps * .05) })
  }
}
console.log('PASS healer parameters; bounded observation reports stalls without adding a game timer')

const game = createProgressionGame({ save: createPlayerSave() })

game.selectFaction('nvidra')
strictEqual(Object.keys(game.roster().units).length, 0)
strictEqual(game.progress().chests.length, 3)
strictEqual('buyChest' in game, false)
for (const chest of game.progress().chests) {
  const card = chest.cards.find(card => card.classId === 'archer') ?? chest.cards[0]

  strictEqual(chest.cards.length, 3)
  game.chooseCard(chest.id, card.id)
  const before = Object.keys(game.roster().units).length

  game.chooseCard(chest.id, card.id)
  strictEqual(Object.keys(game.roster().units).length, before)
  throws(() => game.chooseCard(chest.id, chest.cards.find(other => other.id !== card.id).id))
}
const reward = { id: 'multi-level', gold: 0, xp: 1000, reason: 'test' }

const heroTestGame = createProgressionGame({ save: createPlayerSave() })

heroTestGame.selectFaction('nvidra')
settleReward({ progress: heroTestGame.progress(), transaction: reward })
ok(heroTestGame.progress().hero.level > 2)
strictEqual(heroTestGame.progress().hero.talentPoints, heroTestGame.progress().hero.level - 1)
strictEqual(settleReward({ progress: heroTestGame.progress(), transaction: reward }), false)
throws(() => settleReward({ progress: heroTestGame.progress(), transaction: { ...reward, gold: 1 } }), /conflict/)
const offer = { factionId: 'nvidra', seed: 77, level: 4, chestId: 'deterministic' }

deepStrictEqual(plain(generateChestCards(offer)), plain(generateChestCards(offer)))
for (let battle = 0; battle < 3; battle++) {
  if ((game.progress().pendingEncounterIds?.length ?? 0) > 0) {
    game.chooseEncounter(game.progress().pendingEncounterIds[0])
  }
  const input = game.prepare()
  const controller = createArmyBattleController(input)
  let steps = 0
  let choseGoldChest = false

  strictEqual(controller.prepare().ok, true)
  while (controller.context.finished === false && steps < 24000) {
    simulationStep(controller.context, .05, { onKill: (_unit, target) => {
      if (target.side === 'red') {
        const participant = controller.getParticipant(input.battleId, target.id)
        game.rewardKill(input.battleId, participant.unitInstanceId)
        const afterReward = serializePlayerSave(game.save)

        game.rewardKill(input.battleId, participant.unitInstanceId)
        strictEqual(serializePlayerSave(game.save), afterReward)
        strictEqual(game.progress().wallet.transactions.find(({ id }) => id === `${input.battleId}:kill:${participant.unitInstanceId}`).gold, progressionConfig.killGold)
      }
    } })
    const chest = game.progress().chests.find(chest => chest.price > 0 && chest.chosen === null)

    if (choseGoldChest === false && chest !== undefined) {
      const runtimeCount = controller.context.units.length
      const randomState = controller.context.randomState

      game.chooseCard(chest.id, chest.cards[0].id)
      strictEqual(controller.context.units.length, runtimeCount)
      strictEqual(controller.context.randomState, randomState)
      ok(Object.values(game.roster().units).some(unit => unit.admission === 'pending-next-battle'))
      choseGoldChest = true
    }
    steps++
  }
  strictEqual(controller.context.finished, true)
  const result = controller.finalize(input.battleId)

  game.finish(result)
  const after = game.progress().wallet.gold

  game.finish(result)
  strictEqual(game.progress().wallet.gold, after)
  const json = serializePlayerSave(game.save)
  const restored = parsePlayerSave(json)

  deepStrictEqual(plain(restored), plain(game.save))
  report.campaign.push({ battle: battle + 1, seconds: steps * .05, winner: result.winner, choseGoldChest, rosterSize: Object.keys(game.roster().units).length, gold: after, level: game.progress().hero.level })
}
strictEqual(game.progress().battles.length, 3)
ok(report.campaign.some(({ choseGoldChest }) => choseGoldChest))
const beforeDefeat = game.progress().wallet.gold
const defeatInput = game.prepare()
const defeatController = createArmyBattleController(defeatInput)

strictEqual(defeatController.prepare().ok, true)
const defeat = defeatController.finalize(defeatInput.battleId, 'abandoned')

game.finish(defeat)
strictEqual(game.progress().wallet.gold, beforeDefeat)
ok(Object.values(game.roster().units).every(unit => unit.life === 'alive'))
const interrupted = game.prepare()
const interruptedController = createArmyBattleController(interrupted)

strictEqual(interruptedController.prepare().ok, true)
game.rewardKill(interrupted.battleId, 'enemy-id')
const restored = parsePlayerSave(serializePlayerSave(game.save))

strictEqual(restored.activeAttempt, null)
strictEqual(restored.factions.nvidra.battles.at(-1).reason, 'interrupted')
ok(Object.values(restored.profile.armies['player:nvidra'].units).every(unit => unit.life === 'alive'))
const broken = plain(restored)

broken.factions.nvidra.wallet.gold++
throws(() => parsePlayerSave(JSON.stringify(broken)))
const badChest = plain(restored)

badChest.factions.nvidra.chests[0].cards[0].count++
throws(() => parsePlayerSave(JSON.stringify(badChest)))
const duplicateWallet = plain(restored)

duplicateWallet.factions.nvidra.wallet.transactions.push(duplicateWallet.factions.nvidra.wallet.transactions[0])
throws(() => parsePlayerSave(JSON.stringify(duplicateWallet)))
const lowCounter = plain(restored)

lowCounter.nextId = 1
throws(() => parsePlayerSave(JSON.stringify(lowCounter)))
broken.schemaVersion = 99
throws(() => parsePlayerSave(JSON.stringify(broken)))
const factionGame = createProgressionGame({ save: createPlayerSave() })

factionGame.selectFaction('nvidra')
const rusProgress = JSON.stringify(factionGame.progress())

factionGame.selectFaction('indeks')
strictEqual(factionGame.progress().chests.length, 3)
strictEqual(factionGame.progress().wallet.gold, 0)
throws(() => createArmyCommander({ roster: factionGame.roster(), createId: () => 'foreign' }).recruit('swordsman', 1, 'foreign-class'))
settleReward({ progress: factionGame.progress(), transaction: { id: 'horde-only', gold: 25, xp: 0, reason: 'isolation fixture' } })
factionGame.selectFaction('nvidra')
strictEqual(JSON.stringify(factionGame.progress()), rusProgress)
factionGame.selectFaction('indeks')
strictEqual(factionGame.progress().wallet.gold, 5)
strictEqual(factionGame.progress().chests.length, 4)
deepStrictEqual(plain(parsePlayerSave(serializePlayerSave(factionGame.save))), plain(factionGame.save))
console.log('PASS independent faction progress/wallet/chests and faction class availability')
console.log('PASS three real battles: seeded chests, recruitment, live kill rewards, automatic gold chests, losses/recovery, save round-trip, interruption, duplicate/conflicting rewards, corruption/version rejection')
mkdirSync('diagnostics/progression', { recursive: true })
writeFileSync('diagnostics/progression/core-report.json', JSON.stringify(report, null, 2) + '\n')
console.log(JSON.stringify(report.campaign))

const speedGame = createProgressionGame({ save: createPlayerSave() })
speedGame.selectFaction('nvidra')
strictEqual(speedGame.progress().hero.simulationSpeed, 1)
speedGame.setSimulationSpeed(4)
speedGame.selectFaction('indeks')
strictEqual(speedGame.progress().hero.simulationSpeed, 1)
speedGame.setSimulationSpeed(2)
speedGame.selectFaction('nvidra')
strictEqual(speedGame.progress().hero.simulationSpeed, 4)
const speedSave = parsePlayerSave(serializePlayerSave(speedGame.save))
strictEqual(speedSave.factions.nvidra.hero.simulationSpeed, 4)
strictEqual(speedSave.factions['indeks'].hero.simulationSpeed, 2)
const legacySpeedSave = plain(speedSave)
delete legacySpeedSave.factions.nvidra.hero.simulationSpeed
strictEqual(parsePlayerSave(JSON.stringify(legacySpeedSave)).factions.nvidra.hero.simulationSpeed, 1)
for (const invalidSpeed of [0, 3, 8, '2', null]) {
  const invalidSpeedSave = plain(speedSave)

  invalidSpeedSave.factions.nvidra.hero.simulationSpeed = invalidSpeed
  throws(() => parsePlayerSave(JSON.stringify(invalidSpeedSave)), /invalid-player-save/)
}
console.log('PASS hero speed: independent faction settings, save round-trip, legacy ×1 default and invalid values rejected')
