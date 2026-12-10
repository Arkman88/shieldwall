import { isRecord } from '../army/isRecord'
import { unitClasses } from '../units/unitClasses'
import { type ChestOffer } from './progressionTypes'

export const validateChestOffer = (input: unknown): input is ChestOffer => {
  if (isRecord(input) && typeof input.cardCount === 'number' && Number.isSafeInteger(input.cardCount) && input.cardCount > 0 && Array.isArray(input.entries) && input.entries.length > 0) {
    const valid = input.entries.every(entry => isRecord(entry) && typeof entry.classId === 'string' && Object.hasOwn(unitClasses, entry.classId)
      && typeof entry.rarity === 'string' && typeof entry.count === 'number' && Number.isSafeInteger(entry.count) && entry.count > 0
      && typeof entry.chance === 'number' && Number.isFinite(entry.chance) && entry.chance >= 0)
    const total = input.entries.reduce((sum, entry) => sum + (isRecord(entry) && typeof entry.chance === 'number' ? entry.chance : 0), 0)

    return valid && Math.abs(total - 1) < 1e-9
  }
  return false
}
