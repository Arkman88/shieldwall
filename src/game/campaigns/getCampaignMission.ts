import { type FactionProgress } from '../progression/progressionTypes'

type CampaignMissionInput = Pick<FactionProgress, 'campaignDefinition' | 'chapterIndex' | 'missionIndex' | 'campaignStatus'>

export const getCampaignMission = ({ campaignDefinition, chapterIndex = 0, missionIndex = 0, campaignStatus = 'active' }: CampaignMissionInput) => {
  const chapter = campaignDefinition.chapters?.[chapterIndex]
  const mission = chapter?.missions[missionIndex]

  return { chapter, mission, chapterNumber: chapterIndex + 1, missionNumber: missionIndex + 1, completed: campaignStatus === 'completed' }
}
