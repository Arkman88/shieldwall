import { validateGameCatalogs } from '../catalog/validateGameCatalogs'
import { createChestOffer } from './createChestOffer'
import { campaigns, defaultCampaignId } from '../../data/campaigns/campaigns'
import { validateCampaign } from '../campaigns/validateCampaign'
import { resolveEnemyFaction } from '../campaigns/resolveEnemyFaction'
import { type AbilityDefinition } from '../../simulation/abilities/abilityTypes'
import { roundTalentGold } from '../talents/roundTalentGold'
import { resolveTalentEconomy } from '../talents/resolveTalentEconomy'
import { talentBranches } from '../talents/talentBranches'
import { layoutTalentTree } from '../talents/layoutTalentTree'
import { talentStatEffects } from '../talents/talentStatEffects'
import { talentEconomyEffects } from '../talents/talentEconomyEffects'
import { talentRewardRoll } from '../talents/talentRewardRoll'
import { resolveTalentChestPrice } from '../talents/resolveTalentChestPrice'
import { resolveTalentGold } from '../talents/resolveTalentGold'
import { talentCatalog } from '../talents/talentCatalog'
import { parseTalentCatalog } from '../talents/parseTalentCatalog'
import { createTalentProgression } from '../talents/createTalentProgression'
import { prepareBattle } from '../battles/prepareBattle'
import { factions } from '../../data/factions/factions'
import { createArmyRoster } from '../army/createArmyRoster'
import { createArmyCommander } from '../army/createArmyCommander'
import { type FactionId } from '../army/armyTypes'
import { type PrepareBattleInput, type BattleResult } from '../battles/battleTypes'
import { type PlayerSave, type FactionProgress, type Hero } from './progressionTypes'
import { progressionConfig } from './progressionConfig'
import { generateChestCards } from './generateChestCards'
import { settleReward } from './settleReward'
import { assignPendingRecruits } from './assignPendingRecruits'

type ProgressionGameInput = { save: PlayerSave }

