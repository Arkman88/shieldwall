import { strictEqual, deepStrictEqual, ok, throws } from 'node:assert'
import { readFileSync } from 'node:fs'
import { createModuleLoader } from '../rendering/loadModule.mjs'

const load = createModuleLoader({ structuredClone })
const { factions, sourceRuleApprovals } = load('src/data/factions/factions.ts')
const { unitClasses } = load('src/game/units/unitClasses.ts')
const { createArmyProfile } = load('src/game/army/createArmyProfile.ts')
const { createArmyRoster } = load('src/game/army/createArmyRoster.ts')
const { createArmyCommander } = load('src/game/army/createArmyCommander.ts')
const { resolveEffectiveStats } = load('src/game/army/resolveEffectiveStats.ts')
const { prepareBattle } = load('src/game/battles/prepareBattle.ts')
const { settleBattle } = load('src/game/battles/settleBattle.ts')
const { parseArmyProfile } = load('src/game/army/parseArmyProfile.ts')
const { serializeArmyProfile } = load('src/game/army/serializeArmyProfile.ts')
const { createArmyBattleController } = load('src/integration/createArmyBattleController.ts')
const { createArmyTechnicalScenario } = load('src/integration/createArmyTechnicalScenario.ts')
const { simulationStep } = load('src/simulation/core/simulationStep.ts')
const { createSimulation } = load('src/simulation/core/createSimulation.ts')
const { resetSimulation } = load('src/simulation/core/resetSimulation.ts')
const { defaultSimulationConfig } = load('src/game/balance/defaultSimulationConfig.ts')
const { tryHeal } = load('src/simulation/combat/tryHeal.ts')
const json = value => JSON.stringify(value)
let passed = 0
let nextId = 0
const createId = () => `test-persistent-${++nextId}`
const test = (name, run) => {
  run()
  passed++
  console.log(`PASS ${passed}: ${name}`)
}
const commander = roster => createArmyCommander({ roster, createId })
const resolve = (factionId, classId, individualModifiers = []) => resolveEffectiveStats({ baseStats: factions[factionId].units[classId].baseStats, factionModifiers: [], individualModifiers, technicalStats: { radius: .42, vision: 16 } })
const start = () => {
  const input = createArmyTechnicalScenario()
  const controller = createArmyBattleController(input)

  strictEqual(controller.prepare().ok, true)
  return { input, controller, context: controller.context, binding: controller.binding }
}
const finish = (context, winner = 'blue') => {
  context.finished = true
  context.winner = winner
}

test('1–2: two factions recruit every available class, globally unique IDs, no foreign classes', () => {
  const profile = createArmyProfile()
  const allIds = []

  for (const factionId of ['nvidra', 'indeks']) {
    const roster = createArmyRoster(factionId, factionId)
    const owner = commander(roster)

    profile.armies[roster.id] = roster
    strictEqual(Object.keys(factions[factionId].units).length, 10)
    for (const classId of Object.keys(factions[factionId].units)) {
      const ids = owner.recruit(classId, 1, `acquire-${classId}`)

      allIds.push(...ids)
      strictEqual(owner.recruit(classId, 1, `acquire-${classId}`)[0], ids[0])
      owner.createGroup(classId, ids, { anchor: { x: -8, z: 0 }, columns: 1, gapMeters: .2 })
    }
    strictEqual(Object.keys(roster.units).length, 10)
    throws(() => owner.recruit(factionId === 'nvidra' ? 'maceman' : 'swordsman', 1, 'foreign'))
  }
  strictEqual(new Set(allIds).size, 20)
  strictEqual(json(parseArmyProfile(json(profile))), json(profile))
})

