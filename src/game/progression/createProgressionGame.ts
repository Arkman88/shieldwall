import { prepareBattle } from '../battles/prepareBattle'
import { factions } from '../../data/factions/factions'
import { createArmyRoster } from '../army/createArmyRoster'
import { createArmyCommander } from '../army/createArmyCommander'
import { type FactionId } from '../army/armyTypes'
import { type PrepareBattleInput, type BattleResult } from '../battles/battleTypes'
import { type PlayerSave, type FactionProgress } from './progressionTypes'
import { progressionConfig } from './progressionConfig'
import { generateChestCards } from './generateChestCards'
import { settleReward } from './settleReward'
import { assignPendingRecruits } from './assignPendingRecruits'

type ProgressionGameInput = { save: PlayerSave }

// Owns persistent progression commands and encounter/reward identity. No runtime or renderer objects are saved.
export const createProgressionGame = ({ save }: ProgressionGameInput) => {
  const createId = (): string => `persistent:${save.nextId++}`
  const progress = (): FactionProgress => {
    const value = save.factions[save.selectedFactionId]

    if (value !== null) {
      return value
    }
    throw new Error('select-faction-first')
  }
  const roster = () => save.profile.armies[`player:${save.selectedFactionId}`]!
  const addChest = (price: number): void => {
    const id = createId()
    const seed = Math.imul(save.nextId, 2654435761) >>> 0
    const current = progress()

    current.chests.push({ id, seed, price, offeredAtLevel: current.hero.level, chosen: null, cards: generateChestCards({ factionId: save.selectedFactionId, seed, level: current.hero.level, chestId: id }) })
  }
  const reward = (id: string, gold: number, xp: number, reason: string): void => {
    const current = progress()
    const previous = current.wallet.transactions.find(transaction => transaction.id === id)

    if (previous === undefined) {
      settleReward({ progress: current, transaction: { id, gold, xp, reason } })
      if (save.activeAttempt !== null) {
        save.activeAttempt.rewardIds.push(id)
      }
    }
  }
  const selectFaction = (factionId: FactionId): void => {
    if (save.activeAttempt === null) {
      save.selectedFactionId = factionId
      save.profile.selectedFactionId = factionId
      if (save.factions[factionId] === null) {
        save.factions[factionId] = { hero: { level: 1, xp: 0, talentPoints: 0, levelHistory: [] }, wallet: { gold: 0, transactions: [] }, purchasedChests: 0, chests: [], talents: [], evolutions: [], campaign: 0, encounter: 0, attempts: 0, firstVictories: [], battles: [] }
        save.profile.armies[`player:${factionId}`] = createArmyRoster(`player:${factionId}`, factionId)
        for (let index = 0; index < progressionConfig.startingChests; index++) {
          addChest(0)
        }
      }
    } else {
      throw new Error('faction-locked-during-battle')
    }
  }
  const prepare = (): PrepareBattleInput => {
    if (save.activeAttempt === null) {
      const current = progress()
      const army = roster()
      const factionId = current.encounter % 2 === 0 ? (save.selectedFactionId === 'rus' ? 'mongol-horde' : 'rus') : save.selectedFactionId
      const enemyId = `enemy:${save.nextId++}`
      const enemy = createArmyRoster(enemyId, factionId)
      const commander = createArmyCommander({ roster: enemy, createId })
      const battleId = `encounter:${save.selectedFactionId}:${current.attempts++}:${createId()}`
      const enemyClasses = progressionConfig.encounterClasses[current.encounter]!

      assignPendingRecruits({ roster: army, createId })
      for (const classId of Object.values(factions[factionId].units).map(({ classId }) => classId)) {
        if (enemyClasses.includes(classId)) {
          commander.recruit(classId, progressionConfig.enemyBaseCount + current.campaign * progressionConfig.enemyCampaignGrowth + current.encounter * progressionConfig.enemyEncounterGrowth, `${battleId}:${classId}`)
        }
      }
      assignPendingRecruits({ roster: enemy, createId })
      save.profile.armies[enemyId] = enemy
      const input: PrepareBattleInput = { profile: save.profile, battleId, blueArmyId: army.id, redArmyId: enemyId, arena: { ...progressionConfig.arena }, playtest: { seed: Math.imul(save.nextId, 1664525) >>> 0, factionModifiers: 'neutral-baseline', ruleset: 'army-progression-v1' } }
      const prepared = prepareBattle(input)

      if (prepared.ok) {
        save.activeAttempt = { battleId, factionId: save.selectedFactionId, rewardIds: [] }
        army.formationEditable = false
        return input
      }
      throw new Error('Не удалось разместить всю армию. На вкладке «Армия» разместите группы в своей зоне без пересечений. Для изменения построения между победами сначала завершите попытку похода.')
    }
    throw new Error('attempt-active')
  }
  const finish = ({ battleId, winner, reason, armyRevisions }: BattleResult): void => {
    const current = progress()
    const key = `campaign:${current.campaign}:encounter:${current.encounter}`

    if (current.battles.some(({ id }) => id === battleId)) {
      return
    }
    if (save.activeAttempt?.battleId === battleId) {
      if (winner === 'blue' && reason === 'elimination') {
        reward(`${battleId}:victory`, progressionConfig.victoryGold, 0, 'Победа')
        if (current.firstVictories.includes(key) === false) {
          reward(`first:${save.selectedFactionId}:${key}`, progressionConfig.firstVictoryGold, 0, 'Первая победа')
          current.firstVictories.push(key)
        }
        current.encounter++
        if (current.encounter === progressionConfig.encountersPerCampaign) {
          reward(`campaign:${save.selectedFactionId}:${current.campaign}`, progressionConfig.campaignGold, progressionConfig.campaignXp, 'Кампания завершена')
          for (let index = 0; index < progressionConfig.campaignChests; index++) {
            addChest(0)
          }
          createArmyCommander({ roster: roster(), createId }).recover()
          current.encounter = 0
          current.campaign++
        }
      } else {
        current.encounter = 0
      }
      current.battles.push({ id: battleId, winner, reason })
      save.activeAttempt = null
      for (const { armyId } of armyRevisions) {
        if (armyId.startsWith('enemy:')) {
          delete save.profile.armies[armyId]
        }
      }
      save.profile.receipts = save.profile.receipts.filter(({ armyId }) => save.profile.armies[armyId] !== undefined)
    } else {
      throw new Error('unknown-battle-result')
    }
  }

  return {
    save, progress, roster, selectFaction, prepare, finish,
    endCampaignAttempt: (): void => {
      if (save.activeAttempt === null) {
        createArmyCommander({ roster: roster(), createId }).recover()
        progress().encounter = 0
      } else {
        throw new Error('finish-battle-first')
      }
    },
    organize: (): void => {
      if (save.activeAttempt === null) {
        assignPendingRecruits({ roster: roster(), createId })
      }
    },
    moveGroup: (groupId: string, x: number, z: number): void => {
      createArmyCommander({ roster: roster(), createId }).moveGroup(groupId, { x, z })
    },
    get chestPrice() { return progressionConfig.chestBasePrice + progress().purchasedChests * progressionConfig.chestPriceIncrease },
    buyChest: (): void => {
      const current = progress()
      const price = progressionConfig.chestBasePrice + current.purchasedChests * progressionConfig.chestPriceIncrease
      const id = `purchase:${save.selectedFactionId}:${current.purchasedChests}`

      settleReward({ progress: current, transaction: { id, gold: -price, xp: 0, reason: 'Покупка сундука' } })
      current.purchasedChests++
      addChest(price)
    },
    chooseCard: (chestId: string, cardId: string): void => {
      const current = progress()
      const chest = current.chests.find(({ id }) => id === chestId)
      const card = chest?.cards.find(({ id }) => id === cardId)

      if (chest !== undefined && card !== undefined && chest.chosen === null) {
        createArmyCommander({ roster: roster(), createId }).recruit(card.classId, card.count, chest.id)
        chest.chosen = card.id
      } else if (chest?.chosen !== cardId) {
        throw new Error('invalid-chest-selection')
      }
    },
    rewardKill: (battleId: string, unitInstanceId: string): void => {
      if (save.activeAttempt?.battleId === battleId) {
        reward(`${battleId}:kill:${unitInstanceId}`, progressionConfig.killGold, progressionConfig.killXp, 'Уничтожен противник')
      }
    },
  }
}
export type ProgressionGame = ReturnType<typeof createProgressionGame>
