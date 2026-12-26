import assert from 'node:assert/strict';
import {Exploration} from '../src/exploration.js';
import {Diorama} from '../src/scene.js';
import {OBJECTS} from '../src/content.js';
import {correctRegistration} from '../src/section-data.js';
import {StateMachine} from '../src/state-machine.js';
const listeners={};
let film;
class El {
 constructor(){this.style={setProperty(){}};this.classList={toggle(){},add(){},remove(){}};this.dataset={};this.children=[];this.hidden=false;this.innerHTML='';this.events={};}
 querySelector(selector){if(selector==='video')film=new El();return selector==='video'?film:new El();}querySelectorAll(){return [];}setAttribute(){} addEventListener(name,fn){this.events[name]=fn;} append(){} replaceChildren(){} focus(){} contains(){return false;} hasAttribute(){return false;} closest(){return null;}
 play(){this.events.playing?.();return Promise.resolve();}
 pause(){}
}
const nodes=new Map();
let requestedScript;
const doc={head:{append(script){requestedScript=script;}},documentElement:new El(),activeElement:new El(),getElementById:k=>{if(!nodes.has(k))nodes.set(k,new El());return nodes.get(k);},querySelector:()=>new El(),querySelectorAll:()=>[],createElement:()=>new El(),addEventListener:(n,f)=>{(listeners[n]??=[]).push(f);}};
El.prototype.remove=function(){};
globalThis.document=doc;globalThis.window={addEventListener(){}};globalThis.ResizeObserver=class{observe(){}};
const mem=new Map();globalThis.localStorage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>{mem.set(k,v);}};
let lastTimer;
globalThis.setInterval=()=>0;globalThis.setTimeout=callback=>{lastTimer=callback;return 0;};
const frames=[];
globalThis.requestAnimationFrame=callback=>frames.push(callback);
const fault=process.argv.includes("--fault"),delayed=process.argv.includes("--delayed"),unavailable=process.argv.includes("--unavailable");
let world,route,shot;
const attempts=[];
let released=0;
const lostRenderer=()=>({domElement:new El(),getContext:()=>({isContextLost:()=>true}),dispose:()=>{released++;},forceContextLoss(){}});
Exploration.prototype.init3D=function(_three,{compatible=false}={}){
  attempts.push(compatible);
  if(delayed&&!compatible){this.renderer=lostRenderer();throw new Error('simulated initial WebGL failure');}
  this.director={update:(mode,actor)=>{shot={mode,actor};}};
};
Exploration.prototype.update=function(data,tr){world=this;this.lastData=data;this.tr=tr;if(fault&&this.mode==="3d"&&data.step===1)throw new Error("simulated first-stage renderer fault");};
Exploration.prototype.goObject=function(id){route=id;};
await import('../src/app.js');
await Promise.resolve();
const click=act=>{const b=new El();b.dataset.act=act;b.closest=s=>s==='button'?b:null;for(const f of listeners.click)f({target:b});};

