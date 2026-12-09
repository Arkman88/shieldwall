import { type ObservedUnit } from './simulationView'
import { type SimulationView } from './simulationView'
import { type BehaviorObserver } from './behaviorObserver'
import { type CombatObserver } from './combatObserver'

export type SimulationObserver = BehaviorObserver & CombatObserver & {
  onAttackStop?: (unit: ObservedUnit) => void
  onDeath?: (unit: ObservedUnit) => void
  onHealed?: (unit: ObservedUnit, target: ObservedUnit, amount: number) => void
  onBattleFinished?: (context: SimulationView) => void
  onStepCompleted?: (context: SimulationView, dt: number) => void
}
