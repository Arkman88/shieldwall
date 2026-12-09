import * as THREE from "three";
import {createClassDiagnostics,type ClassDiagnostic} from "./createClassDiagnostics";
import "./style.css";

type Side="blue"|"red";
type Kind="infantry"|"spearman"|"cavalry"|"archer"|"healer";
type Hex={q:number;r:number};
type BattleGroup={id:number;side:Side;anchor:{x:number;z:number};pos:{x:number;y:number;z:number};size:{x:number;y:number;z:number};memberIds:number[];engaged:boolean;contactRatio:number;combatUntil:number};
type Def={hp:number;dmg:number;speed:number;range:number;rate:number;radius:number;vision:number;heal?:number;push?:number;color:number};
type DecisionReason="approaching"|"attacking"|"holding_attack_range"|"repositioning"|"searching_target"|"following_last_known"|"blocked"|"idle"|"unknown";
type MovementBlockReason="none"|"attack_range"|"combat_lock"|"path_unavailable"|"route_endpoint_reached"|"separation"|"collision"|"unknown";
type UnitDiagnosticState={decisionReason:DecisionReason;lastDecision:DecisionReason;lastDecisionTime:number|null;movementBlockReason:MovementBlockReason;movementBlockedDuration:number;movementRequested:boolean;holdingAttackRange:boolean;stepX:number;stepZ:number};
type Unit={
 diagnostic:UnitDiagnosticState;id:number;side:Side;kind:Kind;x:number;z:number;vx:number;vz:number;knockVx:number;knockVz:number;groupId:number;formationOffset:{x:number;z:number};
 hp:number;max:number;cooldown:number;targetId:number|null;route:Hex[];routeIndex:number;routeTaskKey:string;directApproachKey:string|null;
 nextThinkAt:number;visibleHexes:Set<string>;knocked:Set<number>;alive:boolean;lastKnownAt:number;
 mesh:THREE.Group;bar:THREE.Mesh;attackFlash:number;lastKnownTarget:{x:number;z:number;side:Side}|null;
};
const defs:Record<Kind,Def>={
 infantry:{hp:150,dmg:15,speed:2.25,range:1.35,rate:.9,radius:.43,vision:10,color:0xb9c4ce},
 spearman:{hp:112,dmg:13,speed:2.35,range:1.95,rate:1,radius:.42,vision:11,push:1.15,color:0x79b9e5},
 cavalry:{hp:180,dmg:22,speed:3.45,range:1.65,rate:1.15,radius:.58,vision:14,push:1.45,color:0xd4ad5b},
 archer:{hp:88,dmg:11,speed:1.95,range:8.2,rate:1.35,radius:.38,vision:15,color:0x83b77b},
 healer:{hp:78,dmg:2,speed:2.2,range:1.25,rate:1.45,radius:.38,vision:10,heal:18,color:0x58b8a6}
};
const HEX_SIZE=1.05,STEP=1/20,ARENA={x:29,z:17};
const SPATIAL_CELL_SIZE=4;
const SEPARATION_CELL_SIZE=1.5;
type SpatialIndex=Map<string,Unit[]>;
const spatialKey=(x:number,z:number,size:number)=>`${Math.floor(x/size)},${Math.floor(z/size)}`;
function buildSpatialIndex(source:Unit[],cellSize=SPATIAL_CELL_SIZE):SpatialIndex{
 const index:SpatialIndex=new Map();
 for(const u of source){if(!u.alive)continue;const k=spatialKey(u.x,u.z,cellSize),bucket=index.get(k);if(bucket)bucket.push(u);else index.set(k,[u]);}
 return index;
}
function querySpatial(index:SpatialIndex,x:number,z:number,radius:number,cellSize=SPATIAL_CELL_SIZE):Unit[]{
 const minX=Math.floor((x-radius)/cellSize),maxX=Math.floor((x+radius)/cellSize),minZ=Math.floor((z-radius)/cellSize),maxZ=Math.floor((z+radius)/cellSize),found:Unit[]=[],seen=new Set<number>();
 for(let cx=minX;cx<=maxX;cx++)for(let cz=minZ;cz<=maxZ;cz++){for(const u of index.get(`${cx},${cz}`)??[]){if(!seen.has(u.id)){seen.add(u.id);found.push(u);}}}
 return found;
}
const mount=document.querySelector<HTMLDivElement>("#battle")!;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x18221e);
const camera=new THREE.PerspectiveCamera(43,1,.1,180);camera.position.set(0,39,37);camera.lookAt(0,0,0);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;mount.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xd7e2e2,0x35372a,2));
const sun=new THREE.DirectionalLight(0xffe5c3,2.1);sun.position.set(-13,28,16);sun.castShadow=true;scene.add(sun);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(62,38),new THREE.MeshStandardMaterial({color:0x46523e,roughness:1}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const gridHelper=new THREE.GridHelper(62,31,0x8a8c6d,0x68715a);gridHelper.position.y=.015;scene.add(gridHelper);
const wallMat=new THREE.MeshStandardMaterial({color:0x5b4a34});
for(const [x,z,sx,sz] of [[0,-19.2,63,.55],[0,19.2,63,.55],[-31.2,0,.55,38],[31.2,0,.55,38]] as [number,number,number,number][]){const w=new THREE.Mesh(new THREE.BoxGeometry(sx,.65,sz),wallMat);w.position.set(x,.32,z);scene.add(w);}
let units:Unit[]=[];let battleGroups:BattleGroup[]=[];let tacticalSpatialIndex:SpatialIndex=new Map();let unitById=new Map<number,Unit>();
type DiagnosticCounters={decisions:number;pathRequests:number;pathFailures:number;attacks:number;kills:number;pushes:number;heals:number;targetInvalidations:number};
type UnitDiagnostic={id:number;side:Side;kind:Kind;groupId:number;x:number;z:number;hp:number;targetId:number|null;targetDistance:number|null;nearestEnemyDistance:number|null;routeRemaining:number;speed:number;movementSinceLastSample:number;stuck:boolean;lastKnownAge:number|null;decisionReason:DecisionReason;attackRange:number;inAttackRange:boolean;attackCooldownRemaining:number;lastDecision:DecisionReason;lastDecisionTime:number|null;movementBlockReason:MovementBlockReason;movementBlockedDuration:number;blocked:boolean};
type GroupDiagnostic={id:number;side:Side;alive:number;engaged:boolean;contactRatio:number;combatMemoryRemaining:number;anchor:{x:number;z:number};bounds:{x:number;z:number;width:number;depth:number};moving:number;withTargets:number;stuck:number;attacking:number;holdingAttackRange:number;blocked:number;withoutTargets:number};
type DiagnosticSample={time:number;speed:1|2|4;alive:{blue:number;red:number};events:DiagnosticCounters;classes:Record<Kind,ClassDiagnostic>;blocked:number;units:UnitDiagnostic[];groups:GroupDiagnostic[]};
let diagnosticClasses=createClassDiagnostics();
let diagnosticSamples:DiagnosticSample[]=[];
let diagnosticCounters:DiagnosticCounters={decisions:0,pathRequests:0,pathFailures:0,attacks:0,kills:0,pushes:0,heals:0,targetInvalidations:0};
let diagnosticSampleAt=1;let previousDiagnosticPositions=new Map<number,{x:number;z:number}>();let diagnosticStartAt=Date.now();

function findUnit(id:number){return unitById.get(id);}let nextId=1;let nextGroupId=1;let elapsed=0;let simulationSpeed:1|2|4=1;let paused=false;let finished=false;let winner:Side|null=null;let accumulator=0;let logThrottle=0;let selectedId:number|null=null;
const logEl=document.querySelector<HTMLDivElement>("#log")!;
const debugGroup=new THREE.Group();scene.add(debugGroup);
const debugMaterials={route:new THREE.LineBasicMaterial({color:0x6bd6e5}),vision:new THREE.MeshBasicMaterial({color:0x62b9a0,transparent:true,opacity:.12,side:THREE.DoubleSide}),hex:new THREE.LineBasicMaterial({color:0x64806f,transparent:true,opacity:.3}),groupBounds:new THREE.LineBasicMaterial({color:0xe7bd68})};
function log(s:string){const p=document.createElement("p");p.textContent=s;logEl.prepend(p);while(logEl.children.length>16)logEl.lastElementChild?.remove();}
function resetDiagnostics(){diagnosticClasses=createClassDiagnostics();diagnosticSamples=[];diagnosticCounters={decisions:0,pathRequests:0,pathFailures:0,attacks:0,kills:0,pushes:0,heals:0,targetInvalidations:0};diagnosticSampleAt=1;previousDiagnosticPositions=new Map(units.map(u=>[u.id,{x:u.x,z:u.z}]));diagnosticStartAt=Date.now();}
function captureDiagnosticSample(){
 const blue=units.filter(u=>u.alive&&u.side==="blue"),red=units.filter(u=>u.alive&&u.side==="red");
 const rows:UnitDiagnostic[]=[...blue,...red].map(u=>{
  const prev=previousDiagnosticPositions.get(u.id),moved=prev?Math.hypot(u.x-prev.x,u.z-prev.z):0,enemyList=u.side==="blue"?red:blue;
  let nearest=Infinity;for(const e of enemyList){const d=dist(u,e);if(d<nearest)nearest=d;}
  const target=u.targetId===null?null:findUnit(u.targetId),targetDistance=target&&target.alive?dist(u,target):null;
  const {diagnostic,kind,cooldown}=u;
  const {decisionReason,lastDecision,lastDecisionTime,movementBlockReason,movementBlockedDuration}=diagnostic;
  const blocked=diagnostic.movementRequested&&movementBlockedDuration>=.5;
  const stuck=blocked;
  const inAttackRange=targetDistance!==null&&target!==null&&target!==undefined&&targetDistance<=defs[kind].range+defs[target.kind].radius*.45;

  if(blocked){diagnosticClasses[kind].blocked++;}
  previousDiagnosticPositions.set(u.id,{x:u.x,z:u.z});
  return {decisionReason,attackRange:defs[kind].range,inAttackRange,attackCooldownRemaining:+Math.max(0,cooldown).toFixed(2),lastDecision,lastDecisionTime:lastDecisionTime===null?null:+lastDecisionTime.toFixed(2),movementBlockReason,movementBlockedDuration:+movementBlockedDuration.toFixed(2),blocked,id:u.id,side:u.side,kind:u.kind,groupId:u.groupId,x:+u.x.toFixed(2),z:+u.z.toFixed(2),hp:+u.hp.toFixed(1),targetId:u.targetId,targetDistance:targetDistance===null?null:+targetDistance.toFixed(2),nearestEnemyDistance:Number.isFinite(nearest)?+nearest.toFixed(2):null,routeRemaining:Math.max(0,u.route.length-u.routeIndex),speed:+Math.hypot(u.vx,u.vz).toFixed(2),movementSinceLastSample:+moved.toFixed(2),stuck,lastKnownAge:u.lastKnownTarget?+(elapsed-u.lastKnownAt).toFixed(2):null};
 });
 const groups:GroupDiagnostic[]=battleGroups.map(g=>{const members=g.memberIds.map(findUnit).filter((u):u is Unit=>!!u&&u.alive);return {id:g.id,side:g.side,alive:members.length,engaged:g.engaged,contactRatio:+g.contactRatio.toFixed(3),combatMemoryRemaining:+Math.max(0,g.combatUntil-elapsed).toFixed(2),anchor:{x:+g.anchor.x.toFixed(2),z:+g.anchor.z.toFixed(2)},bounds:{x:+g.pos.x.toFixed(2),z:+g.pos.z.toFixed(2),width:+g.size.x.toFixed(2),depth:+g.size.z.toFixed(2)},moving:members.filter(u=>Math.hypot(u.vx,u.vz)>.15).length,withTargets:members.filter(u=>u.targetId!==null).length,stuck:rows.filter(u=>u.groupId===g.id&&u.stuck).length,attacking:rows.filter(u=>u.groupId===g.id&&u.decisionReason==="attacking").length,holdingAttackRange:rows.filter(u=>u.groupId===g.id&&u.decisionReason==="holding_attack_range").length,blocked:rows.filter(u=>u.groupId===g.id&&u.blocked).length,withoutTargets:members.filter(u=>u.targetId===null).length};});
 diagnosticSamples.push({time:+elapsed.toFixed(2),speed:simulationSpeed,alive:{blue:blue.length,red:red.length},events:{...diagnosticCounters},classes:diagnosticClasses,blocked:rows.filter(u=>u.blocked).length,units:rows,groups});
 diagnosticClasses=createClassDiagnostics();
 diagnosticCounters={decisions:0,pathRequests:0,pathFailures:0,attacks:0,kills:0,pushes:0,heals:0,targetInvalidations:0};if(diagnosticSamples.length>1200)diagnosticSamples.shift();
}
function downloadDiagnostics(){
 const report={format:"shieldwall-battle-diagnostics",version:"0.6.0",generatedAt:new Date().toISOString(),startedAt:new Date(diagnosticStartAt).toISOString(),simulation:{fixedStep:STEP,tacticalDecisionInterval:1,speedAtExport:simulationSpeed,elapsedSeconds:+elapsed.toFixed(2),paused,finished,winner},configuration:{armySize:Number((document.querySelector("#army-size") as HTMLSelectElement).value),spatialCellSize:SPATIAL_CELL_SIZE,separationCellSize:SEPARATION_CELL_SIZE,unitCount:units.length,groupCount:battleGroups.length},samples:diagnosticSamples,finalState:{alive:{blue:units.filter(u=>u.alive&&u.side==="blue").length,red:units.filter(u=>u.alive&&u.side==="red").length},units:units.map(u=>({id:u.id,side:u.side,kind:u.kind,groupId:u.groupId,alive:u.alive,hp:+u.hp.toFixed(1),x:+u.x.toFixed(2),z:+u.z.toFixed(2),targetId:u.targetId,routeRemaining:Math.max(0,u.route.length-u.routeIndex)}))}};
 const blob=new Blob([JSON.stringify(report,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="shieldwall-diagnostics-"+new Date().toISOString().replace(/[:.]/g,"-")+".json";a.click();URL.revokeObjectURL(url);log("Диагностический лог скачан.");
}

function key(h:Hex){return `${h.q},${h.r}`;}
function axialToWorld(h:Hex){return {x:HEX_SIZE*Math.sqrt(3)*(h.q+h.r/2),z:HEX_SIZE*1.5*h.r};}
function worldToAxial(x:number,z:number):Hex{
 const q=(Math.sqrt(3)/3*x-z/3)/HEX_SIZE,r=(2/3*z)/HEX_SIZE;
 let cx=q,cz=r,cy=-cx-cz;let rx=Math.round(cx),ry=Math.round(cy),rz=Math.round(cz);
 const xDiff=Math.abs(rx-cx),yDiff=Math.abs(ry-cy),zDiff=Math.abs(rz-cz);
 if(xDiff>yDiff&&xDiff>zDiff)rx=-ry-rz;else if(yDiff>zDiff)ry=-rx-rz;else rz=-rx-ry;
 return {q:rx,r:rz};
}
const dirs:Hex[]=[{q:1,r:0},{q:1,r:-1},{q:0,r:-1},{q:-1,r:0},{q:-1,r:1},{q:0,r:1}];
function hexDistance(a:Hex,b:Hex){return (Math.abs(a.q-b.q)+Math.abs(a.q+a.r-b.q-b.r)+Math.abs(a.r-b.r))/2;}
function inBounds(h:Hex){const p=axialToWorld(h);return Math.abs(p.x)<ARENA.x-1&&Math.abs(p.z)<ARENA.z-1;}
function makeUnit(side:Side,kind:Kind,x:number,z:number,groupId:number,formationOffset:{x:number;z:number}):Unit{
 const def=defs[kind],g=new THREE.Group(),team=side==="blue"?0x4f99d0:0xc45c54;
 const body=new THREE.Mesh(new THREE.CylinderGeometry(def.radius*.76,def.radius,.78,9),new THREE.MeshStandardMaterial({color:team,roughness:.8}));body.position.y=.42;body.castShadow=true;g.add(body);
 const head=new THREE.Mesh(new THREE.SphereGeometry(def.radius*.34,8,6),new THREE.MeshStandardMaterial({color:0xd9bd91}));head.position.y=.93;g.add(head);
 const badge=new THREE.Mesh(new THREE.BoxGeometry(.13,.62,.13),new THREE.MeshStandardMaterial({color:def.color,emissive:def.color,emissiveIntensity:.12}));badge.position.y=.5;g.add(badge);
 if(kind==="cavalry"){const horse=new THREE.Mesh(new THREE.BoxGeometry(.78,.5,1.05),new THREE.MeshStandardMaterial({color:0x796247}));horse.position.y=.35;g.add(horse);}
 const bg=new THREE.Mesh(new THREE.PlaneGeometry(.82,.065),new THREE.MeshBasicMaterial({color:0x211d19,side:THREE.DoubleSide}));bg.rotation.x=-Math.PI/2;bg.position.set(0,1.2,0);g.add(bg);
 const bar=new THREE.Mesh(new THREE.PlaneGeometry(.82,.05),new THREE.MeshBasicMaterial({color:0x7dc77a,side:THREE.DoubleSide}));bar.rotation.x=-Math.PI/2;bar.position.set(0,1.21,0);g.add(bar);scene.add(g);
 return {diagnostic:{decisionReason:"unknown",lastDecision:"unknown",lastDecisionTime:null,movementBlockReason:"none",movementBlockedDuration:0,movementRequested:false,holdingAttackRange:false,stepX:x,stepZ:z},id:nextId++,side,kind,x,z,vx:0,vz:0,knockVx:0,knockVz:0,groupId,formationOffset,hp:def.hp,max:def.hp,cooldown:.2+(nextId%5)*.09,targetId:null,route:[],routeIndex:0,routeTaskKey:"",directApproachKey:null,nextThinkAt:((nextId%20)/20),visibleHexes:new Set(),knocked:new Set(),alive:true,mesh:g,bar,attackFlash:0,lastKnownTarget:null,lastKnownAt:-Infinity};
}
function makeArmy(side:Side,count:number){
 const kinds:Kind[]=["spearman","infantry","infantry","spearman","infantry","cavalry","archer","infantry","spearman","infantry","archer","healer","infantry","cavalry","infantry","archer","infantry","spearman","healer","infantry"];
 const rows=Math.ceil(count/5),dir=side==="blue"?1:-1,origin=side==="blue"?-23:23;
 // Five parallel files form the army frontage. Each file is a technical battle group.
 for(let col=0;col<5;col++){
  const groupId=nextGroupId++;
  const anchorX=origin+dir*(col*.82);
  const group:BattleGroup={id:groupId,side,anchor:{x:anchorX,z:0},pos:{x:anchorX,y:0,z:0},size:{x:1,y:1,z:1},memberIds:[],engaged:false,contactRatio:0,combatUntil:0};
  battleGroups.push(group);
  for(let row=0;row<rows;row++){
   const i=row*5+col;if(i>=count)continue;
   const offset={x:0,z:(row-(rows-1)/2)*1.28};
   const unit=makeUnit(side,kinds[i%kinds.length]!,anchorX+offset.x,offset.z,groupId,offset);
   units.push(unit);group.memberIds.push(unit.id);
  }
 }
}
function reset(count:number){
 for(const u of units)scene.remove(u.mesh);units=[];battleGroups=[];nextId=1;nextGroupId=1;elapsed=0;paused=false;finished=false;winner=null;accumulator=0;selectedId=null;logEl.innerHTML="";clearDebug();
 makeArmy("blue",count);makeArmy("red",count);unitById=new Map(units.map(u=>[u.id,u]));tacticalSpatialIndex=buildSpatialIndex(units);resetDiagnostics();log(`Начался бой ${count} на ${count}. Групповое наступление + индивидуальный бой.`);
 (document.querySelector("#pause") as HTMLButtonElement).textContent="Пауза";document.querySelector("#status")!.textContent="ИДЁТ СРАЖЕНИЕ";
}
function dist(a:{x:number;z:number},b:{x:number;z:number}){return Math.hypot(b.x-a.x,b.z-a.z);}
function cellCenter(h:Hex){return axialToWorld(h);}
const occupancyCosts=new Map<string,number>();
function rebuildOccupancyCosts(){
 occupancyCosts.clear();
 for(const u of units){if(!u.alive)continue;const h=worldToAxial(u.x,u.z),k=key(h);occupancyCosts.set(k,(occupancyCosts.get(k)??0)+(u.side==="blue"?3.0:2.0));}
}
function occupiedPenalty(h:Hex,_forUnit:Unit):number{
 return occupancyCosts.get(key(h))??0;
}
function findPath(start:{x:number;z:number},goal:{x:number;z:number},unit:Unit):Hex[]{
 const s=worldToAxial(start.x,start.z),g=worldToAxial(goal.x,goal.z);
 if(key(s)===key(g))return [g];
 const open:Hex[]=[s],came=new Map<string,string>(),gScore=new Map<string,number>([[key(s),0]]),fScore=new Map<string,number>([[key(s),hexDistance(s,g)]]);
 const closed=new Set<string>();let found=false,iterations=0;
 while(open.length&&iterations++<900){
  open.sort((a,b)=>(fScore.get(key(a))??Infinity)-(fScore.get(key(b))??Infinity));
  const current=open.shift()!,ck=key(current);
  if(ck===key(g)){found=true;break;}if(closed.has(ck))continue;closed.add(ck);
  for(const d of dirs){const n={q:current.q+d.q,r:current.r+d.r},nk=key(n);if(!inBounds(n)||closed.has(nk))continue;
   const tentative=(gScore.get(ck)??Infinity)+1+occupiedPenalty(n,unit);
   if(tentative<(gScore.get(nk)??Infinity)){came.set(nk,ck);gScore.set(nk,tentative);fScore.set(nk,tentative+hexDistance(n,g));if(!open.some(v=>key(v)===nk))open.push(n);}
  }
 }
 if(!found)return [];
 const path:Hex[]=[];let cur=key(g);path.push(g);
 while(came.has(cur)){cur=came.get(cur)!;const [q,r]=cur.split(",").map(Number);path.push({q:q!,r:r!});}
 return path.reverse();
}
function collectVisible(u:Unit):{enemies:Unit[];allies:Unit[]}{
 const def=defs[u.kind],center=worldToAxial(u.x,u.z),radius=Math.ceil(def.vision/(HEX_SIZE*1.5));
 u.visibleHexes.clear();
 for(let dq=-radius;dq<=radius;dq++)for(let dr=-radius;dr<=radius;dr++){
  const h={q:center.q+dq,r:center.r+dr};if(hexDistance(center,h)*HEX_SIZE*1.5>def.vision+HEX_SIZE)continue;u.visibleHexes.add(key(h));
 }
 const enemies:Unit[]=[],allies:Unit[]=[];
 const candidates=querySpatial(tacticalSpatialIndex,u.x,u.z,def.vision+SPATIAL_CELL_SIZE);
 for(const other of candidates){if(!other.alive||other.id===u.id)continue;const h=worldToAxial(other.x,other.z);if(!u.visibleHexes.has(key(h)))continue;(other.side===u.side?allies:enemies).push(other);}
 return {enemies,allies};
}
function approachPoint(u:Unit,target:Unit):{x:number;z:number}{
 const dx=target.x-u.x,dz=target.z-u.z,d=Math.hypot(dx,dz)||1,nx=dx/d,nz=dz/d;
 const tangent={x:-nz,z:nx};const same=querySpatial(tacticalSpatialIndex,target.x,target.z,3.5).filter(v=>v.alive&&v.side===u.side&&v.targetId===target.id).sort((a,b)=>a.id-b.id);
 const index=Math.max(0,same.findIndex(v=>v.id===u.id)),offset=([-1,0,1][index%3]??0)*(defs[target.kind].radius+defs[u.kind].radius*.85);
 const reach=Math.max(defs[u.kind].range*.82,defs[u.kind].radius+defs[target.kind].radius+.12);
 return {x:target.x-nx*reach+tangent.x*offset,z:target.z-nz*reach+tangent.z*offset};
}
const planMovementRoute=(u:Unit,{x,z}:Pick<Unit,"x"|"z">,targetId:number|null)=>{
 const endpoint=worldToAxial(x,z);
 const routeTaskKey=`${targetId??"last_known"}:${key(endpoint)}`;

 u.routeTaskKey=routeTaskKey;
 u.routeIndex=0;
 if(u.directApproachKey===routeTaskKey){
  // The grid part of this task is complete; continue toward its exact destination.
  u.route=[];
 }else {
  u.directApproachKey=null;
  diagnosticCounters.pathRequests++;
  u.route=findPath(u,{x,z},u);
  if(u.route.length===0){diagnosticCounters.pathFailures++;}
 }
};

function decide(u:Unit){
 if(!u.alive)return;diagnosticCounters.decisions++;u.diagnostic.lastDecisionTime=elapsed;
 const {enemies,allies}=collectVisible(u);
 const ownGroup=battleGroups.find(g=>g.id===u.groupId);
 const groupCombatActive=!!ownGroup&&ownGroup.combatUntil>elapsed;
 if(u.kind==="healer"){
  const wounded=allies.filter(a=>a.hp<a.max-1).sort((a,b)=>dist(u,a)-dist(u,b))[0];
  if(wounded){u.diagnostic.lastDecision="approaching";u.targetId=null;u.lastKnownTarget={x:wounded.x,z:wounded.z,side:wounded.side};u.lastKnownAt=elapsed;planMovementRoute(u,wounded,wounded.id);return;}
 }
 // A living assigned enemy remains the preferred target through temporary visibility loss.
 const currentCandidate=u.targetId===null?null:findUnit(u.targetId);
 const current=currentCandidate&&currentCandidate.alive&&currentCandidate.side!==u.side?currentCandidate:null;
 // After first contact, allow a wider reacquisition radius so knockback or local separation
 // does not make fighters abandon an engagement merely because the enemy moved a few metres.
 const acquireDistance=u.kind==="archer"?defs[u.kind].range+1.5:(groupCombatActive?defs[u.kind].vision:5.2);
 const visibleCandidates=enemies.filter(e=>dist(u,e)<=acquireDistance);
 const target=current??visibleCandidates.sort((a,b)=>dist(u,a)-dist(u,b))[0]??null;
 if(target){
  u.diagnostic.lastDecision=dist(u,target)<=defs[u.kind].range+defs[target.kind].radius*.45?"holding_attack_range":"approaching";
  u.targetId=target.id;
  u.lastKnownTarget={x:target.x,z:target.z,side:target.side};
  u.lastKnownAt=elapsed;
  const goal=u.kind==="archer"?(()=>{const dx=u.x-target.x,dz=u.z-target.z,d=Math.hypot(dx,dz)||1,range=Math.max(4.8,defs[u.kind].range*.72);return{x:target.x+dx/d*range,z:target.z+dz/d*range};})():approachPoint(u,target);
  planMovementRoute(u,goal,target.id);return;
 }
 u.targetId=null;
 // Briefly investigate the last observed enemy position during an active group engagement.
 // This bridges knockback/visibility gaps without creating indefinite blind pursuit.
 if(groupCombatActive&&u.lastKnownTarget&&u.lastKnownTarget.side!==u.side&&elapsed-u.lastKnownAt<=2.5&&dist(u,u.lastKnownTarget)>.9){
  u.diagnostic.lastDecision="following_last_known";
  planMovementRoute(u,u.lastKnownTarget,null);return;
 }
 u.diagnostic.lastDecision="searching_target";
 u.route=[];u.routeIndex=0;u.routeTaskKey="";u.directApproachKey=null;
}

function updateGroupBounds(group:BattleGroup,members:Unit[]){
 let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
 for(const u of members){minX=Math.min(minX,u.x);maxX=Math.max(maxX,u.x);minZ=Math.min(minZ,u.z);maxZ=Math.max(maxZ,u.z);}
 group.pos.x=(minX+maxX)/2;group.pos.y=.5;group.pos.z=(minZ+maxZ)/2;
 group.size.x=Math.max(1,maxX-minX);group.size.y=1;group.size.z=Math.max(1,maxZ-minZ);
}
function groupBoundsNear(a:BattleGroup,b:BattleGroup,padding:number){
 return Math.abs(a.pos.x-b.pos.x)<=(a.size.x+b.size.x)/2+padding&&Math.abs(a.pos.z-b.pos.z)<=(a.size.z+b.size.z)/2+padding;
}
function updateBattleGroups(dt:number){
 tacticalSpatialIndex=buildSpatialIndex(units);
 for(const group of battleGroups){
  const members=group.memberIds.map(findUnit).filter((u):u is Unit=>!!u&&u.alive);
  if(!members.length)continue;
  updateGroupBounds(group,members);
  const opposingGroups=battleGroups.filter(g=>g.side!==group.side&&g.memberIds.some(id=>{const u=findUnit(id);return !!u&&u.alive;}));
  if(!opposingGroups.length)continue;
  const enemyFrontX=opposingGroups.reduce((sum,g)=>sum+g.pos.x,0)/opposingGroups.length;
  const nearbyEnemyGroups=opposingGroups.filter(enemyGroup=>groupBoundsNear(group,enemyGroup,8.5));
  if(!nearbyEnemyGroups.length){group.contactRatio=0;group.engaged=false;const dx=enemyFrontX-group.anchor.x,speed=1.75;group.anchor.x+=Math.sign(dx)*Math.min(Math.abs(dx),speed*dt);continue;}
  const nearbyEnemyIds=new Set(nearbyEnemyGroups.flatMap(g=>g.memberIds));
  let engagedMembers=0;
  let approachReadyMembers=0;
  for(const member of members){
   const nearby=querySpatial(tacticalSpatialIndex,member.x,member.z,Math.max(8,defs[member.kind].vision*.8));
   const enemies=nearby.filter(enemy=>nearbyEnemyIds.has(enemy.id)&&enemy.side!==group.side&&enemy.alive);
   if(enemies.some(enemy=>dist(member,enemy)<4.6))engagedMembers++;
   // A group must not freeze when only its front rank has made contact.
   // Count members that are close enough to acquire an opponent and join the fight.
   if(enemies.some(enemy=>dist(member,enemy)<=Math.max(7.5,defs[member.kind].vision*.8)))approachReadyMembers++;
  }
  group.contactRatio=engagedMembers/members.length;
  if(approachReadyMembers>0)group.combatUntil=elapsed+3.5;
  // Stop only when every living member has reached the engagement area.
  // This prevents the rear-most survivors from being stranded by an early group halt.
  // Stop only after every living member is in actual close-contact range.
  // The wider approach radius is for engagement memory, not for freezing the group.
  // This controls formation advance: ranged attacks alone do not stop the whole group.
  group.engaged=engagedMembers>=members.length;
  if(!group.engaged){
   const dx=enemyFrontX-group.anchor.x,speed=1.75;
   group.anchor.x+=Math.sign(dx)*Math.min(Math.abs(dx),speed*dt);
  }
 }
}
function groupSlot(u:Unit){const g=battleGroups.find(v=>v.id===u.groupId);if(!g)return{x:u.x,z:u.z};return{x:g.anchor.x+u.formationOffset.x,z:g.anchor.z+u.formationOffset.z};}
function move(dt:number){
 updateBattleGroups(dt);
 for(const u of units){if(!u.alive)continue;const def=defs[u.kind];u.diagnostic.stepX=u.x;u.diagnostic.stepZ=u.z;
  u.diagnostic.movementRequested=false;u.diagnostic.movementBlockReason="none";u.diagnostic.decisionReason="idle";
  u.cooldown=Math.max(0,u.cooldown-dt);u.attackFlash=Math.max(0,u.attackFlash-dt);
  let target=u.targetId===null?null:findUnit(u.targetId);if(target&&(!target.alive||target.side===u.side))target=null;
  // A dead or invalid target is an immediate tactical invalidation; do not wait for the next one-second scan.
  if(u.targetId!==null&&!target){diagnosticCounters.targetInvalidations++;u.targetId=null;decide(u);target=u.targetId===null?null:findUnit(u.targetId);}
  if(target&&dist(u,target)<=def.range+defs[target.kind].radius*.45){
   if(u.diagnostic.holdingAttackRange===false){diagnosticClasses[u.kind].attackStops++;}
   u.diagnostic.holdingAttackRange=true;
   u.diagnostic.decisionReason=u.cooldown<=0||u.attackFlash>0?"attacking":"holding_attack_range";
   u.diagnostic.movementBlockReason="attack_range";
   u.vx*=Math.exp(-10*dt);u.vz*=Math.exp(-10*dt);
   if(u.cooldown<=0){diagnosticCounters.attacks++;diagnosticClasses[u.kind].attacks++;u.cooldown=def.rate;u.attackFlash=.16;target.hp-=def.dmg;
    if(def.push&&!u.knocked.has(target.id)){diagnosticCounters.pushes++;u.knocked.add(target.id);const dx=target.x-u.x,dz=target.z-u.z,d=Math.hypot(dx,dz)||1;target.knockVx+=dx/d*Math.min(2.6,def.push*1.9);target.knockVz+=dz/d*Math.min(2.6,def.push*1.9);target.route=[];}
    if(target.hp<=0){diagnosticCounters.kills++;diagnosticClasses[u.kind].kills++;target.hp=0;target.alive=false;target.targetId=null;target.mesh.visible=false;log("Подразделение уничтожено.");}
   }
  }else if(target){
   u.diagnostic.decisionReason="approaching";
   u.diagnostic.movementRequested=true;
   // Fighters may leave their slot to engage, but stay within a leash of their battle group.
   const slot=groupSlot(u),fromAnchor=dist(u,slot);
   // Soft leash: permit a fighter to complete a real engagement instead of
   // pinning it to its slot just because it moved a few metres to reach an enemy.
   const leash=u.kind==="archer"?13:9.5;
   if(fromAnchor<leash){
    // A* can legitimately return an empty route when its search budget is exhausted
    // or occupancy temporarily blocks the grid. Never let that leave a fighter idle:
    // steer directly toward a safe approach point until the next tactical replan.
    if(followRoute(u,def.speed,dt)===false){
     followFormationSlot(u,approachPoint(u,target),def.speed,dt);
    }
   }
   else {u.diagnostic.decisionReason="repositioning";followFormationSlot(u,slot,def.speed,dt);}
  }else if(u.targetId===null&&battleGroups.some(g=>g.id===u.groupId&&g.combatUntil>elapsed)&&u.lastKnownTarget&&u.lastKnownTarget.side!==u.side&&elapsed-u.lastKnownAt<=2.5&&dist(u,u.lastKnownTarget)>.9){
   u.diagnostic.decisionReason="following_last_known";
   u.diagnostic.movementRequested=true;
   // Continue briefly toward the last observed contact while the group retains combat memory.
   if(followRoute(u,def.speed,dt)===false){
    followFormationSlot(u,u.lastKnownTarget,def.speed,dt);
   }
  }else if(u.kind==="healer"&&u.targetId===null){
   const ally=querySpatial(tacticalSpatialIndex,u.x,u.z,40).filter(a=>a.alive&&a.side===u.side&&a.id!==u.id&&a.hp<a.max-1).sort((a,b)=>dist(u,a)-dist(u,b))[0];
   if(ally&&dist(u,ally)<2.0&&u.cooldown<=0){diagnosticCounters.heals++;const amount=Math.min(def.heal??18,ally.max-ally.hp);ally.hp+=amount;u.cooldown=def.rate;if(logThrottle<=0){log(`Лекарь восстановил ${Math.round(amount)} HP.`);logThrottle=.3;}}
   else if(ally){
    u.diagnostic.decisionReason="approaching";
    u.diagnostic.movementRequested=true;
    if(followRoute(u,def.speed,dt)===false){
     followFormationSlot(u,ally,def.speed,dt);
    }
   }
   else followFormationSlot(u,groupSlot(u),def.speed,dt);
  }else followFormationSlot(u,groupSlot(u),def.speed,dt);
  u.diagnostic.holdingAttackRange=u.diagnostic.decisionReason==="attacking"||u.diagnostic.decisionReason==="holding_attack_range";
  u.x+=u.knockVx*dt;u.z+=u.knockVz*dt;const damp=Math.exp(-7.5*dt);u.knockVx*=damp;u.knockVz*=damp;if(Math.abs(u.knockVx)<.02)u.knockVx=0;if(Math.abs(u.knockVz)<.02)u.knockVz=0;
 }
 separate();
 for(const u of units){
  if(u.alive){
   const {diagnostic}=u;
   // Diagnostic-only threshold: displacement below 0.12 world units/s for 0.5 simulation seconds.
   const stationary=Math.hypot(u.x-diagnostic.stepX,u.z-diagnostic.stepZ)<.12*dt;

   if(diagnostic.movementRequested&&stationary){
    diagnostic.movementBlockedDuration+=dt;
    if(diagnostic.movementBlockReason==="none"){diagnostic.movementBlockReason="unknown";}
    if(diagnostic.movementBlockedDuration>=.5){diagnostic.decisionReason="blocked";}
   }else {diagnostic.movementBlockedDuration=0;}
  }
 }
 for(const group of battleGroups){const members=group.memberIds.map(findUnit).filter((u):u is Unit=>!!u&&u.alive);if(members.length)updateGroupBounds(group,members);}
}
function followFormationSlot(u:Unit,slot:{x:number;z:number},speed:number,dt:number){
 const d=dist(u,slot);
 if(d<.12){u.vx*=Math.exp(-9*dt);u.vz*=Math.exp(-9*dt);return;}
 u.diagnostic.movementRequested=true;
 if(u.diagnostic.decisionReason==="idle"){u.diagnostic.decisionReason="repositioning";}
 const desiredSpeed=Math.min(speed,d*2.2),dx=(slot.x-u.x)/d,dz=(slot.z-u.z)/d,maxA=7*dt;
 u.vx+=THREE.MathUtils.clamp(dx*desiredSpeed-u.vx,-maxA,maxA);
 u.vz+=THREE.MathUtils.clamp(dz*desiredSpeed-u.vz,-maxA,maxA);
 const v=Math.hypot(u.vx,u.vz);if(v>speed){u.vx*=speed/v;u.vz*=speed/v;}
 u.x+=u.vx*dt;u.z+=u.vz*dt;
}
const followRoute=(u:Unit,speed:number,dt:number):boolean=>{
 if(u.routeIndex<u.route.length){
  // Look ahead along the hex path to avoid visibly zig-zagging from cell center to cell center.
  while(u.routeIndex<u.route.length-1&&dist(u,cellCenter(u.route[u.routeIndex]!))<.72){
   u.routeIndex++;
  }
  const lookAhead=Math.min(u.route.length-1,u.routeIndex+4);
  const p=cellCenter(u.route[lookAhead]!);
  const d=dist(u,p);

  if(d<.18){
   if(lookAhead<u.route.length-1){
    u.routeIndex=lookAhead+1;
    return true;
   }
   u.directApproachKey=u.routeTaskKey;
   u.route=[];
   u.routeIndex=0;
  }else {
   const dx=(p.x-u.x)/d,dz=(p.z-u.z)/d,desiredX=dx*speed,desiredZ=dz*speed,maxA=8*dt;
   let v=0;

   u.diagnostic.movementRequested=true;
   u.vx+=THREE.MathUtils.clamp(desiredX-u.vx,-maxA,maxA);
   u.vz+=THREE.MathUtils.clamp(desiredZ-u.vz,-maxA,maxA);
   v=Math.hypot(u.vx,u.vz);
   if(v>speed){u.vx*=speed/v;u.vz*=speed/v;}
   u.x+=u.vx*dt;
   u.z+=u.vz*dt;
   return true;
  }
 }
 // Completing a route leaves the movement task active for direct steering in this step.
 return false;
};
function separate(){
 const alive=units.filter(u=>u.alive);
 // Broad phase: only compare units in the same or adjacent spatial cells.
 for(let pass=0;pass<4;pass++){
  const index=buildSpatialIndex(alive,SEPARATION_CELL_SIZE);
  for(const a of alive){
   const candidates=querySpatial(index,a.x,a.z,SEPARATION_CELL_SIZE*1.5,SEPARATION_CELL_SIZE);
   for(const b of candidates){if(b.id<=a.id)continue;let dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz),min=defs[a.kind].radius+defs[b.kind].radius;if(d>=min)continue;if(d<.001){dx=.01;d=.01;}const overlap=Math.min((min-d)*.35,.07),nx=dx/d,nz=dz/d;a.x-=nx*overlap;a.z-=nz*overlap;b.x+=nx*overlap;b.z+=nz*overlap;}
  }
 }
 for(const u of alive){const r=defs[u.kind].radius;u.x=THREE.MathUtils.clamp(u.x,-ARENA.x+r,ARENA.x-r);u.z=THREE.MathUtils.clamp(u.z,-ARENA.z+r,ARENA.z-r);}
}
function tacticalTick(){
 // Build spatial and hex occupancy lookups once per tactical pass.
 tacticalSpatialIndex=buildSpatialIndex(units);
 // A* occupancy queries remain O(1).
 rebuildOccupancyCosts();
 // Staggered one-second decision cadence: each entity has its own offset.
 for(const u of units)if(u.alive&&elapsed+1e-6>=u.nextThinkAt){decide(u);u.nextThinkAt+=1;}
}
function simulationStep(dt:number){
 elapsed+=dt;tacticalTick();move(dt);
 const blue=units.some(u=>u.alive&&u.side==="blue"),red=units.some(u=>u.alive&&u.side==="red");
 if(!blue||!red){finished=true;winner=blue?"blue":"red";document.querySelector("#status")!.textContent=winner==="blue"?"ПОБЕДА СИНИХ":"ПОБЕДА КРАСНЫХ";log(winner==="blue"?"Победа синей армии":"Победа красной армии");}
 if(elapsed>=diagnosticSampleAt){captureDiagnosticSample();diagnosticSampleAt=Math.floor(elapsed)+1;}
 logThrottle=Math.max(0,logThrottle-dt);
}
function clearDebug(){
 while(debugGroup.children.length){
  const o=debugGroup.children[0]!;
  debugGroup.remove(o);
  const obj=o as THREE.Object3D & {geometry?:THREE.BufferGeometry};
  obj.geometry?.dispose();
 }
}
function drawDebug(){
 clearDebug();if(!(document.querySelector("#debug") as HTMLInputElement).checked)return;
 const selected=selectedId===null?null:findUnit(selectedId);const u=selected?.alive?selected:undefined;if(!u)return;
 const points:THREE.Vector3[]=[new THREE.Vector3(u.x,.12,u.z)];
 for(let i=u.routeIndex;i<u.route.length;i++){const p=cellCenter(u.route[i]!);points.push(new THREE.Vector3(p.x,.12,p.z));}
 if(points.length>1){const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),debugMaterials.route);debugGroup.add(line);}
 const group=battleGroups.find(v=>v.id===u.groupId);
 if(group){const box=new THREE.BoxGeometry(group.size.x,.8,group.size.z),edges=new THREE.EdgesGeometry(box);box.dispose();const bounds=new THREE.LineSegments(edges,debugMaterials.groupBounds);bounds.position.set(group.pos.x,.5,group.pos.z);debugGroup.add(bounds);}
 const slot=groupSlot(u),anchorMarker=new THREE.Mesh(new THREE.RingGeometry(.32,.4,24),new THREE.MeshBasicMaterial({color:0xe7bd68,side:THREE.DoubleSide}));
 anchorMarker.rotation.x=-Math.PI/2;anchorMarker.position.set(slot.x,.08,slot.z);debugGroup.add(anchorMarker);
 const hexGeo=new THREE.BufferGeometry();const verts:number[]=[];
 for(const k of u.visibleHexes){const [q,r]=k.split(",").map(Number),p=axialToWorld({q:q!,r:r!});for(let i=0;i<6;i++){const a=i*Math.PI/3,b=(i+1)*Math.PI/3;verts.push(p.x+HEX_SIZE*Math.cos(a),.035,p.z+HEX_SIZE*Math.sin(a),p.x+HEX_SIZE*Math.cos(b),.035,p.z+HEX_SIZE*Math.sin(b));}}
 hexGeo.setAttribute("position",new THREE.Float32BufferAttribute(verts,3));debugGroup.add(new THREE.LineSegments(hexGeo,debugMaterials.hex));
}
function updateInspect(){
 const selected=selectedId===null?null:findUnit(selectedId);const u=selected?.alive?selected:undefined;const el=document.querySelector("#inspect")!;
 if(!u){el.textContent="Выбери бойца на поле";return;}
 const group=battleGroups.find(g=>g.id===u.groupId);el.innerHTML=`<b>#${u.id} · ${u.kind}</b><br>Группа: ${u.groupId}${group?` · контакт ${Math.round(group.contactRatio*100)}% · AABB ${group.size.x.toFixed(1)}×${group.size.y.toFixed(1)}×${group.size.z.toFixed(1)}`:``}<br>Команда: ${u.side==="blue"?"синяя":"красная"}<br>Здоровье: ${Math.round(u.hp)} / ${u.max}<br>Цель: ${u.targetId??"нет"}<br>Маршрут: ${Math.max(0,u.route.length-u.routeIndex)} гексов<br>Видимые гексы: ${u.visibleHexes.size}<br>Следующее решение: ${Math.max(0,u.nextThinkAt-elapsed).toFixed(1)} сек.`;
}
function updateUI(){
 const blue=units.filter(u=>u.alive&&u.side==="blue"),red=units.filter(u=>u.alive&&u.side==="red");
 const totalB=units.filter(u=>u.side==="blue"),totalR=units.filter(u=>u.side==="red");
 const ratio=(arr:Unit[])=>arr.reduce((s,u)=>s+u.hp,0)/Math.max(1,arr.reduce((s,u)=>s+u.max,0));
 document.querySelector("#blue-count")!.textContent=String(blue.length);document.querySelector("#red-count")!.textContent=String(red.length);
 document.querySelector("#blue-health-label")!.textContent=`${blue.length} / ${totalB.length}`;document.querySelector("#red-health-label")!.textContent=`${red.length} / ${totalR.length}`;
 (document.querySelector("#blue-health") as HTMLElement).style.width=`${ratio(totalB)*100}%`;(document.querySelector("#red-health") as HTMLElement).style.width=`${ratio(totalR)*100}%`;
 document.querySelector("#time")!.textContent=`${String(Math.floor(elapsed/60)).padStart(2,"0")}:${String(Math.floor(elapsed%60)).padStart(2,"0")}`;document.querySelector("#speed-label")!.textContent=`${simulationSpeed}×`;updateInspect();
}
function resize(){const w=mount.clientWidth,h=mount.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);}
window.addEventListener("resize",resize);resize();
const raycaster=new THREE.Raycaster(),mouse=new THREE.Vector2();
renderer.domElement.addEventListener("pointerdown",(e:PointerEvent)=>{if((e.target as HTMLElement).dataset.dragging)return;mouse.x=(e.offsetX/mount.clientWidth)*2-1;mouse.y=-(e.offsetY/mount.clientHeight)*2+1;raycaster.setFromCamera(mouse,camera);const hits=raycaster.intersectObjects(units.filter(u=>u.alive).map(u=>u.mesh),true);if(hits.length){let obj:THREE.Object3D|null=hits[0]!.object;while(obj&&!units.some(u=>u.mesh===obj))obj=obj.parent;const u=units.find(v=>v.mesh===obj);if(u){selectedId=u.id;drawDebug();updateInspect();}}});
let dragging=false,lastX=0,lastY=0;
renderer.domElement.addEventListener("pointerdown",(e:PointerEvent)=>{dragging=true;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);});
renderer.domElement.addEventListener("pointerup",()=>dragging=false);
renderer.domElement.addEventListener("pointermove",(e:PointerEvent)=>{if(!dragging)return;const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;camera.position.x-=dx*.035;camera.position.z+=dy*.035;camera.lookAt(camera.position.x,0,camera.position.z-37);});
renderer.domElement.addEventListener("wheel",(e:WheelEvent)=>{camera.position.y=THREE.MathUtils.clamp(camera.position.y+e.deltaY*.025,23,65);camera.lookAt(camera.position.x,0,camera.position.z-37);},{passive:true});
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
 if(!paused&&!finished){accumulator+=dt*simulationSpeed;while(accumulator>=STEP){simulationStep(STEP);accumulator-=STEP;}}
 for(const u of units){u.mesh.position.set(u.x,0,u.z);u.mesh.visible=u.alive;const ratio=Math.max(0,u.hp/u.max);u.bar.scale.x=ratio;u.bar.position.x=-.41*(1-ratio);(u.bar.material as THREE.MeshBasicMaterial).color.set(ratio>.5?0x79c77a:ratio>.25?0xe2b65d:0xd95e55);}
 renderer.render(scene,camera);uiClock+=dt;if(uiClock>.2){updateUI();if((document.querySelector("#debug") as HTMLInputElement).checked)drawDebug();uiClock=0;}requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
