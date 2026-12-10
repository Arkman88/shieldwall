import { type EncounterDefinition } from './campaignTypes'

export const getMissionPathLengths = (encounters: readonly EncounterDefinition[]): number[] => {
  const depths = new Map<string, Set<number>>()
  const lengths = new Set<number>()

  if (encounters[0] !== undefined) {
    depths.set(encounters[0].id, new Set([1]))
  }
  for (const [index, encounter] of encounters.entries()) {
    const current = depths.get(encounter.id)
    const nextIds = encounter.nextEncounterIds ?? (encounters[index + 1] === undefined ? [] : [encounters[index + 1]!.id])

    if (current !== undefined) {
      if (nextIds.length === 0) {
        for (const depth of current) {
          lengths.add(depth)
        }
      } else {
        for (const nextId of nextIds) {
          const nextDepths = depths.get(nextId) ?? new Set<number>()

          for (const depth of current) {
            nextDepths.add(depth + 1)
          }
          depths.set(nextId, nextDepths)
        }
      }
    }
  }
  return [...lengths]
}
