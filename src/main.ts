import {
  BoxGeometry,
  BufferGeometry,
  Color,
  DirectionalLight,
  DoubleSide,
  EdgesGeometry,
  Float32BufferAttribute,
  GridHelper,
  Group,
  HemisphereLight,
  Line,
  LineBasicMaterial,
  LineSegments,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  RingGeometry,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Object3D
} from "three";
import { type DecisionReason, type MovementBlockReason } from "./diagnostics/unitDiagnosticState";
import { groupSlot } from "./simulation/systems/formation/groupSlot";
import { simulationStep } from "./simulation/core/simulationStep";
import { type SimulationObserver } from "./simulation/core/simulationObserver";
import { type CombatObserver } from "./simulation/systems/combat/combatObserver";
import { type BehaviorObserver } from "./simulation/systems/behavior/behaviorObserver";
import { createSimulation } from "./simulation/createSimulation";
import { resetSimulation } from "./simulation/resetSimulation";
import { defaultSimulationConfig } from "./simulation/setup/defaultSimulationConfig";
import { createUnitVisual } from "./rendering/createUnitVisual";
import { disposeUnitVisual } from "./rendering/disposeUnitVisual";
import { type UnitState } from "./simulation/entities/units/unitState";
import { type Kind, type Side } from "./simulation/entities/units/unitTypes";
import { axialToWorld } from "./simulation/world/hex/hex";
import { type UnitVisualState } from "./rendering/unitVisualState";
import { unitVisualDefinitions } from "./rendering/unitVisualDefinitions";
import {createClassDiagnostics,type ClassDiagnostic} from "./createClassDiagnostics";

import "./style.css";