const modal=doc.getElementById('modal');
const saved=()=>JSON.parse(mem.get('ruwei.session')??'{}');
assert.equal(requestedScript,undefined);
click('start');
assert.match(modal.innerHTML,/name-form/);
click('nameDefault');
assert.match(modal.innerHTML,/comic-strip/);
assert.doesNotMatch(modal.innerHTML,/opening\.mp4/);
assert.equal(requestedScript,undefined);
click('storyNext');click('storyNext');
assert.match(modal.innerHTML,/播放开场短片/);
click('storyNext');
assert.match(modal.innerHTML,/opening\.mp4/);
assert.equal(requestedScript,undefined);
frames.shift()();
assert.equal(requestedScript,undefined,'Film view paints before the resource request');
frames.shift()();
assert.match(requestedScript.src,/\/vendor\/three\/three\.min\.js$/);
assert.match(modal.innerHTML,/opening\.mp4/);
if(delayed||unavailable){
  if(unavailable){
    film.events.error();
  }else film.events.ended();
  assert.match(modal.innerHTML,/launch-loading/);
  assert.equal(doc.getElementById('app').inert,true);
  click('2d');click('briefDepart');
  assert.equal(world.mode,'loading');
  assert.equal(saved().step,undefined);
}
if(unavailable)requestedScript.onerror();
else{globalThis.THREE={};requestedScript.onload();}
await Promise.resolve();await Promise.resolve();
if(!delayed&&!unavailable){
  assert.match(modal.innerHTML,/opening\.mp4/,'Ready 3D scene must not interrupt the film');
  film.events.ended();
}
assert.match(modal.innerHTML,/data-act="openingLook"/);
assert.match(modal.innerHTML,unavailable?/2D 研究站/:/欢迎到站/);
if(!unavailable){
  assert.equal(shot.mode,'openingMeet');
  assert.ok(world.position.x<shot.actor.x-1.5);
  assert.deepEqual(attempts,delayed?[false,true]:[false]);
  assert.equal(released,delayed?1:0);
}
click('viewPrologue');assert.match(modal.innerHTML,/comic-strip/);
assert.doesNotMatch(modal.innerHTML,/research.google/);
click('storySkip');assert.match(modal.innerHTML,/data-act="openingLook"/);
click('openingLook');
assert.doesNotMatch(modal.innerHTML,/data-section-view="4"/);
click('openingPick:3');click('openingCollect');
assert.equal(saved().step,undefined);
click('openingPick:4');click('openingCollect');
assert.match(modal.innerHTML,/data-guide-page="0"/);
click('briefDepart');assert.equal(saved().step,undefined);
click('guideNext');click('guideNext');click('guideNext');
assert.match(modal.innerHTML,/data-guide-model="g2"/);
click('guideAnswer:neuron');assert.match(modal.innerHTML,/再看看这个线索/);
click('guideNext');assert.match(modal.innerHTML,/data-guide-page="3"/);
click('guideAnswer:astrocyte');click('guideNext');
click('guideAnswer:neuron');click('guideNext');
click('briefDepart');assert.equal(saved().step,undefined);
click('guideAnswer:capillary');click('briefDepart');
assert.equal(saved().trace.find(event=>event.event==='opening_briefing').slice,4);
await Promise.resolve();
assert.equal(saved().step,1);
assert.equal(doc.getElementById('modal').hidden,true);
assert.equal(doc.getElementById('app').inert,false);
if(fault){
  assert.equal(world.mode,'2d');
  assert.equal(doc.getElementById('task').hidden,false);
  assert.match(doc.getElementById('toast').textContent,/二维/);
}else if(unavailable){
  assert.equal(world.mode,'2d');
  assert.equal(doc.getElementById('task').hidden,false);
}else{
  assert.equal(route,'v1');
  assert.equal(world.blocked,false);
  click('directSpecimen');
  assert.equal(saved().selected,'v1');
  assert.equal(doc.getElementById('task').hidden,false);
}
const showConsequence=world.showConsequence;
world.showConsequence=undefined;
click('observe:lumen');
assert.deepEqual(saved().observations.v1,['lumen']);
click('observe:lumen');
assert.deepEqual(saved().observations.v1,[]);
world.showConsequence=showConsequence;
click('observe:lumen');
click('label:capillary');
assert.equal(saved().labels.v1?.correct,true);
if(unavailable){
  const finishAnimation=kind=>{
    assert.match(modal.innerHTML,new RegExp('data-lab-sequence="'+kind+'"'));
    click('processingSkip');click('processingFinish');
  };
  for(const o of OBJECTS.slice(1)){click('select:'+o.id);click('label:'+o.type);}
  click('next');
  const task=doc.getElementById('task');
  assert.equal(saved().step,2);
  assert.match(task.innerHTML,/拜访 苔苔|拜访苔苔/);
  click('objective');
  assert.match(modal.innerHTML,/先在这儿歇口气/);
  assert.doesNotMatch(modal.innerHTML,/fieldAnswer/);
  click('fieldTalk:chat');assert.match(modal.innerHTML,/慢半拍/);
  assert.equal(saved().fieldLessons.missingSlice,undefined);
  click('fieldTalk:task');
  assert.match(modal.innerHTML,/缺的那一片能猜出来吗/);
  click('fieldAnswer:inferSlice');click('fieldFinish');
  assert.equal(saved().fieldLessons.missingSlice.done,false);
  click('closeJourney');click('objective');
  assert.match(modal.innerHTML,/两旁看着相像/);
  click('fieldAnswer:findSlice');click('fieldFinish');
  assert.match(task.innerHTML,/data-page="gap"/);
  assert.equal(saved().fieldLessons.missingSlice.done,true);
  click('choice:rescan');
  click('card:why');click('missionRecord:scanNote/noteNeedMiddle');
  assert.equal(saved().choiceReason,'');
  click('next');
  assert.match(modal.innerHTML,/data-lab-sequence="scan" data-lab-beat="0"/);
  const firstBeat=lastTimer;
  click('processingPause');
  firstBeat();assert.match(modal.innerHTML,/data-lab-beat="0"/);
  click('processingPause');lastTimer();
  assert.match(modal.innerHTML,/data-lab-beat="1"/);
  click('processingNext');
  assert.match(modal.innerHTML,/data-lab-beat="2"/);
  assert.equal(saved().step,2);
  click('processingReplay');assert.match(modal.innerHTML,/data-lab-beat="0"/);
  finishAnimation('scan');
  assert.match(modal.innerHTML,/阿铆 · 工坊通讯/);
  click('handoffGo');
  assert.equal(modal.hidden,true);
  assert.match(task.innerHTML,/pickLayer:1/);
  click('pickLayer:1');
  assert.match(task.innerHTML,/让两张切片的管腔对上/);
  click('register');
  assert.match(task.innerHTML,/轮廓还没对齐/);
  assert.doesNotMatch(task.innerHTML,/data-act="pickLayer:2"/);
  const align=n=>{
    const slider=new El();slider.value=String(correctRegistration(n));slider.hasAttribute=k=>k==='data-section-adjust';
    for(const fn of listeners.input)fn({target:slider});
    click('register');
  };
  for(let n=2;n<=6;n++){
    if(n===2)globalThis.matchMedia=()=>({matches:true});
    align(n);
    if(n===2){
      assert.match(modal.innerHTML,/lab-paused/);
      click('processingNext');
      assert.match(modal.innerHTML,/data-section-overlay="true"/);
      finishAnimation('align');
      delete globalThis.matchMedia;
    }
    click('pickLayer:'+n);
    if(n===3){finishAnimation('tilt');align(3);click('layer:3');}
  }
  finishAnimation('stack');
  assert.match(task.innerHTML,/data-page="done"/);
  assert.doesNotMatch(task.innerHTML,/data-section-view="4"/);
  click('next');assert.equal(saved().step,3);
  click('card:gapCompare');assert.match(task.innerHTML,/data-section-view="4"/);
  click('gapSaveEvidence');assert.equal(saved().course.sliceEvidence,true);
  click('next');
  assert.equal(modal.hidden,true);
  click('objective');
  assert.match(task.innerHTML,/data-page="focusedClue"/);
  click('focusedClue:soma');assert.match(task.innerHTML,/看看管子两端/);
  click('focusedLabel:capillary');assert.equal(saved().model.result,null);
  click('focusedClue:lumen');
  assert.match(task.innerHTML,/data-page="focusedClue"/);
  assert.match(task.innerHTML,/data-act="focusedLabel:capillary"/);
  click('card:focusedLabel');
  assert.equal(saved().lesson.id,'focusedClue');
  click('focusedLabel:neuron');assert.match(task.innerHTML,/哪一类有管腔/);
  const labels=saved().labels;
  click('focusedLabel:capillary');
  assert.equal(saved().model.result.metrics.tp,8);
  finishAnimation('audit');
  assert.match(task.innerHTML,/同一个新样本/);
  assert.equal(saved().model.result.metrics.tp,8);
  assert.deepEqual(saved().labels,labels);
  click('card:focusedCutoff');
  click('focusedCutoff:70');assert.equal(modal.hidden,true);
  assert.match(task.innerHTML,/12 · 已采纳/);
  click('focusedReview:ai');
  assert.equal(saved().course.focusedReview,undefined);
  click('focusedCutoff:90');assert.equal(modal.hidden,true);
  assert.match(task.innerHTML,/9 · 待复核/);
  click('focusedReview:ai');
  assert.equal(saved().course.focusedReview.correct,false);
  click('next');assert.equal(saved().step,4);
  click('focusedCutoff:70');click('focusedReview:ai');
  assert.equal(saved().course.focusedReview.correct,true);
  assert.match(task.innerHTML,/抽查/);
  click('card:focusedCutoff');
  click('focusedCutoff:90');assert.equal(saved().course.focusedReview,undefined);
  click('focusedReview:human');assert.equal(saved().course.focusedReview.correct,true);
  click('next');assert.equal(saved().step,4);
  assert.match(task.innerHTML,/data-page="humanReview0"/);
  assert.match(task.innerHTML,/人工复核 1\/3/);
  click('humanReview:test2-2/correct/astrocyte');
  assert.equal(saved().course.humanReviews,undefined);
  click('humanReview:test1-2/uncertain');
  assert.match(task.innerHTML,/多条短分枝围着胞体/);
  click('humanReview:test1-2/keep');assert.equal(saved().course.humanReviews['test1-2'].complete,true);
  click('card:humanReview1');
  click('humanReview:test2-2/correct');
  click('humanReview:test2-2/correct/neuron');
  assert.equal(saved().course.humanReviews['test2-2'].complete,false);
  click('humanReview:test2-2/correct/astrocyte');
  assert.match(task.innerHTML,/已改为星形胶质细胞/);
  click('card:humanReview2');
  click('humanReview:test3-4/uncertain');
  assert.match(task.innerHTML,/先留空/);
  assert.equal(new StateMachine(globalThis.localStorage).data.course.humanReviews['test3-4'].complete,true);
  click('next');assert.equal(saved().step,5);assert.equal(modal.hidden,true);
  for(const [i,id] of ['map','labels','test'].entries()){
    click('card:e'+i);click('missionRecord:exhibit/'+id);
  }
  click('next');assert.equal(saved().step,5);finishAnimation('exhibit');assert.equal(saved().step,6);
  click('missionRecord:visitor/whyMap');click('next');
  assert.match(task.innerHTML,/data-section-trace="lumen"/);
  click('reportSlice:5');assert.equal(saved().course.reportSlice,5);
  click('missionRecord:publish/submitMap');assert.equal(saved().step,7);
  click('reportSlice:4');assert.match(task.innerHTML,/管腔连过了两条标线/);
  click('missionRecord:publish/submitMap');
  assert.equal(saved().step,8);
  assert.match(modal.innerHTML,/openFollowup/);
  click('openFollowup');
  assert.match(modal.innerHTML,/这根管子怎么断开了/);
  click('followupTool:model');assert.match(modal.innerHTML,/AI：毛细血管 · 99%/);
  click('followupAnswer:shifted');assert.equal(saved().followup.complete,undefined);
  click('followupTool:slices');click('followupAlign');
  assert.match(modal.innerHTML,/data-followup-slice="aligned"/);
  click('followupAnswer:broken');assert.match(modal.innerHTML,/再看看接缝/);
  click('followupAnswer:shifted');assert.equal(saved().followup.complete,true);
  click('closeFollowup');assert.match(modal.innerHTML,/ending-panel/);
  assert.equal(saved().ending.read,false);
  click('openFollowup');assert.match(modal.innerHTML,/对齐后，管腔接上了/);
  assert.equal(new StateMachine(globalThis.localStorage).data.followup.complete,true);
  click('closeFollowup');
}else if(!fault&&!delayed){
  for(const o of OBJECTS.slice(1)){
    click('directSpecimen');
    assert.equal(saved().selected,o.id);
    click('label:'+o.type);
  }
  click('next');click('objective');
  assert.deepEqual(world.destination.interaction,{kind:'npc',id:'moss'});
  world.activate(world.destination.interaction);
  click('fieldTalk:task');
  assert.match(modal.innerHTML,/缺的那一片能猜出来吗/);
  click('fieldAnswer:findSlice');click('fieldFinish');
  assert.deepEqual(world.destination.interaction,{kind:'station',id:'gap'});
  world.renderer=lostRenderer();
  world.recover3D(new Error('simulated lost context'));
  assert.equal(world.mode,'2d');
  click('retry');await Promise.resolve();
  assert.equal(world.mode,'3d');
  assert.equal(released,1);
  assert.equal(saved().fieldLessons.missingSlice.done,true);
}
console.log(fault?'PASS: briefing renderer fault recovers to 2D; labeling continues':unavailable?'PASS: failed load opens the same lesson and labeling in 2D':delayed?'PASS: pending load blocks 2D; 3D opens the visit when ready':'PASS: guide visit, three practice answers and guided labeling in 3D');
