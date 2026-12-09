import { type Group, type Mesh } from 'three'

// Temporary bridge for main.ts; these resources are never part of UnitState.
export type UnitVisualState = { mesh: Group; bar: Mesh }
