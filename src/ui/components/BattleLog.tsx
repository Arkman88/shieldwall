import { memo } from 'react'
import { type BattleSnapshot } from '../../integration/battleSessionTypes'

type BattleLogProps = { messages: BattleSnapshot['messages'] }

export const BattleLog = memo(({ messages }: BattleLogProps) => (
  <section className="panel"><h3>БОЕВОЙ ЖУРНАЛ</h3>
    <p className="hint">Диагностические снимки собираются раз в игровую секунду. После боя нажми «Скачать лог».</p>
    <div id="log" role="log">{messages.map(({ id, text }) => <p key={id}>{text}</p>)}</div>
  </section>
))
