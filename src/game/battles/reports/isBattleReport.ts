import { isRecord } from '../../army/isRecord'
import { type BattleReport } from './battleReportTypes'

export const isBattleReport = (input: unknown): input is BattleReport => {
  if (isRecord(input) && typeof input.durationSeconds === 'number' && Number.isFinite(input.durationSeconds) && input.durationSeconds >= 0 && Array.isArray(input.groups)) {
    const ids = new Set<string>()
    const { durationSeconds } = input

    return input.groups.every(group => {
      if (isRecord(group) && typeof group.armyId === 'string' && typeof group.groupId === 'string' && typeof group.className === 'string' && ['blue', 'red'].includes(String(group.side))
        && ['deployed', 'survivors', 'losses'].every(key => typeof group[key] === 'number' && Number.isSafeInteger(group[key]) && Number(group[key]) >= 0)
        && ['damage', 'healing', 'averageLifetimeSeconds'].every(key => typeof group[key] === 'number' && Number.isFinite(group[key]) && Number(group[key]) >= 0)
        && Number(group.survivors) + Number(group.losses) === group.deployed && Number(group.averageLifetimeSeconds) <= durationSeconds + 1e-9) {
        const key = JSON.stringify([group.armyId, group.groupId])
        const unique = ids.has(key) === false

        ids.add(key)
        return unique
      }
      return false
    })
  }
  return false
}
