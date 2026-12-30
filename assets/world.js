import * as THREE from './vendor/three.module.min.js';
import {SoftwareRenderer} from './software.js';
import {fixtureTypes,money} from './catalog.js';
import {planCatalog,floorName} from './layout.js';
import {t,direction} from './i18n.js';
import {createAvatar,animateAvatar,defaultAvatar,npcAvatar} from './avatars.js';
export {THREE};
const colorCache=new Map(), geoCache=new Map();
const mat=(color,roughness=.67,metalness=.12,emissive=0,emissiveIntensity=0)=>{const k=[color,roughness,metalness,emissive,emissiveIntensity].join('|');if(!colorCache.has(k))colorCache.set(k,new THREE.MeshStandardMaterial({color,roughness,metalness,emissive,emissiveIntensity}));return colorCache.get(k)};
const basic=(color)=>new THREE.MeshBasicMaterial({color});
const boxGeo=new THREE.BoxGeometry(1,1,1),sphereGeo=new THREE.SphereGeometry(1,28,20);
function mesh(parent,geo,material,x,y,z,sx=1,sy=1,sz=1,cast=false){const m=new THREE.Mesh(geo,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m}
function box(parent,x,y,z,w,h,d,color,cast=false){return mesh(parent,boxGeo,typeof color==='object'?color:mat(color),x,y,z,w,h,d,cast)}
function sphere(parent,x,y,z,sx,sy,sz,c,cast=false){return mesh(parent,sphereGeo,typeof c==='object'?c:mat(c),x,y,z,sx,sy,sz,cast)}
function cyl(parent,x,y,z,r1,r2,h,c,segments=20,cast=false){const k='c'+[r1,r2,h,segments].join('|');if(!geoCache.has(k))geoCache.set(k,new THREE.CylinderGeometry(r1,r2,h,segments));return mesh(parent,geoCache.get(k),typeof c==='object'?c:mat(c),x,y,z,1,1,1,cast)}
function torus(parent,x,y,z,r,t,c,arc=Math.PI*2){const k='t'+[r,t,arc].join('|');if(!geoCache.has(k))geoCache.set(k,new THREE.TorusGeometry(r,t,10,28,arc));return mesh(parent,geoCache.get(k),typeof c==='object'?c:mat(c),x,y,z)}
function group(parent,x=0,y=0,z=0){let g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g}
function texture(w,h,draw){const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;draw(canvas.getContext('2d'),w,h);const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
function label(parent,x,y,z,w,h,tex,rot=0){let p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,transparent:true,side:THREE.DoubleSide}));p.position.set(x,y,z);p.rotation.y=rot;parent.add(p);return p}
function textTex(title,sub,color='#baf779',bg='#203438',size=78){return texture(1024,256,(c,w,h)=>{c.fillStyle=bg;c.fillRect(0,0,w,h);c.fillStyle=color;c.fillRect(0,0,12,h);c.fillRect(30,27,66,10);c.font='bold 27px system-ui';c.direction=/[\u0590-\u08ff]/.test(sub)?'rtl':'ltr';c.textAlign=c.direction==='rtl'?'right':'left';c.fillText(sub.toUpperCase(),c.direction==='rtl'?938:42,76,890);c.font='900 '+size+'px system-ui';c.fillStyle='#f4f8ef';c.direction=/[\u0590-\u08ff]/.test(title)?'rtl':'ltr';c.textAlign=c.direction==='rtl'?'right':'left';c.fillText(title,c.direction==='rtl'?958:40,174,910);c.fillStyle=color;c.fillRect(w-85,29,42,42);c.fillStyle=bg;c.fillRect(w-72,42,16,16)})}
function tagTex(name,price,color){return texture(768,128,(c,w,h)=>{c.fillStyle='#f4f3e7';c.fillRect(0,0,w,h);c.fillStyle=color;c.fillRect(0,0,11,h);c.fillStyle='#17292c';c.font='bold 29px system-ui';c.direction=/[\u0590-\u08ff]/.test(name)?'rtl':'ltr';c.textAlign=c.direction==='rtl'?'right':'left';c.fillText(name,c.direction==='rtl'?746:22,49,716);c.fillStyle='#426a42';c.font='bold 31px system-ui';c.fillText(price,c.direction==='rtl'?746:22,101,716)})}
function packageTex(p){return texture(256,320,(c,w,h)=>{c.fillStyle=p.color;c.fillRect(0,0,w,h);c.fillStyle='#f3f3e8';c.fillRect(17,18,w-34,110);c.fillStyle='#182529';c.font='bold 20px system-ui';c.fillText((p.brand||p.kind||'PRODUCT').toUpperCase(),27,47,w-54);c.font='800 30px system-ui';const words=p.name.split(' ');c.fillText(words.slice(0,2).join(' '),27,85,w-54);c.font='bold 14px system-ui';c.fillText(words.slice(2).join(' '),27,109,w-54);
 c.fillStyle='#fff7d7a8';c.beginPath();c.arc(174,233,92,0,Math.PI*2);c.fill();c.fillStyle='#19292d';c.fillRect(22,h-45,96,24);c.fillStyle='#fef8d9';c.font='bold 12px system-ui';c.fillText(p.kind||'PRODUCT',27,h-28,86);c.fillStyle='#212c2a';for(let i=0;i<15;i++){c.fillRect(143+i*6,h-48,(i%3)+1,25)}})}
