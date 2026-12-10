import { Scene } from 'three'
import { strictEqual, ok, deepStrictEqual } from 'node:assert'
import { createModuleLoader } from '../rendering/loadModule.mjs'

const load = createModuleLoader({ structuredClone })
const { calculateArmyDamage } = load('src/simulation/combat/calculateArmyDamage.ts')
const { createArmyV1Scenario } = load('src/integration/createArmyV1Scenario.ts')
const { createArmyBattleController } = load('src/integration/createArmyBattleController.ts')
const { simulationStep } = load('src/simulation/core/simulationStep.ts')
const { updateContactKnockback } = load('src/simulation/combat/updateContactKnockback.ts')
const { buildSpatialIndex } = load('src/simulation/world/spatial/buildSpatialIndex.ts')
const base = { hp: 100, dmg: 20, magicDmg: 0, speed: 2, range: 2, rate: 1, radius: .4, vision: 12, critChance: .05, critMultiplier: 1.5 }
const damage = (attacker = {}, defender = {}, roll = .5) => calculateArmyDamage({ attacker: { ...base, ...attacker }, defender: { ...base, ...defender }, roll })

strictEqual(damage().total, 20)
strictEqual(damage({}, { armor: 100 }).total, 10)
strictEqual(damage({ dmg: 0, magicDmg: 40 }, { magicResistance: 100 }).total, 20)
strictEqual(damage({ armorPenetration: 100 }, { armor: 100 }).total, 20)
strictEqual(damage({ dmg: 0, magicDmg: 40, magicPenetration: 200 }, { magicResistance: 100 }).total, 40)
strictEqual(damage({}, {}, .01).total, 30)
strictEqual(damage({}, {}, .05).critical, false)
strictEqual(damage({ dmg: 0 }).total, 0)
strictEqual(damage({ dmg: 20, magicDmg: 40 }, { armor: 100, magicResistance: 100 }, 0).total, 45)
console.log('PASS army-v1 formulas: physical/magic independent channels, both defenses, both penetrations, critical before defense, critical boundary, zero damage')

const run = (classes, seed = 77, unitsPerClass = 2) => {
  const input = createArmyV1Scenario({ classes, seed, unitsPerClass })
  const controller = createArmyBattleController(input)
  const prepared = controller.prepare()
  const events = { damage: 0, magical: 0, critical: 0, heals: 0, pushes: 0 }
  let steps = 0

  strictEqual(prepared.ok, true, JSON.stringify(prepared.issues))
  const { context } = controller

  while (context.finished === false && steps < 20000) {
    simulationStep(context, context.config.fixedStep, {
      onDamage: (_unit, _target, outcome) => { events.damage += outcome.actual; events.magical += outcome.magical; events.critical += Number(outcome.critical) },
      onHealed: () => events.heals++, onPush: () => events.pushes++
    })
    steps++
  }
  strictEqual(context.finished, true, `nonterminating ${classes}`)
  const result = controller.finalize(controller.battleId)

  strictEqual(result.participants.length, context.units.length)
  strictEqual(input.profile.receipts.length, 2)
  console.log(JSON.stringify({ classes: classes ?? 'all', steps, winner: result.winner, ...events }))
  return { input, controller, context, result, events, steps, randomState: context.randomState }
}
const first = run(undefined)
const second = run(undefined)

deepStrictEqual(JSON.parse(JSON.stringify(first.result)), JSON.parse(JSON.stringify(second.result)))
strictEqual(first.steps, second.steps)
ok(first.events.magical > 0)
ok(first.events.critical > 0)
ok(first.events.heals > 0)
ok(first.events.pushes > 0)
for (const classes of [['spearman', 'axeman'], ['archer', 'thrower'], ['mage', 'priest'], ['spearman', 'axeman', 'healer'], ['light-cavalry', 'heavy-cavalry', 'pikeman']]) {
  run(classes)
}
strictEqual(first.controller.prepare({ ...first.input, battleId: 'second-v1' }).ok, true)
strictEqual(first.controller.context.elapsed, 0)
const input = createArmyV1Scenario({ unitsPerClass: 1 })
const controller = createArmyBattleController(input)

