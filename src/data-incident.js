import {verify} from './verifier.js';
// Controlled teaching comparison. Only the copied label records are removed.
// The observed slices (including a rescan) and the student's original labels never change.
export const LOST_RECORDS=Object.freeze(['v1','v2','g2']);
export const DIAGNOSES=Object.freeze(['missing','threshold','camera']);
export const TRIAL_DESIGN='labels_only_v2';
export function makeDataTrial(data,settings=data.model){
  const features=[...settings.features],threshold=settings.threshold,choice=data.choice;
  const labels=Object.fromEntries(Object.entries(data.labels).filter(([id])=>!LOST_RECORDS.includes(id)));
  const original=verify({labels:data.labels,choice,features,threshold});
  const backup=verify({labels,choice,features,threshold});
  return {design:TRIAL_DESIGN,phase:'diagnose',features,threshold,answer:null,original,backup,restored:null};
}
export function restoreDataTrial(data,trial){
  return verify({labels:data.labels,choice:data.choice,features:trial.features,threshold:trial.threshold});
}
// Only an in-progress S4 trial is migrated. Completed past sessions remain historical records.
export function migrateDataTrial(data){
  const c=data.model?.challenge;
  if(data.step!==4||!c?.backup||c.design===TRIAL_DESIGN)return false;
  const revised=makeDataTrial(data,c);
  data.model.challenge={...c,...revised,phase:c.phase,answer:c.answer,restored:c.phase==='complete'?revised.original:null};
  if(c.phase!=='complete'||data.model.result)data.lesson={step:4,id:c.phase==='complete'?'compare':c.phase==='restore'?'restore':'ownBaseline'};
  return true;
}
