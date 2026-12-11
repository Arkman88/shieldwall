import { type UnitState } from '../../entities/units/unitState'
import { type SimulationContext } from '../../core/simulationContext'
import { hexDistance, inBounds, key, worldToAxial, type Hex } from '../../world/hex/hex'
import { occupiedPenalty } from './occupiedPenalty'
import { getTerrainPathCost } from '../../world/terrain/getTerrainPathCost'

const dirs: readonly Hex[] = [{ q: 1, r: 0 }, { q: 1, r: -1 }, { q: 0, r: -1 }, { q: -1, r: 0 }, { q: -1, r: 1 }, { q: 0, r: 1 }]

export const findPath = (context: SimulationContext, start: Pick<UnitState, 'x' | 'z'>, goal: Pick<UnitState, 'x' | 'z'>): Hex[] => {
  const { config } = context
  const s = worldToAxial(start.x, start.z, config)
  const g = worldToAxial(goal.x, goal.z, config)

  if (key(s) === key(g)) {
    return [g]
  } else {
    const open: Hex[] = [s]
    const came = new Map<string, string>()
    const gScore = new Map<string, number>([[key(s), 0]])
    const fScore = new Map<string, number>([[key(s), hexDistance(s, g)]])
    const closed = new Set<string>()
    let found = false
    let iterations = 0

    while (open.length && iterations++ < 900) {
      // Stable sort and insertion order resolve equal costs; do not add a tie-breaker.
      open.sort((a, b) => (fScore.get(key(a)) ?? Infinity) - (fScore.get(key(b)) ?? Infinity))
      const current = open.shift()!
      const ck = key(current)

      if (ck === key(g)) {
        found = true
        break
      }
      if (closed.has(ck) === false) {
        closed.add(ck)
        for (const d of dirs) {
          const n = { q: current.q + d.q, r: current.r + d.r }
          const nk = key(n)

          if (inBounds(n, config) && closed.has(nk) === false) {
            const tentative = (gScore.get(ck) ?? Infinity) + 1 + occupiedPenalty(context, n) + getTerrainPathCost(config, current, n)

            if (tentative < (gScore.get(nk) ?? Infinity)) {
              came.set(nk, ck)
              gScore.set(nk, tentative)
              fScore.set(nk, tentative + hexDistance(n, g))
              if (open.some(v => key(v) === nk) === false) {
                open.push(n)
              }
            }
          }
        }
      }
    }
    if (found) {
      const path: Hex[] = []
      let cur = key(g)

      path.push(g)
      while (came.has(cur)) {
        cur = came.get(cur)!
        const [q, r] = cur.split(',').map(Number)

        path.push({ q: q!, r: r! })
      }
      return path.reverse()
    }
    return []
  }
}
