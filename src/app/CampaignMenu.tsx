import { useState } from 'react'
import { factions } from '../data/factions/factions'
import { type FactionId } from '../game/army/armyTypes'
import { type ProgressionGame } from '../game/progression/createProgressionGame'

type CampaignMenuProps = {
  game: ProgressionGame
  onStart: (factionId: FactionId) => void
  onContinue: () => void
}

export const CampaignMenu = ({ game, onStart, onContinue }: CampaignMenuProps) => {
  const [choosingRace, setChoosingRace] = useState(false)
  const { save } = game
  const current = save.factions[save.selectedFactionId]

  return <section className="campaign-menu" aria-label="Главное меню">
    <div className="campaign-menu-intro">
      <small>СОЗДАВАЙ РАЗВИВАЙ ВОРУЙ УБИВАЙ</small>
      <h2>Соберите войско.<br />Напишите свою историю.</h2>
      <p>От первых воинов до победного похода.</p>
    </div>
    {choosingRace ? <div className="campaign-race-selection">
      <h2>Выберите расу</h2>
      <p>Три стартовых сундука помогут собрать первое войско.</p>
      {current !== null && <p>Новая кампания заменит текущее сохранение.</p>}
      <div className="faction-choices">
        {(Object.keys(factions) as FactionId[]).map(id => <button key={id} onClick={() => onStart(id)}>
          <b>{factions[id].name}</b>
          <span>Начать кампанию →</span>
        </button>)}
      </div>
      <button onClick={() => setChoosingRace(false)}>Назад</button>
    </div> : <nav className="campaign-menu-actions" aria-label="Выбор кампании">
      <button className="primary" disabled={current === null} onClick={onContinue}>
        Продолжить
        <small>{current === null ? 'Сохранённой кампании пока нет' : `${factions[save.selectedFactionId].name} · Уровень ${current.hero.level} · Поход ${current.campaign + 1}`}</small>
      </button>
      <button onClick={() => setChoosingRace(true)}>Новая кампания<small>Начать с выбора расы</small></button>
      <button disabled>Арена<small>PvP · В разработке</small></button>
    </nav>}
  </section>
}
