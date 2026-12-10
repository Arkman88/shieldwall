import { type ObservedUnit } from './simulationView'

// Synchronous notifications preserve registration order without importing a collector.
export type CombatObserver = {
  onDefense?: (unit: ObservedUnit, target: ObservedUnit, event: 'miss' | 'block' | 'reflection', amount: number) => void
  onDamage?: (unit: ObservedUnit, target: ObservedUnit, outcome: { physical: number; magical: number; total: number; critical: boolean; actual: number }) => void
  onAttack?: (unit: ObservedUnit, target: ObservedUnit) => void
  onPush?: (unit: ObservedUnit, target: ObservedUnit) => void
  onKill?: (unit: ObservedUnit, target: ObservedUnit) => void
  onHeal?: (unit: ObservedUnit, target: ObservedUnit) => void
}
