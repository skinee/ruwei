import {currentSection,correctRegistration,registrationReady,draftRegistration,sectionOffset} from '../src/section-data.js';
import assert from 'node:assert/strict';
import {StateMachine,getLanguage,setLanguage} from '../src/state-machine.js';
import {OBJECTS} from '../src/content.js';
import {verify} from '../src/verifier.js';
import {t} from '../src/i18n.js';
import {STATIONS,SPAWN,BOUNDS,stationFor,stepToward,distance,clampPoint,objectPosition} from '../src/world-map.js';
import {clearWalk,interactionDistance,nearestWalkable,planWalk,slideWalk,walkable} from '../src/navigation.js';
import {STORY,BONUSES,readFun,saveFun} from '../src/story.js';
import {GameAudio} from '../src/audio.js';

function memory(){const items=new Map();return{getItem:k=>items.get(k)??null,setItem:(k,v)=>items.set(k,v)};}
// Existing paths now exercise morphology registration before physical placement.
function match(machine){
 const n=currentSection(machine.data);
 if(n>1&&!registrationReady(machine.data,n)){machine.adjustSection(correctRegistration(n));assert.ok(machine.registerSection());}
}
function placeSection(machine){match(machine);return machine.place();}
function repairSection(machine){match(machine);return machine.fix(3);}
const labels=Object.fromEntries(OBJECTS.map(o=>[o.id,{type:o.type,correct:true}]));
const params={labels,choice:'rescan',features:['lumen','branches','longProcess'],threshold:80};
assert.deepEqual(verify(params),verify(params));
const low=verify({...params,threshold:50}),high=verify({...params,threshold:99});
assert.ok(high.metrics.fp<=low.metrics.fp);
assert.ok(high.metrics.fn>=low.metrics.fn);
assert.equal(low.slices.length,3);
assert.ok(verify({...params,labels:{},features:[],threshold:Infinity}).metrics.fn>0);
for(const result of [verify(),verify({labels:null,features:null,threshold:NaN}),verify({...params,choice:'skip'}),low,high]){
  for(const n of Object.values(result.metrics))assert.ok(Number.isFinite(n));
  assert.equal(result.metrics.tp+result.metrics.fn,result.metrics.total);
  assert.equal(result.metrics.fp+result.metrics.abstain,result.metrics.fn);
}
for(const route of ['rescan','skip']){
  const storage=memory();let m=new StateMachine(storage);
  m.start();assert.equal(m.data.step,1);assert.equal(m.canAdvance(),false);
  for(const o of OBJECTS)m.label(o.id,o.type);
  m.advance();m.choice(route);m.draft('choiceReason','evidence');m.advance();
  placeSection(m);placeSection(m);assert.equal(placeSection(m),'misaligned');assert.equal(m.data.rebuild.placed.length,2);
  repairSection(m);assert.equal(m.data.rebuild.placed.length,3);
  if(route==='skip'){assert.equal(placeSection(m),'gapCollapse');assert.equal(m.bridge(),false);assert.equal(m.canAdvance(),false);assert.ok(m.arriveScanner());assert.ok(m.rescanMissing());assert.equal(m.place(),undefined);assert.ok(m.arriveRebuild());assert.equal(m.data.initialChoice,'skip');}
  while(!m.canAdvance())placeSection(m);
  assert.equal(m.data.rebuild.placed.length,6);
  m.advance();m.toggleAudit('v1');m.toggleAudit('g2');m.draft('rebuttal.reason','shape');
  assert.equal(m.submitAudit(),true);
  m.toggleFeature('lumen');m.toggleFeature('branches');m.threshold(71);
  assert.ok(m.beginDataTrial());assert.equal(m.data.model.challenge.phase,'diagnose');
  assert.equal(m.data.model.challenge.backup.metrics.labelsCount,3);
  assert.equal(m.data.model.challenge.backup.metrics.layers,6);
  assert.equal(m.data.model.challenge.original.metrics.layers,6);
  assert.equal(m.data.model.challenge.original.metrics.labelsCount,6);
  assert.equal(m.data.choice,'rescan');
  assert.equal(m.data.rebuild.placed.length,6);
  assert.equal(Object.keys(m.data.labels).length,6);
  assert.equal(m.data.trace.find(e=>e.event==='data_backup_trial').missingLayer,null);
  assert.equal(m.canAdvance(),false);
  m.threshold(99);assert.equal(m.data.model.threshold,71);
  assert.equal(m.diagnoseDataTrial('threshold'),false);
  m=new StateMachine(storage);assert.equal(m.data.model.challenge.answer,'threshold');
  assert.equal(m.diagnoseDataTrial('missing'),true);
  assert.ok(m.finishDataTrial());
  assert.equal(m.data.model.challenge.phase,'complete');
  assert.deepEqual(m.data.model.result,verify({...params,choice:'rescan',features:m.data.model.features,threshold:71}));
  assert.equal(m.data.model.challenge.restored.metrics.labelsCount,6);
  assert.ok(m.data.model.challenge.restored.metrics.dataQuality>m.data.model.challenge.backup.metrics.dataQuality);
  assert.equal(m.finishDataTrial(),false);
  assert.ok(m.data.trace.some(e=>e.event==='data_backup_restored'));
  m.draft('model.conclusion','review uncertain cases');
  const before=m.export();setLanguage('en',storage);assert.equal(getLanguage(storage),'en');assert.deepEqual(m.export(),before);
  m.pause();m=new StateMachine(storage);assert.equal(m.data.paused,true);assert.deepEqual(m.data.model,before.model);
  m.resume();m.advance();
  for(const k of ['seen','therefore','judge'])m.draft('evidence.'+k,k);
  m.advance();m.choosePeer('peerA');m.draft('wall.response','evidence');m.advance();
  m.draft('ticket.answer','People and tools');m.advance();assert.equal(m.data.step,8);
  assert.equal(m.data.completed.length,8);assert.equal(m.data.simulatedSeconds,180);
  assert.equal(m.data.trace.at(-1).event,'project_complete');
  assert.ok(m.data.studentRef.startsWith('RW-'));
}
assert.equal(t('en','layer',{n:3}),'Layer 3');
assert.equal(STATIONS.length,9);
assert.equal(stationFor(4).id,'audit');
assert.deepEqual(clampPoint({x:1000,z:-1000}),{x:BOUNDS.x,z:-BOUNDS.z});
for(const station of STATIONS){let p={...SPAWN};for(let i=0;i<1000&&distance(p,station)>.01;i++)p=stepToward(p,station,5.8,.033);assert.ok(distance(p,station)<.02,'Station must be reachable: '+station.id);}
const movementStore=memory(),movement=new StateMachine(movementStore);movement.start();movement.position({x:2.123,z:-1.349});movement.discover('survey');movement.discover('survey');const restored=new StateMachine(movementStore);
assert.deepEqual(restored.data.position,{x:2.12,z:-1.35});assert.deepEqual(restored.data.discovered,['survey']);
console.log('Functional tests OK: both routes, rollback, persistence, language independence, deterministic metrics, extreme inputs, completion.');
console.log('Exploration tests OK: all quest stations reachable, bounds, position persistence and station discovery.');
assert.equal(STORY.length,3);assert.equal(BONUSES.length,4);
for(const scene of STORY){assert.ok(t('zh',scene.title));assert.ok(t('en',scene.body));}
for(const bonus of BONUSES){let p={...SPAWN};for(let i=0;i<1000&&distance(p,bonus)>.01;i++)p=stepToward(p,bonus,5.8,.033);assert.ok(distance(p,bonus)<.02);assert.ok(t('zh',bonus.name));}
const funStore=memory(),fun=readFun(funStore);assert.equal(fun.bloom.length,6);fun.found.push('garden');fun.bloom[0]=true;fun.companion=true;saveFun(fun,funStore);assert.deepEqual(readFun(funStore),fun);
const audioState=new GameAudio(funStore);audioState.setVolume(.37);audioState.setEnabled(false);const restoredAudio=new GameAudio(funStore);assert.equal(restoredAudio.volume,.37);assert.equal(restoredAudio.enabled,false);
assert.equal(new StateMachine(funStore).data.discovered,undefined);
console.log('Experience tests OK: story localization, four accessible discoveries, independent bonus and audio preferences.');
const {PIANO_NOTES,ECHO_TUNES}=await import('../src/audio.js');
assert.deepEqual(PIANO_NOTES.map(n=>n[1]),[60,62,64,65,67,69,71,72]);
assert.ok(ECHO_TUNES.every(tune=>tune.includes(3)&&tune.every(i=>i>=0&&i<8)));
const updated=readFun(funStore);updated.echoLevel=2;updated.constellation=[0,1,2];saveFun(updated,funStore);
assert.deepEqual(readFun(funStore),updated);
const inquiryStore=memory(),inquiry=new StateMachine(inquiryStore);inquiry.start();inquiry.observe('v1','lumen');assert.deepEqual(new StateMachine(inquiryStore).data.observations.v1,['lumen']);inquiry.observe('v1','lumen');assert.deepEqual(inquiry.data.observations.v1,[]);
inquiry.validation(verify(params));inquiry.validation(verify({...params,threshold:99}));assert.equal(inquiry.data.model.history.length,2);
console.log('Refinement tests OK: full octave, echo sequences, optional constellation, observation persistence, trial history.');

