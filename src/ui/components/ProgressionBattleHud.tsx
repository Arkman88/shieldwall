import { type BattleSession, type BattleSpeed } from '../../integration/battleSessionTypes'
import { BattleSpeedButton } from './BattleSpeedButton'
import { BossHealthBar } from './BossHealthBar'
import { useBattleSnapshot } from '../hooks/useBattleSnapshot'

type ProgressionBattleHudProps = { session: BattleSession; onSpeedChange: (speed: BattleSpeed) => void }

export const ProgressionBattleHud = ({ session, onSpeedChange }: ProgressionBattleHudProps) => {
  const snapshot = useBattleSnapshot(session)

  return <>
    {snapshot.boss !== undefined && <BossHealthBar boss={snapshot.boss} />}
    <div className="campaign-battle-hud">
      <div className="campaign-battle-controls">
        <b role="status">{snapshot.travel === 'waiting' ? 'Победа · Продвигаемся дальше' : snapshot.travel === 'moving' ? 'Переход к следующему участку' : snapshot.finished ? snapshot.winner === 'blue' ? 'Победа' : 'Поражение — боевой парк восстановлен' : snapshot.paused ? 'Подразделения готовы' : 'Идёт сражение'}</b>
        <button disabled={snapshot.finished || snapshot.travel !== undefined} onClick={snapshot.paused ? session.resume : session.pause}>{snapshot.paused ? 'Старт' : 'Пауза'}</button>
        <BattleSpeedButton speed={snapshot.speed} disabled={snapshot.finished || snapshot.travel !== undefined} onChange={onSpeedChange} />
      </div>
      <div className="battle-score"><span>Ваш боевой парк <b>{snapshot.blue.alive} / {snapshot.blue.total}</b></span><span>Противник <b>{snapshot.red.alive} / {snapshot.red.total}</b></span><span>{Math.floor(snapshot.elapsed / 60)}:{String(Math.floor(snapshot.elapsed % 60)).padStart(2, '0')}</span></div>
      {snapshot.selectedUnit !== null && <div className="battle-selection">{snapshot.selectedUnit.className ?? snapshot.selectedUnit.kind} · Корпус {Math.round(snapshot.selectedUnit.hp)} / {snapshot.selectedUnit.maxHp} · {snapshot.selectedUnit.decision}</div>}
    </div>
  </>
}