const unitVisuals = new Map<number, UnitVisualState>();
const context = createSimulation({...defaultSimulationConfig,armySize:0});
const mount=document.querySelector<HTMLDivElement>("#battle")!;
const scene=new Scene();scene.background=new Color(0x18221e);
const camera=new PerspectiveCamera(43,1,.1,180);camera.position.set(0,39,37);camera.lookAt(0,0,0);
const renderer=new WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=PCFSoftShadowMap;mount.appendChild(renderer.domElement);
scene.add(new HemisphereLight(0xd7e2e2,0x35372a,2));
const sun=new DirectionalLight(0xffe5c3,2.1);sun.position.set(-13,28,16);sun.castShadow=true;scene.add(sun);
const ground=new Mesh(new PlaneGeometry(62,38),new MeshStandardMaterial({color:0x46523e,roughness:1}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const gridHelper=new GridHelper(62,31,0x8a8c6d,0x68715a);gridHelper.position.y=.015;scene.add(gridHelper);
const wallMat=new MeshStandardMaterial({color:0x5b4a34});
for(const [x,z,sx,sz] of [[0,-19.2,63,.55],[0,19.2,63,.55],[-31.2,0,.55,38],[31.2,0,.55,38]] as [number,number,number,number][]){const w=new Mesh(new BoxGeometry(sx,.65,sz),wallMat);w.position.set(x,.32,z);scene.add(w);}
type DiagnosticCounters={decisions:number;pathRequests:number;pathFailures:number;attacks:number;kills:number;pushes:number;heals:number;targetInvalidations:number};
type UnitDiagnostic={id:number;side:Side;kind:Kind;groupId:number;x:number;z:number;hp:number;targetId:number|null;targetDistance:number|null;nearestEnemyDistance:number|null;routeRemaining:number;speed:number;movementSinceLastSample:number;stuck:boolean;lastKnownAge:number|null;decisionReason:DecisionReason;attackRange:number;inAttackRange:boolean;attackCooldownRemaining:number;lastDecision:DecisionReason;lastDecisionTime:number|null;movementBlockReason:MovementBlockReason;movementBlockedDuration:number;blocked:boolean};
type GroupDiagnostic={id:number;side:Side;alive:number;engaged:boolean;contactRatio:number;combatMemoryRemaining:number;anchor:{x:number;z:number};bounds:{x:number;z:number;width:number;depth:number};moving:number;withTargets:number;stuck:number;attacking:number;holdingAttackRange:number;blocked:number;withoutTargets:number};
type DiagnosticSample={time:number;speed:1|2|4;alive:{blue:number;red:number};events:DiagnosticCounters;classes:Record<Kind,ClassDiagnostic>;blocked:number;units:UnitDiagnostic[];groups:GroupDiagnostic[]};
let diagnosticClasses=createClassDiagnostics();
let diagnosticSamples:DiagnosticSample[]=[];
let diagnosticCounters:DiagnosticCounters={decisions:0,pathRequests:0,pathFailures:0,attacks:0,kills:0,pushes:0,heals:0,targetInvalidations:0};
let diagnosticSampleAt=1;let previousDiagnosticPositions=new Map<number,{x:number;z:number}>();let diagnosticStartAt=Date.now();

function findUnit(id:number){return context.unitById.get(id);}let simulationSpeed:1|2|4=1;let paused=false;let accumulator=0;let logThrottle=0;let selectedId:number|null=null;
const logEl=document.querySelector<HTMLDivElement>("#log")!;
const debugGroup=new Group();scene.add(debugGroup);
const debugMaterials={route:new LineBasicMaterial({color:0x6bd6e5}),vision:new MeshBasicMaterial({color:0x62b9a0,transparent:true,opacity:.12,side:DoubleSide}),hex:new LineBasicMaterial({color:0x64806f,transparent:true,opacity:.3}),groupBounds:new LineBasicMaterial({color:0xe7bd68})};
function log(s:string){const p=document.createElement("p");p.textContent=s;logEl.prepend(p);while(logEl.children.length>16)logEl.lastElementChild?.remove();}
function resetDiagnostics(){diagnosticClasses=createClassDiagnostics();diagnosticSamples=[];diagnosticCounters={decisions:0,pathRequests:0,pathFailures:0,attacks:0,kills:0,pushes:0,heals:0,targetInvalidations:0};diagnosticSampleAt=1;previousDiagnosticPositions=new Map(context.units.map(u=>[u.id,{x:u.x,z:u.z}]));diagnosticStartAt=Date.now();}
function captureDiagnosticSample(){
 const blue=context.units.filter(u=>u.alive&&u.side==="blue"),red=context.units.filter(u=>u.alive&&u.side==="red");
 const rows:UnitDiagnostic[]=[...blue,...red].map(u=>{
  const prev=previousDiagnosticPositions.get(u.id),moved=prev?Math.hypot(u.x-prev.x,u.z-prev.z):0,enemyList=u.side==="blue"?red:blue;
  let nearest=Infinity;for(const e of enemyList){const d=dist(u,e);if(d<nearest)nearest=d;}
  const target=u.targetId===null?null:findUnit(u.targetId),targetDistance=target&&target.alive?dist(u,target):null;
  const {diagnostic,kind,cooldown}=u;
  const {decisionReason,lastDecision,lastDecisionTime,movementBlockReason,movementBlockedDuration}=diagnostic;
  const blocked=diagnostic.movementRequested&&movementBlockedDuration>=.5;
  const stuck=blocked;
  const inAttackRange=targetDistance!==null&&target!==null&&target!==undefined&&targetDistance<=context.config.unitDefinitions[kind].range+context.config.unitDefinitions[target.kind].radius*.45;

  if(blocked){diagnosticClasses[kind].blocked++;}
  previousDiagnosticPositions.set(u.id,{x:u.x,z:u.z});
  return {decisionReason,attackRange:context.config.unitDefinitions[kind].range,inAttackRange,attackCooldownRemaining:+Math.max(0,cooldown).toFixed(2),lastDecision,lastDecisionTime:lastDecisionTime===null?null:+lastDecisionTime.toFixed(2),movementBlockReason,movementBlockedDuration:+movementBlockedDuration.toFixed(2),blocked,id:u.id,side:u.side,kind:u.kind,groupId:u.groupId,x:+u.x.toFixed(2),z:+u.z.toFixed(2),hp:+u.hp.toFixed(1),targetId:u.targetId,targetDistance:targetDistance===null?null:+targetDistance.toFixed(2),nearestEnemyDistance:Number.isFinite(nearest)?+nearest.toFixed(2):null,routeRemaining:Math.max(0,u.route.length-u.routeIndex),speed:+Math.hypot(u.vx,u.vz).toFixed(2),movementSinceLastSample:+moved.toFixed(2),stuck,lastKnownAge:u.lastKnownTarget?+(context.elapsed-u.lastKnownAt).toFixed(2):null};
 });
 const groups:GroupDiagnostic[]=context.battleGroups.map(g=>{const members=g.memberIds.map(findUnit).filter((u):u is UnitState=>!!u&&u.alive);return {id:g.id,side:g.side,alive:members.length,engaged:g.engaged,contactRatio:+g.contactRatio.toFixed(3),combatMemoryRemaining:+Math.max(0,g.combatUntil-context.elapsed).toFixed(2),anchor:{x:+g.anchor.x.toFixed(2),z:+g.anchor.z.toFixed(2)},bounds:{x:+g.pos.x.toFixed(2),z:+g.pos.z.toFixed(2),width:+g.size.x.toFixed(2),depth:+g.size.z.toFixed(2)},moving:members.filter(u=>Math.hypot(u.vx,u.vz)>.15).length,withTargets:members.filter(u=>u.targetId!==null).length,stuck:rows.filter(u=>u.groupId===g.id&&u.stuck).length,attacking:rows.filter(u=>u.groupId===g.id&&u.decisionReason==="attacking").length,holdingAttackRange:rows.filter(u=>u.groupId===g.id&&u.decisionReason==="holding_attack_range").length,blocked:rows.filter(u=>u.groupId===g.id&&u.blocked).length,withoutTargets:members.filter(u=>u.targetId===null).length};});
 diagnosticSamples.push({time:+context.elapsed.toFixed(2),speed:simulationSpeed,alive:{blue:blue.length,red:red.length},events:{...diagnosticCounters},classes:diagnosticClasses,blocked:rows.filter(u=>u.blocked).length,units:rows,groups});
 diagnosticClasses=createClassDiagnostics();
 diagnosticCounters={decisions:0,pathRequests:0,pathFailures:0,attacks:0,kills:0,pushes:0,heals:0,targetInvalidations:0};if(diagnosticSamples.length>1200)diagnosticSamples.shift();
}
function downloadDiagnostics(){
 const report={format:"shieldwall-battle-diagnostics",version:"0.6.0",generatedAt:new Date().toISOString(),startedAt:new Date(diagnosticStartAt).toISOString(),simulation:{fixedStep:context.config.fixedStep,tacticalDecisionInterval:1,speedAtExport:simulationSpeed,elapsedSeconds:+context.elapsed.toFixed(2),paused,finished:context.finished,winner:context.winner},configuration:{armySize:context.config.armySize,spatialCellSize:context.config.spatialCellSize,separationCellSize:context.config.separationCellSize,unitCount:context.units.length,groupCount:context.battleGroups.length},samples:diagnosticSamples,finalState:{alive:{blue:context.units.filter(u=>u.alive&&u.side==="blue").length,red:context.units.filter(u=>u.alive&&u.side==="red").length},units:context.units.map(u=>({id:u.id,side:u.side,kind:u.kind,groupId:u.groupId,alive:u.alive,hp:+u.hp.toFixed(1),x:+u.x.toFixed(2),z:+u.z.toFixed(2),targetId:u.targetId,routeRemaining:Math.max(0,u.route.length-u.routeIndex)}))}};
 const blob=new Blob([JSON.stringify(report,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="shieldwall-diagnostics-"+new Date().toISOString().replace(/[:.]/g,"-")+".json";a.click();URL.revokeObjectURL(url);log("Диагностический лог скачан.");
}

function reset(count:number){
 for(const visual of unitVisuals.values()){disposeUnitVisual(visual);}
 unitVisuals.clear();paused=false;accumulator=0;selectedId=null;logEl.innerHTML="";clearDebug();
 resetSimulation(context,{...context.config,armySize:count});
 for(const unit of context.units){
  const visual=createUnitVisual({unit,definition:context.config.unitDefinitions[unit.kind],visualDefinition:unitVisualDefinitions[unit.kind],scene});

  unitVisuals.set(unit.id,visual);
 }
 resetDiagnostics();log(`Начался бой ${count} на ${count}. Групповое наступление + индивидуальный бой.`);
 (document.querySelector("#pause") as HTMLButtonElement).textContent="Пауза";document.querySelector("#status")!.textContent="ИДЁТ СРАЖЕНИЕ";
}
function dist(a:{x:number;z:number},b:{x:number;z:number}){return Math.hypot(b.x-a.x,b.z-a.z);}
const behaviorObserver:BehaviorObserver={
 onDecision:()=>{diagnosticCounters.decisions++;},
 onRoutePlanned:(_unit,{pathRequested,pathFailed})=>{
  diagnosticCounters.pathRequests+=Number(pathRequested);
  diagnosticCounters.pathFailures+=Number(pathFailed);
 },
 onTargetInvalidated:()=>{diagnosticCounters.targetInvalidations++;}
};
const combatObserver:CombatObserver={
 onAttack:({kind})=>{
  diagnosticCounters.attacks++;
  diagnosticClasses[kind].attacks++;
 },
 onPush:()=>{diagnosticCounters.pushes++;},
 onKill:({kind})=>{
  diagnosticCounters.kills++;
  diagnosticClasses[kind].kills++;
 },
 onHeal:()=>{diagnosticCounters.heals++;}
};
const simulationObserver:SimulationObserver={
 ...behaviorObserver,
 ...combatObserver,
 onAttackStop:({kind})=>{diagnosticClasses[kind].attackStops++;},
 onDeath:({id})=>{unitVisuals.get(id)!.mesh.visible=false;log("Подразделение уничтожено.");},
 onHealed:(_unit,_target,amount)=>{
  if(logThrottle<=0){log(`Лекарь восстановил ${Math.round(amount)} HP.`);logThrottle=.3;}
 },
 onBattleFinished:({winner})=>{
  document.querySelector("#status")!.textContent=winner==="blue"?"ПОБЕДА СИНИХ":"ПОБЕДА КРАСНЫХ";
  log(winner==="blue"?"Победа синей армии":"Победа красной армии");
 },
 onStepCompleted:({elapsed},dt)=>{
  if(elapsed>=diagnosticSampleAt){captureDiagnosticSample();diagnosticSampleAt=Math.floor(elapsed)+1;}
  logThrottle=Math.max(0,logThrottle-dt);
 }
};
function clearDebug(){
 while(debugGroup.children.length){
  const o=debugGroup.children[0]!;
  debugGroup.remove(o);
  const obj=o as Object3D & {geometry?:BufferGeometry};
  obj.geometry?.dispose();
 }
}
function drawDebug(){
 clearDebug();if(!(document.querySelector("#debug") as HTMLInputElement).checked)return;
 const selected=selectedId===null?null:findUnit(selectedId);const u=selected?.alive?selected:undefined;if(!u)return;
 const points:Vector3[]=[new Vector3(u.x,.12,u.z)];
 for(let i=u.routeIndex;i<u.route.length;i++){const p=axialToWorld(u.route[i]!,context.config);points.push(new Vector3(p.x,.12,p.z));}
 if(points.length>1){const line=new Line(new BufferGeometry().setFromPoints(points),debugMaterials.route);debugGroup.add(line);}
 const group=context.battleGroups.find(v=>v.id===u.groupId);
 if(group){const box=new BoxGeometry(group.size.x,.8,group.size.z),edges=new EdgesGeometry(box);box.dispose();const bounds=new LineSegments(edges,debugMaterials.groupBounds);bounds.position.set(group.pos.x,.5,group.pos.z);debugGroup.add(bounds);}
 const slot=groupSlot(context,u),anchorMarker=new Mesh(new RingGeometry(.32,.4,24),new MeshBasicMaterial({color:0xe7bd68,side:DoubleSide}));
 anchorMarker.rotation.x=-Math.PI/2;anchorMarker.position.set(slot.x,.08,slot.z);debugGroup.add(anchorMarker);
 const hexGeo=new BufferGeometry();const verts:number[]=[];
 for(const k of u.visibleHexes){const [q,r]=k.split(",").map(Number),p=axialToWorld({q:q!,r:r!},context.config);for(let i=0;i<6;i++){const a=i*Math.PI/3,b=(i+1)*Math.PI/3;verts.push(p.x+context.config.hexSize*Math.cos(a),.035,p.z+context.config.hexSize*Math.sin(a),p.x+context.config.hexSize*Math.cos(b),.035,p.z+context.config.hexSize*Math.sin(b));}}
 hexGeo.setAttribute("position",new Float32BufferAttribute(verts,3));debugGroup.add(new LineSegments(hexGeo,debugMaterials.hex));
}
function updateInspect(){
 const selected=selectedId===null?null:findUnit(selectedId);const u=selected?.alive?selected:undefined;const el=document.querySelector("#inspect")!;
 if(!u){el.textContent="Выбери бойца на поле";return;}
 const group=context.battleGroups.find(g=>g.id===u.groupId);el.innerHTML=`<b>#${u.id} · ${u.kind}</b><br>Группа: ${u.groupId}${group?` · контакт ${Math.round(group.contactRatio*100)}% · AABB ${group.size.x.toFixed(1)}×${group.size.y.toFixed(1)}×${group.size.z.toFixed(1)}`:``}<br>Команда: ${u.side==="blue"?"синяя":"красная"}<br>Здоровье: ${Math.round(u.hp)} / ${u.max}<br>Цель: ${u.targetId??"нет"}<br>Маршрут: ${Math.max(0,u.route.length-u.routeIndex)} гексов<br>Видимые гексы: ${u.visibleHexes.size}<br>Следующее решение: ${Math.max(0,u.nextThinkAt-context.elapsed).toFixed(1)} сек.`;
}
function updateUI(){
 const blue=context.units.filter(u=>u.alive&&u.side==="blue"),red=context.units.filter(u=>u.alive&&u.side==="red");
 const totalB=context.units.filter(u=>u.side==="blue"),totalR=context.units.filter(u=>u.side==="red");
 const ratio=(arr:UnitState[])=>arr.reduce((s,u)=>s+u.hp,0)/Math.max(1,arr.reduce((s,u)=>s+u.max,0));
 document.querySelector("#blue-count")!.textContent=String(blue.length);document.querySelector("#red-count")!.textContent=String(red.length);
 document.querySelector("#blue-health-label")!.textContent=`${blue.length} / ${totalB.length}`;document.querySelector("#red-health-label")!.textContent=`${red.length} / ${totalR.length}`;
 (document.querySelector("#blue-health") as HTMLElement).style.width=`${ratio(totalB)*100}%`;(document.querySelector("#red-health") as HTMLElement).style.width=`${ratio(totalR)*100}%`;
 document.querySelector("#time")!.textContent=`${String(Math.floor(context.elapsed/60)).padStart(2,"0")}:${String(Math.floor(context.elapsed%60)).padStart(2,"0")}`;document.querySelector("#speed-label")!.textContent=`${simulationSpeed}×`;updateInspect();
}
function resize(){const w=mount.clientWidth,h=mount.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);}
window.addEventListener("resize",resize);resize();
const raycaster=new Raycaster(),mouse=new Vector2();
renderer.domElement.addEventListener("pointerdown",(e:PointerEvent)=>{if((e.target as HTMLElement).dataset.dragging)return;mouse.x=(e.offsetX/mount.clientWidth)*2-1;mouse.y=-(e.offsetY/mount.clientHeight)*2+1;raycaster.setFromCamera(mouse,camera);const hits=raycaster.intersectObjects(context.units.filter(u=>u.alive).map(u=>unitVisuals.get(u.id)!.mesh),true);if(hits.length){let obj:Object3D|null=hits[0]!.object;while(obj&&!context.units.some(u=>unitVisuals.get(u.id)!.mesh===obj))obj=obj.parent;const u=context.units.find(v=>unitVisuals.get(v.id)!.mesh===obj);if(u){selectedId=u.id;drawDebug();updateInspect();}}});
let dragging=false,lastX=0,lastY=0;
renderer.domElement.addEventListener("pointerdown",(e:PointerEvent)=>{dragging=true;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);});
renderer.domElement.addEventListener("pointerup",()=>dragging=false);
renderer.domElement.addEventListener("pointermove",(e:PointerEvent)=>{if(!dragging)return;const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;camera.position.x-=dx*.035;camera.position.z+=dy*.035;camera.lookAt(camera.position.x,0,camera.position.z-37);});
renderer.domElement.addEventListener("wheel",(e:WheelEvent)=>{camera.position.y=MathUtils.clamp(camera.position.y+e.deltaY*.025,23,65);camera.lookAt(camera.position.x,0,camera.position.z-37);},{passive:true});
(document.querySelector("#pause") as HTMLButtonElement).addEventListener("click",()=>{paused=!paused;(document.querySelector("#pause") as HTMLButtonElement).textContent=paused?"Продолжить":"Пауза";document.querySelector("#status")!.textContent=paused?"ПАУЗА":"ИДЁТ СРАЖЕНИЕ";});
(document.querySelector("#reset") as HTMLButtonElement).addEventListener("click",()=>reset(Number((document.querySelector("#army-size") as HTMLSelectElement).value)));
(document.querySelector("#export-log") as HTMLButtonElement).addEventListener("click",downloadDiagnostics);
(document.querySelector("#sim-speed") as HTMLSelectElement).addEventListener("change",(e)=>{simulationSpeed=Number((e.currentTarget as HTMLSelectElement).value) as 1|2|4;document.querySelector("#speed-label")!.textContent=`${simulationSpeed}×`;log(`Скорость симуляции: ${simulationSpeed}×`);});
(document.querySelector("#army-size") as HTMLSelectElement).addEventListener("change",()=>reset(Number((document.querySelector("#army-size") as HTMLSelectElement).value)));
(document.querySelector("#debug") as HTMLInputElement).addEventListener("change",drawDebug);
reset(20);
let last=performance.now(),uiClock=0;
function frame(now:number){
 const dt=Math.min((now-last)/1000,.1);last=now;// Simulation time is accelerated by feeding more fixed 20 Hz steps into the accumulator.
 // Rendering remains tied to requestAnimationFrame and is never sped up.
 if(!paused&&!context.finished){accumulator+=dt*simulationSpeed;while(accumulator>=context.config.fixedStep){simulationStep(context,context.config.fixedStep,simulationObserver);accumulator-=context.config.fixedStep;}}
 for(const u of context.units){
  // Army creation registers exactly one visual per unit before frames run.
  const {mesh,bar}=unitVisuals.get(u.id)!;
  const ratio=Math.max(0,u.hp/u.max);

  mesh.position.set(u.x,0,u.z);
  mesh.visible=u.alive;
  bar.scale.x=ratio;
  bar.position.x=-.41*(1-ratio);
  (bar.material as MeshBasicMaterial).color.set(ratio>.5?0x79c77a:ratio>.25?0xe2b65d:0xd95e55);
 }
 renderer.render(scene,camera);uiClock+=dt;if(uiClock>.2){updateUI();if((document.querySelector("#debug") as HTMLInputElement).checked)drawDebug();uiClock=0;}requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
