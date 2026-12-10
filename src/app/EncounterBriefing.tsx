import { getEncounterBriefing } from '../game/campaigns/getEncounterBriefing'
import { type EncounterDefinition } from '../game/campaigns/campaignTypes'
import { type FactionId } from '../game/army/armyTypes'

type BriefingProps = { playerFactionId: FactionId; campaign: number; encounter: EncounterDefinition }

export const EncounterBriefing = ({ playerFactionId, campaign, encounter }: BriefingProps) => {
  const { factionName, groups, total } = getEncounterBriefing({ playerFactionId, campaign, encounter })

  return <section className="encounter-briefing" aria-label="Разведка противника">
    <small>{encounter.kind === 'boss' ? 'БОСС МИССИИ' : encounter.kind === 'elite' ? 'ЭЛИТНЫЙ ОТРЯД' : 'РАЗВЕДКА'} · {factionName}</small>
    <h2>{encounter.name}</h2>
    {encounter.description !== undefined && <p>{encounter.description}</p>}
    <h3>Состав противника · {total} воинов</h3>
    <ul>{groups.map(({ name, count, placement, leader }, index) => <li key={index}>
      <b>{name} × {count}</b>
      <span>{leader ? 'Предводитель · ' : ''}{placement === undefined ? 'Походный строй' : `Позиция: ${placement.anchor.z < -3 ? 'левый край' : placement.anchor.z > 3 ? 'правый край' : 'центр'} · ${Math.abs(placement.anchor.x) <= 12 ? 'передняя линия' : 'тыл'}`}</span>
    </li>)}</ul>
    {encounter.tacticalHint !== undefined && <p className="encounter-hint"><b>Тактическая задача. </b>{encounter.tacticalHint}</p>}
  </section>
}
