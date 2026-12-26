import {OBJECTS} from './content.js';
import {NPCS} from './journey.js';
import {ATLAS_POSITION} from './narrative.js';
import {BONUSES} from './story.js';
import {BOUNDS,SPAWN,STATIONS,clampPoint,distance,objectPosition} from './world-map.js';

const BODY_RADIUS=.50;
const EDGE=.025;
export const STROLL_SPEED=4.2;
export const WALK_STEP_LENGTH=1.12;

export function strollVelocity(current,direction,dt){
  const goal={x:direction.x*STROLL_SPEED,z:direction.z*STROLL_SPEED};
  const x=goal.x-current.x,z=goal.z-current.z;
  const change=Math.hypot(x,z),limit=(direction.x||direction.z?26:34)*dt;
  if(change<=limit)return goal;
  return {x:current.x+x/change*limit,z:current.z+z/change*limit};
}

export function strollPathPace(previous,remaining,dt){
  const target=Math.min(STROLL_SPEED,Math.max(1.35,remaining*5));
  return Math.min(target,previous+22*dt);
}
const box=(p,halfX,halfZ,dx=0,dz=0)=>({
  left:p.x+dx-halfX,right:p.x+dx+halfX,near:p.z+dz-halfZ,far:p.z+dz+halfZ
});

// Ground and small platforms stay walkable. These boxes cover the solid props above them.
const stationBoxes={
  arrival:[[.15,.20,-1.05,-.24],[.15,.20,1.05,-.24]],
  survey:[[.99,.57,.10,-.08]],
  gap:[[1.13,.60,0,.09]],
  rebuild:[[1.33,.91,0,-.87]],
  audit:[[1.22,.63,0,-.20]],
  evidence:[[1.27,.60,0,-.34]],
  wall:[[1.19,.22,0,-.30]],
  ticket:[[.67,.61,0,-.05],[.17,.15,.68,.25]]
};
const sampleBoxes={
  v1:[1.82,1.49],v2:[1.72,1.42],
  g1:[2.01,1.98],g2:[2.05,1.90],
  n1:[2.52,1.78],n2:[2.35,1.95]
};
const bonusBoxes={
  garden:[1.11,1.10],chime:[.95,.76,0,.35],
  companion:[.62,.56],stargaze:[1,.77,0,-.10]
};
const byTarget=new Map([
  ...STATIONS.filter(s=>s.stage!==8).map(s=>[s.id,stationBoxes[s.id].map(args=>box(s,...args))]),
  ...OBJECTS.map(sample=>[sample.id,[box(objectPosition(sample),...sampleBoxes[sample.id])]]),
  ...NPCS.map(npc=>[npc.id,[box(npc,.61,.56)]]),
  ...BONUSES.map(bonus=>[bonus.id,[box(bonus,...bonusBoxes[bonus.id])]])
]);
const scenery=[
  box(ATLAS_POSITION,1.17,.62),
  ...[-4.5,5].map(z=>box({x:17.2,z},1.30,.78)),
  ...[-4.5,4.5].map(x=>box({x,z:-15.6},.38,.60)),
  ...Array.from({length:7},(_,i)=>box({x:-17+Math.cos(i*2.4)*2.1,z:-1.4+Math.sin(i*2.4)*4.3},.41,.41))
];
const obstacles=[...byTarget.values()].flat().concat(scenery).map(b=>({
  left:b.left-BODY_RADIUS,right:b.right+BODY_RADIUS,near:b.near-BODY_RADIUS,far:b.far+BODY_RADIUS
}));
const inside=(p,b)=>p.x>b.left&&p.x<b.right&&p.z>b.near&&p.z<b.far;
export function walkable(p){
  return Math.abs(p.x)<=BOUNDS.x&&Math.abs(p.z)<=BOUNDS.z&&!obstacles.some(b=>inside(p,b));
}

