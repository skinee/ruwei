import {STORY} from './story.js';
import {portraitMarkup} from './narrative-ui.js';
import {OBJECTS,TYPES} from './content.js';
import {drawSpecimen} from './specimen-art.js';
import {middleSlices} from './section-ui.js';
const safe=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function filmCaption(time){
 if(time<4.2)return 'filmSignal';
 if(time<8.2)return 'filmNotebook';
 if(time<11.8)return 'filmSeatbelt';
 if(time<16.2)return 'filmLaunch';
 if(time<19.3)return 'filmDiscovery';
 return 'filmArrival';
}
export function openingFilmMarkup(){
 return '<section class="opening-film" role="dialog" aria-modal="true" aria-labelledby="film-title"><header class="film-top"><h1 id="film-title"></h1><div id="film-language"></div></header><video id="opening-video" controls playsinline preload="auto" width="1440" height="810" src="./assets/opening.mp4" poster="./assets/opening-poster.webp"></video><p id="film-caption" aria-live="polite"></p><footer id="film-actions" class="comic-actions"></footer></section>';
}
function inkArt(i){
 if(i===0)return '<div class="comic-illustration signal-frame" aria-hidden="true"><div class="comic-window"><i></i><i></i><i></i></div><div class="comic-desk"></div><div class="comic-monitor"><div class="comic-scan"><i></i><i></i><i></i><b></b></div><span></span></div><div class="comic-researcher">'+portraitMarkup('guide','think')+'</div><div class="comic-alert">!</div></div>';
 if(i===1)return '<div class="comic-illustration guide-frame" aria-hidden="true"><div class="comic-speedlines"></div><div class="comic-holo"><i></i><i></i><i></i><span></span></div><div class="comic-closeup">'+portraitMarkup('guide','talk')+'</div><div class="comic-gesture"></div></div>';
 return '<div class="comic-illustration descent-frame" aria-hidden="true"><div class="comic-speedlines"></div><div class="comic-world"><i></i><i></i><i></i><i></i></div><div class="comic-pod"><i></i><b></b><span></span></div><div class="comic-thrust"></div><div class="comic-foreground"></div></div>';
}
export function comicMarkup({index,recap=false,tr,langButtons,button,primary}){
 const x=k=>safe(tr(k)),s=STORY[index]??STORY[0];
 const forward=index===STORY.length-1?(recap?'comicMeet':'comicPlayFilm'):'storyNext';
 const brief=index===0?'<aside class="mission-brief"><h2>'+x('missionQuestion')+'</h2><p>'+x('missionBrief')+'</p></aside>':'';
 return '<section class="comic-panel" role="dialog" aria-modal="true" aria-labelledby="comic-title"><header class="comic-top"><h1 id="comic-title">'+x('comicTitle')+'</h1>'+langButtons()+'</header>'+brief+'<div class="comic-strip">'+STORY.map((_,i)=>'<article class="comic-frame '+(index===i?'current':'')+'" '+(index===i?'aria-current="step"':'')+'>'+inkArt(i)+'<div class="comic-caption"><span>'+x('comic'+(i+1))+'</span></div></article>').join('')+'</div><div class="comic-dialogue"><span class="comic-tail" aria-hidden="true"></span><div><strong>'+x(s.speaker)+'</strong><p>'+x(['comicSignal','comicBrief','comicDescent'][index])+'</p></div></div><footer class="comic-actions">'+(index>0?button('comicBack','storyBack','class="quiet"'):'')+'<span class="comic-progress" aria-label="'+(index+1)+' / '+STORY.length+'">'+(index+1)+' / '+STORY.length+'</span>'+button('courseOpeningSkip','storySkip','class="quiet"')+primary(forward,'storyNext')+'</footer></section>';
}
export function loadingMarkup({tr,langButtons}){
 return '<section class="intro-card compact launch-loading" role="dialog" aria-modal="true" aria-labelledby="launch-title"><div class="intro-top">'+langButtons()+'</div><span class="launch-spinner" aria-hidden="true"></span><h1 id="launch-title" tabindex="-1">'+safe(tr('launchTitle'))+'</h1><p role="status">'+safe(tr('launchStatus'))+'</p></section>';
}
export function visitMarkup({tr,langButtons,button,primary,is3d}){
 return '<section class="intro-card npc-dialog" role="dialog" aria-modal="true" aria-labelledby="visit-title"><div class="journey-top">'+langButtons()+'</div><div class="npc-dialog-head">'+portraitMarkup('guide','talk')+'<div><h1 id="visit-title">'+safe(tr(is3d?'openingLab3d':'openingLab2d'))+'</h1></div></div><p class="npc-speech">'+safe(tr('openingSliceLine'))+'</p><div class="npc-choices">'+primary('openingLook','openingLook')+button('viewPrologue','viewPrologue','class="quiet"')+'</div></section>';
}

