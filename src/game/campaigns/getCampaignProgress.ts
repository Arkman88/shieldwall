import { type FactionProgress } from '../progression/progressionTypes'

type CampaignProgressInput = Pick<FactionProgress, 'campaignDefinition' | 'encounter' | 'pendingEncounterIds'>

export const getCampaignProgress = ({ campaignDefinition: { encounters }, encounter, pendingEncounterIds = [] }: CampaignProgressInput) => {
  const depths = new Map<string, number>()
  let total = 0

  if (encounters[0] !== undefined) {
    depths.set(encounters[0].id, 0)
  }
  for (const [index, current] of encounters.entries()) {
    const depth = depths.get(current.id)
    const nextIds = current.nextEncounterIds ?? (encounters[index + 1] === undefined ? [] : [encounters[index + 1]!.id])

    if (depth !== undefined) {
      total = Math.max(total, depth + 1)
      for (const id of nextIds) {
        depths.set(id, Math.max(depths.get(id) ?? 0, depth + 1))
      }
    }
  }
  return { total, completed: (depths.get(encounters[encounter]?.id ?? '') ?? 0) + Number(pendingEncounterIds.length > 0) }
}