test('catalog: all 20 source rows, 13 classes, exact numbers/rarities, approval provenance', () => {
  const text = readFileSync('docs/UNITS.md', 'utf8')
  const rarities = { 'Обычный': 'common', 'Необычный': 'uncommon', 'Редкий': 'rare', 'Эпический': 'epic', 'Легендарный': 'legendary' }
  const definitions = Object.values(factions).flatMap(({ units }) => Object.values(units))

  strictEqual(definitions.length, 20)
  strictEqual(Object.keys(unitClasses).length, 13)
  strictEqual(new Set(definitions.map(({ classId }) => classId)).size, 13)
  for (const faction of Object.values(factions)) {
    for (const definition of Object.values(faction.units)) {
      const section = text.split(`## ${definition.source.section}\n`)[1].split('\n## ')[0]
      const row = section.split('\n').find(line => line.startsWith(`| ${definition.source.row} |`))
      const [, rarity, ...values] = row.split('|').slice(1, -1).map(value => value.trim())
      const [hp, dmg, magicDmg, armor, magicResistance, attacks, range, speed] = values.map(Number)
      const stats = definition.baseStats

      deepStrictEqual([stats.hp, stats.dmg, stats.magicDmg, stats.armor, stats.magicResistance, stats.rate, stats.range, stats.speed], [hp, dmg, magicDmg, armor, magicResistance, 1 / attacks, range, speed])
      strictEqual(definition.rarity, rarities[rarity])
      strictEqual(definition.source.approval, 'unmapped')
      strictEqual(definition.source.ruleIds.length, 0)
      strictEqual(stats.critChance, .05)
      strictEqual(unitClasses[definition.classId].technicalKind.length > 0, true)
    }
  }
  strictEqual(Object.values(sourceRuleApprovals).filter(value => value === 'approved').length, 7)
  strictEqual(sourceRuleApprovals['UNIT-008'], 'proposed')
})

test('3–4: faction stats and individual modifiers stay independent', () => {
  const rus = resolve('nvidra', 'archer')
  const horde = resolve('indeks', 'archer')
  const first = resolve('nvidra', 'spearman', [{ id: 'health', stat: 'hp', operation: 'add', value: 10 }, { id: 'speed', stat: 'speed', operation: 'multiply', value: 1.1 }])
  const second = resolve('nvidra', 'spearman')

  strictEqual(rus.hp, 60)
  strictEqual(horde.hp, 57)
  strictEqual(rus.rate, 1.25)
  strictEqual(horde.rate, 1 / .84)
  strictEqual(first.hp, 110)
  strictEqual(first.speed, 2.75)
  strictEqual(second.hp, 100)
  strictEqual(factions.nvidra.units.spearman.baseStats.hp, 100)
  strictEqual(resolveEffectiveStats({ baseStats: second, factionModifiers: [{ id: 'f', stat: 'hp', operation: 'add', value: 10 }], individualModifiers: [{ id: 'i', stat: 'hp', operation: 'multiply', value: 2 }] }).hp, 220)
})

test('5: independent prepared sides, actual mappings, context isolation and input ownership', () => {
  const { input, controller, context, binding } = start()
  const second = createSimulation(context.config)
  const unit = context.units[0]
  const id = binding.participants[0].unitInstanceId

  strictEqual(context.units.filter(({ side }) => side === 'blue').length, 4)
  strictEqual(context.units.filter(({ side }) => side === 'red').length, 4)
  strictEqual(context.battleGroups.length, 4)
  strictEqual(binding.participants.length, context.units.length)
  strictEqual(controller.getRuntimeId(binding.battleId, input.blueArmyId, id), unit.id)
  strictEqual(controller.getParticipant(binding.battleId, unit.id).unitInstanceId, id)
  context.units[0].definition.hp = 999
  strictEqual(second.units[0].definition.hp, 100)
  strictEqual(context.units[1].definition.hp, 100)
  context.config.armySetup.sides.blue.groups[0].units[0].definition.hp = 444
  strictEqual(context.units[0].definition.hp, 999)
  strictEqual(second.config.armySetup.sides.blue.groups[0].units[0].definition.hp, 100)
  strictEqual(new Set(context.battleGroups.flatMap(({ memberIds }) => memberIds)).size, 8)
})

