import {style} from './style-tokens.js';
const C=style.colors;
const branch=(points,r)=>({points,r});
const radial=(angle,length,bend,y=.21)=>{const p=[Math.cos(angle)*length,y,Math.sin(angle)*length];return [[0,.42,0],[p[0]*.50,.39,p[2]*.50],[(p[0]*.83)+Math.sin(angle)*bend,.27,(p[2]*.83)-Math.cos(angle)*bend],p];};
const glia1=Array.from({length:7},(_,j)=>{
 const a=j*2*Math.PI/7+.13,p=radial(a,.88+(j%3)*.095,((j%2)*2-1)*.11);
 return [branch(p,.082),...[-1,1].map(sign=>branch([p[2],p[3],[p[3][0]+Math.cos(a+sign*.75)*.25,.17,p[3][2]+Math.sin(a+sign*.75)*.27]],.038))];
}).flat();
const glia2=[[-.2,1.08],[.89,.82],[2.35,.93],[3.62,.92],[4.96,1.13]].flatMap(([a,r],i)=>{
 const p=radial(a,r,i%2?.18:-.17,.14+i%3*.07);
 return [branch(p,.105),...[-1,1].map(sign=>branch([p[2],[(p[2][0]+p[3][0])*.5+sign*Math.sin(a)*.19,.22,(p[2][2]+p[3][2])*.5-sign*Math.cos(a)*.19],[p[3][0]+Math.cos(a+sign*.95)*.20,.15,p[3][2]+Math.sin(a+sign*.95)*.28]],.053))];
});
export const MORPHOLOGIES={
 v1:{type:'capillary',r:.245,paths:[[[-.84,.30,.64],[-.78,.43,.12],[-.12,.58,.03],[.39,.46,-.23],[.92,.37,-.51]]],ends:[[0,0],[0,-1]]},
 v2:{type:'capillary',r:.205,paths:[[[-.91,.29,.65],[-.73,.38,.14],[-.06,.49,.08]], [[-.06,.49,.08],[.27,.48,-.37],[.78,.32,-.68]], [[-.06,.49,.08],[.40,.38,.32],[.87,.33,.54]]],ends:[[0,0],[1,-1],[2,-1]],junction:[-.06,.49,.08]},
 g1:{type:'astrocyte',soma:[.34,.29,.35],tilt:0,branches:glia1},
 g2:{type:'astrocyte',soma:[.46,.27,.27],tilt:-.42,branches:glia2,feet:true},
 n1:{type:'neuron',soma:[.43,.36,.42],tilt:.22,branches:[
  branch([[0,.47,0],[.49,.36,.12],[1.0,.23,.33],[1.51,.17,.27]],.105),
  branch([[1.0,.23,.33],[1.25,.21,.56],[1.47,.18,.71]],.043),
  ...[1.55,2.5,3.4,4.44].map((a,i)=>branch(radial(a,.85+i%2*.08,.11),.084))
 ]},
 n2:{type:'neuron',soma:[.31,.33,.59],tilt:.65,branches:[
  branch([[0,.45,0],[-.25,.33,.48],[-.67,.24,.83],[-1.34,.19,1.02]],.097),
  branch([[-.67,.24,.83],[-.98,.21,.52],[-1.35,.17,.45]],.044),
  branch([[0,.48,0],[.36,.41,-.55],[.70,.26,-.97]],.15),
  branch([[.36,.41,-.55],[.03,.28,-.92],[-.15,.2,-1.17]],.075),
  branch([[.36,.41,-.55],[.83,.28,-.51],[1.11,.17,-.59]],.067),
  branch([[0,.46,0],[.46,.30,.10],[.80,.22,.38]],.075)
 ]}
};
export function buildSpecimen(game,o,g){
 const d=MORPHOLOGIES[o.id],{T,mesh,material}=game;
 const color=C[d.type==='capillary'?'vessel':d.type==='astrocyte'?'glia':'neuron'];
 const mat=material(color,{emissive:color,emissiveIntensity:.13,roughness:.42});
 const lighter=new T.Color(color).lerp(new T.Color(C.core),.23);
 const rimMat=material(lighter,{roughness:.48});
 const ball=(p,s,m=mat)=>{const v=mesh(new T.SphereGeometry(1,14,10),m,g,p);v.scale.set(...s);return v;};
 const tube=(points,r,m=mat)=>{const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));return mesh(new T.TubeGeometry(curve,Math.max(8,points.length*4),r,10,false),m,g);};
 if(d.type==='capillary'){
  for(const path of d.paths)tube(path,d.r);
  if(d.junction)ball(d.junction,[d.r*1.07,d.r*1.07,d.r*1.07]);
  for(const [idx,which] of d.ends){
   const path=d.paths[idx],p=which===0?path[0]:path.at(-1),q=which===0?path[1]:path.at(-2);
   const dir=new T.Vector3(...p).sub(new T.Vector3(...q)).normalize(),center=new T.Vector3(...p);
   const ring=mesh(new T.TorusGeometry(d.r*.80,d.r*.20,8,24),rimMat,g);
   ring.position.copy(center).addScaledVector(dir,.02);ring.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),dir);
   const inside=mesh(new T.CircleGeometry(d.r*.65,24),material(C.lumen,{side:T.DoubleSide}),g);
   inside.position.copy(center).addScaledVector(dir,-.09);inside.quaternion.copy(ring.quaternion);
  }
 }else{
  const cell=ball([0,.43,0],d.soma);cell.rotation.y=d.tilt;
  ball([0,.43+d.soma[1]*.89,0],[d.soma[0]*.34,.095,d.soma[2]*.31],rimMat);
  for(const b of d.branches){tube(b.points,b.r);const end=b.points.at(-1);ball(end,[b.r*1.02,b.r*.83,b.r*1.02]);}
  if(d.feet)for(const b of d.branches.filter(b=>b.r>.10)){const end=b.points.at(-1);ball(end,[.14,.065,.10],rimMat);}
 }
}
export function drawSpecimen(canvas,o,ink){
 const c=canvas.getContext('2d');if(!c)return;
 c.clearRect(0,0,canvas.width,canvas.height);c.save();c.translate(canvas.width/2,canvas.height/2);if(canvas.width===600)c.scale(4,4);
 c.lineCap='round';c.lineJoin='round';
 const d=MORPHOLOGIES[o.id],color=ink??C[d.type==='capillary'?'vessel':d.type==='astrocyte'?'glia':'neuron'];
 const project=([x,y,z])=>[x*36,z*26-(y-.35)*13];
 const line=(pts,w,ink)=>{c.beginPath();pts.map(project).forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.lineWidth=w;c.strokeStyle=ink;c.stroke();};
 const oval=(p,x,y,rotation,fill)=>{const [a,b]=project(p);c.beginPath();c.ellipse(a,b,x,y,rotation,0,Math.PI*2);c.fillStyle=fill;c.fill();};
 if(d.type==='capillary'){
  d.paths.forEach(p=>line(p,d.r*77,color));
  for(const [id,end] of d.ends){const p=end===0?d.paths[id][0]:d.paths[id].at(-1);oval(p,d.r*38,d.r*35,0,C.highlight);oval(p,d.r*27,d.r*24,0,C.lumen);}
 }else{
  d.branches.forEach(b=>line(b.points,b.r*67,color));
  if(d.feet)for(const b of d.branches.filter(b=>b.r>.10))oval(b.points.at(-1),5,3,0,color);
  oval([0,.43,0],d.soma[0]*36,d.soma[2]*27,-d.tilt,color);
  oval([0,.53,0],d.soma[0]*12,d.soma[2]*9,-d.tilt,C.core);
 }
 c.restore();
}
