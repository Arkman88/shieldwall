import { advanceCampaignMission } from '../campaigns/advanceCampaignMission'
import { bosses } from '../../data/bosses/bosses'
import { type BattleBoss } from '../bosses/bossTypes'
import { createCampaignRun } from '../campaigns/createCampaignRun'
import { linearizeCampaign } from '../campaigns/linearizeCampaign'
import { grantProgressionChest } from './grantProgressionChest'
import { settleGoldChests } from './settleGoldChests'
import { getGoldChestThreshold } from './getGoldChestThreshold'
import { getEncounterUnitCount } from '../campaigns/getEncounterUnitCount'
import { validateGameCatalogs } from '../catalog/validateGameCatalogs'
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
import { resolveTalentGold } from '../talents/resolveTalentGold'
import { talentCatalog } from '../talents/talentCatalog'
import { parseTalentCatalog } from '../talents/parseTalentCatalog'
import { createTalentProgression } from '../talents/createTalentProgression'
import { prepareBattle } from '../battles/prepareBattle'
import { repairBattleFormation } from '../battles/repairBattleFormation'
import { battlefieldMaps } from '../../data/terrain/battlefieldMaps'
import { factions } from '../../data/factions/factions'
import { createArmyRoster } from '../army/createArmyRoster'
import { createArmyCommander } from '../army/createArmyCommander'
import { type FactionId } from '../army/armyTypes'
import { type PrepareBattleInput, type BattleResult } from '../battles/battleTypes'
import { type PlayerSave, type FactionProgress, type Hero } from './progressionTypes'
import { progressionConfig } from './progressionConfig'
import { settleReward } from './settleReward'
import { assignPendingRecruits } from './assignPendingRecruits'
import { upgradePendingChestOffers } from './upgradePendingChestOffers'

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
  const reward = (id: string, gold: number, xp: number, reason: string): void => {
    const current = progress()
    const previous = current.wallet.transactions.find(transaction => transaction.id === id)

    if (previous === undefined) {
      settleReward({ progress: current, transaction: { id, gold: resolveTalentGold({ learnedIds: current.talents, factionEffects: factions[save.selectedFactionId].economyEffects, gold, reason, rewardId: id }), xp, reason } })
      settleGoldChests({ save, factionId: save.selectedFactionId })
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
        save.factions[factionId] = { xpCurve: { base: progressionConfig.xpBase, perLevel: progressionConfig.xpPerLevel }, hero: { simulationSpeed: 1, level: 1, xp: 0, talentPoints: 0, levelHistory: [] }, wallet: { gold: 0, transactions: [] }, purchasedChests: 0, chests: [], talents: [], evolutions: [], campaignDefinition: createCampaignRun({ definition: campaigns[defaultCampaignId]!, completedCampaigns: 0 }), campaignStatus: 'active', chapterIndex: 0, missionIndex: 0, completedMissionIds: [], campaign: 0, encounter: 0, attempts: 0, firstVictories: [], battles: [] }
        save.profile.armies[`player:${factionId}`] = createArmyRoster(`player:${factionId}`, factionId)
        for (let index = 0; index < progressionConfig.startingChests; index++) {
          grantProgressionChest({ save, factionId: save.selectedFactionId })
        }
      }
      settleGoldChests({ save, factionId })
    } else {
      throw new Error('faction-locked-during-battle')
    }
  }
  const prepare = (): PrepareBattleInput => {
    const current = progress()

    if ((current.campaignStatus === 'active' || current.campaignStatus === undefined) && save.activeAttempt === null && (current.pendingEncounterIds?.length ?? 0) === 0) {
      const army = roster()
      const { campaignDefinition } = current
      const encounter = campaignDefinition.encounters[current.encounter]!
      const canonicalEncounters = campaigns[campaignDefinition.id]?.chapters?.[current.chapterIndex ?? 0]?.missions[current.missionIndex ?? 0]?.encounters
      const canonicalTerrain = canonicalEncounters?.find(({ id }) => id === encounter.id)?.terrain
      const terrain = encounter.terrain === undefined ? canonicalTerrain : { ...encounter.terrain, section: encounter.terrain.section ?? (canonicalTerrain?.mapId === encounter.terrain.mapId ? canonicalTerrain.section : 0) }
      const factionId = resolveEnemyFaction({ playerFactionId: save.selectedFactionId, encounter })
      const abilitiesByUnit: Record<string, readonly AbilityDefinition[]> = {}
      const enemyId = `enemy:${save.nextId++}`
      const fixedGroupIds = new Set<string>()
      let boss: BattleBoss | undefined
      const enemy = createArmyRoster(enemyId, factionId)
      const commander = createArmyCommander({ roster: enemy, createId, ruleset: 'army-progression-v1' })
      const battleId = `encounter:${save.selectedFactionId}:${current.attempts}:${createId()}`
      validateCampaign(campaignDefinition)

      if (current.encounter > 0 && resolveTalentEconomy(current.talents, factions[save.selectedFactionId].economyEffects)['between-battle-gold'] > 0) {
        reward(`talent-supply:${campaignDefinition.id}:${current.campaign}:${encounter.id}`, resolveTalentEconomy(current.talents, factions[save.selectedFactionId].economyEffects)['between-battle-gold'], 0, 'Прибавка обоза')
      }
      assignPendingRecruits({ roster: army, createId })
      for (const [index, group] of encounter.groups.entries()) {
        const { classId, modifiers = [], leaderAbilities = [], placement } = group
        const ids = commander.recruit(classId, getEncounterUnitCount(group, current.campaign), `${battleId}:group:${index}`)
        const isBoss = group.boss === true || (encounter.kind === 'boss' && encounter.groups.every(({ boss }) => boss === undefined) && index === 0 && group.count === 1 && group.growthPerCampaign === 0)

        if (isBoss && ids[0] !== undefined) {
          const definition = bosses[factionId][(current.missionIndex ?? 0) % bosses[factionId].length]!

          boss = { ...definition, factionId, unitInstanceId: ids[0] }
        }

        for (const id of ids) {
          if (modifiers.length > 0) {
            commander.improve(id, `encounter:${index}`, modifiers)
          }
        }
        if (ids[0] !== undefined && leaderAbilities.length > 0) {
          abilitiesByUnit[ids[0]] = leaderAbilities
        }
        if (placement !== undefined) {
          fixedGroupIds.add(commander.createGroup(classId, ids, placement))
        }
      }
      assignPendingRecruits({ roster: enemy, createId, fixedGroupIds })
      save.profile.armies[enemyId] = enemy
      const input: PrepareBattleInput = { terrain: terrain !== undefined && battlefieldMaps[terrain.mapId].arena.x === encounter.arena.x && battlefieldMaps[terrain.mapId].arena.z === encounter.arena.z ? terrain : undefined, boss, profile: save.profile, learnedTalentsByArmy: { [army.id]: [...current.talents] }, battleId, blueArmyId: army.id, redArmyId: enemyId, abilitiesByUnit, arena: { ...encounter.arena }, playtest: { seed: Math.imul(save.nextId, 1664525) >>> 0, factionModifiers: 'neutral-baseline', ruleset: 'army-progression-v1' } }
      let prepared = prepareBattle(input)

      if (prepared.ok === false && prepared.issues.every(({ code }) => code === 'placement-unresolved')) {
        prepared = repairBattleFormation({ input, issues: prepared.issues })
      }
      if (prepared.ok) {
        current.attempts++
        save.activeAttempt = { battleId, factionId: save.selectedFactionId, rewardIds: [] }
        army.formationEditable = false
        return input
      }
      delete save.profile.armies[enemyId]
      throw new Error(prepared.issues.every(({ code }) => code === 'placement-unresolved')
        ? 'Армия не помещается на поле даже после автоматического размещения.'
        : 'Не удалось подготовить бой: некорректный состав или характеристики армии.')
    }
    throw new Error(current.campaignStatus === 'completed' ? 'campaign-completed' : 'attempt-active')
  }
  const finish = ({ battleId, winner, reason, armyRevisions, report }: BattleResult): void => {
    const current = progress()
    const { campaignDefinition } = current
    const encounter = campaignDefinition.encounters[current.encounter]!
    const key = `campaign:${campaignDefinition.id}:${current.campaign}:encounter:${encounter.id}`
    const nextIds = encounter.nextEncounterIds ?? (campaignDefinition.encounters[current.encounter + 1] === undefined ? [] : [campaignDefinition.encounters[current.encounter + 1]!.id])
    const chapter = campaignDefinition.chapters?.[current.chapterIndex ?? 0]
    const mission = chapter?.missions[current.missionIndex ?? 0]
    let missionCompleted = false
    let milestone: string | undefined
    const legacyKey = `campaign:${current.campaign}:encounter:${current.encounter}`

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
          grantProgressionChest({ save, factionId: save.selectedFactionId, extraChoices: 1 })
        }
        if (resolveTalentEconomy(current.talents, factions[save.selectedFactionId].economyEffects)['boss-gold'] > 0 && encounter.kind === 'boss') {
          reward(`${battleId}:boss`, resolveTalentEconomy(current.talents, factions[save.selectedFactionId].economyEffects)['boss-gold'], 0, 'Награда за предводителя')
        }
        if (resolveTalentEconomy(current.talents, factions[save.selectedFactionId].economyEffects)['campaign-choice'] > 0 && current.wallet.transactions.every(({ id }) => id !== `talent-choice:${campaignDefinition.id}:${current.campaign}`)) {
          reward(`talent-choice:${campaignDefinition.id}:${current.campaign}`, 0, 0, 'Дополнительный выбор')
          grantProgressionChest({ save, factionId: save.selectedFactionId, extraChoices: 1 })
        }
        if (current.firstVictories.includes(key) === false && (campaignDefinition.id !== defaultCampaignId || current.firstVictories.includes(legacyKey) === false)) {
          reward(`first:${save.selectedFactionId}:${key}`, encounter.reward.firstVictoryGold, 0, 'Первая победа')
          current.firstVictories.push(key)
        }
        if (nextIds.length === 0) {
          const nextDefinition = campaigns[campaignDefinition.nextCampaignId ?? campaignDefinition.id]

          reward(`campaign:${campaignDefinition.id}:${save.selectedFactionId}:${current.campaign}`, campaignDefinition.reward.gold, campaignDefinition.reward.xp, mission === undefined ? 'Поход завершён' : 'Миссия завершена')
          for (let index = 0; index < campaignDefinition.reward.chests; index++) {
            grantProgressionChest({ save, factionId: save.selectedFactionId })
          }
          createArmyCommander({ roster: roster(), createId }).recover()
          current.encounter = 0
          delete current.pendingEncounterIds
          current.campaign++
          missionCompleted = true
          if (chapter !== undefined && mission !== undefined) {
            const advancement = advanceCampaignMission(current)

            milestone = advancement.campaignCompleted ? `Кампания завершена. ${chapter.objective}`
              : advancement.chapterCompleted ? `Глава завершена. ${chapter.objective}` : `Миссия завершена. ${mission.objective}`
            if (advancement.campaignCompleted) {
              const completionReward = campaignDefinition.completionReward
              const completionRewardId = `campaign-complete:${save.selectedFactionId}:${campaignDefinition.id}`

              if (completionReward !== undefined && current.wallet.transactions.every(({ id }) => id !== completionRewardId)) {
                reward(completionRewardId, completionReward.gold, completionReward.xp, 'Кампания завершена')
                for (let index = 0; index < completionReward.chests; index++) {
                  grantProgressionChest({ save, factionId: save.selectedFactionId })
                }
              }
            } else {
              current.campaignDefinition = createCampaignRun({ definition: campaignDefinition, completedCampaigns: current.campaign, chapterIndex: current.chapterIndex, missionIndex: current.missionIndex })
            }
          } else if (nextDefinition !== undefined && (campaignDefinition.nextCampaignId !== undefined || nextDefinition.chapters !== undefined)) {
            validateCampaign(nextDefinition)
            current.chapterIndex = 0
            current.missionIndex = 0
            current.completedMissionIds = []
            current.campaignStatus = 'active'
            current.campaignDefinition = createCampaignRun({ definition: nextDefinition, completedCampaigns: current.campaign })
            milestone = 'Поход завершён. Открыта следующая миссия.'
          } else {
            current.campaignStatus = 'completed'
            milestone = 'Кампания завершена.'
          }
        } else {
          current.encounter = campaignDefinition.encounters.findIndex(({ id }) => id === nextIds[0])
          delete current.pendingEncounterIds
        }
      } else {
        delete current.pendingEncounterIds
        current.encounter = 0
      }
      if (campaignDefinition.allowReformation === true) {
        roster().formationEditable = true
      }
      current.battles.push({ id: battleId, winner, reason, encounterName: encounter.name, ...(missionCompleted ? { missionCompleted: true, milestone } : {}), ...(report === undefined ? {} : { report: structuredClone(report) }) })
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
  for (const factionId of Object.keys(factions) as FactionId[]) {
    const current = save.factions[factionId]

    if (current !== null) {
      const pendingId = current.pendingEncounterIds?.[0]
      const nextIndex = current.campaignDefinition.encounters.findIndex(({ id }) => id === pendingId)

      if (nextIndex >= 0) {
        current.encounter = nextIndex
      }
      delete current.pendingEncounterIds
      linearizeCampaign(current.campaignDefinition)
      upgradePendingChestOffers({ factionId, progress: current })
    }
    settleGoldChests({ save, factionId })
  }

  return {
    save, progress, roster, selectFaction, prepare, finish,
    setSimulationSpeed: (speed: Hero['simulationSpeed']): void => {
      progress().hero.simulationSpeed = speed
    },
    campaigns,
    chooseEncounter: (encounterId: string): void => {
      const current = progress()
      const index = current.campaignDefinition.encounters.findIndex(({ id }) => id === encounterId)

      if (save.activeAttempt === null && current.pendingEncounterIds?.includes(encounterId) === true && index >= 0) {
        current.encounter = index
        delete current.pendingEncounterIds
      } else {
        throw new Error('invalid-encounter-choice')
      }
    },
    selectCampaign: (campaignId: string): void => {
      const definition = campaigns[campaignId]
      const current = progress()

      if (save.activeAttempt === null && roster().formationEditable && definition !== undefined) {
        validateCampaign(definition)
        current.campaignStatus = 'active'
        current.chapterIndex = 0
        current.missionIndex = 0
        current.completedMissionIds = []
        current.campaignDefinition = createCampaignRun({ definition, completedCampaigns: current.campaign })
        delete current.pendingEncounterIds
        current.encounter = 0
      } else {
        throw new Error('campaign-unavailable-or-locked')
      }
    },
    talentCatalog: catalog,
    talents: () => createTalentProgression({ progress: progress(), nodes: catalog, onChange: () => settleGoldChests({ save, factionId: save.selectedFactionId }) }),
    endCampaignAttempt: (): void => {
      if (save.activeAttempt === null) {
        createArmyCommander({ roster: roster(), createId }).recover()
        delete progress().pendingEncounterIds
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
    get chestThreshold() { return getGoldChestThreshold({ factionId: save.selectedFactionId, progress: progress() }) },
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