test('6–9: exact result, victory losses, healing, recruit preservation, idempotency, next battle IDs', () => {
  const { input, controller, context, binding } = start()
  const blue = input.profile.armies[input.blueArmyId]
  const player = commander(blue)
  const groupId = blue.groups[0].id
  const dead = context.units[0]
  const survivor = context.units[1]
  const persistentDead = binding.participants.find(({ runtimeId }) => runtimeId === dead.id).unitInstanceId
  const persistentSurvivor = binding.participants.find(({ runtimeId }) => runtimeId === survivor.id).unitInstanceId
  const recruitIds = player.recruit('spearman', 1, 'during-battle')

  strictEqual(blue.units[recruitIds[0]].admission, 'pending-next-battle')
  player.improve(persistentSurvivor, 'health-upgrade', [{ id: 'hp-add', stat: 'hp', operation: 'add', value: 50 }])
  controller.synchronizeUpgrades()
  dead.alive = false
  dead.hp = 0
  survivor.hp = 60
  finish(context)
  controller.requestFinish(binding.battleId)
  strictEqual(blue.units[persistentDead].life, 'alive')
  const result = controller.finalize(binding.battleId)
  const saved = json(input.profile)

  strictEqual(result.participants.find(({ runtimeId }) => runtimeId === survivor.id).hp, 60)
  strictEqual(blue.units[persistentDead].life, 'dead')
  strictEqual(blue.units[persistentSurvivor].healthCheckpoint.hp, 150)
  strictEqual(blue.units[persistentSurvivor].improvementIds[0], 'health-upgrade')
  strictEqual(blue.groups[0].id, groupId)
  strictEqual(blue.units[recruitIds[0]].admission, 'eligible')
  strictEqual(parseArmyProfile(json(serializeArmyProfile(input.profile))).armies[blue.id].unassignedUnitIds[0], recruitIds[0])
  controller.finalize(binding.battleId)
  settleBattle({ profile: input.profile, binding, result })
  strictEqual(json(input.profile), saved)
  const conflict = structuredClone(result)

  conflict.participants[1].hp--
  throws(() => settleBattle({ profile: input.profile, binding, result: conflict }), /fingerprint/)
  strictEqual(json(input.profile), saved)
  player.assignRecruits(groupId, recruitIds)
  throws(() => player.moveGroup(groupId, { x: -10, z: 0 }), /locked/)
  strictEqual(controller.prepare({ ...input, battleId: 'next-battle' }).ok, true)
  strictEqual(controller.context, context)
  strictEqual(controller.binding.participants.some(({ unitInstanceId }) => unitInstanceId === persistentDead), false)
  strictEqual(controller.binding.participants.some(({ unitInstanceId }) => unitInstanceId === recruitIds[0]), true)
  strictEqual(context.units[0].id, 1)
  strictEqual(context.units[0].max, 150)
  strictEqual(controller.finalize(binding.battleId), undefined)
})

test('10: discard keeps acquisitions/upgrades, ignores stale finish after runtime ID reuse', () => {
  const { input, controller, context, binding } = start()
  const blue = input.profile.armies[input.blueArmyId]
  const player = commander(blue)
  const firstId = binding.participants[0].unitInstanceId
  const recruit = player.recruit('spearman', 1, 'discard-recruit')

  player.improve(firstId, 'discard-upgrade', [{ id: 'discard-hp', stat: 'hp', operation: 'add', value: 10 }])
  context.units[0].hp = 0
  context.units[0].alive = false
  controller.discard(binding.battleId)
  strictEqual(blue.units[firstId].life, 'alive')
  strictEqual(blue.units[firstId].healthCheckpoint.maxHp, 110)
  player.assignRecruits(blue.groups[0].id, recruit)
  strictEqual(controller.prepare({ ...input, battleId: 'after-discard' }).ok, true)
  controller.requestFinish(binding.battleId)
  strictEqual(controller.state, 'prepared')
  strictEqual(controller.finalize(binding.battleId), undefined)
  strictEqual(context.units[0].max, 110)
  strictEqual(context.units.filter(({ side }) => side === 'blue').length, 5)
})

test('defeat restores previous and current dead, retired stay retired; improvements survive', () => {
  const { input, controller, context, binding } = start()
  const blue = input.profile.armies[input.blueArmyId]
  const first = binding.participants[0].unitInstanceId

  context.units[0].alive = false
  context.units[0].hp = 0
  finish(context)
  controller.finalize(binding.battleId)
  strictEqual(controller.prepare({ ...input, battleId: 'defeat' }).ok, true)
  for (const unit of context.units.filter(({ side }) => side === 'blue')) {
    unit.alive = false
    unit.hp = 0
  }
  finish(context, 'red')
  const result = controller.finalize('defeat')

  strictEqual(result.participants.filter(({ side, alive }) => side === 'blue' && alive === false).length, 3)
  strictEqual(blue.units[first].life, 'alive')
  ok(Object.values(blue.units).every(({ life, healthCheckpoint }) => life === 'alive' && healthCheckpoint.hp === healthCheckpoint.maxHp))
  strictEqual(blue.formationEditable, true)
  commander(blue).retire(first)
  commander(blue).recover()
  strictEqual(blue.units[first].life, 'retired')
})

