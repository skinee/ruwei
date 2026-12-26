import {style} from './style-tokens.js';
import {STATIONS,stationFor,objectPosition} from './world-map.js';
import {OBJECTS} from './content.js';
import {EXHIBITS,QUESTIONS} from './mission.js';
const C=style.colors;
export const easeOut=t=>1-Math.pow(1-Math.max(0,Math.min(t,1)),3);
export const smoothStep=t=>{const q=Math.max(0,Math.min(1,t));return q*q*(3-2*q);};
const duration={inspect:950,correct:850,incorrect:850,rescan:1750,skip:1000,place:560,repair:650,misaligned:650,gapCollapse:850,bridge:780,audit:1000,validation:1450,evidence:1000,peer:750,complete:1250};
export function createTaskEffects(game){
  const {T,scene}=game;
  const root=new T.Group();scene.add(root);root.visible=false;
  const material=new T.MeshBasicMaterial({color:C.aurora,transparent:true,opacity:.7,depthWrite:false,side:T.DoubleSide});
  const ring=new T.Mesh(new T.TorusGeometry(1,.035,7,44),material);ring.rotation.x=-Math.PI/2;root.add(ring);
  const scan=new T.Mesh(new T.RingGeometry(.96,1.0,48),new T.MeshBasicMaterial({color:C.aurora,transparent:true,opacity:.42,side:T.DoubleSide,depthWrite:false}));scan.rotation.x=-Math.PI/2;root.add(scan);
  const sparkMat=new T.MeshBasicMaterial({color:C.gold,transparent:true,opacity:.8,depthWrite:false});
  const sparks=new T.InstancedMesh(new T.IcosahedronGeometry(.065,0),sparkMat,12);root.add(sparks);sparks.frustumCulled=false;
  const dummy=new T.Object3D();let event=null,layer=null;
  const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  function finishLayer(){if(layer){layer.mesh.position.set(layer.x,layer.y,layer.z);layer.mesh.rotation.z=layer.rotation;layer=null;}game.tower.rotation.z=0;}
  function clear(){
    if(event){const station=game.stationMeshes.get(event.id);
      if(station?.scanner){station.scanner.head.position.x=0;station.scanner.cone.visible=false;}
      if(station?.crane)station.crane.position.y=1.92;
      if(station?.cards)station.cards.forEach(card=>{card.position.y=.77;card.rotation.x=0;});
      if(station?.hologram)station.hologram.wire.scale.setScalar(1);
      if(station?.receipt){station.receipt.visible=false;station.receipt.position.z=.44;station.lever.rotation.x=0;}
      if(station?.channels)station.channels.forEach(({hit})=>{hit.position.z=-.13;});
    }
    finishLayer();root.visible=false;event=null;
  }
  function play(kind,id){
    clear();const specimen=OBJECTS.find(o=>o.id===id),station=STATIONS.find(s=>s.id===id)??stationFor(game.lastData?.step??0),p=specimen?objectPosition(specimen):station;
    const warning=['incorrect','skip','misaligned','gapCollapse'].includes(kind);
    const color=warning?C.warning:kind==='correct'||kind==='complete'?C.correct:C.aurora;
    material.color.set(color);scan.material.color.set(color);sparkMat.color.set(color);
    root.position.set(p.x,.17,p.z);root.visible=true;
    event={kind,id:specimen?id:station.id,start:performance.now(),duration:duration[kind]??900};
    if(['place','repair','misaligned'].includes(kind)){
      const r=game.lastData?.rebuild,n=kind==='misaligned'||kind==='repair'?3:r?.placed.at(-1),m=game.plates[(n??1)-1];
      if(m?.visible)layer={mesh:m,x:m.position.x,y:m.position.y,z:m.position.z,rotation:m.rotation.z};
    }
    if(!reduced())game.explorer?.react(kind,event.start);
    if(reduced()){finishLayer();root.visible=false;event=null;}
  }
  function update(now){
    if(!event)return;
    const q=Math.max(0,Math.min(1,(now-event.start)/event.duration)),e=easeOut(q),wave=Math.sin(q*Math.PI),station=game.stationMeshes.get(event.id);
    ring.scale.setScalar(.65+e*1.05);material.opacity=.82*(1-q);
    scan.position.y=event.kind==='inspect'?q*1.55:wave*.7;scan.scale.setScalar(event.kind==='inspect'?1.15:.65+q*.50);scan.material.opacity=.45*(1-q);
    sparkMat.opacity=(1-q)*.85;
    for(let i=0;i<12;i++){const a=i*Math.PI/6;dummy.position.set(Math.cos(a)*(.3+e*1.3),.2+wave*(.45+(i%3)*.13),Math.sin(a)*(.3+e*1.3));dummy.scale.setScalar(1-q*.65);dummy.updateMatrix();sparks.setMatrixAt(i,dummy.matrix);}sparks.instanceMatrix.needsUpdate=true;
    if(layer){const m=layer.mesh;if(event.kind==='repair'){m.position.x=layer.x+.36*(1-e);m.rotation.z=layer.rotation+.29*(1-e);}else{m.position.y=layer.y+.95*(1-e);m.position.x=layer.x+.42*(1-e);m.rotation.z=layer.rotation-(event.kind==='misaligned'?.20:0)*(1-e);}}
    if(station?.scanner&&['rescan','skip'].includes(event.kind)){station.scanner.head.position.x=event.kind==='rescan'?Math.sin(q*Math.PI*2)*.76:0;station.scanner.cone.visible=event.kind==='rescan';station.scanner.cone.material.opacity=.30*wave;}
    if(station?.crane&&['place','repair','bridge','misaligned'].includes(event.kind))station.crane.position.y=1.92-.66*wave;
    if(event.kind==='gapCollapse')game.tower.rotation.z=Math.sin(q*Math.PI*3)*.23*(1-q);
    if(station?.hologram&&['audit','validation'].includes(event.kind))station.hologram.wire.scale.setScalar(1+.35*wave);
    if(station?.cards&&event.kind==='evidence'){
      const card=station.cards[EXHIBITS.indexOf(game.lastData?.mission?.exhibits?.at(-1))];
      if(card){card.position.y=.77+.48*wave;card.rotation.x=-.5*wave;}
    }
    if(station?.receipt&&event.kind==='complete'){station.lever.rotation.x=-.78*wave;station.receipt.visible=true;station.receipt.position.z=.44+.45*e;}
    if(station?.channels&&event.kind==='peer')station.channels.forEach(({hit},i)=>{hit.position.z=-.13+(game.lastData?.mission?.visitor===QUESTIONS[i]?wave*.065:0);});
    if(q>=1)clear();
  }
  return {play,update,clear};
}
