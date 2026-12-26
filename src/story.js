import {readJourney} from './journey.js';
// Optional intro and side activities are deliberately separate from assessment data.
export const STORY=[
  {id:'signal',speaker:'storyNarrator',title:'storySignalTitle',body:'storySignalBody',art:'signal'},
  {id:'briefing',speaker:'storyXiaoyu',title:'storyBriefTitle',body:'storyBriefBody',art:'briefing'},
  {id:'descent',speaker:'storyXiaoyu',title:'storyDescentTitle',body:'storyDescentBody',art:'descent'}
];
export const BONUSES=[
  {id:'garden',x:-10.0,z:-2.7,name:'bonusGarden',icon:'✿',color:'glia'},
  {id:'chime',x:10.1,z:-1.0,name:'bonusChime',icon:'♫',color:'label'},
  {id:'companion',x:5.6,z:8.8,name:'bonusCompanion',icon:'✦',color:'warning'},
  {id:'stargaze',x:-6.9,z:9.2,name:'bonusStars',icon:'☾',color:'neuron'}
];
export const DIALOGUE=['storyStart','dialogSurvey','dialogGap','dialogRebuild','dialogAudit','dialogEvidence','dialogWall','dialogTicket','dialogExit'];
export function readFun(storage=globalThis.localStorage){
  try{const v=JSON.parse(storage?.getItem('ruwei.fun')||'{}');return{journey:readJourney(v.journey),found:Array.isArray(v.found)?v.found.filter(id=>BONUSES.some(x=>x.id===id)):[],companion:v.companion===true,constellation:Array.isArray(v.constellation)?[0,1,2,3,4].slice(0,v.constellation.length):[],echoLevel:Math.max(0,Math.min(3,Math.floor(Number(v.echoLevel)||0))),bloom:Array.isArray(v.bloom)?v.bloom.slice(0,6).map(Boolean):Array(6).fill(false)};}catch{return{journey:readJourney(),found:[],companion:false,constellation:[],echoLevel:0,bloom:Array(6).fill(false)};}
}
export function saveFun(value,storage=globalThis.localStorage){try{storage?.setItem('ruwei.fun',JSON.stringify(value));}catch{}}