test('atomic settlement rejects each side revision, omissions, duplicate/foreign IDs and invalid HP', () => {
  const { input, controller, context, binding } = start()
  const saved = json(input.profile)

  finish(context)
  const result = {
    battleId: binding.battleId, gameDataVersion: binding.gameDataVersion, armyRevisions: structuredClone(binding.armyRevisions), winner: 'blue', reason: 'elimination',
    participants: binding.participants.map(({ armyId, unitInstanceId, side, runtimeId }) => ({ armyId, unitInstanceId, side, runtimeId, alive: true, hp: context.unitById.get(runtimeId).hp, maxHp: context.unitById.get(runtimeId).max }))
  }
  const changes = [
    value => value.armyRevisions[0].rosterRevision++, value => value.armyRevisions[1].formationRevision++,
    value => value.armyRevisions.pop(), value => value.participants.pop(),
    value => value.participants[0].unitInstanceId = 'foreign', value => value.participants[0].hp = NaN,
    value => value.participants[0].hp = -1, value => value.participants[0].alive = false,
    value => value.participants[1] = structuredClone(value.participants[0]), value => value.participants[0].side = 'red',
    value => value.gameDataVersion = 'foreign'
  ]

  for (const change of changes) {
    const invalid = structuredClone(result)

    change(invalid)
    throws(() => settleBattle({ profile: input.profile, binding, result: invalid }))
    strictEqual(json(input.profile), saved)
  }
  controller.finalize(binding.battleId)
})

test('formations split/merge preserve membership; overlap/out-of-bounds failures are complete and nonmutating', () => {
  const input = createArmyTechnicalScenario()
  const roster = input.profile.armies[input.blueArmyId]
  const player = commander(roster)
  const firstGroup = roster.groups[0]
  const ids = [...firstGroup.memberIds]
  const splitId = player.splitGroup(firstGroup.id, [ids[0]], { anchor: { x: -13, z: 0 }, columns: 1, gapMeters: .2 }, 1)

  strictEqual(roster.groups.length, 3)
  player.mergeGroups(firstGroup.id, splitId)
  strictEqual(new Set(roster.groups[0].memberIds).size, 3)
  strictEqual(roster.groups[0].recruitmentWeight, 3)
  throws(() => player.mergeGroups(firstGroup.id, roster.groups[1].id))
  player.moveGroup(firstGroup.id, { x: -1e6, z: 0 })
  const saved = json(roster)
  const failed = prepareBattle(input)

  strictEqual(failed.ok, false)
  for (const id of ids) {
    ok(failed.issues.some(issue => issue.unitInstanceId === id && issue.code === 'placement-unresolved'))
  }
  strictEqual(json(roster), saved)
})

test('capabilities: real catalog fails honestly; magic/contact cannot bypass through fixtures', () => {
  const input = createArmyTechnicalScenario()
  const real = prepareBattle({ ...input, technical: undefined })

  strictEqual(real.ok, false)
  ok(real.issues.some(({ code, detail }) => code === 'unsupported-capability' && detail === 'armor'))
  ok(real.issues.some(({ code }) => code === 'unresolved-stat'))
  ok(real.issues.some(({ code }) => code === 'unapproved-content'))
  for (const classId of ['mage', 'light-cavalry', 'pikeman']) {
    const copy = createArmyTechnicalScenario()
    const owner = commander(copy.profile.armies[copy.blueArmyId])
    const ids = owner.recruit(classId, 1, `unsupported-${classId}`)

    owner.createGroup(classId, ids, { anchor: { x: -15, z: 8 }, columns: 1, gapMeters: .2 })
    const unsupported = prepareBattle(copy)

    strictEqual(unsupported.ok, false)
    ok(unsupported.issues.some(({ code, detail }) => code === 'unsupported-capability' && ['magic-damage', 'contact-knockback'].includes(detail)))
  }
})

test('live max HP proportional, dead never resurrected; heal uses independent 8m/1s cooldown', () => {
  const { input, controller, context, binding } = start()
  const owner = commander(input.profile.armies[input.blueArmyId])
  const first = context.units[0]
  const healer = context.units.find(({ kind }) => kind === 'healer')

  first.hp = 40
  owner.improve(binding.participants[0].unitInstanceId, 'max', [{ id: 'max', stat: 'hp', operation: 'add', value: 50 }])
  controller.synchronizeUpgrades()
  strictEqual(first.hp, 60)
  strictEqual(first.max, 150)
  healer.x = first.x - 7
  healer.z = first.z
  healer.targetId = null
  healer.cooldown = 20
  strictEqual(tryHeal(healer, first, healer.definition), 10)
  strictEqual(first.hp, 70)
  strictEqual(healer.healCooldown, 1)
  strictEqual(healer.cooldown, 20)
  first.hp = 0
  first.alive = false
  owner.improve(binding.participants[0].unitInstanceId, 'dead-max', [{ id: 'dead-max', stat: 'hp', operation: 'add', value: 50 }])
  controller.synchronizeUpgrades()
  strictEqual(first.hp, 0)
  strictEqual(first.alive, false)
  strictEqual(first.max, 200)
})

