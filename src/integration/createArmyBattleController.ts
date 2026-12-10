import { createBattleReportCollector } from '../game/battles/reports/createBattleReportCollector'
import { resolveEvolutionModifiers } from '../game/evolutions/resolveEvolutionModifiers'
import { resolveTalentModifiers } from '../game/talents/resolveTalentModifiers'
import { resolveProgressionBase } from '../game/progression/resolveProgressionBase'
import { resolveFactionVisual } from './resolveFactionVisual'
import { createSimulation } from '../simulation/core/createSimulation'
import { resetSimulation } from '../simulation/core/resetSimulation'
import { type SimulationContext } from '../simulation/core/simulationContext'
import { defaultSimulationConfig } from '../game/balance/defaultSimulationConfig'
import { prepareBattle } from '../game/battles/prepareBattle'
import { createBattleBinding } from '../game/battles/createBattleBinding'
import { collectBattleResult } from '../game/battles/collectBattleResult'
import { settleBattle } from '../game/battles/settleBattle'
import { type PrepareBattleInput, type BattleBinding, type BattleResult } from '../game/battles/battleTypes'
import { resolveEffectiveStats } from '../game/army/resolveEffectiveStats'
import { factions } from '../data/factions/factions'
import { type ObservedUnit } from '../simulation/observation/simulationView'
import { type UnitVisualDefinition } from '../rendering/units/unitVisualDefinition'

