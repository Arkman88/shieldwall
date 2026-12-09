import { type UnitState } from '../../entities/units/unitState'
import { type RoutePlanningResult } from '../movement/navigation/planMovementRoute'

export type BehaviorObserver = {
  onDecision?: (unit: UnitState) => void
  onRoutePlanned?: (unit: UnitState, result: RoutePlanningResult) => void
  onTargetInvalidated?: (unit: UnitState) => void
}
