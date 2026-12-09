import { type UnitState } from '../entities/units/unitState'
import { type SimulationContext } from '../simulationContext'
import { type BehaviorObserver } from '../systems/behavior/behaviorObserver'
import { type CombatObserver } from '../systems/combat/combatObserver'

export type SimulationObserver = BehaviorObserver & CombatObserver & {
  onAttackStop?: (unit: UnitState) => void
  onDeath?: (unit: UnitState) => void
  onHealed?: (unit: UnitState, target: UnitState, amount: number) => void
  onBattleFinished?: (context: SimulationContext) => void
  onStepCompleted?: (context: SimulationContext, dt: number) => void
}
