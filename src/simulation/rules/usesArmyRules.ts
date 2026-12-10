import { type PreparedArmySetup } from '../setup/armySetup'

export const usesArmyRules = (ruleset: PreparedArmySetup['ruleset']): boolean => ruleset === 'army-v1' || ruleset === 'army-progression-v1'
