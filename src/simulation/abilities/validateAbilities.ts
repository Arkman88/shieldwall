import { unitStatKeys } from '../definitions/unitStatKeys'
import { type AbilityDefinition } from './abilityTypes'

// Prepared battle input is a boundary: reject definitions the executor cannot interpret.
export const validateAbilities = (abilities: readonly AbilityDefinition[]): void => {
  const ids = new Set<string>()

  for (const ability of abilities) {
    const { id, trigger, cooldownSeconds, healthRatio, target, range, maxTargets, effects } = ability
    const valid = id.length > 0 && ids.has(id) === false
      && ['interval', 'health-below'].includes(trigger)
      && Number.isFinite(cooldownSeconds) && cooldownSeconds > 0
      && (trigger === 'interval' || (healthRatio !== undefined && healthRatio > 0 && healthRatio <= 1))
      && ['self', 'allies', 'enemies'].includes(target)
      && Number.isFinite(range) && range >= 0
      && Number.isSafeInteger(maxTargets) && maxTargets > 0 && effects.length > 0

    if (valid) {
      ids.add(id)
      for (const effect of effects) {
        if (effect.type === 'stat') {
          if (unitStatKeys.includes(effect.stat) === false || ['hp', 'radius', 'vision'].includes(effect.stat) || Number.isFinite(effect.value) === false || effect.value < 0 || Number.isFinite(effect.durationSeconds) === false || effect.durationSeconds <= 0 || ['add', 'multiply'].includes(effect.operation) === false) {
            throw new Error(`invalid-ability-stat:${id}`)
          }
        } else if ((effect.type === 'damage' || effect.type === 'heal') && Number.isFinite(effect.amount) && effect.amount >= 0) {
          // Direct amounts deliberately bypass attack RNG and never cause reflection recursion.
        } else {
          throw new Error(`invalid-ability-effect:${id}`)
        }
      }
    } else {
      throw new Error(`invalid-ability:${id}`)
    }
  }
}