// Owns battle generations and profile commits; simulation stepping stays in the existing runner.
export const createArmyBattleController = (input: PrepareBattleInput) => {
  const { profile } = input
  const usedBattleIds = new Set<string>()
  const runtimeToPersistent = new Map<number, BattleBinding['participants'][number]>()
  const persistentToRuntime = new Map<string, number>()
  const appliedRevisions = new Map<string, number>()
  const visuals = new Map<number, UnitVisualDefinition>()
  let context: SimulationContext | undefined
  let binding: BattleBinding | undefined
  let reportCollector: ReturnType<typeof createBattleReportCollector> | undefined
  let result: BattleResult | undefined
  let currentInput = input
  let state: 'idle' | 'prepared' | 'running' | 'finish-requested' | 'settled' | 'discarded' = 'idle'
  const startBattle = (nextInput: PrepareBattleInput = currentInput) => {
    const preparation = prepareBattle(nextInput)

    if (['idle', 'settled', 'discarded'].includes(state) && usedBattleIds.has(nextInput.battleId) === false && nextInput.profile === profile) {
      if (preparation.ok) {
        const config = { ...defaultSimulationConfig, armySize: 0, armySetup: preparation.battle.setup, arena: nextInput.arena }
        const onSetup = (setupResult: Parameters<typeof createBattleBinding>[0]['setupResult']): void => {
          binding = createBattleBinding({ battle: preparation.battle, setupResult })
        }

        if (context === undefined) {
          context = createSimulation(config, { onSetup })
        } else {
          onSetup(resetSimulation(context, config))
        }
        currentInput = nextInput
        result = undefined
        usedBattleIds.add(nextInput.battleId)
        runtimeToPersistent.clear()
        persistentToRuntime.clear()
        visuals.clear()
        for (const participant of binding!.participants) {
          const { runtimeId, armyId, unitInstanceId, factionId, classId } = participant
          const unit = context.unitById.get(runtimeId)!

          runtimeToPersistent.set(runtimeId, participant)
          persistentToRuntime.set(JSON.stringify([armyId, unitInstanceId]), runtimeId)
          visuals.set(runtimeId, resolveFactionVisual({ factionId, classId, evolutionIds: profile.armies[armyId]!.units[unitInstanceId]!.evolutionIds, radius: unit.definition!.radius }))
        }
        for (const { armyId } of binding!.armyRevisions) {
          profile.armies[armyId]!.activeBattleId = nextInput.battleId
          appliedRevisions.set(armyId, profile.armies[armyId]!.revision)
        }
        reportCollector = nextInput.playtest?.ruleset === 'army-progression-v1' ? createBattleReportCollector({ context, binding: binding! }) : undefined
        state = 'prepared'
      }
      return preparation
    }
    throw new Error('battle-active-or-id-reused')
  }
  const requestFinish = (battleId: string): void => {
    if (binding?.battleId === battleId && (state === 'running' || state === 'prepared')) {
      state = 'finish-requested'
    }
  }
  const finalize = (battleId: string, reason: BattleResult['reason'] = 'elimination'): BattleResult | undefined => {
    if (binding?.battleId === battleId && context !== undefined && ['prepared', 'running', 'finish-requested', 'settled'].includes(state)) {
      if (state === 'settled') {
        return structuredClone(result)
      }
      const collected = collectBattleResult({ context, binding, reason })

      if (reportCollector !== undefined) {
        collected.report = reportCollector.collect()
      }
      settleBattle({ profile, binding, result: collected })
      result = collected
      state = 'settled'
      return structuredClone(result)
    }
    return undefined
  }

  return {
    prepare: startBattle,
    get observer() { return reportCollector?.observer },
    get context() { return context },
    get binding() { return binding === undefined ? undefined : structuredClone(binding) },
    get result() { return result === undefined ? undefined : structuredClone(result) },
    get state() { return state },
    get profile() { return profile },
    get battleId() { return binding?.battleId },
    getRuntimeId: (battleId: string, armyId: string, unitInstanceId: string): number | undefined => battleId === binding?.battleId ? persistentToRuntime.get(JSON.stringify([armyId, unitInstanceId])) : undefined,
    getParticipant: (battleId: string, runtimeId: number) => {
      const participant = battleId === binding?.battleId ? runtimeToPersistent.get(runtimeId) : undefined

      return participant === undefined ? undefined : { ...participant }
    },
    getVisualDefinition: ({ id }: ObservedUnit): UnitVisualDefinition => {
      const visual = visuals.get(id)

      if (visual !== undefined) {
        return visual
      }
      throw new Error('missing-visual-binding')
    },
    markRunning: (): void => {
      if (state === 'prepared') {
        state = 'running'
      }
    },
    requestFinish,
    finalize,
    discard: (battleId: string): void => {
      if (binding?.battleId === battleId && ['prepared', 'running', 'finish-requested'].includes(state)) {
        for (const { armyId } of binding.armyRevisions) {
          const roster = profile.armies[armyId]!

          roster.activeBattleId = null
          for (const unit of Object.values(roster.units)) {
            unit.admission = 'eligible'
          }
        }
        state = 'discarded'
      }
    },
    synchronizeUpgrades: (): void => {
      if (context !== undefined && binding !== undefined && ['prepared', 'running'].includes(state)) {
        const changedArmies = binding!.armyRevisions.filter(({ armyId }) => appliedRevisions.get(armyId) !== profile.armies[armyId]!.revision)

        if (changedArmies.length > 0) {
          for (const { runtimeId, armyId, unitInstanceId, classId, factionId } of runtimeToPersistent.values()) {
            if (changedArmies.some(revision => revision.armyId === armyId)) {
              const unit = context.unitById.get(runtimeId)!
              const instance = profile.armies[armyId]!.units[unitInstanceId]!
              const faction = factions[factionId]
              const resolvedDefinition = resolveEffectiveStats({ baseStats: currentInput.playtest?.ruleset === 'army-progression-v1' ? resolveProgressionBase(faction.units[classId]!) : faction.units[classId]!.baseStats, factionModifiers: faction.combatModifiers, individualModifiers: instance.individualModifiers, evolutionModifiers: resolveEvolutionModifiers(instance), talentModifiers: [...(profile.armies[armyId]!.talentModifiers ?? []), ...(currentInput.playtest?.ruleset === 'army-progression-v1' ? resolveTalentModifiers({ learnedIds: currentInput.learnedTalentsByArmy?.[armyId] ?? [], classId }) : [])], technicalStats: currentInput.playtest === undefined ? currentInput.technical?.technicalStats[unit.kind] : { radius: defaultSimulationConfig.unitDefinitions[unit.kind as keyof typeof defaultSimulationConfig.unitDefinitions].radius, vision: defaultSimulationConfig.unitDefinitions[unit.kind as keyof typeof defaultSimulationConfig.unitDefinitions].vision } })
              const definition = { ...resolvedDefinition, ...(unit.definition?.mountedClass === undefined ? {} : { mountedClass: unit.definition.mountedClass }) }

              if (JSON.stringify(definition) !== JSON.stringify(unit.definition)) {
                if (definition.radius !== unit.definition!.radius || definition.vision !== unit.definition!.vision) {
                  throw new Error('unsupported-live-spatial-upgrade')
                }
                unit.hp = unit.alive ? Math.max(0, Math.min(definition.hp, unit.hp / unit.max * definition.hp)) : 0
                unit.max = definition.hp
                unit.definition = { ...definition }
              }
            }
          }
          for (const { armyId } of changedArmies) {
            appliedRevisions.set(armyId, profile.armies[armyId]!.revision)
          }
        }
      }
    }
  }
}
