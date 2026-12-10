import { createArmyProfile } from '../game/army/createArmyProfile'
import { createArmyRoster } from '../game/army/createArmyRoster'
import { createArmyCommander } from '../game/army/createArmyCommander'
import { factions } from '../data/factions/factions'
import { type PrepareBattleInput } from '../game/battles/battleTypes'
import { type ClassId } from '../game/army/armyTypes'
import { defaultSimulationConfig } from '../game/balance/defaultSimulationConfig'

type ArmyV1ScenarioInput = { unitsPerClass?: number; seed?: number; classes?: readonly ClassId[] }

// A fixed independent encounter fixture, never a campaign army or release balance claim.
export const createArmyV1Scenario = ({ unitsPerClass = 10, seed = 20261210, classes }: ArmyV1ScenarioInput = {}): PrepareBattleInput => {
  const profile = createArmyProfile()
  let nextId = 0
  const createId = (): string => `playtest-unit-${++nextId}`

  for (const factionId of ['rus', 'mongol-horde'] as const) {
    const roster = createArmyRoster(`playtest-${factionId}`, factionId)
    const commander = createArmyCommander({ roster, createId })
    const entries = Object.values(factions[factionId].units).filter(({ classId }) => classes === undefined || classes.includes(classId))

    profile.armies[roster.id] = roster
    for (let index = 0; index < entries.length; index++) {
      const { classId } = entries[index]!
      const memberIds = commander.recruit(classId, unitsPerClass, `${factionId}:${classId}`)
      const column = index % 5
      const row = Math.floor(index / 5)

      commander.createGroup(classId, memberIds, { anchor: { x: -9 - row * 7, z: (column - 2) * 6.8 }, columns: Math.min(5, unitsPerClass), gapMeters: .2 })
    }
  }
  return { profile, battleId: 'playtest-battle-1', blueArmyId: 'playtest-rus', redArmyId: 'playtest-mongol-horde', arena: { ...defaultSimulationConfig.arena }, playtest: { seed, factionModifiers: 'neutral-baseline' } }
}
