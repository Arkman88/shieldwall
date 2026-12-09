import { type UnitState } from '../../entities/units/unitState'

// Synchronous notifications preserve registration order without importing a collector.
export type CombatObserver = {
  onAttack?: (unit: UnitState, target: UnitState) => void
  onPush?: (unit: UnitState, target: UnitState) => void
  onKill?: (unit: UnitState, target: UnitState) => void
  onHeal?: (unit: UnitState, target: UnitState) => void
}
