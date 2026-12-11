import { useMemo, useState } from 'react'
import { type CampaignDefinition } from '../game/campaigns/campaignTypes'
import { layoutCampaignMap } from '../game/campaigns/layoutCampaignMap'
import { type FactionProgress } from '../game/progression/progressionTypes'

type CampaignMapProps = {
  definition: CampaignDefinition
  progress?: FactionProgress
  factionName: string
  onBack: () => void
  onProceed: () => void
}

const STATUS_LABELS = { completed: 'Пройдено', current: 'Текущая миссия', locked: 'Впереди' }

export const CampaignMap = ({ definition, progress, factionName, onBack, onProceed }: CampaignMapProps) => {
  const map = useMemo(() => layoutCampaignMap({ definition, progress }), [definition, progress])
  const [selectedId, setSelectedId] = useState(map.armyId)
  const selected = map.nodes.find(({ id }) => id === selectedId) ?? map.nodes[0]
  const canProceed = selected?.id === map.armyId

  return <section className="campaign-map-screen" aria-label="Карта кампании">
    <div className="campaign-map-heading">
      <div><small>КАРТА КАМПАНИИ · {factionName}</small><h2>{definition.name}</h2></div>
      <button onClick={onBack}>Назад</button>
    </div>
    <p>Путь боевого парка от первых стычек до захвата центрального дата-центра. Выберите точку, чтобы узнать задачу операции.</p>
    <div className="campaign-map-viewport">
      <svg className="campaign-route-map" viewBox={`0 0 ${map.width} ${map.height}`} aria-label="Маршрут боевого парка">
        {map.regions.map(({ id, name, objective, y }, index) => <g key={id}>
          <rect className="map-region" x="20" y={y - 25} width={map.width - 40} height="280" rx="35" />
          <text className="map-chapter" x="55" y={y + 10}>Глава {index + 1} · {name}</text>
          <text className="map-objective" x="55" y={y + 35}>{objective}</text>
        </g>)}
        {map.roads.map(({ from, to }) => <path key={to.id}
          className={`map-road ${from.status === 'completed' ? 'traveled' : ''}`}
          d={`M ${from.x} ${from.y} C ${from.x} ${from.y + 95}, ${to.x} ${to.y - 95}, ${to.x} ${to.y}`} />)}
        {map.nodes.map(({ id, name, x, y, status, city }, index) => <g key={id}
          className={`map-node ${status} ${selected?.id === id ? 'selected' : ''}`}
          transform={`translate(${x},${y})`} role="button" tabIndex={0}
          aria-label={`${name}. ${STATUS_LABELS[status]}`} aria-pressed={selected?.id === id}
          onClick={() => setSelectedId(id)} onKeyDown={event => {
            const { key } = event

            if (key === 'Enter' || key === ' ') {
              event.preventDefault()
              setSelectedId(id)
            }
          }}>
          <circle r="32" />
          {city ? <path className="map-city" d="M -18 15 V -17 H -10 V -9 H -4 V -17 H 4 V -9 H 10 V -17 H 18 V 15 Z M -4 15 V 3 H 4 V 15" />
            : <text className="map-number" textAnchor="middle" y="7">{index + 1}</text>}
          <text className="map-name" textAnchor="middle" y="55">{name}</text>
          <text className="map-status" textAnchor="middle" y="75">{STATUS_LABELS[status]}{city ? ' · Узел' : ''}</text>
          {id === map.armyId && <g className="map-army" transform="translate(0,-65)">
            <path d="M -9 17 V -18 L 19 -10 L -9 -1" /><text x="26" y="-4">Ваш боевой парк</text>
          </g>}
        </g>)}
      </svg>
    </div>
    {selected !== undefined && <div className="campaign-map-details">
      <div><small>{STATUS_LABELS[selected.status]} · {selected.waveCount} волн · Босс в конце операции</small>
        <h2>{selected.name}</h2><p>{selected.objective}</p><p>Босс: {selected.boss}</p>
      </div>
      {canProceed ? <button className="primary" onClick={onProceed}>
        {progress === undefined ? 'Начать кампанию' : progress.campaignStatus === 'completed' ? 'Итоги кампании' : 'К боевому парку →'}
      </button> : <button onClick={() => setSelectedId(map.armyId)}>К текущей позиции боевого парка</button>}
    </div>}
  </section>
}
