import { BoxGeometry, BufferGeometry, DoubleSide, EdgesGeometry, Float32BufferAttribute, Group, Line, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, RingGeometry, Vector3, type Object3D, type Scene } from 'three'
import { type SimulationView } from '../simulation/observation/simulationView'
import { groupSlot } from '../simulation/formation/groupSlot'
import { axialToWorld } from '../simulation/world/hex/hex'

type DebugViewInput = { context: SimulationView; scene: Scene; getSelectedId: () => number | null }

export const createDebugView = ({ context, scene, getSelectedId }: DebugViewInput) => {
const debugGroup=new Group();
const debugMaterials={route:new LineBasicMaterial({color:0x6bd6e5}),hex:new LineBasicMaterial({color:0x64806f,transparent:true,opacity:.3}),groupBounds:new LineBasicMaterial({color:0xe7bd68})};
const clear = () =>{
 while(debugGroup.children.length){
  const o=debugGroup.children[0]!;
  debugGroup.remove(o);
  const obj=o as Object3D & {geometry?:BufferGeometry};
  obj.geometry?.dispose();
  if(o instanceof Mesh){
   const {material}=o;
   const materials=Array.isArray(material)?material:[material];

   for(const item of materials){item.dispose();}
  }
 }
}
const draw = () =>{
 clear();
 const selectedId=getSelectedId();
 const selected=selectedId===null?null:context.unitById.get(selectedId);
 const u=selected?.alive?selected:undefined;

 if(u){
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
}

 scene.add(debugGroup);
 return {clear,draw};
}
