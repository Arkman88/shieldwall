import { type CampaignDefinition } from './campaignTypes'

type CampaignRunInput = { definition: CampaignDefinition; completedCampaigns: number; chapterIndex?: number; missionIndex?: number }

// Materialize once per expedition. Retry, scouting and loading never reselect the route.
export const createCampaignRun = ({ definition, completedCampaigns, chapterIndex = 0, missionIndex = 0 }: CampaignRunInput): CampaignDefinition => {
  const snapshot = structuredClone(definition)
  const mission = snapshot.chapters?.[chapterIndex]?.missions[missionIndex]
  const { routeVariants } = mission ?? snapshot
  const variant = routeVariants?.[completedCampaigns % routeVariants.length]

  if (mission !== undefined) {
    snapshot.encounters = structuredClone(mission.encounters)
    snapshot.reward = { ...mission.reward }
    delete snapshot.routeVariantId
    if (mission.routeVariants !== undefined) {
      snapshot.routeVariants = structuredClone(mission.routeVariants)
    } else {
      delete snapshot.routeVariants
    }
  }
  if (variant !== undefined) {
    snapshot.routeVariantId = variant.id
    snapshot.encounters = snapshot.encounters.map(encounter => {
      const nextIds = variant.nextEncounterOverrides[encounter.id]

      return nextIds === undefined ? encounter : { ...encounter, nextEncounterIds: [...nextIds] }
    })
  }
  return snapshot
}
