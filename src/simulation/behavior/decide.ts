import { resolveUnitDefinition } from '../definitions/resolveUnitDefinition'
import { type UnitState } from '../entities/units/unitState'
import { type SimulationContext } from '../core/simulationContext'
import { planMovementRoute } from '../movement/navigation/planMovementRoute'
import { collectVisible } from '../perception/collectVisible'
import { type BehaviorObserver } from '../observation/behaviorObserver'
import { canFollowLastKnown } from './canFollowLastKnown'
import { targetApproachPoint } from './targetApproachPoint'
import { targetMemory } from './targetMemory'
import { targetSelection } from './targetSelection'

export const decide = (context: SimulationContext, unit: UnitState, observer?: BehaviorObserver): void => {
  if (unit.alive) {
    observer?.onDecision?.(unit)
    unit.diagnostic.lastDecisionTime = context.elapsed
    const { enemies, allies } = collectVisible(context, unit)
    const ownGroup = context.battleGroups.find(g => g.id === unit.groupId)
    const groupCombatActive = !!ownGroup && ownGroup.combatUntil > context.elapsed

    for (const rule of context.config.behaviorDefinitions[unit.behaviorId ?? unit.kind]!.rules) {
      switch (rule) {
        case 'support-wounded': {
          const wounded = allies.filter(a => a.hp < a.max - 1)
            .sort((a, b) => Math.hypot(a.x - unit.x, a.z - unit.z) - Math.hypot(b.x - unit.x, b.z - unit.z))[0]

          if (wounded) {
            unit.diagnostic.lastDecision = 'approaching'
            unit.targetId = null
            targetMemory(context, unit, wounded)
            const result = planMovementRoute(context, unit, wounded, wounded.id)

            observer?.onRoutePlanned?.(unit, result)
            return
          }
          break
        }
        case 'engage-enemy': {
          const target = targetSelection(context, unit, enemies, groupCombatActive)

          if (target) {
            unit.diagnostic.lastDecision = Math.hypot(target.x - unit.x, target.z - unit.z) <= resolveUnitDefinition(unit, context.config.unitDefinitions).range + resolveUnitDefinition(target, context.config.unitDefinitions).radius * .45
              ? 'holding_attack_range' : 'approaching'
            unit.targetId = target.id
            targetMemory(context, unit, target)
            const goal = targetApproachPoint(context, unit, target)
            const result = planMovementRoute(context, unit, goal, target.id)

            observer?.onRoutePlanned?.(unit, result)
            return
          }
          unit.targetId = null
          break
        }
        case 'investigate-last-known': {
          if (canFollowLastKnown(context, unit, groupCombatActive)) {
            unit.diagnostic.lastDecision = 'following_last_known'
            const result = planMovementRoute(context, unit, unit.lastKnownTarget, null)

            observer?.onRoutePlanned?.(unit, result)
            return
          }
          break
        }
        case 'search': {
          unit.diagnostic.lastDecision = 'searching_target'
          unit.route = []
          unit.routeIndex = 0
          unit.routeTaskKey = ''
          unit.directApproachKey = null
          return
        }
      }
    }
  }
}
