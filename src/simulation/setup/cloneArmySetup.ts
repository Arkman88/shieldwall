import { type ArmySetup } from './armySetup'

export const cloneArmySetup = (armySetup: ArmySetup): ArmySetup => {
  if (armySetup.mode === 'prepared') {
    return {
      mode: 'prepared', ruleset: armySetup.ruleset,
      sides: {
        blue: { groups: armySetup.sides.blue.groups.map(({ spawnKey, anchor, units }) => ({ spawnKey, anchor: { ...anchor }, units: units.map(({ spawnKey, kind, definition, hp, formationOffset }) => ({ spawnKey, kind, definition: { ...definition }, hp, formationOffset: { ...formationOffset } })) })) },
        red: { groups: armySetup.sides.red.groups.map(({ spawnKey, anchor, units }) => ({ spawnKey, anchor: { ...anchor }, units: units.map(({ spawnKey, kind, definition, hp, formationOffset }) => ({ spawnKey, kind, definition: { ...definition }, hp, formationOffset: { ...formationOffset } })) })) }
      }
    }
  }
  return { ...armySetup, kinds: [...armySetup.kinds] }
}
