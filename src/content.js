export const VERSION = '1.5.0';
export const OBJECTS = [
  {id:'v1',type:'capillary',x:-3.9,z:-2.5,features:[1,0,0,0.2]},
  {id:'v2',type:'capillary',x:-4.1,z:1.0,features:[1,0,0.1,0.3]},
  {id:'g1',type:'astrocyte',x:-0.8,z:-2.4,features:[0,1,1,0.2]},
  {id:'g2',type:'astrocyte',x:0.0,z:1.3,features:[0,0.8,0.78,0.42]},
  {id:'n1',type:'neuron',x:3.4,z:-2.5,features:[0,1,0.3,1]},
  {id:'n2',type:'neuron',x:3.5,z:1.0,features:[0,1,0.42,0.9]}
];
export const TYPES=['capillary','astrocyte','neuron'];
export const FEATURES=['lumen','soma','branches','longProcess'];
export const AI_LABELS=[
  {id:'v1',label:'neuron',confidence:98},
  {id:'v2',label:'capillary',confidence:94},
  {id:'g1',label:'astrocyte',confidence:87},
  {id:'g2',label:'neuron',confidence:91},
  {id:'n1',label:'neuron',confidence:96},
  {id:'n2',label:'neuron',confidence:88}
];
export const STEPS=['s0','s1','s2','s3','s4','s5','s6','s7','s8'];
export const PEERS=['peerA','peerB','peerC'];
