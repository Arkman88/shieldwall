import { createDebugView } from '../rendering/createDebugView'
import { updateInspect } from '../ui/updateInspect'
import { updateUI } from '../ui/updateUI'
import { createDiagnosticCollector } from '../diagnostics/createDiagnosticCollector'
import { downloadDiagnostics } from '../integration/downloadDiagnostics'
import {
  BoxGeometry,
  Color,
  DirectionalLight,
  GridHelper,
  HemisphereLight,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  Scene,
  Vector2,
  WebGLRenderer,
  type Object3D
} from "three";
import { advanceSimulationRunner, type SimulationRunner } from "../integration/simulationRunner";
import { type SimulationObserver } from "../simulation/observation/simulationObserver";
import { createSimulation } from "../simulation/core/createSimulation";
import { resetSimulation } from "../simulation/core/resetSimulation";
import { defaultSimulationConfig } from "../game/balance/defaultSimulationConfig";
import { createUnitVisual } from "../rendering/createUnitVisual";
import { disposeUnitVisual } from "../rendering/disposeUnitVisual";
import { type UnitVisualState } from "../rendering/unitVisualState";
import { unitVisualDefinitions } from "../rendering/unitVisualDefinitions";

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

const runner:SimulationRunner={simulationSpeed:1,paused:false,accumulator:0,last:0};let logThrottle=0;let selectedId:number|null=null;
const diagnostics=createDiagnosticCollector({context,getSpeed:()=>runner.simulationSpeed});
const debugView=createDebugView({context,scene,getSelectedId:()=>selectedId});
const drawDebug=()=>{debugView.clear();if((document.querySelector("#debug") as HTMLInputElement).checked){debugView.draw();}};
const logEl=document.querySelector<HTMLDivElement>("#log")!;
function log(s:string){const p=document.createElement("p");p.textContent=s;logEl.prepend(p);while(logEl.children.length>16)logEl.lastElementChild?.remove();}

function exportDiagnostics(){downloadDiagnostics(diagnostics.serialize(runner.paused));log("Диагностический лог скачан.");}

function reset(count:number){
 for(const visual of unitVisuals.values()){disposeUnitVisual(visual);}
 unitVisuals.clear();runner.paused=false;runner.accumulator=0;selectedId=null;logEl.innerHTML="";debugView.clear();
 resetSimulation(context,{...context.config,armySize:count});
 for(const unit of context.units){
  const visual=createUnitVisual({unit,definition:context.config.unitDefinitions[unit.kind]!,visualDefinition:unitVisualDefinitions[unit.kind]!,scene});

  unitVisuals.set(unit.id,visual);
 }
 diagnostics.reset();log(`Начался бой ${count} на ${count}. Групповое наступление + индивидуальный бой.`);
 (document.querySelector("#pause") as HTMLButtonElement).textContent="Пауза";document.querySelector("#status")!.textContent="ИДЁТ СРАЖЕНИЕ";
}
const simulationObserver:SimulationObserver={
 ...diagnostics.observer,
 onDeath:({id})=>{unitVisuals.get(id)!.mesh.visible=false;log("Подразделение уничтожено.");},
 onHealed:(_unit,_target,amount)=>{
  if(logThrottle<=0){log(`Лекарь восстановил ${Math.round(amount)} HP.`);logThrottle=.3;}
 },
 onBattleFinished:({winner})=>{
  document.querySelector("#status")!.textContent=winner==="blue"?"ПОБЕДА СИНИХ":"ПОБЕДА КРАСНЫХ";
  log(winner==="blue"?"Победа синей армии":"Победа красной армии");
 },
 onStepCompleted:(_context,dt)=>{
  diagnostics.observer.onStepCompleted?.(context,dt);
  logThrottle=Math.max(0,logThrottle-dt);
 }
};
function resize(){const w=mount.clientWidth,h=mount.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);}
window.addEventListener("resize",resize);resize();
const raycaster=new Raycaster(),mouse=new Vector2();
renderer.domElement.addEventListener("pointerdown",(e:PointerEvent)=>{if((e.target as HTMLElement).dataset.dragging)return;mouse.x=(e.offsetX/mount.clientWidth)*2-1;mouse.y=-(e.offsetY/mount.clientHeight)*2+1;raycaster.setFromCamera(mouse,camera);const hits=raycaster.intersectObjects(context.units.filter(u=>u.alive).map(u=>unitVisuals.get(u.id)!.mesh),true);if(hits.length){let obj:Object3D|null=hits[0]!.object;while(obj&&!context.units.some(u=>unitVisuals.get(u.id)!.mesh===obj))obj=obj.parent;const u=context.units.find(v=>unitVisuals.get(v.id)!.mesh===obj);if(u){selectedId=u.id;drawDebug();updateInspect({context,selectedId});}}});
let dragging=false,lastX=0,lastY=0;
renderer.domElement.addEventListener("pointerdown",(e:PointerEvent)=>{dragging=true;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);});
renderer.domElement.addEventListener("pointerup",()=>dragging=false);
renderer.domElement.addEventListener("pointermove",(e:PointerEvent)=>{if(!dragging)return;const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;camera.position.x-=dx*.035;camera.position.z+=dy*.035;camera.lookAt(camera.position.x,0,camera.position.z-37);});
renderer.domElement.addEventListener("wheel",(e:WheelEvent)=>{camera.position.y=MathUtils.clamp(camera.position.y+e.deltaY*.025,23,65);camera.lookAt(camera.position.x,0,camera.position.z-37);},{passive:true});
(document.querySelector("#pause") as HTMLButtonElement).addEventListener("click",()=>{runner.paused=!runner.paused;(document.querySelector("#pause") as HTMLButtonElement).textContent=runner.paused?"Продолжить":"Пауза";document.querySelector("#status")!.textContent=runner.paused?"ПАУЗА":"ИДЁТ СРАЖЕНИЕ";});
(document.querySelector("#reset") as HTMLButtonElement).addEventListener("click",()=>reset(Number((document.querySelector("#army-size") as HTMLSelectElement).value)));
(document.querySelector("#export-log") as HTMLButtonElement).addEventListener("click",exportDiagnostics);
(document.querySelector("#sim-speed") as HTMLSelectElement).addEventListener("change",(e)=>{runner.simulationSpeed=Number((e.currentTarget as HTMLSelectElement).value) as 1|2|4;document.querySelector("#speed-label")!.textContent=`${runner.simulationSpeed}×`;log(`Скорость симуляции: ${runner.simulationSpeed}×`);});
(document.querySelector("#army-size") as HTMLSelectElement).addEventListener("change",()=>reset(Number((document.querySelector("#army-size") as HTMLSelectElement).value)));
(document.querySelector("#debug") as HTMLInputElement).addEventListener("change",drawDebug);
reset(20);
let uiClock=0;
runner.last=performance.now();
function frame(now:number){
 const dt=advanceSimulationRunner(runner,context,now,simulationObserver);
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
 renderer.render(scene,camera);uiClock+=dt;if(uiClock>.2){updateUI({context,selectedId,simulationSpeed:runner.simulationSpeed});if((document.querySelector("#debug") as HTMLInputElement).checked)drawDebug();uiClock=0;}requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
