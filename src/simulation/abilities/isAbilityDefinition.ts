import { unitStatKeys } from '../definitions/unitStatKeys'
import { type AbilityDefinition } from './abilityTypes'

// Kept inside Simulation so external prepared inputs and saved encounters share one shape contract.
export const isAbilityDefinition = (input: unknown): input is AbilityDefinition => {
  if (typeof input === 'object' && input !== null && 'id' in input && 'trigger' in input && 'cooldownSeconds' in input
    && 'target' in input && 'range' in input && 'maxTargets' in input && 'effects' in input) {
    const { id, trigger, cooldownSeconds, target, range, maxTargets, effects } = input
    const optionalValid = ('once' in input === false || input.once === undefined || typeof input.once === 'boolean')
      && ('healthRatio' in input === false || input.healthRatio === undefined || typeof input.healthRatio === 'number')

    return typeof id === 'string' && ['interval', 'health-below'].includes(String(trigger)) && typeof cooldownSeconds === 'number'
      && ['self', 'allies', 'enemies'].includes(String(target)) && typeof range === 'number' && typeof maxTargets === 'number' && optionalValid
      && Array.isArray(effects) && effects.every(effect => {
        if (typeof effect === 'object' && effect !== null && 'type' in effect) {
          if (effect.type === 'stat') {
            return 'stat' in effect && typeof effect.stat === 'string' && (unitStatKeys as readonly string[]).includes(effect.stat)
              && 'operation' in effect && ['add', 'multiply'].includes(String(effect.operation))
              && 'value' in effect && typeof effect.value === 'number' && 'durationSeconds' in effect && typeof effect.durationSeconds === 'number'
          }
          return ['damage', 'heal'].includes(String(effect.type)) && 'amount' in effect && typeof effect.amount === 'number'
        }
        return false
      })
  }
  return false
}
