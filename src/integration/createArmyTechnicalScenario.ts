import { createArmyProfile } from '../game/army/createArmyProfile'
import { createArmyRoster } from '../game/army/createArmyRoster'
import { createArmyCommander } from '../game/army/createArmyCommander'
import { type PrepareBattleInput } from '../game/battles/battleTypes'
import { defaultSimulationConfig } from '../game/balance/defaultSimulationConfig'

// Independent encounter fixture. Sizes, anchors and neutral rules are not campaign balance.
export const createArmyTechnicalScenario = (): PrepareBattleInput => {
  const profile = createArmyProfile()
  const blue = createArmyRoster('nvidra-fixture', 'nvidra')
  const red = createArmyRoster('indeks-encounter-fixture', 'indeks')
  let nextId = 0
  const createId = (): string => `technical-${++nextId}`
  const player = createArmyCommander({ roster: blue, createId })
  const enemy = createArmyCommander({ roster: red, createId })
  const blueMelee = player.recruit('spearman', 3, 'player-melee')
  const blueHealer = player.recruit('healer', 1, 'player-healer')
  const redMelee = enemy.recruit('axeman', 2, 'encounter-axemen')
  const redRanged = enemy.recruit('archer', 2, 'encounter-archers')
  const technicalStats = Object.fromEntries(Object.entries(defaultSimulationConfig.unitDefinitions).map(([kind, { radius, vision }]) => [kind, { radius, vision }]))

  profile.armies[blue.id] = blue
  profile.armies[red.id] = red
  player.createGroup('spearman', blueMelee, { anchor: { x: -7, z: 0 }, columns: 3, gapMeters: .2 })
  player.createGroup('healer', blueHealer, { anchor: { x: -9, z: 0 }, columns: 1, gapMeters: .2 })
  enemy.createGroup('axeman', redMelee, { anchor: { x: -5, z: 0 }, columns: 2, gapMeters: .3 })
  enemy.createGroup('archer', redRanged, { anchor: { x: -9, z: 0 }, columns: 2, gapMeters: .3 })
  return { profile, battleId: 'technical-battle-1', blueArmyId: blue.id, redArmyId: red.id, arena: { ...defaultSimulationConfig.arena }, technical: { mode: 'technical-neutral', technicalStats } }
}
