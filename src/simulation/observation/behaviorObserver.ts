import { type ObservedUnit } from './simulationView'
import { type RoutePlanningResult } from '../movement/navigation/routePlanningResult'

export type BehaviorObserver = {
  onDecision?: (unit: ObservedUnit) => void
  onRoutePlanned?: (unit: ObservedUnit, result: RoutePlanningResult) => void
  onTargetInvalidated?: (unit: ObservedUnit) => void
}
