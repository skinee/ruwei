import {AI_LABELS,OBJECTS} from './content.js';
import {objectPosition,stationFor} from './world-map.js';
import {ATLAS_POSITION} from './narrative.js';

export function labCue(event){
 const shots={
  place:['assembly',3,'labShotStack'],misaligned:['assembly',3,'labShotTilt'],gapCollapse:['assembly',3,'labShotGap'],
  repair:['assembly',3,'labShotRepair'],evidence:['trayReveal',5,'labShotEvidence'],peer:['signalReveal',6,'labShotSignal'],
  handoff:['radio',2,'labShotHandoff'],publish:['return',7,'labShotTransmit']
 };
 const [mode,step,caption]=shots[event];
 const focus=step===3?towerCue().focus:stationFor(step);
 const next=event==='publish'?{mode:'atlasReveal',focus:ATLAS_POSITION,caption:'labShotPublish'}:null;
 return {mode,focus,caption,film:true,next};
}

export function scanCue(acquire){
 return {type:acquire?'acquire':'gap',mode:'scanReveal',focus:stationFor(2),effect:acquire?'rescan':'skip',target:'gap'};
}
export function labelCue(key,label){
 const id=key.slice(3).toLowerCase();
 const sample=OBJECTS.find(o=>o.id===id);
 return {type:'label',mode:'evidenceReveal',focus:objectPosition(sample),effect:'correct',target:id,label,old:AI_LABELS.find(q=>q.id===id).label};
}
export function comparisonCue(){
 const {x,z}=stationFor(4);
 return {mode:'resultsReveal',focus:{x:x-2.1,z:z+.5},caption:'labShotTest',film:true};
}
export function towerCue(){
 const {x,z}=stationFor(3);
 return {mode:'assembly',focus:{x,z:z-.8}};
}

export function consequenceMarkup(cue,tr,safe){
 const x=(k,p)=>safe(tr(k,p));
 if(cue.type==='label'){
  return '<div class="consequence-label"><canvas width="150" height="94" data-audit-model="'+cue.target+'" role="img" aria-label="'+x('auditPicture',{id:cue.target.toUpperCase()})+'"></canvas><div><span class="outgoing">'+x(cue.old)+'</span><span aria-hidden="true"> → </span><strong class="incoming">'+x(cue.label)+'</strong></div></div><p>'+x(cue.target==='v1'?'clueV1':'clueG2')+'</p>';
 }
 const slice=(n,kind='')=>'<figure class="'+kind+'"><canvas width="264" height="112" data-section-view="'+n+'" data-section-option="" role="img" aria-label="'+x('layer',{n})+'"></canvas><figcaption>'+x('layer',{n})+'</figcaption></figure>';
 const middle=cue.type==='acquire'?slice(4,'incoming scanned-slice'):'<figure class="open-slice"><div aria-hidden="true">?</div><figcaption>'+x('sceneGapTile')+'</figcaption></figure>';
 return '<div class="consequence-slices">'+slice(3)+middle+slice(5)+'</div><p>'+x(cue.type==='acquire'?'sceneScanResult':'sceneGapResult')+'</p>';
}
