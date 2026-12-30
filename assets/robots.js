import * as THREE from './vendor/three.module.min.js';
import {realModels} from './robots/manifest.js';
export const verifiedModels=Object.freeze(realModels.map(a=>Object.freeze(a)));
const cache=new Map(),pending=new Map();
const binary=(s,T)=>new T(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
function meshData(m){
 const g=new THREE.BufferGeometry(),p=binary(m.position,Float32Array),idx=binary(m.index,m.index32?Uint32Array:Uint16Array);
 g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setIndex(new THREE.BufferAttribute(idx,1));g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
 if(m.color){const b=binary(m.color,Uint8Array),colors=new Float32Array(b.length);for(let i=0;i<b.length;i++){const s=b[i]/255;colors[i]=s<.04045?s/12.92:((s+.055)/1.055)**2.4}g.setAttribute('color',new THREE.BufferAttribute(colors,3))}
 g.userData.robotSurface={position:binary(m.lowPosition,Float32Array),index:binary(m.lowIndex,m.index32?Uint32Array:Uint16Array)};
 if(m.npcPosition){const ng=new THREE.BufferGeometry(),position=binary(m.npcPosition,Float32Array),index=binary(m.npcIndex,Uint16Array);ng.setAttribute('position',new THREE.BufferAttribute(position,3));ng.setIndex(new THREE.BufferAttribute(index,1));ng.computeVertexNormals();ng.computeBoundingBox();ng.userData.robotSurface={position,index};g.userData.npcGeometry=ng}
 return g
}
export function decodeRobot(data){
 if(data.schema!==1||!data.parents.length||!data.meshes.length||data.idle.length!==data.parents.length*7)throw Error('Invalid robot model');
 return {...data,geometry:data.meshes.map(meshData)}
}
export async function prepareRealAvatar(a,fetcher=fetch){
 if(!a.asset)return a;
 if(cache.has(a.asset))return a;
 if(!pending.has(a.asset))pending.set(a.asset,(async()=>{const resp=await fetcher(new URL('./robots/'+a.asset+'.json',import.meta.url));if(!resp.ok)throw Error('Model download failed ('+resp.status+')');cache.set(a.asset,decodeRobot(await resp.json()))})().finally(()=>pending.delete(a.asset)));
 await pending.get(a.asset);return a
}
export function realAvatarReady(a){return !a?.asset||cache.has(a.asset)}
export function registerRobot(a,data){cache.set(a.asset,decodeRobot(data))}
function pose(rig,frameA,frameB=frameA,alpha=0){
 for(let i=0;i<rig.bodies.length;i++){
  const b=rig.bodies[i],j=i*7;
  b.position.set(frameA[j],frameA[j+1],frameA[j+2]);rig.pb.set(frameB[j],frameB[j+1],frameB[j+2]);b.position.lerp(rig.pb,alpha);
  b.quaternion.set(frameA[j+3],frameA[j+4],frameA[j+5],frameA[j+6]).normalize();rig.qb.set(frameB[j+3],frameB[j+4],frameB[j+5],frameB[j+6]).normalize();b.quaternion.slerp(rig.qb,alpha);
 }
}
export function createRealAvatar(parent,a){
 const data=cache.get(a.asset);if(!data)throw Error(a.name+' is not loaded yet');
 const root=new THREE.Group(),body=new THREE.Group();parent.add(root);root.add(body);
 // Right-handed native simulation coordinates: +X forward, +Z up. Convert to Three.js +Z forward, +Y up.
 body.quaternion.set(-.5,-.5,-.5,.5);
 const bodies=data.parents.map(()=>new THREE.Group());
 for(let i=0;i<bodies.length;i++){bodies[i].name=data.bodyNames[i]||'link-'+i;(data.parents[i]<0?body:bodies[data.parents[i]]).add(bodies[i])}
 const materialCache=new Map();
 for(const g of data.geoms){
  const geo=(a.npc&&data.geometry[g.mesh].userData.npcGeometry)||data.geometry[g.mesh],colored=!!geo.getAttribute('color'),key=JSON.stringify([g.color,g.metal,colored]);let mat=materialCache.get(key);
  if(!mat){const c=new THREE.Color().setRGB(...g.color,THREE.SRGBColorSpace);mat=new THREE.MeshStandardMaterial({color:colored?0xffffff:c,vertexColors:colored,metalness:Math.min(.4,g.metal+.12),roughness:.48,side:THREE.DoubleSide});materialCache.set(key,mat)}
  const mesh=new THREE.Mesh(geo,mat);mesh.position.fromArray(g.position);mesh.quaternion.fromArray(g.quaternion);mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.robotNpc=!!a.npc;bodies[g.body].add(mesh)
 }
 const walkSpeed=data.clips.walk.stride/data.clips.walk.duty*(a.category==='animal'?2.15:1.45),runSpeed=data.clips.run.stride/data.clips.run.duty*(a.category==='animal'?3.0:2.2);
 const rig={root,body,bodies,data,kind:'real',height:data.height,radius:Math.max(.28,data.radius),phase:0,blend:0,runBlend:0,walkSpeed,runSpeed,pb:new THREE.Vector3(),qb:new THREE.Quaternion(),pa:new THREE.Vector3(),qa:new THREE.Quaternion()};
 pose(rig,data.idle);return rig
}
export function animateRealAvatar(rig,dt,speed,run){
 const data=rig.data;const motion=Math.min(1,Math.max(0,speed/.22));rig.blend+=(motion-rig.blend)*(1-Math.exp(-dt*10));rig.runBlend+=((run?1:0)-rig.runBlend)*(1-Math.exp(-dt*7));
 const stride=THREE.MathUtils.lerp(data.clips.walk.stride/data.clips.walk.duty,data.clips.run.stride/data.clips.run.duty,rig.runBlend);
 if(speed>.01)rig.phase=(rig.phase+dt*speed/Math.max(.05,stride))%1;
 const {walk,run:r}=data.clips,n=walk.frames.length,p=rig.phase*n,i=Math.floor(p)%n,j=(i+1)%n,f=p-Math.floor(p);
 // Smooth native transforms across frame, gait and idle transitions (no arbitrary knee-axis rotations).
 for(let k=0;k<rig.bodies.length;k++){
  const b=rig.bodies[k],off=k*7,W=walk.frames[i],V=walk.frames[j],R=r.frames[i],S=r.frames[j],I=data.idle;
  b.position.set(W[off],W[off+1],W[off+2]);rig.pb.set(V[off],V[off+1],V[off+2]);b.position.lerp(rig.pb,f);
  rig.pa.set(R[off],R[off+1],R[off+2]);rig.pb.set(S[off],S[off+1],S[off+2]);rig.pa.lerp(rig.pb,f);b.position.lerp(rig.pa,rig.runBlend);rig.pb.set(I[off],I[off+1],I[off+2]);b.position.lerp(rig.pb,1-rig.blend);
  b.quaternion.set(W[off+3],W[off+4],W[off+5],W[off+6]).normalize();rig.qb.set(V[off+3],V[off+4],V[off+5],V[off+6]).normalize();b.quaternion.slerp(rig.qb,f);
  rig.qa.set(R[off+3],R[off+4],R[off+5],R[off+6]).normalize();rig.qb.set(S[off+3],S[off+4],S[off+5],S[off+6]).normalize();rig.qa.slerp(rig.qb,f);b.quaternion.slerp(rig.qa,rig.runBlend);rig.qb.set(I[off+3],I[off+4],I[off+5],I[off+6]).normalize();b.quaternion.slerp(rig.qb,1-rig.blend)
 }
}
