import {verify} from './verifier.js';
import {AI_LABELS} from './content.js';

export const CHECK_OPTIONS={
  shapeCheck:['lumen','sameOutline'],
  cutoffPredict:['moreAbstain','fewerAbstain'],
  transfer:['trustScore','inspectShape','useColor']
};

export const CUTOFFS=[70,90];
export const FOCUSED_AUDIT_ID='v1';
export const FOCUSED_AUDIT_CLUE='lumen';

export function focusedAuditTrials(choice){
  const labels=Object.fromEntries(AI_LABELS.map(({id,label})=>[id,label]));
  const corrected={...labels,[FOCUSED_AUDIT_ID]:'capillary'};
  const settings={choice,features:['lumen','branches'],threshold:80};
  const before=verify({...settings,labels});
  const after=verify({...settings,labels:corrected});
  const cutoffs=CUTOFFS.map(threshold=>verify({...settings,labels:corrected,threshold}));
  const beforeItems=before.slices.flatMap(slice=>slice.items);
  const afterItems=after.slices.flatMap(slice=>slice.items);
  const changedIndex=afterItems.findIndex((item,i)=>item.prediction===item.truth&&item.prediction!==beforeItems[i].prediction);
  const reviewItem=cutoffs[0].slices.flatMap(slice=>slice.items).find(item=>item.prediction&&item.confidence<CUTOFFS[1]);
  return {before,after,cutoffs,change:changedIndex<0?null:{before:beforeItems[changedIndex],after:afterItems[changedIndex]},reviewItem};
}

export function auditCorrectionTrial(session){
  const labels=Object.fromEntries(AI_LABELS.map(({id,label})=>[id,label]));
  const corrected={...labels};
  for(const id of ['v1','g2']){
    const label=session.mission?.['fix'+id.toUpperCase()];
    if(label)corrected[id]=label;
  }
  const settings={choice:session.choice,features:['lumen','branches'],threshold:80};
  const before=verify({...settings,labels});
  const after=verify({...settings,labels:corrected});
  const beforeItems=before.slices.flatMap(slice=>slice.items);
  const afterItems=after.slices.flatMap(slice=>slice.items);
  const index=beforeItems.findIndex((item,i)=>item.prediction!==afterItems[i].prediction&&afterItems[i].prediction===item.truth);
  return {before,after,example:index<0?null:{before:beforeItems[index],after:afterItems[index]}};
}

export function cutoffTrials(session){
  const baseline=session.model.challenge?.restored??session.model.result;
  return CUTOFFS.map(threshold=>verify({
    labels:session.labels,choice:session.choice,features:baseline.features,threshold
  }));
}
