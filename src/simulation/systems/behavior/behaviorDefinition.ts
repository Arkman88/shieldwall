export type BehaviorRule = 'support-wounded' | 'engage-enemy' | 'investigate-last-known' | 'search'

export type BehaviorDefinition = {
  readonly rules: readonly BehaviorRule[]
  readonly targeting: 'standard' | 'archer'
}
