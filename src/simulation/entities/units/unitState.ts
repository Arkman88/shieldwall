import { type AbilityDefinition, type AbilityRuntime, type ActiveStatEffect } from '../../abilities/abilityTypes'
import { type UnitDefinition } from '../../definitions/unitDefinition'
import { type PositionXZ } from '../../../core/types/positionXZ'
import { type UnitDiagnosticState } from '../../observation/unitDiagnosticState'
import { type Hex } from '../../world/hex/hex'
import { type Kind, type Side } from './unitTypes'

export type UnitState = {
  behaviorId?: string
  abilities?: readonly AbilityDefinition[]
  abilityRuntime?: Record<string, AbilityRuntime>
  activeStatEffects?: ActiveStatEffect[]
  talentBlessingSeconds?: number
  talentBlessingGuard?: number
  talentBlessingResistance?: number
  talentEmergencyGuardPower?: number
  talentEmergencyGuard?: number
  talentEmergencyGuardUsed?: boolean
  talentSpellDebuffSeconds?: number
  talentSpellDebuffRatio?: number
  talentDebuffedTargets?: Set<number>
  talentMovingSeconds?: number
  talentHasteSeconds?: number
  talentHasteRatio?: number
  talentGuardSeconds?: number
  talentArmorSeconds?: number
  talentCounterattackUntil?: number
  talentArmorBreakUntil?: number
  talentArmorBreakRatio?: number
  talentSlowSeconds?: number
  talentLastTargetId?: number
  talentHitStreak?: number
  talentAfterArmorBreak?: boolean
  talentDeathSaveUsed?: boolean
  talentBlockCooldownUntil?: number
  talentAttackCount?: number
  talentBlockReady?: boolean
  definition?: UnitDefinition
  healCooldown?: number
  contactPush?: number
  interruptedUntil?: number
  defenseFlash?: number
  defenseEvent?: 'miss' | 'block' | 'reflection'
  criticalFlash?: number
  damageFlash?: number
  healFlash?: number
  diagnostic: UnitDiagnosticState
  id: number
  side: Side
  kind: Kind
  x: number
  z: number
  vx: number
  vz: number
  knockVx: number
  knockVz: number
  groupId: number
  formationOffset: PositionXZ
  hp: number
  max: number
  cooldown: number
  targetId: number | null
  route: Hex[]
  routeIndex: number
  routeTaskKey: string
  directApproachKey: string | null
  nextThinkAt: number
  visibleHexes: Set<string>
  knocked: Set<number>
  alive: boolean
  lastKnownAt: number
  attackFlash: number
  lastKnownTarget: PositionXZ & { side: Side } | null
}
