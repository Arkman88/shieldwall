import { type Kind } from './unitKind'
import { type BehaviorDefinition, type BehaviorRule } from '../../simulation/behavior/behaviorDefinition'

const commonRules: readonly BehaviorRule[] = ['engage-enemy', 'investigate-last-known', 'search']
const standard: BehaviorDefinition = { rules: commonRules, targeting: 'standard', support: false, formationLeash: 9.5 }

export const behaviorDefinitions: Readonly<Record<Kind, BehaviorDefinition>> = {
  infantry: standard,
  spearman: standard,
  cavalry: standard,
  archer: { rules: commonRules, targeting: 'standoff', support: false, formationLeash: 13 },
  healer: { rules: ['support-wounded', ...commonRules], targeting: 'standard', support: true, formationLeash: 9.5 }
}
