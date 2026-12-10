import { type FactionProgress } from '../progression/progressionTypes'

// Owns mission completion and chapter boundaries. A defeated wave never calls this command.
export const advanceCampaignMission = (progress: FactionProgress) => {
  const { campaignDefinition: { chapters }, chapterIndex = 0, missionIndex = 0 } = progress
  const chapter = chapters?.[chapterIndex]
  const mission = chapter?.missions[missionIndex]

  if (chapter !== undefined && mission !== undefined) {
    const chapterCompleted = missionIndex === chapter.missions.length - 1
    const campaignCompleted = chapterCompleted && chapterIndex === (chapters?.length ?? 0) - 1

    progress.completedMissionIds ??= []
    if (progress.completedMissionIds.includes(mission.id) === false) {
      progress.completedMissionIds.push(mission.id)
    }
    if (campaignCompleted) {
      progress.campaignStatus = 'completed'
    } else if (chapterCompleted) {
      progress.chapterIndex = chapterIndex + 1
      progress.missionIndex = 0
    } else {
      progress.missionIndex = missionIndex + 1
    }
    return { chapterCompleted, campaignCompleted }
  }
  throw new Error('missing-current-mission')
}
