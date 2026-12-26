// Five spreads with two original illustrated panels each.
export const ENDING_PAGES=Object.freeze([
 {title:'endingSpread1',frames:[{id:'vessel',speaker:'moss'},{id:'cells',speaker:'moss'}]},
 {title:'endingSpread2',frames:[{id:'variety',speaker:'guide'},{id:'slices',speaker:'forge'}]},
 {title:'endingSpread3',frames:[{id:'gap',speaker:'forge'},{id:'confidence',speaker:'quill'}]},
 {title:'endingSpread4',frames:[{id:'features',speaker:'quill'},{id:'validation',speaker:'quill'}]},
 {title:'endingSpread5',frames:[{id:'evidence',speaker:'moss'},{id:'return',speaker:'guide'}]}
].flatMap((p,act)=>p.frames.map((frame,index)=>({title:p.title,act:act+1,frame:index+1,frameCount:p.frames.length,frames:[frame]}))));
export function endingProgress(data){const e=data?.ending;return {page:Math.max(0,Math.min(ENDING_PAGES.length-1,Number.isInteger(e?.page)?e.page:0)),read:e?.read===true};}