const corners=obstacles.flatMap(b=>[
  {x:b.left-EDGE,z:b.near-EDGE},{x:b.left-EDGE,z:b.far+EDGE},
  {x:b.right+EDGE,z:b.near-EDGE},{x:b.right+EDGE,z:b.far+EDGE}
]).filter(walkable);

export function nearestWalkable(point,approach=SPAWN){
  const p=clampPoint(point);
  if(walkable(p))return p;
  const edges=obstacles.filter(b=>inside(p,b)).flatMap(b=>[
    {x:b.left-EDGE,z:p.z},{x:b.right+EDGE,z:p.z},{x:p.x,z:b.near-EDGE},{x:p.x,z:b.far+EDGE}
  ]);
  let best=SPAWN,bestScore=Infinity;
  for(const candidate of [...edges,...corners]){
    if(!walkable(candidate))continue;
    const score=distance(p,candidate)+.07*distance(approach,candidate);
    if(score<bestScore){best=candidate;bestScore=score;}
  }
  return best;
}

function hitsBox(from,to,b){
  if(Math.max(from.x,to.x)<=b.left||Math.min(from.x,to.x)>=b.right||
     Math.max(from.z,to.z)<=b.near||Math.min(from.z,to.z)>=b.far)return false;
  let enter=0,leave=1;
  for(const [start,delta,min,max] of [
    [from.x,to.x-from.x,b.left,b.right],[from.z,to.z-from.z,b.near,b.far]
  ]){
    if(!delta)continue;
    const first=(min-start)/delta,last=(max-start)/delta;
    enter=Math.max(enter,Math.min(first,last));
    leave=Math.min(leave,Math.max(first,last));
    if(enter>=leave)return false;
  }
  return true;
}

export const clearWalk=(from,to)=>!obstacles.some(b=>hitsBox(from,to,b));

export function slideWalk(from,requested){
  const to=clampPoint(requested);
  if(clearWalk(from,to))return to;
  const advanceAxis=(start,axis)=>{
    const end={...start,[axis]:to[axis]};
    if(clearWalk(start,end))return end;
    let safe=0,blocked=1;
    for(let i=0;i<9;i++){
      const fraction=(safe+blocked)/2;
      const probe={...start,[axis]:start[axis]+(end[axis]-start[axis])*fraction};
      if(clearWalk(start,probe))safe=fraction;
      else blocked=fraction;
    }
    return {...start,[axis]:start[axis]+(end[axis]-start[axis])*safe};
  };
  const first=Math.abs(to.x-from.x)>=Math.abs(to.z-from.z)?'x':'z';
  return advanceAxis(advanceAxis(from,first),first==='x'?'z':'x');
}

// Only plan on a click. Visible rectangle corners make waypoints for the detour.
export function planWalk(from,to){
  if(clearWalk(from,to))return [to];
  const points=[from,to,...corners];
  const cost=points.map(()=>Infinity),previous=points.map(()=>-1),visited=new Set();
  cost[0]=0;
  while(visited.size<points.length){
    let next=-1,best=Infinity;
    for(let i=0;i<points.length;i++){
      if(!visited.has(i)&&cost[i]<best){next=i;best=cost[i];}
    }
    if(next===-1)return null;
    if(next===1){
      const path=[];
      for(let i=1;i!==0;i=previous[i])path.push(points[i]);
      return path.reverse();
    }
    visited.add(next);
    for(let i=1;i<points.length;i++){
      const candidate=best+distance(points[next],points[i]);
      if(!visited.has(i)&&candidate<cost[i]&&clearWalk(points[next],points[i])){
        cost[i]=candidate;previous[i]=next;
      }
    }
  }
  return null;
}

export function interactionDistance(p,target){
  const boxes=byTarget.get(target.id==='exit'?'arrival':target.id)??[];
  return Math.min(distance(p,target),...boxes.map(b=>.9+Math.hypot(
    Math.max(b.left-p.x,0,p.x-b.right),Math.max(b.near-p.z,0,p.z-b.far)
  )));
}
