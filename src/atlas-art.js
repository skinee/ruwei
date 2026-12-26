import {ATLAS_POSITION,atlasState,joinedAtlasLayers} from './narrative.js';
import {style} from './style-tokens.js';
import {layerContours,sectionTexture} from './section-art.js';
import {EXHIBITS} from './mission.js';
const C=style.colors;
export function buildAtlas(game){
 const {T,scene,mesh,material:mat}=game;
 const root=new T.Group();scene.add(root);root.position.set(ATLAS_POSITION.x,0,ATLAS_POSITION.z);
 const slab=mat(C.deck,{roughness:.64}),edge=mat(C.alloyLight,{roughness:.45}),baseGlow=new T.MeshBasicMaterial({color:C.label,transparent:true,opacity:.7});
 mesh(new T.CylinderGeometry(1.18,1.35,.27,24),slab,root,[0,.10,0]);
 mesh(new T.CylinderGeometry(.96,1.08,.15,24),edge,root,[0,.30,0]);
 const ring=mesh(new T.TorusGeometry(1,.035,8,44),baseGlow,root,[0,.41,0]);ring.rotation.x=-Math.PI/2;
 const board=new T.Group();root.add(board);board.position.set(0,1.48,0);
 mesh(new T.BoxGeometry(2.2,1.56,.10),mat(C.panel,{roughness:.6,transparent:true,opacity:.91}),board,[0,0,0]);
 mesh(new T.BoxGeometry(2.31,.06,.14),edge,board,[0,.81,0]);
 mesh(new T.BoxGeometry(2.31,.06,.14),edge,board,[0,-.81,0]);
 const glyphGeo=new T.SphereGeometry(.086,10,8);
 const cells=[],layers=[],tests=[];
 function symbol(x,y,group=board,size=1){
  const g=new T.Group();group.add(g);g.position.set(x,y,.09);g.scale.setScalar(size);
  const dot=mesh(glyphGeo,new T.MeshBasicMaterial({color:C.correct}),g,[0,0,0]);
  const cross=new T.Group();g.add(cross);for(const sign of [-1,1]){const p=mesh(new T.BoxGeometry(.21,.047,.045),new T.MeshBasicMaterial({color:C.warning}),cross,[0,0,0]);p.rotation.z=sign*Math.PI/4;}
  const hollow=mesh(new T.TorusGeometry(.074,.018,6,18),new T.MeshBasicMaterial({color:C.muted}),g,[0,0,0]);
  return {dot,cross,hollow};
 }
 function show(s,status){s.dot.visible=status==='correct';s.cross.visible=status==='review';s.hollow.visible=status==='unknown';}
 for(let i=0;i<6;i++)cells.push(symbol(-.79+i*.316,.48));
 for(let i=0;i<6;i++){const tile=mesh(new T.BoxGeometry(.26,.16,.045),new T.MeshBasicMaterial({color:C.muted}),board,[-.79+i*.316,.11,.09]);const border=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(.26,.16,.045)),new T.LineBasicMaterial({color:C.muted}));border.position.set(-.79+i*.316,.11,.09);board.add(border);
  const missing=mesh(new T.BoxGeometry(.20,.035,.05),new T.MeshBasicMaterial({color:C.warning}),board,[-.79+i*.316,.11,.12]);missing.rotation.z=-Math.PI/4;missing.visible=false;
  layers.push({tile,border,missing});}
 for(let i=0;i<12;i++)tests.push(symbol(-.76+(i%4)*.50,-.19-Math.floor(i/4)*.20,board,.70));
 const beacon=mesh(new T.IcosahedronGeometry(.16,1),new T.MeshBasicMaterial({color:C.label,transparent:true,opacity:.8}),root,[0,2.45,0]);
 const hologram=new T.Group();root.add(hologram);hologram.name='Reconstructed slices';hologram.position.set(0,2.38,0);
 const sliceModel=Array.from({length:6},(_,i)=>{
  const y=i*.22,group=new T.Group();hologram.add(group);group.position.y=y;group.visible=false;
  const m=new T.MeshBasicMaterial({map:sectionTexture(T,i+1),transparent:true,opacity:.65,side:T.DoubleSide,depthWrite:false});
  const plate=mesh(new T.PlaneGeometry(2.52,1.08),m,group,[0,0,0]);plate.rotation.x=-Math.PI/2;
  const samples=layerContours(i+1).flatMap(shape=>shape.outer.filter((_,index)=>index%4===0).map(([x,z,r])=>[x+shape.position[0],z+shape.position[1],r,shape.type]));
  const contours=new T.InstancedMesh(glyphGeo,new T.MeshBasicMaterial({color:0xffffff}),samples.length);group.add(contours);
  const dummy=new T.Object3D(),colors={capillary:C.coral,astrocyte:C.amethyst,neuron:'#79a5e8'};
  samples.forEach(([x,z,r,type],index)=>{dummy.position.set(x*.34,.022,z*.34);dummy.scale.setScalar(.17+r*1.1);dummy.updateMatrix();contours.setMatrixAt(index,dummy.matrix);contours.setColorAt(index,new T.Color(colors[type]));});
  return {group,plate,y,entered:null};
 });
 const joins=Array.from({length:5},(_,i)=>{
  const endpoints=[];
  for(const x of [-1.27,1.27])for(const z of [-.55,.55])endpoints.push(x,i*.22,z,x,(i+1)*.22,z);
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(endpoints,3));
  const frame=new T.LineSegments(geometry,new T.LineBasicMaterial({color:C.label,transparent:true,opacity:.43}));hologram.add(frame);frame.visible=false;return frame;
 });
 const missing=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(2.56,.13,1.12)),new T.LineBasicMaterial({color:C.warning}));
 missing.position.y=3*.22;missing.visible=false;hologram.add(missing);
 const seals=EXHIBITS.map((_,i)=>mesh(new T.BoxGeometry(.25,.045,.19),new T.MeshBasicMaterial({color:C.muted}),root,[(i-1)*.35,.427,.80]));
 root.traverse(o=>{
  if(o.isMesh){o.userData.atlas=true;game.pickables.push(o);}
 });
 // Symbol badges stay with each specimen after leaving the lab.
 const badges=[];
 for(const [id,g] of game.groups){
   const marker=new T.Group();g.add(marker);marker.position.set(0,1.32,0);
   const s=symbol(0,0,marker,1.2);marker.visible=false;badges.push({id,marker,s});
 }
 let state=null;
 function sync(data){
  state=atlasState(data);
  state.labels.forEach((l,i)=>show(cells[i],l.status));
  state.layers.forEach((l,i)=>{const {tile,border,missing}=layers[i];missing.visible=l.status==='missing';tile.visible=l.status==='placed'||l.status==='tilted';tile.rotation.z=l.status==='tilted'?.3:0;tile.material.color.set(l.status==='tilted'?C.warning:C.label);border.material.color.set(l.status==='missing'?C.warning:C.muted);});
  state.layers.forEach((layer,i)=>{
   const entry=sliceModel[i],show=layer.status==='placed'||layer.status==='tilted';
   if(show&&!entry.group.visible)entry.entered=performance.now();
   entry.group.visible=show;
   entry.group.rotation.z=layer.status==='tilted'?.19:0;
   entry.plate.material.color.set(layer.status==='tilted'?C.warning:0xffffff);
  });
  joinedAtlasLayers(state.layers).forEach((joined,i)=>joins[i].visible=joined);
  missing.visible=state.layers[3].status==='missing';
  seals.forEach((seal,i)=>seal.material.color.set(data.mission?.exhibits?.includes(EXHIBITS[i])||state.complete?C.correct:C.muted));
  tests.forEach((s,i)=>show(s,state.results[i]??'unknown'));
  for(const {id,marker,s} of badges){const label=state.labels.find(l=>l.id===id);marker.visible=label.status!=='unknown';show(s,label.status);}
  baseGlow.color.set(state.complete?C.correct:C.label);beacon.material.color.set(state.complete?C.correct:C.label);
 }
 function update(now,reduced){
  const q=reduced?0:now*.001;beacon.position.y=2.45+Math.sin(q*2)*.12;beacon.rotation.y=q*.5;
  hologram.rotation.y=reduced?-.36:-.36+Math.sin(q*.48)*.24;
  for(const {group,plate,y,entered} of sliceModel){
   if(!group.visible)continue;
   const t=reduced||entered==null?1:Math.max(0,Math.min(1,(now-entered)/580));
   group.position.y=y+.26*(1-t);
   plate.material.opacity=.08+.32*t;
  }
  if(state)baseGlow.opacity=state.complete?.9:.55+(reduced?0:Math.sin(q*2)*.12);
  // Face the camera without changing the specimen itself.
  for(const {marker} of badges)marker.quaternion.copy(game.camera.quaternion);
 }
 return {root,sync,update};
}
