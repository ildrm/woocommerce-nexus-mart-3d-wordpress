// Canvas 2D renderer for Three.js scene graphs when a WebGL 2 context is unavailable.
// It projects actual world-space meshes with the same camera and gameplay coordinates.
// Low-poly approximation intentionally omits GPU shadow maps and complex lighting.
import * as THREE from './vendor/three.module.min.js';
const geometryCache=new WeakMap(),detailCache=new WeakMap(),shades=new Map();
const boxFaces=[[0,1,2,3],[5,4,7,6],[4,0,3,7],[1,5,6,2],[3,2,6,7],[4,5,1,0]];
function cuboid(g){g.computeBoundingBox();const {min:a,max:b}=g.boundingBox;return {v:[[a.x,a.y,b.z],[b.x,a.y,b.z],[b.x,b.y,b.z],[a.x,b.y,b.z],[a.x,a.y,a.z],[b.x,a.y,a.z],[b.x,b.y,a.z],[a.x,b.y,a.z]],f:boxFaces}}
function shape(g,detail=false){
 const cache=detail?detailCache:geometryCache;if(cache.has(g))return cache.get(g);
 const p=g.parameters||{};let m;
 if(g.type==='PlaneGeometry'){const w=p.width/2,h=p.height/2;m={v:[[-w,h,0],[w,h,0],[w,-h,0],[-w,-h,0]],f:[[0,3,2,1]],plane:true}}
 else if(g.type==='CylinderGeometry'){const n=12,v=[],f=[];for(let k=0;k<2;k++)for(let i=0;i<n;i++){let a=i*Math.PI*2/n,r=k?p.radiusTop:p.radiusBottom;v.push([Math.cos(a)*r,(k-.5)*p.height,Math.sin(a)*r])}for(let i=0;i<n;i++){let j=(i+1)%n;f.push([i,i+n,j+n,j])}f.push(Array.from({length:n},(_,i)=>i),Array.from({length:n},(_,i)=>2*n-1-i));m={v,f}}
 else if(g.type==='SphereGeometry'){const v=[],f=[],n=12,k=7;for(let j=0;j<=k;j++)for(let i=0;i<n;i++){let a=i*Math.PI*2/n,b=Math.PI*j/k;v.push([Math.sin(b)*Math.cos(a)*p.radius,Math.cos(b)*p.radius,Math.sin(b)*Math.sin(a)*p.radius])}for(let j=0;j<k;j++)for(let i=0;i<n;i++){let a=j*n+i,b=j*n+(i+1)%n;f.push([a,b,b+n,a+n])}m={v,f}}
 else if(g.type==='TorusGeometry'){const v=[],f=[],n=10,k=5,arc=p.arc??Math.PI*2;for(let i=0;i<=n;i++)for(let j=0;j<k;j++){let u=i*arc/n,a=j*Math.PI*2/k;v.push([(p.radius+p.tube*Math.cos(a))*Math.cos(u),(p.radius+p.tube*Math.cos(a))*Math.sin(u),p.tube*Math.sin(a)])}for(let i=0;i<n;i++)for(let j=0;j<k;j++){let a=i*k+j,b=i*k+(j+1)%k;f.push([a,a+k,b+k,b])}m={v,f}}
 else if(g.type==='RingGeometry'){const v=[],f=[],n=16;for(let i=0;i<n;i++){let a=i*Math.PI*2/n;v.push([Math.cos(a)*p.innerRadius,Math.sin(a)*p.innerRadius,0],[Math.cos(a)*p.outerRadius,Math.sin(a)*p.outerRadius,0])}for(let i=0;i<n;i++){let a=i*2,b=((i+1)%n)*2;f.push([a,a+1,b+1,b])}m={v,f}}
 else if(g.userData?.robotSurface){const {position,index}=detail&&g.index.count<=20000?{position:g.attributes.position.array,index:g.index.array}:g.userData.robotSurface,v=[],f=[];for(let i=0;i<position.length;i+=3)v.push([position[i],position[i+1],position[i+2]]);for(let i=0;i<index.length;i+=3)f.push([index[i],index[i+1],index[i+2]]);m={v,f}}
 else m=cuboid(g);
 cache.set(g,m);return m
}
function shade(color,f){const key=color+':'+Math.round(f*20);if(shades.has(key))return shades.get(key);const r=(color>>>16)&255,g=(color>>>8)&255,b=color&255,s='rgb('+[r,g,b].map(v=>Math.max(0,Math.min(255,Math.round(v*f)))).join(',')+')';shades.set(key,s);return s}
function clip(points,near=-.15){const out=[];for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length],ai=a[2]<near,bi=b[2]<near;if(ai)out.push(a);if(ai!==bi){const t=(near-a[2])/(b[2]-a[2]);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,near])}}return out}
function affineImage(ctx,img,quad){const [a,b,c,d]=quad,iw=img.width,ih=img.height;if(!iw||!ih)return;ctx.save();ctx.beginPath();ctx.moveTo(a[0],a[1]);for(const p of [b,c,d])ctx.lineTo(p[0],p[1]);ctx.closePath();ctx.clip();ctx.transform((b[0]-a[0])/iw,(b[1]-a[1])/iw,(d[0]-a[0])/ih,(d[1]-a[1])/ih,a[0],a[1]);ctx.drawImage(img,0,0);ctx.restore()}
export class SoftwareRenderer{
 constructor({alpha=false}={}){this.domElement=document.createElement('canvas');this.ctx=this.domElement.getContext('2d',{alpha});this.shadowMap={enabled:false};this.ratio=1;this.software=true;this.alpha=alpha;this.last=0;this.w=1;this.h=1}
 setPixelRatio(v){this.ratio=Math.min(1,v)}
 setSize(w,h){this.w=w;this.h=h;this.domElement.width=Math.round(w*this.ratio);this.domElement.height=Math.round(h*this.ratio)}
 setClearColor(){}
 render(scene,cam){
  const now=performance.now();if(!this.alpha&&now-this.last<38&&this.last)return;this.last=now;
  scene.updateMatrixWorld(true);cam.updateMatrixWorld(true);const ctx=this.ctx,w=this.domElement.width,h=this.domElement.height,f=h/2/Math.tan(cam.fov*Math.PI/360),pr=p=>[w/2+p[0]*f/-p[2],h/2-p[1]*f/-p[2]],objects=[],floor=[];
  if(this.alpha)ctx.clearRect(0,0,w,h);else{const sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#354c53');sky.addColorStop(1,'#78938c');ctx.fillStyle=sky;ctx.fillRect(0,0,w,h)}
  const mv=new THREE.Matrix4(),light=new THREE.Vector3(-.3,.8,.55).transformDirection(cam.matrixWorldInverse),dir=new THREE.Vector3(),mcenter=new THREE.Vector3();
  scene.traverseVisible(m=>{
   if(!m.isMesh||!m.material||Array.isArray(m.material)||m.material.visible===false)return;
   mv.multiplyMatrices(cam.matrixWorldInverse,m.matrixWorld);const a=mv.elements,mat=m.material;if(!this.alpha&&m.userData.robotNpc&&a[14]<-22)return;const g=shape(m.geometry,this.alpha);
   let col=mat.color?.getHex()??0xffffff;if(mat.map&&!g.plane)col=0xa8b5ac;
   if(m.geometry.userData.robotSurface){const lift=v=>Math.round(26+v*.90);col=(lift((col>>>16)&255)<<16)|(lift((col>>>8)&255)<<8)|lift(col&255)}
   const pos=m.matrixWorld.elements;let baseY=pos[13];let coarseGround=!this.alpha&&baseY<.11&& (g.plane||Math.abs(pos[0])+Math.abs(pos[4])+Math.abs(pos[8])>4)&&m.geometry.type!=='RingGeometry';
   const planeImage=g.plane&&mat.map?.image,points=g.v.map(v=>[a[0]*v[0]+a[4]*v[1]+a[8]*v[2]+a[12],a[1]*v[0]+a[5]*v[1]+a[9]*v[2]+a[13],a[2]*v[0]+a[6]*v[1]+a[10]*v[2]+a[14]]);
   if(points.every(p=>p[2]>-.15)||points.every(p=>p[2]<-125))return;
   const allFront=points.every(p=>p[2]<-.15);const projected=allFront?points.map(pr):null;if(projected&&(projected.every(p=>p[0]<-4)||projected.every(p=>p[0]>w+4)||projected.every(p=>p[1]<-4)||projected.every(p=>p[1]>h+4)))return;
   if(m.geometry.type==='SphereGeometry'&&allFront&&projected.length){
    const mu=projected.reduce((acc,p)=>[acc[0]+p[0],acc[1]+p[1]],[0,0]).map(v=>v/projected.length);
    let xx=0,yy=0,xy=0;for(const p of projected){const x=p[0]-mu[0],y=p[1]-mu[1];xx+=x*x;yy+=y*y;xy+=x*y}
    const theta=.5*Math.atan2(2*xy,xx-yy),cs=Math.cos(theta),sn=Math.sin(theta);let loX=Infinity,hiX=-Infinity,loY=Infinity,hiY=-Infinity;
    for(const p of projected){const x=(p[0]-mu[0])*cs+(p[1]-mu[1])*sn,y=-(p[0]-mu[0])*sn+(p[1]-mu[1])*cs;loX=Math.min(loX,x);hiX=Math.max(hiX,x);loY=Math.min(loY,y);hiY=Math.max(hiY,y)}
    const rx=(hiX-loX)/2,ry=(hiY-loY)/2,cx=mu[0]+(hiX+loX)/2*cs-(hiY+loY)/2*sn,cy=mu[1]+(hiX+loX)/2*sn+(hiY+loY)/2*cs;
    if(rx<.4||ry<.4)return;
    const nearest=Math.max(...points.map(p=>p[2])),dep=-a[14]-(nearest-a[14])*.66;
    objects.push({ellipse:[cx,cy,rx,ry,theta],depth:dep,y:baseY,color:col,emissive:mat.emissiveIntensity||0,metal:mat.metalness||0,opacity:mat.opacity??1});return
   }
   if(m.userData.softShadow&&allFront){
    const xs=projected.map(p=>p[0]),ys=projected.map(p=>p[1]),lx=Math.min(...xs),rx=Math.max(...xs),ty=Math.min(...ys),by=Math.max(...ys);
    floor.push({ellipse:[(lx+rx)/2,(ty+by)/2,(rx-lx)/2,(by-ty)/2,0],depth:-a[14],y:.018,shadow:true,opacity:.65});return
   }
   // Texture labels, including products and high overhead signs.
   if(planeImage&&allFront){
    const q=[projected[0],projected[1],projected[2],projected[3]],area=Math.abs((q[1][0]-q[0][0])*(q[3][1]-q[0][1])-(q[1][1]-q[0][1])*(q[3][0]-q[0][0]));if(area<4)return;const d=points.reduce((s,v)=>s-v[2],0)/points.length;const item={img:planeImage,q,depth:d,y:baseY,opacity:mat.opacity??1};(coarseGround?floor:objects).push(item);return
   }
   for(const face of g.f){let p=face.map(i=>points[i]);if(p.length<3)continue;let v=p[0],v1=p[1],v2=p[2],ux=v1[0]-v[0],uy=v1[1]-v[1],uz=v1[2]-v[2],vx=v2[0]-v[0],vy=v2[1]-v[1],vz=v2[2]-v[2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,len=Math.hypot(nx,ny,nz);
    if(len<1e-8&&p.length>3){v2=p[3];vx=v2[0]-v[0];vy=v2[1]-v[1];vz=v2[2]-v[2];nx=uy*vz-uz*vy;ny=uz*vx-ux*vz;nz=ux*vy-uy*vx;len=Math.hypot(nx,ny,nz)}if(len<1e-8)continue;
    const facing=-(nx*v[0]+ny*v[1]+nz*v[2]);if(facing<=0&&mat.side!==THREE.DoubleSide)continue;
    if(!allFront){p=clip(p);if(p.length<3)continue}let q=allFront?face.map(i=>projected[i]):p.map(pr);
    if(q.every(v=>v[0]<-4)||q.every(v=>v[0]>w+4)||q.every(v=>v[1]<-4)||q.every(v=>v[1]>h+4))continue;
    const dep=p.reduce((s,p)=>s-p[2],0)/p.length,intensity=mat.isMeshBasicMaterial?1:.76+Math.max(0,(nx*light.x+ny*light.y+nz*light.z)/len)*.33+Math.min(.2,mat.emissiveIntensity||0);
    const item={q,depth:dep,y:baseY,fill:shade(col,intensity),opacity:mat.opacity??1};(coarseGround?floor:objects).push(item)
   }
  });
  const draw=o=>{ctx.globalAlpha=o.opacity;if(o.ellipse){const [x,y,rx,ry,rot]=o.ellipse;if(!rx||!ry)return;ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.scale(rx,ry);let g;if(o.shadow){g=ctx.createRadialGradient(0,0,.03,0,0,1);g.addColorStop(0,'rgba(9,24,30,.46)');g.addColorStop(1,'rgba(9,24,30,0)')}else{g=ctx.createRadialGradient(-.26,-.33,.025,0,0,1.14);const shine=1.16+o.metal*.27;g.addColorStop(0,shade(o.color,shine+Math.min(.3,o.emissive*.2)));g.addColorStop(.5,shade(o.color,1.02+Math.min(.18,o.emissive*.1)));g.addColorStop(1,shade(o.color,.69+Math.min(.18,o.emissive*.1)))}ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill();ctx.restore();return}if(o.img){affineImage(ctx,o.img,o.q);return}const q=o.q;ctx.beginPath();ctx.moveTo(q[0][0],q[0][1]);for(let i=1;i<q.length;i++)ctx.lineTo(q[i][0],q[i][1]);ctx.closePath();ctx.fillStyle=o.fill;ctx.fill();ctx.strokeStyle=o.fill;ctx.lineWidth=.6;ctx.stroke()};
  floor.sort((a,b)=>a.y-b.y||b.depth-a.depth);floor.forEach(draw);
  if(!this.alpha){const l=scene.userData.layout;if(l){ctx.globalAlpha=.14;ctx.strokeStyle='#527267';ctx.lineWidth=.7;const worldToCamera=p=>{const v=new THREE.Vector3(...p).applyMatrix4(cam.matrixWorldInverse);return [v.x,v.y,v.z]};const line=(a,b)=>{let pts=clip([worldToCamera(a),worldToCamera(b)]);if(pts.length<2)return;let pa=pr(pts[0]),pb=pr(pts[1]);ctx.beginPath();ctx.moveTo(...pa);ctx.lineTo(...pb);ctx.stroke()};for(let x=l.minX;x<=l.maxX;x+=2)line([x,.015,l.minZ],[x,.015,l.maxZ]);for(let z=l.minZ;z<=l.maxZ;z+=2)line([l.minX,.015,z],[l.maxX,.015,z]);ctx.globalAlpha=1}}
  objects.sort((a,b)=>b.depth-a.depth);objects.forEach(draw);ctx.globalAlpha=1
 }
}
