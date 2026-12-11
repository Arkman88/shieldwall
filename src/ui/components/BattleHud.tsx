import { type BattleSnapshot } from '../../integration/battleSessionTypes'

type BattleHudProps = { snapshot: BattleSnapshot }

export const BattleHud = ({ snapshot: { blue, red, elapsed, speed, diagnostics } }: BattleHudProps) => (
  <section className="panel"><h3>СОСТОЯНИЕ БОЯ</h3>
    <div className="row"><span>Синяя боевой парк</span><b id="blue-health-label">{blue.alive} / {blue.total}</b></div>
    <div className="track"><i id="blue-health" style={{ width: `${blue.hp / Math.max(1, blue.maxHp) * 100}%` }} /></div>
    <div className="row"><span>HP синих</span><b>{Math.round(blue.hp)} / {blue.maxHp}</b></div>
    <div className="row"><span>Красная боевой парк</span><b id="red-health-label">{red.alive} / {red.total}</b></div>
    <div className="track"><i id="red-health" style={{ width: `${red.hp / Math.max(1, red.maxHp) * 100}%` }} /></div>
    <div className="row"><span>HP красных</span><b>{Math.round(red.hp)} / {red.maxHp}</b></div>
    <div className="row"><span>Всего живых</span><b id="total-count">{blue.alive + red.alive} / {blue.total + red.total}</b></div>
    <div className="stats">
      <div><small>Время боя</small><b id="time">{String(Math.floor(elapsed / 60)).padStart(2, '0')}:{String(Math.floor(elapsed % 60)).padStart(2, '0')}</b></div>
      <div><small>Тактический цикл</small><b>1 сек.</b></div>
      <div><small>Скорость</small><b id="speed-label">{speed}×</b></div>
    </div>
    <div className="row"><span>Интервал диагностики · атаки / ремонт</span><b>{diagnostics.attacks} / {diagnostics.heals}</b></div>
  </section>
)
