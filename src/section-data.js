// Stable registration rules shared by the world, keyboard controls and saved state.
export const SECTION_HEIGHTS=Object.freeze([.22,.31,.40,.49,.58,.67]);
export const SECTION_IDS=Object.freeze(['v1','g1','n1']);
export const REPORT_LUMEN_MARKS=Object.freeze([-.60,.76]);
export const sectionOrder=choice=>choice==='skip'?[1,2,3,5,6]:[1,2,3,4,5,6];
export function currentSection(s){return s.step===3?sectionOrder(s.choice).find(n=>!s.rebuild.placed.includes(n))??null:null;}
export const correctRegistration=n=>[null,0,4,2,5,1,3][n]??null;
export const startingRegistration=n=>[null,0,0,6,1,5,6][n]??0;
export const draftRegistration=(s,n)=>s.rebuild.registrationDraft?.[n]??startingRegistration(n);
export function registrationReady(s,n=currentSection(s)){return n===1||!!n&&s.rebuild.registration?.[n]===correctRegistration(n);}
export function previousSection(s,n){return sectionOrder(s.choice).filter(i=>i<n&&s.rebuild.placed.includes(i)).at(-1)??null;}
export function sectionOffset(n,option){
 if(option===null||option===''||option===undefined)return [0,0];
 const delta=(Number(option)-correctRegistration(n))*.17;
 return delta===0?[0,0]:[delta,delta*(n%2?-.55:.55)];
}

export function sectionShiftKey(n,value){const [x]=sectionOffset(n,value);return x<0?'sectionShiftLeft':x>0?'sectionShiftRight':'sectionShiftAligned';}
