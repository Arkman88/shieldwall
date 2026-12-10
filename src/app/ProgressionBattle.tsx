import { useEffect, useRef, useState } from 'react'
import { createBattleSession } from '../integration/createBattleSession'
import { type BattleSession, type BattleSpeed } from '../integration/battleSessionTypes'
import { type PrepareBattleInput } from '../game/battles/battleTypes'
import { type ProgressionGame } from '../game/progression/createProgressionGame'
import { ProgressionBattleHud } from '../ui/components/ProgressionBattleHud'

type ProgressionBattleProps = { input: PrepareBattleInput; game: ProgressionGame; onChange: () => void; active: boolean }
export const ProgressionBattle = ({ input, game, onChange, active }: ProgressionBattleProps) => {
  const container = useRef<HTMLDivElement>(null)
  const [session, setSession] = useState<BattleSession | null>(null)

  const onSpeedChange = (speed: BattleSpeed): void => {
    if (session !== null) {
      session.setSpeed(speed)
      game.setSimulationSpeed(speed)
      onChange()
    }
  }

  useEffect(() => {
    if (container.current !== null) {
      const battle = createBattleSession({ container: container.current, config: { armySize: 0, armyBattle: input, onRewardKill: game.rewardKill, onResult: result => {
        game.finish(result)
        onChange()
      } } })
      const onExit = (): void => {
        battle.abandonArmyBattle?.()
        onChange()
        battle.dispose()
      }

      setSession(battle)
      battle.setSpeed(game.progress().hero.simulationSpeed)
      battle.start()
      window.addEventListener('pagehide', onExit)
      return () => {
        window.removeEventListener('pagehide', onExit)
        battle.dispose()
      }
    }
  }, [input, game, onChange])

  useEffect(() => {
    if (session !== null) {
      if (active) {
        session.resume()
      } else {
        session.pause()
      }
    }
  }, [active, session])

  return <section className="campaign-field">
    <div className="campaign-canvas" ref={container} />
    <small>Выбор бойца — клик · Камера — перетаскивание · Масштаб — колесо</small>
    {session !== null && <ProgressionBattleHud session={session} onSpeedChange={onSpeedChange} />}
  </section>
}
