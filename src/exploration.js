import {Diorama} from './scene.js';
import {style} from './style-tokens.js';
import {OBJECTS} from './content.js';
import {SPAWN,STATIONS,stationFor,objectiveStation,objectPosition,distance,stepToward} from './world-map.js';
import {interactionDistance,nearestWalkable,planWalk,slideWalk,strollPathPace,strollVelocity,WALK_STEP_LENGTH} from './navigation.js';
import {BONUSES} from './story.js';
import {buildWorldArt} from './world-art.js';
import {createExplorer} from './character-art.js';
import {createStationArt,LAB_SIGNS} from './station-art.js';
import {createTaskEffects} from './task-effects.js';
import {NPCS,npcById,regionAt,pendingFieldLesson} from './journey.js';
import {buildFrontier} from './frontier-art.js';
import {buildEcosystem} from './ecosystem.js';
import {CameraDirector,WALK_VIEWS,strollDirection,strollFocus,taskCamera} from './camera-director.js';
import {createWorkbench} from './workbench.js';
import {buildAtlas} from './atlas-art.js';
import {ATLAS_POSITION,characterMood} from './narrative.js';
import {EXHIBITS,QUESTIONS} from './mission.js';
import {currentSection,registrationReady} from './section-data.js';
const C=style.colors;
const speed=style.game.movementSpeed, reach=style.game.interactionRadius;
export class Exploration extends Diorama {
  constructor(options){
    super(options);
    this.onStepSound=options.onStepSound;this.onStation=options.onStation;this.onPosition=options.onPosition;this.onNearby=options.onNearby;this.onBonus=options.onBonus;this.onNPC=options.onNPC;this.onRegion=options.onRegion;this.onAction=options.onAction;this.view=WALK_VIEWS[0];
    this.position={...SPAWN};this.keys=new Set();this.destination=null;this.blocked=true;
    this.walkVelocity={x:0,z:0};this.walkFocus=this.position;this.stepDistance=0;
    this.stationMeshes=new Map();this.lastFrame=0;this.frame=0;this.nearbyId='';
    const dirs=['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'];
    document.addEventListener('keydown',e=>{
      if(e.target.matches('input,textarea,select,[contenteditable]')||this.blocked||this.mode!=='3d'||e.altKey||e.ctrlKey||e.metaKey)return;
      const k=e.key.toLowerCase();if(dirs.includes(k)){e.preventDefault();this.keys.add(k);this.destination=null;}
      if(k==='e'&&!e.repeat){e.preventDefault();this.interactNearest();}
    });
    document.addEventListener('keydown',e=>{if(this.inspecting&&this.mode==='3d'&&e.key.toLowerCase()==='r'&&this.workbench?.rotate(e.shiftKey?-1:1))e.preventDefault();});
    document.addEventListener('keyup',e=>this.keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur',()=>{this.keys.clear();this.walkVelocity={x:0,z:0};});
  }
  init3D(T,options){
    super.init3D(T,options);
    const scene=this.scene,mesh=this.mesh,mat=this.material;
    this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=style.game.exposure;
    // The original slice is the central specimen. Explore outside it along a perimeter laboratory.
    for(const child of scene.children.slice()){
      if(child.isMesh||child.isLine){child.scale.x*=1.56;child.scale.z*=1.55;child.position.x*=1.56;child.position.z*=1.55;}
    }
    for(const o of OBJECTS){const g=this.groups.get(o.id),p=objectPosition(o);g.position.set(p.x,.06,p.z);g.scale.setScalar(1.55);}
    this.tower.position.set(8.4,.04,4.6);this.tower.scale.setScalar(1.25);
    this.ecosystem=buildEcosystem(this);
    this.gapFill=mesh(new T.BoxGeometry(2.59*1.56,.15,1.47*1.55),mat(C.label,{transparent:true,opacity:.44,emissive:C.label,emissiveIntensity:.04}),scene,[-2.55*1.56,-.075,3.45*1.55]);this.gapFill.visible=false;
    const markers=this.stationMeshes;
    for(const s of STATIONS.filter(s=>s.stage!==8)){
      const g=new T.Group();g.position.set(s.x,-.05,s.z);scene.add(g);
      const station=createStationArt(this,s.id,g);
      g.traverse(m=>{if(m.isMesh){m.userData.station=s.id;this.pickables.push(m);}});
      markers.set(s.id,station);
    }
    const dummy=new T.Object3D();
    // Recessed circular pedestals help readers see structures as specimens.
    const pedestals=new T.InstancedMesh(new T.CylinderGeometry(1.62,1.72,.13,24),mat(C.grid,{roughness:.82}),6);
    OBJECTS.forEach((o,i)=>{const p=objectPosition(o);dummy.position.set(p.x,.015,p.z);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();pedestals.setMatrixAt(i,dummy.matrix);});scene.add(pedestals);
    this.explorer=createExplorer(this);this.player=this.explorer.root;
    this.effects=createTaskEffects(this);
    this.targetRing=mesh(new T.RingGeometry(.34,.43,24),new T.MeshBasicMaterial({color:C.warning,side:T.DoubleSide,transparent:true,opacity:.8}),scene,[0,.035,0]);this.targetRing.rotation.x=-Math.PI/2;this.targetRing.visible=false;
    this.art=buildWorldArt(this);this.frontier=buildFrontier(this);this.atlas=buildAtlas(this);
    this.workbench=createWorkbench(this,id=>this.onAction?.(id));
    this.ray=new T.Raycaster();this.plane=new T.Plane(new T.Vector3(0,1,0),0);
    this.renderer.domElement.addEventListener('pointerdown',event=>{
      event.stopImmediatePropagation();if(event.button!==0)return;if(this.inspecting){this.workbench.down(event);return;}if(this.blocked)return;
      const rect=this.renderer.domElement.getBoundingClientRect();this.ray.setFromCamera(new T.Vector2((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1),this.camera);
      const hit=this.ray.intersectObjects(this.pickables.filter(m=>m.visible&&m.parent.visible),false)[0]?.object;
      if(hit?.userData.npc){this.goNPC(hit.userData.npc);return;}
      if(hit?.userData.atlas){this.goAtlas();return;}
      if(hit?.userData.bonus){this.goBonus(hit.userData.bonus);return;}
      if(hit?.userData.id){this.goObject(hit.userData.id);return;}
      if(hit?.userData.layer){if(distance(this.position,stationFor(3))<=reach+1&&this.lastData?.step===3){this.onLayer(hit.userData.layer);return;}this.goStation('rebuild');return;}
      if(hit?.userData.station){this.goStation(hit.userData.station);return;}
      const p=new T.Vector3();if(this.ray.ray.intersectPlane(this.plane,p))this.walk(p.x,p.z);
    },true);
    this.renderer.domElement.addEventListener('pointermove',e=>this.workbench.move(e));
    this.renderer.domElement.addEventListener('wheel',e=>{if(this.inspecting&&this.workbench.rotate(e.deltaY>0?1:-1))e.preventDefault();},{passive:false});
    this.renderer.domElement.addEventListener('pointerup',e=>this.workbench.up(e));
    this.renderer.domElement.addEventListener('pointercancel',()=>{this.workbench.cancel();this.workbench.update(this.lastData,this.inspecting);});
    this.position={...SPAWN};this.player.position.set(this.position.x,0,this.position.z);
    this.camera=new T.PerspectiveCamera(53,1,.1,140);this.director=new CameraDirector(T,this.camera);
    this.director.update('follow',this.position,0,true);
    this.startLoop();
  }
  resize(){
    if(!this.renderer||this.mode!=='3d')return;const w=this.host.clientWidth,h=this.host.clientHeight;if(!w||!h)return;
    this.camera.aspect=w/h;
    this.camera.updateProjectionMatrix();this.renderer.setSize(w,h);this.draw();
  }
  startLoop(){
    if(this.frame)return;
    const frame=now=>{
      this.frame=requestAnimationFrame(frame);
      if(this.mode!=='3d'||!this.player||this.cinematic){this.lastFrame=now;return;}
      const elapsed=Math.max(0,(now-(this.lastFrame||now))/1000);
      this.lastFrame=now;
      try{
        // Keep animation bounded but use measured time for travel on slower GPUs.
        this.tick(Math.min(.045,elapsed),now,Math.min(.25,elapsed));
      }catch(error){this.recover3D(error);}
    };
    this.frame=requestAnimationFrame(frame);
  }
  setBlocked(value){this.blocked=!!value;if(value){this.keys.clear();this.destination=null;this.walkVelocity={x:0,z:0};}}
  setInspecting(value){this.inspecting=!!value;if(!value)this.workbench?.cancel();this.syncWorkbench();}
  setConversation(id,topic=null,opening=false){
    const snap=opening&&!this.openingConversation;
    this.conversation=id?npcById(id):null;
    this.conversationMood=id?characterMood(id,topic,this.lastData?.step):'idle';
    this.openingConversation=opening;
    const actor=this.conversation;
    if(!actor)return;
    if(this.explorer)this.explorer.rig.rotation.y=Math.atan2(actor.x-this.position.x,actor.z-this.position.z);
    if(snap)this.director?.update('openingMeet',actor,0,true);
  }
  setBonusFocus(id){this.bonusFocus=id?BONUSES.find(b=>b.id===id):null;}
  setStoryFocus(active){this.storyFocus=active?ATLAS_POSITION:null;}
  showConsequence(cue,duration){
    const now=performance.now();this.consequence=cue?{...cue,start:now,until:now+duration}:null;
  }
  setShotCaption(key){
    const el=document.getElementById('scene-shot');if(!el)return;
    const text=key?this.tr?.(key)??'':'';
    if(el.textContent!==text)el.textContent=text;
    el.hidden=!text;
  }
  toggleCamera(){
    this.view=WALK_VIEWS[(WALK_VIEWS.indexOf(this.view)+1)%WALK_VIEWS.length];
    this.walkVelocity={x:0,z:0};this.walkFocus=this.position;
    return this.view;
  }
  syncWorkbench(){
    if(!this.workbench||!this.lastData||!this.tr)return;
    this.workbench.update(this.lastData,this.inspecting);
    for(const item of this.labels.filter(x=>x.tool))item.el.remove();
    this.labels=this.labels.filter(x=>!x.tool);
    for(const w of this.workbench.labels()){
      const el=document.createElement(w.action?'button':'span');el.className='scene-label scene-tool'+(w.action?'':' result-caption');el.textContent=w.literal?w.text:this.tr(w.text);
      if(w.action){el.type='button';el.tabIndex=0;el.dataset.act=w.action;el.disabled=!!w.disabled;if(w.selected!==undefined)el.setAttribute('aria-pressed',String(w.selected));}
      this.overlay.append(el);this.labels.push({el,pos:w.pos,tool:true});
    }
  }
  positionLabels(){
    if(!this.T||!this.camera)return;
    const T=this.T;
    for(const item of this.labels){
      if(item.el.hidden)continue;
      const world=item.anchor?item.anchor.getWorldPosition(new T.Vector3()):new T.Vector3(...item.pos);
      const p=world.project(this.camera);
      const visible=p.z>=-1&&p.z<=1&&p.x>-1.04&&p.x<1.04&&p.y>-1.04&&p.y<1.04;
      item.el.style.visibility=visible?'visible':'hidden';
      item.el.style.left=((p.x+1)*50)+'%';item.el.style.top=((1-p.y)*50)+'%';
    }
  }
  setFun(fun){this.fun=fun;}
  setPosition(p){
    this.position=nearestWalkable(p??SPAWN,this.position);
    this.walkFocus=this.position;this.walkVelocity={x:0,z:0};this.stepDistance=0;
    if(this.player)this.player.position.set(this.position.x,0,this.position.z);
    this.destination=null;
  }
  walk(x,z,interaction=null){
    if(this.mode!=='3d')return;
    const goal=nearestWalkable({x,z},this.position);
    const path=planWalk(this.position,goal);
    this.walkVelocity={x:0,z:0};
    this.destination=path?{...goal,interaction,path,pace:0}:null;
  }
  goStation(id=objectiveStation(this.lastData).id){
    const mentor=pendingFieldLesson(this.lastData);
    if(mentor&&id===objectiveStation(this.lastData).id){this.goNPC(mentor.npc,{guided:true});return;}
    const s=STATIONS.find(s=>s.id===id);
    if(s)this.walk(s.x,s.z,{kind:'station',id:s.id});
  }
  goAtlas(){this.walk(ATLAS_POSITION.x,ATLAS_POSITION.z,{kind:'atlas'});}
  goObject(id,{guided=false}={}){const o=OBJECTS.find(o=>o.id===id);if(o){const p=objectPosition(o);this.walk(p.x,p.z,{kind:'object',id});if(guided&&this.destination)this.destination.deadline=performance.now()+8000;}}
  goBonus(id){const o=BONUSES.find(o=>o.id===id);if(o)this.walk(o.x,o.z,{kind:'bonus',id});}
  goNPC(id,{guided=false}={}){
    const n=npcById(id);if(!n)return;
    this.walk(n.x,n.z,{kind:'npc',id});
    if(guided&&this.destination)this.destination.deadline=performance.now()+8000;
  }
  targetAt(p=this.position){
    const candidates=OBJECTS.map(o=>({...objectPosition(o),kind:'object',id:o.id}));const current=objectiveStation(this.lastData);
    candidates.push(...BONUSES.map(o=>({...o,kind:'bonus'})));
    candidates.push(...NPCS.map(n=>({...n,kind:'npc'})));candidates.push(...STATIONS.filter(s=>s.stage!==8&&s.id!==current.id&&!(current.id==='exit'&&s.id==='arrival')).map(s=>({...s,kind:'station'})));candidates.push({...current,kind:'station'});return candidates.sort((a,b)=>interactionDistance(p,a)-interactionDistance(p,b))[0];
  }
  interactNearest(){const target=this.targetAt();if(target&&interactionDistance(this.position,target)<reach+.15)this.activate(target);}
  activate(target){if(target.kind==='object')this.onSelect(target.id);else if(target.kind==='bonus')this.onBonus?.(target.id);else if(target.kind==='npc')this.onNPC?.(target.id);else if(target.kind==='atlas')this.onAction?.('atlasOpen');else this.onStation(target.id);}
  followPath(now,travelDt){
    const destination=this.destination;
    if(destination.deadline&&now>=destination.deadline){
      this.setPosition(destination);
    }else{
      const waypoint=destination.path[0];
      const stroll=this.view==='stroll'&&!destination.deadline;
      const left=destination.path.length===1?distance(this.position,waypoint):Infinity;
      destination.pace=stroll?strollPathPace(destination.pace,left,travelDt):speed;
      this.position=stepToward(this.position,waypoint,destination.pace,travelDt);
      if(distance(this.position,waypoint)>.001)return;
      destination.path.shift();
      if(destination.path.length)return;
      this.destination=null;
    }
    if(destination.interaction)this.activate(destination.interaction);
  }
  tick(dt,now,travelDt=dt){
    const p=this.position,before={...p};let moving=false;
    if(!this.blocked){
      const keys=this.keys,dx=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft')),dz=Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup'));
      const len=Math.hypot(dx,dz);
      if(!len&&this.destination)this.followPath(now,travelDt);
      else if(this.view==='stroll'){
        const direction=len?strollDirection(dx/len,dz/len):{x:0,z:0};
        const velocity=strollVelocity(this.walkVelocity,direction,travelDt);
        this.walkVelocity=velocity;
        if(velocity.x||velocity.z)this.position=slideWalk(p,{x:p.x+velocity.x*travelDt,z:p.z+velocity.z*travelDt});
      }else if(len)this.position=slideWalk(p,{x:p.x+dx/len*speed*travelDt,z:p.z+dz/len*speed*travelDt});
      moving=distance(before,this.position)>.001;
    }
    if(moving){
      const walked=distance(before,this.position);
      if(walked<=speed*travelDt+.01){
        this.stepDistance+=walked;
        if(this.stepDistance>=WALK_STEP_LENGTH){this.stepDistance%=WALK_STEP_LENGTH;this.onStepSound?.();}
      }
    }else this.stepDistance=0;
    const q=this.position,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.explorer.update(now,dt,q,before,moving,reduced,travelDt);
    this.ecosystem?.update(now,reduced);this.art?.update(now,q,this.fun,reduced);this.frontier?.update(now,q,reduced,this.conversation?.id,this.conversationMood);this.atlas?.update(now,reduced);
    if(!this.blocked&&this.lastData?.step>0){const region=regionAt(q);if(region!==this.regionId){this.regionId=region;this.onRegion?.(region);}}
    this.effects.update(now);
    if(this.destination){this.targetRing.position.set(this.destination.x,.035,this.destination.z);this.targetRing.visible=true;}else this.targetRing.visible=false;
    const current=objectiveStation(this.lastData),mentor=pendingFieldLesson(this.lastData)?.npc;
    for(const [id,m] of this.stationMeshes){const active=!mentor&&this.lastData?.step!==8&&(id===current.id||(current.id==='exit'&&id==='arrival'));m.ring.material.opacity=active?(reduced?.65:.50+.23*Math.sin(now/500)):.10;const station=STATIONS.find(s=>s.id===id),done=this.lastData?.completed?.includes('S'+station?.stage);m.ring.material.color.set(active?C.warning:done?C.correct:C.label);if(done&&!active)m.ring.material.opacity=.37;m.idle?.(reduced?0:now*.001,active);}
    const data=this.lastData,card=data?.lesson?.id??'',mode=this.bonusFocus?'bonus':this.storyFocus?'atlasReveal':this.conversation?(this.openingConversation?'openingMeet':'conversation'):this.inspecting&&data?taskCamera(data.step,card,data.step===3&&registrationReady(data,currentSection(data)),data.selected):this.view;
    if(mode==='stroll')this.walkFocus=strollFocus(this.walkFocus,q);
    let focus=this.bonusFocus??this.storyFocus??this.conversation??(mode==='stroll'?this.walkFocus:q);
    if(this.inspecting&&data){
      if(data.step===1)focus=objectPosition(OBJECTS.find(o=>o.id===data.selected)??OBJECTS[0]);
      else if(data.step===3&&['scanner','return'].includes(data.rebuild.rescanPhase))focus=stationFor(2);
      else if(data.step===3)focus={x:this.tower.position.x-1.0,z:this.tower.position.z+.65};
      else if(data.step===4&&mode==='results'){const a=stationFor(4);focus={x:a.x-2.1,z:a.z+.5};}
      else if(data.step===8)focus=ATLAS_POSITION;else focus=stationFor(data.step);
    }
    const shot=this.consequence&&now<this.consequence.until?this.consequence:null;
    const beat=shot?.next&&now-shot.start>=1050?shot.next:shot;
    this.setShotCaption(beat?.caption);
    const cameraMode=reduced?mode:beat?.mode??mode;
    const cameraFocus=reduced?focus:beat?.focus??focus;
    const distantCut=cameraMode!==this.director.mode&&Math.hypot(this.director.target.x-cameraFocus.x,this.director.target.z-cameraFocus.z)>8;
    const tracking=!reduced&&shot?.film?Math.min(1,(now-shot.start)/(shot.until-shot.start))*.9:0;
    this.director.update(cameraMode,cameraFocus,dt,reduced||distantCut,tracking);
    if(moving&&now-(this.savedAt??0)>450){this.savedAt=now;this.onPosition?.(q);}
    const near=this.targetAt();const nearKey=near&&interactionDistance(q,near)<reach+.15?near.kind+':'+near.id:'';
    if(nearKey!==this.nearbyId){this.nearbyId=nearKey;this.onNearby?.(nearKey?near:null);}
    for(const item of this.labels){
      if(item.anchor)continue;
      const cls=item.el.classList,dist=Math.hypot(q.x-item.pos[0],q.z-item.pos[2]);
      const show=item.tool?this.inspecting:cls.contains('lab-sign')?!this.inspecting&&dist<3.2:cls.contains('instrument-note')?dist<4.6:cls.contains('atlas-marker')?(!!this.storyFocus||(!this.inspecting&&dist<4.5)):!this.inspecting&&(cls.contains('active-station')||(cls.contains('object-label')?((this.lastData?.step===1&&dist<4.8)||dist<2.4):cls.contains('npc-marker')?dist<6.5:dist<3.4));
      if(item.el.hidden===show){item.el.hidden=!show;item.el.style.display=show?'':'none';}
    }
    this.draw();
  }
  feedback(kind,id){if(this.mode==='3d')this.effects?.play(kind,id);}
  animate(kind){if(this.mode==='3d'){this.feedback(kind,'rebuild');}else super.animate(kind==='repair'?'place':kind);}
  update(data,tr){
    if(!data||!tr)return;
    if(this.mode!=='3d'||!this.player){super.update(data,tr);return;}
    this.lastData=data;this.tr=tr;this.atlas?.sync(data);
    for(const [id,g] of this.groups){const marker=g.userData.marker;marker.visible=data.step===1&&(data.selected===id||!!data.labels[id]);marker.material.color.set(data.selected===id?C.label:data.labels[id]?.correct?C.correct:C.error);}
    const r=data.rebuild;
    this.plates.forEach((plate,i)=>{const n=i+1,tilt=n===3&&r.misaligned&&!r.fixed;plate.visible=r.placed.includes(n)||tilt||data.step<3;plate.position.x=tilt?.36:0;plate.rotation.z=tilt?.29:0;plate.material.color.set(tilt?C.warning:data.step<3?C.grid:C.label);plate.material.opacity=data.step<3?.32:.82;});
    this.support.visible=r.bridge;this.gapFill.visible=data.step>=3&&data.choice==='rescan';
    this.stationMeshes.get('gap')?.scanner?.middleLamp.material.color.set(this.gapFill.visible?C.correct:C.warning);
    this.stationMeshes.get('evidence')?.exhibitParts.forEach(({signal},i)=>signal.material.color.set(data.mission?.exhibits?.includes(EXHIBITS[i])||data.step>=6?C.correct:C.muted));
    this.stationMeshes.get('wall')?.channels.forEach(({signal},i)=>signal.material.color.set(data.mission?.visitor===QUESTIONS[i]?C.correct:C.muted));
    this.overlay.replaceChildren();this.labels=[];
    const add=(text,pos,cls,click)=>{const el=document.createElement('button');el.className='scene-label '+cls;el.textContent=text;el.tabIndex=-1;el.type='button';el.addEventListener('click',click);this.overlay.append(el);this.labels.push({el,pos});};
    const current=objectiveStation(data),mentor=pendingFieldLesson(data)?.npc;
    for(const s of STATIONS.filter(s=>s.stage!==8)){const active=!mentor&&data.step!==8&&(s.id===current.id||(current.id==='exit'&&s.id==='arrival'));add((active?'◆ ':s.icon+' ')+tr(s.name),[s.x,2.45,s.z],'map-station'+(active?' active-station':''),()=>this.goStation(active&&current.id==='exit'?'exit':s.id));}
    for(const s of STATIONS.filter(s=>LAB_SIGNS[s.id])){
      const sign=document.createElement('span');sign.className='scene-label lab-sign';sign.textContent=tr(LAB_SIGNS[s.id]);
      this.overlay.append(sign);this.labels.push({el:sign,pos:[s.x,.36,s.z+2.05]});
    }
    for(const o of OBJECTS){const p=objectPosition(o),lab=data.labels[o.id];add(o.id.toUpperCase()+(lab?' '+(lab.correct?'✓':'×'):''),[p.x,.3,p.z+1.28],'object-label'+(data.selected===o.id?' selected':''),()=>this.goObject(o.id));}
    for(const n of NPCS){
      const active=mentor===n.id;
      add((active?'◆ ':'◇ ')+tr(n.name),[n.x,1.9,n.z],'npc-marker'+(active?' active-station':''),()=>this.goNPC(n.id,{guided:active}));
    }
    for(const b of BONUSES){const discovered=this.fun?.found?.includes(b.id);add(b.icon+(discovered?' '+tr(b.name):''),[b.x,1.75,b.z],'bonus-marker'+(discovered?' found':''),()=>this.goBonus(b.id));}
    add(tr('atlasTitle'),[ATLAS_POSITION.x,3.48,ATLAS_POSITION.z],'zone atlas-marker',()=>this.goAtlas());
    if(data.step>=2){
      const gap=stationFor(2),el=document.createElement('span');
      el.className='scene-label zone instrument-note';
      el.textContent=tr(this.gapFill.visible?'scannerLampReady':'scannerLampMissing');
      this.overlay.append(el);this.labels.push({el,pos:[gap.x,1.92,gap.z+.24]});
    }
    if(this.playerName&&data.step>0){
      const el=document.createElement('span');el.className='scene-label zone player-tag';el.textContent=this.playerName;this.overlay.append(el);
      this.labels.push({el,anchor:this.explorer.nameAnchor});
    }
    this.syncWorkbench();this.draw();
  }
}
