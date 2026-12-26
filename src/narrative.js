import {OBJECTS,AI_LABELS} from './content.js';
export const MENTORS=['guide','moss','forge','forge','quill','quill','moss','guide','guide'];
export const CHAPTERS={2:{speaker:'moss',title:'chapterObserve',body:'chapterObserveBody'},4:{speaker:'forge',title:'chapterRebuild',body:'chapterRebuildBody'},5:{speaker:'quill',title:'chapterValidate',body:'chapterValidateBody'},8:{speaker:'guide',title:'chapterReturn',body:'chapterReturnBody'}};
export const ATLAS_POSITION={x:-2.85,z:8.15};
export const joinedAtlasLayers=layers=>layers.slice(1).map((layer,index)=>layer.status==='placed'&&layers[index].status==='placed');
export function mentorFor(step){return MENTORS[step]??MENTORS[0];}
export function mainLine(data){
 const step=data?.step??0;
 if(step===1&&Object.keys(data.labels??{}).length===6)return 'main1Done';
 if(step===2&&data.choice)return data.choice==='rescan'?'main2Rescan':'main2Skip';
 if(step===3&&data.rebuild?.misaligned&&!data.rebuild.fixed)return 'main3Tilt';
 if(step===3&&data.choice==='skip'&&data.rebuild?.gapFailure)return 'main3Missing';
 if(step===4&&data.model?.result)return 'main4Result';
 return 'main'+step;
}
export function atlasState(data){
 const labels=OBJECTS.map(o=>({id:o.id,status:!data?.labels?.[o.id]?'unknown':data.labels[o.id].correct?'correct':'review',type:data?.labels?.[o.id]?.type??null}));
 const rebuild=data?.rebuild??{},placed=new Set(rebuild.placed??[]),choice=data?.choice;
 const layers=Array.from({length:6},(_,i)=>{const n=i+1;return {n,status:n===4&&choice==='skip'?'missing':n===3&&rebuild.misaligned&&!rebuild.fixed?'tilted':placed.has(n)?'placed':'waiting'};});
 const result=data?.model?.result;
 const results=(result?.slices??[]).flatMap(s=>s.items).map(item=>item.prediction===item.truth?'correct':item.prediction?'review':'unknown');
 return {labels,layers,results,choice:choice??null,bridge:!!rebuild.bridge,complete:data?.step===8,verified:!!result,
  labelCount:labels.filter(x=>x.status!=='unknown').length,correctCount:labels.filter(x=>x.status==='correct').length,
  layerCount:layers.filter(x=>x.status==='placed').length,correctTests:results.filter(x=>x==='correct').length,testCount:results.length,
  flagged:AI_LABELS.filter(x=>data?.rebuttal?.selected?.includes(x.id)).length};
}
export function chapterFor(data){return CHAPTERS[data?.step]??null;}
export function characterMood(id,topic,stage){
 if(topic?.endsWith('Skip')||topic?.endsWith('Doubt')||topic?.endsWith('Question'))return 'think';
 if(topic?.endsWith('Note')||topic==='quillArchive')return 'pleased';
 if(stage===8&&id==='guide')return 'pleased';
 return 'talk';
}
