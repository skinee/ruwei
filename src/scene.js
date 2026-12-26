import {sectionTexture} from './section-art.js';
import {style} from './style-tokens.js';
import {OBJECTS} from './content.js';
import {buildSpecimen,drawSpecimen} from './specimen-art.js';
const C=style.colors;
const THREE_SOURCE=new URL('../vendor/three/three.min.js',import.meta.url);
const safe=(v)=>String(v).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
export class Diorama {
  constructor({host,fallback,overlay,onSelect,onLayer,onStatus}) {
    Object.assign(this,{host,fallback,overlay,onSelect,onLayer,onStatus});
    this.mode='idle';this.request=0;this.groups=new Map();this.labels=[];this.lastData=null;
    this.host.hidden=true;this.overlay.hidden=true;this.fallback.hidden=true;
    this.prefer2d=false;
    this.resizeObserver=new ResizeObserver(()=>{
      if(this.mode!=='3d')return;
      try{this.resize();}catch(error){this.recover3D(error);}
    });
    this.resizeObserver.observe(host);
  }
  async load(){
    const request=++this.request;this.prefer2d=false;this.runtimeFault=null;this.setMode('loading');
    try{
      if(!globalThis.THREE){
        await new Promise((resolve,reject)=>{
          const s=document.createElement('script');s.src=THREE_SOURCE.href;s.async=true;
          const fail=message=>{clearTimeout(timeout);s.remove();reject(new Error(message));};
          const timeout=setTimeout(()=>fail('Local Three.js load timed out'),6500);
          s.onload=()=>{clearTimeout(timeout);resolve();};
          s.onerror=()=>fail('Local Three.js asset unavailable');
          document.head.append(s);
        });
      }
      if(request!==this.request||this.prefer2d)return;
      if(!globalThis.THREE)throw new Error('Local Three.js did not initialize');
      if(this.renderer?.getContext().isContextLost())this.releaseRenderer();
      try{
        if(!this.renderer)this.init3D(globalThis.THREE);
        this.setMode('3d');
      }catch(error){
        if(request!==this.request)return;
        this.releaseRenderer();
        this.init3D(globalThis.THREE,{compatible:true});
        this.setMode('3d');
      }
    }catch(error){
      if(request!==this.request)return;
      console.warn('3D initialization unavailable',error);
      this.releaseRenderer();
      this.setMode('2d');
    }
  }
  setMode(mode){
    this.mode=mode;
    this.host.hidden=mode!=='3d';this.overlay.hidden=mode!=='3d';this.fallback.hidden=mode!=='2d';
    if(mode==='3d')this.resize();
    if(this.lastData&&this.tr&&mode!=='loading')this.update(this.lastData,this.tr);
    if(mode==='3d'&&this.renderer?.getContext().isContextLost())throw new Error('Initial WebGL frame failed');
    if(this.mode===mode)this.onStatus(mode);
  }
  recover3D(error){
    if(this.mode==='2d')return;
    this.runtimeFault=error;console.warn('3D runtime unavailable; switching to diagrams',error);
    this.use2d();
  }
  use2d(){this.prefer2d=true;this.request++;this.setMode('2d');}
  releaseRenderer(){
    const renderer=this.renderer;
    if(!renderer)return;
    this.renderer=null;
    renderer.domElement.remove();renderer.dispose();renderer.forceContextLoss();
    this.groups.clear();this.labels=[];this.overlay.replaceChildren();this.scene=null;
  }
  init3D(T,{compatible=false}={}){
    this.T=T;
    const renderer=new T.WebGLRenderer({antialias:!compatible,alpha:false,powerPreference:compatible?'low-power':'default'});
    this.renderer=renderer;renderer.setPixelRatio(Math.min(devicePixelRatio||1,compatible?1:style.budget.maxPixelRatio));renderer.setClearColor(C.background);renderer.outputEncoding=T.sRGBEncoding;
    renderer.domElement.setAttribute('aria-hidden','true');this.host.append(renderer.domElement);
    renderer.domElement.addEventListener('webglcontextlost',e=>{
      if(this.renderer!==renderer)return;
      e.preventDefault();this.recover3D(new Error('WebGL context lost'));
    });
    this.scene=new T.Scene();this.scene.background=new T.Color(C.background);
    this.camera=new T.OrthographicCamera(-8,8,5,-5,.1,100);
    const a=style.camera.elevation*Math.PI/180;this.camera.position.set(0,24*Math.sin(a),24*Math.cos(a));this.camera.lookAt(0,.45,0);
    const scene=this.scene;
    scene.add(new T.HemisphereLight(C.light,C.ground,style.light.hemisphere));
    for(const [x,y,z,p] of [[-6,10,2,style.light.key],[5,5,-6,style.light.rim],[7,3,5,style.light.fill]]){const l=new T.DirectionalLight(C.light,p);l.position.set(x,y,z);scene.add(l);}
    const material=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.51,metalness:.08,...extra});
    this.material=material;
    const mesh=(geo,mat,parent,pos)=>{const m=new T.Mesh(geo,mat);if(pos)m.position.set(...pos);parent.add(m);return m;};
    this.mesh=mesh;
    const slice=material(C.slice);
    // Three contiguous blocks leave a clearly bounded south-facing gap.
    mesh(new T.BoxGeometry(12,.34,6.9),slice,scene,[0,-.19,-.75]);
    mesh(new T.BoxGeometry(2.15,.34,1.5),slice,scene,[-4.925,-.19,3.45]);
    mesh(new T.BoxGeometry(7.25,.34,1.5),slice,scene,[2.375,-.19,3.45]);
    const lines=[];
    for(let x=-6;x<=6;x+=1){lines.push(x,.005,-4.2,x,.005,2.7);if(x<=-4||x>=-1)lines.push(x,.005,2.7,x,.005,4.2);}
    for(let z=-4.2;z<=2.7+.01;z+=.84)lines.push(-6,.005,z,6,.005,z);
    lines.push(-6,.005,3.54,-3.85,.005,3.54,-1.25,.005,3.54,6,.005,3.54);
    const grid=new T.BufferGeometry();grid.setAttribute('position',new T.Float32BufferAttribute(lines,3));scene.add(new T.LineSegments(grid,new T.LineBasicMaterial({color:C.grid})));
    const gapGeo=new T.BufferGeometry();gapGeo.setAttribute('position',new T.Float32BufferAttribute([-3.85,.02,4.2,-3.85,.02,2.7,-3.85,.02,2.7,-1.25,.02,2.7,-1.25,.02,2.7,-1.25,.02,4.2],3));scene.add(new T.LineSegments(gapGeo,new T.LineBasicMaterial({color:C.warning})));
    this.pickables=[];
    for(const o of OBJECTS){
      const g=new T.Group();g.position.set(o.x,.04,o.z);scene.add(g);this.groups.set(o.id,g);
      buildSpecimen(this,o,g);
      g.traverse(node=>{if(node.isMesh){node.userData.id=o.id;this.pickables.push(node);}});
      const marker=mesh(new T.RingGeometry(1.07,1.13,32),new T.MeshBasicMaterial({color:C.label,side:T.DoubleSide,transparent:true,opacity:.8}),g,[0,-.01,0]);marker.rotation.x=-Math.PI/2;marker.visible=false;g.userData.marker=marker;
    }
    this.tower=new T.Group();this.tower.position.set(1.7,.12,3.12);scene.add(this.tower);
    this.plates=[];
    for(let n=1;n<=6;n++){
      const plate=mesh(new T.BoxGeometry(1.7,.14,1.05),material(C.grid,{transparent:true,opacity:.85}),this.tower,[0,.11+(n-1)*.23,0]);plate.userData.layer=n;const sectionTop=mesh(new T.PlaneGeometry(1.66,1.01),new T.MeshBasicMaterial({map:sectionTexture(T,n),side:T.DoubleSide}),plate,[0,.073,0]);sectionTop.rotation.x=-Math.PI/2;this.plates.push(plate);this.pickables.push(plate);
    }
    this.support=mesh(new T.BoxGeometry(.12,.24,1.0),material(C.warning),this.tower,[.75,.8,0]);this.support.visible=false;
    const ray=new T.Raycaster();renderer.domElement.addEventListener('pointerdown',event=>{
      const rect=renderer.domElement.getBoundingClientRect();ray.setFromCamera(new T.Vector2((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1),this.camera);
      const hit=ray.intersectObjects(this.pickables.filter(m=>m.visible&&m.parent.visible),false)[0]?.object;
      if(hit?.userData.id)this.onSelect(hit.userData.id);else if(hit?.userData.layer)this.onLayer(hit.userData.layer);
    });
    let count=0;scene.traverse(o=>{if(o.isMesh||o.isLine)count++;});this.renderableCount=count;
    this.resize();
  }
  resize(){if(!this.renderer||this.mode!=='3d')return;const w=this.host.clientWidth,h=this.host.clientHeight;if(!w||!h)return;const aspect=w/h;const width=Math.max(style.camera.width,8.3*aspect);this.camera.left=-width/2;this.camera.right=width/2;this.camera.top=width/aspect/2;this.camera.bottom=-width/aspect/2;this.camera.updateProjectionMatrix();this.renderer.setSize(w,h);this.draw();}
  draw(){if(!this.renderer||this.mode!=='3d')return;this.renderer.render(this.scene,this.camera);this.positionLabels();}
  positionLabels(){
    if(!this.T||!this.labels.length)return;
    for(const item of this.labels){const p=new this.T.Vector3(...item.pos).project(this.camera);item.el.style.left=((p.x+1)*50)+'%';item.el.style.top=((1-p.y)*50)+'%';}
  }
  update(data,tr){
    if(!data||!tr)return;this.lastData=data;this.tr=tr;
    if(this.mode==='3d'&&this.renderer){
      for(const [id,g] of this.groups){const marker=g.userData.marker;marker.visible=data.selected===id||!!data.labels[id];marker.material.color.set(data.selected===id?C.label:data.labels[id]?.correct?C.correct:C.error);}
      const r=data.rebuild;
      this.plates.forEach((plate,i)=>{const n=i+1;const tilt=n===3&&r.misaligned&&!r.fixed;plate.visible=r.placed.includes(n)||tilt||data.step<3;plate.position.x=tilt?.36:0;plate.rotation.z=tilt?.29:0;plate.material.color.set(tilt?C.warning:data.step<3?C.grid:C.label);plate.material.opacity=data.step<3?.32:.82;});
      this.support.visible=r.bridge;
      this.overlay.replaceChildren();this.labels=[];
      const add=(text,pos,cls,click)=>{const el=document.createElement(click?'button':'span');el.className='scene-label '+cls;el.textContent=text;if(click){el.type='button';el.tabIndex=-1;el.addEventListener('click',click);}this.overlay.append(el);this.labels.push({el,pos});};
      add(tr('vesselZone'),[-4.0,.3,-4.0],'zone');add(tr('gliaZone'),[-.3,.3,-4.0],'zone');add(tr('neuronZone'),[3.8,.3,-4.0],'zone');add(tr('gapZone'),[-2.55,.1,4.25],'gap-label');add(tr('towerZone'),[1.7,1.68,3.12],'zone');
      for(const o of OBJECTS){const lab=data.labels[o.id];add(o.id.toUpperCase()+(lab?' · '+(lab.correct?'✓':'×')+' '+tr(lab.type):''),[o.x,.12,o.z+.96],'object-label'+(data.selected===o.id?' selected':''),()=>this.onSelect(o.id));}
      this.draw();
    }else if(this.mode==='2d'){
      this.fallback.innerHTML='<div class="fallback-note">'+safe(tr('fallbackInfo'))+'</div><div class="diagram-grid">'+OBJECTS.map(o=>'<button type="button" data-object="'+o.id+'" class="diagram-card '+(data.selected===o.id?'selected':'')+'"><canvas width="150" height="78" aria-hidden="true"></canvas><strong>'+o.id.toUpperCase()+'</strong><span>'+safe(data.labels[o.id]?(data.labels[o.id].correct?'✓ ':'× ')+tr(data.labels[o.id].type):tr('notLabelled'))+'</span></button>').join('')+'</div><div class="fallback-tower"><strong>'+safe(tr('towerZone'))+'</strong><div class="mini-stack">'+Array.from({length:6},(_,i)=>6-i).map(n=>'<button type="button" data-layer="'+n+'" class="'+(data.rebuild.placed.includes(n)?'placed':n===3&&data.rebuild.misaligned?'tilted':'')+'">'+safe(tr('layer',{n}))+' '+(data.rebuild.placed.includes(n)?'✓':n===4&&data.choice==='skip'?'—':n===3&&data.rebuild.misaligned?'⚠':'')+'</button>').join('')+'</div><span class="gap-pill">'+safe(tr('gapZone'))+'</span></div>';
      this.fallback.querySelectorAll('[data-object]').forEach(btn=>{btn.onclick=()=>this.onSelect(btn.dataset.object);this.drawDiagram(btn.querySelector('canvas'),OBJECTS.find(o=>o.id===btn.dataset.object));});
      this.fallback.querySelectorAll('[data-layer]').forEach(btn=>btn.onclick=()=>this.onLayer(Number(btn.dataset.layer)));
    }
  }
  drawDiagram(canvas,o){
    drawSpecimen(canvas,o);
  }
  animate(kind){const target=this.mode==='3d'?this.host:this.fallback;target.classList.remove('shake','collapse','place');void target.offsetWidth;target.classList.add(kind==='place'?'place':kind==='gapCollapse'?'collapse':'shake');if(this.mode==='3d'&&kind==='gapCollapse'&&this.tower&&!matchMedia('(prefers-reduced-motion: reduce)').matches){const start=performance.now();const frame=now=>{const q=Math.min(1,(now-start)/style.motion.collapse);this.tower.rotation.z=Math.sin(q*Math.PI)*.38;this.draw();if(q<1)requestAnimationFrame(frame);};requestAnimationFrame(frame);}}
}
