import { markDead } from '../combat/markDead'
import { type SimulationContext } from '../core/simulationContext'
import { type UnitState } from '../entities/units/unitState'
import { type SimulationObserver } from '../observation/simulationObserver'

type UpdateAbilitiesInput = { context: SimulationContext; unit: UnitState; observer?: SimulationObserver }

export const updateUnitAbilities = ({ context, unit, observer }: UpdateAbilitiesInput): void => {
  const { elapsed, units } = context
  const { abilities = [] } = unit

  if (unit.activeStatEffects !== undefined) {
    unit.activeStatEffects = unit.activeStatEffects.filter(({ expiresAt }) => expiresAt > elapsed)
  }
  for (const ability of abilities) {
    const { id, trigger, healthRatio = 1, once = false, cooldownSeconds, target, range, maxTargets, effects } = ability
    const runtime = unit.abilityRuntime?.[id] ?? { nextAt: 0, uses: 0 }
    const ready = unit.alive && elapsed >= runtime.nextAt && (once === false || runtime.uses === 0)
      && (trigger === 'interval' || unit.hp / unit.max <= healthRatio)

    if (ready) {
      const candidates = units.filter(candidate => candidate.alive
        && (target === 'self' ? candidate.id === unit.id : target === 'allies' ? candidate.side === unit.side : candidate.side !== unit.side)
        && Math.hypot(candidate.x - unit.x, candidate.z - unit.z) <= range)
        .sort((a, b) => Math.hypot(a.x - unit.x, a.z - unit.z) - Math.hypot(b.x - unit.x, b.z - unit.z) || a.id - b.id)
        .slice(0, maxTargets)

      if (candidates.length > 0) {
        unit.abilityRuntime ??= {}
        unit.abilityRuntime[id] = { nextAt: elapsed + cooldownSeconds, uses: runtime.uses + 1 }
        for (const candidate of candidates) {
          for (const [index, effect] of effects.entries()) {
            if (candidate.alive) {
              if (effect.type === 'damage') {
                const actual = Math.min(candidate.hp, effect.amount)

                candidate.hp -= actual
                candidate.damageFlash = .3
                observer?.onDamage?.(unit, candidate, { physical: effect.amount, magical: 0, total: effect.amount, critical: false, actual })
                if (candidate.hp <= 0) {
                  observer?.onKill?.(unit, candidate)
                  markDead(candidate)
                  observer?.onDeath?.(candidate)
                }
              } else if (effect.type === 'heal') {
                const actual = Math.min(candidate.max - candidate.hp, effect.amount)

                candidate.hp += actual
                candidate.healFlash = .3
                observer?.onHealed?.(unit, candidate, actual)
              } else {
                const key = `${unit.id}:${id}:${index}`

                candidate.activeStatEffects ??= []
                candidate.activeStatEffects = candidate.activeStatEffects.filter(effect => effect.key !== key)
                candidate.activeStatEffects.push({ key, stat: effect.stat, operation: effect.operation, value: effect.value, expiresAt: elapsed + effect.durationSeconds })
              }
            }
          }
        }
      }
    }
  }
}
