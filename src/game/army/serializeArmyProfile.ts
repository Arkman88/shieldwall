import { type ArmyProfile, type ArmyProfileSave } from './armyTypes'
import { parseArmyProfile } from './parseArmyProfile'

export const serializeArmyProfile = (profile: ArmyProfile): ArmyProfileSave => {
  const checkpoint = structuredClone(profile)

  for (const roster of Object.values(checkpoint.armies)) {
    roster.activeBattleId = null
  }
  return parseArmyProfile(JSON.stringify(checkpoint))
}
