import { isRecord } from '../army/isRecord'
import { type CampaignDefinition } from './campaignTypes'

type CampaignPositionInput = { input: unknown; definition: CampaignDefinition }

export const isCampaignPosition = ({ input, definition }: CampaignPositionInput): boolean => {
  if (isRecord(input)) {
    const { chapterIndex = 0, missionIndex = 0, campaignStatus = 'active', completedMissionIds = [] } = input
    const { chapters } = definition
    const valid = typeof chapterIndex === 'number' && Number.isSafeInteger(chapterIndex) && chapterIndex >= 0
      && typeof missionIndex === 'number' && Number.isSafeInteger(missionIndex) && missionIndex >= 0
      && ['active', 'completed'].includes(String(campaignStatus)) && Array.isArray(completedMissionIds)
      && completedMissionIds.every(id => typeof id === 'string') && new Set(completedMissionIds).size === completedMissionIds.length

    if (valid) {
      if (chapters !== undefined) {
        const chapter = chapters[chapterIndex]
        const mission = chapter?.missions[missionIndex]
        const allMissions = chapters.flatMap(({ missions }) => missions)
        const currentIndex = allMissions.findIndex(({ id }) => id === mission?.id)
        const expected = campaignStatus === 'completed' ? allMissions.map(({ id }) => id) : allMissions.slice(0, currentIndex).map(({ id }) => id)
        const finalPosition = chapterIndex === chapters.length - 1 && missionIndex === (chapter?.missions.length ?? 0) - 1

        return mission !== undefined && JSON.stringify(completedMissionIds) === JSON.stringify(expected)
          && (campaignStatus !== 'completed' || finalPosition)
          && JSON.stringify(definition.encounters.map(({ id }) => id)) === JSON.stringify(mission.encounters.map(({ id }) => id))
      }
      return chapterIndex === 0 && missionIndex === 0 && completedMissionIds.length === 0
    }
  }
  return false
}
