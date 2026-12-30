import * as THREE from './vendor/three.module.min.js';
import {SoftwareRenderer} from './software.js';
import {verifiedModels,prepareRealAvatar,createRealAvatar,animateRealAvatar} from './robots.js';
export {prepareRealAvatar,realAvatarReady} from './robots.js';
// Recognition references are descriptive; all built-in meshes and names are original.
// This is a curated roster, not an independently measured popularity chart.
const humanoids=[
['Atlas','Atlas (Boston Dynamics)'],['Astra','ASIMO (Honda)'],['Sentinel','Optimus (Tesla)'],['Vector','Figure 01 (Figure AI)'],['Vega','Figure 02 (Figure AI)'],
['Apollo','Apollo (Apptronik)'],['Stride','Digit (Agility Robotics)'],['Pioneer','Phoenix (Sanctuary AI)'],['Nova','NEO (1X)'],['Eclipse','H1 (Unitree)'],
['Kinetic','G1 (Unitree)'],['Cipher','Walker (UBTECH)'],['Cobalt','Walker S (UBTECH)'],['Jade','GR-1 (Fourier)'],['Orion','GR-2 (Fourier)'],
['Pulse','NAO (Aldebaran)'],['Nimbus','Pepper (SoftBank Robotics)'],['Mira','Sophia (Hanson Robotics)'],['Muse','Ameca (Engineered Arts)'],['Kai','iCub (IIT)'],
['Beacon','Robonaut 2 (NASA)'],['Horizon','Valkyrie (NASA)'],['Cinder','TALOS (PAL Robotics)'],['Silver','REEM-C (PAL Robotics)'],['Axiom','ARMAR-6 (KIT)'],
['Tandem','HRP-2 (AIST)'],['Zephyr','HRP-4 (AIST)'],['Sable','HRP-5P (AIST)'],['Lumen','HRP-4C (AIST)'],['Aria','T-HR3 (Toyota)'],
['Triton','TORO (DLR)'],['Delta','DARwIn-OP (ROBOTIS)'],['Echo','ROBOTIS OP3'],['Comet','Poppy Humanoid'],['Axel','NimbRo-OP2X'],
['Solstice','ERICA (Hiroshi Ishiguro Laboratories)'],['Iris','Geminoid HI (Hiroshi Ishiguro Laboratories)'],['Seren','Actroid (Kokoro)'],['Silk','RoboThespian (Engineered Arts)'],['Cosmo','Kirobo (Toyota)'],
['Talon','RoboSapien (WowWee)'],['Orbit','RoboSapien V2 (WowWee)'],['Quartz','Alpha 1S (UBTECH)'],['Dash','Alpha Mini (UBTECH)'],['Flint','JD Humanoid (EZ-Robot)'],
['Aero','EVE (1X)'],['Axis','Justin (DLR)'],['Ridge','DRC-HUBO (KAIST)'],['Spark','BHR series (BIT)'],['NX-01','Kenshiro (University of Tokyo)']];
const animals=[
['Rover','Spot (Boston Dynamics)','dog'],['Track','BigDog (Boston Dynamics)','dog'],['Sprint','Cheetah (Boston Dynamics)','cat'],['Wildrunner','WildCat (Boston Dynamics)','cat'],['Pip','AIBO ERS-1000 (Sony)','dog'],
['Paw','AIBO ERS-7 (Sony)','dog'],['Scout','Go1 (Unitree)','dog'],['Rally','Go2 (Unitree)','dog'],['Boulder','B1 (Unitree)','dog'],['Terra','B2 (Unitree)','dog'],
['Bolt','A1 (Unitree)','dog'],['Crag','ANYmal (ANYbotics)','dog'],['Glitch','CyberDog (Xiaomi)','dog'],['Nix','CyberDog 2 (Xiaomi)','dog'],['Moss','Lite3 (DEEP Robotics)','dog'],
['Rook','X30 (DEEP Robotics)','dog'],['Biscuit','Bittle (Petoi)','dog'],['Whisker','Nybble (Petoi)','cat'],['Puck','Loona (KEYi Tech)','wheel'],['Fetch','CHiP (WowWee)','dog'],
['Fossil','RoboRaptor (WowWee)','raptor'],['Buddy','RoboPet (WowWee)','dog'],['Scale','RoboReptile (WowWee)','raptor'],['Coil','RoboBoa (WowWee)','snake'],['Bamboo','RoboPanda (WowWee)','bear'],
['Pico','Fingerlings (WowWee)','monkey'],['Snow','PARO (Intelligent System)','seal'],['Sprout','PLEO rb (Innvo Labs)','dino'],['Cloud','Moflin (Casio / Vanguard)','seal'],['Velvet','Qoobo (Yukai Engineering)','cat'],
['Pebble','Petit Qoobo (Yukai Engineering)','cat'],['Noodle','NICOBO (Panasonic)','seal'],['Bloop','Furby (Hasbro)','owl'],['Cub','FurReal Cubby (Hasbro)','bear'],['Mochi','Lovot (GROOVE X)','wheel'],
['Bunny','MiRo (Consequential Robotics)','rabbit'],['Hopper','BionicKangaroo (Festo)','rabbit'],['Finch','SmartBird (Festo)','bird'],['Flutter','BionicFlyingFox (Festo)','bird'],['Manta','AquaJelly (Festo)','seal'],
['Octa','OctopusGripper (Festo)','spider'],['Scuttle','BionicANTs (Festo)','spider'],['Braid','Zoomer Puppy (Spin Master)','dog'],['Silkwing','BionicOpter (Festo)','bird'],['Gecko','Stickybot (Stanford)','lizard'],
['Tess','Poo-Chi (Sega Toys / Tiger)','dog'],['Shell','Teksta T-Rex (Character Options)','dino'],['Slink','Snakebot (CMU)','snake'],['Tux','BionicPenguin (Festo)','penguin'],['Arachnid','HEXBUG Spider (Innovation First)','spider']];
const legends=[
['Solar Warden','Celestial guardian','champion'],['Night Surveyor','Nocturnal detective','ranger'],['Carnival Phantom','Trickster performer','jester'],['Neon Acrobat','Rebellious acrobat','jester'],['Forge Pilot','Armored inventor','armor'],
['Storm Herald','Sky guardian','champion'],['Verdant Sentinel','Forest champion','ranger'],['Scarlet Courier','Speed runner','runner'],['Wavekeeper','Ocean guardian','armor'],['Moon Archivist','Mystic scholar','mage'],
['Crown of Dawn','Royal protector','champion'],['Silver Ranger','Wilderness archer','ranger'],['Aurora Knight','Light knight','knight'],['Ironwood Knight','Forest knight','knight'],['Frost Oracle','Ice mage','mage'],
['Ember Monk','Fire mystic','mage'],['Astral Explorer','Space explorer','astronaut'],['Void Engineer','Orbital engineer','astronaut'],['Cosmic Nomad','Interstellar traveler','astronaut'],['Prism Sentinel','Energy defender','armor'],
['Quartz Giant','Stone guardian','giant'],['Bloom Giant','Gentle giant','giant'],['Copper Golem','Steam-powered guardian','armor'],['Sand Wanderer','Desert adventurer','ranger'],['Sky Cartographer','Airship explorer','ranger'],
['Pixel Marshal','Digital adventurer','runner'],['Metro Sprinter','Urban runner','runner'],['Lunar Runner','Gravity runner','runner'],['Clover Scout','Cheerful explorer','runner'],['Saffron Trickster','Festival magician','jester'],
['Obsidian Mask','Mysterious traveler','ranger'],['Harbor Captain','Sea captain','champion'],['Clockwork Duke','Mechanical aristocrat','armor'],['Violet Seer','Mystical traveler','mage'],['Crimson Weaver','Acrobatic adventurer','runner'],
['Deep Diver','Underwater explorer','astronaut'],['Arctic Pilot','Polar explorer','astronaut'],['Canyon Rider','Frontier rider','ranger'],['Dawn Bard','Musical wanderer','mage'],['Gilded Jester','Court performer','jester'],
['Mosaic Dancer','Festival dancer','jester'],['Lotus Keeper','Garden protector','champion'],['Marble Colossus','Ancient guardian','giant'],['Thunder Giant','Mountain guardian','giant'],['Glass Giant','Crystal guardian','giant'],
['Ruby Knight','Royal duelist','knight'],['Pearl Knight','Moonlit knight','knight'],['Tidal Knight','Coastal protector','knight'],['Comet Marshal','Space guardian','champion'],['Opal Artisan','Creative inventor','armor']];
const palettes=[['#cfd8df','#26343e','#72e9de'],['#e8e2d8','#343c44','#e9a86b'],['#7894ad','#223440','#8de2ff'],['#576e62','#252d2a','#b0f17e'],['#a9a1bd','#302c42','#e3bbff'],['#ca795f','#43322e','#ffd78e'],['#d9bae0','#4e364f','#ff99ce'],['#254a64','#132532','#70c9ff'],['#d7c28b','#4a4230','#fff0ac'],['#a2b4b9','#3e494a','#87f0b6']];
const humanStyles=['industrial','athletic','armored','slender','service','compact','social','sculpted','expedition','retro'];
const create=(list,category)=>list.map(([name,reference,shape],i)=>{const [paint,dark,accent]=palettes[(i*3+Math.floor(i/10))%palettes.length];return Object.freeze({id:category+'-'+String(i+1).padStart(2,'0'),name,reference,category,shape:shape||humanStyles[i%10],paint,dark,accent,variant:Math.floor(i/10),index:i})});
// Procedural meshes are internal-only extras, never represented as real robots.
export const avatars=verifiedModels;
export const defaultAvatar=avatars.find(a=>a.asset==='unitree_g1')||avatars[0];
export const npcAvatar=create([['Store assistant','Original service robot','service']],'humanoid')[0];
export const getAvatar=id=>avatars.find(a=>a.id===id)||defaultAvatar;
const M=new Map(),G=new Map();
function mt(c,r=.36,m=.42,e=0){const k=[c,r,m,e].join();if(!M.has(k))M.set(k,new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,emissive:e?c:0,emissiveIntensity:e}));return M.get(k)}
const geom=(k,fn)=>{if(!G.has(k))G.set(k,fn());return G.get(k)};
const sphere=geom('sphere',()=>new THREE.SphereGeometry(1,22,16)),box=geom('box',()=>new THREE.BoxGeometry(1,1,1)),cyl=geom('cylinder',()=>new THREE.CylinderGeometry(1,1,1,16)),cone=geom('cone',()=>new THREE.CylinderGeometry(.06,1,1,16));
function node(parent,x=0,y=0,z=0){const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g}
function part(parent,g,m,x,y,z,w,h,d,shadow=true){const p=new THREE.Mesh(g,m);p.position.set(x,y,z);p.scale.set(w,h,d);p.castShadow=shadow;p.receiveShadow=true;parent.add(p);return p}
const ball=(p,m,x,y,z,w,h,d)=>part(p,sphere,m,x,y,z,w,h,d),block=(p,m,x,y,z,w,h,d)=>part(p,box,m,x,y,z,w,h,d),tube=(p,m,x,y,z,r,h,d=r)=>part(p,cyl,m,x,y,z,r,h,d),taper=(p,m,x,y,z,r,h,d=r)=>part(p,cone,m,x,y,z,r,h,d);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const ease=x=>x*x*(3-2*x);
function colors(a){return {s:mt(a.paint,.28,.48),d:mt(a.dark,.44,.33),p:mt('#aebcc6',.27,.72),g:mt(a.accent,.28,.12,1.35),rubber:mt('#1e2629',.82,.08),fabric:mt(a.paint,.87,.03)}}
function limb(parent,x,y,z,len1,len2,r,m,side=1){const hip=node(parent,x,y,z),knee=node(hip,0,-len1,0),foot=node(knee,0,-len2,0);ball(hip,m.p,0,0,0,r,r,r);tube(hip,m.d,0,-len1*.5,0,r*.62,len1*.93,r*.67);ball(hip,m.s,0,-len1*.48,.024,r*.91,len1*.44,r*.74);ball(knee,m.p,0,0,0,r*.85,r*.85,r*.85);ball(knee,m.s,0,-len2*.46,.035,r*.75,len2*.46,r*.68);block(knee,m.g,side*r*.46,-len2*.48,r*.61,r*.22,len2*.40,r*.13);ball(foot,m.rubber,0,-r*.38,r*.62,r*.94,r*.42,r*1.50);ball(foot,m.s,0,-r*.1,r*.58,r*.91,r*.28,r*1.30);return {hip,knee,foot,len1,len2,rest:y,r};}
// Two-link inverse kinematics in the sagittal plane. Stance travels backward,
// swing returns forward above the ground; foot orientation counter-rotates.
function solve(l,y,z,biped=false){const a=l.len1,b=l.len2,d=clamp(Math.hypot(y,z),.025,a+b-.003),bend=Math.acos(clamp((d*d-a*a-b*b)/(2*a*b),-1,1));const knee=biped?bend:-bend;const hip=-Math.atan2(z,-y)-(biped?1:-1)*Math.atan2(b*Math.sin(bend),a+b*Math.cos(bend));l.hip.rotation.x=hip;l.knee.rotation.x=knee;l.foot.rotation.x=-hip-knee}
function humanoid(parent,a){const root=node(parent),body=node(root),m=colors(a),fiction=a.category==='fictional',style=a.shape,v=a.variant,compact=style==='compact'||style==='social',bulky=['armored','armor','giant','knight','industrial'].includes(style),slender=['slender','runner','ranger','sculpted'].includes(style),scale=compact?.79:style==='giant'?1.15:slender?1.04:.94+v*.035,width=bulky?1.20:slender?.83:1.0;root.scale.setScalar(scale);const hips=1.00,arms=[],elbows=[],legs=[],eyes=[];
 ball(body,m.d,0,hips+.02,0,.235*width,.147,.15);ball(body,m.s,0,hips+.06,.018,.22*width,.11,.145);for(let i=0;i<4;i++)tube(body,m.p,0,1.2+i*.057,0,.113*width,.047,.095);const torso=node(body,0,1.57,0);ball(torso,m.d,0,0,0,.29*width,.335,.17);ball(torso,fiction&&style!=='armor'&&style!=='knight'?m.fabric:m.s,0,.045,.032,.31*width,.275,.156);
 for(const side of [-1,1]){ball(torso,m.p,side*.135*width,.105,.137,.146*width,.115,.061);block(torso,m.g,side*.16*width,.13,.188,.082,.015,.018);ball(torso,m.s,side*.129*width,-.13,.075,.108,.135,.087);for(let k=0;k<3;k++)block(torso,m.d,side*.105*width,-.025-k*.042,.177,.103,.012,.017)}
 ball(torso,m.g,0,.045,.195,.033,.033,.015);ball(torso,m.p,0,.00,-.151,.235*width,.26,.058);block(torso,m.g,0,.04,-.21,.041,.23,.014);
 const head=node(body,0,2.04,0),headSize=compact?1.11:style==='retro'?1.08:1;head.scale.setScalar(headSize);tube(body,m.p,0,1.865,0,.073,.18);ball(head,m.s,0,.032,0,.181,.218,.157);ball(head,m.d,0,.026,.11,.166,.112,.07);ball(head,m.p,0,-.079,.071,.145,.125,.125);
 if(fiction&&['mage','jester','ranger','champion','giant'].includes(style)){ball(head,m.fabric,0,.092,-.03,.193,.183,.155);ball(head,mt('#c3a688',.68,.04),0,-.056,.121,.125,.125,.066)}
 for(const side of [-1,1]){const e=ball(head,m.g,side*.064,.038,.17,.038,.018,.009);eyes.push(e);ball(head,m.p,side*.172,.022,.005,.034,.059,.055);ball(head,m.g,side*.192,.022,.005,.013,.032,.033)}
 ball(head,m.d,0,-.101,.161,.054,.012,.016);ball(head,m.s,0,-.125,.055,.098,.06,.076);if(['expedition','astronaut','armored','armor','knight','retro'].includes(style)){ball(head,m.d,0,.064,.137,.171,.095,.046);block(head,m.g,0,.071,.182,.233,.018,.013)}if(style==='jester'){for(const side of [-1,1]){const horn=taper(head,m.fabric,side*.15,.19,0,.075,.22);horn.rotation.z=-side*.56;ball(head,m.g,side*.21,.28,0,.038,.039,.038)}}if(style==='mage'){taper(head,m.fabric,0,.27,0,.18,.25);ball(head,m.g,0,.39,0,.035,.035,.035)}if(style==='ranger'||style==='expedition'){block(head,m.d,0,.128,.13,.32,.037,.20)}
 if(['ranger','mage','champion','knight'].includes(style)){const cape=ball(body,m.fabric,0,1.30,-.20,.29*width,.52,.044);cape.rotation.x=.12}
 for(const side of [-1,1]){const shoulder=node(body,side*.31*width,1.74,0),elbow=node(shoulder,0,-.31,0),hand=node(elbow,0,-.30,.018);ball(shoulder,m.p,0,0,0,.10,.10,.10);ball(shoulder,m.s,side*.033,-.046,0,bulky?.15:.115,.13,.11);ball(shoulder,m.d,0,-.16,0,.072,.142,.08);ball(shoulder,m.s,0,-.16,.025,.078,.12,.073);ball(elbow,m.p,0,0,0,.071,.071,.071);ball(elbow,m.s,0,-.135,0,.078,.131,.078);block(elbow,m.g,side*.036,-.128,.067,.028,.128,.015);ball(hand,m.d,0,-.013,0,.062,.069,.041);for(let k=0;k<4;k++){const finger=ball(hand,m.p,(k-1.5)*.027,-.077,.008,.013,.042,.016);finger.rotation.x=.22+k*.05}ball(hand,m.s,-side*.063,-.034,.014,.024,.037,.025);arms.push(shoulder);elbows.push(elbow);legs.push(limb(body,side*.136*width,hips,0,.47,.46,bulky?.109:.086,m,side))}
 return {root,body,head,arms,elbows,legs,eyes,kind:'biped',scale,radius:bulky?.69:.53,height:2.30*scale,phase:0,stride:.77*scale,hipHeight:hips};
}
function animal(parent,a){const root=node(parent),body=node(root),m=colors(a),shape=a.shape;const small=['seal','owl','wheel','rabbit','penguin','turtle'].includes(shape),long=['dog','cat','dino','lizard','raptor','snake'].includes(shape),spider=shape==='spider',biped=['raptor','penguin','bird','owl','monkey'].includes(shape),wheels=shape==='wheel',slider=['snake','seal'].includes(shape),scale=.85+a.variant*.055;root.scale.setScalar(scale);let y=small?.58:spider?.63:.91,length=long?.61:.38,w=spider?.40:small?.32:.28;const legs=[],eyes=[],tails=[],ears=[],wing=[];
 ball(body,m.d,0,y,0,w*.94,.23,length);ball(body,m.s,0,y+.095,0,w,.226,length*.95);for(const side of [-1,1]){ball(body,m.p,side*w*.88,y,.03,.045,.125,length*.75);block(body,m.g,side*w,y+.06,.02,.018,.035,length*.70)}
 const head=node(body,0,y+.13,length*.78);ball(head,m.s,0,.11,.08,small?.285:.208,.20,.225);ball(head,m.d,0,.10,.21,.18,.107,.090);
 for(const side of [-1,1]){const e=ball(head,m.g,side*.079,.13,.288,.046,.041,.018);eyes.push(e);if(['dog','cat','rabbit','monkey','bear','owl'].includes(shape)){const ear=node(head,side*.155,.24,.015);let p=ball(ear,m.s,0,shape==='rabbit'?.17:.06,0,.060,shape==='rabbit'?.22:shape==='cat'?.12:.085,.053);p.rotation.z=-side*.21;ball(ear,m.d,0,shape==='rabbit'?.17:.06,.039,.028,shape==='rabbit'?.14:.044,.016);ears.push(ear)}}
 if(['dog','cat','dino','lizard','raptor','monkey','bear'].includes(shape)){ball(head,m.p,0,.02,.24,.137,.078,.126);ball(head,m.d,0,.054,.34,.055,.038,.038)}
 if(['bird','owl','penguin'].includes(shape)){const beak=taper(head,m.g,0,.058,.30,.07,.15,.08);beak.rotation.x=Math.PI/2}
 if(shape==='turtle')ball(body,m.s,0,y+.21,0,.40,.30,.54);
 if(spider){for(let j=0;j<3;j++)for(const side of [-1,1]){const l=limb(body,side*w,y-.05,.34-j*.34,.26,.30,.064,m,side);l.hip.rotation.z=side*.55;legs.push(l)}}else if(biped){for(const side of [-1,1]){legs.push(limb(body,side*.17,y-.05,0,.29,.27,.066,m,side));const w=node(body,side*.25,y+.06,.03);ball(w,m.s,side*.13,-.03,0,.20,.11,.32);wing.push(w)}}else if(wheels){for(const side of [-1,1]){const ax=node(body,side*.28,.23,0);let wheel=tube(ax,m.rubber,0,0,0,.21,.13);wheel.rotation.z=Math.PI/2;ball(ax,m.p,side*.07,0,0,.055,.12,.12);tails.push(ax)}}else if(!slider){for(const z of [-length*.64,length*.64])for(const side of [-1,1])legs.push(limb(body,side*w*.89,y-.07,z,(y-.19)*.51,(y-.19)*.51,.075,m,side))}
 if(long||shape==='lizard'||shape==='monkey'||shape==='snake'||shape==='seal'){let prev=node(body,0,y,-length);let count=shape==='snake'?7:shape==='raptor'?5:3;for(let i=0;i<count;i++){ball(prev,i%2?m.p:m.s,0,0,-.09,Math.max(.048,.14-i*.013),Math.max(.045,.103-i*.008),.16);tails.push(prev);prev=node(prev,0,0,-.20)}}
 if(shape==='seal'||shape==='turtle'){for(const side of [-1,1]){const fl=node(body,side*.26,.18,.14);ball(fl,m.s,side*.16,0,.02,.22,.078,.14);wing.push(fl)}}
 return {root,body,head,legs,eyes,tails,ears,wing,kind:wheels?'wheel':slider?'slide':spider?'hexapod':biped?'animal-biped':'quadruped',scale,radius:long?.73:spider?.75:.52,height:(y+.58)*scale,phase:0,stride:(small?.42:.67)*scale,hipHeight:y-.07};
}
export async function loadLicensedAvatar(file){
 if(!file||!file.name.toLowerCase().endsWith('.glb')||file.size>25*1024*1024)throw Error('Choose a GLB file up to 25 MB.');
 const {GLTFLoader}=await import('https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/loaders/GLTFLoader.js');
 const manager=new THREE.LoadingManager();manager.setURLModifier(url=>{if(url.startsWith('blob:')||url.startsWith('data:'))return url;throw Error('The GLB must be self-contained; external asset requests are not allowed.')});
 const loader=new GLTFLoader(manager),gltf=await loader.parseAsync(await file.arrayBuffer(),'');
 const clips={idle:gltf.animations.find(c=>/idle|stand/i.test(c.name)),walk:gltf.animations.find(c=>/walk/i.test(c.name)),run:gltf.animations.find(c=>/run|jog/i.test(c.name))};
 if(!clips.idle||!clips.walk||!clips.run)throw Error('Your GLB needs named Idle, Walk and Run animation clips.');
 return {id:'custom',name:file.name.replace(/\.glb$/i,''),category:'custom',scene:gltf.scene,clips,paint:'#9ab5bc',accent:'#baf779',dark:'#22363f'};
}
function customRig(parent,profile){const root=node(parent),model=profile.scene;root.add(model);model.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(model),size=b.getSize(new THREE.Vector3()),center=b.getCenter(new THREE.Vector3());if(!Number.isFinite(size.y)||size.y<.01)throw Error('Model geometry is missing.');const scale=2.1/size.y;model.scale.multiplyScalar(scale);model.position.add(new THREE.Vector3(-center.x*scale,-b.min.y*scale,-center.z*scale));model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});const mixer=new THREE.AnimationMixer(model),actions=Object.fromEntries(Object.entries(profile.clips).map(([k,c])=>[k,mixer.clipAction(c)]));actions.idle.play();return {root,body:model,kind:'custom',height:2.1,radius:clamp(Math.max(size.x,size.z)*scale*.5,.48,1.1),mixer,actions,current:'idle',phase:0};}
export function createAvatar(parent,profile){return profile.asset?createRealAvatar(parent,profile):profile.category==='custom'?customRig(parent,profile):profile.category==='animal'?animal(parent,profile):humanoid(parent,profile)}
export function animateAvatar(rig,dt,speed,time,run=false){
 if(rig.kind==='real'){animateRealAvatar(rig,dt,speed,run);return}
 if(rig.kind==='custom'){const action=speed<.09?'idle':run?'run':'walk';if(action!==rig.current){rig.actions[rig.current].fadeOut(.18);rig.actions[action].reset().fadeIn(.18).play();rig.current=action}if(action!=='idle')rig.actions[action].setEffectiveTimeScale(clamp(speed/(run?4.5:2.5),.5,1.7));rig.mixer.update(dt);return}
 const moving=speed>.045,runAmount=run?1:0,walk=clamp(speed/2.7,0,1),blend=rig.blend=(rig.blend||0)+(walk-(rig.blend||0))*Math.min(1,dt*10);const period=(run?.73:1.05),stride=rig.stride*(run?1.34:1),cycle=rig.phase=(rig.phase+dt*(moving?speed/Math.max(.45,stride*2):0))%1;
 const bob=blend*(run?.058:.028)*Math.sin(cycle*4*Math.PI);rig.body.position.y=bob-(['quadruped','animal-biped','hexapod'].includes(rig.kind)?.052:rig.kind==='biped'?.015:0);rig.body.rotation.z=blend*Math.sin(cycle*2*Math.PI)*.024;
 for(let i=0;i<rig.legs.length;i++){const l=rig.legs[i],group=rig.kind==='quadruped'?(i===0||i===3?0:.5):rig.kind==='hexapod'?(i%2===Math.floor(i/2)%2?0:.5):i*.5,p=(cycle+group)%1,duty=run?.49:.65;let z,lift;if(p<duty){z=(.5-p/duty)*stride}else{let q=(p-duty)/(1-duty);z=(-.5+ease(q))*stride;lift=Math.sin(Math.PI*q)*(run?.18:.115)}const reach=(l.len1+l.len2)-.026;solve(l,-reach+(lift||0)*blend-bob,z*blend,rig.kind==='biped')}
 if(rig.arms)for(let i=0;i<2;i++){const wave=Math.sin((cycle+i*.5)*2*Math.PI);rig.arms[i].rotation.x=-wave*blend*(run?.64:.39);rig.arms[i].rotation.z=(i?-1:1)*-.085;rig.elbows[i].rotation.x=-.15-blend*(run?.67:.20)-Math.max(0,wave)*.14}
 if(rig.head){rig.head.rotation.y=blend*.025*Math.sin(cycle*6.28)+(1-blend)*Math.sin(time*.8)*.07;rig.head.rotation.x=run&&moving?.08:Math.sin(time*2)*.012}
 if(rig.eyes)for(const e of rig.eyes){if(!e.userData.h)e.userData.h=e.scale.y;e.scale.y=e.userData.h*((time%4.7)>4.60?.22:1)}
 if(rig.tails)rig.tails.forEach((tail,i)=>{if(rig.kind==='wheel'){tail.rotation.x+=dt*speed*3;return}tail.rotation.y=Math.sin(time*3.1-i*.55)*(.13+blend*.20);tail.rotation.x=Math.sin(time*1.8+i)*.035});
 if(rig.ears)rig.ears.forEach((e,i)=>e.rotation.x=Math.sin(time*2.1+i)*.04-blend*.08);
 if(rig.wing)rig.wing.forEach((w,i)=>w.rotation.z=Math.sin(cycle*6.28+i*Math.PI)*blend*.28);
 if(rig.kind==='slide')rig.body.rotation.y=Math.sin(cycle*6.28)*blend*.09;
}
export class AvatarPreview{
 constructor(container){try{this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:true})}catch{this.renderer=new SoftwareRenderer({alpha:true})}this.renderer.setSize(420,350);this.renderer.setClearColor(0,0);this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;container.append(this.renderer.domElement);this.scene=new THREE.Scene();this.scene.add(new THREE.HemisphereLight('#e7f9ff','#6d6555',2.5));for(const [x,y,z,c,i] of [[3,4,3,'#fff2db',3],[-3,2,-2,'#83d9ff',2]]){const l=new THREE.DirectionalLight(c,i);l.position.set(x,y,z);this.scene.add(l)}this.cam=new THREE.PerspectiveCamera(34,420/350,.03,30);this.angle=.55;this.last=0}
 clear(){this.request=(this.request||0)+1;if(this.rig)this.scene.remove(this.rig.root);this.rig=null;this.renderer.render(this.scene,this.cam)}
 async select(a){this.clear();const request=this.request;await prepareRealAvatar(a);if(request!==this.request)return false;this.rig=createAvatar(this.scene,a);this.angle=.33;this.draw(0,0);return true}
 draw(dt,time){if(!this.rig)return;const mode=this.motion||'idle',speed=mode==='idle'?0:mode==='run'?(this.rig.runSpeed||4.5):(this.rig.walkSpeed||2.5);animateAvatar(this.rig,dt,speed,time,mode==='run');this.rig.root.rotation.y=this.angle;const h=this.rig.height,d=Math.max(h*2.18,this.rig.radius*3.30);this.cam.position.set(0,h*.78,d);this.cam.lookAt(0,h*.50,0);this.renderer.render(this.scene,this.cam)}
}
