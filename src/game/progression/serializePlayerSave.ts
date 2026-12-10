import { type PlayerSave } from './progressionTypes'

// Mid-battle saves contain only the last roster checkpoint, acquisitions and reward ledger.
// An interrupted attempt is restored as a defeat, never as a fresh source of the same rewards.
export const serializePlayerSave = (save: PlayerSave): string => {
  const checkpoint = structuredClone(save)

  for (const army of Object.values(checkpoint.profile.armies)) {
    if (army.id.startsWith('player:')) {
      army.activeBattleId = null
    } else {
      delete checkpoint.profile.armies[army.id]
    }
  }
  checkpoint.profile.receipts = checkpoint.profile.receipts.filter(({ armyId }) => checkpoint.profile.armies[armyId] !== undefined)
  return JSON.stringify(checkpoint)
}
