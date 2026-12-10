import { type ArmySetup } from './armySetup'

export const cloneArmySetup = (armySetup: ArmySetup): ArmySetup => {
  if (armySetup.mode === 'prepared') {
    return {
      mode: 'prepared', ruleset: armySetup.ruleset, ...(armySetup.seed === undefined ? {} : { seed: armySetup.seed }),
      sides: {
        blue: { groups: armySetup.sides.blue.groups.map(({ spawnKey, anchor, units }) => ({ spawnKey, anchor: { ...anchor }, units: units.map(({ spawnKey, kind, definition, hp, formationOffset, contactPush, behaviorId, abilities }) => ({ spawnKey, kind, ...(behaviorId === undefined ? {} : { behaviorId }), ...(abilities === undefined ? {} : { abilities: abilities.map(ability => ({ ...ability, effects: ability.effects.map(effect => ({ ...effect })) })) }), definition: { ...definition }, hp, ...(contactPush === undefined ? {} : { contactPush }), formationOffset: { ...formationOffset } })) })) },
        red: { groups: armySetup.sides.red.groups.map(({ spawnKey, anchor, units }) => ({ spawnKey, anchor: { ...anchor }, units: units.map(({ spawnKey, kind, definition, hp, formationOffset, contactPush, behaviorId, abilities }) => ({ spawnKey, kind, ...(behaviorId === undefined ? {} : { behaviorId }), ...(abilities === undefined ? {} : { abilities: abilities.map(ability => ({ ...ability, effects: ability.effects.map(effect => ({ ...effect })) })) }), definition: { ...definition }, hp, ...(contactPush === undefined ? {} : { contactPush }), formationOffset: { ...formationOffset } })) })) }
      }
    }
  }
  return { ...armySetup, kinds: [...armySetup.kinds] }
}
