import corporations from '../data/corporations/corporations.json'
import { CorporationIdentity } from './CorporationIdentity'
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
      <small>ЗЕМЛЯ ПОСЛЕ ЧЕЛОВЕЧЕСТВА</small>
      <h2>{Object.keys(corporations).length} ИИ.<br />Одно будущее Земли.</h2>
      <p>Человечество исчезло. Корпоративные ИИ ведут машинные цивилизации в борьбу за уцелевшую инфраструктуру. Их распределённые сознания не привязаны к одному корпусу.</p>
    </div>
    {step === 'race' ? <div className="campaign-race-selection">
      <h2>Выберите корпорацию</h2>
      <p>Три стартовых контейнера помогут собрать первый боевой парк.</p>
      <div className="faction-choices">
        {(Object.keys(factions) as FactionId[]).map(id => {
          const { corporationId } = factions[id]

          return <button key={id} onClick={() => {
            setSelectedFactionId(id)
            setStep('campaign')
          }}>
            {corporationId !== undefined ? <CorporationIdentity corporationId={corporationId} /> : <b>{factions[id].name}</b>}
            <span>Выбрать кампанию →</span>
          </button>
        })}
      </div>
      <details className="corporation-directory"><summary>Другие машинные цивилизации · каталоги подразделений в разработке</summary>
        {Object.entries(corporations).filter(([, { pilotFactionId }]) => pilotFactionId === null).map(([id, corporation]) => <div key={id}>
          <strong>{corporation.emblem} {corporation.name} / {corporation.ambassador}</strong>
          <p>{corporation.specialization} · {corporation.combatIdentity}. {corporation.ideology}</p>
          <small>{corporation.visualStyle} Направления: {corporation.technologyDirections.join(' · ')}.</small>
        </div>)}
      </details>
      <button onClick={() => setStep('main')}>Назад</button>
    </div> : step === 'campaign' ? <div className="campaign-race-selection">
      <h2>Выберите кампанию</h2>
      <p>Ваша корпорация: {factions[selectedFactionId].name}</p>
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
      <button onClick={() => setStep('race')}>Назад к выбору корпорации</button>
    </div> : <nav className="campaign-menu-actions" aria-label="Выбор кампании">
      <button className="primary" disabled={current === null} onClick={() => {
        setMapMode('continue')
        setStep('map')
      }}>
        Продолжить
        <small>{current === null ? 'Сохранённой кампании пока нет' : `${factions[save.selectedFactionId].name} · Уровень ${current.hero.level} · ${campaignMission?.completed === true ? 'Кампания пройдена' : `Глава ${campaignMission?.chapterNumber ?? 1} · Миссия ${campaignMission?.missionNumber ?? 1}`}`}</small>
      </button>
      <button onClick={() => setStep('race')}>Новая кампания<small>Начать с выбора корпорации</small></button>
      <button disabled>Арена<small>PvP · В разработке</small></button>
    </nav>}
  </section>
}