const {NPCS,REGIONS,FIELD_NOTES,TOPICS,readJourney,meetNPC,visitRegion,regionAt,allowedTopics,chooseTopic}=await import('../src/journey.js');
const {npcMarkup,journeyMarkup}=await import('../src/journey-ui.js');
const j=readJourney(null);
assert.equal(NPCS.length,4);assert.equal(REGIONS.length,4);
assert.equal(chooseTopic(j,'forge',null,'mossNote'),false);
assert.equal(chooseTopic(j,'quill',null,'quillArchive'),true);assert.equal(j.archive,false);
for(const n of NPCS){
 const p=clampPoint(n);assert.deepEqual(p,{x:n.x,z:n.z});assert.equal(regionAt(p),n.region);
 let cur={...SPAWN};for(let i=0;i<1000&&distance(cur,n)>.01;i++)cur=stepToward(cur,n,5.8,.033);assert.ok(distance(cur,n)<.02);
 assert.ok(meetNPC(j,n.id));assert.ok(meetNPC(j,n.id));
 const topic=n.topics.find(k=>FIELD_NOTES.includes(k));assert.ok(chooseTopic(j,n.id,null,topic));assert.ok(chooseTopic(j,n.id,null,topic));
 for(const lang of ['zh','en']){assert.ok(t(lang,n.name));assert.ok(t(lang,n.role));assert.ok(t(lang,n.id+'Greeting'));}
}
assert.equal(j.met.length,4);assert.equal(j.regions.length,4);assert.equal(j.notes.length,4);
assert.equal(chooseTopic(j,'quill',null,'quillArchive'),true);assert.equal(j.archive,true);
assert.equal(chooseTopic(j,'forge',null,'forgeChoice'),true);
assert.deepEqual(allowedTopics('forge','forgeChoice'),['forgeRescan','forgeSkip']);
assert.equal(chooseTopic(j,'forge','forgeChoice','forgeSkip'),true);
assert.equal(chooseTopic(j,'forge','forgeChoice','forgeRescan'),true);
for(const topic of Object.keys(TOPICS))for(const lang of ['zh','en']){assert.ok(t(lang,topic+'Q'));assert.ok(t(lang,topic+'A'));}
const jStore=memory(),jFun=readFun(jStore);jFun.journey=j;saveFun(jFun,jStore);assert.deepEqual(readFun(jStore).journey,j);
assert.equal(new StateMachine(jStore).data.step,0);
const ui={tr:(k,p)=>t('en',k,p),button:(k,a)=>'<button data-act="'+a+'">'+t('en',k)+'</button>',langButtons:()=>''};
assert.ok(journeyMarkup({...ui,j}).includes('Expedition archive complete'));
assert.ok(npcMarkup({...ui,j,id:'forge',topic:'forgeChoice',mainHint:'dialogGap'}).includes('forgeSkip'));
assert.equal(readJourney({notes:['guideNote','guideNote','bogus'],archive:true}).archive,false);
console.log('Journey tests OK: expanded reachable map, all dialogue keys, branching, optional archive, reload persistence, independent main quest.');

