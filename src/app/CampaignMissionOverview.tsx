import { getCampaignMission } from '../game/campaigns/getCampaignMission'
import { type FactionProgress } from '../game/progression/progressionTypes'

type MissionOverviewProps = { progress: FactionProgress }

export const CampaignMissionOverview = ({ progress }: MissionOverviewProps) => {
  const { chapter, mission } = getCampaignMission(progress)
  const { completedMissionIds = [] } = progress

  return chapter !== undefined && mission !== undefined ? <section className="campaign-mission-objective" aria-label="Цели и миссии главы">
    <p>Цель главы: {chapter.objective}</p>
    <ol className="campaign-mission-list">{chapter.missions.map(({ id, name }) => <li key={id} aria-current={id === mission.id ? 'step' : undefined}>
      <b>{name}</b><small>{completedMissionIds.includes(id) ? 'Пройдена' : id === mission.id ? 'Текущая миссия' : 'Откроется позже'}</small>
    </li>)}</ol>
    <h2>{mission.name}</h2><p>Цель миссии: {mission.objective}</p>
  </section> : null
}
