import { type UnitState } from '../entities/units/unitState'
import { type SimulationContext } from '../core/simulationContext'
import { type BehaviorObserver } from '../observation/behaviorObserver'
import { decide } from './decide'

export const resolveMovementTarget = (context: SimulationContext, unit: UnitState, observer?: BehaviorObserver): UnitState | null | undefined => {
  let target = unit.targetId === null ? null : context.unitById.get(unit.targetId)

  if (target && (target.alive === false || target.side === unit.side)) {
    target = null
  }
  // Invalidate immediately within this unit's turn; do not postpone to nextThinkAt.
  if (unit.targetId !== null && (target === null || target === undefined)) {
    observer?.onTargetInvalidated?.(unit)
    unit.targetId = null
    decide(context, unit, observer)
    target = unit.targetId === null ? null : context.unitById.get(unit.targetId)
  }
  return target
}
