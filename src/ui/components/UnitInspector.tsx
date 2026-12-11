import { type BattleSession, type UnitSnapshot } from '../../integration/battleSessionTypes'

type UnitInspectorProps = { unit: UnitSnapshot | null; session: BattleSession }

export const UnitInspector = ({ unit, session }: UnitInspectorProps) => (
  <section className="panel"><h3>ВЫБРАННЫЙ МОДУЛЬ</h3><div id="inspect" className="inspect">
    {unit === null ? 'Выбери машину на поле' : <>
      <b>#{unit.id} · {unit.className ?? unit.kind}</b>
      {unit.faction !== undefined && <p>{unit.faction} · {unit.persistentId}</p>}<br />
      Команда: {unit.side === 'blue' ? 'синяя' : 'красная'}<br />
      Целостность корпуса: {Math.round(unit.hp)} / {unit.maxHp}<br />
      {unit.stats !== undefined && <dl className="unit-stats">
        {unit.stats.strength !== undefined && <><dt>Сила / ловкость / удача</dt><dd>{unit.stats.strength} / {unit.stats.agility} / {unit.stats.luck}</dd>
          <dt>Точность / попадание</dt><dd>+{unit.stats.accuracyBonus} / +{unit.stats.hitChanceBonus}</dd>
          <dt>Уклонение</dt><dd>{((unit.stats.evasionChance ?? 0) * 100).toFixed(0)}% + {((unit.stats.evasionBonus ?? 0) * 100).toFixed(0)}%</dd>
          <dt>Блок / снижение</dt><dd>{((unit.stats.blockChance ?? 0) * 100).toFixed(0)}% / {((unit.stats.blockReduction ?? 0) * 100).toFixed(0)}%</dd>
          <dt>Отражение / доля</dt><dd>{((unit.stats.reflectionChance ?? 0) * 100).toFixed(0)}% / {((unit.stats.reflectionRatio ?? 0) * 100).toFixed(0)}%</dd></>}
        <dt>Физ. / энерг. урон</dt><dd>{unit.stats.dmg} / {unit.stats.magicDmg ?? 0}</dd>
        <dt>Броня / энерг. защита</dt><dd>{unit.stats.armor ?? 0} / {unit.stats.magicResistance ?? 0}</dd>
        <dt>Пробивание физ. / энерг.</dt><dd>{unit.stats.armorPenetration ?? 0} / {unit.stats.magicPenetration ?? 0}</dd>
        <dt>Атак в секунду</dt><dd>{(1 / unit.stats.rate).toFixed(2)}</dd>
        <dt>Дальность / скорость</dt><dd>{unit.stats.range} м / {unit.stats.speed} м/с</dd>
        <dt>Крит / множитель</dt><dd>{((unit.stats.critChance ?? 0) * 100).toFixed(0)}% / {unit.stats.critMultiplier ?? 1}</dd>
        <dt>Ремонт / дальность</dt><dd>{unit.stats.heal ?? 0} / {unit.stats.healRange ?? 0} м</dd>
        <dt>Радиус / обзор</dt><dd>{unit.stats.radius} / {unit.stats.vision}</dd>
        <dt>Сопротивление толчку</dt><dd>{unit.stats.pushResistance ?? 0}</dd>
      </dl>}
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
