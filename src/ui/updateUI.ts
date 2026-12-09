import { type SimulationView, type ObservedUnit } from '../simulation/observation/simulationView'
import { updateInspect } from './updateInspect'

type UpdateUIInput = { context: SimulationView; selectedId: number | null; simulationSpeed: 1 | 2 | 4 }

export const updateUI = ({ context, selectedId, simulationSpeed }: UpdateUIInput) =>{
 const blue=context.units.filter(u=>u.alive&&u.side==="blue"),red=context.units.filter(u=>u.alive&&u.side==="red");
 const totalB=context.units.filter(u=>u.side==="blue"),totalR=context.units.filter(u=>u.side==="red");
 const ratio=(arr:readonly ObservedUnit[])=>arr.reduce((s,u)=>s+u.hp,0)/Math.max(1,arr.reduce((s,u)=>s+u.max,0));
 document.querySelector("#blue-count")!.textContent=String(blue.length);document.querySelector("#red-count")!.textContent=String(red.length);
 document.querySelector("#blue-health-label")!.textContent=`${blue.length} / ${totalB.length}`;document.querySelector("#red-health-label")!.textContent=`${red.length} / ${totalR.length}`;
 (document.querySelector("#blue-health") as HTMLElement).style.width=`${ratio(totalB)*100}%`;(document.querySelector("#red-health") as HTMLElement).style.width=`${ratio(totalR)*100}%`;
 document.querySelector("#time")!.textContent=`${String(Math.floor(context.elapsed/60)).padStart(2,"0")}:${String(Math.floor(context.elapsed%60)).padStart(2,"0")}`;document.querySelector("#speed-label")!.textContent=`${simulationSpeed}×`;updateInspect({context,selectedId});
}
