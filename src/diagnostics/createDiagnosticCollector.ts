import { resolveUnitDefinition } from '../simulation/definitions/resolveUnitDefinition'
import { type SimulationView } from '../simulation/observation/simulationView'
import { type ObservedUnit } from '../simulation/observation/simulationView'
import { type SimulationObserver } from '../simulation/observation/simulationObserver'
import { type DiagnosticCounters, type DiagnosticSample, type UnitDiagnostic, type GroupDiagnostic } from './diagnosticTypes'
import { createClassDiagnostics } from './createClassDiagnostics'
import { serializeDiagnostics } from './serializeDiagnostics'
import { distanceXZ } from '../core/math/distanceXZ'

type DiagnosticCollectorInput = {
 context: SimulationView
 getSpeed: () => 1 | 2 | 4
}

// Each collector owns its interval counters, samples and wall-clock metadata.
export const createDiagnosticCollector = ({ context, getSpeed }: DiagnosticCollectorInput) => {
let diagnosticClasses=createClassDiagnostics(Object.keys(context.config.unitDefinitions));
let diagnosticSamples:DiagnosticSample[]=[];
let diagnosticCounters:DiagnosticCounters={decisions:0,pathRequests:0,pathFailures:0,attacks:0,kills:0,pushes:0,heals:0,targetInvalidations:0};
let diagnosticSampleAt=1;let previousDiagnosticPositions=new Map<number,{x:number;z:number}>();let diagnosticStartAt=Date.now();

const reset = () =>{diagnosticClasses=createClassDiagnostics(Object.keys(context.config.unitDefinitions));diagnosticSamples=[];diagnosticCounters={decisions:0,pathRequests:0,pathFailures:0,attacks:0,kills:0,pushes:0,heals:0,targetInvalidations:0};diagnosticSampleAt=1;previousDiagnosticPositions=new Map(context.units.map(u=>[u.id,{x:u.x,z:u.z}]));diagnosticStartAt=Date.now();}
const capture = () =>{
 const blue=context.units.filter(u=>u.alive&&u.side==="blue"),red=context.units.filter(u=>u.alive&&u.side==="red");
 const rows:UnitDiagnostic[]=[...blue,...red].map(u=>{
  const prev=previousDiagnosticPositions.get(u.id),moved=prev?Math.hypot(u.x-prev.x,u.z-prev.z):0,enemyList=u.side==="blue"?red:blue;
  let nearest=Infinity;for(const e of enemyList){const d=distanceXZ(u,e);if(d<nearest)nearest=d;}
  const target=u.targetId===null?null:context.unitById.get(u.targetId),targetDistance=target&&target.alive?distanceXZ(u,target):null;
  const {diagnostic,kind,cooldown}=u;
  const {decisionReason,lastDecision,lastDecisionTime,movementBlockReason,movementBlockedDuration}=diagnostic;
  const blocked=diagnostic.movementRequested&&movementBlockedDuration>=.5;
  const stuck=blocked;
  const inAttackRange=targetDistance!==null&&target!==null&&target!==undefined&&targetDistance<=resolveUnitDefinition(u, context.config.unitDefinitions).range+resolveUnitDefinition(target, context.config.unitDefinitions).radius*.45;

  if(blocked){diagnosticClasses[kind]!.blocked++;}
  previousDiagnosticPositions.set(u.id,{x:u.x,z:u.z});
  return {decisionReason,attackRange:resolveUnitDefinition(u, context.config.unitDefinitions).range,inAttackRange,attackCooldownRemaining:+Math.max(0,cooldown).toFixed(2),lastDecision,lastDecisionTime:lastDecisionTime===null?null:+lastDecisionTime.toFixed(2),movementBlockReason,movementBlockedDuration:+movementBlockedDuration.toFixed(2),blocked,id:u.id,side:u.side,kind:u.kind,groupId:u.groupId,x:+u.x.toFixed(2),z:+u.z.toFixed(2),hp:+u.hp.toFixed(1),targetId:u.targetId,targetDistance:targetDistance===null?null:+targetDistance.toFixed(2),nearestEnemyDistance:Number.isFinite(nearest)?+nearest.toFixed(2):null,routeRemaining:Math.max(0,u.route.length-u.routeIndex),speed:+Math.hypot(u.vx,u.vz).toFixed(2),movementSinceLastSample:+moved.toFixed(2),stuck,lastKnownAge:u.lastKnownTarget?+(context.elapsed-u.lastKnownAt).toFixed(2):null};
 });
 const groups:GroupDiagnostic[]=context.battleGroups.map(g=>{const members=g.memberIds.map(id => context.unitById.get(id)).filter((u):u is ObservedUnit=>!!u&&u.alive);return {id:g.id,side:g.side,alive:members.length,engaged:g.engaged,contactRatio:+g.contactRatio.toFixed(3),combatMemoryRemaining:+Math.max(0,g.combatUntil-context.elapsed).toFixed(2),anchor:{x:+g.anchor.x.toFixed(2),z:+g.anchor.z.toFixed(2)},bounds:{x:+g.pos.x.toFixed(2),z:+g.pos.z.toFixed(2),width:+g.size.x.toFixed(2),depth:+g.size.z.toFixed(2)},moving:members.filter(u=>Math.hypot(u.vx,u.vz)>.15).length,withTargets:members.filter(u=>u.targetId!==null).length,stuck:rows.filter(u=>u.groupId===g.id&&u.stuck).length,attacking:rows.filter(u=>u.groupId===g.id&&u.decisionReason==="attacking").length,holdingAttackRange:rows.filter(u=>u.groupId===g.id&&u.decisionReason==="holding_attack_range").length,blocked:rows.filter(u=>u.groupId===g.id&&u.blocked).length,withoutTargets:members.filter(u=>u.targetId===null).length};});
 diagnosticSamples.push({time:+context.elapsed.toFixed(2),speed:getSpeed(),alive:{blue:blue.length,red:red.length},events:{...diagnosticCounters},classes:diagnosticClasses,blocked:rows.filter(u=>u.blocked).length,units:rows,groups});
 diagnosticClasses=createClassDiagnostics(Object.keys(context.config.unitDefinitions));
 diagnosticCounters={decisions:0,pathRequests:0,pathFailures:0,attacks:0,kills:0,pushes:0,heals:0,targetInvalidations:0};if(diagnosticSamples.length>1200)diagnosticSamples.shift();
}

 const observer: SimulationObserver = {
  onDecision: () => { diagnosticCounters.decisions++ },
  onRoutePlanned: (_unit, { pathRequested, pathFailed }) => {
   diagnosticCounters.pathRequests += Number(pathRequested)
   diagnosticCounters.pathFailures += Number(pathFailed)
  },
  onTargetInvalidated: () => { diagnosticCounters.targetInvalidations++ },
  onAttack: ({ kind }) => { diagnosticCounters.attacks++; diagnosticClasses[kind]!.attacks++ },
  onPush: () => { diagnosticCounters.pushes++ },
  onKill: ({ kind }) => { diagnosticCounters.kills++; diagnosticClasses[kind]!.kills++ },
  onHeal: () => { diagnosticCounters.heals++ },
  onAttackStop: ({ kind }) => { diagnosticClasses[kind]!.attackStops++ },
  onStepCompleted: ({ elapsed }) => {
   if (elapsed >= diagnosticSampleAt) {
    capture()
    diagnosticSampleAt = Math.floor(elapsed) + 1
   }
  }
 }

 return {
  reset,
  observer,
  serialize: (paused: boolean) => serializeDiagnostics({ context, diagnosticStartAt, simulationSpeed: getSpeed(), paused, diagnosticSamples }),
  get counters() { return diagnosticCounters },
  get classes() { return diagnosticClasses },
  get sampleAt() { return diagnosticSampleAt },
  get previousPositions() { return previousDiagnosticPositions }
 }
}
