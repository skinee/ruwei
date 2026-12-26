import {OBJECTS,TYPES,FEATURES} from './content.js';
// Three fixed, unseen teaching slices. Feature values are normalized morphology scores.
const TESTS=[
  [{truth:'capillary',v:[.96,.05,.1,.27]},{truth:'astrocyte',v:[.04,.85,.91,.29]},{truth:'neuron',v:[.08,.91,.32,.95]},{truth:'capillary',v:[.72,.25,.17,.58]}],
  [{truth:'neuron',v:[.06,.9,.57,.72]},{truth:'astrocyte',v:[.05,.77,.72,.48]},{truth:'capillary',v:[.93,.12,.06,.18]},{truth:'astrocyte',v:[.1,.72,.59,.68]}],
  [{truth:'capillary',v:[.83,.28,.2,.5]},{truth:'neuron',v:[.1,.86,.38,.84]},{truth:'astrocyte',v:[.1,.9,.95,.17]},{truth:'neuron',v:[.17,.73,.62,.76]}]
];
const clamp=(x,lo,hi)=>Number.isFinite(Number(x))?Math.max(lo,Math.min(hi,Number(x))):lo;
const pct=x=>Math.round(clamp(x,0,1)*100);
export function verify({labels={},choice=null,features=[],threshold=80}={}){
  labels=labels&&typeof labels==='object'?labels:{};
  const selected=[...new Set(Array.isArray(features)?features:[])].filter(f=>FEATURES.includes(f)).slice(0,3);
  const indices=selected.map(f=>FEATURES.indexOf(f));
  const cut=clamp(threshold,50,99);
  const samples=OBJECTS.flatMap(o=>{const label=typeof labels[o.id]==='string'?labels[o.id]:labels[o.id]?.type;return TYPES.includes(label)?[{...o,label}]:[];});
  const correct=samples.filter(o=>o.label===o.type).length;
  const layers=choice==='rescan'?6:choice==='skip'?5:0;
  let tp=0,fp=0,fn=0,abstain=0;
  const slices=TESTS.map((rows,s)=>({id:'slice'+(s+1),items:rows.map((row,i)=>{
    let prediction=null,confidence=0,candidate=null;
    if(indices.length&&samples.length){
      const scores=TYPES.map(type=>{
        const candidates=samples.filter(o=>o.label===type);
        const similarity=candidates.length?Math.max(...candidates.map(o=>1-indices.reduce((sum,j)=>sum+Math.abs(row.v[j]-o.features[j]),0)/indices.length)):0;
        return {type,similarity};
      }).sort((a,b)=>b.similarity-a.similarity||TYPES.indexOf(a.type)-TYPES.indexOf(b.type));
      const best=scores[0];candidate=best.type;
      const margin=best.similarity-scores[1].similarity;
      confidence=Math.round(clamp((.45+.35*best.similarity+.37*margin-.07*(6-layers)/6)*100,0,99));
      if(confidence>=cut&&best.similarity>0)prediction=candidate;
    }
    if(prediction===row.truth)tp++;else{fn++;if(prediction)fp++;else abstain++;}
    return {id:'test'+(s+1)+'-'+(i+1),truth:row.truth,prediction,candidate,confidence};
  })}));
  const total=TESTS.reduce((n,s)=>n+s.length,0);
  return {features:selected,threshold:cut,slices,metrics:{dataQuality:pct((correct/6+layers/6)/2),modelPerformance:pct(tp/total),resolution:pct(tp/total*layers/6),correct,labelsCount:samples.length,layers,total,tp,fp,fn,abstain}};
}
