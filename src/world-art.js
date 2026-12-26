import {createBonusArt} from './bonus-art.js';
import {style} from './style-tokens.js';
import {BONUSES} from './story.js';
const C=style.colors;
// Original low-poly art kit. Shared geometries and instancing keep decoration inexpensive.
export function buildWorldArt(game){
  const T=game.T,scene=game.scene,mesh=game.mesh,mat=game.material;
  const alloy=mat(C.alloy,{roughness:.52,metalness:.32}),glow=(color,opacity=1)=>new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity===1});
  const group=(x,y,z)=>{const g=new T.Group();g.position.set(x,y,z);scene.add(g);return g;};
  const cylinder=new T.CylinderGeometry(1,1,1,12),box=new T.BoxGeometry(1,1,1);
  const dummy=new T.Object3D();
  function instanced(geo,m,items){
    const im=new T.InstancedMesh(geo,m,items.length);
    items.forEach((v,i)=>{dummy.position.set(...v.p);dummy.rotation.set(...(v.r??[0,0,0]));dummy.scale.set(...(v.s??[1,1,1]));dummy.updateMatrix();im.setMatrixAt(i,dummy.matrix);});
    scene.add(im);return im;
  }
  // Walkway markings and illumination composed of repeated small panels, not textures.
  const dash=[];for(let x=-10.5;x<=10.5;x+=1.5)for(const z of [-7.5,7.5])dash.push({p:[x,-.195,z-.65],s:[.48,.018,.075]});
  for(let z=-5.7;z<=5.7;z+=1.4)for(const x of [-10.3,10.3])dash.push({p:[x+.55,-.195,z],s:[.075,.018,.42]});
  instanced(box,glow(C.aurora,.18),dash);
  // Microscopic garden clusters: stylized bioluminescent growths outside the walkable deck.
  const growths=[],tips=[];
  for(let i=0;i<24;i++){const a=i*2.39996,r=13.9+(i%3)*.45,x=Math.cos(a)*r,z=Math.sin(a)*r*.87,h=.62+(i%5)*.22;
    growths.push({p:[x,-.65+h/2,z],s:[.13,h,.13],r:[0,0,(i%3-1)*.24]});
    tips.push({p:[x,-.45+h,z],s:[.29+(i%3)*.12,.45+(i%4)*.15,.27] ,r:[0,a,0]});}
  instanced(cylinder,alloy,growths);instanced(new T.IcosahedronGeometry(1,0),mat(C.amethyst,{emissive:C.amethyst,emissiveIntensity:.13,roughness:.58}),tips);
  // Slow drifting microscopic motes — one draw call.
  const count=65,positions=new Float32Array(count*3);
  for(let i=0;i<count;i++){const a=i*2.39996,r=5+(i%17)*1.1;positions[i*3]=Math.cos(a)*r;positions[i*3+1]=.25+(i%7)*.51;positions[i*3+2]=Math.sin(a)*r;}
  const particleGeometry=new T.BufferGeometry();particleGeometry.setAttribute('position',new T.BufferAttribute(positions,3));
  const particles=new T.Points(particleGeometry,new T.PointsMaterial({color:C.aurora,size:.066,transparent:true,opacity:.24,depthWrite:false}));scene.add(particles);
  // Four independent optional discoveries. Their IDs are never used by learning rules.
  const bonusModels=new Map(),bonusArt=createBonusArt(game);
  for(const item of BONUSES){
    const g=group(item.x,0,item.z);bonusArt.build(g,item.id);
    g.traverse(node=>{if(node.isMesh){node.userData.bonus=item.id;game.pickables.push(node);}});
    bonusModels.set(item.id,{g});
  }
  const pet=group(0,0,0);bonusArt.follower(pet);pet.visible=false;
  let petReady=false;
  return {bonusModels,particles,playKey:i=>bonusArt.playKey(i),update(now,position,fun,reduced){
    const t=reduced?0:now*.001;particles.rotation.y=t*.014;particles.position.y=Math.sin(t*.35)*.25;

    bonusArt.update(now,fun,reduced);
    pet.visible=!!fun?.companion;
    if(pet.visible){if(!petReady){pet.position.set(position.x+.9,0,position.z+.6);petReady=true;}pet.position.x+=(position.x+.85-pet.position.x)*.09;pet.position.z+=(position.z+.63-pet.position.z)*.09;pet.position.y=Math.sin(t*2.7)*.13;pet.rotation.y=Math.sin(t*.8)*.25;}else petReady=false;
  }};
}
