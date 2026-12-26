/* A small offline dialogue graph. Stable IDs are independent of language. */
export const REGIONS=[
  {id:'core',name:'regionCore',x:0,z:0,color:'label'},
  {id:'west',name:'regionWest',x:-16.7,z:0,color:'glia'},
  {id:'east',name:'regionEast',x:16.7,z:0,color:'gold'},
  {id:'north',name:'regionNorth',x:0,z:-14.2,color:'neuron'}
];
export const NPCS=[
  {id:'guide',name:'npcGuide',role:'roleGuide',region:'core',x:2.8,z:7.0,color:'label',topics:['guideChat','guideStory','guideRoute','guideNote']},
  {id:'moss',name:'npcMoss',role:'roleMoss',region:'west',x:-17.1,z:-1.3,color:'glia',topics:['mossChat','mossStory','mossObserve','mossNote']},
  {id:'forge',name:'npcForge',role:'roleForge',region:'east',x:17.1,z:1.3,color:'gold',topics:['forgeChat','forgeStory','forgeChoice','forgeNote']},
  {id:'quill',name:'npcQuill',role:'roleQuill',region:'north',x:0,z:-14.4,color:'neuron',topics:['quillChat','quillStory','quillAI','quillArchive','quillNote']}
];
export const FIELD_NOTES=['guideNote','mossNote','forgeNote','quillNote'];
export const TOPICS={
 guideChat:{next:['guideChatMore']},guideChatMore:{},
 mossChat:{next:['mossChatMore']},mossChatMore:{},
 forgeChat:{next:['forgeChatMore']},forgeChatMore:{},
 quillChat:{next:['quillChatMore']},quillChatMore:{},
 guideStory:{next:['guideRoute','guideNote']},guideRoute:{next:['guideNote']},guideNote:{note:true},
 mossStory:{next:['mossObserve','mossNote']},mossObserve:{next:['mossDetail','mossQuestion']},mossDetail:{next:['mossNote']},mossQuestion:{next:['mossNote']},mossNote:{note:true},
 forgeStory:{next:['forgeChoice','forgeNote']},forgeChoice:{next:['forgeRescan','forgeSkip']},forgeRescan:{next:['forgeNote']},forgeSkip:{next:['forgeNote']},forgeNote:{note:true},
 quillStory:{next:['quillAI','quillNote']},quillAI:{next:['quillTrust','quillDoubt']},quillTrust:{next:['quillNote']},quillDoubt:{next:['quillNote']},quillNote:{note:true},quillArchive:{archive:true}
};
export const npcById=id=>NPCS.find(n=>n.id===id);
export const FIELD_LESSONS={
  2:{id:'missingSlice',npc:'moss',options:['inferSlice','findSlice'],correct:'findSlice'},
  3:{id:'alignSlices',npc:'forge',options:['lineUp','stackOnly'],correct:'lineUp'},
  4:{id:'testModel',npc:'quill',options:['reuseSamples','freshSamples'],correct:'freshSamples'}
};
export function pendingFieldLesson(data){
 const lesson=FIELD_LESSONS[data?.step];
 if(data?.course?.revision===2&&[3,4].includes(data.step))return null;
 return data?.fieldLessons&&lesson&&!data.fieldLessons[lesson.id]?.done?lesson:null;
}
export function blankJourney(){return{met:[],notes:[],heard:[],regions:[],archive:false};}
export function readJourney(v){
 const j=blankJourney();if(!v||typeof v!=='object')return j;
 for(const [key,valid] of [['met',NPCS.map(n=>n.id)],['notes',FIELD_NOTES],['heard',Object.keys(TOPICS)],['regions',REGIONS.map(r=>r.id)]]){
  j[key]=Array.isArray(v[key])?[...new Set(v[key].filter(x=>valid.includes(x)))]:[];
 }
 j.archive=v.archive===true&&FIELD_NOTES.every(n=>j.notes.includes(n));return j;
}
export function visitRegion(j,id){if(!REGIONS.some(r=>r.id===id)||j.regions.includes(id))return false;j.regions.push(id);return true;}
export function regionAt(p){if(p.z< -11.3)return 'north';if(p.x< -12.5)return 'west';if(p.x>12.5)return 'east';return 'core';}
export function meetNPC(j,id){const n=npcById(id);if(!n)return false;if(!j.met.includes(id))j.met.push(id);visitRegion(j,n.region);return true;}
export function allowedTopics(id,current=null){const n=npcById(id);return !n?[]:current?(TOPICS[current]?.next??[]).filter(k=>k.startsWith(id)):n.topics;}
export function chooseTopic(j,id,current,topic){
 if(!allowedTopics(id,current).includes(topic))return false;
 if(!j.heard.includes(topic))j.heard.push(topic);
 const data=TOPICS[topic];if(data.note&&!j.notes.includes(topic))j.notes.push(topic);
 if(data.archive&&FIELD_NOTES.every(n=>j.notes.includes(n)))j.archive=true;
 return true;
}
