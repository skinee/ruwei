import {style} from './style-tokens.js';
import {STROLL_SPEED,WALK_STEP_LENGTH} from './navigation.js';
const C=style.colors;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;

// An original, articulated research suit. All geometry is generated locally.
export function createExplorer(game){
  const {T,scene,mesh,material:mat}=game;
  const root=new T.Group(),rig=new T.Group();scene.add(root);root.add(rig);
  root.scale.setScalar(1.24);
  const porcelain=mat(C.suit,{roughness:.48,metalness:.08}),fabric=mat(C.suitDark,{roughness:.9}),metal=mat(C.alloyLight,{roughness:.38,metalness:.3});
  const gold=mat(C.gold,{roughness:.45,metalness:.18}),glass=mat(C.visor,{roughness:.18,metalness:.55}),glow=new T.MeshBasicMaterial({color:C.aurora});
  const sph=new T.SphereGeometry(1,16,12),box=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(1,1,1,12);
  const add=(g,geo,m,p,s)=>{const o=mesh(geo,m,g,p);if(s)o.scale.set(...s);return o;};
  const ell=(g,m,p,s)=>add(g,sph,m,p,s);
  const torso=ell(rig,porcelain,[0,.66,0],[.30,.38,.22]);
  ell(rig,fabric,[0,.40,0],[.27,.13,.20]);
  add(rig,box,metal,[0,.69,.20],[.28,.19,.055]);add(rig,box,glow,[0,.73,.236],[.18,.035,.018]);
  add(rig,box,gold,[0,.43,.195],[.35,.06,.05]);
  const head=new T.Group();head.position.y=1.16;rig.add(head);
  const nameAnchor=new T.Object3D();nameAnchor.position.y=.54;head.add(nameAnchor);
  ell(head,porcelain,[0,0,0],[.36,.33,.31]);ell(head,glass,[0,.015,.19],[.30,.235,.15]);
  // A clear, dark faceplate with expressive illuminated eyes.
  const eyes=[];
  for(const x of [-.115,.115])eyes.push(ell(head,glow,[x,.04,.329],[.052,.065,.016]));
  ell(head,metal,[0,-.11,.324],[.06,.018,.009]);
  for(const sign of [-1,1]){const ear=add(head,cyl,gold,[sign*.343,-.008,0],[.09,.065,.09]);ear.rotation.z=Math.PI/2;}
  const neck=add(rig,cyl,fabric,[0,.89,0],[.16,.12,.16]);
  // Backpack tanks and short antenna make the silhouette readable from behind.
  ell(rig,metal,[0,.68,-.225],[.245,.30,.13]);
  for(const sign of [-1,1]){
    add(rig,cyl,porcelain,[sign*.145,.65,-.32],[.075,.39,.075]);
    add(rig,cyl,gold,[sign*.145,.50,-.32],[.077,.08,.077]);
  }
  add(rig,box,glow,[0,.70,-.361],[.10,.12,.022]);
  add(head,cyl,metal,[.21,.34,-.07],[.021,.17,.021]);ell(head,glow,[.21,.44,-.07],[.045,.045,.045]);
  const legs=[],arms=[];
  for(const sign of [-1,1]){
    const hip=new T.Group();hip.position.set(sign*.145,.42,0);rig.add(hip);
    ell(hip,fabric,[0,-.075,0],[.105,.13,.105]);ell(hip,porcelain,[0,-.16,0],[.105,.17,.112]);
    const knee=new T.Group();knee.position.set(0,-.20,0);hip.add(knee);
    ell(knee,metal,[0,-.025,.048],[.085,.075,.065]);ell(knee,porcelain,[0,-.11,0],[.096,.12,.105]);
    ell(knee,fabric,[0,-.185,.045],[.118,.065,.16]);ell(knee,gold,[0,-.19,.12],[.10,.035,.065]);
    legs.push({hip,knee});
    const shoulder=new T.Group();shoulder.position.set(sign*.305,.79,0);rig.add(shoulder);shoulder.rotation.z=sign*.15;
    ell(shoulder,gold,[0,0,0],[.12,.12,.12]);ell(shoulder,porcelain,[0,-.13,0],[.088,.15,.085]);
    const elbow=new T.Group();elbow.position.y=-.24;shoulder.add(elbow);
    ell(elbow,fabric,[0,0,0],[.071,.07,.07]);ell(elbow,porcelain,[0,-.10,0],[.079,.11,.082]);
    ell(elbow,fabric,[0,-.20,.012],[.085,.079,.071]);
    arms.push({shoulder,elbow});
  }
  const shadow=mesh(new T.CircleGeometry(.48,30),new T.MeshBasicMaterial({color:C.background,transparent:true,opacity:.45,depthWrite:false}),scene,[0,.013,0]);shadow.rotation.x=-Math.PI/2;shadow.scale.set(1.2,.85,1);
  let phase=0,stride=0,gesture=null;
  function react(kind,now){gesture={kind,start:now};}
  function update(now,dt,q,previous,moving,reduced,travelDt=dt){
    root.position.set(q.x,.015,q.z);shadow.position.set(q.x,.013,q.z);
    const dx=q.x-previous.x,dz=q.z-previous.z;
    if(moving){
      const target=Math.atan2(dx,dz),delta=Math.atan2(Math.sin(target-rig.rotation.y),Math.cos(target-rig.rotation.y));
      rig.rotation.y+=delta*(reduced?1:1-Math.exp(-15*dt));
    }
    const walked=moving?Math.min(Math.hypot(dx,dz),6*travelDt):0;
    const pace=travelDt>0?clamp(walked/(STROLL_SPEED*travelDt),0,1):0;
    stride=lerp(stride,pace,1-Math.exp(-13*dt));
    phase=(phase+walked*Math.PI/WALK_STEP_LENGTH)%(Math.PI*2);
    const step=reduced?0:stride,elapsed=gesture?(now-gesture.start)/900:1;
    if(elapsed>=1)gesture=null;
    const wave=gesture&&!reduced?Math.sin(Math.PI*clamp(elapsed,0,1)):0;
    const radio=gesture?.kind==='radio';
    legs.forEach(({hip,knee},i)=>{const a=Math.sin(phase+i*Math.PI);hip.rotation.x=.43*a*step;knee.rotation.x=-.46*Math.max(0,-a)*step;});
    arms.forEach(({shoulder,elbow},i)=>{shoulder.rotation.x=-.33*Math.sin(phase+i*Math.PI)*step-(i===1?wave*(radio?1.1:.85):0);shoulder.rotation.z=(i?1:-1)*(.15+(i===1?wave*(radio?.08:.25):0));elbow.rotation.x=-.12-(i===1?wave*(radio?1.25:.65):0);});
    rig.position.y=reduced?0:Math.abs(Math.sin(phase))*.042*step+Math.sin(now/650)*.009*(1-stride);
    rig.rotation.x=step*.055;
    rig.rotation.z=Math.sin(phase)*.025*step;
    head.rotation.y=reduced?0:Math.sin(now/1550)*.08*(1-stride)*(1-wave);
    head.rotation.z=reduced?0:wave*.09;
    const blink=!reduced&&now%4600>4460?.14:1;eyes.forEach(o=>o.scale.y=.065*blink);
  }
  return {root,rig,shadow,nameAnchor,update,react};
}