// Owns persistent progression commands and encounter/reward identity. No runtime or renderer objects are saved.
export const createProgressionGame = ({ save }: ProgressionGameInput) => {
  const layout = layoutTalentTree(talentCatalog)
  const catalog = parseTalentCatalog(talentCatalog).map(node => ({ ...node,
    direction: talentBranches[node.id.split('-')[0] ?? '']?.direction ?? (node.nodeType === 'direction' ? node.name : null),
    specialization: talentBranches[node.id.split('-')[0] ?? '']?.specialization ?? null,
    position: layout.get(node.id) ?? { x: 0, y: 0 },
    visualSize: node.nodeType === 'keystone' ? 36 : node.nodeType === 'terminal' ? 28 : 23,
    effects: [...(talentStatEffects[node.id] ?? []), ...(talentEconomyEffects[node.id] ?? [])]
  }))
  const createId = (): string => `persistent:${save.nextId++}`
  const progress = (): FactionProgress => {
    const value = save.factions[save.selectedFactionId]

    if (value !== null) {
      return value
    }
    throw new Error('select-faction-first')
  }
  const roster = () => save.profile.armies[`player:${save.selectedFactionId}`]!
  const addChest = (price: number, extraChoices = 0): void => {
    const id = createId()
    const seed = Math.imul(save.nextId, 2654435761) >>> 0
    const current = progress()
    const recruitBonusPercent = resolveTalentEconomy(current.talents, factions[save.selectedFactionId].economyEffects)['chest-value']

    const offer = createChestOffer({ factionId: save.selectedFactionId, level: current.hero.level, extraChoices, recruitBonusPercent })

    current.chests.push({ offer, id, seed, price, extraChoices, recruitBonusPercent, offeredAtLevel: current.hero.level, chosen: null, cards: generateChestCards({ factionId: save.selectedFactionId, seed, level: current.hero.level, chestId: id, extraChoices, recruitBonusPercent, offer }) })
  }
  const reward = (id: string, gold: number, xp: number, reason: string): void => {
    const current = progress()
    const previous = current.wallet.transactions.find(transaction => transaction.id === id)

    if (previous === undefined) {
      settleReward({ progress: current, transaction: { id, gold: resolveTalentGold({ learnedIds: current.talents, factionEffects: factions[save.selectedFactionId].economyEffects, gold, reason, rewardId: id }), xp, reason } })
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
        save.factions[factionId] = { xpCurve: { base: progressionConfig.xpBase, perLevel: progressionConfig.xpPerLevel }, hero: { simulationSpeed: 1, level: 1, xp: 0, talentPoints: 0, levelHistory: [] }, wallet: { gold: 0, transactions: [] }, purchasedChests: 0, chests: [], talents: [], evolutions: [], campaignDefinition: structuredClone(campaigns[defaultCampaignId]!), campaign: 0, encounter: 0, attempts: 0, firstVictories: [], battles: [] }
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
      const { campaignDefinition } = current
      const encounter = campaignDefinition.encounters[current.encounter]!
      const factionId = resolveEnemyFaction({ playerFactionId: save.selectedFactionId, encounter })
      const abilitiesByUnit: Record<string, readonly AbilityDefinition[]> = {}
      const enemyId = `enemy:${save.nextId++}`
      const enemy = createArmyRoster(enemyId, factionId)
      const commander = createArmyCommander({ roster: enemy, createId })
      const battleId = `encounter:${save.selectedFactionId}:${current.attempts++}:${createId()}`
      validateCampaign(campaignDefinition)

      if (current.encounter > 0 && resolveTalentEconomy(current.talents, factions[save.selectedFactionId].economyEffects)['between-battle-gold'] > 0) {
        reward(`talent-supply:${current.campaign}:${current.encounter}`, resolveTalentEconomy(current.talents, factions[save.selectedFactionId].economyEffects)['between-battle-gold'], 0, 'Прибавка обоза')
      }
      assignPendingRecruits({ roster: army, createId })
      for (const [index, group] of encounter.groups.entries()) {
        const { classId, count, growthPerCampaign, modifiers = [], leaderAbilities = [], placement } = group
        const ids = commander.recruit(classId, count + current.campaign * growthPerCampaign, `${battleId}:group:${index}`)

        for (const id of ids) {
          if (modifiers.length > 0) {
            commander.improve(id, `encounter:${index}`, modifiers)
          }
        }
        if (ids[0] !== undefined && leaderAbilities.length > 0) {
          abilitiesByUnit[ids[0]] = leaderAbilities
        }
        if (placement !== undefined) {
          commander.createGroup(classId, ids, placement)
        }
      }
      assignPendingRecruits({ roster: enemy, createId })
      save.profile.armies[enemyId] = enemy
      const input: PrepareBattleInput = { profile: save.profile, learnedTalentsByArmy: { [army.id]: [...current.talents] }, battleId, blueArmyId: army.id, redArmyId: enemyId, abilitiesByUnit, arena: { ...encounter.arena }, playtest: { seed: Math.imul(save.nextId, 1664525) >>> 0, factionModifiers: 'neutral-baseline', ruleset: 'army-progression-v1' } }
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
    const { campaignDefinition } = current
    const encounter = campaignDefinition.encounters[current.encounter]!
    const key = `campaign:${current.campaign}:encounter:${current.encounter}`

    if (current.battles.some(({ id }) => id === battleId)) {
      return
    }
    if (save.activeAttempt?.battleId === battleId) {
      if (winner === 'blue' && reason === 'elimination') {
        reward(`${battleId}:victory`, encounter.reward.gold, 0, 'Победа')
        if (talentRewardRoll(`${battleId}:small`) < resolveTalentEconomy(current.talents, factions[save.selectedFactionId].economyEffects)['small-reward-chance'] / 100) {
          reward(`${battleId}:small`, Math.floor(10 * (100 + resolveTalentEconomy(current.talents, factions[save.selectedFactionId].economyEffects)['small-reward-value']) / 100), 0, 'Малая награда')
        }
        if (talentRewardRoll(`${battleId}:choice`) < resolveTalentEconomy(current.talents, factions[save.selectedFactionId].economyEffects)['extra-choice-chance'] / 100) {
          addChest(0, 1)
        }
        if (resolveTalentEconomy(current.talents, factions[save.selectedFactionId].economyEffects)['boss-gold'] > 0 && encounter.kind === 'boss') {
          reward(`${battleId}:boss`, resolveTalentEconomy(current.talents, factions[save.selectedFactionId].economyEffects)['boss-gold'], 0, 'Награда за предводителя')
        }
        if (resolveTalentEconomy(current.talents, factions[save.selectedFactionId].economyEffects)['campaign-choice'] > 0 && current.wallet.transactions.every(({ id }) => id !== `talent-choice:${current.campaign}`)) {
          reward(`talent-choice:${current.campaign}`, 0, 0, 'Дополнительный выбор')
          addChest(0, 1)
        }
        if (current.firstVictories.includes(key) === false) {
          reward(`first:${save.selectedFactionId}:${key}`, encounter.reward.firstVictoryGold, 0, 'Первая победа')
          current.firstVictories.push(key)
        }
        current.encounter++
        if (current.encounter === campaignDefinition.encounters.length) {
          reward(`campaign:${save.selectedFactionId}:${current.campaign}`, campaignDefinition.reward.gold, campaignDefinition.reward.xp, 'Кампания завершена')
          for (let index = 0; index < campaignDefinition.reward.chests; index++) {
            addChest(0)
          }
          createArmyCommander({ roster: roster(), createId }).recover()
          current.encounter = 0
          current.campaign++
          const nextDefinition = campaigns[campaignDefinition.nextCampaignId ?? campaignDefinition.id]

          if (nextDefinition !== undefined) {
            validateCampaign(nextDefinition)
            current.campaignDefinition = structuredClone(nextDefinition)
          }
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

  validateGameCatalogs()

  return {
    save, progress, roster, selectFaction, prepare, finish,
    setSimulationSpeed: (speed: Hero['simulationSpeed']): void => {
      progress().hero.simulationSpeed = speed
    },
    campaigns,
    selectCampaign: (campaignId: string): void => {
      const definition = campaigns[campaignId]
      const current = progress()

      if (save.activeAttempt === null && roster().formationEditable && definition !== undefined) {
        validateCampaign(definition)
        current.campaignDefinition = structuredClone(definition)
        current.encounter = 0
      } else {
        throw new Error('campaign-unavailable-or-locked')
      }
    },
    talentCatalog: catalog,
    talents: () => createTalentProgression({ progress: progress(), nodes: catalog }),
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
    get chestPrice() { return resolveTalentChestPrice({ learnedIds: progress().talents, factionEffects: factions[save.selectedFactionId].economyEffects, basePrice: progressionConfig.chestBasePrice + progress().purchasedChests * progressionConfig.chestPriceIncrease }) },
    buyChest: (): void => {
      const current = progress()
      const price = resolveTalentChestPrice({ learnedIds: current.talents, factionEffects: factions[save.selectedFactionId].economyEffects, basePrice: progressionConfig.chestBasePrice + current.purchasedChests * progressionConfig.chestPriceIncrease })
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
        const current = progress()
        const enemy = Object.values(save.profile.armies).find(army => army.id.startsWith('enemy:') && army.units[unitInstanceId] !== undefined)
        const unit = enemy?.units[unitInstanceId]
        const rarity = unit === undefined ? undefined : factions[unit.factionId].units[unit.classId]?.rarity
        const eliteBonus = resolveTalentEconomy(current.talents, factions[save.selectedFactionId].economyEffects)['elite-gold'] > 0 && rarity !== undefined && ['rare', 'epic', 'legendary'].includes(rarity) ? 1 + resolveTalentEconomy(current.talents, factions[save.selectedFactionId].economyEffects)['elite-gold'] / 100 : 1

        reward(`${battleId}:kill:${unitInstanceId}`, roundTalentGold({ amount: progressionConfig.killGold * eliteBonus, rewardId: `${battleId}:kill:${unitInstanceId}` }), progressionConfig.killXp, 'Уничтожен противник')
      }
    },
  }
}
export type ProgressionGame = ReturnType<typeof createProgressionGame>
