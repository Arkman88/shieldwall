import { type SimulationView } from '../simulation/observation/simulationView'

type UpdateInspectInput = { context: SimulationView; selectedId: number | null }

export const updateInspect = ({ context, selectedId }: UpdateInspectInput) =>{
 const selected=selectedId===null?null:context.unitById.get(selectedId);const u=selected?.alive?selected:undefined;const el=document.querySelector("#inspect")!;
 if(u){
 const group=context.battleGroups.find(g=>g.id===u.groupId);el.innerHTML=`<b>#${u.id} · ${u.kind}</b><br>Группа: ${u.groupId}${group?` · контакт ${Math.round(group.contactRatio*100)}% · AABB ${group.size.x.toFixed(1)}×${group.size.y.toFixed(1)}×${group.size.z.toFixed(1)}`:``}<br>Команда: ${u.side==="blue"?"синяя":"красная"}<br>Здоровье: ${Math.round(u.hp)} / ${u.max}<br>Цель: ${u.targetId??"нет"}<br>Маршрут: ${Math.max(0,u.route.length-u.routeIndex)} гексов<br>Видимые гексы: ${u.visibleHexes.size}<br>Следующее решение: ${Math.max(0,u.nextThinkAt-context.elapsed).toFixed(1)} сек.`;
 }else{el.textContent="Выбери бойца на поле";}
}
