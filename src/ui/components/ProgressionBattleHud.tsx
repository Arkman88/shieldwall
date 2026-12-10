import { type BattleSession } from '../../integration/battleSessionTypes'
import { useBattleSnapshot } from '../hooks/useBattleSnapshot'
import { BattleHud } from './BattleHud'
import { UnitInspector } from './UnitInspector'
import { BattleLog } from './BattleLog'

type ProgressionBattleHudProps = { session: BattleSession }

export const ProgressionBattleHud = ({ session }: ProgressionBattleHudProps) => {
  const snapshot = useBattleSnapshot(session)

  return <div className="campaign-battle-hud">
    <div className="campaign-battle-controls">
      <b role="status">{snapshot.finished ? snapshot.winner === 'blue' ? 'Победа' : 'Поражение — армия восстановлена' : snapshot.paused ? 'Армии готовы' : 'Идёт сражение'}</b>
      <button disabled={snapshot.finished} onClick={snapshot.paused ? session.resume : session.pause}>{snapshot.paused ? 'Начать / продолжить' : 'Пауза'}</button>
      <button disabled={snapshot.finished} onClick={session.abandonArmyBattle}>Завершить попытку</button>
    </div>
    <BattleHud snapshot={snapshot} />
    <UnitInspector unit={snapshot.selectedUnit} session={session} />
    <small>Серебристый — уклонение · Песочный — блок · Фиолетовый — отражение · Золотой — крит · Зелёный — лечение</small>
    <BattleLog messages={snapshot.messages} />
  </div>
}
