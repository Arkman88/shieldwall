import { memo } from 'react'
import { type BattleSession, type BattleSpeed } from '../../integration/battleSessionTypes'

type BattleControlsProps = {
  session: BattleSession
  paused: boolean
  speed: BattleSpeed
  debug: boolean
  armySize: number
  armyMode?: boolean
  playtest?: boolean
  finished?: boolean
  elapsed?: number
}

export const BattleControls = memo(({ session, paused, speed, debug, armySize, armyMode = false, playtest = false, finished = false, elapsed = 0 }: BattleControlsProps) => (
  <div className="toolbar">
    {armyMode === false && <label>Подразделения <select id="army-size" value={armySize} onChange={({ currentTarget: { value } }) => session.reset({ armySize: Number(value) })}>
      <option value="20">20 × 20</option><option value="50">50 × 50</option><option value="100">100 × 100</option>
    </select></label>}
    {playtest === false && <label>Скорость <select id="sim-speed" value={speed} onChange={({ currentTarget: { value } }) => {
      const nextSpeed = Number(value)

      if (nextSpeed === 1 || nextSpeed === 2 || nextSpeed === 4) {
        session.setSpeed(nextSpeed)
      }
    }}><option value="1">1×</option><option value="2">2×</option><option value="4">4×</option></select></label>}
    <label className="check"><input id="debug" type="checkbox" checked={debug} onChange={({ currentTarget: { checked } }) => session.setDebug(checked)} /> Диагностика</label>
    <button id="pause" disabled={playtest && finished} onClick={paused ? session.resume : session.pause}>{paused ? playtest && elapsed === 0 ? 'Начать бой' : 'Продолжить' : 'Пауза'}</button>
    <button id="export-log" onClick={session.exportDiagnostics}>Скачать лог</button>
    {playtest && <button id="abandon" disabled={finished} onClick={session.abandonArmyBattle}>Завершить попытку</button>}
    {playtest ? <button id="next-battle" className="primary" disabled={finished === false} onClick={() => session.nextArmyBattle?.(`battle-${crypto.randomUUID()}`)}>Следующий бой</button> : <button id="reset" className="primary" onClick={() => session.reset()}>Новый бой</button>}
  </div>
))
