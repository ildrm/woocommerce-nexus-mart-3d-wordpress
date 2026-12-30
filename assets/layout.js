import {chooseFixture} from './catalog.js';
import {t,number} from './i18n.js';
const specs={shelf:{capacity:4,depth:2.1,slot:3.3},rail:{capacity:4,depth:2,slot:3.5},podium:{capacity:3,depth:2.8,slot:4.7},pegboard:{capacity:4,depth:1.9,slot:3.35},counter:{capacity:4,depth:2.2,slot:3.4},bin:{capacity:4,depth:2.6,slot:3.4},kiosk:{capacity:4,depth:2.1,slot:3.4}};
export const floorName=i=>i===0?t('Ground floor'):t('Level {n}',{n:number(i+1)});
export const layoutMetrics=Object.freeze({width:68,concourse:12,rowPitch:23,zoneDepth:18,aisle:5.7,walkClearance:1.8,entranceZ:29});
const compare=(a,b)=>a.localeCompare(b,undefined,{numeric:true,sensitivity:'base'});
const orderKey=p=>[p.type,p.brand,p.kind,p.attrs.join('|'),p.tags.join('|'),p.name,p.id].join('\u0001');
export function planCatalog(products,{zonesPerFloor=6}={}){
 const m=layoutMetrics,departments=new Map();
 zonesPerFloor=Math.max(2,Math.min(6,Math.floor(zonesPerFloor)||6));
 for(const p of products){const key=p.categoryKey||p.category||'uncategorized';if(!departments.has(key))departments.set(key,{name:p.category||t('Uncategorized'),color:p.categoryColor,groups:new Map()});const dep=departments.get(key),fixture=chooseFixture(p);if(!dep.groups.has(fixture))dep.groups.set(fixture,[]);dep.groups.get(fixture).push(p)}
 const sections=[];
 for(const [key,dep] of [...departments].sort((a,b)=>compare(a[1].name,b[1].name))){
  const racks=[];
  for(const [fixture,items] of [...dep.groups].sort((a,b)=>compare(a[0],b[0]))){const spec=specs[fixture]||specs.shelf;items.sort((a,b)=>compare(orderKey(a),orderKey(b)));for(let i=0;i<items.length;i+=spec.capacity)racks.push({fixture,...spec,products:items.slice(i,i+spec.capacity)})}
  for(let i=0;i<racks.length;i+=2){const rs=racks.slice(i,i+2),n=i/2+1;sections.push({category:dep.name,categoryKey:key,number:n,split:racks.length>2,color:dep.color||'#a7c7b7',products:rs.flatMap(r=>r.products),racks:rs,name:dep.name+(racks.length>2?' · '+number(n):'')})}
 }
 const floors=[],index=new Map();
 for(let start=0;start<Math.max(1,sections.length);start+=zonesPerFloor){
  const floorIndex=floors.length,zones=sections.slice(start,start+zonesPerFloor).map((section,i)=>{
   const side=i%2?1:-1,rackWidths=section.racks.map(r=>Math.max(4.5,r.slot*r.products.length)),zoneWidth=23,center=side*19;
   const z={...section,id:start+i,localId:i,x:center,z:10-Math.floor(i/2)*m.rowPitch,width:zoneWidth,depth:m.zoneDepth,floor:floorIndex};
   z.racks=z.racks.map((r,j)=>{const width=rackWidths[j],rack={...r,x:center,z:z.z+3.9-j*8.6,width,slots:r.products.length};
    rack.positions=r.products.map((p,k)=>{const x=rack.x+(k-(r.products.length-1)/2)*rack.width/rack.slots;const pos={product:p,x,z:rack.z+rack.depth/2,walkX:x,walkZ:rack.z+rack.depth/2+m.walkClearance,zone:z,floor:floorIndex,fixture:r.fixture};index.set(p.id,pos);return pos});return rack});return z
  });
  const rows=Math.max(1,Math.ceil(zones.length/2)),maxZ=35,minZ=10-(rows-1)*m.rowPitch-m.zoneDepth/2-9;
  floors.push({floor:floorIndex,name:floorName(floorIndex),zones,minX:-m.width/2,maxX:m.width/2,minZ,maxZ,entrance:{x:0,z:m.entranceZ},checkout:{x:25,z:29},information:{x:-25,z:29},concourse:m.concourse,count:zones.reduce((s,z)=>s+z.products.length,0)})
 }
 return {floors,index,departmentCount:departments.size,productCount:products.length}
}
