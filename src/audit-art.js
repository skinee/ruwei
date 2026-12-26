import {OBJECTS} from './content.js';
import {buildSpecimen,drawSpecimen} from './specimen-art.js';
const cache=new Map();
let attempted=false;
function renderModels(T){
 if(attempted||!T)return;attempted=true;
 let renderer;
 try{
  renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setSize(150,94,false);renderer.setClearColor(0,0);
  renderer.outputEncoding=T.sRGBEncoding;
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-2,2,1.25,-1.25,.1,30);
  camera.position.set(2.7,4.2,5.4);camera.lookAt(0,.3,0);
  scene.add(new T.HemisphereLight(0xffffff,0x637c92,1.35));
  const light=new T.DirectionalLight(0xffffff,1.4);light.position.set(-3,6,4);scene.add(light);
  const game={T,material:(color,opts)=>new T.MeshStandardMaterial({color,...opts}),mesh:(geo,mat,parent,p)=>{const mesh=new T.Mesh(geo,mat);if(p)mesh.position.set(...p);parent.add(mesh);return mesh;}};
  for(const o of OBJECTS){
   const group=new T.Group();scene.add(group);buildSpecimen(game,o,group);
   renderer.render(scene,camera);const c=document.createElement('canvas');c.width=150;c.height=94;c.getContext('2d').drawImage(renderer.domElement,0,0);cache.set(o.id,c);
   scene.remove(group);const mats=new Set();group.traverse(n=>{if(n.isMesh){n.geometry.dispose();mats.add(n.material);}});mats.forEach(m=>m.dispose());
  }
 }catch(_){/* A WebGL failure must not block the audit. */}
 finally{if(renderer){renderer.dispose();renderer.forceContextLoss?.();}}
}
export function drawAuditModels(root,T){
 const canvases=root.querySelectorAll('[data-audit-model]');if(!canvases.length)return;
 renderModels(T);
 for(const canvas of canvases){const o=OBJECTS.find(o=>o.id===canvas.dataset.auditModel);if(!o)continue;const c=T&&cache.get(o.id);if(c)canvas.getContext('2d').drawImage(c,0,0);else drawSpecimen(canvas,o);}
}
