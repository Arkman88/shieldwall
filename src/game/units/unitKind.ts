import { type unitDefinitions } from '../../data/unitDefinitions'

// The actual Shieldwall catalog, independent from the engine's open string keys.
export type Kind = keyof typeof unitDefinitions
