import {incidentMarkup} from './incident-ui.js';
import {AI_LABELS,OBJECTS,FEATURES} from './content.js';
const safe=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function auditMarkup(s,ui,{reviewOpen=false}={}){
 const {tr,heading,field,button,primary,next}=ui,x=(k,p)=>safe(tr(k,p)),a=s.rebuttal,m=s.model;
 const locked=a.submitted&&m.challenge&&m.challenge.phase!=='ready';
 const list='<p class="inquiry-tip">'+x('auditConfidenceHelp')+'</p><div class="audit-list">'+AI_LABELS.map(item=>{
  const truth=OBJECTS.find(o=>o.id===item.id).type,id=item.id.toUpperCase();
  return '<label class="audit-row audit-specimen"><input type="checkbox" data-audit="'+item.id+'" '+(a.selected.includes(item.id)?'checked ':'')+(locked?'disabled':'')+'><canvas class="audit-preview" data-audit-model="'+item.id+'" width="150" height="94" role="img" aria-label="'+x('auditPreview',{id})+'"></canvas><span class="audit-copy"><span class="audit-line"><b class="audit-id">'+id+'</b><strong>'+item.confidence+'%</strong></span><span>'+x('auditPrediction')+' · '+x(item.label)+'</span>'+(a.submitted?'<small>'+x(item.label===truth?'auditRight':'auditWrong')+' · '+x(truth)+'</small>':'')+'</span></label>';
 }).join('')+'</div><p class="inquiry-count">'+x('auditCount',{n:a.selected.length})+'</p>'+(locked?'<p class="review">'+safe(a.reason)+'</p>':field('auditReason','rebuttal.reason',a.reason,'auditPlaceholder')+button('submitAudit','auditSubmit','class="primary"'));
 // During a data crisis, the experiment—not the old audit form—is the primary view.
 if(a.submitted&&['diagnose','restore'].includes(m.challenge?.phase)){
  return '<section id="validation-guide"><h1>'+x('validation')+'</h1>'+incidentMarkup(m.challenge,ui,resultMarkup)+'</section><details class="audit-review"><summary>'+x('auditReview')+'</summary>'+list+'</details>';
 }
 let html=heading('audit','auditGoal');
 if(!a.submitted)return html+list;
 const found=a.selected.filter(id=>['v1','g2'].includes(id)).length;
 html+='<div class="feedback good">'+x('auditResult',{found,extra:a.selected.length-found})+'</div><details class="audit-review" '+(reviewOpen?'open':'')+'><summary>'+x('auditReview')+'</summary>'+list+'</details><section id="validation-guide"><h2>'+x('validation')+'</h2><p>'+x('modelGoal')+'</p>';
 
 html+=incidentMarkup(m.challenge,ui,resultMarkup);
 const hasResult=!!m.result;
 if(hasResult)html+='<div data-current-validation>'+resultMarkup(m.result,tr)+'<p class="inquiry-tip">'+x('resultConclusion')+'</p>'+field('conclusion','model.conclusion',m.conclusion,'conclusionPlaceholder')+next()+'</div>';
 html+='<details class="validation-settings" '+(hasResult?'':'open')+'><summary>'+x('validationSettings')+'</summary>';
 if(!m.challenge)html+=button('incidentLegacy','incidentLegacy','class="quiet"');
 html+='<section class="inquiry-step"><h3>'+x('validationStep1')+'</h3><p>'+x('validationFeaturesHelp')+'</p><div class="inquiry-features">'+FEATURES.map((f,i)=>'<label class="feature inquiry-feature"><input type="checkbox" data-feature="'+f+'" '+(m.features.includes(f)?'checked':m.features.length>=3?'disabled':'')+'><span class="feature-icon" aria-hidden="true">'+['◉','●','✳','↝'][i]+'</span><span><strong>'+x(f)+'</strong><small>'+x(f+'Help')+'</small></span></label>').join('')+'</div><p class="inquiry-count">'+x('featureCount',{n:m.features.length})+'</p></section>';
 if(m.features.length>=2){
  html+='<section class="inquiry-step"><h3>'+x('validationStep2')+'</h3><p>'+x('thresholdHelp')+'</p><label class="field"><span>'+x('threshold')+' <strong id="threshold-value">'+m.threshold+'%</strong></span><input type="range" min="50" max="99" value="'+m.threshold+'" data-threshold><div class="range-labels"><span>50%<br>'+x('thresholdLow')+'</span><span>99%<br>'+x('thresholdHigh')+'</span></div></label><p class="inquiry-tip">'+x('thresholdTip')+'</p></section><section class="inquiry-step"><h3>'+x('validationStep3')+'</h3><p>'+x('runHelp')+'</p>'+primary(m.challenge?.phase==='ready'?'incidentFirstRun':m.result?'rerun':'run','run')+'</section>';

 }
 if(m.history?.length>1)html+='<details class="model-history"><summary>'+x('resultHistory')+'</summary>'+m.history.map((trial,i)=>'<div class="experiment-row"><strong>#'+(i+1)+' · '+trial.threshold+'%</strong><span>'+trial.features.map(f=>x(f)).join(' / ')+'</span><span>'+x('resultSample',trial.metrics)+'</span></div>').join('')+'</details>';
 return html+'</details></section>';
}
export function resultMarkup(result,tr,{withCompare=true}={}){
 const x=(k,p)=>safe(tr(k,p)),m=result.metrics;
 return '<section id="model-results" class="inquiry-step"><h3>'+x('resultPlain')+'</h3><div class="result-counts">'+[['resultCorrect',m.tp,'✓','good'],['resultWrong',m.fp,'×','bad'],['resultAbstain',m.abstain,'?','warn']].map(([k,n,icon,style])=>'<div class="'+style+'"><span>'+icon+'</span><b>'+n+'</b><small>'+x(k)+'</small></div>').join('')+'</div><p>'+x('resultGuide')+'</p><details class="result-details"><summary>'+x('resultDetails')+'</summary><div class="metrics">'+[['dataQuality',m.dataQuality,'dataDetail','dataGuide'],['modelPerformance',m.modelPerformance,'modelDetail','performanceGuide'],['resolution',m.resolution,'problemDetail','resolutionGuide']].map(([k,v,detail,help])=>'<div class="metric"><span>'+x(k)+'</span><strong>'+v+'%</strong><div class="progress-track"><i style="width:'+v+'%"></i></div><small>'+x(help)+' '+x(detail,m)+'</small></div>').join('')+'</div><div class="error-metrics"><span>'+x('fp')+' <strong>'+m.fp+'</strong></span><span>'+x('fn')+' <strong>'+m.fn+'</strong></span></div><p>'+x('fpGuide')+'<br>'+x('fnGuide')+'</p>'+result.slices.map((slice,i)=>'<details><summary>'+x('slice',{n:i+1})+'</summary>'+slice.items.map(it=>'<div class="test-row"><span>'+safe(it.id)+'</span><span>'+x('truth')+': '+x(it.truth)+'<br>'+x('prediction')+': '+x(it.prediction??'abstain')+' · '+it.confidence+'%</span><strong>'+(it.prediction===it.truth?'✓':it.prediction?'×':'?')+'</strong></div>').join('')+'</details>').join('')+'<p class="note">'+x('modelExplanation')+'</p></details>'+(withCompare?'<p class="inquiry-tip">'+x('resultCompare')+'</p>':'')+'</section>';
}
export function ticketMarkup(s,ui,atlasMarkup){
 const {tr,heading,field,next}=ui,x=(k,p)=>safe(tr(k,p));
 return heading('ticketGoal','ticketPrompt')+'<details class="ticket-atlas"><summary>'+x('ticketAtlas')+'</summary>'+atlasMarkup(s,tr)+'</details><ol class="ticket-flow">'+['ticketScans','ticketLabels','ticketBuild','ticketCheck'].map(k=>'<li>'+x(k)+'</li>').join('')+'</ol><p class="inquiry-tip">'+x('ticketExample')+'</p>'+field('ticketQuestion','ticket.answer',s.ticket.answer,'ticketAnswerPlaceholder',4)+field('ticketNext','ticket.next',s.ticket.next,'',3)+next('ticketSubmit');
}
