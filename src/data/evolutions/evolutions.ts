import { type EvolutionDefinition } from '../../game/catalogTypes'
import { type unitClasses } from '../../game/units/unitClasses'

// Content is authored separately; the pipeline already supports modifiers, abilities and appearance.
export const evolutions: Record<string, EvolutionDefinition<keyof typeof unitClasses>> = {}
