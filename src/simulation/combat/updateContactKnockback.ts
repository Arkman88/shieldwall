import { markDead } from './markDead'
import { armyV1Rules } from '../rules/armyV1Rules'
import { resolveUnitDefinition } from '../definitions/resolveUnitDefinition'
import { querySpatial } from '../world/spatial/querySpatial'
import { type SimulationContext } from '../core/simulationContext'
import { type SimulationObserver } from '../observation/simulationObserver'

// Independent of attack cooldown/range. Runs before unit turns, once per directional pair.
export const updateContactKnockback = (context: SimulationContext, observer?: SimulationObserver): void => {
  for (const unit of context.units) {
    if (unit.alive && unit.contactPush !== undefined) {
      const definition = resolveUnitDefinition(unit, context.config.unitDefinitions)
      const candidates = querySpatial(context, context.tacticalSpatialIndex, unit.x, unit.z, definition.radius + (context.maximumUnitRadius ?? definition.radius) + armyV1Rules.contactToleranceMeters)

      for (const target of candidates) {
        const targetDefinition = resolveUnitDefinition(target, context.config.unitDefinitions)
        const distance = Math.hypot(target.x - unit.x, target.z - unit.z)

        if (target.alive && target.side !== unit.side && unit.knocked.has(target.id) === false && distance <= definition.radius + targetDefinition.radius + armyV1Rules.contactToleranceMeters) {
          const impulse = Math.min(armyV1Rules.maximumImpulse, Math.max(0, unit.contactPush * (1 + (definition.firstPushBonus ?? 0)) - (targetDefinition.pushResistance ?? armyV1Rules.defaultPushResistance)) * armyV1Rules.impulseMultiplier)
          const dx = distance > 0 ? (target.x - unit.x) / distance : unit.side === 'blue' ? 1 : -1
          const dz = distance > 0 ? (target.z - unit.z) / distance : 0

          unit.knocked.add(target.id)
          if (impulse > 0 && ((definition.pushHasteBonus ?? 0) > 0 || (definition.pushArmorBonus ?? 0) > 0 || (definition.pushStrengthDamage ?? 0) > 0)) {
            const contactDamage = (definition.strength ?? 0) * (definition.pushStrengthDamage ?? 0)
            const actual = Math.min(target.hp, contactDamage)

            unit.talentHasteSeconds = 3
            unit.talentHasteRatio = definition.pushHasteBonus ?? 0
            unit.talentArmorSeconds = (definition.pushArmorBonus ?? 0) > 0 ? 3 : 0
            target.hp -= actual
            if (actual > 0) {
              observer?.onDamage?.(unit, target, { physical: actual, magical: 0, total: actual, critical: false, actual })
            }
            if (target.hp <= 0) {
              observer?.onKill?.(unit, target)
              markDead(target)
            }
          }
          target.knockVx += dx * impulse
          target.knockVz += dz * impulse
          target.targetId = null
          target.lastKnownTarget = null
          target.route = []
          target.routeIndex = 0
          target.routeTaskKey = ''
          target.directApproachKey = null
          target.attackFlash = 0
          target.interruptedUntil = context.elapsed
          target.nextThinkAt = context.elapsed + context.config.fixedStep
          observer?.onPush?.(unit, target)
        }
      }
    }
  }
}
