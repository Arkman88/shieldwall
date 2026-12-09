import { type Kind, type Side } from '../simulation/entities/units/unitTypes'
import { type DecisionReason, type MovementBlockReason } from '../simulation/observation/unitDiagnosticState'
import { type ClassDiagnostic } from './createClassDiagnostics'

export type DiagnosticCounters={decisions:number;pathRequests:number;pathFailures:number;attacks:number;kills:number;pushes:number;heals:number;targetInvalidations:number};
export type UnitDiagnostic={id:number;side:Side;kind:Kind;groupId:number;x:number;z:number;hp:number;targetId:number|null;targetDistance:number|null;nearestEnemyDistance:number|null;routeRemaining:number;speed:number;movementSinceLastSample:number;stuck:boolean;lastKnownAge:number|null;decisionReason:DecisionReason;attackRange:number;inAttackRange:boolean;attackCooldownRemaining:number;lastDecision:DecisionReason;lastDecisionTime:number|null;movementBlockReason:MovementBlockReason;movementBlockedDuration:number;blocked:boolean};
export type GroupDiagnostic={id:number;side:Side;alive:number;engaged:boolean;contactRatio:number;combatMemoryRemaining:number;anchor:{x:number;z:number};bounds:{x:number;z:number;width:number;depth:number};moving:number;withTargets:number;stuck:number;attacking:number;holdingAttackRange:number;blocked:number;withoutTargets:number};
export type DiagnosticSample={time:number;speed:1|2|4;alive:{blue:number;red:number};events:DiagnosticCounters;classes:Record<Kind,ClassDiagnostic>;blocked:number;units:UnitDiagnostic[];groups:GroupDiagnostic[]};
