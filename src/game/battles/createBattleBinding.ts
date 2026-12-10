import { type SimulationSetupResult } from '../../simulation/setup/armySetup'
import { type PreparedBattle, type BattleBinding } from './battleTypes'

type BindingInput = { battle: PreparedBattle; setupResult: SimulationSetupResult }

export const createBattleBinding = ({ battle: { battleId, armyRevisions, participants, groups }, setupResult }: BindingInput): BattleBinding => {
  const unitIds = new Map(setupResult.units.map(({ spawnKey, runtimeId }) => [spawnKey, runtimeId]))
  const groupIds = new Map(setupResult.groups.map(({ spawnKey, runtimeGroupId }) => [spawnKey, runtimeGroupId]))

  if (unitIds.size === participants.length && groupIds.size === groups.length && new Set(unitIds.values()).size === unitIds.size && new Set(groupIds.values()).size === groupIds.size) {
    return {
      battleId, gameDataVersion: 'army-v1', armyRevisions: structuredClone(armyRevisions),
      participants: participants.map(participant => {
        const runtimeId = unitIds.get(JSON.stringify([participant.armyId, participant.unitInstanceId]))

        if (runtimeId !== undefined) {
          return { ...participant, runtimeId }
        }
        throw new Error('missing-unit-binding')
      }),
      groups: groups.map(group => {
        const runtimeGroupId = groupIds.get(JSON.stringify([group.armyId, group.groupId]))

        if (runtimeGroupId !== undefined) {
          return { ...group, runtimeGroupId }
        }
        throw new Error('missing-group-binding')
      })
    }
  }
  throw new Error('invalid-setup-bijection')
}
