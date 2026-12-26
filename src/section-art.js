import {MORPHOLOGIES,drawSpecimen} from './specimen-art.js';
import {REPORT_LUMEN_MARKS,SECTION_HEIGHTS,SECTION_IDS,sectionOffset} from './section-data.js';
import {OBJECTS} from './content.js';
import {style} from './style-tokens.js';
const C=style.colors;
const ink={capillary:C.coral,astrocyte:C.amethyst,neuron:'#79a5e8'};
const positions=[[-1.95,.13],[0,-.08],[1.95,.14]];
// Approximate horizontal section through a swept sphere representation of the same
// centerlines and ellipsoids as the diorama. Not a real micrograph or exact mesh cut.
function sweep(points,r,y){
 const dots=[];
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],steps=Math.max(1,Math.ceil(Math.hypot(...b.map((v,j)=>v-a[j]))/.025));
  for(let k=0;k<=steps;k++){
   const p=a.map((v,j)=>v+(b[j]-v)*k/steps),dy=p[1]-y;
   if(Math.abs(dy)<r)dots.push([p[0],p[2],Math.sqrt(r*r-dy*dy)]);
  }
 }
 return dots;
}
export function sectionContours(n){
 const y=SECTION_HEIGHTS[n-1];if(!Number.isFinite(y))return [];
 return SECTION_IDS.map((id,i)=>{
  const d=MORPHOLOGIES[id],outer=[],inner=[];
  if(d.type==='capillary'){
   for(const p of d.paths){outer.push(...sweep(p,d.r,y));inner.push(...sweep(p,d.r*.53,y));}
  }else{
   for(const b of d.branches)outer.push(...sweep(b.points,b.r,y));
  }
  const q=d.soma?1-((y-.43)/d.soma[1])**2:0;
  const soma=q>0?[d.soma[0]*Math.sqrt(q),d.soma[2]*Math.sqrt(q),-d.tilt]:null;
  return {id,type:d.type,position:positions[i],outer,inner,soma};
 });
}
const cached=Array.from({length:6},(_,i)=>sectionContours(i+1));
export const layerContours=n=>cached[n-1]??[];
export function drawSection(canvas,n,{option=null,reference=null,number=false,lumenTrace=false,overlayOnly=false}={}){
 const c=canvas.getContext('2d');if(!c)return;
 const w=canvas.width,h=canvas.height,k=lumenTrace?Math.min(w/2.5,h/1.75):Math.min(w/7.4,h/3.15);
 c.clearRect(0,0,w,h);
 if(!overlayOnly){
  c.fillStyle=C.background;c.fillRect(0,0,w,h);
  c.strokeStyle=C.grid;c.lineWidth=1;
  for(let x=w/2% (k*.5);x<w;x+=k*.5){c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke();}
  for(let y=h/2%(k*.5);y<h;y+=k*.5){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke();}
 }
 const draw=(layer,shift,ghost)=>{
  if(!cached[layer-1])return;
  for(const a of cached[layer-1]){
   if(lumenTrace&&a.id!=='v1')continue;
   const x=w/2+((lumenTrace?0:a.position[0])+shift[0])*k,z=h/2+((lumenTrace?0:a.position[1])+shift[1])*k;
   c.save();c.translate(x,z);
   const shape=dots=>{c.beginPath();for(const [dx,dz,r] of dots){c.moveTo((dx+r)*k,dz*k);c.arc(dx*k,dz*k,r*k,0,Math.PI*2);}c.fill();};
   c.globalAlpha=ghost?.33:1;c.fillStyle=ghost?C.text:ink[a.type];shape(a.outer);
   if(a.soma){c.beginPath();c.ellipse(0,0,a.soma[0]*k,a.soma[1]*k,a.soma[2],0,Math.PI*2);c.fill();if(!ghost){c.strokeStyle=C.highlight;c.lineWidth=1;c.stroke();}}
   if(!ghost){c.fillStyle=C.lumen;shape(a.inner);}
   c.restore();
  }
 };
 if(reference)draw(reference,[0,0],true);
 draw(n,sectionOffset(n,option),false);
 if(overlayOnly)return;
 if(lumenTrace){
  c.strokeStyle=C.warning;c.globalAlpha=.85;c.lineWidth=2;
  for(const mark of REPORT_LUMEN_MARKS){
   const x=w/2+mark*k;
   c.beginPath();c.moveTo(x,8);c.lineTo(x,h-8);c.stroke();
  }
  c.globalAlpha=1;
  return;
 }
 // Fixed coordinate marks are not part of the specimen and never move.
 c.strokeStyle=C.muted;c.globalAlpha=.85;c.lineWidth=1.5;
 for(const [x,y] of [[8,8],[w-8,8],[8,h-8],[w-8,h-8]]){c.beginPath();c.moveTo(x-4,y);c.lineTo(x+4,y);c.moveTo(x,y-4);c.lineTo(x,y+4);c.stroke();}
 c.globalAlpha=1;
 if(number){c.fillStyle=C.text;c.font='bold '+Math.round(h*.18)+'px sans-serif';c.fillText(String(n),10,h-8);}
}
export function sectionTexture(T,n,number=false){
 const canvas=document.createElement('canvas');canvas.width=336;canvas.height=144;drawSection(canvas,n,{number});const texture=new T.CanvasTexture(canvas);texture.encoding=T.sRGBEncoding;return texture;
}
export function drawSectionPanels(root){
 for(const c of root.querySelectorAll('[data-section-view]'))drawSection(c,Number(c.dataset.sectionView),{option:c.dataset.sectionOption===''?null:Number(c.dataset.sectionOption),reference:Number(c.dataset.sectionReference)||null,lumenTrace:c.dataset.sectionTrace==='lumen',overlayOnly:c.dataset.sectionOverlay==='true'});
 for(const c of root.querySelectorAll('[data-section-specimen]')){const o=OBJECTS.find(o=>o.id===c.dataset.sectionSpecimen);if(o)drawSpecimen(c,o);}
}
