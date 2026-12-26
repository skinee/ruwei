import assert from 'node:assert/strict';
import {taskCamera,cameraPose,TASK_POSES,guideArrival,strollDirection,strollFocus,WALK_VIEWS} from '../src/camera-director.js';
import {STROLL_SPEED,strollPathPace,strollVelocity} from '../src/navigation.js';
import {npcById} from '../src/journey.js';
import {ENDING_PAGES} from '../src/ending-data.js';
import {EFFECTS,MUSIC_THEMES,GameAudio,audioScene} from '../src/audio.js';
const cases=[[1,'look',false,'specimen'],[2,'gap',false,'scan'],[3,'align',false,'alignment'],[3,'align',true,'assembly'],[4,'pair0',false,'terminal'],[4,'result',false,'results'],[5,'e0',false,'desk'],[6,'peer0',false,'wall'],[7,'think',false,'return']];
for(const [step,card,ready,mode] of cases){
 assert.equal(taskCamera(step,card,ready),mode);
 const pose=cameraPose(mode,{x:2,z:-3},1.4);
 const narrow=cameraPose(mode,{x:2,z:-3},.65);
 assert.deepEqual(pose.target,narrow.target);
 assert.ok(Math.hypot(...narrow.eye.map((v,i)=>v-narrow.target[i]))>Math.hypot(...pose.eye.map((v,i)=>v-pose.target[i])));
}
assert.equal(new Set(Object.values(TASK_POSES).map(p=>JSON.stringify(p.eye))).size,Object.keys(TASK_POSES).length);
for(let i=0;i<10;i++){assert.equal(ENDING_PAGES[i].act,Math.floor(i/2)+1);assert.equal(ENDING_PAGES[i].frame,i%2+1);assert.equal(ENDING_PAGES[i].frames.length,1);}
assert.equal(audioScene(4,null,true),'analysis');assert.equal(audioScene(8,'ending',false),'ending');assert.equal(audioScene(8,null,false),'explore');
const sound=new GameAudio({getItem:()=>null,setItem(){}});
const notes=[],noises=[];
sound.ctx={currentTime:1};sound.effects={};sound.unlock=async()=>true;sound.tone=(...args)=>notes.push(args);sound.noise=(...args)=>noises.push(args);
for(const k of ['scan','place','repair','collapse','page','step','compute','restore','incident','chapter']){
 const before=notes.length;await sound.effect(k);assert.equal(notes.length-before,EFFECTS[k].length);
}
assert.ok(noises.length>=5);assert.ok(Object.keys(MUSIC_THEMES).length>=5);
const n=notes.length;sound.setEnabled(false);await sound.effect('scan');assert.equal(notes.length,n);
console.log('PASS: 9 distinct task views, all 10 comic frames, sound palette, muted effects');

// Geometry regression: the old N2 view crossed the reconstruction station; the new view clears it and the tower.
const {stationFor,objectPosition}=await import('../src/world-map.js');
const {OBJECTS}=await import('../src/content.js');
const n2=objectPosition(OBJECTS.find(o=>o.id==='n2'));
assert.equal(taskCamera(1,'look',false,'n2'),'specimenN2');
assert.equal(taskCamera(1,'kind',false,'n2'),'specimenN2');
assert.equal(taskCamera(1,'look',false,'n1'),'specimen');
assert.equal(taskCamera(4,'compareOutcome'),'results');
function clearance(p,o){const [x,,z]=p.target,[ex,,ez]=p.eye,dx=ex-x,dz=ez-z,u=Math.max(0,Math.min(1,((o.x-x)*dx+(o.z-z)*dz)/(dx*dx+dz*dz)));return Math.hypot(o.x-x-u*dx,o.z-z-u*dz);}
for(const aspect of [.65,1.12,1.78]){
 const old=cameraPose('specimen',n2,aspect),newPose=cameraPose('specimenN2',n2,aspect);
 assert.ok(clearance(old,stationFor(3))<1.6);
 for(const obstacle of [stationFor(3),{x:8.4,z:4.6}])assert.ok(clearance(newPose,obstacle)>3.5);
}
console.log('PASS: N2 dedicated unobstructed view at three aspect ratios, split audit result camera');
const guide=npcById('guide'),arrival=guideArrival(guide);
for(const aspect of [.55,.8,1.12,1.78]){
 const shot=cameraPose('openingMeet',guide,aspect);
 assert.ok(clearance({...shot,target:[guide.x,1,guide.z]},arrival)>1.5);
 const forward=shot.target.map((value,i)=>value-shot.eye[i]);
 const length=Math.hypot(...forward),horizon=Math.hypot(forward[0],forward[2]);
 for(const actor of [guide,arrival]){
  const dx=actor.x-shot.eye[0],dy=1-shot.eye[1],dz=actor.z-shot.eye[2];
  const depth=(dx*forward[0]+dy*forward[1]+dz*forward[2])/length;
  const horizontal=(dx*-forward[2]+dz*forward[0])/horizon;
  assert.ok(Math.abs(horizontal)/(depth*Math.tan(shot.fov*Math.PI/360)*aspect)<.9);
 }
}
console.log('PASS: opening camera keeps both actors in frame with a clear line to Xiaoyu');

const origin={x:0,z:0};
assert.equal(WALK_VIEWS[0],'follow');
const wide=cameraPose('stroll',origin,1.78),narrow=cameraPose('stroll',origin,.65);
const up=strollDirection(0,-1),right=strollDirection(1,0);
assert.ok(up.x<0&&up.z<0&&right.x>0&&right.z<0);
assert.ok(Math.abs(up.x*right.x+up.z*right.z)<1e-9);
assert.ok(Math.abs(right.x*wide.eye[0]+right.z*wide.eye[2])<1e-9);
assert.ok(narrow.eye[1]>wide.eye[1]);
assert.equal(strollFocus(origin,{x:.65,z:.65}),origin);
assert.ok(Math.abs(strollFocus(origin,{x:2,z:0}).x-.85)<1e-9);
const dt=1/60;
let velocity=strollVelocity(origin,right,dt);
assert.ok(Math.hypot(velocity.x,velocity.z)>0&&Math.hypot(velocity.x,velocity.z)<STROLL_SPEED);
for(let i=0;i<20;i++)velocity=strollVelocity(velocity,right,dt);
assert.ok(Math.abs(Math.hypot(velocity.x,velocity.z)-STROLL_SPEED)<1e-9);
let brakingDistance=0;
for(let i=0;i<14;i++){
 velocity=strollVelocity(velocity,origin,dt);
 brakingDistance+=Math.hypot(velocity.x,velocity.z)*dt;
}
assert.deepEqual(velocity,origin);
assert.ok(brakingDistance>0&&brakingDistance<.35);
assert.ok(strollPathPace(STROLL_SPEED,.1,dt)<STROLL_SPEED);
console.log('PASS: screen-relative stroll controls, camera margin, acceleration and arrival pace');
