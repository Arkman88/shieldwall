import { advanceCampaignBattle } from '../integration/advanceCampaignBattle'
import { type BattleResult } from '../game/battles/battleTypes'
import { CampaignMissionOverview } from './CampaignMissionOverview'
import { getCampaignMission } from '../game/campaigns/getCampaignMission'
import { BattleReportPanel } from './BattleReportPanel'
import { EncounterBriefing } from './EncounterBriefing'
import { getCampaignProgress } from '../game/campaigns/getCampaignProgress'
import { resolveEvolutionModifiers } from '../game/evolutions/resolveEvolutionModifiers'
import { resolveTalentModifiers } from '../game/talents/resolveTalentModifiers'
import { CampaignMenu } from './CampaignMenu'
import { TalentTree } from './TalentTree'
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
  const [screen, setScreen] = useState<'menu' | 'battle'>('menu')
  const [openCampaignMap, setOpenCampaignMap] = useState(false)
  const [tab, setTab] = useState('')
  const [unitPage, setUnitPage] = useState(0)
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
  const onBattleResult = useCallback((result: BattleResult): void => {
    if (game !== null) {
      try {
        const advance = advanceCampaignBattle({ game, result })

        if (advance.kind === 'next-battle') {
          setInput(advance.input)
        } else if (advance.kind === 'route-choice') {
          setInput(null)
        }
        setError('')
        onChange()
      } catch (cause) {
        setInput(null)
        setError(String(cause))
        onChange()
      }
    }
  }, [game, onChange])
  const startCampaign = (factionId: FactionId, campaignId: string): void => {
    try {
      const nextGame = createProgressionGame({ save: createPlayerSave() })
      let json: string

      nextGame.selectFaction(factionId)
      nextGame.selectCampaign(campaignId)
      json = serializePlayerSave(nextGame.save)
      localStorage.setItem(STORAGE_KEY, json)
      lastSave.current = json
      setInput(null)
      setTab('')
      setUnitPage(0)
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

  if (game !== null) {
    const { save } = game
    const current = save.factions[save.selectedFactionId]
    const army = save.profile.armies[`player:${save.selectedFactionId}`]
    const pendingChest = current?.chests.find(({ chosen }) => chosen === null)
    const units = army === undefined ? [] : Object.values(army.units)
    const campaignProgress = current === null ? null : getCampaignProgress(current)
    const campaignMission = current === null ? null : getCampaignMission(current)
    const completedBattle = input !== null && save.activeAttempt === null && lastBattle?.id === input.battleId

    return <div className="campaign-app">
      {screen === 'menu' && <header className="campaign-header"><div><small>КОРПОРАТИВНЫЕ ИИ · ЗЕМЛЯ ПОСЛЕ ЛЮДЕЙ</small><h1>SHIELDWALL</h1></div><span className="playtest-label">Баланс: playtest</span></header>}
      {error.length > 0 && <p role="alert" className="campaign-error">{error}</p>}
      {screen === 'menu' && <CampaignMenu openMap={openCampaignMap} game={game} onStart={startCampaign} onContinue={() => setScreen('battle')} />}
      {current !== null && <div className="campaign-game" hidden={screen !== 'battle'}>
        <button className="campaign-menu-button" onClick={() => { setTab(''); setOpenCampaignMap(false); setScreen('menu') }}>Главное меню</button>
        <div className="campaign-banner"><small>КОРПОРАЦИЯ</small><b>{factions[save.selectedFactionId].name}</b><small>Роботизированные ассеты в производстве · временно показаны прежние модели</small></div>
        <button className="campaign-progress" onClick={() => setTab('history')} aria-label={`Глава ${campaignMission?.chapterNumber ?? 1}. Миссия ${campaignMission?.missionNumber ?? 1}. Пройдено волн: ${campaignProgress?.completed ?? 0} из ${campaignProgress?.total ?? 0}. Открыть журнал операций`}>
          <small>{campaignMission?.chapter === undefined ? `ОПЕРАЦИЯ ${current.campaign + 1}` : `ГЛАВА ${campaignMission.chapterNumber}/${current.campaignDefinition.chapters?.length ?? 1} · МИССИЯ ${campaignMission.missionNumber}/${campaignMission.chapter.missions.length}`}</small>
          <small>{campaignMission?.completed === true ? 'КАМПАНИЯ ПРОЙДЕНА' : `ВОЛНА ${Math.min((campaignProgress?.completed ?? 0) + 1, campaignProgress?.total ?? 1)} / ${campaignProgress?.total ?? 0}`}</small>
          {(campaignProgress?.total ?? 0) > 8 ? <progress className="campaign-progress-meter" aria-label="Пройдено волн миссии" value={campaignProgress?.completed ?? 0} max={campaignProgress?.total ?? 20} /> : <span className="campaign-progress-dots" aria-hidden="true">{Array.from({ length: campaignProgress?.total ?? 0 }, (_, index) => <span key={index} className={index < (campaignProgress?.completed ?? 0) ? 'completed' : ''} />)}</span>}
        </button>
        <div className="campaign-layout"><div className="campaign-stage">
          {completedBattle && lastBattle !== undefined ? <BattleReportPanel report={lastBattle.report} encounterName={lastBattle.encounterName} winner={lastBattle.winner} reason={lastBattle.reason} milestone={lastBattle.milestone} continueLabel={lastBattle.missionCompleted === true ? 'На карту кампании' : undefined} onContinue={() => {
              setInput(null)
              if (lastBattle.missionCompleted === true) {
                setTab('')
                setOpenCampaignMap(true)
                setScreen('menu')
              }
            }} />
            : input === null && campaignMission?.completed === true ? <section className="campaign-briefing campaign-victory" aria-label="Кампания завершена">
              <small>{current.campaignDefinition.name}</small><h2>Кампания завершена</h2>
              <p>{campaignMission.chapter?.objective ?? 'Все миссии завершены.'}</p>
              <p>Пройдено миссий: {current.completedMissionIds?.length ?? current.campaign}. Боевой парк, протоколы и награды сохранены.</p>
              <button className="primary campaign-start" onClick={() => setScreen('menu')}>Главное меню</button>
            </section> : input === null ? <section className="campaign-briefing">
              <small>{current.campaignDefinition.name} · {campaignMission?.chapter?.name ?? 'Подготовка к сражению'}</small>
              <CampaignMissionOverview progress={current} />
              {(current.pendingEncounterIds?.length ?? 0) > 0 ? <div className="encounter-route-choices"><h2>Выберите путь</h2><p>Выберите следующую волну. Оба пути ведут к боссу миссии.</p>
                {current.pendingEncounterIds?.map(id => {
                  const encounter = current.campaignDefinition.encounters.find(encounter => encounter.id === id)

                  return encounter === undefined ? null : <div key={id}><EncounterBriefing playerFactionId={save.selectedFactionId} campaign={current.campaign} encounter={encounter} /><button onClick={() => command(() => { game.chooseEncounter(id); setInput(game.prepare()) })}>Выбрать этот путь</button></div>
                })}
              </div> : <>
                {current.campaignDefinition.encounters[current.encounter] !== undefined && <EncounterBriefing playerFactionId={save.selectedFactionId} campaign={current.campaign} encounter={current.campaignDefinition.encounters[current.encounter]!} />}
                <p>{units.length === 0 ? 'Откройте стартовые контейнеры, чтобы собрать боевой парк.' : current.campaignDefinition.allowReformation === true ? 'Перед стартом можно пополнить боевой парк и изменить построение. Дальше волны идут автоматически.' : 'Перед первой попыткой и после поражения можно менять построение.'}</p>
                <button className="primary campaign-start" disabled={units.filter(({ life }) => life === 'alive').length === 0} onClick={() => command(() => setInput(game.prepare()))}>Старт</button>
              </>}
            </section> : <ProgressionBattle key={input.battleId} input={input} game={game} onChange={onChange} onResult={onBattleResult} active={screen === 'battle'} />}
        </div></div>
        <nav className="campaign-dock" aria-label="Управление операцией">
          <button className="talent-progress-button" onClick={() => setTab('hero')}>
            <progress aria-label="Опыт до следующего уровня ИИ" value={current.hero.xp} max={xpForLevel(current.hero.level, current.xpCurve)} />
            <span>Протоколы <b>{current.hero.talentPoints}</b></span>
            <small>Ур. {current.hero.level} · {current.hero.xp} / {xpForLevel(current.hero.level, current.xpCurve)} опыта</small>
          </button>
          <button className="primary chest-progress-button" onClick={() => setTab('chests')}>
            <progress aria-label="Ресурс до следующего контейнера" value={current.wallet.gold} max={game.chestThreshold} />
            <span>Контейнеры <b>{current.chests.filter(({ chosen }) => chosen === null).length}</b></span>
            <small>{current.wallet.gold} / {game.chestThreshold} ресурса</small>
          </button>
          <button onClick={() => setTab('army')}>Боевой парк<small>Состав и построение</small></button>
        </nav>
        {tab === 'hero' && <TalentTree game={game} command={command} onClose={() => setTab('')} />}
        {tab.length > 0 && tab !== 'hero' && <section className="campaign-development" role="dialog" aria-modal="true" aria-label="Управление боевым парком">
          <div className="campaign-panel-header"><h2>{tab === 'chests' ? 'Производство и поставки' : tab === 'army' ? 'Ваш боевой парк' : 'Журнал операций'}</h2><button onClick={() => setTab('')}>Закрыть ×</button></div>
          {tab === 'chests' && <div><h2>Поставки</h2><p>Пополнение поступит в следующий бой. Сражение продолжается, пока вы выбираете награду.</p><p>Не открыто: {current.chests.filter(({ chosen }) => chosen === null).length}</p>
            {pendingChest === undefined && <p>Следующий контейнер появится автоматически при накоплении ресурса.</p>}
            {pendingChest !== undefined && <div className="reward-cards"><h3>Выберите одну награду</h3>{pendingChest.cards.map(card => <button key={card.id} className={`reward-card ${card.rarity}`} onClick={() => command(() => game.chooseCard(pendingChest.id, card.id))}><small>{card.rarity}</small><b>{factions[save.selectedFactionId].units[card.classId]!.name}</b><span>+{card.count} машин</span></button>)}</div>}
          </div>}
          {tab === 'army' && <div className="army-content"><nav>{([['formation', 'Построение'], ['roster', 'Машины']] as const).map(([id, label]) => <button key={id} aria-pressed={armyTab === id} onClick={() => setArmyTab(id)}>{label}</button>)}</nav>{armyTab === 'formation' && <ArmyFormation game={game} command={command} />}{armyTab === 'roster' && <><p>Отключённые машины вернутся после поражения или завершения операции.</p><div className="army-roster">{units.slice(unitPage * 4, unitPage * 4 + 4).map(unit => {
            const definition = factions[save.selectedFactionId].units[unit.classId]!
            const technical = defaultSimulationConfig.unitDefinitions[unitClasses[unit.classId].technicalKind as Kind]
            const stats = resolveEffectiveStats({ baseStats: resolveProgressionBase(definition), factionModifiers: factions[save.selectedFactionId].combatModifiers, individualModifiers: unit.individualModifiers, evolutionModifiers: resolveEvolutionModifiers(unit), talentModifiers: [...(army?.talentModifiers ?? []), ...resolveTalentModifiers({ learnedIds: current.talents, classId: unit.classId })], technicalStats: { radius: technical.radius, vision: technical.vision } })

            return <section key={unit.id} className="campaign-unit"><h3>{definition.name} · {unit.admission === 'pending-next-battle' ? 'следующий бой' : unit.life === 'alive' ? 'в строю' : 'отключён'} · {definition.rarity}</h3><p>{definition.description}</p><p>Сила {stats.strength} · Ловкость {stats.agility} · Удача {stats.luck}</p><p>Корпус {stats.hp} · Урон {stats.dmg} · Энергия {stats.magicDmg} · Броня {stats.armor}</p><p>Блок {((stats.blockChance ?? 0) * 100).toFixed(0)}% · Снижение {((stats.blockReduction ?? 0) * 100).toFixed(0)}% · Отражение {((stats.reflectionChance ?? 0) * 100).toFixed(0)}%</p><p>Крит {((stats.critChance ?? 0) * 100).toFixed(0)}% + удача · Точность +{stats.accuracyBonus} · Уклонение +{stats.evasionBonus}</p></section>
          })}</div><div className="page-controls"><button disabled={unitPage === 0} onClick={() => setUnitPage(value => value - 1)}>←</button><span>{unitPage + 1} / {Math.max(1, Math.ceil(units.length / 4))}</span><button disabled={(unitPage + 1) * 4 >= units.length} onClick={() => setUnitPage(value => value + 1)}>→</button></div></>}
          </div>}
          {tab === 'history' && <>          <section className="campaign-history">{army?.formationEditable === false && save.activeAttempt === null && <button onClick={() => command(() => { game.endCampaignAttempt(); setInput(null); setTab('army') })}>Завершить операцию и перестроить</button>}<h3>Журнал операций</h3>{current.battles.slice(-5).reverse().map(({ id, winner, reason, report, encounterName, milestone }) => <details key={id}><summary>{winner === 'blue' ? 'Победа' : 'Поражение'} · {encounterName ?? 'Сражение'}</summary><BattleReportPanel report={report} encounterName={encounterName} winner={winner} reason={reason} milestone={milestone} /></details>)}{current.battles.length === 0 && <p>Первые победы ещё впереди.</p>}</section><div className="campaign-save"><small>Прогресс сохраняется автоматически. Прерванная попытка считается поражением; награды за уничтоженных врагов сохраняются.</small></div></>}
        </section>}
      </div>}
    </div>
  }
  return <div className="campaign-app"><h1>SHIELDWALL</h1><p role="alert">{error || 'Загрузка журнала операций…'}</p></div>
}
