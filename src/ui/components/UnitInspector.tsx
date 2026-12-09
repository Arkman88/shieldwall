import { type BattleSession, type UnitSnapshot } from '../../integration/battleSessionTypes'

type UnitInspectorProps = { unit: UnitSnapshot | null; session: BattleSession }

export const UnitInspector = ({ unit, session }: UnitInspectorProps) => (
  <section className="panel"><h3>ВЫБРАННЫЙ БОЕЦ</h3><div id="inspect" className="inspect">
    {unit === null ? 'Выбери бойца на поле' : <>
      <b>#{unit.id} · {unit.kind}</b><br />
      Команда: {unit.side === 'blue' ? 'синяя' : 'красная'}<br />
      Здоровье: {Math.round(unit.hp)} / {unit.maxHp}<br />
      Координаты: {unit.x.toFixed(2)}, {unit.z.toFixed(2)}<br />
      Цель: {unit.targetId ?? 'нет'}<br />
      Состояние: {unit.decision}<br />
      <button className="inline-button" onClick={() => session.selectGroup(unit.groupId)}>Группа: {unit.groupId}</button><br />
      Маршрут: {unit.routeRemaining} гексов<br />
      Видимые гексы: {unit.visibleHexes}<br />
      Следующее решение: {unit.nextThinkIn.toFixed(1)} сек.<br />
      Блокировка: {unit.blockReason || 'нет'} · Cooldown: {Math.max(0, unit.cooldown).toFixed(1)}
    </>}
  </div></section>
)