function model(parent,p,showLabel=true){
 const g=group(parent), col=mat(p.color,.52,.1), dark=mat('#213138',.48,.24), steel=mat('#b5c8c9',.35,.65), white=mat('#f1f4e7',.57,.04), black=mat('#121e23',.42,.15), tex=showLabel?packageTex(p):null;
 const B=(x,y,z,w,h,d,m=col)=>box(g,x,y,z,w,h,d,m), C=(x,y,z,r1,r2,h,m=col)=>cyl(g,x,y,z,r1,r2,h,m), S=(x,y,z,w,h,d,m=col)=>sphere(g,x,y,z,w,h,d,m), T=(x,y,z,r,t,m=dark,arc)=>torus(g,x,y,z,r,t,m,arc);
 const decal=(x,y,z,w,h)=>{if(tex)label(g,x,y,z,w,h,tex)};
 switch(p.shape){
 case 'phone':{B(0,.52,0,.49,.97,.105,steel);B(0,.52,.056,.44,.91,.016,black);B(0,.52,.066,.40,.86,.009,col);B(0,.94,.073,.12,.028,.009,dark);S(0,.11,.075,.025,.025,.009,white);break}
 case 'laptop':{B(0,.08,.14,.95,.1,.63,steel);B(0,.15,.13,.82,.025,.46,dark);let sc=B(0,.55,-.16,.94,.68,.069,steel);sc.rotation.x=-.14;let bezel=B(0,.55,-.11,.87,.61,.025,dark);bezel.rotation.x=-.14;let display=B(0,.55,-.091,.80,.54,.016,col);display.rotation.x=-.14;break}
 case 'fridge':B(0,.66,0,.66,1.3,.57,col);B(0,.96,.299,.62,.65,.045,steel);B(0,.30,.299,.62,.59,.045,steel);B(-.23,.90,.344,.045,.30,.05,dark);B(-.23,.28,.344,.045,.18,.05,dark);break;
 case 'washer':{B(0,.49,0,.9,.95,.72,col);B(0,.80,.368,.85,.23,.04,steel);let d=C(0,.42,.385,.31,.31,.075,steel);d.rotation.x=Math.PI/2;d=C(0,.42,.435,.249,.249,.031,black);d.rotation.x=Math.PI/2;d=C(0,.42,.46,.17,.17,.02,mat('#728e9e',.23,.55));d.rotation.x=Math.PI/2;B(-.21,.81,.408,.25,.08,.03,dark);break}
 case 'oven':B(0,.45,0,.88,.90,.68,col);B(0,.68,.355,.84,.21,.03,steel);B(0,.36,.359,.73,.47,.045,black);B(0,.59,.4,.7,.045,.055,steel);for(let i=0;i<4;i++){let b=C(-.28+i*.19,.68,.392,.04,.04,.025,dark);b.rotation.x=Math.PI/2}break;
 case 'tv':B(0,.55,0,1.24,.72,.10,dark);B(0,.55,.06,1.16,.64,.018,col);B(0,.13,0,.1,.24,.1,steel);B(0,.035,0,.55,.07,.29,dark);break;
 case 'drill':B(0,.53,0,.67,.34,.29,col);B(-.10,.23,0,.22,.46,.26,dark);B(-.10,.065,0,.39,.13,.32,col);let chuck=C(.38,.53,0,.105,.105,.22,steel);chuck.rotation.z=Math.PI/2;let bit=C(.55,.53,0,.03,.03,.24,dark);bit.rotation.z=Math.PI/2;break;
 case 'hammer':{B(0,.36,0,.11,.64,.15,col);B(0,.71,0,.52,.2,.24,steel);B(.26,.65,0,.16,.13,.12,steel);break}
 case 'wrench':{B(0,.40,0,.13,.61,.12,steel);T(0,.76,0,.15,.045,steel,Math.PI*1.65);T(0,.08,0,.10,.04,steel);break}
 case 'toolbox':{B(0,.32,0,.96,.56,.45,col);B(0,.58,0,.98,.12,.46,dark);B(0,.38,.236,.80,.05,.024,steel);T(0,.68,0,.17,.04,dark,Math.PI);break}
 case 'pants':B(-.13,.37,0,.23,.73,.18,col);B(.13,.37,0,.23,.73,.18,col);B(0,.68,0,.49,.19,.19,col);B(0,.74,.1,.45,.06,.025,dark);break;
 case 'dress':B(0,.69,0,.42,.47,.18,col);let skirt=C(0,.26,0,.18,.42,.55,col,12);skirt.scale.z=.45;B(-.18,.92,0,.075,.19,.14,col);B(.18,.92,0,.075,.19,.14,col);break;
 case 'chair':{B(0,.39,0,.68,.12,.66,col);B(0,.75,-.26,.68,.68,.13,col);for(const x of [-.26,.26])for(const z of [-.24,.24])B(x,.16,z,.09,.33,.09,steel);break}
 case 'sofa':{B(0,.33,0,1.24,.31,.61,col);B(0,.57,-.25,1.23,.52,.18,col);B(-.56,.52,0,.18,.34,.64,col);B(.56,.52,0,.18,.34,.64,col);for(const x of [-.42,.42])B(x,.09,0,.12,.19,.15,dark);break}
 case 'produce':{for(let i=0;i<7;i++){let x=(i%3-1)*.25,z=(Math.floor(i/3)-1)*.20;S(x,.15+(i===6?.19:0),z,.15,.14,.15,col);B(x,.30+(i===6?.19:0),z,.028,.07,.025,dark)}break}
 case 'headphones':{const t=T(0,.49,0,.34,.055,col,Math.PI);t.rotation.z=0;B(-.35,.35,0,.15,.32,.28,dark);B(.35,.35,0,.15,.32,.28,dark);B(-.39,.35,.015,.09,.28,.24,col);B(.39,.35,.015,.09,.28,.24,col);B(0,.045,0,.8,.09,.49,steel);break}
 case 'speaker':B(0,.39,0,.72,.78,.36,col);B(0,.4,.187,.63,.65,.035,dark);for(let i=0;i<2;i++){let t=C(0,.24+i*.31,.217,.115,.115,.035,black);t.rotation.x=Math.PI/2;let c=C(0,.24+i*.31,.24,.07,.07,.02,col);c.rotation.x=Math.PI/2}break;
 case 'watch':{B(0,.43,0,.25,.86,.12,col);B(0,.48,.06,.39,.4,.15,steel);B(0,.48,.145,.33,.34,.035,black);B(0,.48,.17,.19,.018,.02,mat('#baf779',.4,0,0xbaf779,.55));B(0,.55,.17,.018,.14,.02,white);break}
 case 'earbuds':S(0,.22,0,.37,.19,.25,white);B(0,.3,0,.62,.08,.38,white);S(-.16,.36,.03,.10,.10,.10,col);S(.16,.36,.03,.10,.10,.10,col);B(-.16,.27,.03,.08,.22,.07,col);B(.16,.27,.03,.08,.22,.07,col);break;
 case 'keyboard':{B(0,.11,0,.92,.13,.5,dark);for(let i=0;i<9;i++)for(let j=0;j<3;j++)B(-.39+i*.097,.197,-.15+j*.14,.075,.04,.102,i===8?col:white);break}
 case 'mouse':S(0,.21,0,.26,.20,.39,col);B(0,.22,.17,.015,.25,.32,dark);B(0,.36,.03,.06,.075,.12,dark);break;
 case 'camera':{B(0,.33,0,.78,.53,.34,dark);B(-.2,.63,0,.35,.1,.3,col);const l=C(.05,.34,.25,.225,.225,.22,col);l.rotation.x=Math.PI/2;const lens=C(.05,.34,.38,.17,.17,.035,black);lens.rotation.x=Math.PI/2;const gl=C(.05,.34,.41,.105,.105,.03,mat('#6f9fc2',.22,.7));gl.rotation.x=Math.PI/2;break}
 case 'lamp':C(0,.055,0,.26,.29,.11,steel);C(0,.37,0,.035,.04,.68,steel);C(0,.74,0,.19,.34,.35,col);break;
 case 'vase':C(0,.12,0,.25,.18,.24,col);S(0,.36,0,.29,.30,.29,col);C(0,.69,0,.14,.18,.28,col);C(0,.84,0,.155,.155,.035,dark);break;
 case 'plant':{C(0,.23,0,.3,.23,.46,col);C(0,.46,0,.29,.29,.03,dark);for(let i=0;i<7;i++){const a=i*2.4;const leaf=S(Math.cos(a)*.17,.59+(i%3)*.13,Math.sin(a)*.17,.095,.27,.07,mat(i%2?'#5e985a':'#92b778'));leaf.rotation.z=Math.cos(a)*.7;leaf.rotation.x=Math.sin(a)*.7}break}
 case 'pillow':{const m=S(0,.31,0,.43,.30,.19,col);m.rotation.z=.08;B(0,.31,.18,.73,.035,.02,white);break}
 case 'clock':{let m=C(0,.48,0,.37,.37,.16,col);m.rotation.x=Math.PI/2;m=C(0,.48,.085,.32,.32,.025,white);m.rotation.x=Math.PI/2;B(0,.59,.115,.028,.23,.025,dark);let hand=B(.09,.48,.12,.18,.025,.025,dark);hand.rotation.z=-.4;break}
 case 'jar':case 'tin':C(0,.3,0,.25,.25,.55,col);C(0,.62,0,.26,.26,.09,steel);decal(0,.31,.254,.31,.30);break;
 case 'bottle':C(0,.32,0,.19,.20,.64,col);C(0,.69,0,.145,.18,.1,col);C(0,.78,0,.105,.105,.12,dark);decal(0,.31,.204,.26,.37);break;
 case 'tube':{B(0,.4,0,.4,.61,.22,col);B(0,.07,0,.31,.14,.19,white);decal(0,.42,.115,.34,.49);break}
 case 'weight':{S(0,.26,0,.28,.26,.28,dark);T(0,.52,0,.18,.06,col,Math.PI);B(0,.05,0,.3,.065,.28,black);break}
 case 'mat':{const c=C(0,.24,0,.22,.22,.83,col);c.rotation.z=Math.PI/2;const t=T(.425,.24,0,.155,.025,dark);t.rotation.y=Math.PI/2;B(-.19,.25,0,.09,.47,.47,dark);B(.19,.25,0,.09,.47,.47,dark);break}
 case 'backpack':case 'bag':{B(0,.37,0,.58,.67,.31,col);S(0,.69,0,.29,.16,.155,col);B(0,.22,.19,.43,.27,.13,dark);B(0,.37,.225,.43,.035,.02,steel);T(0,.84,0,.15,.025,dark,Math.PI);B(-.28,.36,.11,.055,.65,.12,dark);B(.28,.36,.11,.055,.65,.12,dark);break}
 case 'shoe':{S(0,.09,0,.414,.082,.177,white);S(0,.033,0,.411,.036,.174,dark);S(.055,.185,0,.359,.127,.165,col);S(-.205,.265,0,.18,.211,.152,col);S(-.235,.374,0,.124,.08,.137,black);S(-.13,.31,0,.21,.113,.129,col);for(let i=0;i<5;i++){const lace=B(-.12+i*.061,.402-i*.021,0,.028,.027,.206,white);lace.rotation.z=-.19;B(-.12+i*.061,.378-i*.022,.106,.019,.019,.017,steel);B(-.12+i*.061,.378-i*.022,-.106,.019,.019,.017,steel)}for(const side of [-1,1]){const stripe=B(.02,.225,side*.16,.23,.033,.016,white);stripe.rotation.z=-.38;B(-.25,.148,side*.16,.095,.07,.017,dark)}for(let i=0;i<8;i++)B(-.32+i*.091,.025,.168,.044,.022,.015,dark);break}
 case 'cap':S(0,.28,0,.28,.23,.25,col);S(.01,.1,.30,.28,.055,.34,col);break;
 case 'shirt':{B(0,.37,0,.48,.67,.20,col);let b=B(-.32,.55,0,.22,.35,.20,col);b.rotation.z=-.62;b=B(.32,.55,0,.22,.35,.20,col);b.rotation.z=.62;T(0,.68,.12,.12,.022,white,Math.PI);B(0,.36,.115,.21,.03,.02,white);break}
 case 'basket':{C(0,.25,0,.37,.28,.5,col);for(let i=0;i<5;i++)C(0,.08+i*.095,0,.29+i*.018,.29+i*.018,.018,white);T(0,.5,0,.27,.035,dark,Math.PI);break}
 default:{const h=p.shape==='carton'?.85:p.shape==='coffee'?.76:.65,w=p.shape==='carton'?.36:.55;B(0,h/2,0,w,h,.34,col);decal(0,h/2,.174,w*.94,h*.92);B(0,h+.023,0,w*.95,.045,.31,white);break}
 }return g
}
function floorTexture(){return texture(512,512,(c,w,h)=>{c.fillStyle='#d8d3c9';c.fillRect(0,0,w,h);let seed=912;const rand=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};for(let i=0;i<2400;i++){let v=100+Math.floor(rand()*130);c.fillStyle='rgba('+v+','+v+','+v+',.15)';c.fillRect(rand()*w,rand()*h,1+rand()*3,1+rand()*2)}c.strokeStyle='#9e9b90';c.lineWidth=2;c.strokeRect(1,1,w-2,h-2);c.strokeStyle='#eeebe1';c.strokeRect(4,4,w-8,h-8)})}
function shadow(parent,x,z,w,d){const tex=texture(128,128,(c,w,h)=>{const g=c.createRadialGradient(w/2,h/2,2,w/2,h/2,w/2);g.addColorStop(0,'#07171b88');g.addColorStop(1,'#07171b00');c.fillStyle=g;c.fillRect(0,0,w,h)});const p=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));p.position.set(x,.018,z);p.userData.softShadow=true;p.rotation.x=-Math.PI/2;parent.add(p);return p}
const shelfWood=mat('#b99b73',.54,.03),shelfMetal=mat('#545f5c',.45,.31),trim=mat('#d1c5b1',.49,.22),cyan=mat('#baf779',.35,0,0x95f665,.7),panelLight=mat('#f0f1e6',.35,0,0xd9ecd2,.38);
export function layoutCatalog(products){return planCatalog(products).floors[0]}
function productPhoto(p){
 const image=p.displayImage||p.image;if(!image)return null;
 const tex=texture(384,384,(c,w,h)=>{c.fillStyle='#eef1e8';c.fillRect(0,0,w,h);c.fillStyle=p.categoryColor;c.fillRect(0,0,w,10);c.fillStyle='#203337';c.font='bold 27px system-ui';c.textAlign='center';c.fillText(p.name,w/2,h/2,w-36);c.font='19px system-ui';c.fillText(p.brand||p.kind,w/2,h/2+34,w-36)});
 const img=new Image();try{if(new URL(image,location.href).origin!==location.origin)img.crossOrigin='anonymous'}catch{}
 img.onload=()=>{if(tex.userData.disposed)return;const c=tex.image.getContext('2d'),w=tex.image.width,h=tex.image.height;c.fillStyle='#f6f7f2';c.fillRect(0,0,w,h);const k=Math.min((w-24)/img.naturalWidth,(h-70)/img.naturalHeight),iw=img.naturalWidth*k,ih=img.naturalHeight*k;c.drawImage(img,(w-iw)/2,12+(h-70-ih)/2,iw,ih);c.fillStyle='#193036';c.fillRect(0,h-50,w,50);c.fillStyle='#f4f6e8';c.font='bold 20px system-ui';c.textAlign='center';c.fillText(p.name,w/2,h-19,w-20);tex.needsUpdate=true};
 img.src=image;return tex
}
export class StoreWorld{
 constructor(container,layout,meta={}){
  this.container=container;this.scene=new THREE.Scene();this.scene.background=new THREE.Color('#a5b8b7');this.scene.fog=new THREE.Fog('#a5b8b7',67,150);
  try{this.renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance',alpha:false})}catch{this.renderer=new SoftwareRenderer()}this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.55));this.renderer.shadowMap.enabled=!this.renderer.software;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.18;container.appendChild(this.renderer.domElement);
  this.cam=new THREE.PerspectiveCamera(60,1,.1,200);this.yaw=0;this.distance=7.7;this.height=4.4;this.wide=false;this.avatarView=false;this.look=new THREE.Vector3(0,2,-4);this.camTarget=new THREE.Vector3();
  this.scene.add(new THREE.HemisphereLight('#e7f4ff','#8d786a',1.85));const sun=new THREE.DirectionalLight('#fff2d5',2.6);sun.position.set(-18,32,15);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-42;sun.shadow.camera.right=42;sun.shadow.camera.top=48;sun.shadow.camera.bottom=-48;sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;sun.shadow.camera.far=100;this.scene.add(sun);this.sun=sun;const fill=new THREE.DirectionalLight('#c6e8ef',1.1);fill.position.set(12,15,-20);this.scene.add(fill);
  if(!this.renderer.software){const env=texture(512,256,(c,w,h)=>{const gr=c.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#e5f5ff');gr.addColorStop(.42,'#aac1cc');gr.addColorStop(.57,'#d7c7ae');gr.addColorStop(1,'#69767a');c.fillStyle=gr;c.fillRect(0,0,w,h);for(let i=0;i<5;i++){c.fillStyle='#fff9e6';c.fillRect(24+i*99,33,49,12)}});env.mapping=THREE.EquirectangularReflectionMapping;this.scene.environment=env;this.scene.environmentIntensity=.62}
  this.ambientGroup=group(this.scene);this.player=new THREE.Vector3();this.heading=Math.PI;this.robot=this.makeRobot();this.robotShadow=shadow(this.scene,0,0,2,1.55);
  this.raycaster=new THREE.Raycaster();this.pointer=new THREE.Vector2();this.focus=null;this.highlight=new THREE.SpotLight('#d7ff9c',15,7,Math.PI/6,.8,1.6);this.highlight.visible=false;this.scene.add(this.highlight,this.highlight.target);this.marker=new THREE.Mesh(new THREE.RingGeometry(.53,.65,32),new THREE.MeshBasicMaterial({color:'#baf779',transparent:true,opacity:.85,side:THREE.DoubleSide,depthWrite:false}));this.marker.rotation.x=-Math.PI/2;this.marker.position.y=.07;this.marker.visible=false;this.scene.add(this.marker);
  this.rebuild(layout,meta);this.resize();addEventListener('resize',()=>this.resize());
 }
 resize(){this.renderer.setSize(innerWidth,innerHeight);this.cam.aspect=innerWidth/innerHeight;this.cam.updateProjectionMatrix()}
 makeRobot(){this.avatar=defaultAvatar;this.rig=createAvatar(this.scene,this.avatar);return this.rig.root}
 setAvatar(profile){const rotation=this.robot.rotation.y;this.scene.remove(this.robot);this.avatar=profile;this.rig=createAvatar(this.scene,profile);this.robot=this.rig.root;this.robot.position.copy(this.player);this.robot.rotation.y=rotation;this.speedVector=new THREE.Vector2();this.robotShadow.scale.set(this.rig.radius/.53,this.rig.radius/.53,1);this.updateCamera(true)}
 humanoid(parent,paint='#e2e8e4',accent='#86ebc1'){return createAvatar(parent,{...defaultAvatar,npc:true})}
 animateRig(rig,time,phase,amplitude,run=false){animateAvatar(rig,.04,amplitude*4.2,time,run)}
  rebuild(layout,meta={}){
  if(this.store){this.scene.remove(this.store);const shared=new Set([boxGeo,sphereGeo,...geoCache.values()]),geometries=new Set(),materials=new Set(),textures=new Set();this.store.traverse(o=>{if(!o.isMesh)return;if(o.material?.map){textures.add(o.material.map);materials.add(o.material)}if(!shared.has(o.geometry))geometries.add(o.geometry)});for(const tx of textures){tx.userData.disposed=true;tx.dispose()}for(const m of materials)m.dispose();for(const g of geometries)g.dispose()}
  this.layout=Array.isArray(layout)?layoutCatalog(layout):layout;this.meta=meta;this.scene.userData.layout=this.layout;this.store=group(this.scene);this.obstacles=[];this.pickMeshes=[];this.productMap=new Map();
  const {minX,maxX,minZ,maxZ,zones}=this.layout,length=maxZ-minZ,mid=(maxZ+minZ)/2,width=maxX-minX;
  const tex=floorTexture();tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(width/2,length/2);
  const stone=mat('#d9d6cc',.39,.03),woodTex=texture(256,512,(ctx,w,h)=>{ctx.fillStyle='#b48f62';ctx.fillRect(0,0,w,h);for(let i=0;i<100;i++){ctx.strokeStyle=i%3?'#96764e35':'#f7deaa54';ctx.lineWidth=1+(i%3)*.5;ctx.beginPath();ctx.moveTo(i*2.7,0);ctx.bezierCurveTo(i*2.7+Math.sin(i)*5,h*.3,i*2.7+Math.cos(i)*3,h*.75,i*2.7,h);ctx.stroke()}}),wood=new THREE.MeshStandardMaterial({color:'#c9ab83',map:woodTex,roughness:.58,metalness:.02}),wall=mat('#f0ece4',.73,.02),frame=mat('#444b4b',.52,.26),brass=mat('#c4a982',.42,.44),glazing=mat('#a4bac4',.19,.18,0x77949a,.12);
  box(this.store,0,-.14,mid+4,width,.25,length+8,new THREE.MeshStandardMaterial({map:tex,bumpMap:tex,bumpScale:.025,roughness:.51,metalness:.04}));
  box(this.store,0,-.014,mid,12,.046,length,stone);
  for(const x of [-6.0,6.0]){box(this.store,x,.014,mid,.10,.022,length,brass);box(this.store,x+(x<0?.29:-.29),.014,mid,.045,.020,length,stone)}
  // Tall, open architectural ceiling. In overhead mode its geometry is hidden.
  this.ceiling=group(this.store);const ceilingPlane=new THREE.Mesh(new THREE.PlaneGeometry(width,length+12),mat('#dce5df',.86,.02));ceilingPlane.rotation.x=Math.PI/2;ceilingPlane.position.set(0,10.6,mid+4);this.ceiling.add(ceilingPlane);
  for(let z=maxZ;z>minZ;z-=11.5){box(this.ceiling,0,10.28,z,width,.28,.38,frame);for(const x of [-24,-12,0,12,24]){box(this.ceiling,x,9.97,z,8,.11,.43,frame);box(this.ceiling,x,9.86,z,7.85,.045,.36,panelLight);for(const dx of [-3.2,3.2]){const down=cyl(this.ceiling,x+dx,9.78,z,.10,.10,.12,panelLight,12)}}}
  // Bright window walls, timber cladding, architectural mullions and accent illumination.
  box(this.store,0,5.25,minZ-.18,width,10.5,.4,wall,true);box(this.store,0,.33,minZ+.1,width,.66,.35,frame);
  for(let x=minX+2;x<maxX;x+=1.2)box(this.store,x,4.35,minZ+.16,.17,8.7,.18,wood);
  box(this.store,0,6.35,minZ+.40,18,3.8,.4,frame,true);
  label(this.store,0,6.42,minZ+.62,17.4,3.45,textTex((meta.name||t('Virtual store')),floorName(this.layout.floor),'#baf779','#203238',91));
  for(const side of [-1,1]){
    const x=side*width/2;box(this.store,x,.68,mid,.45,1.36,length,wall,true);box(this.store,x,10,mid,.6,1.08,length,frame);
    for(let z=minZ+2;z<=maxZ;z+=7){box(this.store,x,5.35,z,.52,8.0,.22,frame);box(this.store,x,5.35,z+3.45,.14,7.85,6.78,glazing);box(this.store,x-side*.1,5.5,z+3.5,.19,.075,6.75,brass);box(this.store,x-side*.13,9.24,z+3.5,.24,.10,6.72,panelLight)}
    // Sophisticated column grid and continuous fascia.
    for(let z=maxZ-7;z>minZ+3;z-=23){const cx=side*31.7;box(this.store,cx,5.1,z,.65,10.2,.65,frame,true);box(this.store,cx,.27,z,1.05,.54,1.05,brass);box(this.store,cx,9.9,z,1.05,.48,1.05,brass);this.obstacle(cx,z,1.05,1.05)}
  }
  // Wayfinding pylons, entrance services, lounge and full-size checkout lanes.
  const service=(x,z,title,subtitle)=>{const island=group(this.store,x,0,z);box(island,0,.16,0,6.7,.32,2.5,frame,true);box(island,0,.74,0,6.35,1.3,2.2,wood,true);box(island,0,1.46,0,6.65,.17,2.52,stone,true);box(island,0,.22,1.13,6.2,.065,.04,cyan);for(let i=0;i<2;i++){const h=group(island,-1.75+i*3.5,1.54,-.22);box(h,0,.12,0,.6,.23,.40,frame,true);box(h,0,.53,0,.15,.68,.16,brass);const screen=box(h,0,.84,0,1.04,.60,.10,frame,true);screen.rotation.x=-.16;label(h,0,.85,.063,.95,.48,textTex(title,subtitle,'#baf779','#1b353c',63));box(h,0,.22,.55,.44,.07,.32,frame,true)}label(island,0,.82,1.116,5.2,1.0,textTex(title,subtitle,'#baf779','#21383e',69));this.obstacle(x,z,6.7,2.5);shadow(this.store,x,z,7.8,3.7)};
  service(this.layout.information.x,this.layout.information.z+2,t('Information'),t('Store services'));service(this.layout.checkout.x,this.layout.checkout.z+2,t('Checkout'),t('Shopping bag'));
  const portal=group(this.store,0,0,maxZ-.8);
  for(const side of [-1,1]){box(portal,side*5.7,3.8,0,.52,7.6,.65,frame,true);box(portal,side*5.43,3.8,.02,.09,7.45,.18,cyan);this.obstacle(side*5.7,maxZ-.8,.70,.70)}
  box(portal,0,7.45,0,12.0,.55,.72,frame);const welcomeTex=textTex(t('Welcome'),meta.name||t('Virtual store'),'#baf779','#1c3238',78);label(portal,0,7.03,-.39,7.0,1.18,welcomeTex,Math.PI);label(portal,0,7.03,.39,7.0,1.18,welcomeTex);
  // Real storefront detailing: glazed entrance, mullions, handles, display planters and tactile entry mat.
  const facade=this.facade=group(this.store,0,0,maxZ+.42);
  for(const side of [-1,1]){box(facade,side*19.6,3.8,0,27.2,7.6,.22,wall);for(let j=0;j<4;j++){const x=side*(7.7+j*6.3);box(facade,x,3.60,-.15,5.92,6.5,.08,glazing);box(facade,x-2.98,3.6,-.20,.12,7.05,.13,frame);box(facade,x+2.98,3.60,-.20,.12,7.05,.13,frame);box(facade,x,6.86,-.20,6.1,.12,.14,frame);box(facade,x,.32,-.20,6.1,.12,.14,frame)}}
  box(facade,0,7.4,0,68,.36,.48,frame);for(const x of [-5.2,5.2]){box(facade,x,3.15,-.14,.12,6.3,.15,frame);box(facade,x,1.16,-.19,.11,.72,.11,brass)}
  box(this.store,0,.027,maxZ-1.7,8.6,.04,2.7,mat('#4b524e',.9,.01));for(let x=-4.1;x<4.2;x+=.38)box(this.store,x,.05,maxZ-1.7,.055,.018,2.65,mat('#747b73',.91,0));
  // Curated rest areas outside the merchandise bays.
  for(const sign of [-1,1]){const x=sign*9.4,z=maxZ-7.5;box(this.store,x,.24,z,3.9,.48,1.35,frame,true);box(this.store,x,.57,z,3.8,.25,1.27,mat('#b19c84',.76,.04),true);box(this.store,x,.95,z-.53,3.8,.68,.20,wood,true);this.obstacle(x,z,3.9,1.35);shadow(this.store,x,z,4.5,2)}
  // Repeated retail seating clusters and natural greenery placed outside the walking corridors.
  for(const side of [-1,1]){
   const px=side*14.3,pz=maxZ-5.6;const planter=group(this.store,px,0,pz);cyl(planter,0,.43,0,.77,.59,.86,stone,24,true);cyl(planter,0,.88,0,.68,.68,.06,mat('#645c4a',.94,0),24);
   for(let stem=0;stem<3;stem++){const x=(stem-1)*.16,z=Math.sin(stem*2)*.15;cyl(planter,x,1.52,z,.045,.055,1.34,wood,12);for(let i=0;i<7;i++){const angle=i*2.4+stem;const leaf=sphere(planter,x+Math.cos(angle)*(.25+i*.025),1.55+i*.14,z+Math.sin(angle)*(.25+i*.025),.13,.30,.09,mat(i%2?'#4f8054':'#789d55',.72,.02));leaf.rotation.z=Math.cos(angle)*.9;leaf.rotation.x=Math.sin(angle)*.85}}
   this.obstacle(px,pz,1.57,1.57);shadow(this.store,px,pz,2.0,2.0)
  }
  // Ceiling-mounted circular luminaires in the main promenade.
  for(let z=maxZ-14;z>minZ+5;z-=18){let ring=torus(this.ceiling,0,9.32,z,3.45,.075,frame);ring.rotation.x=Math.PI/2;ring=torus(this.ceiling,0,9.22,z,3.40,.061,panelLight);ring.rotation.x=Math.PI/2;for(const x of [-2.7,2.7])cyl(this.ceiling,x,9.9,z,.018,.018,1.12,brass,8)}
  zones.forEach(z=>this.makeZone(z));
  for(let z=maxZ-13;z>minZ+3;z-=23){for(const x of [-30.7,30.7]){let p={shape:'plant',color:'#b0a18a',name:'Plant',brand:'',kind:''};const g=group(this.store,x,0,z);g.scale.setScalar(2.2);model(g,p,false);this.obstacle(x,z,1.35,1.35)}}
  this.createLife();this.setActivity(this.activity!==false);this.stopMovement();this.player.set(this.layout.entrance.x,0,this.layout.entrance.z);this.heading=Math.PI;this.yaw=0;this.robot.position.copy(this.player);this.robot.rotation.y=this.heading;this.updateCamera(true);this.setFocus(null);
 }
 obstacle(x,z,w,d){this.obstacles.push({x,z,w,d})}
 makeZone(zone){
  const {x,z,color,name,products,width:zoneW}=zone,zoneMat=mat(color,.56,.15),signW=Math.min(13.6,zoneW-2.2);
  box(this.store,x,.004,z,zoneW,.022,zone.depth,mat('#d5d0c4',.58,.03));box(this.store,x,.024,z+zone.depth/2-.15,zoneW,.025,.075,zoneMat);
  for(let sx of [-1,1])box(this.store,x+(zoneW/2-.035)*sx,.024,z,.075,.022,zone.depth,zoneMat);
  const sign=group(this.store,x,0,z-zone.depth/2+.5);for(const side of [-1,1]){box(sign,side*(signW/2-.10),2.72,0,.18,5.45,.18,shelfMetal,true);this.obstacle(x+side*(signW/2-.10),z-zone.depth/2+.5,.26,.26)}
  box(sign,0,4.58,0,signW,1.28,.24,shelfMetal,true);box(sign,0,3.91,.14,signW-.05,.075,.17,zoneMat);
  const fixtureNames=[...new Set(zone.racks.map(r=>t(fixtureTypes[r.fixture])))].join(' / ');
  label(sign,0,4.6,.135,signW-.22,1.19,textTex(name,fixtureNames,color,'#35413e',name.length>17?61:77));
  for(const plan of zone.racks){
   const {fixture,depth:rd,width:rw,positions}=plan,rz=plan.z,rack=group(this.store,plan.x,0,rz);this.obstacle(plan.x,rz,rw,rd);shadow(this.store,plan.x,rz,rw+1,rd+1.1);
   const accent=zoneMat,slotW=rw/plan.slots;
   if(fixture==='rail'){
    box(rack,0,.09,0,rw,.18,rd,shelfMetal,true);for(const side of [-1,1]){box(rack,side*(rw/2-.2),1.55,0,.12,3,.12,trim,true);box(rack,side*(rw/2-.2),.16,0,.24,.2,rd,trim)}
    box(rack,0,2.92,0,rw,.13,.14,trim,true);box(rack,0,3.10,0,rw,.09,.15,accent);box(rack,0,.4,0,rw,.11,rd-.1,shelfWood,true);
   }else if(fixture==='podium'){
    box(rack,0,.1,0,rw,.2,rd,shelfMetal,true);box(rack,0,.25,0,rw,.12,rd,trim);box(rack,0,.30,rd/2+.02,rw,.05,.04,accent)
   }else if(fixture==='counter'){
    box(rack,0,.65,0,rw,1.3,rd,shelfMetal,true);box(rack,0,1.35,0,rw+.12,.14,rd+.1,shelfWood,true);box(rack,0,.9,rd/2+.01,rw,.12,.03,accent);box(rack,0,1.52,-rd/2+.12,rw,.25,.17,trim);
   }else if(fixture==='pegboard'){
    box(rack,0,.12,0,rw,.24,rd,shelfMetal,true);box(rack,0,.55,0,rw,.12,rd-.10,shelfWood,true);
    const peg=texture(768,192,(c,w,h)=>{c.fillStyle='#a1aaa3';c.fillRect(0,0,w,h);c.fillStyle='#3c5655';for(let i=10;i<w;i+=17)for(let j=10;j<h;j+=17){c.beginPath();c.arc(i,j,2.3,0,Math.PI*2);c.fill()}});
    box(rack,0,1.8,-rd/2+.18,rw,2.6,.16,shelfMetal,true);label(rack,0,1.8,-rd/2+.28,rw-.12,2.53,peg);box(rack,0,3.16,0,rw,.16,rd,accent)
   }else if(fixture==='bin'){
    box(rack,0,.17,0,rw,.34,rd,shelfMetal,true);box(rack,0,.65,0,rw,.65,rd-.08,shelfWood,true);box(rack,0,1.0,0,rw+.025,.12,rd,trim);for(let j=0;j<=plan.slots;j++){const xx=-rw/2+j*slotW;box(rack,xx,1.13,0,.11,.25,rd,shelfWood)}box(rack,0,1.13,rd/2-.05,rw,.25,.10,accent);box(rack,0,1.18,-rd/2+.05,rw,.36,.10,shelfWood);
   }else if(fixture==='kiosk'){
    box(rack,0,.18,0,rw,.36,rd,shelfMetal,true);box(rack,0,.78,0,rw,1.22,rd-.22,shelfMetal,true);box(rack,0,1.41,0,rw,.12,rd,accent);box(rack,0,2.18,-rd/2+.3,rw,1.4,.15,shelfMetal,true)
   }else{
    box(rack,0,.1,0,rw,.2,rd,shelfMetal,true);box(rack,0,.22,0,rw-.18,.10,rd+.04,trim);box(rack,0,1.62,-rd/2+.16,rw,2.9,.22,shelfMetal,true);
    for(let tier of [0,1]){let y=.64+tier*1.25;box(rack,0,y,.02,rw,.14,rd,shelfWood,true);box(rack,0,y-.05,rd/2+.05,rw,.10,.035,trim);if(tier===1)box(rack,0,y-.11,.68,rw-.25,.035,.08,panelLight)}
    for(let i=0;i<=plan.slots;i++){const xx=-rw/2+i*slotW;box(rack,xx,1.64,0,.095,3.15,rd+.12,shelfMetal,true)}box(rack,0,3.15,0,rw+.1,.17,rd+.14,shelfMetal,true);box(rack,0,3.25,.68,rw,.055,.075,accent);box(rack,0,3.06,rd/2-.15,rw-.12,.045,.12,panelLight);box(rack,0,.28,rd/2+.03,rw-.18,.075,.035,accent);
   }
   for(const pos of positions){
    const p=pos.product,xx=pos.x-plan.x,tag=tagTex(p.name,money(p),color),photo=productPhoto(p);
    const pickable=o=>o.traverse(m=>{if(m.isMesh){m.userData.product=p;this.pickMeshes.push(m)}});
    const addTag=(yy,zz,w=slotW-.28)=>{const a=label(rack,xx,yy,zz,w,.42,tag);pickable(a)};
    const picture=(cx,cy,cz,w,h)=>{if(!photo)return;box(rack,cx,cy,cz-.08,w+.1,h+.1,.09,shelfMetal,true);const a=label(rack,cx,cy,cz,w,h,photo);pickable(a)};
    const item=(cx,y,cz,scale,labelled=true)=>{const root=group(rack,cx,y,cz);root.scale.setScalar(scale);model(root,p,labelled);pickable(root);return root};
    const hasModel=!photo||p.shape!=='box';
    if(fixture==='podium'){
     box(rack,xx,.39,0,slotW-.25,.25,rd-.23,shelfWood,true);
     if(hasModel)item(xx-(photo?.55:0),.52,-.04,Math.min(1.65,slotW*.53),false);
     if(photo)picture(xx+(hasModel?.95:0),hasModel?1.40:1.55,.40,hasModel?1.25:2.05,hasModel?1.25:2.05);
     addTag(.39,rd/2+.045);
    }else if(fixture==='rail'){
     const hanger=group(rack,xx,2.61,0);torus(hanger,0,.16,0,.14,.025,trim,Math.PI*1.65);
     let arm=box(hanger,-.28,-.05,0,.62,.045,.045,trim);arm.rotation.z=.31;arm=box(hanger,.28,-.05,0,.62,.045,.045,trim);arm.rotation.z=-.31;
     if(hasModel)item(xx-(photo?.42:0),1.03,0,1.42,false);
     if(photo)picture(xx+(hasModel?.76:0),1.65,.32,hasModel?1.0:1.58,hasModel?1.0:1.58);
     addTag(.40,rd/2+.06)
    }else if(fixture==='pegboard'){
     box(rack,xx,1.58,-.35,.78,.08,.75,trim);
     if(hasModel)item(xx-(photo?.45:0),1.62,-.13,1.06,false);
     if(photo)picture(xx+(hasModel?.68:0),1.96,.14,hasModel?1.12:1.61,hasModel?1.12:1.61);
     addTag(.55,rd/2+.06)
    }else if(fixture==='counter'){
     box(rack,xx,1.49,-.05,slotW-.35,.15,.92,trim,true);
     if(hasModel)item(xx-(photo?.46:0),1.57,-.04,1.09,false);
     if(photo)picture(xx+(hasModel?.72:0),1.96,.24,hasModel?1.06:1.42,hasModel?1.06:1.42);
     addTag(1.16,rd/2+.06)
    }else if(fixture==='bin'){
     if(hasModel){item(xx-.49,1.08,-.08,.94,false);item(xx+.49,1.08,-.08,.94,false)}
     if(photo)picture(xx,1.77,-.32,1.21,1.21);
     addTag(1.12,rd/2+.025)
    }else if(fixture==='kiosk'){
     if(photo)picture(xx,2.17,-.3,1.3,1.3);else{item(xx,1.46,0,.95,false)}
     addTag(1.2,rd/2+.05)
    }else{
     const header=textTex(p.brand||p.kind,p.kind===p.brand?'':p.kind,color,'#243b3d',61);label(rack,xx,2.88,.805,slotW-.2,.7,header);
     for(const tier of [0,1]){
      const yy=.72+tier*1.25;
      if(photo){if(hasModel)item(xx-.43,yy,.12,.91,false);picture(xx+(hasModel?.63:0),yy+.48,.35,hasModel?.87:1.05,hasModel?.92:1.02)}
      else{item(xx-.47,yy,.15,tier===1?1.09:.94);item(xx+.55,yy,-.10,tier===1?1.02:.86,false)}
      addTag(yy-.105,rd/2+.075)
     }
    }
    this.productMap.set(p.id,pos)
   }
  }
  const accent=texture(512,128,(c,w,h)=>{c.fillStyle=color;c.fillRect(0,0,w,h);c.fillStyle='#14272b';c.font='800 42px system-ui';c.fillText(name.toUpperCase(),16,78,480)});
  const floorLabel=new THREE.Mesh(new THREE.PlaneGeometry(Math.min(11,zoneW-.35),1.5),new THREE.MeshBasicMaterial({map:accent,transparent:true,opacity:.86}));floorLabel.rotation.x=-Math.PI/2;floorLabel.position.set(x,.045,z+zone.depth/2-.95);this.store.add(floorLabel);
 }
 createLife(){
  this.crowd=[];this.life=group(this.store);const l=this.layout;
  // Independent shopper androids travel between open aisles, pause to browse and continue.
  const routes=[
   [[-3,l.maxZ-11],[-3,l.minZ+7],[3,l.minZ+7],[3,l.maxZ-11]],
   [[3,l.maxZ-14],[3,l.minZ+11],[-3,l.minZ+11],[-3,l.maxZ-14]],
   [[-8.5,l.maxZ-15],[-8.5,l.minZ+8],[-4,l.minZ+8],[-4,l.maxZ-15]]
  ];
  routes.forEach((route,i)=>{const rig=this.humanoid(this.life,['#789db7','#c3a78a','#9fbbb1'][i],['#75d7ff','#f4bd7d','#9be9b3'][i]);rig.root.scale.setScalar(.91+i*.025);const a=route[0];rig.root.position.set(a[0],0,a[1]);const drop=shadow(this.life,a[0],a[1],1.6,1.3);this.crowd.push({rig,route,next:1,speed:(rig.walkSpeed||1.5)*(.80+i*.075),pause:i*.8,phase:i*2,drop})});
  // Station hosts stand at information and checkout, distinct from real customer sessions.
  for(const [loc,accent] of [[l.information,'#8bd6ef'],[l.checkout,'#f1cc86']]){const rig=this.humanoid(this.life,'#e5dac9',accent);rig.root.scale.setScalar(.95);rig.root.position.set(loc.x-1.5,0,loc.z+4.05);rig.root.rotation.y=Math.PI;this.crowd.push({rig,route:null,phase:Math.random()*6})}
  // Animated wayfinding beacons. No simulated users or fake activity metrics.
  this.beacons=[];for(const z of l.zones){const g=group(this.life,z.x,3.75,z.z+z.depth/2-1.8);const ring=torus(g,0,0,0,.20,.024,mat(z.color,.24,.3,z.color,1.6));ring.rotation.y=.35;this.beacons.push(g)}
 }
 updateLife(dt,time){
  if(!this.life||this.low||this.activity===false)return;
  for(const npc of this.crowd){let amp=0;if(npc.route){const {rig,route}=npc;const p=rig.root.position;const goal=route[npc.next];const dx=goal[0]-p.x,dz=goal[1]-p.z,d=Math.hypot(dx,dz);const near=Math.hypot(p.x-this.player.x,p.z-this.player.z)<1.9;if(npc.pause>0){npc.pause-=dt}else if(d<.3){npc.next=(npc.next+1)%route.length;npc.pause=1.2+npc.phase*.22}else if(!near){const step=Math.min(d,npc.speed*dt);const nx=p.x+dx/d*step,nz=p.z+dz/d*step;if(this.isWalkable(nx,nz,.43)){p.x=nx;p.z=nz;amp=npc.speed;npc.phase+=dt*7;const heading=Math.atan2(dx,dz),delta=Math.atan2(Math.sin(heading-rig.root.rotation.y),Math.cos(heading-rig.root.rotation.y));rig.root.rotation.y+=delta*Math.min(1,dt*6)}else{npc.next=(npc.next+1)%route.length;npc.pause=.45}}npc.drop.position.x=p.x;npc.drop.position.z=p.z}
   animateAvatar(npc.rig,dt,amp,time+npc.phase,false)
  }
  this.beacons.forEach((g,i)=>{g.position.y=3.78+Math.sin(time*1.6+i)*.12;g.rotation.y=time*.75+i})
 }
 isWalkable(x,z,r=.52){const l=this.layout;if(x<l.minX+r||x>l.maxX-r||z<l.minZ+r||z>l.maxZ-r)return false;return !this.obstacles.some(o=>Math.abs(x-o.x)<o.w/2+r&&Math.abs(z-o.z)<o.d/2+r)}
 nearestWalkable(x,z){
  const l=this.layout;x=THREE.MathUtils.clamp(x,l.minX+.75,l.maxX-.75);z=THREE.MathUtils.clamp(z,l.minZ+.75,l.maxZ-.75);
  if(this.isWalkable(x,z,this.rig?.radius||.52))return {x,z};for(let r=.5;r<=8;r+=.5)for(let a=0;a<Math.PI*2;a+=Math.PI/12){let xx=x+Math.cos(a)*r,zz=z+Math.sin(a)*r;if(this.isWalkable(xx,zz,this.rig?.radius||.52))return {x:xx,z:zz}}return this.layout.entrance
 }
 teleport(x,z,face=null){this.stopMovement();this.avatarView=false;const p=this.nearestWalkable(x,z);this.player.set(p.x,0,p.z);this.robot.position.copy(this.player);if(face){this.distance=Math.min(this.distance,8.5);this.heading=Math.atan2(face.x-p.x,face.z-p.z);this.yaw=Math.atan2(-(face.x-p.x),-(face.z-p.z));this.robot.rotation.y=this.heading}this.updateCamera(true);this.setFocus(null)}
 nearestProduct(max=3.3){let best=null,dist=max;for(const pos of this.productMap.values()){let d=Math.hypot(this.player.x-pos.walkX,this.player.z-pos.walkZ);if(d<dist&&this.player.z>pos.z-.25){dist=d;best=pos}}return best}
 setFocus(pos){if(this.focus?.product?.id===pos?.product?.id)return;this.focus=pos;this.highlight.visible=!!pos;this.marker.visible=!!pos;if(pos){this.highlight.position.set(pos.x,4.9,pos.z+1.3);this.highlight.target.position.set(pos.x,1.8,pos.z-.35);this.marker.position.set(pos.walkX,.07,pos.walkZ)}}
 move(dx,dz,run,dt){
  dt=Math.min(dt,.08);const input=Math.min(1,Math.hypot(dx,dz));if(input>.02)this.avatarView=false;
  const c=Math.cos(this.yaw),s=Math.sin(this.yaw),len=Math.max(1,Math.hypot(dx,dz)),wx=(dx*c+dz*s)/len,wz=(-dx*s+dz*c)/len,speed=run?(this.rig.runSpeed||5.3):(this.rig.walkSpeed||2.9),targetX=wx*speed,targetZ=wz*speed;
  this.speedVector??=new THREE.Vector2();const smoothing=1-Math.exp(-dt*(input>.02?7.5:12));this.speedVector.x+=(targetX-this.speedVector.x)*smoothing;this.speedVector.y+=(targetZ-this.speedVector.y)*smoothing;
  if(input<.02&&this.speedVector.length()<.055)this.speedVector.set(0,0);const actual=this.speedVector.length(),beforeX=this.player.x,beforeZ=this.player.z,r=this.rig.radius;
  if(actual>.02){const steps=Math.max(1,Math.ceil(actual*dt/.15));for(let i=0;i<steps;i++){const nx=this.player.x+this.speedVector.x*dt/steps,nz=this.player.z+this.speedVector.y*dt/steps;if(this.isWalkable(nx,this.player.z,r))this.player.x=nx;if(this.isWalkable(this.player.x,nz,r))this.player.z=nz}this.heading=Math.atan2(this.speedVector.x,this.speedVector.y)}
  const traveled=Math.hypot(this.player.x-beforeX,this.player.z-beforeZ),groundSpeed=dt?traveled/dt:0,time=performance.now()/1000;
  animateAvatar(this.rig,dt,groundSpeed,time,run&&groundSpeed>(this.rig.walkSpeed||2.9)*.92);this.updateLife(dt,time);
  this.robot.position.copy(this.player);const delta=Math.atan2(Math.sin(this.heading-this.robot.rotation.y),Math.cos(this.heading-this.robot.rotation.y));this.robot.rotation.y+=delta*(1-Math.exp(-dt*10));this.robotShadow.position.x=this.player.x;this.robotShadow.position.z=this.player.z;this.updateCamera(false);return groundSpeed>.06
 }
 stopMovement(){this.speedVector?.set(0,0)}
  updateCamera(snap){
  let d=this.avatarView?Math.max(3.1,this.rig.height*2):this.wide?Math.max(20,this.distance*1.8):this.distance,h=this.avatarView?Math.max(1.55,this.rig.height*1.14):this.wide?15:this.height;const angle=this.avatarView?this.heading:this.yaw,l=this.layout,s=Math.sin(angle),c=Math.cos(angle);
  if(!this.wide&&h<10){for(let q=.7;q<=d;q+=.22){const x=this.player.x+s*q,z=this.player.z+c*q;if(this.obstacles.some(o=>Math.abs(x-o.x)<o.w/2+.24&&Math.abs(z-o.z)<o.d/2+.24)){const limited=Math.max(1.7,q-.5);h=2.6+(h-2.6)*Math.max(.35,limited/d);d=limited;break}}}
  const desired=new THREE.Vector3(this.player.x+s*d,h,this.player.z+c*d);desired.x=THREE.MathUtils.clamp(desired.x,l.minX+1,l.maxX-1);desired.z=Math.max(l.minZ+.7,desired.z);
  const ahead=this.avatarView?0:Math.min(4.3,d*.52),look=new THREE.Vector3(this.player.x-s*ahead,this.avatarView?this.rig.height*.53:Math.min(2.35,1.8+d*.065),this.player.z-c*ahead);
  if(snap||this.cam.position.distanceTo(desired)>5){this.cam.position.copy(desired);this.look.copy(look)}else{this.cam.position.lerp(desired,.19);this.look.lerp(look,.16)}this.cam.lookAt(this.look);if(this.ceiling)this.ceiling.visible=this.cam.position.y<10.35;if(this.facade)this.facade.visible=this.cam.position.z<l.maxZ+.15
 }
 nearestService(){const l=this.layout;for(const [id,p] of [['checkout',l.checkout],['information',l.information]])if(Math.hypot(this.player.x-p.x,this.player.z-p.z)<3.9)return id;return null}
 drag(dx,dy){this.avatarView=false;this.yaw-=dx*.006;this.height=THREE.MathUtils.clamp(this.height+dy*.028,3.4,12.8);this.updateCamera(false)}
 zoom(delta){this.distance=THREE.MathUtils.clamp(this.distance+delta*.012,5.5,23)}
 pick(clientX,clientY){const b=this.renderer.domElement.getBoundingClientRect();this.pointer.set((clientX-b.left)/b.width*2-1,-((clientY-b.top)/b.height)*2+1);this.raycaster.setFromCamera(this.pointer,this.cam);const hits=this.raycaster.intersectObjects(this.pickMeshes,false);return hits[0]?.object.userData.product||null}
 setActivity(on){this.activity=!!on;if(this.life)this.life.visible=this.activity&&!this.low;}
 setQuality(low){this.low=low;if(this.life)this.life.visible=!low&&this.activity!==false;this.renderer.setPixelRatio(Math.min(devicePixelRatio,low?1:1.55));this.renderer.shadowMap.enabled=!low;this.resize()}
 render(){this.renderer.render(this.scene,this.cam)}
}
let previewRenderer;
export function productPreview(p){
 try{
  if(!previewRenderer){try{previewRenderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})}catch{previewRenderer=new SoftwareRenderer({alpha:true})}previewRenderer.setSize(520,260);previewRenderer.setClearColor(0,0);previewRenderer.outputColorSpace=THREE.SRGBColorSpace;previewRenderer.toneMapping=THREE.ACESFilmicToneMapping;previewRenderer.toneMappingExposure=1.4}
  const sc=new THREE.Scene();sc.add(new THREE.HemisphereLight('#f0f9ff','#99836e',2.2));const l=new THREE.DirectionalLight('#fff2da',3.1);l.position.set(2,3,2);sc.add(l);let g=model(sc,p);const b=new THREE.Box3().setFromObject(g),center=b.getCenter(new THREE.Vector3());g.position.sub(center);const size=b.getSize(new THREE.Vector3());const d=Math.max(size.x*1.25,size.y*1.85,size.z*1.25)*1.6;const cam=new THREE.PerspectiveCamera(34,2,.01,30);cam.position.set(d*.38,d*.24,d);cam.lookAt(0,0,0);previewRenderer.render(sc,cam);const image=document.createElement('img');image.src=previewRenderer.domElement.toDataURL('image/png');image.alt=p.name;image.style.background='transparent';sc.traverse(o=>{if(o.isMesh&&o.material?.map){o.material.map.dispose();o.material.dispose()}});return image
 }catch{return document.createTextNode(p.name)}
}
