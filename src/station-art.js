import {style} from './style-tokens.js';
const C=style.colors;
export const LAB_SIGNS={survey:'labSignSurvey',gap:'labSignGap',rebuild:'labSignRebuild',audit:'labSignAudit',evidence:'labSignEvidence',wall:'labSignWall',ticket:'labSignTicket'};

// Every landmark is a small original laboratory. The same structural kit
// gives the map a coherent visual language without hiding the specimens.
export function createStationArt(game,id,g){
  const {T,mesh,material:mat}=game;
  const shell=mat(C.suit,{roughness:.62}),base=mat(C.deck,{roughness:.8}),steel=mat(C.alloy,{roughness:.45,metalness:.25}),edge=mat(C.alloyLight,{roughness:.35,metalness:.3});
  const gold=mat(C.gold,{roughness:.5}),dark=mat(C.visor,{roughness:.35,metalness:.12});
  const cyan=new T.MeshBasicMaterial({color:C.aurora}),violet=new T.MeshBasicMaterial({color:C.amethyst}),warm=new T.MeshBasicMaterial({color:C.gold});
  const glass=mat(C.glass,{transparent:true,opacity:.27,depthWrite:false,roughness:.23});
  const box=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(1,1,1,20),sphere=new T.IcosahedronGeometry(1,1),torus=new T.TorusGeometry(1,.045,8,40);
  const add=(geo,m,p,s,parent=g)=>{const o=mesh(geo,m,parent,p);if(s)o.scale.set(...s);return o;};
  const b=(m,p,s,parent=g)=>add(box,m,p,s,parent);
  const c=(m,p,s,parent=g)=>add(cyl,m,p,s,parent);
  const r=(m,p,s,vertical=false,parent=g)=>{const o=add(torus,m,p,[s,s,s],parent);if(!vertical)o.rotation.x=-Math.PI/2;return o;};
  const mark=(x,z,m=cyan)=>b(m,[x,.085,z],[.28,.045,.08]);
  c(base,[0,-.015,0],[1.30,.18,1.30]);c(steel,[0,.075,0],[1.18,.08,1.18]);mark(0,1.06);
  if(LAB_SIGNS[id]){
    const accent=id==='gap'||id==='rebuild'?warm:id==='audit'||id==='wall'?violet:cyan;
    for(const x of [-1,1]){
      b(steel,[x,.012,1.67],[.26,.035,1.24]);
      for(let i=0;i<3;i++)b(accent,[x,.036,1.27+i*.39],[.16,.025,.16]);
    }
  }
  const ring=r(new T.MeshBasicMaterial({color:C.label,transparent:true,opacity:.1,depthWrite:false}),[0,.14,0],1.25);
  const parts={g,ring,id,animated:[],status:[],idle:null};
  const control=(hit,x,y,z)=>({hit,labelPosition:new T.Vector3(x,y,z)});
  const post=(x,z,h)=>{b(steel,[x,h/2,z],[.24,h,.29]);b(shell,[x,h*.73,z+.16],[.18,h*.38,.06]);};
  const screen=(x,y,z,w,h)=>{b(edge,[x,y,z],[w,h,.18]);b(dark,[x,y,z+.105],[w*.88,h*.8,.04]);for(let j=0;j<3;j++)b(cyan,[x-w*.28+j*w*.25,y-h*.20,z+.135],[w*.14,h*.25*(j+1),.025]);};
  if(id==='arrival'){
    for(const x of [-1.05,1.05])post(x,-.24,2.15);
    b(shell,[0,2.15,-.24],[2.22,.28,.45]);b(warm,[0,2.14,.01],[1.64,.055,.05]);
    const portal=r(cyan,[0,1.15,-.20],.83,true);r(edge,[0,1.15,-.22],.93,true);
    const membrane=add(new T.CircleGeometry(.81,40),new T.MeshBasicMaterial({color:C.aurora,transparent:true,opacity:.13,side:T.DoubleSide,depthWrite:false}),[0,1.15,-.20]);
    parts.idle=(t,active)=>{portal.rotation.z=t*.18;membrane.material.opacity=active?.33:.10;};
  }else if(id==='survey'){
    // Rotating objective and a specimen tray under its optical head.
    c(shell,[0,.27,-.2],[.65,.36,.65]);c(dark,[0,.48,-.2],[.47,.08,.47]);
    b(steel,[-.62,.99,-.35],[.22,1.28,.29]);b(shell,[-.14,1.57,-.35],[1.1,.25,.38]);
    c(edge,[.28,1.25,-.35],[.24,.45,.24]);c(cyan,[.28,1.01,-.35],[.16,.08,.16]);
    r(violet,[0,.54,-.2],.39);screen(.78,.72,.24,.56,.36);
  }else if(id==='gap'){
    for(const x of [-1.0,1.0])post(x,-.20,1.8);
    b(shell,[0,1.84,-.2],[2.25,.27,.46]);b(warm,[0,1.66,-.02],[1.62,.06,.09]);
    const head=new T.Group();g.add(head);head.position.set(0,1.52,-.20);
    b(edge,[0,0,0],[.42,.22,.42],head);c(warm,[0,-.17,0],[.14,.12,.14],head);
    const cone=add(new T.ConeGeometry(.52,1.18,24,1,true),new T.MeshBasicMaterial({color:C.gold,transparent:true,opacity:.12,side:T.DoubleSide,depthWrite:false}),[0,-.81,0],null,head);
    cone.rotation.z=Math.PI;cone.visible=false;parts.scanner={head,cone};
    parts.scanner.middleLamp=null;
    for(let i=0;i<6;i++){
      const lamp=b(new T.MeshBasicMaterial({color:i===3?C.warning:C.aurora}),[(i-2.5)*.25,1.60,.075],[.15,.053,.04]);
      if(i===3)parts.scanner.middleLamp=lamp;
    }
    for(const x of [-.60,0,.60]){b(dark,[x,.32,.32],[.47,.32,.68]);b(glass,[x,.51,.32],[.45,.065,.65]);}
  }else if(id==='rebuild'){
    // The actual slice tower sits in an open loading bay (slightly north).
    for(const x of [-1.17,1.17])post(x,-1.05,2.20);
    b(shell,[0,2.22,-1.05],[2.62,.27,.49]);b(warm,[0,2.05,-.78],[2.03,.05,.08]);
    const crane=new T.Group();g.add(crane);crane.position.set(0,1.92,-.78);
    b(edge,[0,0,0],[.48,.24,.50],crane);for(const x of [-.27,.27])b(cyan,[x,-.15,.02],[.1,.22,.12],crane);
    parts.crane=crane;
  }else if(id==='audit'){
    for(const x of [-.95,.95]){
      b(steel,[x,.78,-.25],[.46,1.48,.78]);b(shell,[x,1.52,-.25],[.50,.10,.84]);
      for(let j=0;j<4;j++){b(dark,[x,.38+j*.27,.18],[.34,.16,.06]);parts.status.push(b(cyan,[x+.09,.38+j*.27,.22],[.09,.05,.035]));}
    }
    c(base,[0,.34,-.18],[.52,.42,.52]);r(cyan,[0,.59,-.18],.51);
    const model=add(sphere,glass,[0,1.15,-.18],[.52,.52,.52]);
    const wire=add(new T.IcosahedronGeometry(.50,1),new T.MeshBasicMaterial({color:C.aurora,wireframe:true,transparent:true,opacity:.55}),[0,1.15,-.18]);
    parts.hologram={model,wire};parts.idle=t=>{model.rotation.y=t*.5;wire.rotation.y=t*.5;};
  }else if(id==='evidence'){
    b(steel,[0,.32,-.28],[2.41,.56,.83]);b(shell,[0,.65,-.28],[2.54,.14,.96]);
    const cards=[];parts.exhibitParts=[];
    for(let i=0;i<3;i++){
      const x=(i-1)*.77,card=new T.Group();g.add(card);card.position.set(x,.77,-.17);
      const hit=b(dark,[0,0,0],[.65,.065,.61],card);
      const signal=b(new T.MeshBasicMaterial({color:C.muted}),[0,.04,.21],[.34,.025,.06],card);
      for(let j=0;j<3;j++)b(i===2?violet:cyan,[-.06,.041,-.19+j*.13],[.31-j*.045,.018,.042],card);
      parts.exhibitParts.push({...control(hit,x,.82,-.56),signal});cards.push(card);
    }
    parts.cards=cards;screen(.64,1.05,-.70,.65,.40);
  }else if(id==='wall'){
    for(const x of [-1.1,1.1])post(x,-.30,1.74);
    b(steel,[0,1.11,-.30],[2.25,1.30,.22]);b(shell,[0,1.84,-.3],[2.40,.16,.40]);
    parts.channels=[];
    for(let i=0;i<3;i++){
      const x=(i-1)*.68,hit=b(dark,[x,1.11,-.13],[.56,.88,.06]);
      const signal=b(new T.MeshBasicMaterial({color:C.muted}),[x,1.38,-.08],[.36,.20,.04]);
      for(let j=0;j<3;j++)b(edge,[x,1.13-j*.14,-.08],[.34,.045,.025]);
      parts.channels.push({...control(hit,x,.69,.06),signal});
    }
    const dish=r(violet,[0,2.08,-.31],.23,true);
    parts.idle=t=>{dish.rotation.y=Math.sin(t*.9)*.5;};
  }else{
    // Return terminal has a physical receipt slot and a docking beacon.
    b(steel,[0,.60,-.20],[1.22,1.12,.85]);b(shell,[0,1.19,-.2],[1.32,.18,.92]);
    screen(0,1.01,.27,.87,.43);b(warm,[0,.67,.26],[.55,.07,.12]);
    const lever=new T.Group();g.add(lever);lever.position.set(.68,.89,.25);
    b(steel,[0,0,0],[.20,.30,.24],lever);const grip=b(warm,[0,.19,0],[.30,.13,.23],lever);
    parts.lever=lever;parts.publish=control(grip,.68,.92,.65);
    parts.receipt=b(shell,[0,.64,.44],[.48,.11,.32]);parts.receipt.visible=false;
  }
  return parts;
}
