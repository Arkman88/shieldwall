import { CampaignMap } from './CampaignMap'
import { getCampaignMission } from '../game/campaigns/getCampaignMission'
import { useState } from 'react'
import { factions } from '../data/factions/factions'
import { type FactionId } from '../game/army/armyTypes'
import { type ProgressionGame } from '../game/progression/createProgressionGame'

type CampaignMenuProps = {
  openMap?: boolean
  game: ProgressionGame
  onStart: (factionId: FactionId, campaignId: string) => void
  onContinue: () => void
}

export const CampaignMenu = ({ game, onStart, onContinue, openMap = false }: CampaignMenuProps) => {
  const [step, setStep] = useState<'main' | 'race' | 'campaign' | 'map'>(openMap ? 'map' : 'main')
  const [selectedFactionId, setSelectedFactionId] = useState<FactionId>(game.save.selectedFactionId)
  const [mapMode, setMapMode] = useState<'new' | 'continue'>(openMap ? 'continue' : 'new')
  const [selectedCampaignId, setSelectedCampaignId] = useState('')
  const { save, campaigns } = game
  const current = save.factions[save.selectedFactionId]
  const campaignMission = current === null ? null : getCampaignMission(current)

  const definition = mapMode === 'continue' ? current?.campaignDefinition : campaigns[selectedCampaignId]

  if (step === 'map' && definition !== undefined) {
    return <CampaignMap definition={definition}
      progress={mapMode === 'continue' && current !== null ? current : undefined}
      factionName={factions[mapMode === 'continue' ? save.selectedFactionId : selectedFactionId].name}
      onBack={() => setStep(mapMode === 'continue' ? 'main' : 'campaign')}
      onProceed={mapMode === 'continue' ? onContinue : () => onStart(selectedFactionId, selectedCampaignId)} />
  }

  return <section className="campaign-menu" aria-label="Главное меню">
    <div className="campaign-menu-intro">
      <small>СОЗДАВАЙ РАЗВИВАЙ ВОРУЙ УБИВАЙ</small>
      <h2>Соберите войско.<br />Напишите свою историю.</h2>
      <p>От первых воинов до победного похода.</p>
    </div>
    {step === 'race' ? <div className="campaign-race-selection">
      <h2>Выберите расу</h2>
      <p>Три стартовых сундука помогут собрать первое войско.</p>
      <div className="faction-choices">
        {(Object.keys(factions) as FactionId[]).map(id => <button key={id} onClick={() => {
          setSelectedFactionId(id)
          setStep('campaign')
        }}>
          <b>{factions[id].name}</b>
          <span>Выбрать кампанию →</span>
        </button>)}
      </div>
      <button onClick={() => setStep('main')}>Назад</button>
    </div> : step === 'campaign' ? <div className="campaign-race-selection">
      <h2>Выберите кампанию</h2>
      <p>Ваше знамя: {factions[selectedFactionId].name}</p>
      {current !== null && <p>Начало новой кампании заменит текущее сохранение.</p>}
      <div className="faction-choices">
        {Object.values(campaigns).map(({ id, name, chapters }) => <button key={id} onClick={() => {
          setSelectedCampaignId(id)
          setMapMode('new')
          setStep('map')
        }}>
          <b>{name}</b>
          <span>{chapters === undefined ? 'Начать кампанию →' : `${chapters.length} главы · Миссий: ${chapters.reduce((sum, { missions }) => sum + missions.length, 0)}`}</span>
        </button>)}
      </div>
      <button onClick={() => setStep('race')}>Назад к выбору расы</button>
    </div> : <nav className="campaign-menu-actions" aria-label="Выбор кампании">
      <button className="primary" disabled={current === null} onClick={() => {
        setMapMode('continue')
        setStep('map')
      }}>
        Продолжить
        <small>{current === null ? 'Сохранённой кампании пока нет' : `${factions[save.selectedFactionId].name} · Уровень ${current.hero.level} · ${campaignMission?.completed === true ? 'Кампания пройдена' : `Глава ${campaignMission?.chapterNumber ?? 1} · Миссия ${campaignMission?.missionNumber ?? 1}`}`}</small>
      </button>
      <button onClick={() => setStep('race')}>Новая кампания<small>Начать с выбора расы</small></button>
      <button disabled>Арена<small>PvP · В разработке</small></button>
    </nav>}
  </section>
}
