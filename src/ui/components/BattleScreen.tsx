import { type BattleSession } from '../../integration/battleSessionTypes'
import { useBattleSnapshot } from '../hooks/useBattleSnapshot'
import { BattleControls } from './BattleControls'
import { BattleHud } from './BattleHud'
import { UnitInspector } from './UnitInspector'
import { GroupInspector } from './GroupInspector'
import { BattleLog } from './BattleLog'

type BattleScreenProps = { session: BattleSession }

export const BattleScreen = ({ session }: BattleScreenProps) => {
  const snapshot = useBattleSnapshot(session)
  const { paused, speed, debug, armySize, finished, winner, blue, red, selectedUnit, messages, armyBattle } = snapshot
  const playtest = armyBattle !== undefined && armyBattle.technical === false
  const status = finished ? (winner === 'blue' ? 'ПОБЕДА СИНИХ' : 'ПОБЕДА КРАСНЫХ') : paused ? 'ПАУЗА' : 'ИДЁТ СРАЖЕНИЕ'

  return <>
    <header>
      <div className="brand"><b>SHIELDWALL</b><small>{armyBattle === undefined ? 'BATTLE ENGINE · DIAGNOSTICS 0.6.0' : armyBattle.technical ? 'РУСЬ ПРОТИВ ОРДЫ · ТЕХНИЧЕСКИЙ СЦЕНАРИЙ' : 'РУСЬ ПРОТИВ ОРДЫ · ВНУТРЕННИЙ ПЛЕЙТЕСТ · НЕЙТРАЛЬНЫЕ БОНУСЫ'}</small></div>
      <div className="status"><i /><span id="status" role="status">{status}</span></div>
      <BattleControls session={session} paused={paused} speed={speed} debug={debug} armySize={armySize} armyMode={armyBattle !== undefined} playtest={playtest} finished={finished} elapsed={playtest && snapshot.elapsed > 0 ? 1 : 0} />
    </header>
    <div className="team-tag blue">{playtest ? 'РУСЬ' : 'СИНЯЯ АРМИЯ'} <b id="blue-count">{blue.alive}</b></div>
    <div className="team-tag red">{playtest ? 'МОНГОЛЬСКАЯ ОРДА' : 'КРАСНАЯ АРМИЯ'} <b id="red-count">{red.alive}</b></div>
    <aside>
      <BattleHud snapshot={snapshot} />
      {playtest && <section className="panel"><h3>{finished ? 'ИТОГ БОЯ' : 'СОБЫТИЯ БОЯ'}</h3>
        {finished && <p role="status">{winner === 'blue' ? 'Победа Руси' : 'Победа Орды'}. Результат сохранён в боевой паркх.</p>}
        <p>Отключённые машины: синие {blue.total - blue.alive}, красные {red.total - red.alive}</p>
        <p>Урон: {armyBattle.combat.damage.toFixed(1)} · Криты: {armyBattle.combat.critical}</p>
        <p>Ремонт: {armyBattle.combat.heals} · Отталкивания: {armyBattle.combat.pushes}</p>
        <small>Красный круг — урон, зелёный — ремонт, золотой — крит, синий — отталкивание.</small>
      </section>}
      <UnitInspector unit={selectedUnit} session={session} />
      <GroupInspector snapshot={snapshot} session={session} />
      <BattleLog messages={messages} />
      <section className="panel"><h3>ТАКТИЧЕСКАЯ СИСТЕМА</h3><ul>
        <li>Каждый модуль анализирует окружение раз в секунду.</li>
        <li>Внеочередная реакция на гибель цели и контакт.</li>
        <li>Гексы — внутренний слой навигации, бойцы двигаются свободно.</li>
        <li>Маршруты обходят занятые участки с мягким штрафом.</li>
        <li>Физика и движение работают независимо от тактического цикла.</li>
      </ul></section>
    </aside>
  </>
}
