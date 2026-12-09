import { type ReadOnly } from '../../core/types/readOnly'
import { type SimulationContext } from '../core/simulationContext'
import { type UnitState } from '../entities/units/unitState'

export type SimulationView = ReadOnly<SimulationContext>
export type ObservedUnit = ReadOnly<UnitState>
