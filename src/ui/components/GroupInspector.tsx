import { type BattleSession, type BattleSnapshot } from '../../integration/battleSessionTypes'

type GroupInspectorProps = { snapshot: BattleSnapshot; session: BattleSession }

export const GroupInspector = ({ snapshot: { groups, selectedGroup }, session }: GroupInspectorProps) => (
  <section className="panel"><h3>ВЫБРАННАЯ ГРУППА</h3>
    <label className="group-select">Группа <select id="group-select" value={selectedGroup?.id ?? ''} onChange={({ currentTarget: { value } }) => session.selectGroup(value === '' ? null : Number(value))}>
      <option value="">Не выбрана</option>
      {groups.map(({ id, side }) => <option key={id} value={id}>#{id} · {side === 'blue' ? 'синие' : 'красные'}</option>)}
    </select></label>
    <div id="group-inspect" className="inspect">{selectedGroup === null ? 'Выбери группу или машину' : <>
      <b>#{selectedGroup.id} · {selectedGroup.side}</b><br />
      Участники: {selectedGroup.alive} / {selectedGroup.total}<br />
      Anchor: {selectedGroup.anchor.x.toFixed(1)}, {selectedGroup.anchor.z.toFixed(1)}<br />
      Bounds: {selectedGroup.bounds.x.toFixed(1)}, {selectedGroup.bounds.y.toFixed(1)}, {selectedGroup.bounds.z.toFixed(1)}<br />
      Размер: {selectedGroup.bounds.width.toFixed(1)} × {selectedGroup.bounds.height.toFixed(1)} × {selectedGroup.bounds.depth.toFixed(1)}<br />
      Контакт: {Math.round(selectedGroup.contactRatio * 100)}%<br />
      Engagement: {selectedGroup.engaged ? 'в бою' : 'нет'} · память {selectedGroup.combatMemory.toFixed(1)} сек.
      <div className="group-members">{selectedGroup.members.map(({ id, kind, alive }) => (
        <button key={id} disabled={alive === false} onClick={() => session.selectUnit(id)}>#{id} {kind}{alive ? '' : ' †'}</button>
      ))}</div>
    </>}</div>
  </section>
)
