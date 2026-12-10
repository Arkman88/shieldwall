import { type ProgressionGame } from '../game/progression/createProgressionGame'
import { factions } from '../data/factions/factions'

type ArmyFormationProps = { game: ProgressionGame; command: (action: () => void) => void }

export const ArmyFormation = ({ game, command }: ArmyFormationProps) => {
  const army = game.roster()
  const editable = army.activeBattleId === null && army.formationEditable

  return <section className="campaign-formation"><h3>Построение</h3><p>Координаты в метрах. Сторона игрока слева; после победы построение сохраняется до конца попытки.</p>
    <button disabled={army.activeBattleId !== null} onClick={() => command(game.organize)}>Распределить пополнение</button>
    {army.groups.map(({ id, classId, memberIds, placement: { anchor } }) => <form key={id} onSubmit={event => {
      const data = new FormData(event.currentTarget)
      const x = Number(data.get('x'))
      const z = Number(data.get('z'))

      event.preventDefault()
      command(() => game.moveGroup(id, x, z))
    }}><b>{factions[army.factionId].units[classId]!.name} · {memberIds.length}</b><label>X <input type="number" name="x" defaultValue={anchor.x} step="0.5" max="-1" disabled={editable === false} /></label><label>Z <input type="number" name="z" defaultValue={anchor.z} step="0.5" disabled={editable === false} /></label><button disabled={editable === false}>Разместить</button></form>)}
  </section>
}