export function openingGapMarkup({tr,langButtons,button,primary,selected}){
 const x=k=>safe(tr(k));
 return '<section class="intro-card section-lab" role="dialog" aria-modal="true" aria-labelledby="opening-gap-title">'+langButtons()+'<h1 id="opening-gap-title" tabindex="-1">'+x('openingGapQuestion')+'</h1>'+middleSlices(tr,{missing:true,action:'openingPick',selected})+(selected?'<p role="status">'+x(selected===4?'openingGapRight':'openingGapTry')+'</p>':'')+'<div class="modal-actions">'+button('shortBack','openingGapBack','class="quiet"')+(selected===4?primary('openingLearn','openingCollect'):'')+'</div></section>';
}

export const GUIDE_EXAMPLES=['v1','g1','n1'];
export const GUIDE_PRACTICE=['g2','n2','v2'];
export const GUIDE_PAGE_COUNT=GUIDE_EXAMPLES.length+GUIDE_PRACTICE.length;

export function guideComicMarkup({page,answers,tr,button,primary,langButtons,is3d}){
 const x=(k,p)=>safe(tr(k,p));
 const practice=page>=GUIDE_EXAMPLES.length;
 const id=practice?GUIDE_PRACTICE[page-GUIDE_EXAMPLES.length]:GUIDE_EXAMPLES[page];
 const specimen=OBJECTS.find(o=>o.id===id);
 const answer=answers[id],correct=answer===specimen.type;
 const last=page===GUIDE_PAGE_COUNT-1;
 const title=practice?x('guidePractice'):x(specimen.type);
 const speech=practice?x('guideQuestion'):x(specimen.type+'Comic');
 const options=practice?'<div class="guide-options">'+TYPES.map(k=>button(k,'guideAnswer:'+k,'aria-pressed="'+(answer===k)+'"')).join('')+'</div>':'';
 const feedback=practice&&answer?'<p class="guide-feedback" role="status" tabindex="-1">'+x(correct?'guideCorrect':'guideTryAgain')+' '+x(id+'ComicClue')+'</p>':'';
 const forward=practice&&!correct?'':last?primary(is3d?'briefGuided':'briefStart2d','briefDepart'):primary(page===GUIDE_EXAMPLES.length-1?'guidePractice':'endingContinue','guideNext');
 return '<section class="comic-panel guide-comic" data-guide-page="'+page+'" role="dialog" aria-modal="true" aria-labelledby="guide-comic-title"><header class="comic-top"><div><p>'+x('guideComicTitle')+'</p><h1 id="guide-comic-title" tabindex="-1">'+title+'</h1></div>'+langButtons()+'</header><div class="guide-panel"><div class="guide-character" aria-hidden="true">'+portraitMarkup('guide',correct?'pleased':practice?'think':'talk')+'</div><figure><canvas width="600" height="260" data-guide-model="'+id+'" role="img" aria-label="'+x(id+'ComicClue')+'"></canvas><figcaption>'+id.toUpperCase()+'</figcaption></figure></div><div class="comic-dialogue"><strong>'+x('npcGuide')+'</strong><p>'+speech+'</p></div>'+options+feedback+'<footer class="comic-actions">'+(page>0?button('comicBack','guideBack','class="quiet"'):'')+'<span class="comic-progress">'+x('endingPage',{n:page+1,total:GUIDE_PAGE_COUNT})+'</span>'+forward+'</footer></section>';
}

export function drawGuideComic(root){
 for(const canvas of root.querySelectorAll('[data-guide-model]')){
   const specimen=OBJECTS.find(o=>o.id===canvas.dataset.guideModel);
   drawSpecimen(canvas,specimen,'#327c79');
 }
}
