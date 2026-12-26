import {middleSlices} from './section-ui.js';
import {labCue,scanCue,towerCue,comparisonCue} from './consequences.js';
import {startingRegistration,sectionOffset} from './section-data.js';

const frame=(title,art,ms=3400)=>({title,art,ms});
const same='sceneContinue';
const sequences={
 scan:{
  cue:()=>scanCue(true),effect:'scan',continueKey:'labTakeSlice',
  frames:[frame('labScanSweep','scan',3900),frame('labScanImage','slice',4000),frame('labScanCompare','full')]
 },
 gap:{
  cue:()=>scanCue(false),effect:'inspect',continueKey:same,
  frames:[frame('labGapCompare','gap',3500),frame('labGapUnknown','gap')]
 },
 align:{
  cue:()=>({...towerCue(),mode:'alignment'}),effect:'align',continueKey:'labBackToTower',
  frames:[frame('labAlignBefore','offset',3400),frame('labAlignAfter','aligned',3800),frame('labAlignOverlay','aligned')]
 },
 tilt:{
  cue:()=>labCue('misaligned'),effect:'collapse',continueKey:'labFixSlice',
  frames:[frame('labTiltDetected','tilt',3600),frame('labTiltCompare','tilt-overlay',3500),frame('labTiltRetry','tilt-overlay')]
 },
 missing:{
  cue:()=>labCue('gapCollapse'),effect:'collapse',continueKey:'labMarkGap',
  frames:[frame('labStackMissing','gap',3600),frame('labGapUnknown','gap')]
 },
 stack:{
  cue:()=>labCue('place'),effect:'place',continueKey:'labCheckMiddle',
  frames:[frame('labStackBuild','stack',4100),frame('labStackFourth','stack-focus',3800),frame('labStackFull','stack-settled')]
 },
 audit:{
  cue:comparisonCue,effect:'compute',continueKey:'labOpenRetest',
  frames:[frame('labAuditReplace','label',1600),frame('labAuditTest','run',3550),frame('labAuditCompare','results')]
 },
 exhibit:{
  cue:()=>labCue('evidence'),effect:'paper',continueKey:'labSendExhibit',
  frames:[frame('labExhibitArrange','exhibit',3900),frame('labExhibitReady','exhibit')]
 }
};

export function makeLabSequence(kind,values={}){
 const {cue,effect,continueKey,frames}=sequences[kind];
 return {kind,cue:cue(),effect,continueKey,frames,values,index:0,paused:false};
}

function processArt(art,values,x,tr){
 const slice=(n,option='',reference='')=>'<canvas width="420" height="180" data-section-view="'+n+'" data-section-option="'+option+'" data-section-reference="'+reference+'" role="img" aria-label="'+x('layer',{n})+'"></canvas>';
 if(art==='scan'||art==='slice')return '<div class="lab-image '+(art==='scan'?'lab-scan':'lab-reveal')+'">'+slice(4)+(art==='scan'?'<i class="lab-scan-line" aria-hidden="true"></i>':'')+'</div>';
 if(art==='full'||art==='gap')return middleSlices(tr,{missing:art==='gap'});
 if(art==='offset')return '<div class="lab-image">'+slice(2,startingRegistration(2),1)+'</div>';
 if(art==='tilt'||art==='tilt-overlay'){
  const kind=art==='tilt'?' lab-tilted':'';
  return '<div class="lab-image'+kind+'">'+slice(3,startingRegistration(3),2)+'</div>';
 }
 if(art==='aligned'){
  const [dx,dy]=sectionOffset(2,startingRegistration(2));
  const offset='--slide-x:'+dx/7.4*100+'%;--slide-y:'+dy/7.4*420/180*100+'%';
  return '<div class="lab-image lab-align-slide" style="'+offset+'">'+slice(1)+'<canvas width="420" height="180" data-section-view="2" data-section-option="" data-section-overlay="true" role="img" aria-label="'+x('layer',{n:2})+'"></canvas></div>';
 }
 if(art.startsWith('stack')){
  return '<ol class="lab-plates lab-'+art+'" aria-label="'+x('reportMap')+'">'+[1,2,3,4,5,6].map((n,i)=>'<li style="--layer:'+i+'">'+slice(n)+'<span>'+n+'</span></li>').join('')+'</ol>';
 }
 if(art==='label')return '<div class="consequence-label"><canvas width="150" height="94" data-audit-model="v1" role="img" aria-label="'+x('auditPicture',{id:'V1'})+'"></canvas><div><span class="outgoing">'+x('neuron')+'</span><span aria-hidden="true"> → </span><strong class="incoming">'+x('capillary')+'</strong></div></div>';
 if(art==='run'||art==='results'){
  const result=values.result;
  const items=result.slices.flatMap(s=>s.items);
  const statusKeys=['resultCorrect','resultWrong','resultAbstain'];
  const icons=['✓','×','?'];
  const grid='<div class="lab-readout">'+items.map((item,i)=>{
   const state=!item.prediction?2:item.prediction===item.truth?0:1;
   return '<span class="lab-result-'+state+'" style="--sample:'+i+'" aria-label="'+x(statusKeys[state])+'">'+icons[state]+'</span>';
  }).join('')+'</div>';
  const counts='<div class="mini-results">'+['tp','fp','abstain'].map((key,i)=>'<div><b>'+icons[i]+' '+result.metrics[key]+'</b>'+x(statusKeys[i])+'</div>').join('')+'</div>';
  return art==='run'?'<div class="lab-run">'+grid+'</div>':counts;
 }
 const exhibits=[['reportMap','▱'],['reportLabels','◇'],['reportTest','✓']];
 return '<div class="lab-exhibits">'+exhibits.map(([title,icon],i)=>'<div style="--exhibit:'+i+'"><span aria-hidden="true">'+icon+'</span>'+x(title)+'</div>').join('')+'</div>';
}

export function labSequenceMarkup(sequence,{tr,langButtons,button}){
 const x=(k,p)=>String(tr(k,p)).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 const {frames,index,paused,values}=sequence;
 const current=frames[index],last=index===frames.length-1;
 const steps='<div class="lab-progress" aria-label="'+x('endingPage',{n:index+1,total:frames.length})+'">'+frames.map((_,i)=>'<span class="'+(i<=index?'seen':'')+'"></span>').join('')+'</div>';
 const tools=last
  ?button('labReplay','processingReplay','class="quiet"')+button(sequence.continueKey,'processingFinish','class="primary"')
  :button(paused?'labPlay':'labPause','processingPause','class="quiet"')+button('labSkip','processingSkip','class="quiet"')+button('labNextBeat','processingNext','class="primary"');
 return '<section class="intro-card processing-card lab-sequence'+(paused?' lab-paused':'')+'" role="dialog" aria-modal="true" aria-labelledby="processing-title" data-lab-sequence="'+sequence.kind+'" data-lab-beat="'+index+'"><div class="journey-top">'+langButtons()+'</div>'+steps+'<h1 id="processing-title" aria-live="polite">'+x(current.title)+'</h1><div class="lab-sequence-art">'+processArt(current.art,values,x,tr)+'</div><div class="modal-actions">'+tools+'</div></section>';
}