strictEqual(controller.prepare().ok, true)
const { context } = controller
const spear = context.units.find(unit => controller.getParticipant(controller.battleId, unit.id).classId === 'spearman')
const pike = context.units.find(unit => controller.getParticipant(controller.battleId, unit.id).classId === 'pikeman')
const cavalry = context.units.find(unit => controller.getParticipant(controller.battleId, unit.id).classId === 'light-cavalry')
const target = context.units.find(unit => unit.side === 'red')

for (const unit of context.units) { unit.x = unit.side === 'blue' ? -25 : 25; unit.z = 12 }
for (const attacker of [pike, cavalry]) {
  attacker.x = 0
  attacker.z = 0
  target.x = attacker.definition.radius + target.definition.radius + .01
  target.z = 0
  target.knockVx = 0
  target.targetId = attacker.id
  target.attackFlash = .16
  context.tacticalSpatialIndex = buildSpatialIndex(context.units, context.config.spatialCellSize)
  updateContactKnockback(context)
  strictEqual(target.knockVx, 0, 'no impulse before physical contact')
  target.x = attacker.definition.radius + target.definition.radius
  context.tacticalSpatialIndex = buildSpatialIndex(context.units, context.config.spatialCellSize)
  updateContactKnockback(context)
  ok(target.knockVx > 0)
  strictEqual(target.targetId, null)
  strictEqual(target.attackFlash, 0)
  const impulse = target.knockVx

  updateContactKnockback(context)
  strictEqual(target.knockVx, impulse)
  attacker.x = -25
}
strictEqual(spear.contactPush, undefined)
pike.knocked.clear()
pike.x = 0
pike.z = 0
target.x = pike.definition.radius + target.definition.radius
target.definition.pushResistance = 10
target.knockVx = 0
context.tacticalSpatialIndex = buildSpatialIndex(context.units, context.config.spatialCellSize)
updateContactKnockback(context)
strictEqual(target.knockVx, 0)
console.log('PASS first physical contact: pike/cavalry, no ordinary spearman ability, interrupt/target reset, no repetition, resistance, independent of attack cooldown')
const { advanceSimulationRunner } = load('src/integration/simulationRunner.ts')

for (const hz of [30, 60, 144]) {
  const scheduled = createArmyBattleController(createArmyV1Scenario({ seed: 77, unitsPerClass: 2 }))
  const clock = { simulationSpeed: 1, paused: false, accumulator: 0, last: 0 }
  let frame = 0

  strictEqual(scheduled.prepare().ok, true)
  while (scheduled.context.finished === false && frame < 30000) {
    frame++
    advanceSimulationRunner(clock, scheduled.context, frame * 1000 / hz)
  }
  const result = scheduled.finalize(scheduled.battleId)

  deepStrictEqual(JSON.parse(JSON.stringify(result)), JSON.parse(JSON.stringify(first.result)), `frame-rate independent result at ${hz}Hz`)
  strictEqual(scheduled.context.randomState, first.randomState)
  strictEqual(clock.accumulator, 0)
}
console.log('PASS exact seeded BattleResult and RNG state at 30/60/144Hz, terminal step stops remaining army-v1 batch')
const { tryAttack } = load('src/simulation/combat/tryAttack.ts')
const { tryHeal } = load('src/simulation/combat/tryHeal.ts')
const attacker = context.units.find(unit => unit.side === 'blue')
const defender = context.units.find(unit => unit.side === 'red')
const healer = context.units.find(unit => unit.kind === 'healer')
let damageEvent

