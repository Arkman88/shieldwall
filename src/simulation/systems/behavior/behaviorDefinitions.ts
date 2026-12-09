import { type Kind } from '../../entities/units/unitTypes'
import { type BehaviorDefinition, type BehaviorRule } from './behaviorDefinition'

const commonRules: readonly BehaviorRule[] = ['engage-enemy', 'investigate-last-known', 'search']
const standard: BehaviorDefinition = { rules: commonRules, targeting: 'standard' }

export const behaviorDefinitions: Readonly<Record<Kind, BehaviorDefinition>> = {
  infantry: standard,
  spearman: standard,
  cavalry: standard,
  archer: { rules: commonRules, targeting: 'archer' },
  healer: { rules: ['support-wounded', ...commonRules], targeting: 'standard' }
}
