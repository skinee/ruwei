import {focusedAuditTrials} from './learning.js';
import {style} from './style-tokens.js';

export const REVIEW_ACTIONS=['keep','correct','uncertain'];
export const FOLLOWUP_TOOLS=['slices','labels','model'];
export const FOLLOWUP_ANSWERS=['shifted','broken'];

export function humanReviewCases(choice){
  const {reviewItem,cutoffs}=focusedAuditTrials(choice);
  const items=cutoffs[0].slices.flatMap(slice=>slice.items);
  return [
    {...reviewItem,action:'keep',art:'radial',clue:'reviewRadial',hint:'reviewRadialHint'},
    {...items.find(item=>item.id==='test2-2'),action:'correct',art:'irregular',clue:'reviewIrregular',hint:'reviewIrregularHint'},
    {...items.find(item=>item.id==='test3-4'),action:'uncertain',art:'partial',clue:'reviewPartial',hint:'reviewPartialHint'}
  ];
}

export function humanReviewComplete(course,choice){
  return humanReviewCases(choice).every(sample=>course.humanReviews?.[sample.id]?.complete);
}

export function activeHumanReviewCard(course,cases){
  const index=cases.findIndex(sample=>!course.humanReviews?.[sample.id]?.complete);
  return 'humanReview'+(index<0?cases.length-1:index);
}

export function followupMarkup(data,{tr,button,primary,langButtons}){
  const x=(key,params)=>String(tr(key,params)).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const {tool,aligned,answer,complete}=data.followup??{};
  const tools=FOLLOWUP_TOOLS.map(id=>button('followupTool_'+id,'followupTool:'+id,'class="kind" aria-pressed="'+(tool===id)+'"')).join('');
  let evidence='';
  if(tool==='labels')evidence='<p>'+x('followupLabelClue')+'</p>';
  if(tool==='model'){
    const sample=focusedAuditTrials('rescan').after.slices[0].items[0];
    evidence='<p>'+x('followupModelClue',{label:tr(sample.prediction),score:sample.confidence})+'</p><p>'+x('followupModelLimit')+'</p>';
  }
  const view='<canvas class="review-picture followup-picture" width="320" height="160" data-followup-slice="'+(aligned?'aligned':'offset')+'" role="img" aria-label="'+x(aligned?'followupAlignedAlt':'followupOffsetAlt')+'"></canvas>';
  const align=tool==='slices'&&!complete?button(aligned?'followupSeeOffset':'followupAlign','followupAlign','class="kind"'):'';
  const choices=tool==='slices'&&aligned&&!complete?'<div class="tile-grid">'+FOLLOWUP_ANSWERS.map(id=>button('followupAnswer_'+id,'followupAnswer:'+id,'class="kind" aria-pressed="'+(answer===id)+'"')).join('')+'</div>':'';
  const status=complete?x('followupSolved'):answer&&aligned&&tool==='slices'?x('followupTry'):'';
  return '<section class="intro-card followup-lab" role="dialog" aria-modal="true" aria-labelledby="followup-title">'+langButtons()+'<h1 id="followup-title">'+x('followupQuestion')+'</h1>'+view+'<div class="tile-grid followup-tools">'+tools+'</div>'+evidence+align+choices+(status?'<p role="status">'+status+'</p>':'')+'<div class="modal-actions">'+(complete?primary('returnExplore','closeFollowup'):button('returnExplore','closeFollowup','class="quiet"'))+'</div></section>';
}

const C=style.colors;
function stroke(ctx,points,color,width){
  ctx.beginPath();
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.strokeStyle=color;
  ctx.lineWidth=width;
  ctx.stroke();
}

function drawReviewSample(canvas,art){
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.lineCap='round';
  ctx.lineJoin='round';
  if(art==='partial'){
    stroke(ctx,[[98,142],[136,115],[172,108],[204,79],[236,72]],C.amethyst,12);
    stroke(ctx,[[173,108],[202,124],[219,139]],C.amethyst,5);
    return;
  }
  const radial=art==='radial';
  const branches=radial?[[68,77],[90,38],[139,29],[192,31],[229,56],[241,104],[205,135],[117,138],[75,116]]
    :[[89,54],[134,28],[190,45],[226,89],[205,129],[104,127]];
  branches.forEach(([x,y],index)=>{
    const bend=index%2?8:-8;
    stroke(ctx,[[157,84],[(x+157)/2+bend,(y+84)/2],[x,y]],C.amethyst,7);
    stroke(ctx,[[x,y],[x+(x<157?-10:10),y-7]],C.amethyst,3);
  });
  ctx.beginPath();
  ctx.ellipse(157,84,radial?25:30,radial?21:17,radial?0:-.34,0,2*Math.PI);
  ctx.fillStyle=C.amethyst;
  ctx.fill();
}

function drawFollowupSlice(canvas,aligned){
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  ctx.clearRect(0,0,canvas.width,canvas.height);
  const left=[[24,104],[75,96],[115,75],[160,70]];
  const shift=aligned?0:36;
  const right=[[160,70+shift],[210,71+shift],[255,61+shift],[296,45+shift]];
  ctx.fillStyle=C.panel;
  ctx.fillRect(160,0,160,160);
  for(const path of [left,right]){
    stroke(ctx,path,C.coral,22);
    stroke(ctx,path,C.lumen,9);
  }
  stroke(ctx,[[160,12],[160,148]],C.label,1);
}

export function drawReviewPanels(root){
  for(const canvas of root.querySelectorAll('[data-review-specimen]'))drawReviewSample(canvas,canvas.dataset.reviewSpecimen);
  for(const canvas of root.querySelectorAll('[data-followup-slice]'))drawFollowupSlice(canvas,canvas.dataset.followupSlice==='aligned');
}
