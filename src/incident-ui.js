const safe=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function incidentMarkup(c,ui,resultMarkup){
  const {tr,primary,button}=ui,x=(k,p)=>safe(tr(k,p));
  if(!c||c.phase==='ready')return '';
  const settings=x('incidentSettings',{features:c.features.map(f=>tr(f)).join(' / '),threshold:c.threshold});
  if(c.phase==='complete'){
    const a=c.backup.metrics,b=c.restored.metrics;
    return '<section id="incident-comparison" class="incident-panel completed"><h3>'+x('incidentCompare')+'</h3><p>'+settings+'</p><p>'+x('incidentCompareHelp')+'</p><div class="incident-table" role="table" aria-label="'+x('incidentCompare')+'"><div role="row"><span role="columnheader"></span><b role="columnheader">'+x('incidentBackup')+'</b><b role="columnheader">'+x('incidentOwn')+'</b></div>'+[['incidentLabelCount','labelsCount',false],['incidentLayerCount','layers',false],['dataQuality','dataQuality',true],['modelPerformance','modelPerformance',true],['resolution','resolution',true],['resultWrong','fp',false],['resultAbstain','abstain',false]].map(([key,metric,pct])=>'<div role="row"><span role="rowheader">'+x(key)+'</span><span role="cell">'+a[metric]+(pct?'%':'')+'</span><strong role="cell">'+b[metric]+(pct?'%':'')+'</strong></div>').join('')+'</div><p class="inquiry-tip">'+x('incidentNote')+'</p></section>';
  }
  return '<section id="incident-active" class="incident-panel" aria-labelledby="incident-title"><div class="incident-alert"><span aria-hidden="true">!</span><h3 id="incident-title">'+x('incidentTitle')+'</h3></div><p>'+x('incidentIntro')+'</p><div class="incident-slots" aria-hidden="true">'+['V1','V2','G1','G2','N1','N2'].map(id=>'<span class="'+(['V1','V2','G2'].includes(id)?'lost':'')+'">'+id+'</span>').join('')+'</div><p><strong>'+x('incidentMissing')+'</strong></p><p>'+settings+'</p>'+resultMarkup(c.backup,tr,{withCompare:false})+(c.phase==='diagnose'?'<h3>'+x('incidentQuestion')+'</h3><div class="incident-options">'+[['Missing','missing'],['Threshold','threshold'],['Camera','camera']].map(([k,v])=>button('incidentCause'+k,'incidentDiagnose:'+v,'class="quiet"')).join('')+'</div>'+(c.answer?'<p class="feedback bad">'+x('incidentTryAgain')+'</p>':''):'<p class="feedback good">'+x('incidentReady')+'</p>'+primary('incidentRestore','incidentRestore'))+'</section>';
}
export function processingMarkup({kind,cue,tr,langButtons,button}){
  return '<section class="intro-card compact processing-card consequence-card" role="dialog" aria-modal="true" aria-labelledby="processing-title"><div class="journey-top">'+langButtons()+'</div><h1 id="processing-title">'+safe(tr(kind))+'</h1>'+consequenceMarkup(cue,tr,safe)+'<div class="modal-actions">'+button('sceneContinue','processingFinish','class="primary"')+'</div></section>';
}

export function validationStatusMarkup(s,{tr,button,pulse=false}){
 const c=s.model.challenge,active=['diagnose','restore'].includes(c?.phase);
 if(!s.rebuttal.submitted||!active&&!s.model.result)return '';
 const key=active?(c.phase==='diagnose'?'validationNextDiagnosis':'validationNextRestore'):'validationNextConclusion';
 return '<div class="validation-status '+(pulse?'validation-pulse':'')+'" role="status"><span class="validation-status-mark" aria-hidden="true">✓</span><div><strong>'+safe(tr('validationFinished'))+'</strong><p>'+safe(tr(key))+'</p></div><div class="validation-sweep" aria-hidden="true"></div></div><div class="validation-links">'+button('validationView','trialResult','class="quiet"')+(!active&&s.model.result?button('validationWrite','trialConclusion','class="quiet"'):'')+'</div>';
}
import {consequenceMarkup} from './consequences.js';