const targets=[...STATIONS,...OBJECTS.map(o=>({...o,...objectPosition(o)})),...NPCS,...BONUSES];
assert.ok(walkable(SPAWN));
for(const from of [SPAWN,...targets.map(t=>nearestWalkable(t))]){
 for(const target of targets){
  const approach=nearestWalkable(target,from),path=planWalk(from,approach);
  assert.ok(path,'Missing walk to '+target.id);
  assert.ok(walkable(approach)&&interactionDistance(approach,target)<1.9);
  let point=from;
  for(const next of path){
   assert.ok(walkable(next)&&clearWalk(point,next),'Path cuts through an obstacle on the way to '+target.id);
   point=next;
  }
 }
}
const guide=NPCS.find(n=>n.id==='guide');
const west={x:guide.x-1.4,z:guide.z},east={x:guide.x+1.4,z:guide.z};
assert.ok(walkable(west)&&walkable(east)&&!clearWalk(west,east));
const stopped=slideWalk(west,east);
assert.ok(walkable(stopped)&&stopped.x<guide.x-1.10);
const slid=slideWalk(west,{x:guide.x+.5,z:guide.z+.4});
assert.ok(walkable(slid)&&slid.z>west.z);
assert.ok(planWalk(west,east).length>1,'Click navigation should detour around the guide');
console.log('Collision tests OK: solid NPC, wall sliding, valid saved positions and safe approaches for all targets.');

