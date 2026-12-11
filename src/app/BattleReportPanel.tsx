import { type BattleReport } from '../game/battles/reports/battleReportTypes'

type ReportPanelProps = { report?: BattleReport; encounterName?: string; winner: string; reason: string; onContinue?: () => void; milestone?: string; continueLabel?: string }

export const BattleReportPanel = ({ report, encounterName, winner, reason, onContinue, milestone, continueLabel }: ReportPanelProps) => {
  return <section className="battle-report" aria-label="Итоги сражения">
    <small>{encounterName ?? 'Сражение'} · {report === undefined ? 'Отчёт не записан' : `${report.durationSeconds.toFixed(1)} с`}</small>
    <h2>{reason === 'abandoned' ? 'Операция прервана' : reason === 'interrupted' ? 'Сражение прервано' : winner === 'blue' ? 'Победа' : 'Поражение'}</h2>
    {milestone !== undefined && <p className="campaign-milestone">{milestone}</p>}
    {report !== undefined && (['blue', 'red'] as const).map(side => {
      const groups = report.groups.filter(group => group.side === side)
      const deployed = groups.reduce((sum, group) => sum + group.deployed, 0)
      const losses = groups.reduce((sum, group) => sum + group.losses, 0)

      return <div key={side} className="battle-report-army">
        <h3>{side === 'blue' ? 'Ваш боевой парк' : 'Противник'} · Потери {losses} из {deployed}</h3>
        <div className="battle-report-table"><table>
          <thead><tr><th scope="col">Отряд</th><th scope="col">Урон</th><th scope="col">Ремонт</th><th scope="col">Потери</th><th scope="col">Жизнь, с</th></tr></thead>
          <tbody>{groups.map(({ armyId, groupId, className, damage, healing, deployed, losses, averageLifetimeSeconds }, index) => <tr key={`${armyId}:${groupId}`}>
            <th scope="row">{className} · {index + 1}</th><td>{Math.round(damage)}</td><td>{Math.round(healing)}</td><td>{losses} / {deployed}</td><td>{averageLifetimeSeconds.toFixed(1)}</td>
          </tr>)}</tbody>
        </table></div>
      </div>
    })}
    <p>Урон и ремонт учитывают фактическое изменение целостности корпуса. «Жизнь» — среднее время участия машин до отключения или окончания боя. Потери показаны до восстановления боевого парка.</p>
    {onContinue !== undefined && <button className="primary" onClick={onContinue}>{continueLabel ?? (winner === 'blue' && reason === 'elimination' ? 'Следующая волна' : 'К подготовке боевого парка')}</button>}
  </section>
}
