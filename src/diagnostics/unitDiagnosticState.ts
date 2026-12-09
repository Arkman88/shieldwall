export type DecisionReason = 'approaching' | 'attacking' | 'holding_attack_range' | 'repositioning' | 'searching_target' | 'following_last_known' | 'blocked' | 'idle' | 'unknown'
export type MovementBlockReason = 'none' | 'attack_range' | 'combat_lock' | 'path_unavailable' | 'route_endpoint_reached' | 'separation' | 'collision' | 'unknown'

// Transitional tracking only; extraction of the observer belongs to a later stage.
export type UnitDiagnosticState = {
  decisionReason: DecisionReason
  lastDecision: DecisionReason
  lastDecisionTime: number | null
  movementBlockReason: MovementBlockReason
  movementBlockedDuration: number
  movementRequested: boolean
  holdingAttackRange: boolean
  stepX: number
  stepZ: number
}
