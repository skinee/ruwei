import {AI_LABELS,OBJECTS} from './content.js';

export const RESEARCH_URL='https://research.google/blog/ten-years-of-neuroscience-at-google-yields-maps-of-human-brain/';
export const BRAIN_MAP_VIDEO_URL='https://www.bilibili.com/video/BV1AT4y1n7Fw/';
export const EXHIBITS=['map','labels','test'];
export const QUESTIONS=['whyMap','trustAI','medicalUse'];
export function reportCounts(data){
 const {total=0,tp=0,fp=0,abstain=0}=data.model.result?.metrics??{};
 return {layers:data.rebuild.placed.length,labels:Object.keys(data.labels).length,total,right:tp,wrong:fp,skip:abstain};
}

export function resultFinding(model){
 const {backup,restored}=model.challenge??{};
 if(!backup||!restored)return 'resultNeedsReview';
 const change=restored.metrics.tp-backup.metrics.tp;
 return change>0?'resultMore':change<0?'resultFewer':'resultSame';
}

export function missionOptions(data,key){
 switch(key){
  case 'scanNote':return data.step===2&&data.choice?[data.choice==='rescan'?'noteNeedMiddle':'noteTryGap']:[];
  case 'auditClue':return data.step===4&&!data.rebuttal.submitted?['clueV1','clueG2']:[];
  case 'fixV1':case 'fixG2':{
   const id=key.slice(3).toLowerCase();
   const truth=OBJECTS.find(o=>o.id===id)?.type;
   return data.step===4&&data.rebuttal.submitted&&truth&&AI_LABELS.find(o=>o.id===id)?.label!==truth?[truth]:[];
  }
  case 'finding':return data.step===4&&data.model.result?[resultFinding(data.model)]:[];
  case 'exhibit':return data.step===5?EXHIBITS:[];
  case 'visitor':return data.step===6?QUESTIONS:[];
  case 'publish':return data.step===7&&(!data.course||data.course.reportSlice===4)?['submitMap']:[];
  default:return [];
 }
}

