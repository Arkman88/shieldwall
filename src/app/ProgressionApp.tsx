import { resolveEvolutionModifiers } from '../game/evolutions/resolveEvolutionModifiers'
import { resolveTalentModifiers } from '../game/talents/resolveTalentModifiers'
import { BattleSpeedButton } from '../ui/components/BattleSpeedButton'
import { CampaignMenu } from './CampaignMenu'
import { TalentTree } from './TalentTree'
import { getRecruitmentPool } from '../game/progression/getRecruitmentPool'
import { ArmyFormation } from './ArmyFormation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPlayerSave } from '../game/progression/createPlayerSave'
import { createProgressionGame, type ProgressionGame } from '../game/progression/createProgressionGame'
import { parsePlayerSave } from '../game/progression/parsePlayerSave'
import { serializePlayerSave } from '../game/progression/serializePlayerSave'
import { progressionConfig } from '../game/progression/progressionConfig'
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
  const [screen, setScreen] = useState<'menu' | 'battle'>('menu')
  const [tab, setTab] = useState('')
  const [unitPage, setUnitPage] = useState(0)
  const [poolPage, setPoolPage] = useState(0)
  const [armyTab, setArmyTab] = useState('formation')
  const lastBattle = game?.save.factions[game.save.selectedFactionId]?.battles.at(-1)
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
  const startCampaign = (factionId: FactionId): void => {
    try {
      const nextGame = createProgressionGame({ save: createPlayerSave() })
      let json: string

      nextGame.selectFaction(factionId)
      json = serializePlayerSave(nextGame.save)
      localStorage.setItem(STORAGE_KEY, json)
      lastSave.current = json
      setInput(null)
      setTab('')
      setUnitPage(0)
      setPoolPage(0)
      setArmyTab('formation')
      setGame(nextGame)
      setScreen('battle')
      setError('')
    } catch (cause) {
      setError(String(cause))
    }
  }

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
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        setTab('')
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
  useEffect(() => {
    const timer = window.setInterval(onChange, 1000)

    return () => window.clearInterval(timer)
  }, [onChange])

  useEffect(() => {
    if (game !== null && screen === 'battle' && input !== null && lastBattle?.id === input.battleId && lastBattle.reason === 'elimination' && game.save.activeAttempt === null) {
      try {
        setInput(game.prepare())
        setError('')
        onChange()
      } catch (cause) {
        setInput(null)
        setError(String(cause))
      }
    }
  }, [game, screen, input, lastBattle, onChange])

  if (game !== null) {
    const { save } = game
    const current = save.factions[save.selectedFactionId]
    const army = save.profile.armies[`player:${save.selectedFactionId}`]
    const pendingChest = current?.chests.find(({ chosen }) => chosen === null)
    const units = army === undefined ? [] : Object.values(army.units)

    return <div className="campaign-app">
      {screen === 'menu' && <header className="campaign-header"><div><small>СОЗДАВАЙ РАЗВИВАЙ ВОРУЙ УБИВАЙ</small><h1>SHIELDWALL</h1></div><span className="playtest-label">Баланс: playtest</span></header>}
      {error.length > 0 && <p role="alert" className="campaign-error">{error}</p>}
      {screen === 'menu' && <CampaignMenu game={game} onStart={startCampaign} onContinue={() => setScreen('battle')} />}
      {current !== null && <div className="campaign-game" hidden={screen !== 'battle'}>
        <button className="campaign-menu-button" onClick={() => { setTab(''); setScreen('menu') }}>Главное меню</button>
        {input === null && <div className="campaign-ready-controls">
          <button className="primary" disabled={units.filter(({ life }) => life === 'alive').length === 0} onClick={() => command(() => setInput(game.prepare()))}>Старт</button>
          <label>Кампания
            <select aria-label="Кампания" value={current.campaignDefinition.id} disabled={army?.formationEditable === false} onChange={event => command(() => game.selectCampaign(event.target.value))}>
              {Object.values(game.campaigns).map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>
          <BattleSpeedButton speed={current.hero.simulationSpeed} onChange={speed => command(() => game.setSimulationSpeed(speed))} />
        </div>}
        <div className="campaign-banner"><small>ЗНАМЯ</small><b>{factions[save.selectedFactionId].name}</b></div>
        <button className="campaign-progress" onClick={() => setTab('history')} aria-label={`Поход ${current.campaign + 1}. Пройдено сражений: ${current.encounter} из ${current.campaignDefinition.encounters.length}. Открыть летопись`}>
          <small>ПОХОД {current.campaign + 1}</small>
          <span className="campaign-progress-dots" aria-hidden="true">{Array.from({ length: current.campaignDefinition.encounters.length }, (_, index) => <span key={index} className={index < current.encounter ? 'completed' : ''} />)}</span>
        </button>
        <div className="campaign-layout"><div className="campaign-stage">
          {input === null ? <section className="campaign-briefing"><small>{current.campaignDefinition.name} · {current.campaignDefinition.encounters[current.encounter]?.name}</small><h2>{units.length === 0 ? 'Ваша история начинается с первых воинов' : 'Войско ждёт приказа выступать'}</h2><p>Откройте сундуки. Все полученные воины участвуют в следующем бою. Перед первой попыткой и после поражения можно менять размещение групп.</p></section> : <ProgressionBattle key={input.battleId} input={input} game={game} onChange={onChange} active={screen === 'battle'} />}
          {input !== null && save.activeAttempt === null && lastBattle?.reason === 'abandoned' && <button className="primary campaign-next" onClick={() => setInput(null)}>К построению</button>}
        </div></div>
        <nav className="campaign-dock" aria-label="Управление походом">
          <button className="talent-progress-button" onClick={() => setTab('hero')}>
            <progress aria-label="Опыт до следующего уровня героя" value={current.hero.xp} max={xpForLevel(current.hero.level, current.xpCurve)} />
            <span>Таланты <b>{current.hero.talentPoints}</b></span>
            <small>Ур. {current.hero.level} · {current.hero.xp} / {xpForLevel(current.hero.level, current.xpCurve)} опыта</small>
          </button>
          <button className="primary" onClick={() => setTab('chests')}>Сундуки <b>{current.chests.filter(({ chosen }) => chosen === null).length}</b><small>Золото: {current.wallet.gold} · Цена: {game.chestPrice}</small></button>
          <button onClick={() => setTab('army')}>Армия<small>Состав и построение</small></button>
        </nav>
        {tab === 'hero' && <TalentTree game={game} command={command} onClose={() => setTab('')} />}
        {tab.length > 0 && tab !== 'hero' && <section className="campaign-development" role="dialog" aria-modal="true" aria-label="Управление армией">
          <div className="campaign-panel-header"><h2>{tab === 'chests' ? 'Обоз и пополнение' : tab === 'army' ? 'Ваша армия' : tab === 'chances' ? 'Вероятности наград' : 'Летопись похода'}</h2><button onClick={() => setTab('')}>Закрыть ×</button></div>
          {tab === 'chests' && <div><h2>Обоз</h2><p>Пополнение поступит в следующий бой. Сражение продолжается, пока вы выбираете награду.</p><button disabled={current.wallet.gold < game.chestPrice} onClick={() => command(game.buyChest)}>Купить сундук · {game.chestPrice} золота</button><p>Не открыто: {current.chests.filter(({ chosen }) => chosen === null).length}</p>
            {pendingChest !== undefined && <div className="reward-cards"><h3>Выберите одну награду</h3>{pendingChest.cards.map(card => <button key={card.id} className={`reward-card ${card.rarity}`} onClick={() => command(() => game.chooseCard(pendingChest.id, card.id))}><small>{card.rarity}</small><b>{factions[save.selectedFactionId].units[card.classId]!.name}</b><span>+{card.count} воинов</span></button>)}</div>}
            <button onClick={() => setTab('chances')}>Вероятности наград</button>
          </div>}
          {tab === 'chances' && <div><p>Шанс класса в одной карточке на текущем уровне героя. Предварительный баланс.</p><div className="pool-grid">{getRecruitmentPool({ factionId: save.selectedFactionId, level: current.hero.level }).slice(poolPage * 8, poolPage * 8 + 8).map(({ definition: { id, name }, chance }) => <p key={id}>{name}: {(chance * 100).toFixed(1)}%</p>)}</div><div className="page-controls"><button disabled={poolPage === 0} onClick={() => setPoolPage(value => value - 1)}>←</button><span>{poolPage + 1}</span><button disabled={(poolPage + 1) * 8 >= getRecruitmentPool({ factionId: save.selectedFactionId, level: current.hero.level }).length} onClick={() => setPoolPage(value => value + 1)}>→</button></div><p>Эволюции пока не добавлены в пул.</p><button onClick={() => setTab('chests')}>Назад к сундукам</button></div>}
          {tab === 'army' && <div className="army-content"><nav>{([['formation', 'Построение'], ['roster', 'Воины']] as const).map(([id, label]) => <button key={id} aria-pressed={armyTab === id} onClick={() => setArmyTab(id)}>{label}</button>)}</nav>{armyTab === 'formation' && <ArmyFormation game={game} command={command} />}{armyTab === 'roster' && <><p>Погибшие вернутся после поражения или завершения похода.</p><div className="army-roster">{units.slice(unitPage * 4, unitPage * 4 + 4).map(unit => {
            const definition = factions[save.selectedFactionId].units[unit.classId]!
            const technical = defaultSimulationConfig.unitDefinitions[unitClasses[unit.classId].technicalKind as Kind]
            const stats = resolveEffectiveStats({ baseStats: resolveProgressionBase(definition), factionModifiers: factions[save.selectedFactionId].combatModifiers, individualModifiers: unit.individualModifiers, evolutionModifiers: resolveEvolutionModifiers(unit), talentModifiers: [...(army?.talentModifiers ?? []), ...resolveTalentModifiers({ learnedIds: current.talents, classId: unit.classId })], technicalStats: { radius: technical.radius, vision: technical.vision } })

            return <section key={unit.id} className="campaign-unit"><h3>{definition.name} · {unit.admission === 'pending-next-battle' ? 'следующий бой' : unit.life === 'alive' ? 'в строю' : 'погиб'} · {definition.rarity}</h3><p>Сила {stats.strength} · Ловкость {stats.agility} · Удача {stats.luck}</p><p>ОЗ {stats.hp} · Урон {stats.dmg} · Магия {stats.magicDmg} · Броня {stats.armor}</p><p>Блок {((stats.blockChance ?? 0) * 100).toFixed(0)}% · Снижение {((stats.blockReduction ?? 0) * 100).toFixed(0)}% · Отражение {((stats.reflectionChance ?? 0) * 100).toFixed(0)}%</p><p>Крит {((stats.critChance ?? 0) * 100).toFixed(0)}% + удача · Точность +{stats.accuracyBonus} · Уклонение +{stats.evasionBonus}</p></section>
          })}</div><div className="page-controls"><button disabled={unitPage === 0} onClick={() => setUnitPage(value => value - 1)}>←</button><span>{unitPage + 1} / {Math.max(1, Math.ceil(units.length / 4))}</span><button disabled={(unitPage + 1) * 4 >= units.length} onClick={() => setUnitPage(value => value + 1)}>→</button></div></>}
          </div>}
          {tab === 'history' && <>          <section className="campaign-history">{army?.formationEditable === false && save.activeAttempt === null && <button onClick={() => command(() => { game.endCampaignAttempt(); setInput(null); setTab('army') })}>Завершить поход и перестроить</button>}<h3>Летопись похода</h3>{current.battles.slice(-5).reverse().map(({ id, winner, reason }) => <p key={id}>{winner === 'blue' ? 'Победа' : 'Поражение'} · {reason === 'interrupted' ? 'Прерванная попытка; армия восстановлена' : reason === 'abandoned' ? 'Попытка завершена игроком' : 'Сражение завершено'}</p>)}{current.battles.length === 0 && <p>Первые победы ещё впереди.</p>}</section><div className="campaign-save"><small>Прогресс сохраняется автоматически. Прерванная попытка считается поражением; награды за уничтоженных врагов сохраняются.</small></div></>}
        </section>}
      </div>}
    </div>
  }
  return <div className="campaign-app"><h1>SHIELDWALL</h1><p role="alert">{error || 'Загрузка хроники…'}</p></div>
}
