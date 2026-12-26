import {NPCS,REGIONS} from './journey.js';
import {style} from './style-tokens.js';
import {createCastActor} from './cast-art.js';
const C=style.colors;
// An expanded walkable deck with three quiet, visually distinct wings.
export function buildFrontier(game){
 const {T,scene,mesh,material:mat}=game;
 const deck=mat(C.deck,{roughness:.84}),side=mat(C.alloy,{roughness:.7}),trim=mat(C.alloyLight,{roughness:.55});
 const glass=mat(C.glass,{transparent:true,opacity:.28,depthWrite:false});
 const box=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(1,1,1,20),orb=new T.IcosahedronGeometry(1,1),torus=new T.TorusGeometry(1,.045,8,36);
 const glow=(color,opacity=1)=>new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity===1});
 const add=(geo,m,p,s,g=scene)=>{const o=mesh(geo,m,g,p);if(s)o.scale.set(...s);return o;};
 const b=(m,p,s,g)=>add(box,m,p,s,g),c=(m,p,s,g)=>add(cyl,m,p,s,g);
 const r=(m,p,s,g=scene,vertical=false)=>{const o=add(torus,m,p,[s,s,s],g);if(!vertical)o.rotation.x=-Math.PI/2;return o;};
 // The surrounding terrain is provided by the ecosystem; regional landmarks sit directly on it.
 // West: bioluminescent grove, designed like a tranquil observation garden.
 for(let i=0;i<7;i++){
   const x=-17.0+Math.cos(i*2.4)*2.1,z=-1.4+Math.sin(i*2.4)*4.3,h=.5+(i%3)*.25;
   c(side,[x,h/2,z],[.13,h,.13]);
   add(orb,mat(C.glia,{emissive:C.glia,emissiveIntensity:.13}),[x,h+.28,z],[.43,.58,.43]);
   r(glow(C.glia,.28),[x,-.02,z],.62);
 }
 // East: maintenance docks, power cells and a mechanical observation arch.
 for(const z of [-4.5,5.0]){
   b(side,[17.2,.32,z],[2.6,.65,1.55]);b(trim,[17.2,.69,z],[2.5,.13,1.48]);
   for(let i=0;i<3;i++){c(mat(C.gold,{emissive:C.gold,emissiveIntensity:.09}),[16.45+i*.75,1.11,z],[.26,.75,.26]);c(trim,[16.45+i*.75,1.53,z],[.3,.10,.3]);}
 }
 // North: an archive of holographic specimens beneath an open observatory arch.
 for(const x of [-4.5,4.5]){
   b(side,[x,.78,-15.6],[.56,1.7,1]);b(trim,[x,1.65,-15.6],[.75,.16,1.2]);
   b(glass,[x,1.12,-14.99],[.42,.78,.12]);
 }
 r(glow(C.amethyst,.62),[0,2.2,-16],1.35,scene,true);
 const star=add(orb,glass,[0,2.2,-16],[.65,.65,.65]);
 // Short guide lights on the new ground routes.
 for(const x of [-13.6,13.6])for(let i=0;i<4;i++)b(glow(C.aurora,.45),[x+(x<0?-1:1)*i*.8,-.018,4.4],[.44,.035,.10]);
 for(let i=0;i<4;i++)b(glow(C.aurora,.42),[0,-.018,-11.7-i*.75],[.44,.035,.10]);
 const actors=new Map(NPCS.map(n=>[n.id,createCastActor(game,n)]));
 return {actors,update(now,p,reduced,conversation=null,mood='idle'){
   if(!reduced)star.rotation.y=now*.00035;
   for(const [id,actor] of actors)actor.update(now,p,reduced,id===conversation?mood:'idle',id===conversation);
 }};
}
