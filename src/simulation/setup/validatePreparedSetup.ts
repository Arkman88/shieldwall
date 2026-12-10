import { validateAbilities } from '../abilities/validateAbilities'
import { usesArmyRules } from '../rules/usesArmyRules'
import { type SimulationConfig } from '../core/simulationContext'

export const validatePreparedSetup = ({ armySetup, behaviorDefinitions, arena }: SimulationConfig): void => {
  const keys = new Set<string>()

  if (armySetup.mode === 'prepared') {
    if (armySetup.ruleset === 'legacy-prototype' || (usesArmyRules(armySetup.ruleset) && Number.isSafeInteger(armySetup.seed))) {
      for (const side of ['blue', 'red'] as const) {
        for (const group of armySetup.sides[side].groups) {
          if (keys.has(group.spawnKey) || group.units.length === 0 || Number.isFinite(group.anchor.x) === false || Number.isFinite(group.anchor.z) === false) {
            throw new Error('Invalid prepared group')
          }
          keys.add(group.spawnKey)
          for (const { spawnKey, kind, definition, hp, formationOffset, contactPush, behaviorId, abilities = [] } of group.units) {
            const { radius } = definition
            const x = group.anchor.x + formationOffset.x
            const z = group.anchor.z + formationOffset.z
            const valid = ['hp', 'rate', 'radius', 'vision'].every(key => Number.isFinite(definition[key as keyof typeof definition]) && Number(definition[key as keyof typeof definition]) > 0)
              && Object.values(definition).every(value => Number.isFinite(value) && value >= 0)

            if (keys.has(spawnKey) || (contactPush !== undefined && (Number.isFinite(contactPush) === false || contactPush < 0)) || (definition.critChance !== undefined && definition.critChance > 1) || behaviorDefinitions[behaviorId ?? kind] === undefined || valid === false || Number.isFinite(hp) === false || hp <= 0 || hp > definition.hp || Number.isFinite(x) === false || Number.isFinite(z) === false || Math.abs(x) + radius > arena.x || Math.abs(z) + radius > arena.z) {
              throw new Error(`Invalid prepared unit: ${spawnKey}`)
            }
            validateAbilities(abilities)
            keys.add(spawnKey)
          }
        }
      }
    } else {
      throw new Error('unsupported-capability: seeded-rng requires an integer battle seed')
    }
  }
}
