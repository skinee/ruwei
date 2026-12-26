import {NPCS,REGIONS,FIELD_NOTES,npcById,allowedTopics} from './journey.js';
import {portraitMarkup} from './narrative-ui.js';
import {characterMood} from './narrative.js';
const safe=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function fieldLessonMarkup({lesson,beat,answer,tr,button,primary,langButtons}){
 const n=npcById(lesson.npc),x=k=>safe(tr(k)),correct=answer===lesson.correct;
 const task=beat==='task',chat=beat==='chat',short=lesson.id==='testModel';
 const speech=task?(short?'<p>'+x('testModelQuestion')+'</p>':'<h2>'+x(lesson.id+'Title')+'</h2><p>'+x(lesson.id+'Example')+'</p><p>'+x(lesson.id+'Question')+'</p>'):
  chat?'<p>'+x(n.id+'ChatA')+'</p><p>'+x(n.id+'ChatMoreA')+'</p>':'<p>'+x(n.id+'VisitGreeting')+'</p>';
 const choices=task?lesson.options.map(option=>button(option,'fieldAnswer:'+option,'class="dialog-option" aria-pressed="'+(answer===option)+'"')).join(''):
  (chat?button('fieldTalkBack','fieldTalk:hello','class="quiet"'):button(n.id+'ChatQ','fieldTalk:chat','class="dialog-option"'))+primary('fieldTalkTask','fieldTalk:task');
 const feedback=task&&answer?'<p class="note" role="status" tabindex="-1">'+x(lesson.id+(correct?'Correct':'Hint'))+'</p>':'';
 return '<section class="intro-card npc-dialog field-conversation" role="dialog" aria-modal="true" aria-labelledby="field-lesson-title"><div class="journey-top">'+langButtons()+'</div><div class="npc-dialog-head">'+portraitMarkup(n.id,correct?'pleased':'talk')+'<div><h1 id="field-lesson-title">'+x(n.name)+'</h1><p>'+x(n.role)+'</p></div></div><div class="npc-speech" aria-live="polite">'+speech+'</div><div class="npc-choices">'+choices+'</div>'+feedback+'<div class="modal-actions">'+button('journeyClose','closeJourney','class="quiet"')+(task&&!short?button('fieldTalkBack','fieldTalk:hello','class="quiet"'):'')+(task&&correct?primary('fieldLessonStart','fieldFinish'):'')+'</div></section>';
}
export function journeyMarkup({tr,button,j,langButtons}){
 const x=(k,p)=>safe(tr(k,p));return '<section class="intro-card journey-panel" role="dialog" aria-modal="true" aria-labelledby="journey-title"><div class="journey-top">'+langButtons()+'</div><h1 id="journey-title">'+x('journeyJournal')+'</h1><p>'+x('journeyIntro')+'</p><div class="journey-stats"><span>'+x('journeyRegions',{n:j.regions.length})+'</span><span>'+x('journeyMeet',{n:j.met.length})+'</span><span>'+x('journeyNotes',{n:j.notes.length})+'</span></div><div class="journey-districts">'+NPCS.map(n=>'<button class="journey-district" data-act="npcTravel:'+n.id+'"><span class="district-icon '+n.region+'">'+({core:'◎',west:'✳',east:'◇',north:'✦'}[n.region])+'</span><span><strong>'+x(REGIONS.find(r=>r.id===n.region).name)+'</strong><small>'+x(n.name)+' · '+x(n.role)+'</small><small>'+x(j.met.includes(n.id)?'journeyCollected':'journeyUnmet')+'</small></span><span>→</span></button>').join('')+'</div><h2>'+x('journeyNotes',{n:j.notes.length})+'</h2><div class="journey-notes">'+FIELD_NOTES.map(k=>'<div class="journey-note '+(j.notes.includes(k)?'collected':'')+'"><strong>'+(j.notes.includes(k)?'✓ ':'○ ')+x(k+'Q')+'</strong>'+(j.notes.includes(k)?'<p>'+x(k+'A')+'</p>':'')+'</div>').join('')+'</div><p class="note">'+x(j.archive?'journeyArchiveComplete':'journeyArchivePending')+'</p>'+button('journeyClose','closeJourney','class="primary"')+'</section>';
}
export function npcMarkup({id,topic,j,tr,button,langButtons,step}){
 const n=npcById(id),x=(k,p)=>safe(tr(k,p));if(!n)return '';
 const response=topic?(topic==='quillArchive'&&j.archive?'quillArchiveDone':topic+'A'):id+'Greeting';
 const choices=allowedTopics(id,topic);
 return '<section class="intro-card npc-dialog" role="dialog" aria-modal="true" aria-labelledby="npc-dialog-name"><div class="journey-top">'+langButtons()+'</div><div class="npc-dialog-head">'+portraitMarkup(id,characterMood(id,topic,step))+'<div><p class="npc-region">'+x(REGIONS.find(r=>r.id===n.region).name)+'</p><h1 id="npc-dialog-name">'+x(n.name)+'</h1><p>'+x(n.role)+'</p><small>'+x('personality'+id[0].toUpperCase()+id.slice(1))+'</small></div></div><div class="npc-speech" aria-live="polite">'+x(response)+'</div>'+(topic&&j.notes.includes(topic)?'<p class="note">'+x('journeyNoteSaved')+'</p>':'')+'<div class="npc-choices">'+choices.map(k=>button(k+'Q','npcTopic:'+k,'class="dialog-option"')).join('')+'</div><div class="modal-actions">'+(topic?button('journeyReview','npcBack','class="quiet"'):'')+button('journeyClose','closeJourney','class="primary"')+'</div></section>';
}
