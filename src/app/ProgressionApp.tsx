import { getRecruitmentPool } from '../game/progression/getRecruitmentPool'
import { ArmyFormation } from './ArmyFormation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPlayerSave } from '../game/progression/createPlayerSave'
import { createProgressionGame, type ProgressionGame } from '../game/progression/createProgressionGame'
import { parsePlayerSave } from '../game/progression/parsePlayerSave'
import { serializePlayerSave } from '../game/progression/serializePlayerSave'
import { xpForLevel } from '../game/progression/xpForLevel'
import { type PrepareBattleInput } from '../game/battles/battleTypes'
import { type FactionId } from '../game/army/armyTypes'
import { factions } from '../data/factions/factions'
import { ProgressionBattle } from './ProgressionBattle'
import { resolveEffectiveStats } from '../game/army/resolveEffectiveStats'
import { resolveProgressionBase } from '../game/progression/resolveProgressionBase'
import { defaultSimulationConfig } from '../game/balance/defaultSimulationConfig'
import { unitClasses } from '../game/units/unitClasses'
import { type Kind } from '../game/units/unitKind'

const STORAGE_KEY = 'shieldwall:player:army-progression-v1'

export const ProgressionApp = () => {
  const lastSave = useRef('')
  const [game, setGame] = useState<ProgressionGame | null>(null)
  const [error, setError] = useState('')
  const [input, setInput] = useState<PrepareBattleInput | null>(null)
  const [tab, setTab] = useState('chests')
  const [, refresh] = useState(0)
  const onChange = useCallback(() => {
    if (game !== null) {
      try {
        const json = serializePlayerSave(game.save)

        if (lastSave.current !== json) {
          localStorage.setItem(STORAGE_KEY, json)
          lastSave.current = json
          refresh(value => value + 1)
        }
      } catch (cause) {
        setError(String(cause))
      }
    }
  }, [game])
  const command = (action: () => void): void => {
    try {
      action()
      setError('')
      onChange()
    } catch (cause) {
      setError(String(cause))
    }
  }
  const selectFaction = (factionId: FactionId): void => command(() => { game?.selectFaction(factionId) })

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      const save = stored === null ? createPlayerSave() : parsePlayerSave(stored)

      setGame(createProgressionGame({ save }))
    } catch (cause) {
      setError(`Сохранение не загружено и оставлено без изменений. ${String(cause)}`)
    }
  }, [])
  useEffect(() => {
    const timer = window.setInterval(onChange, 1000)

    return () => window.clearInterval(timer)
  }, [onChange])

  if (game !== null) {
    const { save } = game
    const current = save.factions[save.selectedFactionId]
    const army = save.profile.armies[`player:${save.selectedFactionId}`]
    const pendingChest = current?.chests.find(({ chosen }) => chosen === null)
    const units = army === undefined ? [] : Object.values(army.units)

    return <div className="campaign-app">
      <header className="campaign-header"><div><small>ХРОНИКИ ПОГРАНИЧЬЯ</small><h1>SHIELDWALL</h1></div><div><span className="playtest-label">Баланс: playtest</span><p>Армия помнит каждое сражение</p></div></header>
      {error.length > 0 && <p role="alert" className="campaign-error">{error}</p>}
      {current === null ? <section className="campaign-welcome"><h2>Под чьим знаменем вы выступите?</h2><p>Три первых сундука бесплатны. Выберите воинов и соберите свою армию.</p><div className="faction-choices">{Object.values(factions).map(({ id, name }) => <button key={id} onClick={() => selectFaction(id)}><b>{name}</b><span>Собственный состав и постоянный прогресс</span></button>)}</div><small>Фракционные бонусы не утверждены; действует нейтральная конфигурация.</small></section> : <>
        <section className="campaign-resources">
          <div><small>ЗНАМЯ</small><b>{factions[save.selectedFactionId].name}</b></div>
          <div><small>ГЕРОЙ · УРОВЕНЬ {current.hero.level}</small><b>{current.hero.xp} / {xpForLevel(current.hero.level)} опыта</b><progress value={current.hero.xp} max={xpForLevel(current.hero.level)} /></div>
          <div><small>КАЗНА</small><b>{current.wallet.gold} золота</b></div>
          <div><small>АРМИЯ</small><b>{units.filter(({ life }) => life === 'alive').length} / {units.length} воинов</b></div>
          <div><small>ПОХОД {current.campaign + 1}</small><b>Сражение {current.encounter + 1} / 3</b></div>
        </section>
        <div className="campaign-layout"><div>
          {input === null ? <section className="campaign-briefing"><small>СБОР ПОД ЗНАМЕНЕМ</small><h2>{units.length === 0 ? 'Ваша история начинается с первых воинов' : 'Войско ждёт приказа выступать'}</h2><p>Откройте сундуки. Все полученные воины участвуют в следующем бою. Перед первой попыткой и после поражения можно менять размещение групп.</p><button className="primary" disabled={units.filter(({ life }) => life === 'alive').length === 0} onClick={() => command(() => setInput(game.prepare()))}>Выступить</button></section> : <ProgressionBattle key={input.battleId} input={input} game={game} onChange={onChange} />}
          {input !== null && save.activeAttempt === null && <button className="primary campaign-next" onClick={() => command(() => setInput(game.prepare()))}>Следующее сражение</button>}
          <section className="campaign-history">{army?.formationEditable === false && save.activeAttempt === null && <button onClick={() => command(() => { game.endCampaignAttempt(); setInput(null); setTab('army') })}>Завершить поход и перестроить</button>}<h3>Летопись похода</h3>{current.battles.slice(-5).reverse().map(({ id, winner, reason }) => <p key={id}>{winner === 'blue' ? 'Победа' : 'Поражение'} · {reason === 'interrupted' ? 'Прерванная попытка; армия восстановлена' : reason === 'abandoned' ? 'Попытка завершена игроком' : 'Сражение завершено'}</p>)}{current.battles.length === 0 && <p>Первые победы ещё впереди.</p>}</section>
        </div><section className="campaign-development">
          <nav>{[['chests', 'Сундуки'], ['army', 'Армия'], ['hero', `Герой · ${current.hero.talentPoints}`]].map(([id, label]) => <button key={id} aria-pressed={tab === id} onClick={() => setTab(id!)}>{label}</button>)}</nav>
          {tab === 'chests' && <div><h2>Обоз</h2><p>Пополнение поступит в следующий бой. Сражение продолжается, пока вы выбираете награду.</p><button disabled={current.wallet.gold < game.chestPrice} onClick={() => command(game.buyChest)}>Купить сундук · {game.chestPrice} золота</button><p>Не открыто: {current.chests.filter(({ chosen }) => chosen === null).length}</p>
            {pendingChest !== undefined && <div className="reward-cards"><h3>Выберите одну награду</h3>{pendingChest.cards.map(card => <button key={card.id} className={`reward-card ${card.rarity}`} onClick={() => command(() => game.chooseCard(pendingChest.id, card.id))}><small>{card.rarity}</small><b>{factions[save.selectedFactionId].units[card.classId]!.name}</b><span>+{card.count} воинов</span></button>)}</div>}
            <details><summary>Вероятности и эволюции</summary><p>Шанс каждого класса в одной карточке нового сундука на текущем уровне героя. Предварительные значения для playtest.</p>{getRecruitmentPool({ factionId: save.selectedFactionId, level: current.hero.level }).map(({ definition: { id, name }, chance }) => <p key={id}>{name}: {(chance * 100).toFixed(1)}%</p>)}<p>Утверждённый каталог эволюций отсутствует в проекте. Эволюции не добавлены в пул.</p></details>
          </div>}
          {tab === 'hero' && <div><h2>Командующий</h2><p>Уровень {current.hero.level} · Очки талантов: {current.hero.talentPoints}</p><p>За каждый уровень вы получаете одно очко. Уровень сам по себе не усиливает воинов.</p><p>Дерево талантов будет разработано отдельно. Очки накапливаются и сохраняются.</p><h3>История развития</h3>{current.hero.levelHistory.map(({ level }) => <p key={level}>Получен уровень {level} · +1 очко</p>)}</div>}
          {tab === 'army' && <div><h2>Войско</h2><ArmyFormation game={game} command={command} /><p>Все приобретённые воины сохранены. Погибшие вернутся после поражения или завершения похода.</p>{units.map(unit => {
            const definition = factions[save.selectedFactionId].units[unit.classId]!
            const technical = defaultSimulationConfig.unitDefinitions[unitClasses[unit.classId].technicalKind as Kind]
            const stats = resolveEffectiveStats({ baseStats: resolveProgressionBase(definition), factionModifiers: factions[save.selectedFactionId].combatModifiers, individualModifiers: unit.individualModifiers, talentModifiers: army?.talentModifiers, technicalStats: { radius: technical.radius, vision: technical.vision } })

            return <details key={unit.id} className="campaign-unit"><summary>{definition.name} · {unit.admission === 'pending-next-battle' ? 'следующий бой' : unit.life === 'alive' ? 'в строю' : 'погиб'} · {definition.rarity}</summary><p>{unit.id}</p><p>Сила {stats.strength} · Ловкость {stats.agility} · Удача {stats.luck}</p><p>ОЗ {stats.hp} · Урон {stats.dmg} · Магия {stats.magicDmg} · Броня {stats.armor}</p><p>Блок {((stats.blockChance ?? 0) * 100).toFixed(0)}% · Снижение {((stats.blockReduction ?? 0) * 100).toFixed(0)}% · Отражение {((stats.reflectionChance ?? 0) * 100).toFixed(0)}%</p><p>Крит {((stats.critChance ?? 0) * 100).toFixed(0)}% + удача · Точность +{stats.accuracyBonus} · Уклонение +{stats.evasionBonus}</p></details>
          })}
          </div>}
          <div className="campaign-save"><small>Прогресс сохраняется автоматически. Прерванная попытка считается поражением; награды за уничтоженных врагов сохраняются.</small><button disabled={save.activeAttempt !== null} onClick={() => command(() => { setInput(null); game.selectFaction(save.selectedFactionId === 'rus' ? 'mongol-horde' : 'rus') })}>Сменить фракцию</button></div>
        </section></div>
      </>}
    </div>
  }
  return <div className="campaign-app"><h1>SHIELDWALL</h1><p role="alert">{error || 'Загрузка хроники…'}</p></div>
}
