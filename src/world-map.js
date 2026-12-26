// Original map layout. Coordinates and IDs are independent of the reading language.
export const SPAWN={x:0,z:8.4};
export const BOUNDS={x:20,z:16.5};
export const STATIONS=[
  {id:'arrival',stage:0,x:0,z:8.4,icon:'◎',name:'stationArrival'},
  {id:'survey',stage:1,x:0,z:4.4,icon:'⌕',name:'stationSurvey'},
  {id:'gap',stage:2,x:-4.4,z:6.1,icon:'◇',name:'stationGap'},
  {id:'rebuild',stage:3,x:8.4,z:5.4,icon:'▱',name:'stationRebuild'},
  {id:'audit',stage:4,x:8.8,z:-6.9,icon:'▣',name:'stationAudit'},
  {id:'evidence',stage:5,x:0,z:-8.7,icon:'✎',name:'stationEvidence'},
  {id:'wall',stage:6,x:-8.6,z:-6.8,icon:'▤',name:'stationWall'},
  {id:'ticket',stage:7,x:-10.1,z:1.5,icon:'✧',name:'stationTicket'},
  {id:'exit',stage:8,x:0,z:8.4,icon:'✓',name:'stationArrival'}
];
export const stationFor=step=>STATIONS.find(s=>s.stage===step)??STATIONS[0];
export const objectPosition=o=>({x:o.x*1.56,z:o.z*1.55});
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function clampPoint(p){return{x:Math.max(-BOUNDS.x,Math.min(BOUNDS.x,Number.isFinite(p.x)?p.x:SPAWN.x)),z:Math.max(-BOUNDS.z,Math.min(BOUNDS.z,Number.isFinite(p.z)?p.z:SPAWN.z))};}
export function stepToward(from,to,speed,dt){const n=distance(from,to);if(!n)return{...from};const q=Math.min(n,Math.max(0,speed*dt))/n;return clampPoint({x:from.x+(to.x-from.x)*q,z:from.z+(to.z-from.z)*q});}

export function objectiveStation(data){
 const phase=data?.rebuild?.rescanPhase;
 const atScanner=phase==='scanner'||(phase==='required'&&(!data.course||data.course.gapMarked));
 return stationFor(data?.step===3&&atScanner?2:data?.step??0);
}
