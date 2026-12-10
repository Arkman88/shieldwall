import { evolutions } from '../../data/evolutions/evolutions'
import { type AbilityDefinition } from '../../simulation/abilities/abilityTypes'

export const resolveEvolutionAbilities = (evolutionIds: readonly string[]): AbilityDefinition[] => new Set(evolutionIds).size === evolutionIds.length
  ? evolutionIds.flatMap(id => (evolutions[id]?.abilities ?? []).map(ability => ({ ...ability, id: `evolution:${id}:${ability.id}` })))
  : []
