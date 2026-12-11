import { resolveEvolutionAbilities } from '../evolutions/resolveEvolutionAbilities'
import { resolveBossStats } from '../bosses/resolveBossStats'
import { battlefieldMaps } from '../../data/terrain/battlefieldMaps'
import { isTerrainDefinition } from '../terrain/isTerrainDefinition'
import { resolveEvolutionModifiers } from '../evolutions/resolveEvolutionModifiers'
import { resolveTalentModifiers } from '../talents/resolveTalentModifiers'
import { resolveProgressionBase } from '../progression/resolveProgressionBase'
import { armyV1Rules } from '../../simulation/rules/armyV1Rules'
import { defaultSimulationConfig } from '../balance/defaultSimulationConfig'
import { factions } from '../../data/factions/factions'
import { unitClasses } from '../units/unitClasses'
import { resolveEffectiveStats } from '../army/resolveEffectiveStats'
import { type PrepareBattleInput, type PreparationResult, type PreparationIssue, type PreparedBattle } from './battleTypes'
import { type UnitDefinition } from '../../simulation/definitions/unitDefinition'

export const prepareBattle = ({ profile, battleId, blueArmyId, redArmyId, arena, technical, playtest, boss, terrain, learnedTalentsByArmy = {}, abilitiesByUnit = {} }: PrepareBattleInput): PreparationResult => {
  const issues: PreparationIssue[] = []
  const battle: PreparedBattle = { battleId, setup: { mode: 'prepared', ruleset: playtest === undefined ? 'legacy-prototype' : playtest.ruleset ?? 'army-v1', ...(playtest === undefined ? {} : { seed: playtest.seed }), sides: { blue: { groups: [] }, red: { groups: [] } } }, armyRevisions: [], participants: [], groups: [] }
  const positions: { armyId: string; unitInstanceId: string; x: number; z: number; radius: number }[] = []
  const persistentIds = new Set<string>()
  const battlefield = terrain === undefined ? undefined : battlefieldMaps[terrain.mapId]

  if (terrain !== undefined && (isTerrainDefinition(terrain) === false || battlefield === undefined || battlefield.arena.x !== arena.x || battlefield.arena.z !== arena.z)) {
    issues.push({ code: 'invalid-roster', armyId: blueArmyId, detail: 'Unknown battlefield map or mismatched map bounds' })
  }
  if (boss !== undefined) {
    const unit = profile.armies[redArmyId]?.units[boss.unitInstanceId]
    const valid = unit !== undefined && unit.factionId === boss.factionId && unit.life === 'alive'
      && boss.id.length > 0 && boss.name.length > 0 && Number.isFinite(boss.visualScale) && boss.visualScale > 0

    if (valid === false) {
      issues.push({ code: 'invalid-roster', armyId: redArmyId, unitInstanceId: boss.unitInstanceId, detail: 'Invalid boss binding' })
    }
  }
  if (playtest !== undefined && (Number.isSafeInteger(playtest.seed) === false || technical !== undefined)) {
    issues.push({ code: 'invalid-roster', armyId: blueArmyId, detail: 'Invalid playtest seed or incompatible technical mode' })
  }
  if (blueArmyId === redArmyId || battleId.length === 0 || profile.receipts.some(receipt => receipt.battleId === battleId)) {
    issues.push({ code: 'invalid-roster', armyId: blueArmyId, detail: 'Distinct armies and a new battleId required' })
  }
  for (const [side, armyId] of [['blue', blueArmyId], ['red', redArmyId]] as const) {
    const roster = profile.armies[armyId]

    if (roster !== undefined && roster.id === armyId && roster.activeBattleId === null) {
      const faction = factions[roster.factionId]
      const members = new Set<string>()
      const groupIds = new Set<string>()
      let participantCount = 0

      battle.armyRevisions.push({ armyId, rosterRevision: roster.revision, formationRevision: roster.formationRevision })
      for (const group of roster.groups) {
        const { id, classId, placement, memberIds } = group
        const { anchor, columns, gapMeters } = placement
        const preparedUnits = []
        const layoutValid = Number.isSafeInteger(columns) && columns > 0 && Number.isFinite(gapMeters) && gapMeters >= 0 && Number.isFinite(anchor.x) && Number.isFinite(anchor.z)
        let slot = 0

        if (groupIds.has(id) || layoutValid === false) {
          issues.push({ code: 'invalid-roster', armyId, detail: `Invalid group/layout: ${id}` })
        }
        groupIds.add(id)
        for (const unitInstanceId of memberIds) {
          const unit = roster.units[unitInstanceId]

          if (unit !== undefined && unit.classId === classId && unit.id === unitInstanceId && unit.factionId === roster.factionId && unit.factionUnitId === faction.units[classId]?.id && unit.life !== 'retired' && members.has(unitInstanceId) === false) {
            const definition = faction.units[classId]
            const unitClass = unitClasses[classId]

            members.add(unitInstanceId)
            if (unit.life === 'alive' && definition !== undefined) {
              const issue = (code: PreparationIssue['code'], detail: string): void => { issues.push({ code, armyId, unitInstanceId, detail }) }
              const technicalStats = playtest === undefined ? technical?.technicalStats[unitClass.technicalKind] : defaultSimulationConfig.unitDefinitions[unitClass.technicalKind as keyof typeof defaultSimulationConfig.unitDefinitions]
              let stats: UnitDefinition | undefined

              if (playtest !== undefined) {
                for (const capability of unitClass.requiredCapabilities) {
                  if (armyV1Rules.capabilities.includes(capability) === false) {
                    issue('unsupported-capability', capability)
                  }
                }
                for (const stat of ['evasionChance', 'blockChance', 'blessingPower', 'abilityCooldownSeconds'] as const) {
                  if ((playtest.ruleset !== 'army-progression-v1' || stat === 'blessingPower' || stat === 'abilityCooldownSeconds') && ((definition.baseStats[stat] ?? 0) > 0 || unit.individualModifiers.some(modifier => modifier.stat === stat && modifier.value !== 0))) {
                    issue('unsupported-capability', stat)
                  }
                }
              } else if (technical === undefined) {
                if (definition.source.approval !== 'approved' || faction.modifierValuesStatus !== 'approved') {
                  issue('unapproved-content', `${definition.id}: approval=${definition.source.approval}; faction modifiers=${faction.modifierValuesStatus}`)
                }
                for (const capability of ['armor', 'critical-strikes', ...unitClass.requiredCapabilities.filter(capability => capability !== 'physical-damage')]) {
                  issue('unsupported-capability', capability)
                }
              } else {
                // A fixture explicitly exercises existing rules; magic/contact classes still cannot masquerade as supported.
                for (const capability of unitClass.requiredCapabilities.filter(capability => ['magic-damage', 'contact-knockback'].includes(capability))) {
                  issue('unsupported-capability', capability)
                }
              }
              try {
                stats = resolveEffectiveStats({ baseStats: playtest?.ruleset === 'army-progression-v1' ? resolveProgressionBase(definition) : definition.baseStats, factionModifiers: faction.combatModifiers, individualModifiers: unit.individualModifiers, evolutionModifiers: resolveEvolutionModifiers(unit), talentModifiers: [...(roster.talentModifiers ?? []), ...(playtest?.ruleset === 'army-progression-v1' ? resolveTalentModifiers({ learnedIds: learnedTalentsByArmy[armyId] ?? [], classId }) : [])], technicalStats: technicalStats === undefined ? undefined : { radius: technicalStats.radius, vision: technicalStats.vision } })
              } catch (error) {
                issue('unresolved-stat', String(error))
              }
              if (stats !== undefined) {
                stats = resolveBossStats({ definition: stats, boss, unitInstanceId })
              }
              if (stats !== undefined && layoutValid) {
                const spacing = stats.radius * 2 + gapMeters
                const formationOffset = { x: Math.floor(slot / columns) * spacing * (side === 'blue' ? 1 : -1), z: (slot % columns - (columns - 1) / 2) * spacing }
                const runtimeAnchor = { x: side === 'blue' ? anchor.x : -anchor.x, z: anchor.z }
                const x = runtimeAnchor.x + formationOffset.x
                const z = runtimeAnchor.z + formationOffset.z
                const hp = unit.healthCheckpoint.hp / unit.healthCheckpoint.maxHp * stats.hp

                if (Number.isFinite(hp) === false || hp <= 0 || hp > stats.hp || unit.healthCheckpoint.maxHp <= 0) {
                  issue('invalid-roster', 'Invalid health checkpoint')
                }
                positions.push({ armyId, unitInstanceId, x, z, radius: stats.radius })
                if (Math.abs(x) + stats.radius > arena.x || Math.abs(z) + stats.radius > arena.z) {
                  issue('placement-unresolved', JSON.stringify({ reason: 'outside-zone', placement, arena, radius: stats.radius, x, z }))
                }
                preparedUnits.push({ spawnKey: JSON.stringify([armyId, unitInstanceId]), kind: unitClass.technicalKind, behaviorId: unitClass.behaviorId, abilities: [...(unitClass.abilities ?? []), ...(definition.abilities ?? []), ...resolveEvolutionAbilities(unit.evolutionIds), ...(abilitiesByUnit[unitInstanceId] ?? [])], definition: { ...stats, ...(playtest?.ruleset === 'army-progression-v1' ? { mountedClass: unitClass.role.startsWith('mounted') ? 1 : 0 } : {}) }, hp, formationOffset, ...(playtest !== undefined && unitClass.contactPush !== undefined ? { contactPush: unitClass.contactPush } : {}) })
                battle.participants.push({ armyId, unitInstanceId, factionId: unit.factionId, classId, side })
                participantCount++
                slot++
              }
            }
          } else {
            issues.push({ code: 'invalid-roster', armyId, unitInstanceId, detail: `Invalid membership in ${id}` })
          }
        }
        if (preparedUnits.length > 0) {
          battle.setup.sides[side].groups = [...battle.setup.sides[side].groups, { spawnKey: JSON.stringify([armyId, id]), anchor: { x: side === 'blue' ? anchor.x : -anchor.x, z: anchor.z }, units: preparedUnits }]
          battle.groups.push({ armyId, groupId: id, side })
        }
      }
      for (const unit of Object.values(roster.units)) {
        if (persistentIds.has(unit.id)) {
          issues.push({ code: 'invalid-roster', armyId, unitInstanceId: unit.id, detail: 'Duplicate persistent ID across armies' })
        }
        persistentIds.add(unit.id)
        if (unit.life !== 'retired' && members.has(unit.id) === false) {
          issues.push({ code: 'placement-unresolved', armyId, unitInstanceId: unit.id, detail: JSON.stringify({ reason: 'explicit-group-placement-required', arena, groups: roster.groups }) })
        }
      }
      if (participantCount === 0) {
        issues.push({ code: 'invalid-roster', armyId, detail: 'Empty or unresolved side' })
      }
    } else {
      issues.push({ code: 'invalid-roster', armyId, detail: 'Unknown or active army' })
    }
  }
  for (let index = 0; index < positions.length; index++) {
    const current = positions[index]!

    for (let otherIndex = index + 1; otherIndex < positions.length; otherIndex++) {
      const other = positions[otherIndex]!

      if (Math.hypot(current.x - other.x, current.z - other.z) < current.radius + other.radius - 1e-9) {
        for (const position of [current, other]) {
          issues.push({ code: 'placement-unresolved', armyId: position.armyId, unitInstanceId: position.unitInstanceId, detail: JSON.stringify({ reason: 'overlap', current, other, arena }) })
        }
      }
    }
  }
  if (boss !== undefined && battle.participants.some(({ armyId, unitInstanceId }) => armyId === redArmyId && unitInstanceId === boss.unitInstanceId) === false) {
    issues.push({ code: 'invalid-roster', armyId: redArmyId, unitInstanceId: boss.unitInstanceId, detail: 'Boss must be an enemy battle participant' })
  }
  return issues.length === 0 ? { ok: true, battle } : { ok: false, issues }
}
