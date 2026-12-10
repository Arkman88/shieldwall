import { evolutions } from '../../data/evolutions/evolutions'
import { resolveEvolutionModifiers } from '../evolutions/resolveEvolutionModifiers'
import { resolveProgressionBase } from '../progression/resolveProgressionBase'
import { factions } from '../../data/factions/factions'
import { type ArmyRoster, type ArmyGroup, type ClassId, type StatModifier } from './armyTypes'
import { applyStatModifiers } from './applyStatModifiers'

type CommanderInput = { roster: ArmyRoster; createId: () => string; ruleset?: 'army-progression-v1' }

// Owns roster mutation, acquisition idempotency, and formation edit permissions.
export const createArmyCommander = ({ roster, createId, ruleset }: CommanderInput) => {
  const editable = (): void => {
    if (roster.activeBattleId !== null || roster.formationEditable === false) {
      throw new Error('formation-locked')
    }
  }
  const touchFormation = (): void => {
    roster.revision++
    roster.formationRevision++
  }

  return {
    evolve: (unitId: string, evolutionId: string): void => {
      const unit = roster.units[unitId]
      const evolution = evolutions[evolutionId]

      if (unit !== undefined && evolution !== undefined && roster.activeBattleId === null && unit.life !== 'retired' && (evolution.classes.length === 0 || evolution.classes.includes(unit.classId))) {
        if (unit.evolutionIds.includes(evolutionId) === false) {
          const definition = factions[roster.factionId].units[unit.classId]!
          const modifiers = resolveEvolutionModifiers({ classId: unit.classId, evolutionIds: [...unit.evolutionIds, evolutionId] })
          const stats = applyStatModifiers({ baseStats: ruleset === 'army-progression-v1' ? resolveProgressionBase(definition) : definition.baseStats, layers: [factions[roster.factionId].combatModifiers, unit.individualModifiers, modifiers] })
          const { hp, maxHp } = unit.healthCheckpoint

          if (stats.hp !== undefined && stats.hp > 0) {
            unit.evolutionIds.push(evolutionId)
            unit.healthCheckpoint = { hp: unit.life === 'alive' ? hp / maxHp * stats.hp : 0, maxHp: stats.hp }
            roster.revision++
          }
        }
      } else {
        throw new Error('evolution-unavailable-or-battle-active')
      }
    },
    recover: (): void => {
      if (roster.activeBattleId === null) {
        for (const unit of Object.values(roster.units)) {
          if (unit.life !== 'retired') {
            unit.life = 'alive'
            unit.healthCheckpoint.hp = unit.healthCheckpoint.maxHp
            unit.admission = 'eligible'
          }
        }
        roster.formationEditable = true
        roster.revision++
      } else {
        throw new Error('battle-active')
      }
    },
    recruit: (classId: ClassId, count: number, acquisitionId: string): readonly string[] => {
      const definition = factions[roster.factionId].units[classId]
      const previous = roster.acquisitions[acquisitionId]
      const ids: string[] = []

      if (definition !== undefined && Number.isSafeInteger(count) && count > 0) {
        if (previous !== undefined) {
          if (previous.factionUnitId === definition.id && previous.unitIds.length === count) {
            return [...previous.unitIds]
          }
          throw new Error('acquisition-conflict')
        }
        for (let index = 0; index < count; index++) {
          const id = createId()

          if (roster.units[id] !== undefined || ids.includes(id)) {
            throw new Error('duplicate-persistent-id')
          }
          ids.push(id)
        }
        for (const id of ids) {
          const hp = definition.baseStats.hp!

          roster.units[id] = { id, factionId: roster.factionId, classId, factionUnitId: definition.id, acquisitionId, individualModifiers: [], life: 'alive', admission: roster.activeBattleId === null ? 'eligible' : 'pending-next-battle', healthCheckpoint: { hp, maxHp: hp }, improvementIds: [], evolutionIds: [], progressionRef: null }
        }
        roster.unassignedUnitIds.push(...ids)
        roster.acquisitions[acquisitionId] = { factionUnitId: definition.id, unitIds: [...ids] }
        roster.revision++
        return ids
      }
      throw new Error('unavailable-class-or-invalid-count')
    },
    createGroup: (classId: ClassId, memberIds: readonly string[], placement: ArmyGroup['placement']): string => {
      const id = createId()
      const members = new Set(memberIds)

      editable()
      if (roster.groups.some(group => group.id === id) || members.size !== memberIds.length || members.size === 0 || memberIds.some(unitId => roster.units[unitId]?.classId !== classId || roster.units[unitId]?.life === 'retired' || roster.groups.some(group => group.memberIds.includes(unitId)))) {
        throw new Error('invalid-group-membership')
      }
      if (Number.isSafeInteger(placement.columns) && placement.columns > 0 && Number.isFinite(placement.gapMeters) && placement.gapMeters >= 0 && Number.isFinite(placement.anchor.x) && Number.isFinite(placement.anchor.z)) {
        roster.unassignedUnitIds = roster.unassignedUnitIds.filter(id => members.has(id) === false)
        roster.groups.push({ id, classId, memberIds: [...memberIds], recruitmentWeight: memberIds.length, placement: structuredClone(placement) })
        touchFormation()
        return id
      }
      throw new Error('invalid-placement')
    },
    assignRecruits: (groupId: string, memberIds: readonly string[]): void => {
      const group = roster.groups.find(group => group.id === groupId)

      if (roster.activeBattleId !== null) {
        throw new Error('battle-active')
      }
      if (group !== undefined && new Set(memberIds).size === memberIds.length && memberIds.every(id => roster.units[id]?.classId === group.classId && roster.units[id]?.life !== 'retired' && roster.groups.every(candidate => candidate.memberIds.includes(id) === false))) {
        roster.unassignedUnitIds = roster.unassignedUnitIds.filter(id => memberIds.includes(id) === false)
        group.memberIds.push(...memberIds)
        touchFormation()
      } else {
        throw new Error('invalid-group-membership')
      }
    },
    splitGroup: (groupId: string, memberIds: readonly string[], placement: ArmyGroup['placement'], recruitmentWeight: number): string => {
      const group = roster.groups.find(group => group.id === groupId)
      const id = createId()

      editable()
      if (group !== undefined && Number.isFinite(recruitmentWeight) && recruitmentWeight >= 0 && recruitmentWeight <= group.recruitmentWeight && memberIds.length > 0 && memberIds.length < group.memberIds.length && new Set(memberIds).size === memberIds.length && memberIds.every(id => group.memberIds.includes(id)) && roster.groups.every(group => group.id !== id) && Number.isSafeInteger(placement.columns) && placement.columns > 0 && Number.isFinite(placement.gapMeters) && placement.gapMeters >= 0 && Number.isFinite(placement.anchor.x) && Number.isFinite(placement.anchor.z)) {
        group.memberIds = group.memberIds.filter(id => memberIds.includes(id) === false)
        group.recruitmentWeight -= recruitmentWeight
        roster.groups.push({ id, classId: group.classId, memberIds: [...memberIds], recruitmentWeight, placement: structuredClone(placement) })
        touchFormation()
        return id
      }
      throw new Error('invalid-split')
    },
    mergeGroups: (targetId: string, sourceId: string): void => {
      const target = roster.groups.find(group => group.id === targetId)
      const source = roster.groups.find(group => group.id === sourceId)

      editable()
      if (target !== undefined && source !== undefined && target !== source && target.classId === source.classId) {
        target.memberIds.push(...source.memberIds)
        target.recruitmentWeight += source.recruitmentWeight
        roster.groups = roster.groups.filter(group => group !== source)
        touchFormation()
      } else {
        throw new Error('invalid-merge')
      }
    },
    moveGroup: (groupId: string, anchor: { x: number; z: number }): void => {
      const group = roster.groups.find(group => group.id === groupId)

      editable()
      if (group !== undefined && Number.isFinite(anchor.x) && Number.isFinite(anchor.z)) {
        group.placement.anchor = { ...anchor }
        touchFormation()
      } else {
        throw new Error('invalid-group')
      }
    },
    retire: (unitId: string): void => {
      const unit = roster.units[unitId]

      editable()
      if (unit !== undefined && unit.life !== 'retired') {
        roster.unassignedUnitIds = roster.unassignedUnitIds.filter(id => id !== unitId)
        unit.life = 'retired'
        unit.healthCheckpoint.hp = 0
        for (const group of roster.groups) {
          group.memberIds = group.memberIds.filter(id => id !== unitId)
        }
        touchFormation()
      } else {
        throw new Error('invalid-retirement')
      }
    },
    improve: (unitId: string, improvementId: string, modifiers: readonly StatModifier[]): void => {
      const unit = roster.units[unitId]
      const definition = unit === undefined ? undefined : factions[roster.factionId].units[unit.classId]

      if (unit !== undefined && definition !== undefined) {
        if (unit.improvementIds.includes(improvementId) === false) {
          const stats = applyStatModifiers({ baseStats: ruleset === 'army-progression-v1' ? resolveProgressionBase(definition) : definition.baseStats, layers: [factions[roster.factionId].combatModifiers, [...unit.individualModifiers, ...modifiers], resolveEvolutionModifiers(unit)] })
          const { hp, maxHp } = unit.healthCheckpoint

          if (stats.hp === undefined) {
            throw new Error('unresolved-hp')
          }
          unit.individualModifiers.push(...modifiers.map(modifier => ({ ...modifier })))
          unit.improvementIds.push(improvementId)
          unit.healthCheckpoint = { hp: unit.life === 'alive' ? hp / maxHp * stats.hp : 0, maxHp: stats.hp }
          roster.revision++
        }
      } else {
        throw new Error('unknown-unit')
      }
    }
  }
}
