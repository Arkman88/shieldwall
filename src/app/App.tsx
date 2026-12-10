import { ProgressionApp } from './ProgressionApp'
import { createArmyV1Scenario } from '../integration/createArmyV1Scenario'
import { createArmyTechnicalScenario } from '../integration/createArmyTechnicalScenario'
import { useEffect, useRef, useState } from 'react'
import { createBattleSession } from '../integration/createBattleSession'
import { type BattleSession } from '../integration/battleSessionTypes'
import { BattleScreen } from '../ui/components/BattleScreen'

const LegacyApp = () => {
  const container = useRef<HTMLDivElement>(null)
  const [session, setSession] = useState<BattleSession | null>(null)

  useEffect(() => {
    if (container.current !== null) {
      const battle = createBattleSession({ container: container.current, config: new URLSearchParams(window.location.search).get('scenario') === 'army-v1' ? { armySize: 0, armyBattle: createArmyV1Scenario() } : new URLSearchParams(window.location.search).get('scenario') === 'army-technical' ? { armySize: 0, armyBattle: createArmyTechnicalScenario() } : undefined })
      const dispose = (): void => { battle.dispose() }

      setSession(battle)
      battle.start()
      window.addEventListener('pagehide', dispose)
      return () => {
        window.removeEventListener('pagehide', dispose)
        battle.dispose()
      }
    }
  }, [])

  return <div className="battle-app">
    <main>
      <section className="field-wrap">
        <div id="battle" ref={container} />
        <div className="field-footer"><span>Клик по бойцу — диагностика</span><span>Перетаскивание — камера</span><span>Колесо — масштаб</span></div>
      </section>
      {session !== null && <BattleScreen session={session} />}
    </main>
    <footer>SHIELDWALL · REACT + TYPESCRIPT + THREE.JS · SIMULATION CORE</footer>
  </div>
}

export const App = () => new URLSearchParams(window.location.search).has('scenario') ? <LegacyApp /> : <ProgressionApp />