attacker.x = 0
attacker.z = 0
attacker.contactPush = undefined
attacker.definition = { ...base, dmg: 1000, critChance: 1 }
attacker.cooldown = 0
delete attacker.interruptedUntil
defender.x = 1
defender.z = 0
defender.hp = 30
defender.alive = true
strictEqual(tryAttack(context, attacker, defender, { onDamage: (_unit, _target, outcome) => { damageEvent = outcome } }), 'killed')
strictEqual(damageEvent.actual, 30)
strictEqual(damageEvent.critical, true)
strictEqual(defender.hp, 0)
strictEqual(defender.alive, false)
const randomAfterHit = context.randomState

strictEqual(tryAttack(context, attacker, defender), 'not-attacked')
strictEqual(context.randomState, randomAfterHit)
healer.targetId = null
healer.healCooldown = 0
healer.x = attacker.x
healer.z = attacker.z
attacker.hp = attacker.max
strictEqual(tryHeal(healer, attacker, healer.definition), null)
attacker.hp -= 10
strictEqual(tryHeal(healer, attacker, healer.definition), 10)
strictEqual(attacker.hp, attacker.max)
strictEqual(healer.healCooldown, 1)
strictEqual(tryHeal(healer, healer, healer.definition), null)
console.log('PASS actual lethal damage/observer, one RNG roll per valid attack, no roll after death, wounded-only healing capped at max, no self-heal')
run(undefined, 20261210, 10)
const { createUnitVisual } = load('src/rendering/units/createUnitVisual.ts')
const { createAnimationController } = load('src/rendering/animation/animationController.ts')
const { createResourceManager } = load('src/rendering/resources/resourceManager.ts')
const resources = createResourceManager()
const animation = createAnimationController()
const scene = new Scene()
const observed = { ...attacker, alive: true, hp: 80, damageFlash: .3, criticalFlash: .4, healFlash: 0, knockVx: 0, knockVz: 0 }
const visual = createUnitVisual({ unit: observed, visualDefinition: { radius: .4, color: 0xffffff, factionStyle: 'rus', weapon: 'blade' }, scene, resources: resources.createScope() })

animation.update({ unit: observed, visual, deltaSeconds: 0, elapsed: 0 })
strictEqual(visual.effect.visible, true)
strictEqual(visual.effect.material.color.getHex(), 0xffd43b)
observed.criticalFlash = 0
observed.healFlash = .3
animation.update({ unit: observed, visual, deltaSeconds: 0, elapsed: 0 })
strictEqual(visual.effect.material.color.getHex(), 0x62f598)
observed.healFlash = 0
animation.update({ unit: observed, visual, deltaSeconds: 0, elapsed: 0 })
strictEqual(visual.effect.material.color.getHex(), 0xff625a)
observed.damageFlash = 0
observed.knockVx = 1
animation.update({ unit: observed, visual, deltaSeconds: 0, elapsed: 0 })
strictEqual(visual.effect.material.color.getHex(), 0x73baff)
resources.dispose()
strictEqual(resources.stats().materials, 0)
strictEqual(resources.stats().geometries, 0)
console.log('PASS damage/heal/critical/knockback visual signals and owned resource disposal')
const healingBaseline = [
  { seed: 1, steps: 533, winner: 'red' },
  { seed: 77, steps: 535, winner: 'red' },
  { seed: 20261210, steps: 792, winner: 'blue' }
]

for (const { seed, steps, winner } of healingBaseline) {
  const scenario = run(['spearman', 'healer'], seed)

  strictEqual(scenario.steps, steps)
  strictEqual(scenario.result.winner, winner)
  for (const unit of scenario.context.units.filter(unit => unit.kind === 'healer')) {
    strictEqual(unit.definition.heal, 10)
    strictEqual(unit.definition.healRange, 8)
    strictEqual(unit.definition.healRate, 1)
    strictEqual(unit.definition.hp, 70)
    strictEqual(unit.definition.dmg, 4)
    strictEqual(unit.definition.rate, 1 / .6)
  }
}
console.log('PASS approved healer balance: 10 HP / 8m / 1s, both factions, unchanged other stats; three fixed seeded battle baselines')
console.log('PASS army-v1 scenarios, 200 warriors, seeded determinism, settlement and next mapping')
