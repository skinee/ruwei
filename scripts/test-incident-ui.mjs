import assert from 'node:assert/strict';
import {Exploration} from '../src/exploration.js';
import {Diorama} from '../src/scene.js';
import {StateMachine} from '../src/state-machine.js';
import {OBJECTS} from '../src/content.js';
import {verify} from '../src/verifier.js';
import {resultFinding} from '../src/mission.js';
const listeners={};
class El {
 constructor(){this.style={setProperty(){}};this.classList={toggle(){},add(){},remove(){}};this.dataset={};this.children=[];this.hidden=false;this._html='';this.revision=0;}
 set innerHTML(value){this._html=value;this.revision++;}get innerHTML(){return this._html;}remove(){}
 querySelector(){return new El();}querySelectorAll(){return [];}setAttribute(){} addEventListener(){} append(){} replaceChildren(){} focus(){} contains(){return false;} hasAttribute(){return false;} closest(){return null;}
}
const nodes=new Map();
const doc={documentElement:new El(),activeElement:new El(),getElementById:k=>{if(!nodes.has(k))nodes.set(k,new El());return nodes.get(k);},querySelector:()=>new El(),querySelectorAll:()=>[],createElement:()=>new El(),addEventListener:(n,f)=>{(listeners[n]??=[]).push(f);}};
globalThis.document=doc;globalThis.window={addEventListener(){}};globalThis.ResizeObserver=class{observe(){}};
const mem=new Map();globalThis.localStorage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>{mem.set(k,v);}};
globalThis.setInterval=()=>0;
globalThis.requestAnimationFrame=fn=>queueMicrotask(fn);
let timer;globalThis.setTimeout=fn=>{timer=fn;return 0;};
const seedPhase=process.argv.find(a=>a.startsWith('--resume='))?.split('=')[1];
const roundtrip=process.argv.includes('--roundtrip'),auditStart=process.argv.includes('--audit-start');
const courseRoundtrip=roundtrip&&process.argv.includes('--course');
const scan=process.argv.includes('--scan'),auto=process.argv.includes('--auto'),fault=process.argv.includes('--fault'),workbenchFault=process.argv.includes('--workbench-fault'),legacy=process.argv.includes('--legacy');
const gapPreview=process.argv.includes('--gap-preview');
const seed=new StateMachine(globalThis.localStorage);seed.start();
for(const o of OBJECTS)seed.label(o.id,o.type);
seed.data.step=roundtrip?3:scan?2:4;seed.data.choice='rescan';seed.data.choiceReason='recover';seed.data.simulatedSeconds=180;
seed.data.rebuttal={selected:['v1','g2'],reason:'shape',submitted:true};
seed.data.model.features=['lumen','branches'];if(legacy){delete seed.data.model.challenge;seed.validation(verify({labels:seed.data.labels,choice:seed.data.choice,features:seed.data.model.features,threshold:80}));}if(seedPhase){seed.beginDataTrial();if(seedPhase==='restore'||seedPhase==='complete')seed.diagnoseDataTrial('missing');if(seedPhase==='complete')seed.finishDataTrial();}if(auditStart){seed.data.rebuttal={selected:[],reason:'',submitted:false};seed.data.model.features=[];}if(roundtrip){seed.data.choice='skip';seed.data.initialChoice='skip';seed.data.simulatedSeconds=0;seed.data.rebuild.placed=[1,2,3];seed.data.rebuild.fixed=true;}seed.save();
if(courseRoundtrip||auditStart){
  seed.data.course=auditStart?{sliceEvidence:true}:{};
  if(auditStart)seed.data.rebuild.placed=[1,2,3,4,5,6];
  seed.save();
}
Diorama.prototype.load=function(){this.mode=fault||workbenchFault?'3d':'2d';this.onStatus(this.mode);};
let badRefresh=0;
Exploration.prototype.update=function(data,tr){this.lastData=data;this.tr=tr;if(fault&&this.mode==='3d'&&data.model.challenge?.phase==='diagnose'){badRefresh++;throw new Error('simulated post-validation scene failure');}};
if(workbenchFault){
 const setInspecting=Exploration.prototype.setInspecting;
 Exploration.prototype.setInspecting=function(value){
   if(this.mode==='3d'&&this.lastData?.model?.challenge?.phase==='diagnose')throw new Error('simulated validation workbench failure');
   return setInspecting.call(this,value);
 };
}
await import('../src/app.js');
await Promise.resolve();
const click=(act,lang)=>{const b=new El();b.dataset=lang?{lang}:{act};b.closest=s=>s==='button'?b:null;for(const f of listeners.click)f({target:b});};
const saved=()=>JSON.parse(mem.get('ruwei.session')??'{}');
const modal=doc.getElementById('modal'),task=doc.getElementById('task');
click('resume');
for(let i=0;i<4;i++)await Promise.resolve();
if(gapPreview)click('choice:skip');
if(roundtrip){
  assert.match(task.innerHTML,/pickLayer:5/);
  click('pickLayer:5');assert.equal(saved().rebuild.rescanPhase,'required');
  if(courseRoundtrip){
    assert.match(modal.innerHTML,/data-lab-sequence="missing"/);
    click('processingSkip');click('processingFinish');
    assert.match(task.innerHTML,/data-act="gapMark"/);
    assert.doesNotMatch(task.innerHTML,/data-section-view="4"/);
    click('returnScanner');assert.equal(saved().rebuild.rescanPhase,'required');
    click('gapMark');assert.equal(new StateMachine(globalThis.localStorage).data.course.gapMarked,true);
  }
  assert.match(task.innerHTML,/returnScanner/);
  click('bridge');assert.equal(saved().rebuild.rescanPhase,'scanner');assert.match(task.innerHTML,/acquireMissing/);
  click('acquireMissing');assert.equal(modal.hidden,false);
  if(courseRoundtrip){
    assert.match(modal.innerHTML,/data-lab-sequence="scan"/);
    click('processingSkip');
  }
  click('processingFinish');
  assert.equal(saved().choice,'rescan');assert.equal(saved().initialChoice,'skip');assert.equal(saved().simulatedSeconds,180);
  assert.match(task.innerHTML,/returnTower/);click('returnTower');assert.equal(saved().rebuild.rescanPhase,'complete');
  assert.match(task.innerHTML,/data-section-view="4"/);
  assert.equal(saved().rebuild.placed.length,3);assert.equal(modal.hidden,true);
}else if(scan){
  click('next');
  assert.equal(modal.hidden,false);
  assert.match(modal.innerHTML,/processing-card/);
  assert.equal(modal.innerHTML.includes('data-section-view="4"'),!gapPreview);
  if(gapPreview)assert.match(modal.innerHTML,/open-slice/);
  assert.equal(doc.getElementById('app').inert,true);
  click('', 'en');
  assert.ok(modal.innerHTML.includes(gapPreview?'Look at the gap first':'Acquiring missing slice'));
  const pending=timer;
  assert.equal(saved().step,2);
  if(auto)pending();else click('processingFinish');
  pending();click('processingFinish');
  assert.equal(saved().step,3);
  assert.match(modal.innerHTML,/Rivet/);
  if(gapPreview){assert.equal(saved().choice,'skip');assert.ok(!saved().rebuild.placed.includes(4));}
  assert.equal(saved().trace.filter(e=>e.event==='step_enter'&&e.state==='S3').length,1);
}else{
  if(auditStart){
    assert.match(task.innerHTML,/审核标注/);
    const toggle=(kind,id)=>{const el=new El();el.dataset[kind]=id;for(const f of listeners.change)f({target:el});};
    for(const [i,id] of ['v1','v2','g1','g2','n1','n2'].entries()){assert.match(task.innerHTML,new RegExp('data-page="sample'+i+'"'));assert.equal((task.innerHTML.match(/data-audit-model=/g)||[]).length,1);click((['v1','g2'].includes(id)?'auditQuestion:':'auditKeep:')+id);}
    assert.deepEqual(saved().rebuttal.selected,['v1','g2']);assert.equal(Object.keys(saved().rebuttal.decisions).length,6);assert.match(task.innerHTML,/data-page="reason"/);
    click('card:sample5');click('', 'en');assert.match(task.innerHTML,/Check sample 6\/6/);assert.match(task.innerHTML,/data-page="sample5"/);assert.deepEqual(saved().rebuttal.selected,['v1','g2']);click('', 'zh');click('auditQuestion:n2');assert.ok(saved().rebuttal.selected.includes('n2'));click('card:sample5');click('auditKeep:n2');assert.deepEqual(saved().rebuttal.selected,['v1','g2']);

    click('missionRecord:auditClue/clueV1');
    click('auditSubmit');assert.match(task.innerHTML,/这两条标注有误/);
    click('missionRecord:fixV1/capillary');assert.match(modal.innerHTML,/consequence-label/);click('processingFinish');
    click('card:review1');click('missionRecord:fixG2/astrocyte');click('processingFinish');
    const labelsBefore=saved().labels;
    click('card:auditTrial');assert.match(task.innerHTML,/改了标签，AI 会怎样/);
    click('auditCorrection:more');assert.match(task.innerHTML,/同一个新样本/);
    const trial=saved().trace.find(event=>event.event==='audit_correction_trial');
    assert.ok(trial.after.tp>trial.before.tp);
    assert.deepEqual(saved().labels,labelsBefore);
    assert.equal(new StateMachine(globalThis.localStorage).data.course.auditPrediction,'more');
    click('card:features');toggle('feature','lumen');click('card:features2');toggle('feature','branches');click('card:cut');assert.match(task.innerHTML,/data-threshold/);
  }
  // Browser event order: input → change → click; DOM must not replace the pending button.
  if(!seedPhase&&!legacy){
    const slider=new El();slider.value='73';slider.hasAttribute=k=>k==='data-threshold';
    const revision=task.revision;
    for(const f of listeners.input)f({target:slider});
    for(const f of listeners.change)f({target:slider});
    assert.equal(task.revision,revision,'slider change detached the pending run button');
    assert.equal(saved().model.threshold,73);
  }
  if(!seedPhase)click('run');
  assert.equal(modal.hidden,true);
  assert.equal(doc.getElementById('app').inert,false);
  assert.equal(task.hidden,false);
  if(legacy||seedPhase==='complete'){
    assert.ok(saved().model.result);
    assert.match(task.innerHTML,/验证结果已就绪|两份数据，同一个模型/);
    assert.match(task.innerHTML,/card:write|card:compareOutcome/);
  }else{
    assert.equal(saved().model.challenge.phase,seedPhase==='restore'?'restore':'diagnose');
    assert.match(task.innerHTML,/你的原始数据：验证完成|切回原始数据/);
    assert.match(task.innerHTML,/mini-results|incidentRestore/);
    assert.equal(saved().model.challenge.original.metrics.layers,6);assert.equal(saved().model.challenge.backup.metrics.layers,6);
    assert.ok(!task.innerHTML.includes('data-threshold'));
    // No full-scene refresh is performed while committing and showing the result.
    assert.equal(badRefresh,0);
    if(workbenchFault){await Promise.resolve();assert.match(task.innerHTML,/你的原始数据：验证完成|切回原始数据/);assert.equal(doc.getElementById('app').inert,false);}
    if(seedPhase!=='restore'){
      click('run');assert.equal(saved().model.challenge.phase,'diagnose');
      assert.match(task.innerHTML,/6 层切片/);click('card:alarm');assert.match(task.innerHTML,/原始数据没有改变/);click('card:backupEvidence');assert.match(task.innerHTML,/都保留 6 层切片/);assert.doesNotMatch(task.innerHTML,/第 4 层|slice 4/);click('card:diagnose');assert.match(task.innerHTML,/incidentDiagnose:camera/);click('incidentDiagnose:camera');
      assert.equal(saved().model.challenge.phase,'diagnose');
      click('incidentDiagnose:missing');
    }
    assert.equal(saved().model.challenge.phase,'restore');
    click('incidentRestore');
    assert.equal(modal.hidden,true);
    assert.equal(saved().model.challenge.phase,'complete');
    assert.match(task.innerHTML,/两份数据，同一个模型/);
    assert.equal(saved().trace.filter(e=>e.event==='data_backup_restored').length,1);
    click('incidentRestore'); // duplicate does not redo trial
    assert.equal(saved().trace.filter(e=>e.event==='data_backup_restored').length,1);
    const before=saved().model;
    click('card:compareOutcome');assert.match(task.innerHTML,/card:cutoffPredict/);
    click('card:cutoffPredict');assert.match(task.innerHTML,/learningCheck:cutoffPredict\/moreAbstain/);
    click('learningCheck:cutoffPredict/moreAbstain');assert.match(task.innerHTML,/data-page="cutoffOutcome"/);
    assert.match(task.innerHTML,/<th scope="col">70%/);assert.match(task.innerHTML,/<th scope="col">90%/);
    assert.deepEqual(saved().model,before);
    assert.equal(new StateMachine(globalThis.localStorage).data.learning.cutoffPredict,'moreAbstain');
    click('card:write');assert.match(task.innerHTML,/model.conclusion/);
    click('card:result');click('card:features');click('card:features2');click('card:cut');assert.match(task.innerHTML,/data-threshold/);
    const again=new El();again.value='82';again.hasAttribute=k=>k==='data-threshold';
    const revision=task.revision;
    for(const f of listeners.input)f({target:again});for(const f of listeners.change)f({target:again});
    assert.equal(task.revision,revision);assert.equal(saved().model.result,null);
    click('run');assert.ok(saved().model.result);assert.equal(saved().model.result.threshold,82);
    click('', 'en');
    click('card:compare');assert.match(task.innerHTML,/Two datasets, same model settings/);click('card:result');
    assert.match(task.innerHTML,/Validation results ready/);
  }
  assert.ok(saved().model.result);
  const reloaded=new StateMachine(globalThis.localStorage);
  assert.deepEqual(reloaded.data.model.result,saved().model.result);
  assert.equal(doc.getElementById('app').inert,false);
  click('card:write');assert.match(task.innerHTML,/model.conclusion/);
  click('missionRecord:finding/'+resultFinding(saved().model));
  click('next');assert.equal(saved().step,5);
  if(!fault&&!workbenchFault){
    click('chapterContinue');
    assert.match(task.innerHTML,/data-page="board"/);
    click('next');assert.equal(saved().step,5);
    for(const [index,id] of ['map','labels','test'].entries()){
      click('card:e'+index);click('missionRecord:exhibit/'+id);
    }
    click('next');assert.equal(saved().step,6);
    click('missionRecord:visitor/medicalUse');click('next');assert.equal(saved().step,7);
    if(auditStart){
      click('missionRecord:publish/submitMap');assert.equal(saved().step,7);
      click('reportSlice:3');assert.equal(saved().course.reportSlice,3);
      assert.doesNotMatch(task.innerHTML,/missionRecord:publish/);
      click('reportSlice:4');assert.equal(saved().course.reportSlice,4);
    }
    assert.match(task.innerHTML,/data-ending-art="slices"/);
    click('missionRecord:publish/submitMap');assert.equal(saved().step,8);
    assert.equal(saved().model.conclusion,'');assert.equal(saved().ticket.answer,'');
  }
}
console.log('PASS: '+(scan?'scan animation':legacy?'legacy validation':fault?'validation with hazardous 3D refresh':'validation result immediately visible')+', persistence and no stale modal');
