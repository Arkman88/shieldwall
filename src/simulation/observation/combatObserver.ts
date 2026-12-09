import { type ObservedUnit } from './simulationView'

// Synchronous notifications preserve registration order without importing a collector.
export type CombatObserver = {
  onAttack?: (unit: ObservedUnit, target: ObservedUnit) => void
  onPush?: (unit: ObservedUnit, target: ObservedUnit) => void
  onKill?: (unit: ObservedUnit, target: ObservedUnit) => void
  onHeal?: (unit: ObservedUnit, target: ObservedUnit) => void
}
