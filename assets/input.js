// Pure control processing is testable without hardware.
export const deadzone=(x,y,d=.18)=>{const n=Math.hypot(x,y);if(n<=d)return [0,0];const s=Math.min(1,(n-d)/(1-d))/n;return [x*s,y*s]};
export function readPad(pad,{moveX=0,moveY=1,lookX=2,lookY=3,dead=.18}={}){
 const axes=pad?.axes||[],a=i=>Number.isFinite(axes[i])?axes[i]:0,b=i=>!!pad?.buttons?.[i]?.pressed;
 let [x,z]=deadzone(a(moveX),a(moveY),dead),[yaw,pitch]=deadzone(a(lookX),a(lookY),dead);
 if(!x&&!z){x=Number(b(15))-Number(b(14));z=Number(b(13))-Number(b(12))}
 return {x,z,yaw,pitch,run:b(4)||b(7)||b(10),buttons:{inspect:b(0),back:b(1),map:b(3),camera:b(2),bag:b(9),avatar:b(8),up:b(12),down:b(13),left:b(14),right:b(15)}}
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export class GestureMapper{
 constructor(){this.reset()}
 reset(){this.clutch={};this.swap=false}
 map(results,swap=false){
  const hands=results?.landmarks||[],labels=results?.handedness||results?.handednesses||[],out={x:0,z:0,yaw:0,pitch:0,run:false,seen:0,left:false,right:false};
  const seen=new Set();
  hands.forEach((hand,i)=>{if(hand.length<21)return;let handLabel=labels[i]?.[0]?.categoryName||labels[i]?.[0]?.displayName;
   if(!['Left','Right'].includes(handLabel))handLabel=hand[0].x>.5?'Left':'Right';
   let role=handLabel==='Left'?'left':'right';if(swap)role=role==='left'?'right':'left';if(seen.has(role))return;seen.add(role);out.seen++;
   const palm={x:1-(hand[0].x+hand[9].x)/2,y:(hand[0].y+hand[9].y)/2},size=Math.max(.035,dist(hand[0],hand[9])),ratio=dist(hand[4],hand[8])/size;
   let clutch=this.clutch[role];if(clutch&&ratio>.53){delete this.clutch[role];return}if(!clutch){if(ratio>.32)return;clutch=this.clutch[role]=palm}
   out[role]=true;const [x,y]=deadzone((palm.x-clutch.x)/.13,(palm.y-clutch.y)/.12,.14);
   if(role==='left'){out.x=x;out.z=y;out.run=Math.hypot(x,y)>.88}else{out.yaw=x;out.pitch=y}
  });for(const role of ['left','right'])if(!seen.has(role))delete this.clutch[role];return out
 }
}
export class HandControls{
 constructor(video,onStatus){this.video=video;this.status=onStatus;this.mapper=new GestureMapper();this.output={};this.last=0;this.swap=false;this.epoch=0}
 async start(){
  if(this.running||this.starting)return;
  if(!navigator.mediaDevices?.getUserMedia)throw Error('Camera requires HTTPS and a browser with camera access.');
  this.starting=true;const epoch=++this.epoch,valid=()=>this.epoch===epoch;
  try{
   this.status('Loading local hand tracking…');
   // Pinned MediaPipe Tasks Vision runtime. Only code and model weights are downloaded.
   // Camera frames are passed to detectForVideo on this device; never transmitted.
   if(!this.landmarker){const base='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21';const {FilesetResolver,HandLandmarker}=await import(base+'/vision_bundle.mjs');const vision=await FilesetResolver.forVisionTasks(base+'/wasm');const instance=await HandLandmarker.createFromOptions(vision,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',delegate:'CPU'},runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:.55,minHandPresenceConfidence:.55,minTrackingConfidence:.55});if(!valid()){instance.close();return}this.landmarker=instance}
   if(!valid())return;this.status('Waiting for camera permission…');const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{width:{ideal:640},height:{ideal:480},facingMode:'user'}});if(!valid()){stream.getTracks().forEach(t=>t.stop());return}this.stream=stream;this.video.srcObject=stream;await this.video.play();if(!valid())return;this.running=true;this.status('Show both hands. Pinch to engage.');stream.getVideoTracks().forEach(track=>track.addEventListener('ended',()=>{if(valid()){this.stop();this.status('Camera disconnected.')}}));
  }catch(e){if(valid()){this.stop();throw e}}finally{if(valid())this.starting=false}
 }
 update(now,paused=false){if(!this.running||paused){this.mapper.reset();this.output={};return this.output}if(this.video.readyState<2)return {};if(now-this.last>85){this.last=now;try{if(this.video.currentTime===this.videoTime){if(now-(this.freshFrame||0)>300){this.mapper.reset();this.output={}}return this.output}this.videoTime=this.video.currentTime;this.freshFrame=now;this.output=this.mapper.map(this.landmarker.detectForVideo(this.video,now),this.swap);this.status(this.output.seen===2?'Both hands tracked':this.output.seen===1?'One hand tracked':'Show both hands. Pinch to engage.')}catch(e){this.stop();this.status('Hand tracking stopped. Restart camera.')}}return this.output}
 stop(){this.epoch++;this.running=this.starting=false;this.stream?.getTracks().forEach(t=>t.stop());this.stream=null;this.video.srcObject=null;this.mapper.reset();this.output={};this.videoTime=-1;this.status('Camera off')}
}
