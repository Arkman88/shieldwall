import { fitProgressionArmy } from '../progression/fitProgressionArmy'
import { prepareBattle } from './prepareBattle'
import { type PrepareBattleInput, type PreparationIssue, type PreparationResult } from './battleTypes'

type RepairBattleFormationInput = { input: PrepareBattleInput; issues: PreparationIssue[] }

// Try layouts on isolated rosters. Apply them together only after the production validator accepts both armies.
export const repairBattleFormation = ({ input, issues }: RepairBattleFormationInput): PreparationResult => {
  const { profile, arena, boss, learnedTalentsByArmy = {} } = input
  const armyIds = new Set(issues.map(({ armyId }) => armyId))
  const candidate = { ...profile, armies: { ...profile.armies } }
  let fits = true

  for (const armyId of armyIds) {
    const roster = structuredClone(profile.armies[armyId]!)

    candidate.armies[armyId] = roster
    fits = fitProgressionArmy({ roster, arena, boss, learnedTalents: learnedTalentsByArmy[armyId] }) && fits
  }
  if (fits) {
    const result = prepareBattle({ ...input, profile: candidate })

    if (result.ok) {
      for (const armyId of armyIds) {
        const original = profile.armies[armyId]!
        const roster = candidate.armies[armyId]!

        original.groups = roster.groups
        original.revision = roster.revision
        original.formationRevision = roster.formationRevision
      }
    }
    return result
  }
  return { ok: false, issues }
}
