import { evolutions } from '../../data/evolutions/evolutions'

export const resolveEvolutionVisualId = (evolutionIds: readonly string[]): string | undefined => evolutionIds.map(id => evolutions[id]?.visualId).filter(id => id !== undefined).at(-1)
