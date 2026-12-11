import { strictEqual, ok } from 'node:assert'
import { createModuleLoader } from '../rendering/loadModule.mjs'

const load = createModuleLoader({ structuredClone })
const { createArmyV1Scenario } = load('src/integration/createArmyV1Scenario.ts')
const { createArmyBattleController } = load('src/integration/createArmyBattleController.ts')
const { separate } = load('src/simulation/movement/separate.ts')
const { armyProgressionRules } = load('src/simulation/rules/armyProgressionRules.ts')

for (const ruleset of ['army-v1', 'army-progression-v1']) {
  for (const sameSide of [false, true]) {
    const input = createArmyV1Scenario({ seed: 77, classes: ['spearman'], unitsPerClass: 2 })
    const controller = createArmyBattleController({ ...input, playtest: { ...input.playtest, ruleset } })

    strictEqual(controller.prepare().ok, true)
    {
      const units = controller.context.units
      const a = units[0]
      const b = units[sameSide ? 1 : 2]
      const physicalDistance = a.definition.radius + b.definition.radius
      const extraGap = sameSide && ruleset === 'army-progression-v1' ? armyProgressionRules.allyGapMeters : 0

      for (const unit of units) {
        unit.alive = unit === a || unit === b
      }
      a.x = 0
      a.z = 0
      b.x = .1
      b.z = 0
      for (let step = 0; step < 100; step++) {
        separate(controller.context)
      }
      ok(Math.abs(Math.hypot(a.x - b.x, a.z - b.z) - physicalDistance - extraGap) < .001)
      strictEqual(a.hp, a.max)
      strictEqual(b.hp, b.max)
    }
  }
}
console.log('PASS progression allies keep extra clearance; opposing melee and other rulesets retain physical contact; separation causes no damage')
