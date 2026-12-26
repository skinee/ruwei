import {style} from './style-tokens.js';
const C=style.colors;
// Small original structures, assembled from shared meshes and one material set.
export function createBonusArt(game){
 const {T,mesh,material:mat}=game;
 const metal=mat(C.alloyLight,{roughness:.43,metalness:.35}),dark=mat(C.deck,{roughness:.72}),ivory=mat(C.suit,{roughness:.45}),gold=mat(C.gold,{roughness:.4,metalness:.5}),leaf=mat(C.ecoMoss,{roughness:.7}),petal=mat(C.amethyst,{roughness:.48,emissive:C.amethyst,emissiveIntensity:.12});
 const teal=new T.MeshBasicMaterial({color:C.aurora}),amber=new T.MeshBasicMaterial({color:C.gold}),purple=new T.MeshBasicMaterial({color:C.amethyst}),shade=mat(C.visor,{roughness:.22,metalness:.25});
 const glass=mat(C.glass,{transparent:true,opacity:.31,roughness:.25,depthWrite:false});
 const box=new T.BoxGeometry(1,1,1),ball=new T.SphereGeometry(1,12,8),cyl=new T.CylinderGeometry(1,1,1,16),taper=new T.CylinderGeometry(.65,1,1,16),ringGeo=new T.TorusGeometry(1,.055,8,24),tip=new T.IcosahedronGeometry(1,0);
 const add=(g,geo,m,p,s,r)=>{const n=mesh(geo,m,g,p);if(s)n.scale.set(...s);if(r)n.rotation.set(...r);return n;};
 const group=(g,p=[0,0,0])=>{const n=new T.Group();n.position.set(...p);g.add(n);return n;};
 const ring=(g,m,p,s,r=[-Math.PI/2,0,0])=>add(g,ringGeo,m,p,[s,s,s],r);
 const pillar=(g,p,h,r=.07,m=metal)=>add(g,cyl,m,[p[0],p[1]+h/2,p[2]],[r,h,r]);
 const keys=[],flowers=[],stars=[],links=[];let robot=null,telescope=null;
 function platform(g,r){add(g,cyl,dark,[0,-.035,0],[r,.24,r]);ring(g,metal,[0,.10,0],r*.94);ring(g,teal,[0,.106,0],r*.79);}
 function garden(g){
  platform(g,1.2);add(g,cyl,leaf,[0,.12,0],[.92,.12,.92]);
  for(let i=0;i<6;i++){
   const a=i*Math.PI/3,x=Math.cos(a)*.68,z=Math.sin(a)*.68,h=.36+(i%3)*.09;
   const f=group(g,[x,.2,z]);add(f,taper,metal,[0,.04,0],[.2,.13,.2]);pillar(f,[0,.06,0],h,.041,leaf);
   for(const dir of [-1,1])add(f,ball,leaf,[dir*.10,h*.50,.02],[.16,.045,.07],[0,a,dir*.32]);
   const head=group(f,[0,h+.08,0]),heart=add(head,ball,amber,[0,0,0],[.085,.075,.085]);
   for(let j=0;j<5;j++){const b=j*2*Math.PI/5;add(head,ball,petal,[Math.cos(b)*.115,.008,Math.sin(b)*.115],[.12,.052,.065],[0,-b,0]);}
   head.rotation.x=(i%2?.22:-.18);flowers.push({head,heart});
  }
  // open pavilion: curved crown and three slender columns
  for(const a of [Math.PI*.19,Math.PI*.86,Math.PI*1.52]){const x=Math.cos(a)*1.04,z=Math.sin(a)*1.04;pillar(g,[x,.12,z],1.24,.052);add(g,ball,teal,[x,1.38,z],[.075,.075,.075]);}
  ring(g,metal,[0,1.4,0],1.06);ring(g,teal,[0,1.43,0],.78);
 }
 function piano(g){
  platform(g,1.12);
  for(const x of [-.67,.67]){add(g,box,metal,[x,.39,0],[.11,.58,.64]);add(g,box,dark,[x,.16,0],[.30,.10,.75]);}
  add(g,box,dark,[0,.69,0],[1.65,.22,.78]);add(g,box,gold,[0,.81,-.30],[1.62,.08,.12]);
  for(let i=0;i<8;i++){const x=(i-3.5)*.19;const key=add(g,box,ivory,[x,.83,.10],[.172,.12,.58]);const top=add(g,box,teal,[x,.897,-.11],[.13,.014,.08]);const light=top.material.clone();top.material=light;keys.push({key,top,light,at:-Infinity});}
  for(const i of [0,1,3,4,5])add(g,box,dark,[(i-3)*.19+.095,.93,-.15],[.09,.10,.33]);
  const rack=group(g,[0,.90,-.33]);rack.rotation.x=-.20;add(rack,box,metal,[0,.26,0],[1.14,.44,.08]);add(rack,box,shade,[0,.26,.05],[.99,.33,.025]);
  for(let i=0;i<6;i++)add(rack,box,teal,[(i-2.5)*.14,.18+(i%3)*.062,.069],[.085,.035,.018]);
  // Little bench and corner speakers.
  add(g,box,ivory,[0,.37,.95],[.70,.13,.33]);for(const x of [-.26,.26])add(g,box,metal,[x,.22,.95],[.07,.28,.08]);
  for(const x of [-.83,.83]){add(g,box,dark,[x,.95,-.30],[.20,.32,.22]);add(g,ball,amber,[x,.96,-.17],[.065,.065,.027]);}
 }
 function robotModel(parent,scale=1){
  const g=group(parent);g.scale.setScalar(scale);
  add(g,ball,ivory,[0,.78,0],[.30,.29,.25]);add(g,ball,shade,[0,.81,.19],[.24,.145,.105]);
  for(const x of [-.083,.083]){add(g,ball,teal,[x,.83,.273],[.035,.048,.016]);add(g,ball,metal,[Math.sign(x)*.30,.76,0],[.10,.12,.10]);}
  pillar(g,[0,1.02,0],.17,.021,gold);add(g,ball,amber,[0,1.22,0],[.056,.056,.056]);add(g,taper,gold,[0,.53,0],[.13,.17,.13]);
  const thruster=add(g,ball,teal,[0,.40,0],[.105,.15,.105]);return {g,thruster};
 }
 function companion(g){platform(g,.84);add(g,taper,metal,[0,.20,0],[.5,.22,.5]);ring(g,purple,[0,.33,0],.48);robot=robotModel(g);for(const i of [-1,1])add(g,box,metal,[i*.55,.26,.0],[.11,.37,.35]);}
 function observatory(g){
  platform(g,1.15);add(g,taper,metal,[0,.35,0],[.51,.50,.51]);ring(g,gold,[0,.60,0],.36);
  const pivot=group(g,[0,.82,0]);pivot.rotation.z=-.55;
  add(pivot,cyl,ivory,[0,.27,0],[.18,.58,.18]);add(pivot,cyl,metal,[0,.56,0],[.225,.13,.225]);add(pivot,cyl,glass,[0,.64,0],[.17,.038,.17]);ring(pivot,teal,[0,.66,0],.17);add(pivot,cyl,dark,[0,-.07,0],[.12,.19,.12]);telescope=pivot;
  ring(g,gold,[0,.55,0],.88,[0,0,0]);ring(g,purple,[0,.68,0],.96,[0,Math.PI/2,0]);
  const sky=group(g,[0,1.48,-.35]),coords=[[-.64,-.15,0],[-.34,.26,0],[.02,.05,0],[.37,.41,0],[.72,-.02,0]];
  for(const p of coords){const orb=add(sky,tip,amber,p,[.062,.062,.062]);stars.push(orb);}
  for(let i=1;i<coords.length;i++){const a=new T.Vector3(...coords[i-1]),b=new T.Vector3(...coords[i]);const geom=new T.BufferGeometry().setFromPoints([a,b]);const line=new T.Line(geom,new T.LineBasicMaterial({color:C.aurora}));sky.add(line);links.push(line);}
 }
 return {
  build(g,id){if(id==='garden')garden(g);else if(id==='chime')piano(g);else if(id==='companion')companion(g);else observatory(g);},
  follower(parent){return robotModel(parent,.78);},
  playKey(i){if(keys[i])keys[i].at=performance.now();},
  update(now,fun,reduced){
   const t=reduced?0:now*.001;
   flowers.forEach(({head,heart},i)=>{const lit=!!fun?.bloom?.[i],f=lit?1.36:1;head.scale.setScalar(f);heart.visible=lit||i%2===0;head.rotation.y=t*.25+i*.6;});
   keys.forEach(({key,top,light,at})=>{const pulse= Math.max(0,1-(now-at)/340);key.position.y=.83-.065*pulse;top.position.y=.897-.065*pulse;light.color.set(pulse>0?C.gold:C.aurora);});
   if(robot){robot.g.position.y=.10+Math.sin(t*2.1)*.09;robot.g.rotation.y=Math.sin(t*.8)*.35;robot.thruster.scale.y=.15*(1+.15*Math.sin(t*6));}
   if(telescope)telescope.rotation.y=Math.sin(t*.32)*.35;
   const n=fun?.constellation?.length??0;stars.forEach((s,i)=>{s.scale.setScalar(i<n?.105:.045);s.rotation.y=t*.5+i;});links.forEach((l,i)=>l.visible=i+1<n);
  }
 };
}
