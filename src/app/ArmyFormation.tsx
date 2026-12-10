import { useState } from 'react'
import { type ProgressionGame } from '../game/progression/createProgressionGame'
import { factions } from '../data/factions/factions'

type ArmyFormationProps = { game: ProgressionGame; command: (action: () => void) => void }

export const ArmyFormation = ({ game, command }: ArmyFormationProps) => {
  const [page, setPage] = useState(0)
  const army = game.roster()
  const editable = army.activeBattleId === null && army.formationEditable

  return <section className="campaign-formation"><h3>Построение</h3><p>Координаты в метрах. Сторона игрока слева. {game.progress().campaignDefinition.allowReformation === true ? 'Построение доступно перед стартом, на развилке и после поражения. Во время боя оно заблокировано.' : 'После победы построение сохраняется до конца попытки.'}</p>
    <button disabled={army.activeBattleId !== null} onClick={() => command(game.organize)}>Распределить пополнение</button>
    {army.groups.slice(page * 3, page * 3 + 3).map(({ id, classId, memberIds, placement: { anchor } }) => <form key={id} onSubmit={event => {
      const data = new FormData(event.currentTarget)
      const x = Number(data.get('x'))
      const z = Number(data.get('z'))

      event.preventDefault()
      command(() => game.moveGroup(id, x, z))
    }}><b>{factions[army.factionId].units[classId]!.name} · {memberIds.length}</b><label>X <input type="number" name="x" defaultValue={anchor.x} step="0.5" max="-1" disabled={editable === false} /></label><label>Z <input type="number" name="z" defaultValue={anchor.z} step="0.5" disabled={editable === false} /></label><button disabled={editable === false}>Разместить</button></form>)}
    <div className="page-controls"><button disabled={page === 0} onClick={() => setPage(value => value - 1)}>←</button><span>{page + 1} / {Math.max(1, Math.ceil(army.groups.length / 3))}</span><button disabled={(page + 1) * 3 >= army.groups.length} onClick={() => setPage(value => value + 1)}>→</button></div>
  </section>
}
