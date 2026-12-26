import {npcById} from './journey.js';
import {atlasState,mentorFor,mainLine,chapterFor,characterMood} from './narrative.js';
const safe=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function portraitMarkup(id,mood='talk'){
 return '<div class="cast-portrait cast-'+id+' mood-'+mood+'" aria-hidden="true"><div class="cast-body"><i></i><b></b></div><div class="cast-head"><div class="cast-trim"></div><div class="cast-face"><i class="eye"></i><i class="eye"></i><span class="mouth"></span></div></div><span class="cast-prop"></span></div>';
}
export function mentorMarkup(data,tr){
 const id=mentorFor(data.step),n=npcById(id),mood=mainLine(data).match(/Tilt|Missing|Skip/)?'think':characterMood(id,null,data.step);
 return '<div class="mission-dialogue cast-dialogue">'+portraitMarkup(id,mood)+'<div><strong>'+safe(tr(n.name))+' · '+safe(tr(n.role))+'</strong><p>'+safe(tr(mainLine(data)))+'</p></div></div>';
}
export function atlasMarkup(data,tr){
 const a=atlasState(data),x=(key,p)=>safe(tr(key,p));
 const icon=status=>status==='correct'||status==='placed'?'✓':status==='review'||status==='tilted'?'×':status==='missing'?'–':'○';
 const row=(arr,keys)=>arr.map((v,i)=>'<span class="atlas-unit '+v+'" aria-label="'+x(keys(v))+'" title="'+x(keys(v))+'">'+icon(v)+'</span>').join('');
 return '<section class="atlas-summary"><h3>'+x('atlasTitle')+'</h3><div class="atlas-section"><span>'+x('atlasLabels',{n:a.labelCount,c:a.correctCount})+'</span><div class="atlas-row">'+row(a.labels.map(l=>l.status),s=>s==='correct'?'atlasStatusCorrect':s==='review'?'atlasStatusReview':'atlasStatusUnknown')+'</div></div><div class="atlas-section"><span>'+x('atlasLayers',{n:a.layerCount})+'</span><div class="atlas-row">'+row(a.layers.map(l=>l.status),s=>s==='placed'?'aligned':s==='missing'?'missing':s==='tilted'?'misaligned':'waiting')+'</div><small>'+x(a.choice==='skip'?'atlasMissing':a.choice==='rescan'?'atlasRescan':'atlasPending')+'</small></div><div class="atlas-section"><span>'+x(a.verified?'atlasTests':'atlasNoTests',{n:a.correctTests,total:a.testCount})+'</span><div class="atlas-row test">'+row(a.verified?a.results:Array(12).fill('unknown'),s=>s==='correct'?'atlasStatusCorrect':s==='review'?'atlasStatusReview':'atlasStatusUnknown')+'</div></div><p class="note">'+x('atlasBoundary')+'</p></section>';
}
export function chapterMarkup({data,tr,button,langButtons}){
 const c=chapterFor(data);if(!c)return '';const n=npcById(c.speaker),x=k=>safe(tr(k));
 return '<section class="intro-card chapter-card" role="dialog" aria-modal="true" aria-labelledby="chapter-title"><div class="journey-top">'+langButtons()+'</div><div class="chapter-speaker">'+portraitMarkup(c.speaker,data.step===8?'pleased':'talk')+'<span>'+x(n.name)+' · '+x(n.role)+'</span></div><h1 id="chapter-title">'+x(c.title)+'</h1><p>'+x(c.body)+'</p>'+atlasMarkup(data,tr)+'<div class="modal-actions">'+button(data.step===8?'chapterLook':'chapterContinue','chapterContinue','class="primary"')+'</div></section>';
}
