import {ENDING_PAGES} from './ending-data.js';
import {portraitMarkup} from './narrative-ui.js';
import {npcById,NPCS} from './journey.js';
import {OBJECTS} from './content.js';
import {drawSpecimen} from './specimen-art.js';
import {drawSection} from './section-art.js';
import {style} from './style-tokens.js';
import {BRAIN_MAP_VIDEO_URL,RESEARCH_URL} from './mission.js';
const C=style.colors;
const safe=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function endingResourcesMarkup(tr){
 const x=k=>safe(tr(k));
 return '<aside class="ending-resources" aria-label="'+x('endingResources')+'"><div><a class="ending-video-link" href="'+BRAIN_MAP_VIDEO_URL+'" target="_blank" rel="noopener noreferrer">'+x('endingBrainMapVideo')+'</a><small>'+x('endingVideoSource')+'</small></div><a class="ending-research-link" href="'+RESEARCH_URL+'" target="_blank" rel="noopener noreferrer">'+x('missionResearch')+'</a></aside>';
}
export function endingMarkup({data,page,tr,langButtons,button,primary}){
 const x=(k,p)=>safe(tr(k,p)),spread=ENDING_PAGES[page],m=data.model?.result?.metrics??{},params={layers:data.rebuild?.placed?.length??0,gapStatus:tr(data.choice==='skip'?'ending_gapUnknown':data.initialChoice==='skip'?'endingGapRecovered':'ending_gapComplete'),features:data.model?.features?.length??0,threshold:data.model?.threshold??80,tp:m.tp??0,fp:m.fp??0,abstain:m.abstain??0};
 const frame=spread.frames[0],last=page===ENDING_PAGES.length-1,changeAct=spread.frame===spread.frameCount;
 const actProgress=Array.from({length:5},(_,i)=>'<span class="'+(i+1===spread.act?'active':i+1<spread.act?'read':'')+'" aria-hidden="true"></span>').join('');
 const followup=!page||last?button('followupOpen','openFollowup','class="quiet"'):'';
 const forward=primary(last?'endingExplore':changeAct?'endingNextAct':'endingContinue',last?'endingFinish':'endingNext');
 const endingActions=followup?'<div class="ending-actions-right">'+followup+forward+'</div>':forward;
 return '<section class="comic-panel ending-panel ending-act-'+spread.act+'" role="dialog" aria-modal="true" aria-labelledby="ending-title"><header class="comic-top"><div><p class="ending-series">'+x('endingTitle')+'</p><h1 id="ending-title">'+x(spread.title)+'</h1></div>'+langButtons()+'</header><div class="ending-act-track" role="progressbar" aria-label="'+x('endingTitle')+'" aria-valuenow="'+spread.act+'" aria-valuemin="1" aria-valuemax="5">'+actProgress+'</div><article class="ending-frame comic-single" data-act-number="'+spread.act+'" data-frame-number="'+spread.frame+'"><div class="ending-art"><canvas width="1500" height="705" data-ending-art="'+frame.id+'" aria-hidden="true"></canvas></div><div class="ending-story"><h2>'+x('ending_'+frame.id+'Title')+'</h2><div class="ending-speech">'+portraitMarkup(frame.speaker,frame.id==='return'?'pleased':'talk')+'<div><strong>'+x(npcById(frame.speaker).name)+'</strong><p>'+x('ending_'+frame.id+'Speech',params)+'</p></div></div></div></article>'+(last?endingResourcesMarkup(tr):'')+'<footer class="comic-actions">'+(page?button(spread.frame===1?'endingPrevAct':'endingBack','endingBack','class="quiet"'):'<span></span>')+'<span class="comic-progress">'+x('endingFrameProgress',{frame:spread.frame,count:spread.frameCount})+'</span>'+endingActions+'</footer></section>';

}
export function freeMarkup(tr,button,fun){
 const x=(k,p)=>safe(tr(k,p));return '<section class="free-exploration"><h1>'+x('free2d')+'</h1><p>'+x('free2dBody')+'</p><p class="note">'+x('freeDiscoveries',{n:fun.found.length})+'</p>'+button('bonusJournal','bonusLog','class="primary"')+'<div class="free-actions">'+button('followupOpen','openFollowup','class="quiet"')+button('freeReceipt','receiptOpen','class="quiet"')+button('endingReview','endingReview','class="quiet"')+'</div><div class="free-npcs">'+NPCS.map(n=>button(n.name,'npcTravel:'+n.id,'class="quiet"')).join('')+'</div></section>';
}
const temp=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
export function drawEndingArt(root,data){
 for(const canvas of root.querySelectorAll('[data-ending-art]')){
  const c=canvas.getContext('2d'),id=canvas.dataset.endingArt,w=500,h=235;if(!c)continue;c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
  const palettes={vessel:['#422b3a','#172c3a'],cells:['#282844','#173b40'],variety:['#332c50','#183641'],slices:['#193b43','#13263a'],gap:['#44322c','#202d3b'],confidence:['#452b35','#1c3240'],features:['#26324d','#153d42'],validation:['#203d42','#18253e'],evidence:['#33443b','#203045'],return:['#203c40','#41432e']};
  const bg=c.createLinearGradient(0,0,w,h),palette=palettes[id]??[C.deck,C.alloy];bg.addColorStop(0,palette[0]);bg.addColorStop(1,palette[1]);c.fillStyle=bg;c.fillRect(0,0,w,h);
  c.lineWidth=1;c.strokeStyle='#6b9aab18';for(let i=0;i<w;i+=25){c.beginPath();c.moveTo(i,0);c.lineTo(i,h);c.stroke();}for(let i=0;i<h;i+=25){c.beginPath();c.moveTo(0,i);c.lineTo(w,i);c.stroke();}
  const line=(x,y,X,Y,ink=C.label,thick=2)=>{c.strokeStyle=ink;c.lineWidth=thick;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();};
  const circle=(x,y,r,ink)=>{c.fillStyle=ink;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();};
  const text=(s,x,y,size=20,ink=C.text)=>{c.fillStyle=ink;c.font='bold '+size+'px system-ui';c.textAlign='center';c.fillText(s,x,y);};
  const specimen=(name,x,y,scale=1)=>{const pic=temp(600,312);drawSpecimen(pic,OBJECTS.find(o=>o.id===name));c.drawImage(pic,x-75*scale,y-39*scale,150*scale,78*scale);text(name.toUpperCase(),x,y+43*scale,15,C.label);};
  const slice=(n,x,y,width=145)=>{const pic=temp(990,420);drawSection(pic,n);c.drawImage(pic,x,y,width,width*140/330);c.strokeStyle=C.label;c.strokeRect(x,y,width,width*140/330);text(String(n),x+width/2,y+width*140/330+18,16);};
  if(id==='vessel'){specimen('v1',125,118,1.7);specimen('v2',375,118,1.5);line(250,48,250,205,C.muted);}
  else if(id==='cells'){specimen('g1',125,118,1.65);specimen('n1',375,118,1.55);line(250,48,250,205,C.muted);}
  else if(id==='variety'){['g1','g2','n1','n2'].forEach((name,i)=>specimen(name,125+(i%2)*250,73+Math.floor(i/2)*106,1.1));line(42,129,458,129,C.muted);}
  else if(id==='slices'){for(let i=0;i<6;i++){const y=170-i*20,x=50+i*10,pic=temp(990,420);const missing=data.choice==='skip'&&i===3;if(!missing)drawSection(pic,i+1);c.save();c.translate(x,y);c.transform(1,-.1,.32,.48,0,0);if(!missing)c.drawImage(pic,0,0,245,104);c.strokeStyle=missing?C.gold:C.label;if(missing)c.setLineDash([6,5]);c.strokeRect(0,0,245,104);c.restore();}specimen('n1',405,120,1.02);}
  else if(id==='gap'){slice(3,15,80,144);slice(5,341,80,144);if(data.choice==='skip'){c.setLineDash([6,5]);c.strokeStyle=C.gold;c.strokeRect(177,80,146,61);c.setLineDash([]);text('?',250,124,34,C.gold);text('4',250,160,16);}else slice(4,178,80,144);}
  else if(id==='confidence'){specimen('v1',135,117,1.8);c.fillStyle=C.panel;c.fillRect(273,69,190,111);text('AI',368,96,18,C.label);text('98%',368,141,36,C.gold);text('×',455,91,30,C.error);}
  else if(id==='features'){['◉','●','✳','↝'].forEach((s,i)=>{circle(75+i*116,82,28,C.panel);text(s,75+i*116,92,30,C.label);});line(65,165,435,165,C.muted,6);const p=65+370*Math.max(0,Math.min(1,((data.model?.threshold??80)-50)/49));line(65,165,p,165,C.label,6);circle(p,165,11,C.gold);text((data.model?.threshold??80)+'%',p,200,20);}
  else if(id==='validation'){const rows=data.model?.result?.slices??[];for(let r=0;r<3;r++)for(let i=0;i<4;i++){const it=rows[r]?.items?.[i],ok=it?.prediction&&it.prediction===it.truth,wrong=it?.prediction&&!ok,ink=ok?C.correct:wrong?C.error:C.warning,x=100+i*100,y=62+r*72;circle(x,y,25,C.panel);text(ok?'✓':wrong?'×':'?',x,y+10,30,ink);}}
  else if(id==='evidence'){for(let i=0;i<3;i++){const x=35+i*160;c.fillStyle=C.panel;c.fillRect(x,61,110,116);c.strokeStyle=C.label;c.strokeRect(x,61,110,116);circle(x+55,97,14,[C.coral,C.amethyst,C.aurora][i]);for(let j=0;j<3;j++)line(x+16,129+j*12,x+94-j*8,129+j*12,C.muted);if(i<2)text('→',x+135,127,27,C.label);}}
  else{const nodes=[[86,120],[248,74],[413,120],[248,190]];for(let i=0;i<nodes.length;i++){const a=nodes[i],b=nodes[(i+1)%4];line(...a,...b,C.aurora,2);circle(...a,31,C.panel);text(['◎','▱','AI','✓'][i],a[0],a[1]+10,29,C.gold);}text('✦',250,136,36,C.label);}
 }
}
