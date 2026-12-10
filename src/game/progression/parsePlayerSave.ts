import { isCampaignPosition } from '../campaigns/isCampaignPosition'
import { isBattleReport } from '../battles/reports/isBattleReport'
import { evolutions } from '../../data/evolutions/evolutions'
import { migratePlayerSave } from './migratePlayerSave'
import { validateChestOffer } from './validateChestOffer'
import { validateCampaign } from '../campaigns/validateCampaign'
import { isCampaignDefinition } from '../campaigns/isCampaignDefinition'
import { talentCatalog } from '../talents/talentCatalog'
import { validateLearnedTalents } from '../talents/validateLearnedTalents'
import { generateChestCards } from './generateChestCards'
import { isRecord } from '../army/isRecord'
import { parseArmyProfile } from '../army/parseArmyProfile'
import { createArmyCommander } from '../army/createArmyCommander'
import { type PlayerSave } from './progressionTypes'
import { factions } from '../../data/factions/factions'
import { xpForLevel } from './xpForLevel'

export const parsePlayerSave = (json: string): PlayerSave => {
  const input: unknown = migratePlayerSave(JSON.parse(json))
  const integer = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
  const strings = (value: unknown): value is string[] => Array.isArray(value) && value.every(item => typeof item === 'string') && new Set(value).size === value.length
  const fail = (): never => { throw new Error('invalid-player-save: unsupported version or corrupt progression; original save retained') }

  if (isRecord(input) && input.schemaVersion === 2 && input.contentVersion === 'catalogs-v1' && input.ruleset === 'army-progression-v1' && (typeof input.selectedFactionId === 'string' && Object.hasOwn(factions, input.selectedFactionId)) && integer(input.nextId) && input.nextId > 0 && isRecord(input.factions) && (input.activeAttempt === null || (isRecord(input.activeAttempt) && typeof input.activeAttempt.battleId === 'string' && input.activeAttempt.factionId === input.selectedFactionId && strings(input.activeAttempt.rewardIds)))) {
    for (const factionId of Object.keys(factions)) {
      if (Object.hasOwn(input.factions, factionId) === false) {
        input.factions[factionId] = null
      }
    }
    if (Object.keys(input.factions).every(id => Object.hasOwn(factions, id)) === false) {
      fail()
    }
    const profile = parseArmyProfile(JSON.stringify(input.profile))
    const persistentIds = new Set<string>()

    for (const factionId of Object.keys(factions) as (keyof typeof factions)[]) {
      const current = input.factions[factionId]

      if (current !== null) {
        if (isRecord(current) && isRecord(current.xpCurve) && integer(current.xpCurve.base) && current.xpCurve.base > 0 && integer(current.xpCurve.perLevel) && isCampaignDefinition(current.campaignDefinition) && isCampaignPosition({ input: current, definition: current.campaignDefinition }) && (current.campaignStatus !== 'completed' || input.activeAttempt === null || (isRecord(input.activeAttempt) && input.activeAttempt.factionId !== factionId)) && isRecord(current.hero) && (current.hero.simulationSpeed === undefined || current.hero.simulationSpeed === 1 || current.hero.simulationSpeed === 2 || current.hero.simulationSpeed === 4) && integer(current.hero.level) && current.hero.level > 0 && integer(current.hero.xp) && current.hero.xp < xpForLevel(current.hero.level, { base: current.xpCurve.base, perLevel: current.xpCurve.perLevel }) && integer(current.hero.talentPoints) && Array.isArray(current.hero.levelHistory) && current.hero.levelHistory.length === current.hero.level - 1 && current.hero.levelHistory.every((entry, index) => isRecord(entry) && entry.level === index + 2 && typeof entry.rewardId === 'string') && strings(current.talents) && validateLearnedTalents({ learnedIds: current.talents, nodes: talentCatalog }) && current.talents.length + current.hero.talentPoints === current.hero.level - 1 && strings(current.evolutions) && current.evolutions.every(id => Object.hasOwn(evolutions, id)) && integer(current.purchasedChests) && integer(current.campaign) && integer(current.encounter) && current.encounter < current.campaignDefinition.encounters.length && integer(current.attempts) && strings(current.firstVictories) && Array.isArray(current.battles) && current.battles.every(entry => isRecord(entry) && typeof entry.id === 'string' && (entry.encounterName === undefined || typeof entry.encounterName === 'string') && (entry.missionCompleted === undefined || typeof entry.missionCompleted === 'boolean') && (entry.milestone === undefined || typeof entry.milestone === 'string') && (entry.report === undefined || isBattleReport(entry.report)) && ['blue', 'red'].includes(String(entry.winner)) && ['elimination', 'abandoned', 'interrupted'].includes(String(entry.reason))) && isRecord(current.wallet) && integer(current.wallet.gold) && Array.isArray(current.wallet.transactions) && Array.isArray(current.chests) && profile.armies[`player:${factionId}`]?.factionId === factionId) {
          validateCampaign(current.campaignDefinition)
          if (current.pendingEncounterIds !== undefined) {
            const expected = current.campaignDefinition.encounters[current.encounter]?.nextEncounterIds
            const valid = strings(current.pendingEncounterIds) && current.pendingEncounterIds.length > 1
              && JSON.stringify(current.pendingEncounterIds) === JSON.stringify(expected) && input.activeAttempt === null

            if (valid === false) {
              fail()
            }
          }
          const ids = new Set<string>()
          let balance = 0
          let totalXp = 0

          for (const entry of current.wallet.transactions) {
            if (isRecord(entry) && typeof entry.id === 'string' && ids.has(entry.id) === false && typeof entry.reason === 'string' && typeof entry.gold === 'number' && Number.isSafeInteger(entry.gold) && integer(entry.xp)) {
              ids.add(entry.id)
              balance += entry.gold
              totalXp += entry.xp
              if (balance < 0) {
                fail()
              }
            } else {
              fail()
            }
          }
          if (balance !== current.wallet.gold || totalXp !== current.hero.xp + (current.hero.level - 1) * current.xpCurve.base + (current.hero.level - 1) * (current.hero.level - 2) * current.xpCurve.perLevel / 2 || current.hero.levelHistory.some(entry => isRecord(entry) && ids.has(String(entry.rewardId)) === false)) {
            fail()
          }
          ids.clear()
          for (const chest of current.chests) {
            if (isRecord(chest) && typeof chest.id === 'string' && ids.has(chest.id) === false && integer(chest.seed) && integer(chest.offeredAtLevel) && chest.offeredAtLevel > 0 && chest.offeredAtLevel <= current.hero.level && integer(chest.price) && Array.isArray(chest.cards) && (chest.extraChoices === undefined || integer(chest.extraChoices)) && (chest.recruitBonusPercent === undefined || integer(chest.recruitBonusPercent)) && validateChestOffer(chest.offer) && chest.cards.length === chest.offer.cardCount && chest.cards.every(card => isRecord(card) && typeof card.id === 'string' && card.kind === 'recruit' && typeof card.classId === 'string' && Object.values(factions[factionId].units).some(unit => unit.classId === card.classId) && integer(card.count) && card.count > 0) && (chest.chosen === null || chest.cards.some(card => isRecord(card) && card.id === chest.chosen))) {
              const cards = generateChestCards({ factionId, seed: chest.seed, level: chest.offeredAtLevel, chestId: chest.id, extraChoices: Number(chest.extraChoices ?? 0), recruitBonusPercent: Number(chest.recruitBonusPercent ?? 0), offer: chest.offer })

              if (JSON.stringify(cards) !== JSON.stringify(chest.cards)) {
                fail()
              }
              ids.add(chest.id)
              if (chest.chosen !== null) {
                const chosen = cards.find(({ id }) => id === chest.chosen)!
                const acquisition = profile.armies[`player:${factionId}`]!.acquisitions[chest.id]

                if (acquisition === undefined || acquisition.factionUnitId !== factions[factionId].units[chosen.classId]?.id || acquisition.unitIds.length !== chosen.count) {
                  fail()
                }
              }
            } else {
              fail()
            }
          }
          const purchased = current.chests.filter(chest => isRecord(chest) && Number(chest.price) > 0)

          if (purchased.length !== current.purchasedChests || current.battles.length !== new Set(current.battles.map(entry => isRecord(entry) ? entry.id : '')).size) {
            fail()
          }
          for (let index = 0; index < purchased.length; index++) {
            const transactions = current.wallet.transactions.filter(entry => isRecord(entry) && (entry.id === `purchase:${factionId}:${index}` || entry.id === `gold-chest:${factionId}:${index}`))
            const transaction = transactions[0]
            const chest = purchased[index]

            if (transactions.length !== 1 || isRecord(chest) === false || isRecord(transaction) === false || transaction.gold !== -Number(chest.price) || transaction.xp !== 0) {
              fail()
            }
          }
          for (const victory of current.firstVictories) {
            if (current.wallet.transactions.some(entry => isRecord(entry) && entry.id === `first:${factionId}:${victory}`) === false) {
              fail()
            }
          }
          for (const battle of current.battles) {
            if (isRecord(battle) && battle.reason !== 'interrupted' && profile.receipts.some(receipt => receipt.armyId === `player:${factionId}` && receipt.battleId === battle.id) === false) {
              fail()
            }
          }
          const actual = profile.armies[`player:${factionId}`]!.talentModifiers ?? []

          if (JSON.stringify(actual) !== '[]') {
            fail()
          }
        } else {
          fail()
        }
      } else if (profile.armies[`player:${factionId}`] !== undefined) {
        fail()
      }
    }
    const save = input as PlayerSave

    if (profile.selectedFactionId !== save.selectedFactionId) {
      fail()
    }
    for (const army of Object.values(profile.armies)) {
      for (const id of [...Object.keys(army.units), ...army.groups.map(({ id }) => id)]) {
        if (persistentIds.has(id) || (id.startsWith('persistent:') && (Number.isSafeInteger(Number(id.split(':')[1])) === false || Number(id.split(':')[1]) >= save.nextId))) {
          fail()
        }
        persistentIds.add(id)
      }
    }
    for (const current of Object.values(save.factions)) {
      if (current !== null) {
        for (const chest of current.chests) {
          if (persistentIds.has(chest.id) || Number(chest.id.split(':')[1]) >= save.nextId) {
            fail()
          }
          persistentIds.add(chest.id)
        }
      }
    }
    for (const current of Object.values(save.factions)) {
      if (current !== null) {
        current.hero.simulationSpeed ??= 1
      }
    }
    save.profile = profile
    if (save.activeAttempt !== null) {
      const { factionId, battleId } = save.activeAttempt
      const current = save.factions[factionId]
      const roster = save.profile.armies[`player:${factionId}`]

      if (current !== null && roster !== undefined && current.battles.every(({ id }) => id !== battleId)) {
        createArmyCommander({ roster, createId: () => `persistent:${save.nextId++}` }).recover()
        delete current.pendingEncounterIds
        current.encounter = 0
        current.battles.push({ id: battleId, winner: 'red', reason: 'interrupted' })
        save.activeAttempt = null
      } else {
        fail()
      }
    }
    return save
  }
  return fail()
}
