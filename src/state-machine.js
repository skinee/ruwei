import {makeDataTrial,restoreDataTrial,migrateDataTrial,DIAGNOSES,LOST_RECORDS} from './data-incident.js';
import {ENDING_PAGES,endingProgress} from './ending-data.js';
import {currentSection,correctRegistration,registrationReady,draftRegistration} from './section-data.js';
import {VERSION,OBJECTS,FEATURES,AI_LABELS,TYPES} from './content.js';
import {auditCorrectionTrial,CHECK_OPTIONS,CUTOFFS,FOCUSED_AUDIT_CLUE,focusedAuditTrials} from './learning.js';
import {pendingFieldLesson} from './journey.js';
import {EXHIBITS,missionOptions,resultFinding} from './mission.js';
import {FOLLOWUP_ANSWERS,FOLLOWUP_TOOLS,REVIEW_ACTIONS,humanReviewCases,humanReviewComplete} from './review-lab.js';
export const STORAGE_KEY='ruwei.session';
export const LANG_KEY='ruwei.lang';
const blank=()=>({schemaVersion:1,contentVersion:VERSION,studentRef:'RW-'+(globalThis.crypto?.randomUUID?.()??Math.random().toString(36).slice(2)).replaceAll('-','').slice(0,12).toUpperCase(),step:0,completed:[],paused:false,activeSeconds:0,simulatedSeconds:0,labels:{},observations:{},selected:'v1',choice:null,choiceReason:'',rebuild:{placed:[],misaligned:false,fixed:false,gapFailure:false,bridge:false,rollbacks:0,registration:{}},rebuttal:{selected:[],decisions:{},reason:'',submitted:false},model:{features:[],threshold:80,result:null,conclusion:'',challenge:{phase:'ready'}},evidence:{seen:'',therefore:'',judge:'',saved:false},wall:{peer:null,response:''},ticket:{answer:'',next:''},ending:{page:0,read:false,single:true},hints:0,trace:[]});
export class StateMachine {
  constructor(storage=globalThis.localStorage,onError=()=>{}) {
    this.storage=storage; this.onError=onError; this.data=blank(); this.hasSaved=false;
    try {const raw=storage?.getItem(STORAGE_KEY); if(raw){const old=JSON.parse(raw); if(old.schemaVersion===1&&old.contentVersion===VERSION&&Number.isInteger(old.step)&&old.step>=0&&old.step<=8){if(old.ending&&!old.ending.single){old.ending.page=(old.ending.page||0)*2;old.ending.single=true;}this.data=old;
      old.initialChoice??=old.choice;
      if(old.course&&!old.course.revision&&(old.step<4||old.step>4&&old.step<8&&!old.course.reportSlice)){
        old.course.revision=2;
      }
      if(old.step===3&&old.choice==='skip'&&old.rebuild.gapFailure){
        old.rebuild.bridge=false;old.rebuild.placed=old.rebuild.placed.filter(n=>n<4);old.rebuild.rescanPhase??='required';
      }
      if(old.step<4||old.step===4&&!old.model.result)old.model.challenge??={phase:'ready'};this.hasSaved=true;if(migrateDataTrial(old))this.record('data_trial_migrated',{design:old.model.challenge.design,originalLayers:old.model.challenge.original.metrics.layers});}}}catch{this.onError();}
  }
  save(){try{this.storage?.setItem(STORAGE_KEY,JSON.stringify(this.data));this.hasSaved=true;}catch{this.onError();}}
  record(event,detail={}){this.data.trace.push({event,step:'S'+this.data.step,activeSeconds:this.data.activeSeconds,...detail});this.save();}
  start({fieldLessons=false,course=false}={}){
    this.data=blank();
    if(fieldLessons)this.data.fieldLessons={};
    if(course)this.data.course={revision:2};
    this.record('start');this.advance();
  }
  resume(){this.data.paused=false;this.record('resume');}
  pause(){this.data.paused=true;this.record('pause');}
  tick(){if(this.data.step>0&&this.data.step<8&&!this.data.paused){this.data.activeSeconds++;if(this.data.activeSeconds%5===0)this.save();}}
  select(id){if(OBJECTS.some(o=>o.id===id)){this.data.selected=id;this.record('inspect',{objectId:id});}}
  observe(id,feature){if(this.data.step!==1||!OBJECTS.some(o=>o.id===id)||!FEATURES.includes(feature))return;this.data.observations??={};const list=this.data.observations[id]??=[];this.data.observations[id]=list.includes(feature)?list.filter(f=>f!==feature):[...list,feature];this.record('observe_feature',{objectId:id,feature,selected:this.data.observations[id].includes(feature)});}
  label(id,type){if(this.data.step!==1||!OBJECTS.some(o=>o.id===id)||!OBJECTS.some(o=>o.type===type))return;const correct=OBJECTS.find(o=>o.id===id).type===type;this.data.labels[id]={type,correct};this.record('label',{objectId:id,label:type,correct});}
  choice(value){if(this.data.step!==2||!['rescan','skip'].includes(value))return;this.data.choice=value;this.data.initialChoice=value;this.data.simulatedSeconds=value==='rescan'?180:0;this.record('gap_choice',{choice:value,simulatedSeconds:this.data.simulatedSeconds});}
  adjustSection(value){
    const s=this.data,n=currentSection(s),r=s.rebuild,v=Number(value);
    if(!n||n===1||!Number.isInteger(v)||v<0||v>6||registrationReady(s,n)||(s.choice==='skip'&&r.gapFailure||r.rescanPhase==='return'))return;
    r.registrationDraft??={};r.registrationDraft[n]=v;
    if(r.lastRegistration?.layer===n)delete r.lastRegistration;
    this.save();
  }
  registerSection(option=draftRegistration(this.data,currentSection(this.data))){
    const s=this.data,n=currentSection(s),r=s.rebuild;
    if(!n||n===1||!Number.isInteger(option)||option<0||option>6||(s.choice==='skip'&&r.gapFailure||r.rescanPhase==='return'))return false;
    r.registration??={};
    const correct=option===correctRegistration(n);
    if(correct)r.registration[n]=option;else delete r.registration[n];
    r.lastRegistration={layer:n,option,correct};
    this.record('section_registration',{layer:n,option,correct});
    return correct;
  }
  place(){
    if(this.data.step!==3)return;
    const r=this.data.rebuild;
    if(r.misaligned&&!r.fixed||r.rescanPhase==='return'||r.gapFailure&&this.data.choice==='skip')return;
    const layers=this.data.choice==='skip'?[1,2,3,5,6]:[1,2,3,4,5,6];
    const n=layers.find(x=>!r.placed.includes(x));if(!n)return;
    if(n===5&&this.data.choice==='skip'){
      r.gapFailure=true;r.bridge=false;r.rescanPhase='required';r.rollbacks++;this.record('rebuild_rollback',{layer:4,reason:'missing',checkpoint:3});return 'gapCollapse';
    }
    if(!registrationReady(this.data,n))return 'registrationRequired';
    if(n===3&&!r.fixed){r.misaligned=true;r.rollbacks++;delete r.registration?.[3];delete r.registrationDraft?.[3];delete r.lastRegistration;this.record('rebuild_rollback',{layer:3,reason:'misaligned',checkpoint:2});return 'misaligned';}
    r.placed.push(n);this.record('rebuild_place',{layer:n});return 'place';
  }
  fix(layer){const r=this.data.rebuild;if(this.data.step===3&&layer===3&&r.misaligned&&!r.fixed&&registrationReady(this.data,3)){r.fixed=true;r.misaligned=false;r.placed.push(3);this.record('rebuild_fix',{layer:3});return true;}return false;}
  bridge(){return false;} // A support cannot replace an observation.
  markGap(){
    const {step,course,rebuild}=this.data;
    if(step!==3||!course||rebuild.rescanPhase!=='required'||course.gapMarked)return false;
    course.gapMarked=true;
    this.record('gap_marked_unknown',{layer:4});
    return true;
  }
  recordSliceEvidence(){
    const {step,course,rebuild}=this.data;
    if(step!==3||!course||!rebuild.placed.includes(4)||rebuild.placed.length!==6||course.sliceEvidence)return false;
    course.sliceEvidence=true;
    this.record('slice_evidence_saved',{layer:4});
    return true;
  }
  arriveScanner(){const d=this.data,r=d.rebuild;if(d.step!==3||d.choice!=='skip'||!r.gapFailure||r.rescanPhase!=='required'||(d.course&&!d.course.gapMarked))return false;r.rescanPhase='scanner';this.record('return_to_scanner');return true;}
  rescanMissing(){const d=this.data,r=d.rebuild;if(d.step!==3||d.choice!=='skip'||r.rescanPhase!=='scanner')return false;d.initialChoice='skip';d.choice='rescan';d.simulatedSeconds=180;r.rescanPhase='return';r.bridge=false;r.placed=r.placed.filter(n=>n<4);for(const n of [4,5,6]){delete r.registration?.[n];delete r.registrationDraft?.[n];}delete r.lastRegistration;this.record('missing_slice_acquired',{layer:4,simulatedSeconds:180});return true;}
  arriveRebuild(){const d=this.data,r=d.rebuild;if(d.step!==3||r.rescanPhase!=='return')return false;r.rescanPhase='complete';this.record('rebuild_resumed',{checkpoint:3});return true;}
  toggleAudit(id){if(this.data.step!==4||this.data.rebuttal.submitted&&this.data.model.challenge&&this.data.model.challenge.phase!=='ready'||!AI_LABELS.some(a=>a.id===id))return;const a=this.data.rebuttal;a.selected=a.selected.includes(id)?a.selected.filter(x=>x!==id):[...a.selected,id];a.submitted=false;this.record('audit_toggle',{objectId:id,selected:a.selected.includes(id)});}
  decideAudit(id,suspect){const a=this.data.rebuttal;if(this.data.step!==4||a.submitted||!AI_LABELS.some(q=>q.id===id))return false;a.selected=a.selected.filter(q=>q!==id);if(suspect)a.selected.push(id);a.decisions??={};a.decisions[id]=suspect?'suspect':'accept';this.record('audit_decision',{objectId:id,decision:a.decisions[id]});return true;}
  submitAudit(){
    const d=this.data,a=d.rebuttal;
    const reviewed=Object.keys(a.decisions??{}).length;
    // Older sessions could flag labels directly without recording all six decisions.
    if(d.step!==4||a.submitted||(!a.reason.trim()&&!d.mission?.auditClue)||(reviewed?reviewed!==AI_LABELS.length:a.selected.length<2))return false;
    a.submitted=true;
    this.record('audit_submit',{selected:[...a.selected],found:a.selected.filter(id=>['v1','g2'].includes(id)).length});
    return true;
  }
  answerCheck(page,answer){
    const d=this.data,step={shapeCheck:1,cutoffPredict:4,transfer:7}[page];
    if(d.step!==step||!CHECK_OPTIONS[page]?.includes(answer))return false;
    if(page==='shapeCheck'&&OBJECTS.some(o=>!d.labels[o.id]))return false;
    if(page==='cutoffPredict'&&!d.model.result)return false;
    d.learning??={};
    if(d.learning[page]!==answer){
      d.learning[page]=answer;
      this.record('learning_check',{page,answer});
    }
    return true;
  }
  toggleFeature(id){if(!FEATURES.includes(id)||['diagnose','restore'].includes(this.data.model.challenge?.phase))return;const m=this.data.model;if(m.features.includes(id))m.features=m.features.filter(x=>x!==id);else if(m.features.length<3)m.features.push(id);else return;m.result=null;this.record('feature_toggle',{feature:id,selected:m.features.includes(id)});}
  threshold(value){if(['diagnose','restore'].includes(this.data.model.challenge?.phase))return;const n=Number(value),next=Number.isFinite(n)?Math.max(50,Math.min(99,Math.round(n))):80;if(next===this.data.model.threshold)return;this.data.model.threshold=next;this.data.model.result=null;this.record('threshold',{value:next});}
  beginDataTrial(){
    const d=this.data,m=d.model;
    if(d.step!==4||!d.rebuttal.submitted||m.features.length<2||m.challenge?.phase!=='ready')return false;
    m.challenge=makeDataTrial(d);m.result=null;
    this.record('data_backup_trial',{dataset:'comparison_copy',missingRecords:[...LOST_RECORDS],missingLayer:null,originalMetrics:m.challenge.original.metrics,features:m.challenge.features,threshold:m.challenge.threshold,metrics:m.challenge.backup.metrics});return true;
  }
  diagnoseDataTrial(answer){
    const m=this.data.model,c=m.challenge;
    if(this.data.step!==4||c?.phase!=='diagnose'||!DIAGNOSES.includes(answer))return false;
    c.answer=answer;if(answer==='missing')c.phase='restore';
    this.record('data_backup_diagnosis',{answer,correct:answer==='missing'});return answer==='missing';
  }
  finishDataTrial(){
    const d=this.data,m=d.model,c=m.challenge;
    if(d.step!==4||!d.rebuttal.submitted||c?.phase!=='restore')return false;
    const result=restoreDataTrial(d,c);c.restored=result;c.phase='complete';
    this.validation(result);
    this.record('data_backup_restored',{metrics:result.metrics,backupMetrics:c.backup.metrics,features:c.features,threshold:c.threshold});return true;
  }
  testAuditCorrection(prediction){
    const d=this.data,c=d.course;
    if(d.step!==4||!c||c.auditPrediction||!d.rebuttal.submitted||!d.mission?.fixV1||!d.mission.fixG2||!['more','sameOrFewer'].includes(prediction))return false;
    const {before,after}=auditCorrectionTrial(d);
    c.auditPrediction=prediction;
    this.record('audit_correction_trial',{prediction,before:before.metrics,after:after.metrics});
    return true;
  }
  chooseFocusedClue(clue){
    const {step,course}=this.data;
    if(step!==4||course?.revision!==2||course.focusedLabel==='capillary'||!FEATURES.includes(clue))return false;
    if(course.focusedClue!==clue){
      course.focusedClue=clue;
      this.record('ai_morphology_clue',{objectId:'v1',clue,correct:clue===FOCUSED_AUDIT_CLUE});
    }
    return true;
  }
  correctFocusedLabel(label){
    const {step,course,model}=this.data;
    if(step!==4||course?.revision!==2||course.focusedClue!==FOCUSED_AUDIT_CLUE||course.focusedLabel==='capillary'||!TYPES.includes(label))return false;
    course.focusedLabel=label;
    if(label==='capillary'){
      const {before,after}=focusedAuditTrials(this.data.choice);
      this.data.mission??={};
      this.data.mission.fixV1=label;
      model.features=[...after.features];
      model.threshold=after.threshold;
      model.result=after;
      delete model.challenge;
      this.record('ai_label_retested',{objectId:'v1',label,before:before.metrics,after:after.metrics});
    }else this.record('ai_label_attempt',{objectId:'v1',label});
    return true;
  }
  setFocusedCutoff(threshold){
    const {step,course,model,choice}=this.data;
    if(step!==4||course?.revision!==2||course.focusedLabel!=='capillary'||!CUTOFFS.includes(threshold))return false;
    if(course.focusedCutoff!==threshold){
      const result=focusedAuditTrials(choice).cutoffs[CUTOFFS.indexOf(threshold)];
      course.focusedCutoff=threshold;
      course.focusedCutoffsSeen=[...new Set([...(course.focusedCutoffsSeen??[]),threshold])];
      delete course.focusedReview;
      model.threshold=threshold;
      model.result=result;
      this.record('ai_review_cutoff',{threshold,metrics:result.metrics});
    }
    return true;
  }
  routeFocusedSample(answer){
    const {step,course,choice}=this.data;
    if(step!==4||course?.revision!==2||!CUTOFFS.every(cutoff=>course.focusedCutoffsSeen?.includes(cutoff))||!CUTOFFS.includes(course.focusedCutoff)||!['ai','human'].includes(answer))return false;
    const {reviewItem}=focusedAuditTrials(choice);
    if(!reviewItem)return false;
    const correct=answer===(reviewItem.confidence>=course.focusedCutoff?'ai':'human');
    course.focusedReview={answer,correct};
    this.record('ai_review_assignment',{sampleId:reviewItem.id,confidence:reviewItem.confidence,threshold:course.focusedCutoff,answer,correct});
    return true;
  }
  reviewSample(id,action,label){
    const {step,course,choice}=this.data;
    if(step!==4||course?.revision!==2||!course.focusedReview?.correct||!REVIEW_ACTIONS.includes(action))return false;
    const sample=humanReviewCases(choice).find(item=>!course.humanReviews?.[item.id]?.complete);
    if(!sample||sample.id!==id||(label!==undefined&&(action!=='correct'||!TYPES.includes(label))))return false;
    const complete=action===sample.action&&(action!=='correct'||label===sample.truth);
    const reviews=course.humanReviews??={};
    if(reviews[id]?.action!==action||reviews[id]?.label!==label){
      reviews[id]={action,label,complete};
      this.record('human_sample_review',{sampleId:id,action,label,complete});
    }
    return true;
  }
  openFollowupTool(tool){
    if(this.data.step!==8||!FOLLOWUP_TOOLS.includes(tool))return false;
    const followup=this.data.followup??={};
    if(followup.tool!==tool){
      followup.tool=tool;
      this.record('followup_tool',{tool});
    }
    return true;
  }
  alignFollowup(){
    const followup=this.data.followup;
    if(this.data.step!==8||followup?.tool!=='slices'||followup.complete)return false;
    followup.aligned=!followup.aligned;
    delete followup.answer;
    this.record('followup_alignment',{aligned:followup.aligned});
    return true;
  }
  answerFollowup(answer){
    const followup=this.data.followup;
    if(this.data.step!==8||followup?.tool!=='slices'||!followup.aligned||followup.complete||!FOLLOWUP_ANSWERS.includes(answer))return false;
    followup.answer=answer;
    followup.complete=answer==='shifted';
    this.record('followup_conclusion',{answer,correct:followup.complete});
    return true;
  }
  chooseReportSlice(layer){
    const {step,course,rebuild}=this.data;
    if(step!==7||!course||!rebuild.placed.includes(layer)||![3,4,5].includes(layer))return false;
    if(course.reportSlice!==layer){
      course.reportSlice=layer;
      this.record('report_slice_evidence',{layer,correct:layer===4});
    }
    return true;
  }
  validation(result){const m=this.data.model;m.history??=[];m.history.push({features:[...m.features],threshold:m.threshold,metrics:result.metrics});m.history=m.history.slice(-6);this.data.model.result=result;this.record('validation',{features:[...this.data.model.features],threshold:this.data.model.threshold,metrics:result.metrics});}
  draft(path,value){const keys=path.split('.');let o=this.data;for(const key of keys.slice(0,-1))o=o[key];const key=keys.at(-1);if(o[key]!==value){o[key]=value;if(path==='rebuttal.reason')this.data.rebuttal.submitted=false;if(path.startsWith('evidence.'))this.data.evidence.saved=false;this.save();}}
  choosePeer(id){this.data.wall.peer=id;this.record('peer_select',{peerId:id});}
  missionChoice(key,choice){
    const data=this.data;
    if(!missionOptions(data,key).includes(choice))return false;
    const mission=data.mission??={};
    if(key==='exhibit'){
      const exhibits=mission.exhibits??=[];
      if(exhibits.includes(choice))return true;
      exhibits.push(choice);
    }else{
      if(mission[key]===choice)return true;
      mission[key]=choice;
    }
    this.record('mission_choice',{part:key,choice});
    return true;
  }
  answerFieldLesson(id,answer){
    const lesson=pendingFieldLesson(this.data);
    if(!lesson||id!==lesson.id||!lesson.options.includes(answer))return false;
    this.data.fieldLessons[id]={answer,done:false};
    this.record('field_lesson_answer',{lesson:id,npc:lesson.npc,answer,correct:answer===lesson.correct});
    return true;
  }
  completeFieldLesson(id){
    const lesson=pendingFieldLesson(this.data);
    if(!lesson||id!==lesson.id||this.data.fieldLessons[id]?.answer!==lesson.correct)return false;
    this.data.fieldLessons[id].done=true;
    this.record('field_lesson_complete',{lesson:id,npc:lesson.npc});
    return true;
  }
  hint(){this.data.hints++;this.record('hint',{count:this.data.hints});}
  position(p){this.data.position={x:Math.round(p.x*100)/100,z:Math.round(p.z*100)/100};this.save();}
  discover(id){this.data.discovered??=[];if(!this.data.discovered.includes(id)){this.data.discovered.push(id);this.record('discover_station',{stationId:id});}}
  canAdvance(){
    const d=this.data,m=d.mission??{},filled=s=>typeof s==='string'&&s.trim().length>0;
    if(pendingFieldLesson(d))return false;
    switch(d.step){
      case 0:return true;
      case 1:return OBJECTS.every(o=>d.labels[o.id]);
      case 2:return !!d.choice&&(missionOptions(d,'scanNote').includes(m.scanNote)||filled(d.choiceReason));
      case 3:return (!d.course||d.course.sliceEvidence)&&d.choice==='rescan'&&d.rebuild.placed.length===6&&d.rebuild.fixed&&d.rebuild.rescanPhase!=='return';
      case 4:return d.course?.revision===2
        ?!!d.model.result&&d.course.focusedReview?.correct===true&&humanReviewComplete(d.course,d.choice)
        :(!d.course||d.course.auditPrediction)&&d.rebuttal.submitted&&!!d.model.result&&(!d.model.challenge||d.model.challenge.phase==='complete')&&(m.finding===resultFinding(d.model)||filled(d.model.conclusion));
      case 5:return EXHIBITS.every(id=>m.exhibits?.includes(id))||['seen','therefore','judge'].every(k=>filled(d.evidence[k]));
      case 6:return missionOptions(d,'visitor').includes(m.visitor)||!!d.wall.peer&&filled(d.wall.response);
      case 7:return (!d.course||d.course.reportSlice===4)&&(m.publish==='submitMap'||filled(d.ticket.answer));
      default:return false;
    }
  }
  advance(){if(!this.canAdvance()||this.data.paused)return false;const d=this.data;if(d.step===5)d.evidence.saved=true;d.completed.push('S'+d.step);this.record('step_complete',{state:'S'+d.step});d.step++;this.record('step_enter',{state:'S'+d.step});if(d.step===8)this.record('project_complete');return true;}
  endingPage(page){
    if(this.data.step!==8||!Number.isInteger(page)||page<0||page>=ENDING_PAGES.length)return false;
    this.data.ending={...endingProgress(this.data),page,single:true};this.save();return true;
  }
  finishEnding(){
    if(this.data.step!==8||endingProgress(this.data).page!==ENDING_PAGES.length-1)return false;
    const wasRead=endingProgress(this.data).read;this.data.ending={page:ENDING_PAGES.length-1,read:true,single:true};
    if(!wasRead)this.record('ending_read');else this.save();return true;
  }
  export(){return structuredClone(this.data);}
}
export function getLanguage(storage=globalThis.localStorage){try{return storage?.getItem(LANG_KEY)==='en'?'en':'zh';}catch{return 'zh';}}
export function setLanguage(lang,storage=globalThis.localStorage){try{storage?.setItem(LANG_KEY,lang==='en'?'en':'zh');}catch{}}
