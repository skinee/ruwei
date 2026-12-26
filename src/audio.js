// Original procedural ambient score — no recordings, network requests, or microphone.
const SCORE=[
  [48,55,60,64],[45,52,57,60],[41,48,53,57],[43,50,55,59],
  [48,55,60,67],[45,52,57,64],[41,48,53,60],[43,50,55,62]
];
// (MIDI note, delay, duration, level, oscillator shape)
export const EFFECTS=Object.freeze({
 tap:[[84,0,.09,.07,'sine']],interact:[[69,0,.16,.10,'triangle'],[76,.07,.22,.07,'sine']],
 success:[[72,0,.22,.13,'sine'],[76,.10,.26,.12,'triangle'],[79,.20,.42,.12,'sine']],
 discover:[[72,0,.3,.11,'sine'],[79,.12,.4,.10,'sine'],[84,.24,.68,.10,'triangle']],
 story:[[60,0,.5,.09,'sine'],[67,.14,.5,.08,'sine'],[72,.28,.7,.08,'triangle']],
 warning:[[54,0,.22,.10,'triangle'],[50,.17,.35,.10,'sine']],
 wrong:[[61,0,.14,.08,'triangle'],[56,.12,.22,.08,'sine']],
 inspect:[[78,0,.11,.08,'sine'],[85,.09,.19,.09,'sine']],
 scan:[[48,0,.42,.065,'triangle'],[67,.06,.10,.08,'sine'],[69,.21,.10,.08,'sine'],[74,.36,.15,.08,'sine'],[81,.50,.23,.09,'sine']],
 align:[[67,0,.10,.08,'triangle'],[79,.11,.24,.10,'sine']],
 place:[[38,0,.15,.15,'triangle'],[52,.08,.17,.07,'triangle']],
 repair:[[43,0,.12,.11,'triangle'],[55,.11,.18,.09,'triangle'],[72,.22,.25,.10,'sine']],
 collapse:[[37,0,.18,.14,'triangle'],[32,.12,.28,.10,'triangle']],
 audit:[[76,0,.08,.08,'square'],[69,.10,.14,.06,'triangle']],
 compute:[[57,0,.12,.07,'triangle'],[64,.09,.09,.07,'triangle'],[69,.18,.09,.07,'triangle'],[76,.27,.12,.07,'triangle'],[81,.36,.24,.09,'sine']],
 restore:[[55,0,.13,.09,'triangle'],[62,.10,.13,.08,'triangle'],[67,.20,.13,.08,'triangle'],[74,.30,.40,.10,'sine']],
 incident:[[48,0,.20,.12,'triangle'],[53,.27,.20,.10,'triangle']],
 page:[[79,0,.09,.04,'sine']],chapter:[[55,0,.55,.09,'sine'],[62,.11,.45,.08,'triangle'],[67,.24,.60,.09,'sine']],
 paper:[[74,0,.12,.06,'triangle']],step:[[40,0,.07,.04,'sine']]
});
export const MUSIC_THEMES=Object.freeze({
 explore:{transpose:0,interval:4.15,melody:1},
 observe:{transpose:5,interval:4.7,melody:.7},
 engineering:{transpose:-5,interval:3.85,melody:.6},
 analysis:{transpose:-2,interval:3.25,melody:.8},
 reflect:{transpose:0,interval:5.0,melody:.45},
 ending:{transpose:7,interval:4.5,melody:.65}
});
export function audioScene(step,modal,taskOpen){
 if(modal==='ending')return 'ending';
 if(!taskOpen)return 'explore';
 return step===1?'observe':step===2||step===3?'engineering':step===4?'analysis':'reflect';
}
export const PIANO_NOTES=[['C',60],['D',62],['E',64],['F',65],['G',67],['A',69],['B',71],['C↑',72]];
export const ECHO_TUNES=[[0,3,4,3],[2,3,5,4,2],[0,2,3,5,7,4]];
const hz=m=>440*Math.pow(2,(m-69)/12);
export class GameAudio {
  constructor(storage=globalThis.localStorage){
    this.storage=storage;this.enabled=true;this.volume=.24;this.index=0;this.timer=null;this.theme='explore';
    try{const p=JSON.parse(storage?.getItem('ruwei.audio')||'{}');this.enabled=p.enabled!==false;if(Number.isFinite(p.volume))this.volume=Math.max(0,Math.min(1,p.volume));}catch{}
  }
  save(){try{this.storage?.setItem('ruwei.audio',JSON.stringify({enabled:this.enabled,volume:this.volume}));}catch{}}
  async unlock(){
    if(!this.ctx){try{const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;if(!Audio)return false;this.ctx=new Audio();this.master=this.ctx.createGain();this.master.gain.value=this.enabled?this.volume:0;this.master.connect(this.ctx.destination);this.music=this.ctx.createGain();this.music.gain.value=.27;this.music.connect(this.master);this.effects=this.ctx.createGain();this.effects.gain.value=.25;this.effects.connect(this.master);}catch{return false;}}
    try{if(this.ctx.state!=='running')await this.ctx.resume();}catch{return false;}
    if(!this.timer){this.nextTime=this.ctx.currentTime+.1;this.schedule();this.timer=setInterval(()=>this.schedule(),350);}
    return true;
  }
  tone(m,time,duration,level=.12,type='sine',dest=this.music,attack=.08){
    if(!this.ctx||!dest)return;
    const osc=this.ctx.createOscillator(),amp=this.ctx.createGain();
    osc.type=type;osc.frequency.setValueAtTime(hz(m),time);
    amp.gain.setValueAtTime(.0001,time);amp.gain.exponentialRampToValueAtTime(Math.max(.0002,level),time+attack);
    amp.gain.exponentialRampToValueAtTime(.0001,time+duration);
    osc.connect(amp);amp.connect(dest);osc.start(time);osc.stop(time+duration+.04);osc.onended=()=>{osc.disconnect();amp.disconnect();};
  }
  schedule(){
    if(!this.ctx||this.ctx.state!=='running')return;
    const now=this.ctx.currentTime;if(this.nextTime<now-.5)this.nextTime=now+.05;
    while(this.nextTime<now+1.3){const theme=MUSIC_THEMES[this.theme],chord=SCORE[this.index%SCORE.length].map(m=>m+theme.transpose),t=this.nextTime;
      chord.forEach((m,i)=>this.tone(m,t+i*.025,4.6,.095,'sine',this.music,.75));
      const melody=[chord[2]+12,chord[3]+12,chord[1]+12,chord[2]+12];melody.forEach((m,i)=>{if((i+this.index)%3!==2)this.tone(m,t+.4+i*.88,1.45,.073*theme.melody,'sine',this.music,.055);});
      this.index++;this.nextTime+=theme.interval;
    }
  }
  setEnabled(value){this.enabled=!!value;this.update();this.save();if(this.enabled)this.unlock();}
  setVolume(value){const n=Number(value);this.volume=Number.isFinite(n)?Math.max(0,Math.min(1,n)):this.volume;this.update();this.save();}
  update(){if(this.ctx&&this.master){const t=this.ctx.currentTime;this.master.gain.setTargetAtTime(this.enabled?this.volume:0,t,.08);}}
  setScene(theme){if(MUSIC_THEMES[theme])this.theme=theme;}
  noise(time,duration,level,frequency){
    const c=this.ctx;if(!c?.createBuffer||!this.effects)return;
    const buffer=c.createBuffer(1,Math.max(1,Math.floor(c.sampleRate*duration)),c.sampleRate),samples=buffer.getChannelData(0);
    let seed=17;for(let i=0;i<samples.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;samples[i]=(seed/4294967296*2-1);}
    const source=c.createBufferSource(),filter=c.createBiquadFilter(),amp=c.createGain();source.buffer=buffer;filter.type='lowpass';filter.frequency.value=frequency;
    amp.gain.setValueAtTime(Math.max(.0002,level),time);amp.gain.exponentialRampToValueAtTime(.0001,time+duration);
    source.connect(filter);filter.connect(amp);amp.connect(this.effects);source.start(time);source.stop(time+duration);source.onended=()=>{source.disconnect();filter.disconnect();amp.disconnect();};
  }
  async effect(kind='tap'){
    try{
      if(!this.enabled||!await this.unlock())return;
      const t=this.ctx.currentTime+.015;
      for(const [n,delay,duration,level,type] of EFFECTS[kind]??EFFECTS.tap)this.tone(n,t+delay,duration,level,type,this.effects,.012);
      if(kind==='step')this.noise(t,.075,.045,280);
      if(kind==='place'||kind==='repair'||kind==='collapse')this.noise(t,.12,.085,400);
      if(kind==='page'||kind==='paper')this.noise(t,.16,.06,1600);
      if(kind==='scan')this.noise(t,.55,.025,900);
    }catch(error){console.debug('Optional sound unavailable',error);}
  }
  async chime(index){
    if(!this.enabled)return;await this.unlock();if(!this.ctx)return;const n=PIANO_NOTES[Math.max(0,Math.min(7,Math.floor(Number(index)||0)))][1];const t=this.ctx.currentTime+.012;
    this.tone(n,t,1.8,.28,'sine',this.effects,.025);this.tone(n+12,t,1.2,.055,'sine',this.effects,.018);
  }
  suspend(){if(this.ctx?.state==='running')this.ctx.suspend().catch(()=>{});}
}
