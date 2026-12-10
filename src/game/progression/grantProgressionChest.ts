import { factions } from '../../data/factions/factions'
import { resolveTalentEconomy } from '../talents/resolveTalentEconomy'
import { createChestOffer } from './createChestOffer'
import { generateChestCards } from './generateChestCards'
import { type FactionId } from '../army/armyTypes'
import { type PlayerSave } from './progressionTypes'

type GrantChestInput = { save: PlayerSave; factionId: FactionId; price?: number; extraChoices?: number }

// Owns offer identity and its immutable generation snapshot for every source of chests.
export const grantProgressionChest = ({ save, factionId, price = 0, extraChoices = 0 }: GrantChestInput): void => {
  const current = save.factions[factionId]

  if (current !== null) {
    const id = `persistent:${save.nextId++}`
    const seed = Math.imul(save.nextId, 2654435761) >>> 0
    const recruitBonusPercent = resolveTalentEconomy(current.talents, factions[factionId].economyEffects)['chest-value']
    const offer = createChestOffer({ factionId, level: current.hero.level, extraChoices, recruitBonusPercent })
    const cards = generateChestCards({ factionId, seed, level: current.hero.level, chestId: id, extraChoices, recruitBonusPercent, offer })

    current.chests.push({ offer, id, seed, price, extraChoices, recruitBonusPercent, offeredAtLevel: current.hero.level, chosen: null, cards })
  } else {
    throw new Error('select-faction-first')
  }
}
