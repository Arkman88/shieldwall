import { applyTalentBlessing } from '../combat/applyTalentBlessing'
import { resolveUnitMovement } from '../movement/resolveUnitMovement'
import { getTerrainSpeedFactor } from '../world/terrain/getTerrainSpeedFactor'
import { resolveUnitDefinition } from '../definitions/resolveUnitDefinition'
import { type UnitState } from '../entities/units/unitState'
import { type SimulationContext } from './simulationContext'
import { resolveMovementTarget } from '../behavior/resolveMovementTarget'
import { canFollowLastKnown } from '../behavior/canFollowLastKnown'
import { tryAttack } from '../combat/tryAttack'
import { tryHeal } from '../combat/tryHeal'
import { groupSlot } from '../formation/groupSlot'
import { withinFormationLeash } from '../formation/withinFormationLeash'
import { followFormationSlot } from '../movement/followFormationSlot'
import { followRoute } from '../movement/followRoute'
import { approachPoint } from '../movement/navigation/approachPoint'
import { querySpatial } from '../world/spatial/querySpatial'
import { type SimulationObserver } from '../observation/simulationObserver'

export const updateUnitStep = (context: SimulationContext, u: UnitState, dt: number, observer?: SimulationObserver): void => {
  if (u.alive) {
    const def = resolveUnitDefinition(u, context.config.unitDefinitions)
    const speedFactor = getTerrainSpeedFactor(context.config.heightMap, u.x, u.z) * ((u.talentSlowSeconds ?? 0) > 0 ? .85 : 1)
    const movementSpeed = def.speed * speedFactor

    if (context.config.armySetup.mode === 'prepared' && context.config.armySetup.ruleset === 'army-progression-v1') {
      u.talentBlessingSeconds = Math.max(0, (u.talentBlessingSeconds ?? 0) - dt)
      u.talentSpellDebuffSeconds = Math.max(0, (u.talentSpellDebuffSeconds ?? 0) - dt)
      u.talentMovingSeconds = Math.hypot(u.vx, u.vz) > .1 ? (u.talentMovingSeconds ?? 0) + dt : 0
      u.talentHasteSeconds = Math.max(0, (u.talentHasteSeconds ?? 0) - dt)
      u.talentArmorSeconds = Math.max(0, (u.talentArmorSeconds ?? 0) - dt)
      u.talentGuardSeconds = Math.max(0, (u.talentGuardSeconds ?? 0) - dt)
      u.talentSlowSeconds = Math.max(0, (u.talentSlowSeconds ?? 0) - dt)
    }
    if (u.damageFlash !== undefined) {
      u.defenseFlash = Math.max(0, (u.defenseFlash ?? 0) - dt)
      u.damageFlash = Math.max(0, u.damageFlash - dt)
      u.criticalFlash = Math.max(0, (u.criticalFlash ?? 0) - dt)
      u.healFlash = Math.max(0, (u.healFlash ?? 0) - dt)
    }
    u.diagnostic.stepX = u.x
    u.diagnostic.stepZ = u.z
    u.diagnostic.movementRequested = false
    u.diagnostic.movementBlockReason = 'none'
    u.diagnostic.decisionReason = 'idle'
    if (u.healCooldown !== undefined) {
      u.healCooldown = Math.max(0, u.healCooldown - dt)
    }
    if ((def.heal ?? 0) === 0 && ((def.protectiveEffectBonus ?? 0) > 0 || (def.blessingGuardBonus ?? 0) > 0 || (def.blessingResistanceBonus ?? 0) > 0 || (def.emergencyGuardBonus ?? 0) > 0 || (def.blessingPowerBonus ?? 0) > 0 || (def.blessingDurationBonus ?? 0) > 0) && (u.healCooldown ?? 0) <= 0) {
      const allies = context.units.filter(ally => ally.alive && ally.side === u.side && ally.id !== u.id && Math.hypot(ally.x - u.x, ally.z - u.z) <= (def.healRange ?? def.range)).sort((a, b) => a.hp / a.max - b.hp / b.max || a.id - b.id)
      const ally = allies[0]

      if (ally !== undefined) {
        applyTalentBlessing({ target: ally, definition: def })
        ally.talentBlessingGuard = Math.max(ally.talentBlessingGuard ?? 0, .05 * (1 + (def.blessingPowerBonus ?? 0)))
        u.healCooldown = 4
      }
    }
    u.cooldown = Math.max(0, u.cooldown - dt)
    u.attackFlash = Math.max(0, u.attackFlash - dt)
    const target = (u.interruptedUntil !== undefined && u.interruptedUntil >= context.elapsed) ? null : resolveMovementTarget(context, u, observer)

    if (target && (u.contactPush === undefined || u.knocked.has(target.id)) && Math.hypot(target.x - u.x, target.z - u.z) <= def.range + resolveUnitDefinition(target, context.config.unitDefinitions).radius * .45) {
      if (u.diagnostic.holdingAttackRange === false) {
        observer?.onAttackStop?.(u)
      }
      u.diagnostic.holdingAttackRange = true
      u.diagnostic.decisionReason = u.cooldown <= 0 || u.attackFlash > 0 ? 'attacking' : 'holding_attack_range'
      u.diagnostic.movementBlockReason = 'attack_range'
      u.vx *= Math.exp(-10 * dt)
      u.vz *= Math.exp(-10 * dt)
      if (tryAttack(context, u, target, observer) === 'killed') {
        observer?.onDeath?.(target)
      }
    } else if (target) {
      u.diagnostic.decisionReason = 'approaching'
      u.diagnostic.movementRequested = true
      const slot = groupSlot(context, u)

      if (withinFormationLeash(u, slot, context.config.behaviorDefinitions[u.behaviorId ?? u.kind]!.formationLeash)) {
        // Preserve direct approach in this same turn when the grid route is empty or complete.
        if (followRoute(context, u, movementSpeed, dt) === false) {
          followFormationSlot(u, approachPoint(context, u, target), movementSpeed, dt)
        }
      } else {
        u.diagnostic.decisionReason = 'repositioning'
        followFormationSlot(u, slot, movementSpeed, dt)
      }
    } else if (u.targetId === null && canFollowLastKnown(context, u, context.battleGroups.some(g => g.id === u.groupId && g.combatUntil > context.elapsed))) {
      u.diagnostic.decisionReason = 'following_last_known'
      u.diagnostic.movementRequested = true
      if (followRoute(context, u, movementSpeed, dt) === false) {
        followFormationSlot(u, u.lastKnownTarget, movementSpeed, dt)
      }
    } else if (context.config.behaviorDefinitions[u.behaviorId ?? u.kind]!.support && u.targetId === null && (u.interruptedUntil === undefined || u.interruptedUntil < context.elapsed)) {
      // This support search remains independent from the visible-allies search in decide.
      const ally = querySpatial(context, context.tacticalSpatialIndex, u.x, u.z, 40)
        .filter(a => a.alive && a.side === u.side && a.id !== u.id && a.hp < a.max - 1)
        .sort((a, b) => Math.hypot(a.x - u.x, a.z - u.z) - Math.hypot(b.x - u.x, b.z - u.z))[0]

      if (ally && Math.hypot(ally.x - u.x, ally.z - u.z) < (u.definition === undefined ? 2 : def.healRange ?? 2) && (u.healCooldown ?? u.cooldown) <= 0) {
        const amount = tryHeal(u, ally, def, observer)

        if (amount !== null) {
          observer?.onHealed?.(u, ally, amount)
        }
      } else if (ally) {
        u.diagnostic.decisionReason = 'approaching'
        u.diagnostic.movementRequested = true
        if (followRoute(context, u, movementSpeed, dt) === false) {
          followFormationSlot(u, ally, movementSpeed, dt)
        }
      } else {
        followFormationSlot(u, groupSlot(context, u), movementSpeed, dt)
      }
    } else {
      followFormationSlot(u, groupSlot(context, u), movementSpeed, dt)
    }
    u.diagnostic.holdingAttackRange = u.diagnostic.decisionReason === 'attacking' || u.diagnostic.decisionReason === 'holding_attack_range'
    u.x += u.knockVx * dt
    u.z += u.knockVz * dt
    const damp = Math.exp(-7.5 * dt)

    u.knockVx *= damp
    u.knockVz *= damp
    if (Math.abs(u.knockVx) < .02) {
      u.knockVx = 0
    }
    if (Math.abs(u.knockVz) < .02) {
      u.knockVz = 0
    }
    if (u.alive) {
      resolveUnitMovement(context, u, u.diagnostic.stepX, u.diagnostic.stepZ, u.diagnostic.movementRequested && Math.hypot(u.vx, u.vz) > 0)
    }
  }
}
