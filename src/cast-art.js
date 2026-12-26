import {style} from './style-tokens.js';
const C=style.colors;
export const CAST_STYLE={
 guide:{height:1.02,head:[.36,.32,.31],accent:'aurora',body:'suit'},
 moss:{height:.88,head:[.43,.32,.38],accent:'amethyst',body:'ecoMoss'},
 forge:{height:1.10,head:[.38,.32,.32],accent:'gold',body:'alloyLight'},
 quill:{height:1.21,head:[.32,.35,.30],accent:'glass',body:'suitDark'}
};
export function createCastActor(game,n){
 const {T,scene,mesh,material:mat}=game,style=CAST_STYLE[n.id]??CAST_STYLE.guide;
 const root=new T.Group();root.position.set(n.x,0,n.z);scene.add(root);
 const rig=new T.Group();root.add(rig);rig.scale.setScalar(style.height);
 const shell=mat(C[style.body],{roughness:.65}),accent=mat(C[style.accent],{roughness:.48,emissive:C[style.accent],emissiveIntensity:.12}),mid=mat(C.suit,{roughness:.65}),dark=mat(C.visor,{roughness:.38});
 const light=new T.MeshBasicMaterial({color:C[style.accent]}),white=new T.MeshBasicMaterial({color:C.text});
 const sph=new T.SphereGeometry(1,16,12),box=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(1,1,1,12),torus=new T.TorusGeometry(1,.055,8,32);
 const add=(g,geo,m,p,s)=>{const o=mesh(geo,m,g,p);if(s)o.scale.set(...s);return o;};
 const ell=(g,m,p,s)=>add(g,sph,m,p,s),b=(g,m,p,s)=>add(g,box,m,p,s);
 const ring=add(root,torus,new T.MeshBasicMaterial({color:C[style.accent],transparent:true,opacity:.5}),[0,.02,0],[.65,.65,.65]);ring.rotation.x=-Math.PI/2;
 const shadow=add(root,new T.CircleGeometry(.48,24),new T.MeshBasicMaterial({color:C.background,transparent:true,opacity:.35,depthWrite:false}),[0,.015,0],[1.05,.8,1]);shadow.rotation.x=-Math.PI/2;
 const head=new T.Group();rig.add(head);head.position.y=1.14;
 const eyes=[],brows=[],arms=[];
 if(n.id==='moss'){
   // Round, plantlike fictional observer: broad leaf collar and translucent sprout fins.
   ell(rig,shell,[0,.57,0],[.39,.40,.30]);ell(rig,mid,[0,.54,.20],[.25,.25,.12]);
   for(let i=0;i<7;i++){const a=i*Math.PI*2/7;const leaf=ell(rig,accent,[Math.sin(a)*.32,.83,Math.cos(a)*.27],[.17,.055,.30]);leaf.rotation.y=a;}
   ell(head,shell,[0,0,0],style.head);
   for(const sign of [-1,1]){const sprout=ell(head,accent,[sign*.24,.28,-.02],[.12,.27,.075]);sprout.rotation.z=-sign*.45;}
   ell(head,mid,[0,-.025,.26],[.34,.25,.12]);
 }else if(n.id==='forge'){
   // Heavy maintenance suit, broad chest, helmet, utility belt and articulated wrench glove.
   b(rig,shell,[0,.60,0],[.68,.60,.42]);ell(rig,accent,[0,.83,.02],[.40,.16,.26]);
   b(rig,dark,[0,.37,.20],[.63,.13,.11]);b(rig,accent,[0,.37,.27],[.16,.12,.04]);
   for(const x of [-.23,.23])b(rig,mid,[x,.48,.27],[.12,.19,.10]);
   ell(head,mid,[0,0,0],style.head);ell(head,dark,[0,.015,.22],[.31,.19,.13]);
   b(head,accent,[0,.29,0],[.72,.13,.60]);b(head,accent,[0,.23,.34],[.66,.08,.17]);b(head,light,[0,.29,.31],[.16,.09,.05]);
 }else if(n.id==='quill'){
   // Tall archival scholar, tapered coat, shoulder cape and suspended data ring.
   const coat=add(rig,new T.CylinderGeometry(.25,.39,.70,12),shell,[0,.50,0],[1,1,.78]);
   ell(rig,accent,[0,.81,-.06],[.39,.15,.22]);b(rig,mid,[0,.80,.22],[.13,.14,.05]);
   ell(head,shell,[0,0,0],style.head);ell(head,mid,[0,.015,.20],[.27,.27,.14]);
   const halo=add(head,torus,accent,[0,.39,0],[.24,.24,.24]);halo.rotation.x=-Math.PI/2;
   for(const x of [-.11,.11]){const frame=add(head,torus,dark,[x,.03,.34],[.091,.091,.091]);}
   b(head,dark,[0,.03,.35],[.05,.022,.02]);
 }else{
   // Slim young guide in a research suit, collar, orange scarf and sensor pod.
   ell(rig,shell,[0,.61,0],[.30,.40,.23]);ell(rig,accent,[0,.89,0],[.30,.10,.23]);
   const scarf=ell(rig,accent,[.30,.73,-.13],[.10,.24,.055]);scarf.rotation.z=.45;
   ell(head,mid,[0,0,0],style.head);ell(head,dark,[0,.015,.22],[.31,.22,.12]);
   ell(head,accent,[-.31,.07,0],[.085,.14,.10]);add(head,cyl,accent,[.22,.35,-.04],[.025,.18,.025]);ell(head,light,[.22,.46,-.04],[.05,.05,.05]);
   ell(rig,dark,[0,.63,-.24],[.24,.28,.13]);b(rig,light,[0,.65,-.36],[.12,.12,.025]);
 }
 const faceLight=n.id==='moss'||n.id==='quill'?dark:light;
 for(const sign of [-1,1]){
  const eye=ell(head,faceLight,[sign*.108,.045,.345],[.050,.060,.023]);eyes.push(eye);
  const brow=b(head,faceLight,[sign*.108,.147,.325],[.09,.022,.025]);brows.push(brow);
  ell(rig,dark,[sign*.14,.18,0],[.10,.17,.12]);
  ell(rig,n.id==='moss'?shell:mid,[sign*.14,.06,.075],[.135,.075,.18]);
  const arm=new T.Group();rig.add(arm);arm.position.set(sign*(n.id==='forge'?.36:.32),.80,0);arm.rotation.z=sign*.18;
  ell(arm,accent,[0,0,0],[.12,.13,.12]);ell(arm,shell,[0,-.15,0],[.10,.19,.10]);ell(arm,dark,[0,-.31,.035],[.10,.10,.10]);arms.push(arm);
 }
 const mouth=ell(head,faceLight,[0,-.09,.35],[.065,.024,.015]);
 // Props reinforce role even at long distance.
 if(n.id==='moss'){ell(rig,accent,[-.42,.41,.20],[.10,.12,.10]);ell(rig,light,[-.42,.58,.20],[.07,.08,.07]);}
 if(n.id==='forge'){b(arms[1],mid,[0,-.43,.03],[.08,.23,.07]);add(arms[1],torus,accent,[0,-.57,.03],[.10,.10,.10]);}
 if(n.id==='quill'){b(arms[0],dark,[0,-.33,.14],[.25,.30,.07]);b(arms[0],light,[0,-.33,.18],[.16,.22,.02]);}
 root.traverse(m=>{if(m.isMesh){m.userData.npc=n.id;game.pickables.push(m);}});
 let facing=0;
 function update(now,player,reduced,mood='idle',active=false){
   const dx=player.x-root.position.x,dz=player.z-root.position.z;
   if(active){const camera=game.camera?.position;facing=camera?Math.atan2(camera.x-root.position.x,camera.z-root.position.z):Math.atan2(dx,dz);}else if(Math.hypot(dx,dz)<5)facing=Math.atan2(dx,dz);
   const delta=Math.atan2(Math.sin(facing-rig.rotation.y),Math.cos(facing-rig.rotation.y));
   rig.rotation.y+=reduced?delta:delta*.12;
   const t=reduced?0:now*.001,greeting=active&&!reduced?(.5+.5*Math.sin(t*5)):0;
   rig.position.y=reduced?0:Math.sin(t*2+root.position.x)*.025;
   const blink=!reduced&&now%4700>4500?.13:1;
   eyes.forEach((e,i)=>{e.scale.y=.06*blink*(mood==='pleased'?.65:1);});
   brows.forEach((b,i)=>{b.rotation.z=(i?1:-1)*(mood==='think'?.19:mood==='pleased'?-.16:0);});
   mouth.scale.y=mood==='talk'&&active&&!reduced?.018+.026*greeting:.024;
   head.rotation.z=reduced?0:mood==='think'?.12:active?Math.sin(t*2)*.045:0;
   arms[0].rotation.x=active&&!reduced?-.24-.23*greeting:0;
   arms[1].rotation.x=active&&!reduced?(mood==='pleased'?-.8:-.40)*greeting:0;
   ring.material.opacity=active?.9:.38;
 }
 return {g:root,body:rig,update};
}
