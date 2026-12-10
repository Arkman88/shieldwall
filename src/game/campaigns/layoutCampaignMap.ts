import { type CampaignDefinition } from './campaignTypes'
import { type FactionProgress } from '../progression/progressionTypes'

type CampaignMapInput = {
  definition: CampaignDefinition
  progress?: Pick<FactionProgress, 'chapterIndex' | 'missionIndex' | 'campaignStatus' | 'completedMissionIds'>
}

export const layoutCampaignMap = ({ definition, progress }: CampaignMapInput) => {
  const chapters = definition.chapters ?? [{
    id: definition.id,
    name: 'Сохранённый поход',
    objective: 'Завершите текущий поход, чтобы продолжить кампанию.',
    missions: [{ ...definition, objective: 'Победите противников текущего похода.', waveCount: definition.encounters.length }],
  }]
  const width = Math.max(1040, ...chapters.map(({ missions }) => missions.length * 260 + 160))
  const height = chapters.length * 300 + 60
  const regions = chapters.map(({ id, name, objective }, index) => ({ id, name, objective, y: index * 300 + 40 }))
  const nodes = chapters.flatMap(({ missions }, chapterIndex) => missions.map(({ id, name, objective, waveCount, encounters }, missionIndex) => {
    const position = missions.length === 1 ? 0.5 : missionIndex / (missions.length - 1)
    const isCurrent = chapterIndex === (progress?.chapterIndex ?? 0) && missionIndex === (progress?.missionIndex ?? 0)
    const completed = progress?.campaignStatus === 'completed' || progress?.completedMissionIds?.includes(id) === true

    return {
      id, name, objective, waveCount, chapterIndex, missionIndex,
      boss: encounters.at(-1)?.name ?? 'Босс',
      x: 150 + (chapterIndex % 2 === 0 ? position : 1 - position) * (width - 300),
      y: chapterIndex * 300 + 170 + (missionIndex % 2 === 0 ? 25 : -20),
      city: missionIndex === missions.length - 1,
      status: completed ? 'completed' as const : isCurrent ? 'current' as const : 'locked' as const,
    }
  }))
  const armyId = progress?.campaignStatus === 'completed' ? nodes.at(-1)?.id : nodes.find(({ status }) => status === 'current')?.id
  const roads = nodes.slice(1).flatMap((node, index) => {
    const from = nodes[index]

    return from === undefined ? [] : [{ from, to: node }]
  })

  return { width, height, regions, nodes, roads, armyId }
}
