import { type CampaignDefinition } from './campaignTypes'

// Retain encounter identities for saved battles while removing every future choice.
export const linearizeCampaign = (definition: CampaignDefinition): void => {
  delete definition.routeVariants
  delete definition.routeVariantId
  for (const encounter of definition.encounters) {
    if (encounter.nextEncounterIds !== undefined) {
      encounter.nextEncounterIds = encounter.nextEncounterIds.slice(0, 1)
    }
  }
  for (const chapter of definition.chapters ?? []) {
    for (const mission of chapter.missions) {
      delete mission.routeVariants
      for (const encounter of mission.encounters) {
        if (encounter.nextEncounterIds !== undefined) {
          encounter.nextEncounterIds = encounter.nextEncounterIds.slice(0, 1)
        }
      }
    }
  }
}
