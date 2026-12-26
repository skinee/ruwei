import {OBJECTS,TYPES,FEATURES,AI_LABELS,PEERS} from './content.js';
import {currentSection,registrationReady,previousSection,draftRegistration} from './section-data.js';
import {auditCorrectionTrial,CHECK_OPTIONS,CUTOFFS,cutoffTrials,focusedAuditTrials,FOCUSED_AUDIT_ID,FOCUSED_AUDIT_CLUE} from './learning.js';
import {middleSlices} from './section-ui.js';
import {REVIEW_ACTIONS,activeHumanReviewCard,humanReviewCases} from './review-lab.js';
import {LOST_RECORDS} from './data-incident.js';
import {EXHIBITS,QUESTIONS,missionOptions,reportCounts} from './mission.js';
import {portraitMarkup} from './narrative-ui.js';
const safe=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export function cards(s,ui,requested){
 const {tr,button,field,primary,next}=ui, x=(k,p)=>safe(tr(k,p)), pages=[];
 const go=(id,key='shortGo')=>primary(key,'card:'+id), link=(id,key='shortBack')=>button(key,'card:'+id,'class="quiet"');
 const add=(id,title,body,actions)=>pages.push({id,title,body,actions});
 const p=v=>'<p>'+v+'</p>',grid=v=>'<div class="tile-grid">'+v+'</div>';
 const flag=(kind,id,checked,body,disabled=false)=>'<label class="tile"><input type="checkbox" data-'+kind+'="'+id+'" '+(checked?'checked ':'')+(disabled?'disabled':'')+'><span>'+body+'</span></label>';
 const pic=(n,option='',ref='')=>'<canvas width="660" height="280" data-section-view="'+n+'" data-section-option="'+option+'" data-section-reference="'+ref+'" role="img" aria-label="'+x('layer',{n})+'"></canvas>';
 const model=q=>'<canvas width="150" height="94" data-audit-model="'+q.id+'" role="img" aria-label="'+x('auditPicture',{id:q.id.toUpperCase()})+'"></canvas>';
 const checkOptions=page=>grid(CHECK_OPTIONS[page].map(key=>button(key,'learningCheck:'+page+'/'+key,'aria-pressed="'+(s.learning?.[page]===key)+'"')).join(''));
 const checkFeedback=(page,correct)=>s.learning?.[page]?'<p role="status">'+x(page+(s.learning[page]===correct?'Right':'Try'))+'</p>':'';
 const m=s.model,c=m.challenge,a=s.rebuttal,r=s.rebuild,o=OBJECTS.find(o=>o.id===s.selected)||OBJECTS[0];
 const record=s.mission??{};
 const course=s.course;
 const stamp=(key,id,label=id,pressed=record[key]===id)=>button(label,'missionRecord:'+key+'/'+id,'class="kind" aria-pressed="'+pressed+'"');
 const details=(key,body)=>'<details class="lesson-note"><summary>'+x(key)+'</summary>'+body+'</details>';
 const optional=body=>details('boardOptional',body);
 const terms=(...keys)=>details('termTap',keys.map(k=>p(x(k))).join(''));
 const layers=()=>'<div class="six exhibit-slices">'+r.placed.map(n=>'<div>'+x('layer',{n})+pic(n)+'</div>').join('')+'</div>';
 const counts=b=>'<div class="mini-results">'+['tp','fp','abstain'].map((k,i)=>'<div><b>'+['✓','×','?'][i]+' '+b.metrics[k]+'</b>'+x(['resultCorrect','resultWrong','resultAbstain'][i])+'</div>').join('')+'</div>';
 const resultKeys=['tp','fp','abstain'];
 const resultLabels=['resultCorrect','resultWrong','resultAbstain'];
 const matrix=(left,right,headers,keys,labels)=>'<table class="lesson-matrix"><thead><tr><td></td>'+headers.map(header=>'<th scope="col">'+header+'</th>').join('')+'</tr></thead><tbody>'+keys.map((k,i)=>'<tr><th scope="row">'+x(labels[i])+'</th><td>'+left.metrics[k]+'</td><td>'+right.metrics[k]+'</td></tr>').join('')+'</tbody></table>';
 const report=()=>m.result?p(x('reportResult',reportCounts(s))):p(x('reportScope'));
 let home='';
 if(s.step===1){
  const id=o.id.toUpperCase(),lab=s.labels[o.id],done=Object.keys(s.labels).length;
  const clues=s.observations?.[o.id]??[];
  const tags=TYPES.map(k=>'<button type="button" class="kind" data-act="label:'+k+'" draggable="true" data-specimen-label="'+k+'"><i class="shape '+k+'"></i>'+x(k)+'</button>').join('');
  const specimen='<div class="specimen-drop" data-specimen-drop>'+model(o)+'</div>';
  const clueButtons=FEATURES.map(f=>button(f,'observe:'+f,'class="clue-choice" aria-pressed="'+clues.includes(f)+'"')).join('');
  add('look',x('lookShape',{id}),specimen+grid(clueButtons)+'<p class="clue-status" role="status" id="clue-status">'+(clues.length?x('clueSaved',{n:clues.length}):'')+'</p>',link('shapeGuide','openShapeGuide')+go('kind','labelDecision'));
  add('shapeGuide',x('openShapeGuide'),grid(TYPES.map(type=>'<div>'+model(OBJECTS.find(sample=>sample.type===type))+'<strong>'+x(type)+'</strong>'+p(x(type+'Hint'))+'</div>').join(''))+terms('termCapillary','termCells'),link('look'));
  add('kind',x('pickKind',{id}),specimen+grid(tags)+(lab?p((lab.correct?'✓ ':'× ')+x(o.type+'Hint')):''),link('look')+(lab?(done===6?go('quality','checkLabels'):primary('nextSpecimen','nextObject')):''));
  if(done===6){
   const bad=OBJECTS.filter(q=>!s.labels[q.id].correct);
   add('quality',x('labelled')+' · 6/6',p(bad.length?x('incidentS1Count',{n:6-bad.length}):x('incidentS1Good'))+grid(bad.map(q=>'<button data-act="reviewSpecimen:'+q.id+'">↻ '+q.id.toUpperCase()+'</button>').join('')),link('kind')+go('shapeCheck','compareShapes'));
   add('shapeCheck',x('compareShapes'),grid(OBJECTS.slice(0,2).map(q=>'<div>'+model(q)+q.id.toUpperCase()+'</div>').join(''))+p(x('shapeCheckPrompt'))+checkOptions('shapeCheck')+checkFeedback('shapeCheck','lumen'),link('quality')+(s.learning?.shapeCheck==='lumen'?next():''));
  }
  home=done===6?'quality':lab?'kind':'look';
 }else if(s.step===2){
  add('gap',x('pickGap'),grid([3,5].map(n=>'<div>'+x('layer',{n})+pic(n)+'</div>').join(''))+['rescan','skip'].map(k=>'<button class="kind" data-act="choice:'+k+'" aria-pressed="'+(s.choice===k)+'">'+x(k)+' · '+x(k+'Info')+'</button>').join('')+terms('termSlices'),s.choice?go('why'):'');
  add('why',x('scanLog'),p(s.choice?x(s.choice):'')+missionOptions(s,'scanNote').map(k=>stamp('scanNote',k)).join('')+optional(field('shortReason','choiceReason',s.choiceReason)),link('gap')+next());
 }else if(s.step===3){
  const n=currentSection(s),ready=registrationReady(s,n),ref=previousSection(s,n);
  if(r.rescanPhase==='required')add('gapBlocked',x('returnGapTitle'),middleSlices(tr,{missing:true})+(course?.gapMarked?p(x('gapMarked')):p(x('returnGapBody'))),course&&!course.gapMarked?primary('gapMark','gapMark'):primary('returnScanner','returnScanner'));
  else if(r.rescanPhase==='scanner')add('scanner',x('acquireTitle'),grid([3,5].map(i=>'<div>'+x('layer',{n:i})+pic(i)+'</div>').join(''))+p(x('acquireBody')),primary('acquireMissing','acquireMissing'));
  else if(r.rescanPhase==='return')add('returnTower',x('acquireDone'),pic(4)+p(x('returnTowerBody')),primary('returnTower','returnTower'));
  else if(!n){
   if(course){
    add('done',x('gapCompareBefore'),middleSlices(tr,{missing:true}),go('gapCompare','gapReveal'));
    add('gapCompare',x('gapCompareAfter'),middleSlices(tr),link('done','gapCompareBefore')+(course.sliceEvidence?next():primary('gapSaveEvidence','gapSaveEvidence')));
   }else add('done',x('sectionFinish'),layers()+p(x(s.initialChoice==='skip'?'rebuildRecovered':'rebuildObserved')),next());
  }
  else if(n===5&&s.choice==='skip')add('align',x('tryGapTitle'),pic(5)+p(x('tryGapBody')),primary('tryGap','pickLayer:5'));
  else{
   const coach=course?.revision===2&&n===2;
   const instruction=n===1?'shortBase':ready?'shortGood':coach?'alignCoach':r.misaligned?'shortTilt':'shortAlign';
   const prompt=coach?'<div class="lesson-coach">'+portraitMarkup('forge',ready?'pleased':'talk')+p(x(instruction))+'</div>':p(x(instruction));
   add('align',x('layer',{n})+' / 6',prompt+'<div id="section-live">'+pic(n,n===1?'':draftRegistration(s,n),ref||'')+'</div>'+(ready?'':'<input type="range" min="0" max="6" step="1" value="'+draftRegistration(s,n)+'" aria-label="'+x('sectionAdjust')+'" data-section-adjust>'+(r.lastRegistration?.layer===n?'<p id="section-feedback" role="status">'+x('shortBad')+'</p>':'')),link('reference','sectionSpecimens')+(ready?(r.misaligned?primary('alignPlate','layer:3'):primary('sectionInstall','pickLayer:'+n,{n})):primary('sectionConfirm','register')));
  }
  if(n&&!['required','scanner','return'].includes(r.rescanPhase)&&!(n===5&&s.choice==='skip'))add('reference',x('sectionSpecimens'),'<div class="six">'+['v1','g1','n1'].map((id,i)=>'<div><canvas width="150" height="78" data-section-specimen="'+id+'"></canvas>'+x(TYPES[i])+'</div>').join('')+'</div>'+(ref?p(x('sectionReference',{n:ref}))+pic(ref):''),link(pages[0].id));
 }else if(s.step===4&&course?.revision===2){
  const item=AI_LABELS.find(label=>label.id===FOCUSED_AUDIT_ID);
  const corrected=course.focusedLabel==='capillary';
  const foundClue=course.focusedClue===FOCUSED_AUDIT_CLUE;
  const intake=course.focusedClue?'':' audit-intake';
  const specimen='<div class="audit-single'+intake+'">'+model(item)+'<div class="audit-label"><b>'+item.id.toUpperCase()+' · '+x(corrected?course.focusedLabel:item.label)+'</b><small>'+x(corrected?'auditConfirmedLabel':'confidence')+(corrected?'':' '+item.confidence+'%')+'</small></div></div>';
  const choice=(key,action,selected)=>button(key,action,'class="kind" aria-pressed="'+selected+'"');
  const feedback=key=>'<p role="status">'+x(key)+'</p>';
  home=corrected?'focusedResult':'focusedClue';
  const clues=grid(FEATURES.map(f=>choice(f,'focusedClue:'+f,course.focusedClue===f)).join(''));
  const labels=grid(TYPES.map(type=>choice(type,'focusedLabel:'+type,course.focusedLabel===type)).join(''));
  const correctLabel=foundClue?'<section class="audit-label-pick">'+feedback('auditFoundLumen')+(corrected?'':labels)+(course.focusedLabel&&!corrected?feedback('auditTryLabel'):'')+'</section>':clues+(course.focusedClue?feedback('auditTryClue'):'');
  add('focusedClue',x(foundClue?'auditNewLabel':'auditFindClue'),specimen+correctLabel,corrected?go('focusedResult','auditTrialCheck'):'');
  if(corrected){
   const {before,after,cutoffs,change,reviewItem}=focusedAuditTrials(s.choice);
   const sampleReading=(key,result)=>'<div><strong>'+x(key)+'</strong>'+p(x(result.prediction??'auditTrialNoLabel')+' · '+result.confidence+'%')+'</div>';
   const sample=change?'<section class="audit-example"><strong>'+x('auditTrialExample')+'</strong>'+grid(sampleReading('auditTrialBefore',change.before)+sampleReading('auditTrialAfter',change.after))+p(x('auditReferenceLabel',{label:tr(change.after.truth)}))+'</section>':'';
   add('focusedResult',x('auditCorrectionResult'),sample+details('auditAllResults',matrix(before,after,[x('auditTrialBefore'),x('auditTrialAfter')],resultKeys,resultLabels)),link('focusedClue')+go('focusedCutoff','auditTryCutoff'));
   const chosen=course.focusedCutoff;
   const compared=CUTOFFS.every(value=>course.focusedCutoffsSeen?.includes(value));
   const selectedResult=cutoffs[CUTOFFS.indexOf(chosen)];
   const switcher=grid(CUTOFFS.map(value=>'<button type="button" class="kind" data-act="focusedCutoff:'+value+'" aria-pressed="'+(chosen===value)+'">'+value+'%</button>').join(''));
   const lane=(items,label)=>'<div class="audit-sort-lane"><strong>'+items.length+' · '+x(label)+'</strong><div class="audit-sort-tokens" aria-hidden="true">'+items.map((_,i)=>'<i style="--token:'+i+'"></i>').join('')+'</div></div>';
   const results=selectedResult?.slices.flatMap(slice=>slice.items)??[];
   const sort=selectedResult?'<div class="audit-sort">'+lane(results.filter(item=>item.prediction),'auditSortAccepted')+lane(results.filter(item=>!item.prediction),'auditSortReview')+'</div>':'';
   const assign=compared&&reviewItem?'<strong>'+x('auditReviewSample',{score:reviewItem.confidence})+'</strong>'+grid(choice('auditSendAI','focusedReview:ai',course.focusedReview?.answer==='ai')+choice('auditSendHuman','focusedReview:human',course.focusedReview?.answer==='human'))+(course.focusedReview&&!course.focusedReview.correct?feedback('auditRouteTry'):''):feedback('auditCompareCutoffs');
   const cases=humanReviewCases(s.choice);
   const firstReview=activeHumanReviewCard(course,cases);
   add('focusedCutoff',x('auditTryCutoff'),switcher+sort+assign,link('focusedResult')+(course.focusedReview?.correct?go(firstReview,'humanReviewOpen'):''));
   if(course.focusedReview?.correct){
    home=firstReview;
    for(const [i,sample] of cases.entries()){
     if(i>0&&!course.humanReviews?.[cases[i-1].id]?.complete)break;
     const review=course.humanReviews?.[sample.id];
     const picture='<canvas class="review-picture" width="320" height="160" data-review-specimen="'+sample.art+'" role="img" aria-label="'+x(sample.clue)+'"></canvas>';
     const route=i===0?'<span class="audit-review-route'+(!review?' audit-intake':'')+'">'+x(course.focusedReview.answer==='human'?'auditSortReview':'auditReviewSpotCheck')+'</span>':'';
     const caption='<div><strong>'+x('humanReviewCandidate',{label:tr(sample.candidate)})+'</strong>'+route+'</div>';
     const buttons='<div class="tile-grid review-decisions">'+REVIEW_ACTIONS.map(action=>choice('humanReview_'+action,'humanReview:'+sample.id+'/'+action,review?.action===action)).join('')+'</div>';
     const labels=review?.action==='correct'?'<strong>'+x('auditChangeLabel')+'</strong>'+grid(TYPES.map(type=>choice(type,'humanReview:'+sample.id+'/correct/'+type,review.label===type)).join('')):'';
     const status=review?.complete
      ?'<p class="human-review-stamp" role="status">'+x('humanReviewSaved_'+review.action,review.label?{label:tr(review.label)}:{})+'</p>'
      :review&&(review.action!=='correct'||review.label)?feedback(sample.hint):'';
     const forward=review?.complete?(i===cases.length-1?next():go('humanReview'+(i+1),'humanReviewNext')):'';
     const hint=review?.complete?'':details('auditLookClue',p(x(sample.clue)));
     add('humanReview'+i,x('humanReviewProgress',{n:i+1,total:cases.length}),'<div class="human-review-sample">'+picture+caption+'</div>'+(review?.complete?'':buttons+labels)+status+hint,link(i?'humanReview'+(i-1):'focusedCutoff')+forward);
    }
   }
  }
 }else if(s.step===4){
  if(!a.submitted){
   const firstUnreviewed=AI_LABELS.findIndex(q=>!a.decisions?.[q.id]);
   const canSubmit=firstUnreviewed===-1||!Object.keys(a.decisions??{}).length&&a.selected.length>=2;
   home=firstUnreviewed===-1?'reason':'sample'+firstUnreviewed;
   AI_LABELS.forEach((q,i)=>{
    const choice=a.decisions?.[q.id]??(a.selected.includes(q.id)?'suspect':'');
    const decide=(key,act,value)=>button(key,act+':'+q.id,'class="audit-choice" aria-pressed="'+(choice===value)+'"');
    add('sample'+i,x('auditOne',{n:i+1,total:AI_LABELS.length}),'<div class="audit-single">'+model(q)+'<div class="audit-label"><b>'+q.id.toUpperCase()+' · '+x(q.label)+'</b><small>'+x('confidence')+' '+q.confidence+'%</small></div></div>'+p(x('auditAsk'))+'<div class="audit-options">'+decide('auditAccept','auditKeep','accept')+decide('auditSuspect','auditQuestion','suspect')+'</div>'+(!i?terms('termScores'):''),(i?link('sample'+(i-1)):'')+'<span class="audit-counter">'+x('auditCount',{n:a.selected.length})+'</span>');
   });
   add('reason',x('tagEvidence'),p(x('auditCount',{n:a.selected.length})+(a.selected.length?' · '+a.selected.join(' · ').toUpperCase():''))+grid(['v1','g2'].map((id,i)=>'<div>'+model({id})+stamp('auditClue',i?'clueG2':'clueV1')+'</div>').join(''))+optional(field('auditReason','rebuttal.reason',a.reason,'auditEvidencePrompt')),link('sample5')+(canSubmit?primary('submitAudit','auditSubmit'):go('sample'+firstUnreviewed,'auditRecheck')));
  }
  if(a.submitted){
   home='review';
   const mistakes=AI_LABELS.filter(q=>q.label!==OBJECTS.find(o=>o.id===q.id).type);
   mistakes.forEach((q,i)=>{
    const truth=OBJECTS.find(o=>o.id===q.id).type;
    const found=mistakes.filter(q=>a.selected.includes(q.id)).length;
    const fix='fix'+q.id.toUpperCase();
    const savedFix=record[fix]===truth;
    add(i?'review1':'review',x('auditReviewTitle')+' · '+(i+1)+'/2','<div class="audit-single">'+model(q)+'<div class="audit-label"><b>'+q.id.toUpperCase()+' · '+q.confidence+'%</b><small>× AI: '+x(q.label)+'</small><strong>✓ '+x(truth)+'</strong></div></div>'+p(x(truth+'Hint'))+(i?p(x('auditResult',{found,extra:a.selected.length-found})):'')+(savedFix?'':primary('mapFixLabel','missionRecord:'+fix+'/'+truth,{label:tr(truth)})),(i?link('review'):'')+(savedFix?go(i?(course?'auditTrial':'features'):'review1',i?(course?'auditTrialCheck':'setupModel'):'shortGo'):''));
   });
   if(course&&record.fixV1&&record.fixG2){
    if(course.auditPrediction){
     const {before,after,example}=auditCorrectionTrial(s);
     const label=item=>x(item.prediction??'auditTrialNoLabel');
     const outcome=(key,result)=>'<div><strong>'+x(key)+'</strong>'+p(x('auditTrialCount',{n:result.metrics.tp,total:result.metrics.total}))+'</div>';
     const predictionMatches=(after.metrics.tp>before.metrics.tp)===(course.auditPrediction==='more');
     const sample=example?'<div class="audit-trial-sample"><strong>'+x('auditTrialExample')+'</strong>'+p(label(example.before)+' → '+label(example.after))+'</div>':'';
     add('auditTrial',x('auditTrialCheck'),p(x('auditTrialDataset'))+grid(outcome('auditTrialBefore',before)+outcome('auditTrialAfter',after))+sample+p(x(predictionMatches?'auditTrialMatch':'auditTrialDifferent')),link('review1')+go('features','setupModel'));
    }else{
     add('auditTrial',x('auditTrialTitle'),p(x('auditTrialDataset'))+grid(button('auditTrialMore','auditCorrection:more','class="kind"')+button('auditTrialNoMore','auditCorrection:sameOrFewer','class="kind"')),link('review1'));
    }
   }
   const featurePage=(id,keys,n,back,action)=>add(id,x('featurePart'+n),grid(keys.map(f=>flag('feature',f,m.features.includes(f),x(f)+'<small class="feature-clue">'+x(f+'Help')+'</small>',m.features.length>=3&&!m.features.includes(f))).join(''))+p(x('featureCount',{n:m.features.length})),link(back)+action);
   featurePage('features',FEATURES.slice(0,2),1,'review1',go('features2'));
   featurePage('features2',FEATURES.slice(2),2,'features',m.features.length>=2?go('cut'):'');
   add('cut',x('shortThreshold'),'<strong id="threshold-value">'+m.threshold+'%</strong><input type="range" min="50" max="99" value="'+m.threshold+'" data-threshold aria-label="'+x('threshold')+'">'+p(x('shortCut'))+p(x('unseenPractice'))+p(x('localTrialNote'))+terms('termScores'),link('features2')+primary(c?.phase==='ready'?'firstTest':'run','run'));
   if(['diagnose','restore'].includes(c?.phase)){
    pages.length=0;home=c.phase==='restore'?'restore':'ownBaseline';
    const originalInfo=x('ownDataSummary',{labels:c.original.metrics.labelsCount,layers:c.original.metrics.layers});
    if(c.phase==='diagnose'){
     add('ownBaseline',x('ownTrialTitle'),p(originalInfo)+'<div class="gap-strip" aria-label="'+originalInfo+'">'+[1,2,3,4,5,6].map(n=>'<b'+(n===4&&c.original.metrics.layers===5?' class="missing"':'')+'>'+n+(n===4&&c.original.metrics.layers===5?' ?':c.original.metrics.layers>=5?' ✓':' ?')+'</b>').join('')+'</div>'+counts(c.original)+p(x('copyExperiment')),go('alarm','makeCopyTrial'));
     add('alarm',x('incidentTitle'),p(x('copyOnly'))+counts(c.backup),link('ownBaseline')+go('backupEvidence','auditInspectData'));
     add('backupEvidence',x('auditInspectData'),'<div class="incident-slots" aria-label="'+x('incidentMissing')+'">'+AI_LABELS.map(q=>'<span class="'+(LOST_RECORDS.includes(q.id)?'lost':'')+'">'+q.id.toUpperCase()+(LOST_RECORDS.includes(q.id)?' ×':' ✓')+'</span>').join('')+'</div>'+p(x('shortMissing'))+p(x('sameLayers',{layers:c.original.metrics.layers})),link('alarm')+go('diagnose','findCause'));
    }
    if(c.phase==='diagnose')add('diagnose',x('incidentQuestion'),['Missing','Threshold','Camera'].map(k=>button('incidentCause'+k,'incidentDiagnose:'+k.toLowerCase(),'class="kind"')).join('')+(c.answer?p(x('incidentTryAgain')):''),link('backupEvidence'));
    else add('restore',x('restoreTitle'),p(originalInfo)+p(x('shortRestore'))+p(c.features.map(f=>x(f)).join(' · ')+' · '+c.threshold+'%'),primary('incidentRestore','incidentRestore'));
   }else if(m.result){
    home=c?.restored?'compare':'result';
    const compareFrom=c?.restored?'compareOutcome':'result';
    if(c?.restored){
     const headers=[x('incidentBackup'),x('incidentOwn')];
     const delta='<div class="consequence-retest">'+p(x('sceneRetestLabels',{before:c.backup.metrics.labelsCount,after:c.restored.metrics.labelsCount}))+p(x('sceneRetestCounts',{before:c.backup.metrics.tp,after:c.restored.metrics.tp}))+'</div>';
     add('compare',x('incidentCompare'),delta+matrix(c.backup,c.restored,headers,['labelsCount','layers'],['dataRecords','dataLayers'])+p(x('compareFixed')),go('compareOutcome','auditSeeOutcome'));
     add('compareOutcome',x('shortCompare'),matrix(c.backup,c.restored,headers,resultKeys,resultLabels)+'<div class="minor">'+link('result','shortMore')+'</div>',link('compare')+go('cutoffPredict','tryCutoff'));
    }
    add('result',x('validationFinished'),counts(m.result)+p(m.features.map(f=>x(f)).join(' · ')+' · '+m.threshold+'%')+'<div class="minor">'+(c?.restored?link('compare','shortCompareLink'):!c?link('legacy','incidentLegacy'):'')+link('details','shortMore')+'</div>',link('features','shortAdjust')+go(c?.restored?'compareOutcome':'write',c?.restored?'auditSeeOutcome':'validationWrite'));
    if(!c)add('legacy',x('incidentLegacy'),p(x('copyExperiment')),link('result')+primary('incidentLegacy','incidentLegacy'));
    if(c?.restored){
     add('cutoffPredict',x('tryCutoff'),p(x('cutoffPrompt',{low:CUTOFFS[0],high:CUTOFFS[1]}))+checkOptions('cutoffPredict'),link(compareFrom));
     if(s.learning?.cutoffPredict){
      const [low,high]=cutoffTrials(s);
      const clue=low.slices.flatMap(slice=>slice.items).find(item=>item.prediction&&item.confidence<high.threshold);
      add('cutoffOutcome',x('cutoffOutcomeTitle'),matrix(low,high,CUTOFFS.map(value=>value+'%'),resultKeys,resultLabels)+p(x(s.learning.cutoffPredict==='moreAbstain'?'cutoffRight':'cutoffTry'))+p(x(clue?'cutoffExample':'cutoffUnchanged',{score:clue?.confidence})),link('cutoffPredict')+go('write','validationWrite'));
     }
    }
    const evidence=c?.restored? p(x('writeEvidence',{copy:c.backup.metrics.tp,own:c.restored.metrics.tp,total:c.restored.metrics.total})):'';
    const findings=c?.restored?['resultMore','resultSame','resultFewer']:['resultNeedsReview'];
    add('write',x(c?.restored?'shortWrite':'writeLegacy'),evidence+findings.map(k=>stamp('finding',k)).join('')+optional(field('conclusion','model.conclusion',m.conclusion,'conclusionPlaceholder')),link(s.learning?.cutoffPredict&&c?.restored?'cutoffOutcome':compareFrom)+next());
    const b=m.result.metrics;
    add('details',x('shortModel'),['dataQuality','modelPerformance','resolution','fp','fn'].map((k,i)=>p(x(k)+' · '+b[k]+(i<3?'%':''))).join(''),link('result')+go('slice0','shortMore'));
    m.result.slices.forEach((sl,i)=>add('slice'+i,x('slice',{n:i+1}),sl.items.map(it=>p(x(it.truth)+' → '+x(it.prediction??'abstain')+' · '+it.confidence+'%')).join(''),link(i?'slice'+(i-1):'details')+go(i<2?'slice'+(i+1):'history')));
    add('history',x('shortLog'),(m.history||[]).map((v,i)=>p('#'+(i+1)+' · '+v.threshold+'%　✓ '+v.metrics.tp+'　× '+v.metrics.fp+'　? '+v.metrics.abstain)).join(''),link('result'));
   }
  }
 }else if(s.step===5){
  home='board';
  const exhibitTitles=['reportMap','reportLabels','reportTest'];
  const added=id=>record.exhibits?.includes(id);
  add('board',x('reportBoard'),p(x('reportBoardHint'))+'<div class="exhibit-grid">'+EXHIBITS.map((id,i)=>button(exhibitTitles[i],'card:e'+i,'class="exhibit-tile" data-collected="'+!!added(id)+'"')).join('')+'</div>',EXHIBITS.every(added)?next('submitEvidence'):'');
  const corrected=['V1','G2'].filter(id=>record['fix'+id]).map(id=>id+' → '+x(record['fix'+id]));
  const labelBook=grid(OBJECTS.map(o=>'<figure>'+model(o)+'<figcaption>'+o.id.toUpperCase()+' · '+x(s.labels[o.id]?.type??'notLabelled')+'</figcaption></figure>').join(''))
    +(corrected.length?p(x('reportCorrections')+' · '+corrected.join(' / ')):'');
  const humanRecords=Object.values(course?.humanReviews??{}).filter(review=>review.complete).length;
  const previews=[layers()+(course?.sliceEvidence?p(x('reportSliceAttached')):''),labelBook,m.result?counts(m.result)+(course?.focusedLabel==='capillary'?p(x('auditReportDataset')):report())+(humanRecords?p(x('humanReviewReport',{n:humanRecords})):''):report()];
  ['seen','therefore','judge'].forEach((k,i)=>{
    const id=EXHIBITS[i];
    add('e'+i,x(exhibitTitles[i]),previews[i]+optional(field(k,'evidence.'+k,s.evidence[k],k+'Placeholder')),link('board')+(added(id)?p(x('reportAdded')):primary('reportAdd','missionRecord:exhibit/'+id)));
  });
 }else if(s.step===6){
  home='call';
  add('call',x('reportWall'),'<div class="exhibit-call">'+portraitMarkup('quill','talk')+'<div><strong>'+x('npcQuill')+'</strong>'+p(x('reportAsk'))+'</div></div><div class="visitor-questions">'+QUESTIONS.map(k=>button(k+'Q','missionRecord:visitor/'+k,'class="kind" aria-pressed="'+(record.visitor===k)+'"')).join('')+'</div>'+(QUESTIONS.includes(record.visitor)?'<blockquote class="peer-paper"><p>'+x(record.visitor+'A')+'</p></blockquote>':''),link('peer0','peerExamples')+(record.visitor?next():''));
  const peerTabs=(active)=>'<nav class="peer-tabs" aria-label="'+x('peerExamples')+'">'+PEERS.map((_,i)=>button('peerTab','card:peer'+i,'class="quiet" aria-pressed="'+(i===active)+'"',{n:i+1})).join('')+'</nav>';
  PEERS.forEach((k,i)=>add('peer'+i,x('peerExamples'),peerTabs(i)+'<blockquote class="peer-paper"><span>'+x(['peerTopicA','peerTopicB','peerTopicC'][i])+'</span><p>'+x(k)+'</p></blockquote>',primary('shortWall','peer:'+k)));
  add('reply',x('response'),'<blockquote class="peer-paper compact"><p>'+x(s.wall.peer||'peerA')+'</p></blockquote>'+field('response','wall.response',s.wall.response,'responsePlaceholder'),link('peer'+Math.max(0,PEERS.indexOf(s.wall.peer)))+next());
 }else if(s.step===7){
  home='publish';
  const verified=!course||course.reportSlice===4;
  const traceLumen=course?.revision===2;
  const proof=course?(verified?'<p role="status">'+x(traceLumen?'reportTraceRight':'reportSliceAttached')+'</p>':middleSlices(tr,{action:'reportSlice',selected:course.reportSlice,lumenTrace:traceLumen})+(course.reportSlice?'<p role="status">'+x(traceLumen?'reportTraceTry':'reportSliceTry')+'</p>':'')):'';
  const display='<canvas width="1000" height="470" data-ending-art="slices" role="img" aria-label="'+x('reportMap')+'"></canvas>';
  add('publish',x(verified?'reportTitle':traceLumen?'reportTraceQuestion':'reportSliceQuestion'),proof+(verified?display+details('reportMap',layers())+details('boundaryTitle',report()+p(x('reportLimit'))):''),verified?link('transfer','transferTitle')+primary('reportPublish','missionRecord:publish/submitMap'):'');
  add('transfer',x('transferTitle'),p(x('transferPrompt'))+checkOptions('transfer')+checkFeedback('transfer','inspectShape'),s.learning?.transfer==='inspectShape'?go('think'):'');
  add('think',x('shortTicket'),field('shortAnswer','ticket.answer',s.ticket.answer),link('transfer')+go('future'));
  add('future',x('s7'),field('ticketNext','ticket.next',s.ticket.next),link('think')+next('ticketSubmit'));
 }
 if(s.step===4&&!a.submitted&&/^pair[0-2]$/.test(requested??''))requested='sample'+(Number(requested.slice(-1))*2);
 if(s.step===4&&course?.revision===2&&requested==='focusedLabel')requested='focusedClue';
 const page=pages.find(q=>q.id===requested)||pages.find(q=>q.id===home)||pages[0];
 const phase=/^(sample|reason|review)/.test(page.id)?0:/^(features2?|cut)$/.test(page.id)?1:2;
 const progress=s.step===4&&course?.revision!==2?'<nav class="audit-phases" aria-label="'+x('auditProgress')+'">'+['auditPhase1','auditPhase2','auditPhase3'].map((k,i)=>'<span class="'+(i===phase?'active':i<phase?'passed':'')+'" '+(i===phase?'aria-current="step"':'')+'>'+x(k)+'</span>').join('')+'</nav>':'';
 return {id:page.id,html:'<section class="lesson" data-page="'+page.id+'">'+progress+'<h1>'+page.title+'</h1><div class="lesson-body">'+page.body+'</div><footer>'+page.actions+'</footer></section>'};
}
