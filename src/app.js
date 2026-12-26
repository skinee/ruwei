import {cards} from './cards.js';
import {scanCue,labelCue,comparisonCue,labCue} from './consequences.js';
import {LAB_SIGNS} from './station-art.js';
import {reportCounts} from './mission.js';
import {processingMarkup,validationStatusMarkup} from './incident-ui.js';
import {ENDING_PAGES,endingProgress} from './ending-data.js';
import {endingMarkup,drawEndingArt,endingResourcesMarkup,freeMarkup} from './ending-ui.js';
import {gapPreview,rebuildMarkup} from './section-ui.js';
import {drawSectionPanels} from './section-art.js';
import {registrationReady,currentSection,sectionShiftKey,draftRegistration} from './section-data.js';
import {auditMarkup,ticketMarkup} from './inquiry-ui.js';
import {drawAuditModels} from './audit-art.js';
import {applyStyleTokens,style} from './style-tokens.js';
import {t} from './i18n.js';
import {OBJECTS,TYPES,FEATURES,AI_LABELS,STEPS,PEERS} from './content.js';
import {StateMachine,getLanguage,setLanguage} from './state-machine.js';
import {verify} from './verifier.js';
import {Exploration} from './exploration.js';
import {STATIONS,SPAWN,BOUNDS,stationFor,objectiveStation,objectPosition} from './world-map.js';
import {GameAudio,ECHO_TUNES,audioScene} from './audio.js';
import {STORY,BONUSES,readFun,saveFun} from './story.js';
import {NPCS,REGIONS,meetNPC,chooseTopic,visitRegion,npcById,readJourney,pendingFieldLesson} from './journey.js';
import {journeyMarkup,npcMarkup,fieldLessonMarkup} from './journey-ui.js';
import {guideArrival,WALK_VIEWS} from './camera-director.js';
import {mentorMarkup,chapterMarkup,atlasMarkup,portraitMarkup} from './narrative-ui.js';
import {chapterFor,ATLAS_POSITION,atlasState} from './narrative.js';
import {comicMarkup,openingFilmMarkup,filmCaption,guideComicMarkup,drawGuideComic,loadingMarkup,visitMarkup,openingGapMarkup,GUIDE_EXAMPLES,GUIDE_PRACTICE,GUIDE_PAGE_COUNT} from './opening-ui.js';
import {introMarkup,audioMarkup,bonusListMarkup,bonusMarkup,mascot} from './experience-ui.js';
import {activeHumanReviewCard,drawReviewPanels,followupMarkup,humanReviewCases} from './review-lab.js';
import {labSequenceMarkup,makeLabSequence} from './lab-sequence.js';
applyStyleTokens();
const $=id=>document.getElementById(id);
let lang=getLanguage(),modal='home',hintExtra=false,sceneMode='idle',storageProblem=false;
let taskOpen=false,nearby=null,exploredObject=null;
let guidePage=0,guideAnswers={},openingSlice=null,loadingEntry=null;
let processing=null,processingTimer=null,validationPulse=false;
let followupReturn=null;
let storyIndex=0,storyRecap=false,bonusId=null,audioReturn=null,npcId=null,npcTopic=null,fieldBeat='hello',previewStation=null;
let filmVideo=null,filmTimeout=null;
let playerName='';
let nameDraft='',editingName=false;
try{playerName=localStorage.getItem('ruwei.playerName')?.slice(0,16)??'';}catch{}
let echo={phase:"ready",index:0,tune:null},echoToken=0;
let mapExpanded=false,helpExpanded=false,catalogExpanded=false,hintExpanded=false;
const audio=new GameAudio(),fun=readFun();
let cameraView=WALK_VIEWS[0];
const journey=fun.journey??=readJourney();
const MISSION_KEYS=['missionStart','missionSurvey','missionGap','missionRebuild','missionAudit','missionEvidence','missionWall','missionTicket','missionExit'];
const tr=(key,params)=>t(lang,key,params);
const esc=v=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const txt=(key,params)=>esc(tr(key,params));
const machine=new StateMachine(undefined,()=>{storageProblem=true;});
const d=()=>machine.data;
let statusKey=null,statusParams={},toastTimer;
function toast(key,params={}){statusKey=key;statusParams=params;$('toast').textContent=tr(key,params);clearTimeout(toastTimer);toastTimer=setTimeout(()=>{$('toast').textContent='';statusKey=null;},3600);}
const button=(key,action,extra='',params)=>'<button type="button" data-act="'+action+'" '+extra+'>'+txt(key,params)+'</button>';
const primary=(key,action,params)=>button(key,action,'class="primary"',params);
const langButtons=()=>'<div class="language" role="group" aria-label="'+txt('language')+'"><button data-lang="zh" aria-pressed="'+(lang==='zh')+'">中</button><button data-lang="en" aria-pressed="'+(lang==='en')+'">EN</button></div>';
const field=(key,path,value,placeholder='',rows=3)=>'<label class="field"><span>'+txt(key)+'</span><textarea rows="'+rows+'" maxlength="1500" data-draft="'+path+'" placeholder="'+(placeholder?txt(placeholder):'')+'">'+esc(value)+'</textarea></label>';
const heading=(key,body)=>'<h1>'+txt(key)+'</h1><p class="task-intro">'+txt(body)+'</p>';
const next=(key='next')=>'<div class="task-footer">'+primary(key,'next')+'</div>';
const idName=id=>esc(id.toUpperCase());
const duration=seconds=>{const s=Math.max(0,Math.floor(seconds));return Math.floor(s/60)+' '+tr('minutes')+' '+String(s%60).padStart(2,'0')+' '+tr('seconds');};
function renderTop(){
  document.documentElement.lang=lang==='zh'?'zh-CN':'en';document.title=tr('brand')+' | Ruwei';
  document.querySelector('.brand span:last-child').innerHTML=txt('brand')+' <small>RUWEI</small>';
  $('language').setAttribute('aria-label',tr('language'));$('language').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lang===lang)));
  $('top-progress').innerHTML='<span class="top-stage">'+txt(STEPS[d().step])+'</span><span class="progress-track"><i style="width:'+d().completed.length/8*100+'%"></i></span><strong>'+d().completed.length+'/8</strong>';
  const opened=$('top-actions').querySelector('details')?.open??false;
  $('top-actions').innerHTML='<details class="hud-menu" '+(opened?'open':'')+'><summary aria-label="'+txt('hudMenu')+'"><span class="hud-menu-icon" aria-hidden="true"><i></i><i></i><i></i></span><span>'+txt('hudMenu')+'</span></summary><div class="hud-menu-panel"><h2>'+txt('hudMenuHeading')+'</h2><span class="time" id="clock">'+txt('active')+' · '+esc(duration(d().activeSeconds))+'</span>'+button('pause','pause','class="quiet" '+(d().step===0||d().step===8?'disabled':''))+(d().step===8?button('freeReceipt','receiptOpen','class="quiet"')+button('endingReview','endingReview','class="quiet"'):'')+button('journeyJournal','journeyLog','class="quiet"')+button('bonusJournal','bonusLog','class="quiet"')+button('soundSettings','soundSettings','class="quiet"')+button(sceneMode==='3d'?'use2d':'retry3d',sceneMode==='3d'?'2d':'retry','class="quiet"')+button('export','export','class="quiet"')+(d().step>0?button('nameEdit','nameEdit','class="quiet"'):'')+button('restart','restart','class="quiet hud-danger"')+'<small class="build-id">RW 1.5 · 2026.12.21-G</small></div></details>';
  $('steps').innerHTML='<div class="steps-title">'+txt('summary')+'</div>'+STEPS.slice(0,8).map((s,i)=>'<div class="step '+(d().completed.includes('S'+i)?'done':d().step===i?'active':'')+'"><span class="step-number">'+(d().completed.includes('S'+i)?'✓':String(i+1).padStart(2,'0'))+'</span><span><strong>'+txt(s)+'</strong><small>'+txt(d().completed.includes('S'+i)?'completed':d().step===i?'current':'pending')+'</small></span></div>').join('');

}
function renderScene(){
  mapExpanded=$('map-hud').querySelector('details')?.open??mapExpanded;
  helpExpanded=$('control-guide').querySelector('details')?.open??helpExpanded;
  catalogExpanded=$('object-controls').querySelector('details')?.open??catalogExpanded;
  hintExpanded=$('npc').querySelector('details')?.open??hintExpanded;
  $('app').classList.toggle('game-3d',sceneMode==='3d');
  $('app').classList.toggle('game-2d',sceneMode!=='3d');
  $('scene-header').innerHTML='<div><h2>'+txt('gameTitle')+'</h2><p>'+txt('sceneTitle')+'</p></div><div class="mode"><span class="mode-dot"></span>'+txt(sceneMode==='3d'?'mode3d':'fallback')+' '+button(sceneMode==='3d'?'use2d':'retry3d',sceneMode==='3d'?'2d':'retry','class="quiet"')+'</div>';
  $('object-controls').innerHTML='<span>'+txt('inspect')+'</span><div class="object-list">'+OBJECTS.map(o=>'<button type="button" data-act="select:'+o.id+'" aria-pressed="'+(d().selected===o.id)+'" class="object-button">'+idName(o.id)+(d().labels[o.id]?' '+(d().labels[o.id].correct?'✓':'×'):'')+'</button>').join('')+'</div>';
  $('npc').innerHTML='<div class="npc-icon" aria-hidden="true">✧</div><div><strong>'+txt('npc')+'</strong><p>'+txt('hint'+d().step)+(hintExtra?' '+txt('hintExtra'):'')+'</p></div>'+button('hint','hint','class="quiet"');
  $('npc').querySelector('.npc-icon').outerHTML=mascot('npc-mascot');
  if(sceneMode==='3d'){
    $('object-controls').innerHTML='<details '+(catalogExpanded?'open':'')+'><summary>'+txt('hudCatalog')+' '+Object.keys(d().labels).length+'/6</summary>'+$('object-controls').querySelector('.object-list').outerHTML+'</details>';
    $('npc').innerHTML='<details '+(hintExpanded?'open':'')+'><summary>'+txt('hudHint')+'</summary><p>'+txt('hint'+d().step)+(hintExtra?' '+txt('hintExtra'):'')+'</p>'+button('hint','hint','class="quiet"')+'</details>';
  }
  $('scene-shell').setAttribute('aria-label',tr('sceneTitle'));
  const nextCamera={stroll:'cameraFollow',follow:'cameraOverview',overview:'cameraStroll'};
  $('control-guide').innerHTML='<details '+(helpExpanded?'open':'')+'><summary>'+txt('hudControls')+'</summary><p>'+txt('gameControls')+'</p><p>'+txt('accessibleTravel')+'</p>'+button(nextCamera[cameraView],'cameraToggle','class="quiet"')+button('use2d','2d','class="quiet"')+'</details>';
  if(sceneMode==='3d')for(const detail of $('utility-dock').querySelectorAll('details')){
    const pop=document.createElement('div');pop.className='hud-popover';
    for(const child of [...detail.children].slice(1))pop.append(child);
    detail.append(pop);
  }
  renderMission();
  renderMap();
  renderNearby();
  diorama.setFun(fun);diorama.playerName=playerName||tr('defaultExplorer');diorama.update(d(),tr);setTaskVisibility();
}
function renderMission(){
  const progress=atlasState(d());
  const atlas=d().step>0?button('labAtlasProgress','atlasTravel','class="quiet atlas-progress"',{labels:progress.labelCount,layers:progress.layerCount}):'';
  const lesson=pendingFieldLesson(d());
  if(lesson){
    $('mission-hud').innerHTML='<div class="mission-caption">'+txt('currentMission')+'</div>'+fieldVisitPrompt(lesson)+atlas;
    return;
  }
  if(d().step===8){
    $('mission-hud').innerHTML='<div class="mission-caption"><span class="mission-gem" aria-hidden="true">✓</span><span>'+txt('freeFinished')+'</span></div><h2>'+txt('freeTitle')+'</h2><p>'+txt('freeBody')+'</p><p class="free-counter">'+txt('freeDiscoveries',{n:fun.found.length})+'</p><div class="mission-actions">'+button('bonusJournal','bonusLog','class="hud-go"')+button('followupOpen','openFollowup','class="quiet"')+button('freeReceipt','receiptOpen','class="quiet"')+'</div>'+atlas;
    return;
  }
  const s=objectiveStation(d());
  const markingGap=d().step===3&&d().rebuild.rescanPhase==='required'&&d().course&&!d().course.gapMarked;
  const mission=markingGap?'gapMark':d().step===3&&s.id==='gap'?'returnScannerMission':MISSION_KEYS[d().step];
  $('mission-hud').innerHTML='<div class="mission-caption"><span class="mission-gem" aria-hidden="true">◆</span><span>'+txt('reportTitle')+'</span></div><h2>'+txt(s.name)+'</h2><p>'+txt(mission)+'</p><div class="mission-actions">'+button(sceneMode==='3d'?'hudGo':'openMission','objective','class="hud-go"')+(sceneMode==='3d'&&d().step===1?button('hudNext','nextObject','class="quiet hud-next"')+button('directSpecimen','directSpecimen','class="quiet hud-next"'):'')+'</div>'+atlas;

}
function renderMap(){
  const current=objectiveStation(d()),pos=diorama.position??d().position??SPAWN;
  const mentor=pendingFieldLesson(d())?.npc;
  const pct=(n,max)=>(n+max)/(2*max)*100;
  $('map-hud').innerHTML='<div class="map-caption">'+txt('map')+' <span>N ↑</span></div><div class="mini-map">'+STATIONS.filter(s=>s.stage!==8).map(s=>'<button type="button" class="map-dot '+(!mentor&&d().step!==8&&(s.id===current.id||current.id==='exit'&&s.id==='arrival')?'target':'')+'" style="left:'+pct(s.x,BOUNDS.x)+'%;top:'+pct(s.z,BOUNDS.z)+'%" data-act="station:'+s.id+'" aria-label="'+txt(s.name)+'">'+s.icon+'</button>').join('')+OBJECTS.map(o=>{const p=objectPosition(o);return '<span class="map-specimen '+(d().labels[o.id]?'observed':'')+'" style="left:'+pct(p.x,BOUNDS.x)+'%;top:'+pct(p.z,BOUNDS.z)+'%"></span>';}).join('')+NPCS.map(n=>'<button type="button" class="map-dot npc-dot'+(mentor===n.id?' target':'')+'" style="left:'+pct(n.x,BOUNDS.x)+'%;top:'+pct(n.z,BOUNDS.z)+'%" data-act="npcTravel:'+n.id+'" aria-label="'+txt(n.name)+'">◇</button>').join('')+(d().step===8?BONUSES.filter(b=>fun.found.includes(b.id)).map(b=>'<button type="button" class="map-dot bonus-dot" style="left:'+pct(b.x,BOUNDS.x)+'%;top:'+pct(b.z,BOUNDS.z)+'%" data-act="bonusTravel:'+b.id+'" aria-label="'+txt(b.name)+'">'+b.icon+'</button>').join(''):'')+'<i id="map-player" style="left:'+pct(pos.x,BOUNDS.x)+'%;top:'+pct(pos.z,BOUNDS.z)+'%"></i></div><div class="map-footer"><span>● '+txt('explorer')+'</span> <span>◆ '+txt(d().step===8?'freeFinished':'currentMission')+'</span></div>';
  $('map-hud').innerHTML='<details '+(mapExpanded?'open':'')+'><summary>'+txt('hudMap')+'</summary>'+$('map-hud').innerHTML+button('journeyJournal','journeyLog','class="quiet map-journey"')+'</details>';
}
function renderNearby(){
  const message=nearby?(nearby.kind==='object'?tr('objectNearby',{id:nearby.id.toUpperCase()}):nearby.kind==='npc'?tr('journeyTalk',{name:tr(npcById(nearby.id)?.name??'npcGuide')}):nearby.kind==='bonus'?tr('bonusNearby',{name:tr((BONUSES.find(b=>b.id===nearby.id)??BONUSES[0]).name)}):tr('nearby',{name:tr((STATIONS.find(s=>s.id===nearby.id)??STATIONS[0]).name)})):'';
  $('interaction-hud').innerHTML=sceneMode==='3d'&&nearby&&!taskOpen&&!modal?'<button type="button" data-act="interact" class="interaction-pill" aria-label="'+esc(message)+'"><kbd aria-hidden="true">E</kbd><span>'+esc(message)+'</span></button>':'';

}
function setTaskVisibility(){
  audio.setScene(audioScene(d().step,modal,taskOpen||sceneMode==='2d'&&d().step>=1&&d().step<=7&&!modal));
  const visible=sceneMode!=='3d'||taskOpen&&modal!=='processing';
  $('task').hidden=!visible;$('app').classList.toggle('task-open',visible);
  const opening=sceneMode==='3d'&&['introVisit','introLesson'].includes(modal);
  const speaking=sceneMode==='3d'&&['npcTalk','fieldLesson'].includes(modal);
  diorama.cinematic=modal==='openingFilm';
  $('app').classList.toggle('opening-visit',opening);
  diorama.setBlocked(!!modal||visible);diorama.setInspecting(sceneMode==='3d'&&taskOpen&&!modal&&!pendingFieldLesson(d()));diorama.setConversation(opening?'guide':speaking?npcId:null,npcTopic,opening);diorama.setStoryFocus(sceneMode==='3d'&&['chapter','atlasView','atlasDelivery'].includes(modal));diorama.setBonusFocus(sceneMode==='3d'&&modal==='bonus'?bonusId:null);renderNearby();
}
function turnCard(id){
  audio.effect('page');d().lesson={step:d().step,id};renderTask();machine.save();
  const task=$('task');
  if(id.startsWith('humanReview'))task.querySelector('.human-review-sample')?.classList.add('is-entering');
  task.scrollTop=0;task.focus({preventScroll:true});
}
function openTask(){taskOpen=true;renderTask();setTaskVisibility();$('task').scrollTop=0;$('task').focus();}
function closeTask(){taskOpen=false;if(d().step===8&&sceneMode!=='3d')renderTask();setTaskVisibility();document.querySelector('[data-act="objective"]')?.focus();}
function navigate(fn){taskOpen=false;setTaskVisibility();fn();}
function stationInteraction(id){
  const current=objectiveStation(d()),station=STATIONS.find(s=>s.id===id);
  if(station){machine.discover(id);machine.position(diorama.position);}
  if(id===current.id&&pendingFieldLesson(d())){act('objective');return;}
  if(d().step===3&&id==='gap'&&['required','scanner'].includes(d().rebuild.rescanPhase)){
    if(d().rebuild.rescanPhase==='scanner'||machine.arriveScanner())d().lesson={step:3,id:'scanner'};
    openTask();return;
  }
  if(d().step===3&&id==='rebuild'&&d().rebuild.rescanPhase==='return'){machine.arriveRebuild();d().lesson={step:3,id:'align'};openTask();return;}
  if(id!==current.id&&!(id==='arrival'&&current.id==='exit')){previewStation=station;modal='stationPreview';taskOpen=false;renderModal();setTaskVisibility();focusModal();return;}
  audio.effect(d().step===1?'inspect':'interact');
  if(d().step===1){toast('discover',{name:tr(current.name)});if(Object.keys(d().labels).length===6){openTask();return;}navigate(()=>diorama.goObject(OBJECTS.find(o=>!d().labels[o.id]).id));return;}
  openTask();
}
function fieldVisitPrompt(lesson){
  return '<h2>'+txt('fieldLessonVisit',{name:tr(npcById(lesson.npc).name)})+'</h2><p>'+txt(lesson.id+'Title')+'</p><div class="mission-actions">'+button('fieldLessonTravel','objective','class="primary hud-go"')+'</div>';
}
function renderTask(){
  if(d().step===8&&sceneMode!=='3d'&&!taskOpen){$('task').innerHTML=freeMarkup(tr,button,fun);return;}
  const s=d(),selected=OBJECTS.find(o=>o.id===s.selected)??OBJECTS[0];
  const wasHelp=$('task').querySelector('.task-help')?.open??false;
  const reviewOpen=$('task').querySelector('.audit-review')?.open??false;
  const inquiryUI={tr,heading,field,button,primary,next};
  $('task').classList.toggle('inquiry-task',s.step===4||s.step===7);
  $('task').classList.toggle('section-task',s.step===2||s.step===3);
  let html='<div class="task-window-head">'+(sceneMode==='3d'?'<span class="task-kicker">'+s.completed.length+'/8</span>'+button('returnExplore','closeTask','class="quiet close-task"'):'<div class="task-kicker">S'+s.step+' <span>'+txt(STEPS[s.step])+'</span></div>')+'</div>';
  const lesson=pendingFieldLesson(s);
  if(lesson){$('task').innerHTML=html+fieldVisitPrompt(lesson);return;}
  if(s.step>=1&&s.step<=7){
    const deck=cards(s,inquiryUI,s.lesson?.step===s.step?s.lesson.id:null);
    s.lesson={step:s.step,id:deck.id};
    const labHelp=sceneMode==='3d'&&taskOpen&&s.step>=5&&!s.course?'<p class="world-instruction">'+txt(['labUseTray','labUseRadio','labUseLever'][s.step-5])+'</p>':'';
    $('task').innerHTML=html+labHelp+deck.html;
    if([2,3,5,7].includes(s.step))drawSectionPanels($('task'));
    if(s.step===7)drawEndingArt($('task'),s);
    if([1,4,5].includes(s.step))drawAuditPreviews();
    if(s.step===4&&deck.id.startsWith('humanReview'))drawReviewPanels($('task'));
    try{diorama.syncWorkbench();}catch(error){console.warn('Optional instrument display unavailable',error);}
    return;
  }
  switch(s.step){
    case 0:html+=heading('introTitle','introBody')+primary('start','start');break;
    case 8:html+='<section class="mission-report">'+heading('reportDeliver','reportLimit')+(s.model.result?'<p>'+txt('reportResult',reportCounts(s))+'</p>':'')+'</section>';html+=atlasMarkup(s,tr)+endingResourcesMarkup(tr);html+='<div class="receipt-mark">✓</div><dl class="receipt"><dt>'+txt('ref')+'</dt><dd>'+esc(s.studentRef)+'</dd><dt>'+txt('active')+'</dt><dd>'+esc(duration(s.activeSeconds))+'</dd><dt>'+txt('simulationTime')+'</dt><dd>'+s.simulatedSeconds+' '+txt('seconds')+'</dd></dl>'+primary('export','export')+button('endingExplore','freeExplore','class="quiet"')+button('endingReview','endingReview','class="quiet"');break;
  }
  html+='<p class="save-note">'+txt(storageProblem?'storageError':'saved')+'</p>';
  $('task').innerHTML=html;
  if(s.step===2||s.step===3)drawSectionPanels($('task'));
  if(s.step===4&&(!s.rebuttal.submitted||reviewOpen))drawAuditPreviews();
}
function drawAuditPreviews(){try{drawAuditModels($('task'),sceneMode==='3d'?globalThis.THREE:null);}catch(error){console.warn('Specimen preview unavailable',error);}}
function renderModal(){
  audio.setScene(audioScene(d().step,modal,taskOpen||sceneMode==='2d'&&d().step>=1&&d().step<=7&&!modal));
  const el=$('modal');el.hidden=!modal;el.classList.toggle('consequence-world',sceneMode==='3d'&&modal==='processing');el.classList.toggle('bonus-world-dialog',sceneMode==='3d'&&modal==='bonus');el.classList.toggle('in-world-dialog',['npcTalk','fieldLesson','chapter','introVisit'].includes(modal)&&sceneMode==='3d');$('app').inert=!!modal;$('topbar').inert=!!modal;
  el.classList.toggle('field-world',sceneMode==='3d'&&['handoff','atlasView','atlasDelivery'].includes(modal));
  if(!modal){el.innerHTML='';return;}
  if(modal==='home'){
    el.innerHTML=introMarkup({tr,langButtons,button,primary,hasSaved:machine.hasSaved&&d().step>0,audio});
  }else if(modal==='nameExplorer'){
    el.innerHTML='<section class="intro-card compact" role="dialog" aria-modal="true" aria-labelledby="name-title">'+langButtons()+'<h1 id="name-title">'+txt('nameExplorer')+'</h1><form id="name-form"><label class="field"><span>'+txt('nameHint')+'</span><input id="explorer-name" maxlength="16" autocomplete="off" value="'+esc(nameDraft)+'"></label><div class="modal-actions"><button type="submit" class="primary">'+txt(editingName?'nameSave':'nameReady')+'</button>'+button('nameDefault','nameDefault','class="quiet"')+(editingName?button('cancel','nameCancel','class="quiet"'):'')+'</div></form></section>';
  }else if(modal==='handoff'){
    const atWorkbench=d().course?.revision===2;
    el.innerHTML='<section class="intro-card radio-call" role="dialog" aria-modal="true" aria-labelledby="handoff-title"><div class="journey-top">'+langButtons()+'</div><div class="radio-speaker">'+portraitMarkup('forge','talk')+'<div><div class="radio-signal" aria-hidden="true"><i></i><i></i><i></i></div><h1 id="handoff-title">'+txt('forgeCall')+'</h1><p>'+txt(atWorkbench?'alignCall':d().choice==='rescan'?'forgeCallAcquired':'forgeCallGap',{name:playerName||tr('explorer')})+'</p></div></div><div class="modal-actions">'+primary(atWorkbench?'alignGo':'fieldLessonTravel','handoffGo')+'</div></section>';
  }else if(modal==='atlasView'){
    el.innerHTML='<section class="intro-card" role="dialog" aria-modal="true" aria-labelledby="atlas-view-title">'+langButtons()+'<h1 id="atlas-view-title">'+txt('atlasTitle')+'</h1><p>'+txt('atlasHologramHelp')+'</p>'+atlasMarkup(d(),tr)+primary('returnExplore','atlasClose')+'</section>';
  }else if(modal==='atlasDelivery'){
    el.innerHTML='<section class="intro-card atlas-delivery" role="dialog" aria-modal="true" aria-labelledby="delivery-title"><h1 id="delivery-title">'+txt('reportDeliver')+'</h1><p>'+txt('reportResult',reportCounts(d()))+'</p><div class="modal-actions">'+button('followupOpen','openFollowup','class="quiet"')+primary('labReadEnding','labEnding')+'</div></section>';
  }else if(modal==='openingFilm'){
    renderOpeningFilm(el);
  }else if(modal==='story'){
    el.innerHTML=comicMarkup({index:storyIndex,recap:storyRecap,tr,langButtons,button,primary});
  }else if(modal==='ending'){
    el.innerHTML=endingMarkup({data:d(),page:endingProgress(d()).page,tr,langButtons,button,primary});
    if(d().mission?.publish==='submitMap'&&endingProgress(d()).page===0){
      el.querySelector('.ending-act-track')?.insertAdjacentHTML?.('beforebegin','<div class="mission-report"><strong>'+txt('reportDeliver')+'</strong>'+(d().model.result?'<p>'+txt('reportResult',reportCounts(d()))+'</p>':'')+'</div>');
    }
    drawEndingArt(el,d());
  }else if(modal==='followup'){
    el.innerHTML=followupMarkup(d(),{tr,button,primary,langButtons});
    drawReviewPanels(el);
  }else if(modal==='launchLoading'){
    el.innerHTML=loadingMarkup({tr,langButtons});
  }else if(modal==='introVisit'){
    el.innerHTML=visitMarkup({tr,langButtons,button,primary,is3d:sceneMode==='3d'});
  }else if(modal==='openingGap'){
    el.innerHTML=openingGapMarkup({tr,langButtons,button,primary,selected:openingSlice});
    drawSectionPanels(el);
  }else if(modal==='introLesson'){
    el.innerHTML=guideComicMarkup({page:guidePage,answers:guideAnswers,tr,button,primary,langButtons,is3d:sceneMode==='3d'});
    drawGuideComic(el);
  }else if(modal==='processing'){
    el.innerHTML=processing.sequence?labSequenceMarkup(processing.sequence,{tr,langButtons,button}):processingMarkup({kind:processing.kind,cue:processing.cue,tr,langButtons,button});
    drawSectionPanels(el);drawAuditModels(el,null);
  }else if(modal==='audio'){
    el.innerHTML=audioMarkup({tr,button,audio});
  }else if(modal==='bonusLog'){
    el.innerHTML=bonusListMarkup({tr,button,fun,langButtons});
  }else if(modal==='bonus'){
    el.innerHTML=bonusMarkup({id:bonusId,tr,button,fun,echo,langButtons});
  }else if(modal==='journey'){
    el.innerHTML=journeyMarkup({tr,button,j:journey,langButtons});
  }else if(modal==='npcTalk'){
    el.innerHTML=npcMarkup({id:npcId,topic:npcTopic,j:journey,tr,button,langButtons,step:d().step});
  }else if(modal==='fieldLesson'){
    const lesson=pendingFieldLesson(d());
    el.innerHTML=fieldLessonMarkup({lesson,beat:fieldBeat,answer:d().fieldLessons[lesson.id]?.answer,tr,button,primary,langButtons});
  }else if(modal==='chapter'){
    el.innerHTML=chapterMarkup({data:d(),tr,button,langButtons});
  }else if(modal==='stationPreview'){
    el.innerHTML='<section class="intro-card compact" role="dialog" aria-modal="true">'+langButtons()+'<h1>'+txt(previewStation?.name??'stationArrival')+'</h1><p>'+txt(LAB_SIGNS[previewStation?.id]??(previewStation?.stage<d().step?'journeyStationVisited':'journeyStationPreview'))+'</p><div class="modal-actions">'+primary('journeyClose','closeJourney')+(d().step===8?'':button('journeyStationReturn','backObjective','class="quiet"'))+'</div></section>';
  }else if(modal==='pause'){
    el.innerHTML='<section class="intro-card compact" role="dialog" aria-modal="true"><div class="intro-top">'+langButtons()+'</div><h1>'+txt('paused')+'</h1><p>'+txt('pausedText')+'</p><div class="modal-actions">'+primary('resume','resume')+button('export','export')+'</div></section>';
  }else{
    el.innerHTML='<section class="intro-card compact" role="dialog" aria-modal="true"><h1>'+txt('restart')+'</h1><p>'+txt('restartConfirm')+'</p><div class="modal-actions">'+primary('restart','confirmRestart')+button('cancel','cancelRestart')+'</div></section>';
  }
}
function render(){if(!modal)renderModal();renderTop();renderScene();renderTask();if(modal)renderModal();if(statusKey)$('toast').textContent=tr(statusKey,statusParams);}
function focusKey(el){if(!el)return null;for(const key of ['act','audit','feature','draft','object','layer','threshold'])if(el.hasAttribute('data-'+key))return ['data-'+key,el.getAttribute('data-'+key)];return null;}
function restoreFocus(root,key){if(!key)return;const found=[...root.querySelectorAll('['+key[0]+']')].find(el=>el.getAttribute(key[0])===key[1]);found?.focus({preventScroll:true});}
function renderTaskKeep(){const top=$('task').scrollTop;const key=$('task').contains(document.activeElement)?focusKey(document.activeElement):null;renderTask();$('task').scrollTop=top;restoreFocus($('task'),key);}
function select(id){if(d().step===1)d().lesson=null;const key=focusKey(document.activeElement);machine.select(id);exploredObject=id;diorama.feedback('inspect',id);audio.effect('inspect');if(sceneMode==='3d'){machine.position(diorama.position);if(d().step===1){taskOpen=true;render();$('task').focus();}else{renderScene();const lab=d().labels[id];toast(lab?.correct?'correct':'inspectFree');}}else{renderScene();if(d().step===1)renderTaskKeep();}restoreFocus($('object-controls'),key);restoreFocus($('fallback'),key);}
function fix(n){
  if(n===3&&d().step===3&&d().rebuild.misaligned&&!registrationReady(d(),3)){toast('sectionNeed');return;}
  if(machine.fix(n)){
    renderScene();renderTaskKeep();
    playLabShot('repair',1450);
    diorama.animate('repair');audio.effect('repair');
  }
}
function playLabShot(event,duration=1700){if(sceneMode==='3d')diorama.showConsequence?.(labCue(event),duration);}
function exportJSON(){machine.save();const blob=new Blob([JSON.stringify(machine.export(),null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='ruwei-'+d().studentRef+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function focusModal(){ ($('modal').querySelector('.primary')??$('modal').querySelector('button[data-act]'))?.focus(); }
function syncFilmCaption(){
  const caption=$('film-caption'),line=tr(filmCaption(filmVideo?.currentTime??0));
  if(caption&&caption.textContent!==line)caption.textContent=line;
}
function renderOpeningFilm(el){
  if(!filmVideo){
    el.innerHTML=openingFilmMarkup();
    filmVideo=el.querySelector('video');
    const video=filmVideo;
    video.muted=!audio.enabled;
    video.volume=audio.volume;
    video.addEventListener('timeupdate',syncFilmCaption);
    video.addEventListener('ended',()=>{if(filmVideo===video)act('filmEnd');},{once:true});
    video.addEventListener('playing',()=>{if(filmVideo===video)clearTimeout(filmTimeout);},{once:true});
    video.addEventListener('error',()=>{if(filmVideo===video)act('filmEnd');},{once:true});
  }
  $('film-title').textContent=tr('filmTitle');
  $('film-language').innerHTML=langButtons();
  $('film-actions').innerHTML=button('filmComic','filmComic','class="quiet"')+button('filmSkip','filmEnd','class="quiet"');
  syncFilmCaption();
}
function startOpeningFilm(){
  modal='openingFilm';
  audio.suspend();renderModal();setTaskVisibility();focusModal();
  preloadScene();
  const video=filmVideo;
  filmTimeout=setTimeout(()=>act('filmEnd'),6500);
  video.play().catch(()=>{if(filmVideo===video)act('filmEnd');});
}
function closeFilm(){
  clearTimeout(filmTimeout);
  const video=filmVideo;filmVideo=null;video?.pause();
}
function beginStory(recap=false){
  storyRecap=recap;storyIndex=0;modal='story';
  audio.unlock();audio.effect('story');renderModal();setTaskVisibility();focusModal();
}
function openNameEntry(edit=false){
  editingName=edit;nameDraft=playerName;
  modal='nameExplorer';
  renderModal();setTaskVisibility();$('explorer-name')?.focus();
}
function saveName(value){
  playerName=value.trim().slice(0,16);
  if(!playerName){$('explorer-name')?.focus();return;}
  try{localStorage.setItem('ruwei.playerName',playerName);}catch{}
  if(editingName){modal=null;render();}
  else beginStory();
}
function finishOpening(){
  if(sceneMode==='3d'||sceneMode==='2d')arriveAtGuide();else loadEntry('visit');
}
function preloadScene(){
  if(sceneMode==='3d'||sceneMode==='loading')return;
  sceneMode='loading';
  // Let the current opening screen paint before requesting or building the 3D world.
  requestAnimationFrame(()=>requestAnimationFrame(()=>diorama.load()));
}
function loadEntry(entry){
  if(modal==='launchLoading')return;
  audio.unlock();
  loadingEntry=entry;modal='launchLoading';renderModal();setTaskVisibility();
  $('modal').querySelector('#launch-title')?.focus();
  preloadScene();
}
function arriveAtGuide(){
  guidePage=0;guideAnswers={};openingSlice=null;npcTopic=null;modal='introVisit';taskOpen=false;
  diorama.setPosition(guideArrival(npcById('guide')));
  audio.effect('interact');renderModal();setTaskVisibility();focusModal();
}
function guidePageReady(){
  const id=GUIDE_PRACTICE[guidePage-GUIDE_EXAMPLES.length];
  return guidePage<GUIDE_EXAMPLES.length||guideAnswers[id]===OBJECTS.find(o=>o.id===id)?.type;
}
function showGuidePage(){
  renderModal();setTaskVisibility();
  $('modal').querySelector('#guide-comic-title')?.focus();
}
function finishBriefing(){
  machine.start({fieldLessons:true,course:true});machine.record('opening_briefing',{route:'guided',slice:openingSlice,mode:sceneMode});meetNPC(journey,'guide');saveFun(fun);exploreRegion('core');
  modal=null;hintExtra=false;taskOpen=false;exploredObject=null;
  // Release the overlay and inert controls before attempting any GPU work.
  renderModal();
  try{
    machine.position(diorama.position);
    render();
    if(sceneMode==='3d')navigate(()=>diorama.goObject('v1',{guided:true}));
    else{exploredObject='v1';openTask();}
  }catch(error){
    console.warn('Opening transition recovered in 2D',error);
    diorama.recover3D(error);
    exploredObject='v1';taskOpen=true;render();openTask();toast('runtimeFallback');
  }
  audio.effect('success');
}
function bonusInteraction(id){
  if(!BONUSES.some(b=>b.id===id))return;
  bonusId=id;if(!fun.found.includes(id)){fun.found.push(id);saveFun(fun);audio.effect('discover');}else audio.effect('interact');
  modal='bonus';diorama.setFun(fun);renderScene();renderModal();focusModal();
}
function npcInteraction(id){
  if(!meetNPC(journey,id))return;
  saveFun(fun);npcId=id;npcTopic=null;
  const lesson=pendingFieldLesson(d());
  modal=lesson?.npc===id?'fieldLesson':'npcTalk';
  if(modal==='fieldLesson'){
    fieldBeat=lesson.id==='testModel'||d().fieldLessons[lesson.id]?.answer?'task':'hello';
    if(sceneMode==='3d')machine.position(diorama.position);
  }
  taskOpen=false;audio.effect('interact');renderModal();setTaskVisibility();focusModal();
}
function exploreRegion(id){if(visitRegion(journey,id)){saveFun(fun);if(id!=='core')toast('journeyRegionFound',{name:tr(REGIONS.find(r=>r.id===id).name)});}}
function closeJourney(){modal=null;render();$('top-actions').querySelector('summary')?.focus();}
function closeBonus(){echoToken++;echo={phase:'ready',index:0,tune:null};modal=null;render();$('top-actions').querySelector('summary')?.focus();}
let lastModal='home';
function lightKey(i){const key=$('modal').querySelector('[data-act="chime:'+i+'"]');key?.classList.add('played');setTimeout(()=>key?.classList.remove('played'),340);}
function playChime(i){
  if(!Number.isInteger(i)||i<0||i>7)return;
  audio.chime(i);diorama.art?.playKey?.(i);lightKey(i);
  if(echo.phase!=='play')return;
  if(i!==echo.tune[echo.index]){echo.phase='retry';echo.index=0;}
  else if(++echo.index===echo.tune.length){echo.phase='success';fun.echoLevel=Math.min(3,(fun.echoLevel||0)+1);saveFun(fun);audio.effect('success');}
  renderModal();lightKey(i);$('modal').querySelector('[data-act="chime:'+i+'"]')?.focus();
}
async function startEcho(){
  const token=++echoToken;
  echo={phase:'listen',index:0,tune:ECHO_TUNES[Math.min(fun.echoLevel||0,2)]};
  renderModal();
  for(const i of echo.tune){
    if(token!==echoToken||modal!=='bonus'||bonusId!=='chime')return;
    audio.chime(i);diorama.art?.playKey?.(i);lightKey(i);await new Promise(resolve=>setTimeout(resolve,650));
  }
  if(token!==echoToken||modal!=='bonus'||bonusId!=='chime')return;
  echo.phase='play';renderModal();$('modal').querySelector('[data-act="chime:0"]')?.focus();
}
function startProcessing(kind,callback,cue){
  if(processing||modal)return;
  audio.effect(cue.type==='acquire'?'scan':cue.type==='label'?'success':'tap');
  const duration=2800;
  const pending=processing={kind,callback,cue};modal='processing';renderModal();
  processingTimer=setTimeout(()=>{if(processing===pending)finishProcessing();},duration);
  setTaskVisibility();
  if(sceneMode==='3d'){
    diorama.showConsequence?.(cue,duration);
    try{diorama.feedback(cue.effect,cue.target);}catch(error){console.warn('Consequence effect unavailable',error);}
  }
  focusModal();
}
function startLabSequence(kind,callback,values){
  if(processing||modal)return;
  const sequence=makeLabSequence(kind,values);
  sequence.paused=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches??false;
  processing={sequence,callback};modal='processing';
  audio.effect(sequence.effect);
  showLabBeat();
  setTaskVisibility();
  if(sceneMode==='3d'&&sequence.cue.effect){
    try{diorama.feedback(sequence.cue.effect,sequence.cue.target);}
    catch(error){console.warn('Lab sequence effect unavailable',error);}
  }
}
function showLabBeat(){
  const pending=processing,sequence=pending?.sequence;
  if(!sequence)return;
  clearTimeout(processingTimer);
  renderModal();focusModal();
  const {index,frames,paused}=sequence;
  const last=index===frames.length-1;
  if(sceneMode==='3d'){
    const duration=paused||last?Infinity:frames[index].ms;
    diorama.showConsequence?.({...sequence.cue,caption:null},duration);
  }
  if(!paused&&!last){
    processingTimer=setTimeout(()=>{
      if(processing===pending&&sequence.index===index&&!sequence.paused){
        sequence.index++;showLabBeat();
      }
    },frames[index].ms);
  }
}
function finishProcessing(){
  if(modal!=='processing'||!processing)return;
  const sequence=processing.sequence;
  if(sequence&&sequence.index<sequence.frames.length-1){sequence.index=sequence.frames.length-1;showLabBeat();return;}
  const step=d().step;
  const {callback}=processing;processing=null;clearTimeout(processingTimer);modal=null;
  diorama.showConsequence?.(null);
  // Release the overlay before scene work, just as in the opening hotfix.
  renderModal();
  try{callback();}catch(error){
    if(sceneMode==='3d'){diorama.recover3D(error);taskOpen=true;render();toast('runtimeFallback');}
    else throw error;
  }finally{setTaskVisibility();}
  if(sequence&&d().step===step&&!modal&&(taskOpen||sceneMode!=='3d')){
    ($('task').querySelector('.lesson footer .primary')??$('task')).focus();
  }
}
function advanceStage(){
  const needsForge=d().step===2;
  const previous=objectiveStation(d()).id;
  if(machine.advance()){
    if(d().step>=2&&d().step<=4&&!d().fieldLessons){d().fieldLessons={};machine.save();}
    diorama.feedback('complete',previous);audio.effect('success');hintExtra=false;taskOpen=false;exploredObject=null;
    if(needsForge&&(d().course?.revision===2||pendingFieldLesson(d())?.npc==='forge')){
      modal='handoff';
      if(sceneMode==='3d'){
        playLabShot('handoff',2200);
        if(diorama.player)diorama.explorer?.rig.rotation.set(0,-.65,0);
        diorama.explorer?.react('radio',performance.now());
      }
      audio.effect('interact');
    }
    else if(d().step===8){modal=sceneMode==='3d'?'atlasDelivery':'ending';playLabShot('publish',3700);}
    else if(!pendingFieldLesson(d())&&chapterFor(d())&&!(d().course?.revision===2&&[4,5].includes(d().step)))modal='chapter';
    render();$('task').scrollTop=0;
    if(modal){focusModal();return;}
    if(sceneMode==='3d')document.querySelector('[data-act="objective"]')?.focus();else $('task').focus();
  }else toast('required');
}
function focusTrial(anchor){
  const panel=$('task'),el=$(anchor);if(!el)return;
  // Scroll just the task panel, not the fixed game viewport (Safari/Chrome).
  if(el.getBoundingClientRect&&panel.getBoundingClientRect){
    panel.scrollTop+=el.getBoundingClientRect().top-panel.getBoundingClientRect().top-12;
  }
  el.setAttribute('tabindex','-1');el.focus?.({preventScroll:true});
}
function trialAnchor(){const c=d().model.challenge;return ['diagnose','restore'].includes(c?.phase)?'incident-active':d().model.result?'model-results':'validation-guide';}
function showTrial(anchor=trialAnchor()){
  // The result is already committed. Make the task usable before touching the 3D view.
  taskOpen=true;const panel=$('task');panel.hidden=false;$('app').classList.add('task-open');
  const phase=d().model.challenge?.phase;
  turnCard(phase==='restore'?'restore':phase==='diagnose'?(d().model.challenge.answer?'diagnose':'ownBaseline'):anchor==='incident-comparison'?'compare':'result');
  try{
    diorama.setBlocked(true);diorama.setInspecting(sceneMode==='3d');
    // Do not call renderer.render() synchronously here. The normal animation loop can display these changes.
    diorama.atlas?.sync(d());diorama.feedback('validation','audit');
  }catch(error){
    console.warn('Validation display recovered',error);
    if(sceneMode==='3d')diorama.recover3D(error);
  }
}
function validateNow(kind){
  // The local computation is synchronous and tiny. Never gate the saved result on a timer or modal.
  try{
    if(kind==='backup'){if(!machine.beginDataTrial()){showTrial();return;}}
    else if(kind==='restore'){if(!machine.finishDataTrial()){showTrial();return;}}
    else machine.validation(verify({labels:d().labels,choice:d().choice,features:d().model.features,threshold:d().model.threshold}));
  }catch(error){console.error('Local validation failed',error);toast('validationRetry');return;}
  showTrial(kind==='restore'?'incident-comparison':trialAnchor());
  if(sceneMode==='3d')diorama.showConsequence?.(comparisonCue(),kind==='restore'?2400:1550);
  // Audio is optional and must never interrupt a committed experiment.
  audio.effect(kind==='backup'?'incident':kind==='restore'?'restore':'compute');
}
function act(action){
  const [name,arg]=action.split(':');
  if(modal==='processing'&&!['processingFinish','processingNext','processingSkip','processingPause','processingReplay'].includes(name))return;
  if(!modal)diorama.showConsequence?.(null);
  switch(name){
    case 'labEnding':if(modal==='atlasDelivery'){diorama.showConsequence?.(null);modal='ending';render();focusModal();}break;
    case 'atlasTravel':if(!modal){if(sceneMode==='3d')navigate(()=>diorama.goAtlas());else act('atlasOpen');}break;
    case 'handoffGo':
      if(modal==='handoff'){
        const direct=d().course?.revision===2;
        if(direct||pendingFieldLesson(d())?.npc==='forge'){
          modal=null;renderModal();act(direct?'objective':'npcTravel:forge');
        }
      }
      break;
    case 'atlasOpen':
      if(!modal){
        modal='atlasView';taskOpen=false;
        renderModal();setTaskVisibility();focusModal();
      }
      break;
    case 'atlasClose':if(modal==='atlasView')closeJourney();break;
    case 'nameDefault':if(modal==='nameExplorer')saveName(tr('defaultExplorer'));break;
    case 'nameEdit':if(!modal&&d().step>0)openNameEntry(true);break;
    case 'nameCancel':if(modal==='nameExplorer'&&editingName){modal=null;render();}break;
    case 'card':turnCard(arg);break;
    case 'toolFeature':if(d().step===4&&d().rebuttal.submitted&&['features','features2'].includes(d().lesson?.id))setModelFeature(arg);break;
    case 'learningCheck':{
      const [page,answer]=arg.split('/');
      if(machine.answerCheck(page,answer))turnCard(page==='cutoffPredict'?'cutoffOutcome':page);
      break;
    }
    case 'chapterContinue':modal=null;render();document.querySelector('[data-act="objective"]')?.focus();break;
    case 'endingReview':if(d().step===8){machine.endingPage(0);taskOpen=false;modal='ending';render();focusModal();}break;
    case 'endingNext':case 'endingBack':if(modal==='ending'&&machine.endingPage(endingProgress(d()).page+(name==='endingNext'?1:-1))){audio.effect(endingProgress(d()).page%2===0?'chapter':'page');renderModal();focusModal();}break;
    case 'endingFinish':if(modal==='ending'&&machine.finishEnding()){audio.effect('success');modal=null;taskOpen=false;render();document.querySelector(sceneMode==='3d'?'#mission-hud [data-act="bonusLog"]':'#task [data-act="bonusLog"]')?.focus();}break;
    case 'openFollowup':
      if(d().step===8&&(!modal||['ending','atlasDelivery'].includes(modal))){
        followupReturn=modal;
        modal='followup';taskOpen=false;render();focusModal();
      }
      break;
    case 'closeFollowup':
      if(modal==='followup'){
        modal=followupReturn;followupReturn=null;render();
        const host=modal?'#modal':sceneMode==='3d'?'#mission-hud':'#task';
        document.querySelector(host+' [data-act="openFollowup"]')?.focus();
      }
      break;
    case 'followupTool':case 'followupAlign':case 'followupAnswer':
      if(modal==='followup'){
        const changed=name==='followupTool'?machine.openFollowupTool(arg):name==='followupAlign'?machine.alignFollowup():machine.answerFollowup(arg);
        if(changed){
          audio.effect(d().followup.complete?'success':'inspect');
          renderModal();
          const target=$('modal').querySelector('[data-act="'+action+'"]');
          if(target)target.focus();else focusModal();
        }
      }
      break;
    case 'freeExplore':modal=null;taskOpen=false;render();break;
    case 'receiptOpen':if(d().step===8){modal=null;openTask();renderModal();setTaskVisibility();}break;
    case 'cameraToggle':
      cameraView=diorama.toggleCamera();renderScene();
      $('control-guide').querySelector('[data-act="cameraToggle"]')?.focus();
      break;
    case 'worldAudit':if(d().step===4&&!d().rebuttal.submitted){machine.toggleAudit(arg);renderScene();renderTaskKeep();}break;
    case 'start':case 'confirmRestart':openNameEntry();break;
    case 'filmComic':if(modal==='openingFilm'){closeFilm();beginStory(true);}break;
    case 'filmEnd':if(modal==='openingFilm'){closeFilm();finishOpening();}break;
    case 'viewPrologue':if(modal==='introVisit')beginStory(true);break;
    case 'storyNext':
      if(modal==='story'){
        if(storyIndex<STORY.length-1){storyIndex++;audio.effect('story');renderModal();focusModal();}
        else if(storyRecap)finishOpening();
        else startOpeningFilm();
      }
      break;
    case 'storyBack':if(storyIndex>0){storyIndex--;renderModal();focusModal();}break;
    case 'storySkip':if(modal==='story')finishOpening();break;
    case 'openingLook':if(modal==='introVisit'){modal='openingGap';renderModal();$('modal').querySelector('#opening-gap-title')?.focus();}break;
    case 'openingGapBack':if(modal==='openingGap'){modal='introVisit';renderModal();focusModal();}break;
    case 'openingPick':
      if(modal==='openingGap'&&['3','4','5'].includes(arg)){
        openingSlice=Number(arg);audio.effect(arg==='4'?'success':'tap');renderModal();
        $('modal').querySelector('[data-act="openingPick:'+arg+'"]')?.focus();
      }
      break;
    case 'openingCollect':if(modal==='openingGap'&&openingSlice===4){modal='introLesson';audio.effect('interact');showGuidePage();}break;
    case 'guideBack':if(modal==='introLesson'&&guidePage>0){guidePage--;audio.effect('page');showGuidePage();}break;
    case 'guideNext':if(modal==='introLesson'&&guidePage<GUIDE_PAGE_COUNT-1&&guidePageReady()){guidePage++;audio.effect('page');showGuidePage();}break;
    case 'guideAnswer':{
      const id=GUIDE_PRACTICE[guidePage-GUIDE_EXAMPLES.length];
      if(modal==='introLesson'&&id&&TYPES.includes(arg)){
        guideAnswers[id]=arg;audio.effect(guidePageReady()?'success':'tap');renderModal();
        $('modal').querySelector('.guide-feedback')?.focus();
      }
      break;}
    case 'briefDepart':if(modal==='introLesson'&&openingSlice===4&&guidePage===GUIDE_PAGE_COUNT-1&&GUIDE_PRACTICE.every(id=>guideAnswers[id]===OBJECTS.find(o=>o.id===id).type))finishBriefing();break;
    case 'resume':if(sceneMode==='idle'){loadEntry('resume');break;}if(sceneMode==='loading')break;audio.unlock();machine.resume();modal=d().step===8&&!endingProgress(d()).read?'ending':null;taskOpen=d().step===4&&(d().course?.revision===2?!!d().course.focusedClue:d().rebuttal.submitted&&!pendingFieldLesson(d()));
      if(taskOpen){renderModal();$('task').hidden=false;$('app').classList.add('task-open');renderTask();try{diorama.setPosition(d().position??SPAWN);renderTop();renderScene();}catch(error){console.warn('Recovered saved validation',error);if(sceneMode==='3d')diorama.recover3D(error);}if(d().course?.revision===2)$('task').focus();else focusTrial(trialAnchor());break;}
      diorama.setPosition(d().position??SPAWN);render();if(modal)focusModal();else document.querySelector(d().step===8?(sceneMode==='3d'?'#mission-hud [data-act="bonusLog"]':'#task [data-act="bonusLog"]'):'[data-act="objective"]')?.focus();break;
    case 'soundSettings':if(echo.phase==='listen'){echoToken++;echo.phase='ready';}audioReturn=modal;modal='audio';renderModal();setTaskVisibility();focusModal();break;
    case 'toggleSound':audio.setEnabled(!audio.enabled);renderTop();renderModal();if(modal)focusModal();break;
    case 'closeAudio':modal=audioReturn;audioReturn=null;renderModal();setTaskVisibility();if(modal)focusModal();else $('top-actions').querySelector('summary')?.focus();break;
    case 'journeyLog':modal='journey';renderModal();setTaskVisibility();focusModal();break;
    case 'npcTravel':modal=null;if(sceneMode==='3d'){renderModal();navigate(()=>diorama.goNPC(arg,{guided:pendingFieldLesson(d())?.npc===arg}));}else npcInteraction(arg);break;
    case 'fieldTalk':
      if(modal==='fieldLesson'&&['task','chat','hello'].includes(arg)){
        fieldBeat=arg;audio.effect('interact');renderModal();focusModal();
      }
      break;
    case 'fieldAnswer':{
      const lesson=pendingFieldLesson(d());
      if(modal==='fieldLesson'&&fieldBeat==='task'&&lesson&&machine.answerFieldLesson(lesson.id,arg)){
        audio.effect(arg===lesson.correct?'success':'tap');renderModal();
        $('modal').querySelector('[role="status"]')?.focus();
      }
      break;}
    case 'fieldFinish':{
      const lesson=pendingFieldLesson(d());
      if(modal==='fieldLesson'&&fieldBeat==='task'&&lesson&&machine.completeFieldLesson(lesson.id)){
        modal=null;render();act('objective');
      }
      break;}
    case 'npcTopic':if(modal==='npcTalk'&&chooseTopic(journey,npcId,npcTopic,arg)){npcTopic=arg;saveFun(fun);audio.effect('interact');renderModal();setTaskVisibility();focusModal();}break;
    case 'npcBack':npcTopic=null;renderModal();setTaskVisibility();focusModal();break;
    case 'closeJourney':closeJourney();break;
    case 'backObjective':closeJourney();act('objective');break;
    case 'bonusLog':modal='bonusLog';renderModal();setTaskVisibility();focusModal();break;
    case 'bonusTravel':modal=null;if(sceneMode==='3d'){renderModal();navigate(()=>diorama.goBonus(arg));}else bonusInteraction(arg);break;
    case 'closeBonus':closeBonus();break;
    case 'starConnect':{const i=Number(arg),points=fun.constellation??=[];if(i===points.length&&i<5){points.push(i);saveFun(fun);audio.chime(i);renderModal();$('modal').querySelector('[data-act="starConnect:'+Math.min(i+1,4)+'"]')?.focus();if(points.length===5)audio.effect('discover');}else if(i>=points.length){toast('starNext');}break;}
    case 'starReset':fun.constellation=[];saveFun(fun);renderModal();$('modal').querySelector('[data-act="starConnect:0"]')?.focus();break;
    case 'bloom':{const i=Number(arg);if(i>=0&&i<6){fun.bloom[i]=!fun.bloom[i];saveFun(fun);diorama.setFun(fun);audio.chime(i);renderModal();$('modal').querySelector('[data-act="bloom:'+i+'"]')?.focus();}break;}
    case 'chime':playChime(Number(arg));break;
    case 'echoStart':startEcho();break;
    case 'petToggle':fun.companion=!fun.companion;saveFun(fun);diorama.setFun(fun);audio.effect('discover');renderModal();focusModal();break;
    case 'pause':if(sceneMode==='3d')machine.position(diorama.position);machine.pause();modal='pause';renderModal();setTaskVisibility();$('modal').querySelector('button[data-act]')?.focus();break;
    case 'restart':lastModal=modal;modal='restart';renderModal();setTaskVisibility();break;
    case 'cancelRestart':modal=lastModal;renderModal();setTaskVisibility();break;
    case 'export':exportJSON();break;
    case 'processingFinish':finishProcessing();break;
    case 'processingNext':case 'processingSkip':case 'processingPause':case 'processingReplay':{
      const sequence=processing?.sequence;
      if(!sequence)return;
      if(name==='processingNext')sequence.index=Math.min(sequence.index+1,sequence.frames.length-1);
      else if(name==='processingSkip')sequence.index=sequence.frames.length-1;
      else if(name==='processingReplay')sequence.index=0;
      else sequence.paused=!sequence.paused;
      showLabBeat();
      break;}
    case 'missionRecord':{
      const [part,value]=arg.split('/');
      if(!machine.missionChoice(part,value)){if(part==='finding')toast('findingHint');break;}
      if(part.startsWith('fix'))startProcessing('sceneLabelChange',renderTaskKeep,labelCue(part,value));
      else if(part==='publish')advanceStage();
      else if(part==='exhibit'){turnCard('board');renderScene();playLabShot('evidence');diorama.feedback('evidence','evidence');}
      else if(part==='visitor'){turnCard('call');renderScene();playLabShot('peer');diorama.feedback('peer','wall');}
      else renderTaskKeep();
      break;}
    case 'next':{
      if(!machine.canAdvance()){toast('required');break;}
      if(d().step===2){
        const acquired=d().choice==='rescan';
        if(d().course?.revision===2)startLabSequence(acquired?'scan':'gap',advanceStage);
        else startProcessing(acquired?'processingScan':'sceneGapLook',advanceStage,scanCue(acquired));
      }else if(d().step===5&&d().course?.revision===2)startLabSequence('exhibit',advanceStage);
      else advanceStage();
      break;}
    case 'objective':{
      const lesson=pendingFieldLesson(d());
      if(lesson){act('npcTravel:'+lesson.npc);break;}
      if(d().step===3&&d().rebuild.rescanPhase==='required'&&d().course&&!d().course.gapMarked){openTask();break;}
      if(sceneMode!=='3d'&&d().step===3&&['required','return'].includes(d().rebuild.rescanPhase)){act(d().rebuild.rescanPhase==='return'?'returnTower':'returnScanner');break;}
      if(d().step===8){act('receiptOpen');break;}
      if(sceneMode==='3d')navigate(()=>diorama.goStation());else openTask();
      break;}
    case 'station':if(pendingFieldLesson(d())&&arg===objectiveStation(d()).id){act('objective');break;}if(d().step===8&&sceneMode!=='3d'){act('receiptOpen');break;}if(sceneMode==='3d')navigate(()=>diorama.goStation(arg==='arrival'&&d().step===8?'exit':arg));else openTask();break;
    case 'confirmScan':
      if(d().step===2&&d().choice&&!pendingFieldLesson(d())){
        machine.missionChoice('scanNote',d().choice==='rescan'?'noteNeedMiddle':'noteTryGap');
        act('next');
      }
      break;
    case 'adjustSlice':
      if(d().step===3){
        machine.adjustSection(draftRegistration(d(),currentSection(d()))+Number(arg));
        renderTaskKeep();diorama.syncWorkbench();
      }
      break;
    case 'directSpecimen':if(d().step===1){
      const o=OBJECTS.find(o=>!d().labels[o.id])??OBJECTS.find(o=>o.id===d().selected)??OBJECTS[0];
      if(sceneMode==='3d')diorama.setPosition(objectPosition(o));
      select(o.id);
    }break;
    case 'nextObject':{const next=OBJECTS.find(o=>!d().labels[o.id]&&o.id!==d().selected)??OBJECTS.find(o=>!d().labels[o.id]);if(next){if(sceneMode==='3d')navigate(()=>diorama.goObject(next.id));else select(next.id);}else openTask();break;}
    case 'reviewSpecimen':if(d().step===1&&OBJECTS.some(o=>o.id===arg)){
      if(sceneMode==='3d')diorama.setPosition(objectPosition(OBJECTS.find(o=>o.id===arg)));select(arg);
    }break;
    case 'select':if(sceneMode==='3d')navigate(()=>diorama.goObject(arg));else select(arg);break;
    case 'interact':diorama.interactNearest();break;
    case 'closeTask':closeTask();break;
    case 'observe':{
      if(d().step!==1||!FEATURES.includes(arg))break;
      machine.observe(d().selected,arg);
      const clues=d().observations?.[d().selected]??[];
      $('task').querySelector('[data-act="observe:'+arg+'"]')?.setAttribute('aria-pressed',String(clues.includes(arg)));
      const status=$('task').querySelector('#clue-status');
      if(status)status.textContent=tr(clues.length?'clueSaved':'cluePrompt',{n:clues.length});
      audio.effect('inspect');
      break;}
    case 'label':if(sceneMode==='3d'&&exploredObject!==d().selected){toast('required');break;}d().lesson={step:1,id:'kind'};machine.label(d().selected,arg);diorama.feedback(d().labels[d().selected]?.correct?'correct':'incorrect',d().selected);audio.effect(d().labels[d().selected]?.correct?'success':'wrong');renderScene();renderTaskKeep();break;
    case 'choice':machine.choice(arg);renderScene();renderTaskKeep();break;
    case 'register':{
      const n=currentSection(d()),firstAlignment=n===2&&!registrationReady(d(),n);
      const correct=machine.registerSection();
      audio.effect(correct?'align':'wrong');renderScene();renderTaskKeep();
      if(correct&&firstAlignment&&d().course?.revision===2)startLabSequence('align',renderTaskKeep);
      break;}
    case 'pickLayer':{const r=d().rebuild,order=d().choice==='skip'?[1,2,3,5,6]:[1,2,3,4,5,6];if(Number(arg)!==order.find(n=>!r.placed.includes(n))){toast('layerTry');audio.effect('tap');break;}act('place');break;}
    case 'place':{
      const kind=machine.place();
      if(kind==='registrationRequired'){toast('sectionNeed');break;}
      renderScene();renderTaskKeep();
      if(kind){
        diorama.animate(kind);
        if(kind==='place'&&d().course?.revision===2&&d().rebuild.placed.length===6)startLabSequence('stack',renderTaskKeep);
        else if(kind==='misaligned'&&d().course?.revision===2)startLabSequence('tilt',renderTaskKeep);
        else if(kind==='gapCollapse'&&d().course?.revision===2)startLabSequence('missing',renderTaskKeep);
        else{playLabShot(kind);audio.effect(kind==='place'?'place':'collapse');}
      }
      break;}
    case 'layer':fix(Number(arg));break;
    case 'gapMark':if(machine.markGap()){audio.effect('inspect');turnCard('gapBlocked');renderScene();}break;
    case 'gapSaveEvidence':if(machine.recordSliceEvidence()){audio.effect('success');turnCard('gapCompare');}break;
    case 'bridge':case 'returnScanner':if(d().step===3&&d().choice==='skip'&&d().rebuild.gapFailure&&(!d().course||d().course.gapMarked)){if(sceneMode==='3d'){navigate(()=>diorama.goStation('gap'));}else if(machine.arriveScanner()){turnCard('scanner');}}break;
    case 'acquireMissing':if(d().rebuild.rescanPhase==='scanner'){
      const acquire=()=>{if(machine.rescanMissing()){taskOpen=true;turnCard('returnTower');renderScene();}};
      if(d().course?.revision===2)startLabSequence('scan',acquire);
      else startProcessing('processingScan',acquire,scanCue(true));
    }break;
    case 'returnTower':if(d().rebuild.rescanPhase==='return'){if(sceneMode==='3d')navigate(()=>diorama.goStation('rebuild'));else{machine.arriveRebuild();turnCard('align');}}break;
    case 'auditKeep':case 'auditQuestion':{const i=AI_LABELS.findIndex(q=>q.id===arg);if(i>=0&&machine.decideAudit(arg,name==='auditQuestion')){audio.effect('tap');turnCard(i<AI_LABELS.length-1?'sample'+(i+1):'reason');}break;}
    case 'auditSubmit':if(machine.submitAudit()){turnCard('review');try{diorama.syncWorkbench();}catch{}diorama.feedback('audit','audit');audio.effect('audit');}else toast('auditCompleteReason');break;
    case 'auditCorrection':if(machine.testAuditCorrection(arg)){audio.effect('audit');turnCard('auditTrial');}break;
    case 'focusedClue':if(machine.chooseFocusedClue(arg)){
      audio.effect('inspect');renderTaskKeep();
      $('task').querySelector('.audit-label-pick button')?.focus();
    }break;
    case 'focusedLabel':if(machine.correctFocusedLabel(arg)){
      if(arg==='capillary'){
        turnCard('focusedResult');
        startLabSequence('audit',renderTaskKeep,{result:d().model.result});
        diorama.atlas?.sync(d());
      }
      else{audio.effect('tap');renderTaskKeep();}
    }break;
    case 'focusedCutoff':{
      const threshold=Number(arg);
      if(d().course?.focusedCutoff!==threshold&&machine.setFocusedCutoff(threshold)){
        renderTaskKeep();
        $('task').querySelector('.audit-sort')?.classList.add('is-sorting');
        audio.effect('tap');
        diorama.atlas?.sync(d());
      }
      break;}
    case 'focusedReview':if(machine.routeFocusedSample(arg)){
      if(d().course.focusedReview.correct){
        audio.effect('success');turnCard(activeHumanReviewCard(d().course,humanReviewCases(d().choice)));
      }else{audio.effect('tap');renderTaskKeep();}
    }break;
    case 'humanReview':{
      const [id,decision,label]=arg.split('/');
      if(machine.reviewSample(id,decision,label)){
        const complete=d().course.humanReviews[id].complete;
        audio.effect(complete?'success':'tap');
        renderTaskKeep();
        if(complete)$('task').querySelector('.lesson footer .primary')?.focus();
      }
      break;}
    case 'reportSlice':if(machine.chooseReportSlice(Number(arg))){audio.effect(arg==='4'?'success':'tap');turnCard('publish');}break;
    case 'run':{
      if(d().step!==4||!d().rebuttal.submitted||d().model.features.length<2){toast('required');break;}
      const slider=$('task').querySelector('input[data-threshold]');if(slider?.value!=null)commitThreshold(slider);
      const phase=d().model.challenge?.phase;
      if(phase==='ready')validateNow('backup');
      else if(phase==='diagnose'||phase==='restore')showTrial();
      else validateNow('normal');
      break;}
    case 'incidentDiagnose':{machine.diagnoseDataTrial(arg);showTrial();Promise.resolve().then(()=>audio.effect(d().model.challenge?.phase==='restore'?'success':'tap')).catch(()=>{});break;}
    case 'incidentRestore':if(d().model.challenge?.phase==='restore')validateNow('restore');break;
    case 'trialResult':if(d().step===4)focusTrial(trialAnchor());break;
    case 'trialConclusion':if(d().step===4&&d().model.result){const field=$('task').querySelector('[data-draft="model.conclusion"]');if(field){field.id='trial-conclusion';focusTrial('trial-conclusion');}}break;
    case 'incidentLegacy':if(d().step===4&&d().rebuttal.submitted&&!d().model.challenge){d().model.challenge={phase:'ready'};machine.record('data_backup_enabled');turnCard('features');}break;
    case 'draft':diorama.feedback('evidence','evidence');machine.record('evidence_draft_saved');toast('savedDraft');break;
    case 'peer':audio.effect('paper');machine.choosePeer(arg);turnCard('reply');diorama.feedback('peer','wall');break;
    case 'hint':machine.hint();hintExtra=true;hintExpanded=true;renderScene();break;
    case 'retry':if(!modal&&sceneMode==='2d')diorama.load();break;
    case '2d':if(!modal&&d().step>0&&sceneMode==='3d')diorama.use2d();break;
  }
}
function sceneStatus(mode){
  sceneMode=mode;
  if(mode==='2d'&&diorama.runtimeFault&&!modal){taskOpen=true;toast('runtimeFallback');}
  queueMicrotask(()=>{
    if(mode!==sceneMode)return;
    try{
      if(mode==='3d')diorama.setPosition(d().position??SPAWN);
      renderTop();renderScene();renderTask();
    }catch(error){
      if(mode!=='3d')throw error;
      diorama.recover3D(error);return;
    }
    if(modal==='launchLoading'&&mode!=='loading'){
      const entry=loadingEntry;loadingEntry=null;
      if(entry==='visit')arriveAtGuide();else act('resume');
    }else if(['introVisit','openingGap','introLesson','fieldLesson','handoff','atlasView','atlasDelivery','processing','bonus','ending'].includes(modal)){
      renderModal();focusModal();
    }
  });
}
const diorama=new Exploration({host:$('scene'),fallback:$('fallback'),overlay:$('scene-overlay'),onSelect:select,onLayer:fix,onStation:stationInteraction,onBonus:bonusInteraction,onNPC:npcInteraction,onRegion:exploreRegion,onAction:act,onStepSound:()=>audio.effect('step'),onPosition:p=>{if(!modal&&d().step>0){machine.position(p);const marker=$('map-player');if(marker){marker.style.left=(p.x+BOUNDS.x)/(2*BOUNDS.x)*100+'%';marker.style.top=(p.z+BOUNDS.z)/(2*BOUNDS.z)*100+'%';}}},onNearby:target=>{nearby=target;renderNearby();},onStatus:sceneStatus});
let lastInteraction=Date.now();
document.addEventListener('click',e=>{
  lastInteraction=Date.now();
  const menu=$('top-actions').querySelector('details');if(menu?.open&&!e.target.closest('.hud-menu'))menu.open=false;
  const b=e.target.closest('button');if(!b)return;
  if(b.closest('.hud-menu')&&b.dataset.act){menu.open=false;menu.querySelector('summary')?.focus();}

  if(b.dataset.lang){lang=b.dataset.lang;setLanguage(lang);const inModal=!!modal;render();(inModal?$('modal'):$('language')).querySelector('[data-lang="'+lang+'"]')?.focus();return;}
  if(b.dataset.act&&!b.disabled)act(b.dataset.act);
});
document.addEventListener('submit',e=>{
  if(e.target.id==='name-form'&&modal==='nameExplorer'){e.preventDefault();saveName($('explorer-name').value);}
});
const specimenLabelMime='application/x-ruwei-label';
$('task').addEventListener('dragstart',e=>{
  const label=e.target.closest('[data-specimen-label]')?.dataset.specimenLabel;
  if(TYPES.includes(label))e.dataTransfer.setData(specimenLabelMime,label);
});
$('task').addEventListener('dragover',e=>{
  if(e.target.closest('[data-specimen-drop]')&&e.dataTransfer.types.includes(specimenLabelMime))e.preventDefault();
});
$('task').addEventListener('drop',e=>{
  if(d().step!==1||!e.target.closest('[data-specimen-drop]'))return;
  const label=e.dataTransfer.getData(specimenLabelMime);
  if(TYPES.includes(label)){e.preventDefault();act('label:'+label);}
});
function commitThreshold(el){
    const label=$('threshold-value');if(label)label.textContent=el.value+'%';
    const previous=d().model.threshold;machine.threshold(el.value);
    if(previous!==d().model.threshold){
      // Never replace the slider or run button on blur/change. Native click is dispatched AFTER blur.
      const panel=$('task');
      panel.querySelector('[data-current-validation]')?.remove();
      panel.querySelector('.validation-status')?.remove();panel.querySelector('.validation-links')?.remove();
      const run=panel.querySelector('[data-act="run"]');if(run)run.textContent=tr(d().model.challenge?.phase==='ready'?'incidentFirstRun':'run');
    }
  
}
function setModelFeature(feature){machine.toggleFeature(feature);renderTaskKeep();diorama.atlas?.sync(d());}
document.addEventListener('input',e=>{
  lastInteraction=Date.now();const el=e.target;if(el.id==='explorer-name')nameDraft=el.value;
  if(el.dataset.draft)machine.draft(el.dataset.draft,el.value);
  if(el.hasAttribute('data-section-adjust')){machine.adjustSection(el.value);el.setAttribute('aria-valuetext',tr(sectionShiftKey(currentSection(d()),Number(el.value))));const live=$('section-live');if(live){live.querySelector('canvas').dataset.sectionOption=el.value;drawSectionPanels(live);}$('section-feedback')?.remove();diorama.syncWorkbench();}
  if(el.hasAttribute('data-threshold'))commitThreshold(el);
  if(el.hasAttribute('data-volume')){audio.setVolume(Number(el.value)/100);$('volume-value').textContent=el.value+'%';}
});
document.addEventListener('change',e=>{
  const el=e.target;if(el.dataset.audit){machine.toggleAudit(el.dataset.audit);renderTaskKeep();try{diorama.syncWorkbench();}catch(error){console.warn('Audit scene refresh unavailable',error);}}
  if(el.dataset.feature)setModelFeature(el.dataset.feature);
  if(el.hasAttribute('data-threshold')){
    // Fallback for assistive devices that only dispatch change; never rebuild the DOM here.
    commitThreshold(el);
    try{diorama.atlas?.sync(d());diorama.syncWorkbench();}catch(error){console.warn('Threshold scene refresh unavailable',error);}
  }
  if(el.dataset.draft){machine.record('draft_edit',{field:el.dataset.draft});if(el.dataset.draft==='rebuttal.reason'&&d().rebuttal.submitted===false&&$('validation-guide'))renderTaskKeep();}
});
document.addEventListener('keydown',e=>{lastInteraction=Date.now();if(modal==='bonus'&&bonusId==='chime'&&/^[1-8]$/.test(e.key)){e.preventDefault();playChime(Number(e.key)-1);return;}if(e.key==='Escape'){const menu=$('top-actions').querySelector('details');if(menu?.open&&!modal){menu.open=false;menu.querySelector('summary')?.focus();return;}if(modal==='processing')act('processingFinish');else if(modal==='chapter')act('chapterContinue');else if(modal==='followup')act('closeFollowup');else if(['journey','npcTalk','fieldLesson','stationPreview'].includes(modal))closeJourney();else if(modal==='bonus'||modal==='bonusLog')closeBonus();else if(modal==='audio')act('closeAudio');else if(taskOpen&&!modal&&sceneMode==='3d')closeTask();}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)audio.suspend();else if(modal!=='openingFilm'&&audio.ctx&&audio.enabled)audio.unlock();});
setInterval(()=>{
  const watchingLab=modal==='processing'&&processing?.sequence&&!processing.sequence.paused;
  if((!modal||watchingLab)&&!document.hidden&&Date.now()-lastInteraction<1200000){
    machine.tick();
    const clock=$('clock');
    if(clock)clock.textContent=tr('active')+' · '+duration(d().activeSeconds);
  }
},1000);
window.addEventListener('pagehide',()=>{
  if(!machine.hasSaved)return;
  if(sceneMode==='3d'&&!['home','openingFilm','story','launchLoading','introVisit','introLesson'].includes(modal))machine.position(diorama.position);
  else machine.save();
});
render();
$('modal').querySelector('[data-lang="'+lang+'"]')?.focus();

document.addEventListener('toggle',e=>{
  const detail=e.target;if(detail instanceof HTMLDetailsElement&&detail.isConnected&&detail.open&&detail.classList.contains('audit-review')){drawAuditPreviews();return;}
  if(!(detail instanceof HTMLDetailsElement)||!detail.isConnected||!detail.open||!detail.closest('#utility-dock,#map-hud,#top-actions')||sceneMode!=='3d')return;
  for(const other of document.querySelectorAll('#utility-dock details[open],#map-hud details[open],#top-actions details[open]'))if(other!==detail)other.open=false;
},true);
