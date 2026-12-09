import { type Group, type Mesh } from 'three'

// Stored by unit ID separately from simulation state.
export type UnitVisualState = { mesh: Group; bar: Mesh }