test('DTO round-trip and durable idempotency; rejects corrupt version, HP, ownership, membership', () => {
  const { input, controller, context, binding } = start()

  finish(context)
  const result = controller.finalize(binding.battleId)
  const save = serializeArmyProfile(input.profile)
  const loaded = parseArmyProfile(json(save))
  const saved = json(loaded)

  settleBattle({ profile: loaded, binding, result })
  strictEqual(json(loaded), saved)
  for (const corrupt of [
    value => value.schemaVersion = 5,
    value => Object.values(value.armies)[0].units[Object.keys(Object.values(value.armies)[0].units)[0]].healthCheckpoint.maxHp = 0,
    value => Object.values(value.armies)[0].groups[0].memberIds.push('foreign'),
    value => value.receipts.pop(),
    value => Object.values(value.armies)[0].factionId = 'unknown'
  ]) {
    const invalid = structuredClone(save)

    corrupt(invalid)
    throws(() => parseArmyProfile(json(invalid)))
  }
})

test('real headless combat completes, collects every persistent participant, next battle resets same context', () => {
  const { input, controller, context } = start()
  let steps = 0

  controller.markRunning()
  while (context.finished === false && steps < 30000) {
    simulationStep(context, 1 / 30, { onBattleFinished: () => controller.requestFinish(controller.battleId) })
    steps++
  }
  strictEqual(context.finished, true)
  const result = controller.finalize(controller.battleId)

  strictEqual(result.participants.length, 8)
  ok(result.participants.some(({ alive }) => alive === false))
  strictEqual(input.profile.receipts.length, 2)
  strictEqual(controller.prepare({ ...input, battleId: 'combat-next' }).ok, true)
  strictEqual(controller.context, context)
  strictEqual(context.elapsed, 0)
  strictEqual(context.finished, false)
  console.log(`  Combat: ${steps} steps, winner=${result.winner}, losses=${result.participants.filter(({ alive }) => alive === false).length}`)
})

test('prepared validation before reset mutation and setup callback after complete initialization', () => {
  const { context } = start()
  let calls = 0
  const another = createSimulation(context.config, { onSetup: setup => {
    calls++
    strictEqual(setup.units.length, 8)
    strictEqual(setup.groups.length, 4)
  } })
  const config = structuredClone(another.config)
  const units = another.units

  config.armySetup.sides.red.groups[0].units[0].definition.radius = -1
  throws(() => resetSimulation(another, config))
  strictEqual(another.units, units)
  strictEqual(calls, 1)
  throws(() => createSimulation({ ...context.config, armySetup: { ...context.config.armySetup, ruleset: 'army-v1' } }), /unsupported-capability/)
})

test('no numerical cap: 1001 recruits retained with complete placement diagnostics', () => {
  const input = createArmyTechnicalScenario()
  const blue = input.profile.armies[input.blueArmyId]
  const owner = commander(blue)
  const ids = owner.recruit('spearman', 1001, 'large-acquisition')

  owner.createGroup('spearman', ids, { anchor: { x: -1e6, z: 0 }, columns: 20, gapMeters: .1 })
  const before = json(blue)
  const failed = prepareBattle(input)

  strictEqual(ids.length, 1001)
  strictEqual(failed.ok, false)
  for (const id of ids) {
    ok(failed.issues.some(issue => issue.unitInstanceId === id && issue.code === 'placement-unresolved'))
  }
  strictEqual(json(blue), before)
})

test('active checkpoint saves pending acquisition and upgrades without persisting runtime losses', () => {
  const { input, controller, context, binding } = start()
  const blue = input.profile.armies[input.blueArmyId]
  const owner = commander(blue)
  const recruited = owner.recruit('spearman', 1, 'checkpoint-acquisition')
  const persistentId = binding.participants[0].unitInstanceId

  owner.improve(persistentId, 'checkpoint-upgrade', [{ id: 'checkpoint-hp', stat: 'hp', operation: 'add', value: 10 }])
  context.units[0].alive = false
  context.units[0].hp = 0
  const checkpoint = serializeArmyProfile(input.profile)
  const loaded = parseArmyProfile(json(checkpoint))
  const restored = loaded.armies[input.blueArmyId]

  strictEqual(restored.activeBattleId, null)
  strictEqual(blue.activeBattleId, controller.battleId)
  strictEqual(restored.units[persistentId].life, 'alive')
  strictEqual(restored.units[persistentId].healthCheckpoint.maxHp, 110)
  strictEqual(restored.units[recruited[0]].admission, 'pending-next-battle')
})

console.log(`PASS: ${passed} army scenario groups; original regression fixtures unchanged`)
