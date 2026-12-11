import { layoutTalentDirectionLabels } from '../game/talents/layoutTalentDirectionLabels'
import { useMemo, useState } from 'react'
import { zoomTalentView } from '../game/talents/zoomTalentView'
import { type ProgressionGame } from '../game/progression/createProgressionGame'
import { layoutTalentTree } from '../game/talents/layoutTalentTree'

const DIRECTION_COLORS: Readonly<Record<string, string>> = { 'Ближний бой': '#ed9a68', 'Натиск': '#d9b950', 'Стрелковое дело': '#91be6c', 'Воинская защита': '#64b9bd', 'Роковой удар': '#df808d', 'Воинская удача': '#c6a1dc', 'Магическое искусство': '#8cacf2', 'Служба и снабжение': '#e5cc9c' }
const VIEW_WIDTH = 1400
const VIEW_HEIGHT = 800

type TalentTreeProps = { game: ProgressionGame; command: (action: () => void) => void; onClose: () => void }

export const TalentTree = ({ game, command, onClose }: TalentTreeProps) => {
  const { talentCatalog } = game
  const positions = useMemo(() => layoutTalentTree(talentCatalog), [talentCatalog])
  const directionLabels = useMemo(() => layoutTalentDirectionLabels({ nodes: talentCatalog, positions }), [talentCatalog, positions])
  const initialView = useMemo(() => {
    const points = [...positions.values(), ...directionLabels.map(({ x, y }) => ({ x, y: y - 160 }))]
    const minX = Math.min(...points.map(({ x }) => x)) - 160
    const maxX = Math.max(...points.map(({ x }) => x)) + 160
    const minY = Math.min(...points.map(({ y }) => y)) - 100
    const maxY = Math.max(...points.map(({ y }) => y)) + 100
    const zoom = Math.min(VIEW_WIDTH / (maxX - minX), VIEW_HEIGHT / (maxY - minY))

    return { x: VIEW_WIDTH / 2 - (minX + maxX) / 2 * zoom, y: VIEW_HEIGHT / 2 - (minY + maxY) / 2 * zoom, zoom }
  }, [positions, directionLabels])
  const [view, setView] = useState(initialView)
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [tooltipPosition, setTooltipPosition] = useState({ x: 12, y: 12, width: 380, maxHeight: 400 })
  const [confirmReset, setConfirmReset] = useState(false)
  const progress = game.progress()
  const commands = game.talents()
  const hovered = talentCatalog.find(({ id }) => id === hoveredId)
  const showTalentTooltip = (id: string, { right, top }: DOMRect): void => {
    const width = Math.min(380, window.innerWidth - 24)
    const x = Math.max(12, Math.min(right + 14, window.innerWidth - width - 12))
    const y = Math.max(12, Math.min(top, window.innerHeight - 320))

    setHoveredId(id)
    setTooltipPosition({ x, y, width, maxHeight: window.innerHeight - y - 12 })
  }
  const learnTalent = (id: string): void => {
    if (progress.hero.talentPoints > 0 && commands.available(id)) {
      command(() => commands.purchase(id))
    }
  }

  return <section className="talent-screen" role="dialog" aria-modal="true" aria-label="Технологические протоколы">
    <header>
      <h2>Технологические протоколы</h2>
      <p>Свободно <b>{progress.hero.talentPoints}</b> · Потрачено <b>{progress.talents.length}</b> · Уровень {progress.hero.level}</p>
      <button disabled={progress.talents.length === 0} onClick={() => setConfirmReset(true)}>Сбросить протоколы</button>
      <button onClick={onClose}>Закрыть ×</button>
    </header>
    {confirmReset && <div role="alertdialog" aria-modal="true" aria-label="Подтверждение сброса">
      <p>Вернуть все потраченные очки?</p>
      <button onClick={() => { command(commands.reset); setConfirmReset(false) }}>Вернуть очки</button>
      <button onClick={() => setConfirmReset(false)}>Отмена</button>
    </div>}
    <svg aria-label="Карта протоколов" viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
      onWheel={event => {
        const { left, top, width, height } = event.currentTarget.getBoundingClientRect()
        const scale = Math.min(width / VIEW_WIDTH, height / VIEW_HEIGHT)
        const anchor = { x: (event.clientX - left - (width - VIEW_WIDTH * scale) / 2) / scale, y: (event.clientY - top - (height - VIEW_HEIGHT * scale) / 2) / scale }

        event.preventDefault()
        setHoveredId(null)
        setView(value => zoomTalentView({ view: value, anchor, delta: event.deltaY }))
      }}
      onPointerDown={event => {
        if (event.target instanceof Element && event.target.closest('[role="button"]') === null) {
          event.preventDefault()
          setHoveredId(null)
          event.currentTarget.setPointerCapture(event.pointerId)
          setDrag({ x: event.clientX, y: event.clientY })
        }
      }}
      onPointerMove={event => {
        if (drag !== null) {
          const { width, height } = event.currentTarget.getBoundingClientRect()
          const scale = 1 / Math.min(width / VIEW_WIDTH, height / VIEW_HEIGHT)

          setView(value => ({ ...value, x: value.x + (event.clientX - drag.x) * scale, y: value.y + (event.clientY - drag.y) * scale }))
          setDrag({ x: event.clientX, y: event.clientY })
        }
      }}
      onPointerUp={() => setDrag(null)} onPointerCancel={() => setDrag(null)}>
      <g transform={`translate(${view.x} ${view.y}) scale(${view.zoom})`}>
        {talentCatalog.flatMap(node => node.connectedNodeIds.filter(id => node.id < id).map(id => {
          const start = positions.get(node.id)
          const end = positions.get(id)
          const learned = (node.id === 'hero' || progress.talents.includes(node.id)) && (id === 'hero' || progress.talents.includes(id))

          return start !== undefined && end !== undefined ? <line key={`${node.id}:${id}`} x1={start.x} y1={start.y} x2={end.x} y2={end.y} stroke={learned ? '#bc9036' : '#466078'} strokeWidth={4} /> : null
        }))}
        {directionLabels.map(({ id, name, lines, x, y }) => <g key={id} className="talent-direction-label" aria-label={`Направление: ${name}`}
          transform={`translate(${x} ${y}) scale(${1 / view.zoom})`}>
          <text textAnchor="middle" fill={DIRECTION_COLORS[name] ?? '#e9e0cb'} fontSize={Math.min(18, 100 * view.zoom)} fontWeight={700}>
            {lines.map((line, index) => <tspan key={line} x={0} y={(index - lines.length + 1) * 24}>{line}</tspan>)}
          </text>
        </g>)}
        {talentCatalog.map(node => {
          const position = positions.get(node.id)
          const learned = progress.talents.includes(node.id) || node.id === 'hero'
          const available = commands.available(node.id) && progress.hero.talentPoints > 0

          return position !== undefined ? <g key={node.id} role="button" tabIndex={0}
            aria-label={`${node.name}. ${node.description}. ${learned ? 'Изучен' : available ? 'Изучить за 1 очко' : 'Недоступен'}`}
            aria-describedby={hoveredId === node.id ? 'talent-node-tooltip' : undefined}
            aria-disabled={available === false} aria-pressed={learned}
            onClick={() => learnTalent(node.id)}
            onMouseEnter={event => showTalentTooltip(node.id, event.currentTarget.getBoundingClientRect())} onMouseLeave={() => setHoveredId(null)}
            onFocus={event => showTalentTooltip(node.id, event.currentTarget.getBoundingClientRect())} onBlur={() => setHoveredId(null)}
            onKeyDown={event => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                learnTalent(node.id)
              }
            }}
            transform={`translate(${position.x} ${position.y})`} style={{ cursor: available ? 'pointer' : 'default' }}>
            <circle r={node.nodeType === 'keystone' ? 36 : node.nodeType === 'terminal' ? 28 : 23} fill={learned ? '#bc9036' : available ? '#286c60' : '#243240'} stroke={hoveredId === node.id ? '#fff' : DIRECTION_COLORS[node.direction ?? ''] ?? '#8ca5b8'} strokeWidth={4} />
            <text y={65} textAnchor="middle" fill="#f1ead8" fontSize={20}>{node.name}</text>
          </g> : null
        })}
      </g>
    </svg>
    {hovered !== undefined && <aside id="talent-node-tooltip" role="tooltip" className="talent-tooltip"
      style={{ left: tooltipPosition.x, top: tooltipPosition.y, width: tooltipPosition.width, maxHeight: tooltipPosition.maxHeight }}>
      <strong>{hovered.name}</strong>
      {hovered.direction !== null && <small>{hovered.direction}{hovered.specialization === null ? '' : ` · ${hovered.specialization}`}</small>}
      <p>{hovered.description}</p>
      <b>{hovered.id === 'hero' || progress.talents.includes(hovered.id) ? 'Изучен' : commands.available(hovered.id) ? `Стоимость: 1 очко${progress.hero.talentPoints === 0 ? ' · Нет свободных очков' : ''}` : 'Сначала изучите связанный протокол'}</b>
      <small>Изменения вступят в силу в следующем бою.</small>
    </aside>}
    <div className="talent-hint" aria-live="polite">{hovered === undefined ? 'Клик — изучить · Перетаскивание — перемещение · Колесо — масштаб. Изменения вступят в силу в следующем бою.' : `${hovered.name} · ${hovered.description} · ${hovered.id === 'hero' || progress.talents.includes(hovered.id) ? 'Изучен' : commands.available(hovered.id) ? 'Стоимость: 1 очко' : 'Сначала изучите связанный протокол'}`}</div>
  </section>
}
