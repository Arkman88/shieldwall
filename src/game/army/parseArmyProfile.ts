import { resolveProgressionBase } from '../progression/resolveProgressionBase'
import { applyStatModifiers } from './applyStatModifiers'
import { factions } from '../../data/factions/factions'
import { isRecord } from './isRecord'
import { type ArmyProfile, type FactionId } from './armyTypes'

export const parseArmyProfile = (json: string): ArmyProfile => {
  const input: unknown = JSON.parse(json)
  const ids = new Set<string>()
  const receiptKeys = new Set<string>()
  const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
  const strings = (value: unknown): value is string[] => Array.isArray(value) && value.every(item => typeof item === 'string') && new Set(value).size === value.length
  const revision = (value: unknown): boolean => finite(value) && Number.isSafeInteger(value) && value >= 0
  const fail = (detail: string): never => { throw new Error(`invalid-army-profile: ${detail}`) }

  if (isRecord(input) && input.schemaVersion === 1 && input.gameDataVersion === 'army-v1' && (input.selectedFactionId === 'rus' || input.selectedFactionId === 'mongol-horde') && isRecord(input.armies) && Array.isArray(input.receipts)) {
    for (const [armyId, roster] of Object.entries(input.armies)) {
      if (isRecord(roster) && roster.id === armyId && (roster.factionId === 'rus' || roster.factionId === 'mongol-horde') && revision(roster.revision) && revision(roster.formationRevision) && isRecord(roster.units) && isRecord(roster.acquisitions) && Array.isArray(roster.groups) && strings(roster.appliedBattleIds) && strings(roster.unassignedUnitIds) && typeof roster.formationEditable === 'boolean' && roster.activeBattleId === null) {
        const faction = factions[roster.factionId as FactionId]
        const members = new Set<string>()
        const groups = new Set<string>()
        const acquired = new Set<string>()

        for (const [unitId, unit] of Object.entries(roster.units)) {
          if (isRecord(unit) && unit.id === unitId && ids.has(unitId) === false && unit.factionId === roster.factionId && typeof unit.classId === 'string' && typeof unit.acquisitionId === 'string' && ['alive', 'dead', 'retired'].includes(String(unit.life)) && ['eligible', 'pending-next-battle'].includes(String(unit.admission)) && strings(unit.improvementIds) && strings(unit.evolutionIds) && (unit.progressionRef === null || typeof unit.progressionRef === 'string') && isRecord(unit.healthCheckpoint) && Array.isArray(unit.individualModifiers)) {
            const definition = Object.values(faction.units).find(definition => definition.classId === unit.classId && definition.id === unit.factionUnitId)
            const { hp, maxHp } = unit.healthCheckpoint
            const modifierIds = new Set<string>()
            const validStats = ['hp', 'dmg', 'speed', 'range', 'rate', 'radius', 'vision', 'heal', 'push', 'magicDmg', 'armor', 'magicResistance', 'critChance', 'critMultiplier', 'evasionChance', 'blockChance', 'armorPenetration', 'magicPenetration', 'healRange', 'healRate', 'blessingPower', 'abilityCooldownSeconds', 'pushResistance', 'strength', 'agility', 'luck', 'accuracyBonus', 'evasionBonus', 'hitChanceBonus', 'hitChancePenalty', 'blockReduction', 'reflectionChance', 'reflectionRatio']

            if (definition === undefined || finite(hp) === false || finite(maxHp) === false || maxHp <= 0 || hp < 0 || hp > maxHp || (unit.life === 'alive') !== (hp > 0)) {
              fail(`unit health/catalog ${unitId}`)
            }
            for (const modifier of unit.individualModifiers) {
              if (isRecord(modifier) && typeof modifier.id === 'string' && modifierIds.has(modifier.id) === false && typeof modifier.stat === 'string' && validStats.includes(modifier.stat) && ['add', 'multiply'].includes(String(modifier.operation)) && finite(modifier.value)) {
                modifierIds.add(modifier.id)
              } else {
                fail(`modifier ${unitId}`)
              }
            }
            ids.add(unitId)
          } else {
            fail(`unit ${unitId}`)
          }
        }
        for (const group of roster.groups) {
          if (isRecord(group) && typeof group.id === 'string' && groups.has(group.id) === false && typeof group.classId === 'string' && strings(group.memberIds) && finite(group.recruitmentWeight) && group.recruitmentWeight >= 0 && isRecord(group.placement) && isRecord(group.placement.anchor) && finite(group.placement.anchor.x) && finite(group.placement.anchor.z) && finite(group.placement.columns) && Number.isSafeInteger(group.placement.columns) && group.placement.columns > 0 && finite(group.placement.gapMeters) && group.placement.gapMeters >= 0) {
            groups.add(group.id)
            for (const memberId of group.memberIds) {
              const unit = roster.units[memberId]

              if (isRecord(unit) && unit.classId === group.classId && unit.life !== 'retired' && members.has(memberId) === false) {
                members.add(memberId)
              } else {
                fail(`membership ${memberId}`)
              }
            }
          } else {
            fail('group')
          }
        }
        for (const [acquisitionId, acquisition] of Object.entries(roster.acquisitions)) {
          if (isRecord(acquisition) && strings(acquisition.unitIds) && typeof acquisition.factionUnitId === 'string') {
            for (const unitId of acquisition.unitIds) {
              const unit = roster.units[unitId]

              if (isRecord(unit) && unit.acquisitionId === acquisitionId && unit.factionUnitId === acquisition.factionUnitId && acquired.has(unitId) === false) {
                acquired.add(unitId)
              } else {
                fail('acquisition ownership')
              }
            }
          } else {
            fail('acquisition')
          }
        }
        for (const id of roster.unassignedUnitIds) {
          const unit = roster.units[id]

          if (isRecord(unit) && unit.life !== 'retired' && members.has(id) === false) {
            // Explicit placement queue is serialized; it never excludes a warrior from preparation.
          } else {
            fail('invalid placement queue')
          }
        }
        for (const unit of Object.values(roster.units)) {
          if (isRecord(unit) && typeof unit.id === 'string' && (unit.life === 'retired' || roster.unassignedUnitIds.includes(unit.id) || members.has(unit.id)) && acquired.has(unit.id)) {
            // All retained IDs have a catalog, acquisition owner, and persistent placement.
          } else {
            fail('unassigned unit')
          }
        }
      } else {
        fail(`roster ${armyId}; active battles require a checkpoint/discard before save`)
      }
    }
    for (const receipt of input.receipts) {
      if (isRecord(receipt) && typeof receipt.armyId === 'string' && typeof receipt.battleId === 'string' && typeof receipt.resultFingerprint === 'string' && revision(receipt.rosterRevisionAfter)) {
        const key = JSON.stringify([receipt.armyId, receipt.battleId])
        const roster = input.armies[receipt.armyId]

        if (receiptKeys.has(key) || isRecord(roster) === false || Array.isArray(roster.appliedBattleIds) === false || roster.appliedBattleIds.includes(receipt.battleId) === false) {
          fail('receipt ownership')
        }
        receiptKeys.add(key)
      } else {
        fail('receipt')
      }
    }
    for (const roster of Object.values(input.armies)) {
      if (isRecord(roster) && strings(roster.appliedBattleIds)) {
        for (const battleId of roster.appliedBattleIds) {
          if (receiptKeys.has(JSON.stringify([roster.id, battleId])) === false) {
            fail('missing durable receipt')
          }
        }
      }
    }
    // Every field used by the domain has been validated at this unknown JSON boundary.
    const profile = input as ArmyProfile

    for (const roster of Object.values(profile.armies)) {
      for (const unit of Object.values(roster.units)) {
        applyStatModifiers({ baseStats: resolveProgressionBase(factions[roster.factionId].units[unit.classId]!), layers: [factions[roster.factionId].combatModifiers, unit.individualModifiers, roster.talentModifiers ?? []] })
      }
    }
    return profile
  }
  return fail('schema/version')
}
