import {style} from './style-tokens.js';
const C=style.colors;

// Original fictional micro-ecosystem: a walkable, soft-tinted tissue field
// surrounded by oversized sculptural cellular forms. Scenery is not a specimen.
export function buildEcosystem(game){
 const {T,scene,mesh}=game;
 scene.background=new T.Color(C.ecoSky);scene.fog=new T.FogExp2(C.ecoSky,.032);
 const gradient=new T.DataTexture(new Uint8Array([65,134,213,255]),4,1,T.LuminanceFormat);
 gradient.minFilter=T.NearestFilter;gradient.magFilter=T.NearestFilter;gradient.generateMipmaps=false;gradient.needsUpdate=true;
 const toon=(color,emissive=0)=>new T.MeshToonMaterial({color,gradientMap:gradient,emissive:color,emissiveIntensity:emissive});
 const glow=(color,opacity=1)=>new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity===1});
 const field=new T.PlaneGeometry(100,100,72,72);field.rotateX(-Math.PI/2);
 const p=field.attributes.position,colors=[];
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),edge=Math.max(Math.abs(x)-21,Math.abs(z)-17,0);
   const h=-.18+Math.min(edge*.18,2.8)*(Math.sin(x*.24+z*.22)*.7+Math.cos(z*.15)*.4)-Math.min(edge*.08,1.2);
   p.setY(i,h);const mix=.5+.25*Math.sin(x*.43+z*.28)+.18*Math.cos(x*.31-z*.39);
   const c=new T.Color(C.ecoTerrain).lerp(new T.Color(C.ecoMoss),Math.max(0,Math.min(1,mix)));colors.push(c.r,c.g,c.b);
 }
 field.setAttribute('color',new T.Float32BufferAttribute(colors,3));field.computeVertexNormals();
 const floor=new T.Mesh(field,new T.MeshToonMaterial({vertexColors:true,gradientMap:gradient}));scene.add(floor);
 const orb=new T.IcosahedronGeometry(1,2),pod=new T.IcosahedronGeometry(1,1),dummy=new T.Object3D();
 function instances(geometry,material,items){const m=new T.InstancedMesh(geometry,material,items.length);items.forEach((v,i)=>{dummy.position.set(...v.p);dummy.scale.set(...v.s);dummy.rotation.set(...(v.r??[0,0,0]));dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);});scene.add(m);return m;}
 function tube(points,r,material){const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));const m=mesh(new T.TubeGeometry(curve,22,r,8,false),material,scene);return {curve,m};}
 // broad streams of imagined microfluid and organically curved, safe-to-cross paths
 const river=tube([[-30,-.02,-11],[-20,-.02,-9],[-13,-.02,-12],[-6,-.02,-15],[8,-.02,-14],[17,-.02,-10],[29,-.02,-7]],.63,toon(C.ecoRiver,.09));
 river.m.scale.y=.17; // scenery below foot level
 const routes=[[[0,-.11,15],[0,-.11,8],[0,-.11,4],[0,-.11,-5],[0,-.11,-14]],[[-18,-.11,1],[-11,-.11,3],[-4,-.11,5],[2,-.11,4],[8,-.11,5],[17,-.11,1]]];
 for(const route of routes){const t=tube(route,.66,toon(C.ecoPath,.025));t.m.scale.y=.10;}
 // Cell-like canopy beyond the traversable rectangle, spatial layers and distinct silhouettes.
 const bodies=[],nuclei=[],buds=[];
 for(let i=0;i<20;i++){
  const a=i*2.399963,r=26+(i%4)*3.2,x=Math.cos(a)*r,z=Math.sin(a)*r*.83;
  const y=1.4+(i%4)*.65,w=1.2+(i%3)*.55;
  bodies.push({p:[x,y,z],s:[w,w*.75,w*.98],r:[0,a,0]});
  nuclei.push({p:[x,y+.28,z],s:[w*.41,w*.40,w*.41]});
  const branchMat=toon(i%2?C.ecoBranch:C.ecoViolet,.08);
  for(let j=0;j<3;j++){
    const b=a+j*2.09,dx=Math.cos(b),dz=Math.sin(b);
    const tip=[x+dx*(3.5+(j%2)),y+1.5+(j%2)*1.3,z+dz*3.8];
    tube([[x,y,z],[x+dx*w,y+.4,z+dz*w],tip],.20+(i%2)*.07,branchMat);
    buds.push({p:tip,s:[.42,.62,.42]});
  }
 }
 instances(orb,toon(C.ecoViolet,.07),bodies);
 instances(orb,glow(C.ecoNucleus,.28),nuclei);
 instances(pod,toon(C.ecoBranch,.22),buds);
 // Peripheral translucent membranes: sparse silhouette against atmospheric fog.
 const membraneMaterial=new T.MeshStandardMaterial({color:C.ecoMembrane,transparent:true,opacity:.22,roughness:.35,metalness:.04,side:T.FrontSide,depthWrite:false});
 const membranes=[];
 for(let i=0;i<9;i++){const a=i*2.39996,x=Math.cos(a)*36,z=Math.sin(a)*32;membranes.push({p:[x,4+(i%3)*2.4,z],s:[2.5+(i%3),4.3,2.8],r:[.24,a,.18]});}
 instances(new T.SphereGeometry(1,16,12),membraneMaterial,membranes);
 // Low rounded rocks, clusters and small floating vesicles stay out of the task area.
 const rocks=[],lights=[];
 for(let i=0;i<50;i++){const a=i*2.39996,r=21+(i%5)*1.35,x=Math.cos(a)*r,z=Math.sin(a)*r*.9;rocks.push({p:[x,.25,z],s:[.5+(i%3)*.3,.3+(i%2)*.4,.65],r:[0,a,0]});}
 for(let i=0;i<24;i++){const a=i*2.39996,r=20+(i%5)*2;lights.push({p:[Math.cos(a)*r,1.2+(i%4)*.65,Math.sin(a)*r*.9],s:[.18,.25,.18]});}
 instances(pod,toon(C.ecoRock),rocks);
 const vesicles=instances(pod,glow(C.aurora,.55),lights);
 // Navigation bridges are inset visual markers, not barriers across the direct path.
 const rail=toon(C.alloyLight),deck=toon(C.ecoPath,.02);
 for(const x of [-13.8,13.8]){mesh(new T.BoxGeometry(2.7,.12,2.4),deck,scene,[x,-.075,4.5]);for(const z of [3.38,5.62]){mesh(new T.BoxGeometry(2.65,.07,.08),rail,scene,[x,.22,z]);for(const dx of [-1.2,1.2])mesh(new T.BoxGeometry(.1,.34,.1),rail,scene,[x+dx,.06,z]);}}
 const flow=instances(new T.SphereGeometry(.13,8,6),glow(C.ecoNucleus,.8),Array.from({length:24},()=>({p:[0,0,0],s:[1,1,1]})));
 return {update(now,reduced){const t=reduced?0:now*.000035;
  for(let i=0;i<24;i++){const q=river.curve.getPoint((i/24+t)%1);dummy.position.set(q.x,.05,q.z);dummy.rotation.set(0,0,0);dummy.scale.set(1.6,.45,.8);dummy.updateMatrix();flow.setMatrixAt(i,dummy.matrix);}flow.instanceMatrix.needsUpdate=true;
  if(!reduced)vesicles.position.y=Math.sin(now*.0007)*.23;
 }};
}
