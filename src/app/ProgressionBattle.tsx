import { useEffect, useRef, useState } from 'react'
import { createBattleSession } from '../integration/createBattleSession'
import { type BattleSession } from '../integration/battleSessionTypes'
import { type PrepareBattleInput } from '../game/battles/battleTypes'
import { type ProgressionGame } from '../game/progression/createProgressionGame'
import { ProgressionBattleHud } from '../ui/components/ProgressionBattleHud'

type ProgressionBattleProps = { input: PrepareBattleInput; game: ProgressionGame; onChange: () => void }
export const ProgressionBattle = ({ input, game, onChange }: ProgressionBattleProps) => {
  const container = useRef<HTMLDivElement>(null)
  const [session, setSession] = useState<BattleSession | null>(null)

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
      battle.start()
      window.addEventListener('pagehide', onExit)
      return () => {
        window.removeEventListener('pagehide', onExit)
        battle.dispose()
      }
    }
  }, [input, game, onChange])

  return <section className="campaign-field">
    <div className="campaign-canvas" ref={container} />
    <small>Выбор бойца — клик · Камера — перетаскивание · Масштаб — колесо</small>
    {session !== null && <ProgressionBattleHud session={session} />}
  </section>
}
