import {SECTION_IDS,currentSection,previousSection,registrationReady,draftRegistration,sectionShiftKey} from './section-data.js';
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const canvas=(n,x,option='',ref='')=>'<canvas width="330" height="140" data-section-view="'+n+'" data-section-option="'+option+'" data-section-reference="'+ref+'" role="img" aria-label="'+x('sectionCanvas',{n})+'"></canvas>';
export function middleSlices(tr,{missing=false,action='',selected,lumenTrace=false}={}){
 const x=(k,p)=>safe(tr(k,p));
 const order=lumenTrace?[5,3,4]:[3,4,5];
 return '<div class="middle-slices">'+order.map((n,i)=>{
   const empty=n===4&&missing;
   const image=lumenTrace?'<canvas width="330" height="195" data-section-view="'+n+'" data-section-option="" data-section-trace="lumen" role="img" aria-label="'+x('reportTrace'+n)+'"></canvas>':canvas(n,x);
   const title=lumenTrace?x('reportTraceTile',{mark:'ABC'[i]}):x('layer',{n});
   const tile='<span class="middle-slice-title">'+title+'</span>'+(empty?'<span class="middle-slice-blank" aria-label="'+x('sectionUnknown')+'">?</span>':image);
   const style='class="middle-slice'+(empty?' is-missing':'')+'"';
   return action?'<button type="button" '+style+' data-act="'+action+':'+n+'" aria-pressed="'+(selected===n)+'">'+tile+'</button>':'<div '+style+'>'+tile+'</div>';
 }).join('')+'</div>';
}
export function gapPreview(tr){
 const x=(k,p)=>safe(tr(k,p));return '<section class="section-lab"><h3>'+x('sectionGapTitle')+'</h3><div class="section-grid two"><div><small>'+x('layer',{n:3})+'</small>'+canvas(3,x)+'</div><div><small>'+x('layer',{n:5})+'</small>'+canvas(5,x)+'</div></div><p>'+x('sectionGapPreview')+'</p><p class="section-caption">'+x('sectionBoundary')+'</p></section>';
}
export function rebuildMarkup(s,ui,is3d){
 const {tr,heading,button,primary,next}=ui,x=(k,p)=>safe(tr(k,p)),r=s.rebuild,n=currentSection(s),ref=previousSection(s,n),ready=registrationReady(s,n),total=s.choice==='skip'?5:6;
 let html=heading('s3','rebuildGoal')+'<div class="status-line"><strong>'+x('towerCount',{n:r.placed.length,total})+'</strong><span>'+x(s.choice)+'</span></div><div class="section-progress">'+Array.from({length:6},(_,i)=>i+1).map(i=>{const missing=i===4&&s.choice==='skip',done=r.placed.includes(i),state=missing?'missing':done?'aligned':i===n&&r.misaligned?'misaligned':'waiting';return '<span class="'+(i===n?'current ':'')+state+'" title="'+x(state==='misaligned'?'fix':state)+'">'+i+' '+(missing?'—':done?'✓':i===n&&r.misaligned?'!':'○')+'</span>';}).join('')+'</div>';
 if(!n)return html+'<section class="section-lab"><h3>'+x('sectionFinish')+'</h3><div class="section-grid two">'+Array.from({length:6},(_,i)=>i+1).map(i=>'<div><small>'+x('layer',{n:i})+'</small>'+(i===4&&s.choice==='skip'?'<div class="section-missing">'+x('sectionUnknown')+'</div>':canvas(i,x))+'</div>').join('')+'</div><p>'+x(s.choice==='skip'?'sectionFinishGap':'sectionFinishFull')+'</p></section>'+next();
 html+='<div class="section-legend" aria-label="'+x('sectionLegend')+'">'+['capillary','astrocyte','neuron'].map((k,i)=>'<span><i class="section-swatch '+k+'"></i>'+SECTION_IDS[i].toUpperCase()+' · '+x(k)+'</span>').join('')+'</div><details class="section-whole"><summary>'+x('sectionSpecimens')+'</summary><div class="section-specimens">'+SECTION_IDS.map((id,i)=>'<div><canvas width="150" height="78" data-section-specimen="'+id+'" aria-hidden="true"></canvas><small>'+id.toUpperCase()+' · '+x(['capillary','astrocyte','neuron'][i])+'</small></div>').join('')+'</div><p>'+x('sectionIntro')+'</p></details><section class="section-lab"><h3>'+x('sectionCurrent',{n})+'</h3>';
 if(r.gapFailure&&!r.bridge)return html+'<div class="section-missing">'+x('sectionUnknown')+'</div><p class="inquiry-tip">'+x('gapCollapse')+'</p><p>'+x('sectionUncertain')+'</p>'+primary('bridge','bridge')+'</section>';
 if(r.misaligned&&!r.fixed)html+='<div class="feedback warn">'+x('sectionRepair')+'</div>';
 if(n===1)html+=canvas(n,x)+'<p>'+x('sectionBase')+'</p><p class="section-caption">'+x('sectionIntro')+'</p>';
 else{
  html+='<div class="section-reference"><small>'+x('sectionReference',{n:ref})+'</small>'+canvas(ref,x)+'</div><p class="section-question">'+x('sectionQuestion')+'</p><div class="section-live" id="section-live">'+canvas(n,x,draftRegistration(s,n),ref)+'</div><p class="section-caption">'+x('sectionOverlay')+'</p>';
  if(!ready)html+='<label class="field"><span>'+x('sectionAdjust')+'</span><input type="range" min="0" max="6" step="1" value="'+draftRegistration(s,n)+'" aria-valuetext="'+x(sectionShiftKey(n,draftRegistration(s,n)))+'" data-section-adjust></label>'+button('sectionConfirm','register','class="primary"');
  html+='<p class="inquiry-tip">'+x('sectionHint'+n)+'</p>';
  if(r.lastRegistration?.layer===n)html+='<div id="section-feedback" role="status" class="feedback '+(ready?'good':'bad')+'">'+x(ready?(r.misaligned?'sectionRepairReady':'sectionRight'):'sectionWrong')+'</div>';
  if(n===5&&s.choice==='skip')html+='<p class="note">'+x('sectionUncertain')+'</p>';
 }
 if(ready)html+=(r.misaligned?primary('alignPlate','layer:3'):primary('sectionInstall','pickLayer:'+n,{n}))+(is3d&&!r.misaligned?'<p class="section-caption">'+x('sectionDrag')+'</p>':'');
 html+='<p class="section-caption">'+x('sectionBoundary')+'</p></section>';
 return html;
}
