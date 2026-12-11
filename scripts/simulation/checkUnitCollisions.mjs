import { strictEqual, ok } from 'node:assert'
import { createModuleLoader } from '../rendering/loadModule.mjs'

const load = createModuleLoader({ structuredClone })
const { createSimulation } = load('src/simulation/core/createSimulation.ts')
const { createUnitState } = load('src/simulation/entities/units/createUnitState.ts')
const { defaultSimulationConfig } = load('src/game/balance/defaultSimulationConfig.ts')
const { resolveUnitMovement } = load('src/simulation/movement/resolveUnitMovement.ts')
const { separate } = load('src/simulation/movement/separate.ts')
const { updateUnitStep } = load('src/simulation/core/updateUnitStep.ts')
const { sweepCircleTime } = load('src/simulation/movement/sweepCircleTime.ts')
const { markDead } = load('src/simulation/combat/markDead.ts')
const { createArmyV1Scenario } = load('src/integration/createArmyV1Scenario.ts')
const { createArmyBattleController } = load('src/integration/createArmyBattleController.ts')
const { simulationStep } = load('src/simulation/core/simulationStep.ts')
const createFixture = (sameSide = false) => {
  const context = createSimulation({ ...defaultSimulationConfig, armySize: 0, arena: { x: 10, z: 10 } })
  const definition = { ...defaultSimulationConfig.unitDefinitions.spearman, hp: 10000, radius: .5, dmg: 0, speed: 0, range: 0 }
  const a = createUnitState({ id: 1, side: 'blue', kind: 'spearman', x: -3, z: 0, definition, groupId: 0, formationOffset: { x: 0, z: 0 } })
  const b = createUnitState({ id: 2, side: sameSide ? 'blue' : 'red', kind: 'spearman', x: 0, z: 0, definition, groupId: 0, formationOffset: { x: 0, z: 0 } })

  a.definition = { ...definition }
  b.definition = { ...definition }
  context.units.push(a, b)
  context.unitById.set(a.id, a)
  context.unitById.set(b.id, b)
  context.maximumUnitRadius = .5
  return { context, a, b }
}

ok(Math.abs(sweepCircleTime(-3, 0, 6, 0, 0, 0, 1) - 1 / 3) < 1e-12)
strictEqual(sweepCircleTime(-3, 1, 6, 0, 0, 0, 1), 1, 'Tangent motion remains free')
strictEqual(sweepCircleTime(-1, 0, -1, 0, 0, 0, 1), 1, 'Contact can move apart')
strictEqual(sweepCircleTime(-1, 0, 1, 0, 0, 0, 1), 0, 'Contact cannot move inward')
for (const sameSide of [false, true]) {
  for (const alive of [false, true]) {
    const { context, a, b } = createFixture(sameSide)

    b.alive = alive
    a.x = 3
    a.vx = 100
    resolveUnitMovement(context, a, -3, 0)
    if (alive) {
      ok(a.x <= -1 && a.x > -1.001, 'A fast segment cannot tunnel through either side')
      strictEqual(a.diagnostic.movementBlockReason, 'collision')
      strictEqual(a.vx, 0, 'Inward speed does not keep accumulating at contact')
    } else {
      strictEqual(a.x, 3, 'Dead bodies are immediately traversable')
    }
  }
}
{
  const { context, a, b } = createFixture()

  b.x = 3
  a.x = 4
  resolveUnitMovement(context, a, -3, 0)
  b.x = -4
  resolveUnitMovement(context, b, 3, 0)
  ok(a.x < b.x, 'Head-on fast units never exchange sides through one another')
  ok(b.x - a.x >= 1 - 1e-8)
}
{
  const { context, a } = createFixture()

  a.x = 3
  a.z = -.8
  resolveUnitMovement(context, a, -3, -.8)
  ok(a.z < -1, 'An oblique collision slides around the obstacle')
  ok(Math.hypot(a.x, a.z) >= 1)
}
{
  const { context, a, b } = createFixture(true)

  a.x = 3
  resolveUnitMovement(context, a, -3, 0, true)
  ok(Math.abs(a.z) > .1, 'Voluntary movement can sidestep a blocking ally')
  ok(Math.hypot(a.x - b.x, a.z - b.z) >= 1)
}
for (const wallSide of [-1, 0, 1]) {
  const { context, a, b } = createFixture()

  a.x = wallSide === 0 ? 0 : wallSide * 9.5
  b.x = wallSide === 0 ? 0 : wallSide * 9.3
  separate(context)
  ok(Math.hypot(a.x - b.x, a.z - b.z) >= 1 - 1e-5, 'Coincident and wall-pinned bodies are depenetrated')
  ok(Math.abs(a.x) <= 9.5 && Math.abs(b.x) <= 9.5)
}
{
  const { context, a, b } = createFixture()

  a.x = 30
  a.z = 30
  b.x = 9
  b.z = 8
  resolveUnitMovement(context, a, 9, 6, true)
  ok(Math.abs(a.x) <= 9.5 && Math.abs(a.z) <= 9.5, 'Sliding remains inside the arena')
  ok(Math.hypot(a.x - b.x, a.z - b.z) >= 1 - 1e-5)
}
{
  const { context, a, b } = createFixture(true)

  a.knockVx = 200
  updateUnitStep(context, a, .05)
  ok(a.x < b.x && b.x - a.x >= 1, 'Production movement blocks high knockback')
  markDead(b)
  a.knockVx = 200
  updateUnitStep(context, a, .05)
  ok(a.x > 1, 'Production movement crosses the former obstacle immediately after death')
}
for (const stepSize of [.05, .2, 1]) {
  const { context, a, b } = createFixture()

  for (let step = 0; step < Math.ceil(3 / stepSize); step++) {
    const startX = a.x
    const startZ = a.z

    a.x += 20 * stepSize
    resolveUnitMovement(context, a, startX, startZ)
    ok(Math.hypot(a.x - b.x, a.z - b.z) >= 1, `Collision at step size ${stepSize}`)
  }
}
for (const ruleset of ['army-v1', 'army-progression-v1']) {
  for (const dt of [.05, .2]) {
    const input = createArmyV1Scenario({ seed: 77, classes: ['swordsman', 'spearman', 'archer', 'light-cavalry'], unitsPerClass: 2 })
    const controller = createArmyBattleController({ ...input, playtest: { ...input.playtest, ruleset } })

    strictEqual(controller.prepare().ok, true)
    for (let step = 0; step < 2000 && controller.context.finished === false; step++) {
      simulationStep(controller.context, dt, controller.observer)
      for (const a of controller.context.units) {
        for (const b of controller.context.units) {
          if (a.alive && b.alive && a.id < b.id) {
            ok(Math.hypot(a.x - b.x, a.z - b.z) >= a.definition.radius + b.definition.radius - .0001, `${ruleset}/${dt}/step ${step}: live bodies overlap`)
          }
        }
      }
    }
    ok(controller.context.finished, `${ruleset}/${dt}: mixed melee/ranged combat must still finish`)
  }
}
console.log('PASS swept live-unit collisions: both sides, fast crossing, contact, sliding, ally avoidance, walls, coincident spawns, knockback, death and non-overlap throughout four real mixed-army battles')
