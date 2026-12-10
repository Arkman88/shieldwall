import { isAbilityDefinition } from './isAbilityDefinition'
import { unitStatKeys } from '../definitions/unitStatKeys'
import { type AbilityDefinition } from './abilityTypes'

// Prepared battle input is a boundary: reject definitions the executor cannot interpret.
export const validateAbilities = (abilities: readonly AbilityDefinition[]): void => {
  const ids = new Set<string>()

  for (const ability of abilities) {
    if (isAbilityDefinition(ability)) {
      const { id, trigger, cooldownSeconds, healthRatio, target, range, maxTargets, effects } = ability
      const validEffects = effects.every(effect => effect.type === 'stat'
        ? unitStatKeys.includes(effect.stat) && ['hp', 'radius', 'vision'].includes(effect.stat) === false
          && Number.isFinite(effect.value) && effect.value >= 0 && Number.isFinite(effect.durationSeconds) && effect.durationSeconds > 0
          && ['add', 'multiply'].includes(effect.operation) && (effect.stat !== 'rate' || effect.operation === 'add' || effect.value > 0)
        : Number.isFinite(effect.amount) && effect.amount >= 0)
      const valid = id.length > 0 && ids.has(id) === false && Number.isFinite(cooldownSeconds) && cooldownSeconds > 0
        && (trigger === 'interval' || (healthRatio !== undefined && healthRatio > 0 && healthRatio <= 1))
        && ['self', 'allies', 'enemies'].includes(target) && Number.isFinite(range) && range >= 0
        && Number.isSafeInteger(maxTargets) && maxTargets > 0 && effects.length > 0 && validEffects

      if (valid) {
        ids.add(id)
      } else {
        throw new Error(`invalid-ability:${id}`)
      }
    } else {
      throw new Error('invalid-ability-shape')
    }
  }
}
