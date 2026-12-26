import {sectionTexture} from './section-art.js';
import {registrationReady,currentSection,draftRegistration,sectionOffset,previousSection} from './section-data.js';
import {OBJECTS,TYPES,AI_LABELS,FEATURES} from './content.js';
import {style} from './style-tokens.js';
import {stationFor,objectPosition} from './world-map.js';
import {pendingFieldLesson} from './journey.js';
import {EXHIBITS,QUESTIONS} from './mission.js';
const C=style.colors;
export function availableLayers(data){
 if(data?.step!==3)return [];
 const r=data.rebuild;if(r.misaligned&&!r.fixed||data.choice==='skip'&&r.gapFailure||r.rescanPhase==='return')return [];
 return (data.choice==='skip'?[1,2,3,5,6]:[1,2,3,4,5,6]).filter(n=>!r.placed.includes(n));
}
export function acceptsDrop(point,tower,rotation=0){return !!point&&Math.hypot(point.x-tower.x,point.z-tower.z)<1.65&&Math.abs(Math.atan2(Math.sin(rotation),Math.cos(rotation)))<Math.PI/22;}
export function workbenchActions(data){
 if(!data)return [];
 const page=data.lesson?.step===data.step?data.lesson.id:'';
 if(data.step===1&&data.course&&page!=='kind')return [];
 if(data.step===1)return TYPES.map(type=>({id:'label:'+type,label:type}));
 if(data.step===2)return [
  ...['rescan','skip'].map(choice=>({id:'choice:'+choice,label:choice})),
  ...(data.choice?[{id:'confirmScan',label:'confirmScan'}]:[])
 ];
 if(data.step===3){
  const r=data.rebuild,n=currentSection(data);
  if(r.rescanPhase==='scanner')return [{id:'acquireMissing',label:'acquireMissing'}];
  if(r.rescanPhase==='required'||r.rescanPhase==='return')return [];
  if(r.misaligned&&!r.fixed&&registrationReady(data,n))return [{id:'layer:3',label:'alignPlate'}];
  if(n>1&&!registrationReady(data,n)&&!(n===5&&data.choice==='skip'))return [
   {id:'adjustSlice:-1',label:'adjustSliceLeft'},{id:'register',label:'sectionConfirm'},{id:'adjustSlice:1',label:'adjustSliceRight'}
  ];
  return [];
 }
 if(data.step===4){
  if(data.course?.revision===2)return [];
  if(!data.rebuttal?.submitted&&!/^(sample|reason)/.test(page))return AI_LABELS.map(a=>({id:'worldAudit:'+a.id,label:a.id.toUpperCase()+' · '+a.confidence+'%',literal:true,selected:data.rebuttal.selected.includes(a.id)}));
  if(['features','features2'].includes(page))return FEATURES.map(feature=>({id:'toolFeature:'+feature,label:feature,selected:data.model.features.includes(feature),disabled:data.model.features.length>=3&&!data.model.features.includes(feature)}));
  if(page==='cut'&&data.model.features.length>=2)return [{id:'run',label:'labStartTest'}];
  if(page==='restore'&&data.model.challenge?.phase==='restore')return [{id:'incidentRestore',label:'labRestoreData'}];
 }
 if(data.step===5){
  const names=['labCardMap','labCardLabels','labCardTest'];
  const saved=data.mission?.exhibits??[];
  const tools=EXHIBITS.map((id,i)=>{
   const selected=saved.includes(id),loaded=page==='e'+i&&!selected;
   return {id:loaded?'missionRecord:exhibit/'+id:'card:e'+i,label:loaded?'labMountExhibit':names[i],selected,mount:'exhibitParts',slot:i};
  });
  if(EXHIBITS.every(id=>saved.includes(id)))tools.push({id:'next',label:'labSendExhibit',selected:true});
  return tools;
 }
 if(data.step===6){
  const selected=data.mission?.visitor;
  const tools=QUESTIONS.map((id,i)=>({id:'missionRecord:visitor/'+id,label:['labQuestionMap','labQuestionAI','labQuestionLimits'][i],selected:selected===id,mount:'channels',slot:i}));
  if(QUESTIONS.includes(selected))tools.push({id:'next',label:'labEndCall',selected:true});
  return tools;
 }
 if(data.step===7&&(!data.course||data.course.reportSlice===4))return [{id:'missionRecord:publish/submitMap',label:'labPublish',mount:'publish',selected:true}];
 return [];
}
function visibleTree(object){for(let o=object;o;o=o.parent)if(!o.visible)return false;return true;}
// Physical workbench controls share the same actions as accessible HTML controls.
export function createWorkbench(game,dispatch){
 const {T,scene,mesh,material}=game;
 const root=new T.Group();scene.add(root);root.visible=false;
 const tiles=new T.Group();root.add(tiles);
 const rackMat=material(C.alloy,{roughness:.65}),tileMat=material(C.ecoPath,{roughness:.42});
 const glow=new T.MeshBasicMaterial({color:C.label,transparent:true,opacity:.75,depthWrite:false});
 const pad=mesh(new T.RingGeometry(1.28,1.42,48),glow,root,[0,.065,0]);pad.rotation.x=-Math.PI/2;
 const base=mesh(new T.BoxGeometry(2.85,.22,1.82),rackMat,tiles,[-2.8,.3,1.82]);
 const rack=[];
 for(let n=1;n<=6;n++){
  const x=-3.73+((n-1)%3)*.90,z=1.36+Math.floor((n-1)/3)*.85;
  const top=new T.MeshBasicMaterial({map:sectionTexture(T,n,true)});
  const tile=mesh(new T.BoxGeometry(.79,.15,.68),[tileMat,tileMat,top,tileMat,tileMat,tileMat],tiles,[x,.51,z]);
  tile.userData.rackLayer=n;rack.push(tile);
 }
 const proxy=mesh(new T.BoxGeometry(1.7,.13,1.05),material(C.label,{transparent:true,opacity:.8}),root,[0,.7,0]);proxy.visible=false;
 const proxyTop=mesh(new T.PlaneGeometry(1.66,1.01),new T.MeshBasicMaterial({map:rack[0].material[2].map,side:T.DoubleSide}),proxy,[0,.072,0]);proxyTop.rotation.x=-Math.PI/2;
 const alignmentGroup=new T.Group();root.add(alignmentGroup);alignmentGroup.position.set(-1.4,.64,1.9);alignmentGroup.visible=false;
 const alignmentPlane=map=>{const plane=mesh(new T.PlaneGeometry(1.28,.78),new T.MeshBasicMaterial({map,transparent:true,opacity:.8,side:T.DoubleSide}),alignmentGroup,[0,0,0]);plane.rotation.x=-Math.PI/2;return plane;};
 const pale=alignmentPlane(rack[0].material[2].map);pale.material.opacity=.38;
 const shifted=alignmentPlane(rack[0].material[2].map);
 // Visual validation: one board per held-out slice, four symbols per board.
 const resultGroup=new T.Group();root.add(resultGroup);resultGroup.position.set(-2.3,.0,-.3);resultGroup.visible=false;
 const cells=[];
 for(let row=0;row<3;row++){
   mesh(new T.BoxGeometry(2.1,.12,.55),rackMat,resultGroup,[0,.29,row*.68]);
   for(let col=0;col<4;col++){
     const pos=[(col-1.5)*.49,.51,row*.68],cell=new T.Group();resultGroup.add(cell);cell.position.set(...pos);
     const pass=mesh(new T.SphereGeometry(.16,10,8),new T.MeshBasicMaterial({color:C.correct}),cell,[0,0,0]);
     const fail=new T.Group();cell.add(fail);for(const sign of [-1,1]){const b=mesh(new T.BoxGeometry(.34,.09,.10),new T.MeshBasicMaterial({color:C.error}),fail,[0,0,0]);b.rotation.y=sign*Math.PI/4;}
     const abstain=mesh(new T.TorusGeometry(.15,.038,8,20),new T.MeshBasicMaterial({color:C.warning}),cell,[0,0,0]);abstain.rotation.x=-Math.PI/2;
     cells.push({pass,fail,abstain});
   }
 }
 const actions=[];
 for(let i=0;i<6;i++){
  const g=new T.Group();root.add(g);
  const m=material(C.alloyLight,{emissive:C.label,emissiveIntensity:.08});
  const k=mesh(new T.CylinderGeometry(.36,.40,.16,12),m,g,[0,.08,0]);
  const light=mesh(new T.CylinderGeometry(.26,.26,.025,16),new T.MeshBasicMaterial({color:C.aurora}),g,[0,.175,0]);
  actions.push({g,k,light});
 }
 let state=null,active=false,drag=null,descriptor=[],mounted=[];
 function cancel(){drag=null;proxy.visible=false;pad.material.opacity=.65;}
 function update(data,interactive){
  for(const m of mounted)delete m.userData.worldAction;
  mounted=[];state=data;active=!!interactive&&data?.step>=1&&data.step<=7&&!pendingFieldLesson(data);root.visible=active;
  if(!active){cancel();return;}
  const isTower=data.step===3&&!['required','scanner','return'].includes(data.rebuild.rescanPhase),spot=data.step===1?objectPosition(OBJECTS.find(o=>o.id===data.selected)??OBJECTS[0]):isTower?{x:game.tower.position.x,z:game.tower.position.z}:stationFor(data.step===3&&data.rebuild.rescanPhase==='scanner'?2:data.step);
  root.position.set(spot.x,0,spot.z);tiles.visible=isTower;pad.visible=isTower&&!data.rebuild.misaligned&&(data.choice!=='skip'||!data.rebuild.gapFailure);
  const held=data.step===4?(data.model.result?.slices??(['diagnose','restore'].includes(data.model.challenge?.phase)?(data.lesson?.id==='ownBaseline'||data.model.challenge.phase==='restore'?data.model.challenge.original:data.model.challenge.backup)?.slices:null)):null;resultGroup.visible=Array.isArray(held);
  if(held)held.flatMap(slice=>slice.items).forEach((item,i)=>{if(!cells[i])return;const {pass,fail,abstain}=cells[i];pass.visible=item.prediction===item.truth;fail.visible=!!item.prediction&&item.prediction!==item.truth;abstain.visible=!item.prediction;});
  const available=availableLayers(data);rack.forEach((m,i)=>m.visible=available.includes(i+1)&&(!drag||drag.layer!==i+1));
  const n=currentSection(data),ref=n&&previousSection(data,n);
  alignmentGroup.visible=!!(isTower&&ref&&n&&!registrationReady(data,n)&&!(n===5&&data.choice==='skip'));
  if(alignmentGroup.visible){
    const [x,z]=sectionOffset(n,draftRegistration(data,n));
    pale.material.map=rack[ref-1].material[2].map;
    shifted.material.map=rack[n-1].material[2].map;
    shifted.position.set(x*.6,.042,z*.6);
  }
  descriptor=workbenchActions(data);const station=game.stationMeshes.get(stationFor(data.step).id);
  actions.forEach((entry,i)=>{
    const a=descriptor[i],part=a?.mount==='publish'?station?.publish:station?.[a?.mount]?.[a.slot];
    entry.g.visible=!!a&&!part;if(!a)return;
    const cols=data.step===4?3:descriptor.length, row=Math.floor(i/cols), col=i%cols;
    entry.g.position.set((col-(cols-1)/2)*1.06,.10,1.72+row*.88);
    if(part){
      entry.g.position.copy(part.labelPosition);
      if(!a.disabled){part.hit.userData.worldAction=a.id;mounted.push(part.hit);}
      return;
    }
    entry.k.userData.worldAction=a.disabled?null:a.id;entry.light.userData.worldAction=a.disabled?null:a.id;
    const selected=a.selected||data.step===2&&a.id==='choice:'+data.choice||data.step===1&&a.id==='label:'+data.labels[data.selected]?.type;
    entry.light.material.color.set(a.disabled?C.muted:selected?C.correct:C.label);
  });
 }
 function labels(){if(!active)return [];const labels=descriptor.map((a,i)=>{const p=actions[i].g.position;return {text:a.label,literal:a.literal,action:a.id,disabled:a.disabled,selected:a.selected,pos:[root.position.x+p.x,a.mount?p.y:.58,root.position.z+p.z]};});
 if(resultGroup.visible)labels.push({text:'validationMap',pos:[root.position.x-2.3,.7,root.position.z-.75]});
 return labels;}
 const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),-.65),point=new T.Vector3();
 function cast(ev){const rect=game.renderer.domElement.getBoundingClientRect();ray.setFromCamera(new T.Vector2((ev.clientX-rect.left)/rect.width*2-1,-(ev.clientY-rect.top)/rect.height*2+1),game.camera);return ray;}
 function ground(ev){cast(ev);return ray.ray.intersectPlane(plane,point)?{x:point.x,z:point.z}:null;}
 function down(ev){
  if(!active||ev.button!==0)return false;
  const hit=cast(ev).intersectObjects([...mounted,...rack,...actions.flatMap(a=>[a.k,a.light])].filter(visibleTree),false)[0]?.object;
  if(hit?.userData.worldAction){dispatch(hit.userData.worldAction);return true;}
  if(state.step===3&&hit?.userData.rackLayer){const layer=hit.userData.rackLayer;if(layer!==currentSection(state)||!registrationReady(state,layer)){dispatch('pickLayer:'+layer);return true;}proxyTop.material.map=rack[layer-1].material[2].map;drag={layer,pointer:ev.pointerId,rotation:0};proxy.rotation.y=0;proxy.visible=true;hit.visible=false;game.renderer.domElement.setPointerCapture?.(ev.pointerId);move(ev);return true;}
  // Incorrect layer can be selected on the reconstruction itself.
  if(state.step===3&&state.rebuild.misaligned&&!state.rebuild.fixed&&cast(ev).intersectObject(game.plates[2],false).length){dispatch('layer:3');return true;}
  return false;
 }
 function move(ev){if(!drag||ev.pointerId!==drag.pointer)return;const q=ground(ev);if(q){proxy.position.set(q.x-root.position.x,.68,q.z-root.position.z);pad.material.opacity=acceptsDrop(q,root.position,drag.rotation)?1:.35;}}
 function up(ev){if(!drag||ev.pointerId!==drag.pointer)return;const layer=drag.layer,q=ground(ev),valid=acceptsDrop(q,root.position,drag.rotation);cancel();if(valid)dispatch('pickLayer:'+layer);update(state,active);}
 function rotate(direction){if(!drag)return false;drag.rotation+=direction*Math.PI/12;proxy.rotation.y=drag.rotation;pad.material.opacity=.35;return true;}
 return {update,labels,down,move,up,cancel,rotate};
}
