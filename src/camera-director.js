import {style} from './style-tokens.js';
const C=style.colors;
export const WALK_VIEWS=['follow','overview','stroll'];
export const CAMERA_MODES=[...WALK_VIEWS,'inspect','conversation','openingMeet','bonus','specimen','specimenN2','scan','alignment','assembly','terminal','results','desk','wall','return'];
const strollEye=[8.5,12.8,10.2];
const headingLength=Math.hypot(strollEye[0],strollEye[2]);
export function strollDirection(x,z){
 const side=strollEye[2]/headingLength,forward=strollEye[0]/headingLength;
 return {x:x*side+z*forward,z:z*side-x*forward};
}
export function strollFocus(center,player){
 const dx=player.x-center.x,dz=player.z-center.z,distance=Math.hypot(dx,dz);
 const margin=1.15;
 if(distance<=margin)return center;
 return {x:player.x-dx/distance*margin,z:player.z-dz/distance*margin};
}
export const guideArrival=guide=>({x:guide.x-1.65,z:guide.z+.45});
export function taskCamera(step,card='',ready=false,selected=''){
 if(step===1)return ['quality','shapeCheck'].includes(card)?'inspect':selected==='n2'?'specimenN2':'specimen';
 if(step===2)return 'scan';
 if(step===3&&['scanner','returnTower'].includes(card))return 'scan';
 if(step===3)return ['done','gapCompare','bridge','gapBlocked','returnTower'].includes(card)||ready?'assembly':'alignment';
 if(step===4)return ['focusedResult','focusedCutoff','ownBaseline','alarm','backupEvidence','compare','compareOutcome','cutoffPredict','cutoffOutcome','result','write','details','history'].includes(card)||card.startsWith('slice')||card.startsWith('humanReview')?'results':'terminal';
 return ({5:'desk',6:'wall',7:'return'})[step]??'inspect';
}
export const TASK_POSES={
 openingMeet:{eye:[3.8,2.8,5.1],target:[-.6,.85,0],fov:43},
 specimen:{eye:[2.8,2.9,5.1],target:[0,.54,0],fov:42},
 // N2: clear northeast side, away from reconstruction station.
 specimenN2:{eye:[4.5,3.8,-1.7],target:[0,.54,0],fov:42},
 scan:{eye:[-2.0,7.2,4.0],target:[0,.28,0],fov:43},
 scanReveal:{eye:[-3.0,3.6,4.1],target:[0,.82,.16],fov:43},
 evidenceReveal:{eye:[2.1,3.4,-3.9],target:[0,.55,0],fov:42},
 resultsReveal:{eye:[-2.1,5.6,4.3],target:[0,.43,0],fov:42},
 trayReveal:{eye:[-1.7,4.15,-2.3],target:[0,.67,0],fov:45},
 signalReveal:{eye:[.9,3.6,3.7],target:[0,1.15,-.2],fov:43},
 radio:{eye:[-3.8,3.3,5.4],target:[0,1.18,.6],fov:46},
 atlasReveal:{eye:[2.8,4.35,5.4],target:[0,2.21,0],fov:43},
 alignment:{eye:[-1.6,8.5,2.6],target:[0,.5,0],fov:47},
 assembly:{eye:[4.0,3.8,6.1],target:[0,1.05,0],fov:45},
 terminal:{eye:[2.0,3.3,5.9],target:[0,.9,.45],fov:44},
 results:{eye:[-1.1,6.4,4.1],target:[0,.3,0],fov:43},
 desk:{eye:[.25,4.35,-2.5],target:[0,.63,.08],fov:44},
 wall:{eye:[.7,3.55,4.45],target:[0,1.16,-.10],fov:43},
 return:{eye:[3.55,3.9,3.35],target:[.32,.91,.05],fov:43}
};
export function cameraPose(mode,focus,aspect=16/9){
 const x=focus.x,z=focus.z,y=focus.y??.55;
 const shot=TASK_POSES[mode];
 if(shot){
   // Pull back when the dedicated viewport becomes narrow, without moving the target.
   const zoom=Math.max(1,1.12/Math.max(.55,aspect));
   const target=[x+shot.target[0],shot.target[1],z+shot.target[2]];
   const eye=shot.eye.map((v,i)=>target[i]+(v-shot.target[i])*zoom);
   return {eye,target,fov:shot.fov};
 }
 if(mode==='stroll'){
   const scale=Math.max(1,Math.min(1.25,.9/aspect));
   return {eye:[x+strollEye[0]*scale,.65+strollEye[1]*scale,z+strollEye[2]*scale],target:[x,.65,z],fov:41};
 }
 if(mode==='overview')return {eye:[x,16.8,z+12.4],target:[x,.6,z-1.0],fov:52};
 if(mode==='bonus')return {eye:[x+1.65,3.6,z+5.4],target:[x+1.65,.65,z],fov:46};
 if(mode==='inspect')return {eye:[x+1.8,6.0,z+7.5],target:[x+1.8,y+.05,z],fov:47};
 if(mode==='conversation')return {eye:[x+1.5,3.0,z+5.2],target:[x+.8,1,z],fov:42};
 return {eye:[x,6.6,z+10.5],target:[x,.95,z-2.3],fov:53};
}
export class CameraDirector{
 constructor(T,camera){this.T=T;this.camera=camera;this.target=new T.Vector3();this.eye=new T.Vector3();this.nextTarget=new T.Vector3();this.ready=false;}
 update(mode,focus,dt,reduced=false,tracking=0){
  const p=cameraPose(mode,focus,this.camera.aspect);this.eye.set(...p.eye);this.nextTarget.set(...p.target);
  this.eye.x+=tracking;this.eye.z-=Math.abs(tracking)*.35;
  const pace=mode==='stroll'&&this.mode===mode?3.7:5.1;
  const ease=(!this.ready||reduced||mode==='specimenN2'&&this.mode!==mode)?1:1-Math.exp(-Math.max(0,dt)*pace);
  this.camera.position.lerp(this.eye,ease);this.target.lerp(this.nextTarget,ease);
  const f=this.camera.fov+(p.fov-this.camera.fov)*ease;
  if(Math.abs(f-this.camera.fov)>.01){this.camera.fov=f;this.camera.updateProjectionMatrix();}
  this.camera.lookAt(this.target);this.camera.updateMatrixWorld();this.ready=true;this.mode=mode;
 }
}
