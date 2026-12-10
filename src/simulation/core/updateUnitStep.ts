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

      if (withinFormationLeash(u, slot, context.config.behaviorDefinitions[u.kind]!.formationLeash)) {
        // Preserve direct approach in this same turn when the grid route is empty or complete.
        if (followRoute(context, u, def.speed, dt) === false) {
          followFormationSlot(u, approachPoint(context, u, target), def.speed, dt)
        }
      } else {
        u.diagnostic.decisionReason = 'repositioning'
        followFormationSlot(u, slot, def.speed, dt)
      }
    } else if (u.targetId === null && canFollowLastKnown(context, u, context.battleGroups.some(g => g.id === u.groupId && g.combatUntil > context.elapsed))) {
      u.diagnostic.decisionReason = 'following_last_known'
      u.diagnostic.movementRequested = true
      if (followRoute(context, u, def.speed, dt) === false) {
        followFormationSlot(u, u.lastKnownTarget, def.speed, dt)
      }
    } else if (context.config.behaviorDefinitions[u.kind]!.support && u.targetId === null && (u.interruptedUntil === undefined || u.interruptedUntil < context.elapsed)) {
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
        if (followRoute(context, u, def.speed, dt) === false) {
          followFormationSlot(u, ally, def.speed, dt)
        }
      } else {
        followFormationSlot(u, groupSlot(context, u), def.speed, dt)
      }
    } else {
      followFormationSlot(u, groupSlot(context, u), def.speed, dt)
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
  }
}
