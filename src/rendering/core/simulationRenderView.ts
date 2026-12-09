import { type ReadOnly } from '../../core/types/readOnly'
import { type UnitState } from '../../simulation/entities/units/unitState'
import { type GroupState } from '../../simulation/entities/groups/groupState'
import { type WorldConfiguration } from '../../simulation/world/worldConfiguration'

// References stay live across steps; the units array identity changes on reset.
// No runner, spatial caches, behavior policies, or mutation API crosses this boundary.
export type SimulationRenderView = {
  readonly units: readonly ReadOnly<UnitState>[]
  readonly battleGroups: readonly ReadOnly<GroupState>[]
  readonly unitById: ReadonlyMap<number, ReadOnly<UnitState>>
  readonly elapsed: number
  readonly config: ReadOnly<WorldConfiguration>
}