const {cameraPose,CAMERA_MODES}=await import('../src/camera-director.js');
for(const mode of CAMERA_MODES){const p=cameraPose(mode,{x:17,z:-14});assert.ok([...p.eye,...p.target,p.fov].every(Number.isFinite));assert.ok(p.eye[1]>p.target[1]);}
assert.notDeepEqual(cameraPose('follow',SPAWN),cameraPose('overview',SPAWN));
const {availableLayers,acceptsDrop,workbenchActions}=await import('../src/workbench.js');
assert.ok(acceptsDrop({x:8.4,z:4.6},{x:8.4,z:4.6}));
assert.equal(acceptsDrop({x:8.4,z:4.6},{x:8.4,z:4.6},Math.PI/2),false);
assert.equal(acceptsDrop({x:12,z:4.6},{x:8.4,z:4.6}),false);
const ws=new StateMachine(memory());ws.start();assert.equal(workbenchActions(ws.data).length,3);
for(const o of OBJECTS)ws.label(o.id,o.type);ws.advance();assert.equal(workbenchActions(ws.data).length,2);
ws.choice('skip');ws.draft('choiceReason','test');ws.advance();assert.deepEqual(availableLayers(ws.data),[1,2,3,5,6]);
placeSection(ws);placeSection(ws);assert.equal(placeSection(ws),'misaligned');assert.equal(availableLayers(ws.data).length,0);assert.ok(workbenchActions(ws.data).some(a=>a.id==='register'));
repairSection(ws);assert.equal(placeSection(ws),'gapCollapse');assert.equal(workbenchActions(ws.data).length,0);
ws.arriveScanner();ws.rescanMissing();assert.deepEqual(availableLayers(ws.data),[]);ws.arriveRebuild();assert.deepEqual(availableLayers(ws.data),[4,5,6]);placeSection(ws);placeSection(ws);placeSection(ws);ws.advance();assert.equal(workbenchActions(ws.data).length,6);
console.log('P0 tests OK: camera poses, world controls, snapped drop rotation, rollback/bridge and accessible shared task state.');
const {atlasState,mentorFor,mainLine,chapterFor,characterMood}=await import('../src/narrative.js');
const {joinedAtlasLayers}=await import('../src/narrative.js');
const labPages={step:5,lesson:{step:5,id:'e0'},mission:{exhibits:[]}};
assert.equal(workbenchActions(labPages)[0].id,'missionRecord:exhibit/map');
labPages.mission.exhibits=['map','labels','test'];
assert.equal(workbenchActions(labPages).at(-1).id,'next');
assert.equal(workbenchActions({step:6,mission:{visitor:'whyMap'}}).at(-1).id,'next');
assert.equal(workbenchActions({step:7})[0].mount,'publish');
assert.deepEqual(joinedAtlasLayers(['placed','placed','tilted','missing','placed','placed'].map(status=>({status}))),[true,false,false,false,true]);
const {portraitMarkup,mentorMarkup,atlasMarkup,chapterMarkup}=await import('../src/narrative-ui.js');
const {CAST_STYLE}=await import('../src/cast-art.js');
assert.equal(new Set([1,2,4,7].map(mentorFor)).size,4);
assert.equal(new Set(Object.values(CAST_STYLE).map(x=>x.height)).size,4);
assert.equal(characterMood('guide',null,8),'pleased');
assert.deepEqual([2,4,5,8].map(step=>chapterFor({step}).speaker),['moss','forge','quill','guide']);
const journeyStore=memory(),px=new StateMachine(journeyStore);
assert.equal(atlasState(px.data).labelCount,0);
assert.equal(atlasState(px.data).layers.filter(x=>x.status==='waiting').length,6);
px.start();
px.label('v1','neuron');assert.equal(atlasState(px.data).labels.find(x=>x.id==='v1').status,'review');
for(const o of OBJECTS)px.label(o.id,o.type);
assert.equal(mainLine(px.data),'main1Done');
assert.equal(atlasState(px.data).correctCount,6);
px.advance();px.choice('skip');px.draft('choiceReason','retain unknown');
assert.equal(mainLine(px.data),'main2Skip');
assert.equal(atlasState(px.data).layers[3].status,'missing');
px.advance();placeSection(px);placeSection(px);placeSection(px);
assert.equal(mainLine(px.data),'main3Tilt');
assert.equal(atlasState(px.data).layers[2].status,'tilted');
repairSection(px);placeSection(px);assert.equal(mainLine(px.data),'main3Missing');
px.arriveScanner();px.rescanMissing();px.arriveRebuild();placeSection(px);placeSection(px);placeSection(px);
assert.equal(atlasState(px.data).layerCount,6);
assert.equal(atlasState(px.data).layers[3].status,'placed');
px.advance();px.toggleFeature('lumen');px.toggleFeature('branches');
px.validation(verify({...params,choice:'skip',features:px.data.model.features,threshold:99}));
const a=atlasState(px.data);
assert.equal(a.testCount,12);
assert.equal(a.correctTests,px.data.model.result.metrics.tp);
assert.equal(a.results.filter(x=>x==='unknown').length,px.data.model.result.metrics.abstain);
assert.deepEqual(atlasState(new StateMachine(journeyStore).data),a);
for(const lang of ['zh','en']){
 const tr=(k,p)=>t(lang,k,p);
 for(const id of Object.keys(CAST_STYLE))assert.ok(portraitMarkup(id).includes('cast-'+id));
 assert.ok(mentorMarkup(px.data,tr).includes(tr('main4Result')));
 const markup=atlasMarkup(px.data,tr);
 assert.ok(!atlasState(px.data).layers.some(l=>l.status==='missing'));
 assert.ok(markup.includes(tr('atlasTests',{n:a.correctTests,total:12})));
 for (const step of [2,4,5,8]) {
  const data={...px.data,step};
  const html=chapterMarkup({data,tr,button:(k,a)=>'<button data-act="'+a+'">'+tr(k)+'</button>',langButtons:()=>''});
  assert.ok(html.includes(tr(chapterFor(data).title))&&html.includes('chapterContinue'));
 }
}
px.threshold(50);assert.equal(atlasState(px.data).verified,false);assert.equal(atlasState(px.data).results.length,0);
console.log('P1 tests OK: distinct cast, contextual narrative, chapter transitions, truthful atlas, reload and stale validation invalidation.');
const {comicMarkup,openingFilmMarkup,filmCaption,guideComicMarkup,visitMarkup,loadingMarkup,GUIDE_PAGE_COUNT,GUIDE_PRACTICE}=await import('../src/opening-ui.js');
assert.match(openingFilmMarkup(),/playsinline.*opening\.mp4/);
assert.deepEqual([0,5,9,13,17,20].map(filmCaption),['filmSignal','filmNotebook','filmSeatbelt','filmLaunch','filmDiscovery','filmArrival']);
const {MORPHOLOGIES,drawSpecimen}=await import('../src/specimen-art.js');
assert.equal(Object.keys(MORPHOLOGIES).length,6);
for(const o of OBJECTS)assert.equal(MORPHOLOGIES[o.id].type,o.type);
for(const [a,b] of [['v1','v2'],['g1','g2'],['n1','n2']])assert.notDeepEqual(MORPHOLOGIES[a],MORPHOLOGIES[b]);
assert.equal(MORPHOLOGIES.v1.ends.length,2);
assert.equal(MORPHOLOGIES.v2.ends.length,3);
assert.ok(MORPHOLOGIES.g1.branches.length>MORPHOLOGIES.g2.branches.length);
assert.notDeepEqual(MORPHOLOGIES.n1.soma,MORPHOLOGIES.n2.soma);
for(const o of OBJECTS){
 const ops=[];
 const ctx=new Proxy({}, {get:(_,k)=> (...args)=>{if(args.every(a=>typeof a==='number'))assert.ok(args.every(Number.isFinite));ops.push([k,...args]);},set:()=>true});
 drawSpecimen({width:150,height:78,getContext:()=>ctx},o);
 assert.ok(ops.length>5);
}
for(const lang of ['zh','en']){
 const tr=(k,p)=>t(lang,k,p),button=(k,a)=>'<button data-act="'+a+'">'+tr(k)+'</button>',langButtons=()=>'<div>LANG</div>';
 for(let i=0;i<3;i++){
  const html=comicMarkup({index:i,tr,button,primary:button,langButtons});
  assert.equal((html.match(/class="comic-frame /g)||[]).length,3);
  assert.doesNotMatch(html,/research.google/);
  assert.ok(html.includes(tr('comicTitle'))&&html.includes('storySkip'));
  assert.match(comicMarkup({index:i,recap:true,tr,button,primary:button,langButtons}),/storySkip/);
  assert.ok(html.includes(i===2?tr('comicPlayFilm'):tr('storyNext')));
 }
 assert.match(loadingMarkup({tr,langButtons}),/role="status"/);
 for(const is3d of [true,false]){
  const ui={tr,button,primary:button,langButtons,is3d};
  assert.ok(visitMarkup(ui).includes(tr(is3d?'openingLab3d':'openingLab2d')));
  const answers={};
  for(let page=0;page<GUIDE_PAGE_COUNT;page++){
   const html=guideComicMarkup({page,answers,...ui});
   assert.match(html,/data-guide-model=/);assert.doesNotMatch(html,/briefDepart/);
   assert.equal((html.match(/guideAnswer:/g)||[]).length,page<3?0:3);
  }
  const page=GUIDE_PAGE_COUNT-1;
  const finalSample=GUIDE_PRACTICE.at(-1);
  answers[finalSample]=OBJECTS.find(o=>o.id===finalSample).type;
  const completed=guideComicMarkup({page,answers,...ui});
  assert.match(completed,/briefDepart/);
  assert.ok(completed.includes(tr(is3d?'briefGuided':'briefStart2d')));
 }
}
console.log('Opening tests OK: prologue, loading and guide comic, both languages and render modes, six unique morphology profiles and 2D drawing.');

const {auditMarkup,resultMarkup,ticketMarkup}=await import('../src/inquiry-ui.js');
for(const lang of ['zh','en']){
 const tr=(k,p)=>t(lang,k,p),field=(k,path,value)=>tr(k)+'<textarea data-draft="'+path+'">'+value+'</textarea>',button=(k,a)=>'<button data-act="'+a+'">'+tr(k)+'</button>';
 const ui={tr,field,button,primary:button,next:()=>'<button data-act="next">next</button>',heading:(k,p)=>'<h1>'+tr(k)+'</h1><p>'+tr(p)+'</p>'};
 const s={rebuttal:{selected:['v1','g2'],reason:'shape',submitted:false},model:{features:[],threshold:80,result:null,conclusion:'draft'},ticket:{answer:'reflection draft',next:'next draft'}};
 let html=auditMarkup(s,ui);
 for(const o of OBJECTS)assert.ok(html.includes('data-audit-model="'+o.id+'"'));
 assert.ok(!html.includes(tr('auditWrong'))&&!html.includes('validation-guide'));
 s.rebuttal.submitted=true;html=auditMarkup(s,ui);
 assert.ok(html.includes(tr('validationStep1'))&&!html.includes('data-threshold')&&!html.includes('model.conclusion'));
 s.model.features=['lumen','branches'];html=auditMarkup(s,ui);
 assert.ok(html.includes('data-threshold')&&html.includes('data-act="run"')&&!html.includes('model.conclusion'));
 s.model.result=verify({...params,features:s.model.features});html=auditMarkup(s,ui);
 assert.ok(html.includes('model.conclusion')&&html.includes('draft')&&html.includes(tr('resultAbstain')));
 const m=s.model.result.metrics;
 assert.equal(m.tp+m.fp+m.abstain,m.total);
 assert.ok(resultMarkup(s.model.result,tr).includes(tr('fnGuide')));
 const ticket=ticketMarkup(s,ui,()=>'<div>atlas</div>');
 for(const key of ['ticketQuestion','ticketScans','ticketLabels','ticketBuild','ticketCheck'])assert.ok(ticket.includes(tr(key)));
 assert.ok(ticket.includes('reflection draft')&&ticket.includes('next draft'));
}
console.log('Inquiry tests OK: six specimen previews, progressive validation, three disjoint result groups, bilingual explanations and preserved reflection drafts.');

const {sectionContours,drawSection}=await import('../src/section-art.js');
const {rebuildMarkup,gapPreview}=await import('../src/section-ui.js');
const sectStore=memory(),sect=new StateMachine(sectStore);
sect.start();for(const o of OBJECTS)sect.label(o.id,o.type);
sect.advance();sect.choice('skip');sect.draft('choiceReason','missing evidence');sect.advance();
assert.equal(sect.place(),'place');
assert.equal(sect.place(),'registrationRequired');
assert.notEqual(draftRegistration(sect.data,2),correctRegistration(2));
sect.adjustSection(1);
assert.equal(new StateMachine(sectStore).data.rebuild.registrationDraft[2],1);
assert.equal(sect.registerSection(),false);
assert.equal(sect.place(),'registrationRequired');
match(sect);assert.equal(sect.place(),'place');
match(sect);assert.equal(sect.place(),'misaligned');
assert.equal(sect.fix(3),false);
assert.equal(registrationReady(sect.data,3),false);
match(sect);assert.ok(sect.fix(3));
assert.equal(currentSection(sect.data),5);
match(sect);assert.equal(sect.place(),'gapCollapse');assert.equal(sect.rescanMissing(),false);sect.arriveScanner();sect.rescanMissing();sect.arriveRebuild();
match(sect);assert.equal(sect.place(),'place');match(sect);assert.equal(sect.place(),'place');match(sect);assert.equal(sect.place(),'place');
assert.equal(sect.canAdvance(),true);assert.equal(sect.data.rebuild.placed.includes(4),true);
assert.ok(sect.data.trace.some(e=>e.event==='section_registration'&&e.correct===false));
for(let n=1;n<=6;n++){
 const shapes=sectionContours(n);assert.equal(shapes.length,3);
 for(const a of shapes)for(const dot of [...a.outer,...a.inner])assert.ok(dot.every(Number.isFinite));
 assert.notDeepEqual(shapes,sectionContours(n===6?5:n+1));
 assert.deepEqual(sectionOffset(n,correctRegistration(n)),[0,0]);
 const ops=[],ctx=new Proxy({}, {get:(_,k)=>(...args)=>{ops.push(k);if(args.every(v=>typeof v==='number'))assert.ok(args.every(Number.isFinite));},set:()=>true});
 drawSection({width:330,height:140,getContext:()=>ctx},n,{option:0,reference:1});assert.ok(ops.includes('arc'));
}
for(const lang of ['zh','en']){
 const tr=(k,p)=>t(lang,k,p),button=(k,a,extra,p)=>'<button data-act="'+a+'">'+tr(k,p)+'</button>',ui={tr,heading:(k,p)=>tr(k)+tr(p),button,primary:(k,a,p)=>button(k,a,'',p),next:()=>'<button>next</button>'};
 const s=structuredClone(sect.data);s.rebuild.placed=[1];s.rebuild.registration={};s.rebuild.registrationDraft={};s.rebuild.gapFailure=false;s.rebuild.bridge=false;
 const html=rebuildMarkup(s,ui,true);assert.ok(html.includes('data-section-adjust')&&html.includes('data-act="register"')&&!html.includes('data-act="pickLayer:2"'));
 assert.ok(gapPreview(tr).includes(tr('sectionGapPreview')));
 assert.ok(sect.data.rebuild.placed.includes(4));
}
console.log('Section tests OK: morphology varies by depth; registration gates placement and repair, draft persistence, missing-layer integrity, both languages and Canvas drawing.');

const {ENDING_PAGES,endingProgress}=await import('../src/ending-data.js');
const {endingMarkup,drawEndingArt,freeMarkup}=await import('../src/ending-ui.js');
assert.equal(ENDING_PAGES.length,10);assert.equal(new Set(ENDING_PAGES.flatMap(p=>p.frames.map(f=>f.id))).size,10);
const endStore=memory(),end=new StateMachine(endStore);
end.data.step=8;end.data.completed=Array.from({length:8},(_,i)=>'S'+i);end.data.choice='skip';end.data.rebuild.placed=[1,2,3,5,6];
end.data.model.features=params.features;end.data.model.result=verify({...params,choice:'skip'});end.save();
assert.equal(end.finishEnding(),false);assert.equal(end.endingPage(2),true);
assert.equal(endingProgress(new StateMachine(endStore).data).page,2);
assert.equal(end.endingPage(9),true);assert.equal(end.finishEnding(),true);
assert.equal(endingProgress(new StateMachine(endStore).data).read,true);
assert.equal(end.finishEnding(),true);assert.equal(end.data.trace.filter(x=>x.event==='ending_read').length,1);
assert.equal(end.data.completed.length,8);assert.equal(end.data.step,8);
const legacy=structuredClone(end.data);delete legacy.ending;assert.deepEqual(endingProgress(legacy),{page:0,read:false});
for(const lang of ['zh','en']){
 const tr=(k,p)=>t(lang,k,p),button=(k,a)=>'<button data-act="'+a+'">'+tr(k)+'</button>';
 for(let page=0;page<ENDING_PAGES.length;page++){
  const html=endingMarkup({data:end.data,page,tr,button,primary:button,langButtons:()=>'<div>lang</div>'});
  assert.equal((html.match(/data-ending-art=/g)||[]).length,1);assert.ok(html.includes(tr(ENDING_PAGES[page].title)));
  assert.ok(html.includes(page===9?'endingFinish':'endingNext'));
  assert.equal(html.includes('BV1AT4y1n7Fw'),page===9);
  assert.equal(html.includes('research.google'),page===9);
  assert.ok(!html.includes('undefined'));
 }
 const html=freeMarkup(tr,button,{found:['garden']});
 assert.ok(html.includes('bonusLog')&&html.includes('receiptOpen')&&html.includes('endingReview')&&html.includes('npcTravel:guide'));
}
const oldDoc=globalThis.document;
function fakeCanvas(w=500,h=235){const ctx=new Proxy({}, {get:(_,k)=>k==='createLinearGradient'?()=>({addColorStop(){}}):(...args)=>{if(args.every(v=>typeof v==='number'))assert.ok(args.every(Number.isFinite));},set:()=>true});return {width:w,height:h,getContext:()=>ctx,dataset:{}};}
globalThis.document={createElement:()=>fakeCanvas()};
try{
 for(const frame of ENDING_PAGES.flatMap(p=>p.frames)){const canvas=fakeCanvas();canvas.dataset.endingArt=frame.id;drawEndingArt({querySelectorAll:()=>[canvas]},end.data);}
}finally{if(oldDoc===undefined)delete globalThis.document;else globalThis.document=oldDoc;}
assert.ok(cameraPose('overview',SPAWN).eye[1]<20&&cameraPose('overview',SPAWN).eye[1]>cameraPose('follow',SPAWN).eye[1]);
assert.ok(cameraPose('bonus',SPAWN).eye[1]<cameraPose('inspect',SPAWN).eye[1]);
console.log('Ending tests OK: 10 illustrated frames, both languages, persisted reading completion, legacy saves, 2D exploration controls and lower camera poses.');

// Test the low-poly bonus geometry construction against a narrow Three-like test double.
const {createBonusArt}=await import('../src/bonus-art.js');
class V3{constructor(x=0,y=0,z=0){this.set(x,y,z);}set(x,y,z){this.x=x;this.y=y;this.z=z;return this;}setScalar(v){return this.set(v,v,v);}}
class Node{constructor(geometry=null,material=null){this.geometry=geometry;this.material=material;this.children=[];this.position=new V3();this.scale=new V3(1,1,1);this.rotation=new V3();this.visible=true;}add(n){this.children.push(n);}traverse(fn){fn(this);this.children.forEach(n=>n.traverse(fn));}}
class Geo{setFromPoints(points){this.points=points;return this;}}
class Mat{constructor(o={}){this.color={value:o.color,set(v){this.value=v;}};}clone(){return new Mat({color:this.color.value});}}
const Tmock={Group:Node,MeshBasicMaterial:Mat,LineBasicMaterial:Mat,BoxGeometry:Geo,SphereGeometry:Geo,CylinderGeometry:Geo,TorusGeometry:Geo,IcosahedronGeometry:Geo,BufferGeometry:Geo,Vector3:V3,Line:Node};
const makeMesh=(geo,mat,g,p)=>{const n=new Node(geo,mat);if(p)n.position.set(...p);g.add(n);return n;};
const bonusArt=createBonusArt({T:Tmock,mesh:makeMesh,material:(color)=>new Mat({color})});
for(const b of BONUSES){const root=new Node();bonusArt.build(root,b.id);let geometries=0;root.traverse(n=>{if(n.geometry)geometries++;});assert.ok(geometries>12,b.id+' needs recognizable modeling');}
const followerRoot=new Node();bonusArt.follower(followerRoot);bonusArt.playKey(7);bonusArt.update(performance.now(),{bloom:[true,false,true,false,true,false],constellation:[0,1,2,3,4]},false);
console.log('Bonus art tests OK: all four distinct structures, robotic follower and interactive animation state.');

// Regression: an old S4 save from version F hardcoded a five-layer backup.
// Migrate only the current comparison, not the student's completed reconstruction or draft.
for(const phase of ['diagnose','restore','complete']){
 const store=memory(),seed=new StateMachine(store),d=seed.data;
 d.step=4;d.choice='rescan';d.initialChoice='skip';d.simulatedSeconds=180;
 d.labels=structuredClone(labels);d.rebuild={placed:[1,2,3,4,5,6],fixed:true,rescanPhase:'complete'};
 d.rebuttal={selected:['v1','g2'],submitted:true,reason:'shape'};
 const original=verify(params),oldBackup=verify({...params,choice:'skip',labels:Object.fromEntries(Object.entries(labels).filter(([id])=>!['v1','v2','g2'].includes(id)))});
 d.model={features:params.features,threshold:params.threshold,conclusion:'原始草稿',result:phase==='complete'?original:null,challenge:{phase,features:params.features,threshold:params.threshold,answer:phase==='diagnose'?null:'missing',backup:oldBackup,restored:phase==='complete'?original:null}};
 d.lesson={step:4,id:'backupEvidence'};seed.save();
 const m=new StateMachine(store),c=m.data.model.challenge;
 assert.equal(c.design,'labels_only_v2');assert.equal(c.phase,phase);
 assert.equal(c.original.metrics.layers,6);assert.equal(c.backup.metrics.layers,6);
 assert.equal(c.backup.metrics.labelsCount,3);assert.equal(c.original.metrics.labelsCount,6);
 assert.deepEqual(m.data.rebuild,d.rebuild);assert.deepEqual(m.data.labels,d.labels);
 assert.equal(m.data.simulatedSeconds,180);assert.equal(m.data.model.conclusion,'原始草稿');
 assert.equal(m.data.trace.filter(e=>e.event==='data_trial_migrated').length,1);
 assert.equal(new StateMachine(store).data.trace.filter(e=>e.event==='data_trial_migrated').length,1);
}
console.log('PASS: old S4 comparison migrates to equal slice counts while preserving completed rescan, annotations and draft.');
