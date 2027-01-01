'use strict';
// Supply only a verified personal LinkedIn URL.
const linkedIn = 'https://www.linkedin.com/in/viktorrahal/';
const $ = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
if (/^https:\/\/(www\.)?linkedin\.com\/in\/[\w-]+\/?$/.test(linkedIn)) {
  $('#profile').href = linkedIn;
  $('#profile').hidden = false;
}
const art = {
 external:'M5 19 19 5M6 5h13v13', next:'M4 12h16m-7-7 7 7-7 7',prev:'M20 12H4m7 7-7-7 7-7',
 up:'M12 20V4m-7 7 7-7 7 7',down:'M12 4v16m7-7-7 7-7-7',
 menu:'M3 5h18M3 12h18M3 19h18',close:'M5 5l14 14M5 19 19 5',
 play:'M6 3.8v16.4l14-8.2Z',pause:'M6 4h3v16H6zM15 4h3v16h-3z',
 volume:'M3 9h4l5-5v16l-5-5H3zM16 9q3 3 0 6M19 6q6 6 0 12',
 quiet:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m-6 0 6-6',
 full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',shrink:'M9 3v6H3m12-6v6h6M3 15h6v6m6 0v-6h6',
 cc:'M2 4h20v16H2zM10 9H7v6h3m8-6h-3v6h3',download:'M12 3v12m5-5-5 5-5-5M4 15v6h16v-6',
 replay:'M4 4v6h6M4 10a8 8 0 1 1 1 7',
 signal:'M1 18v-1m3 1v-3m3 3v-5m3 5v-7m4 2q4-3 8 0m-6 2q2-2 4 0m-2 2h.1M26 11h11v7H26zM39 14v1M28 14.5h7',
 mountain:'M2 19 9 6l3 5 3-6 7 14h-5l-2-4-2 4H9l1-3-1-2-3 5Z',
 note:'M4 3h16v12l-6 6H4zM8 8h8M8 12h5m1 9v-6h6',calendar:'M3 5h18v16H3zM7 3v4m10-4v4M3 10h18m-14 5h2m4 0h2',
 check:'M4 13l5 5L20 6',badge:'M3 5h18v14H3zM6 15q2-4 5 0M10 10a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0M14 10h4m-4 4h4',
 layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
 offline:'M2 2l20 20M2 8q1-1 3-1m4-2q7-2 13 3M5 12q2-2 5-2m4 0 5 2M8 16q4-3 8 0m-4 4h.1',
 spark:'M12 2q0 10 10 10-10 0-10 10 0-10-10-10 10 0 10-10ZM19 2v5m-2.5-2.5h5',
 radar:'M21 12a9 9 0 1 1-9-9M17 12a5 5 0 1 1-5-5M12 12 21 3M2 12h2m8 8v2M17 5a2 2 0 1 0 4 0 2 2 0 0 0-4 0',
 company:'M2 21V5l11-3v7M1 21h10M6 8h.2M9 7h.2M6 12h.2M9 11h.2M6 16h.2M16 6h4v4m-1 6a4 4 0 1 1-8 0 4 4 0 1 1 8 0m-1 3 4 4',
 mic:'M4 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM1 11q0 7 6 7t6-7M7 18v3m-3 0h6m5-15 2 2 4-5m-6 10h7m-7 5h6',
 mail:'M3 9l9 6 9-6v12H3zM6 10V3h12v7M9 6h6M9 9h5M3 9l3-3m15 3-3-3',
 memory:'M3 11q10 16 18 0M5 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0m18 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0M7 3h10v6h-4l-3 3V9H7z',
 chart:'M2 21h20M4 17v-4h3v4m4 0V9h3v8m4 0V6h3v11M2 9l6-4 4 1 7-4'
};
const icon = name => '<svg aria-hidden="true" viewBox="0 0 '+(name==='signal'?'41':'24')+' 24" fill="'+(['mountain','play','pause'].includes(name)?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+art[name]+'"/></svg>';
all('[data-icon]').forEach(i => i.outerHTML=icon(i.dataset.icon));
const menu=$('#menu');
function menuOpen(open){
 menu.setAttribute('aria-expanded',String(open));
 menu.innerHTML=icon(open?'close':'menu');
 $('#nav').classList.toggle('open',open);
}
document.addEventListener('click',e=>menuOpen(menu.contains(e.target) && menu.getAttribute('aria-expanded')==='false'));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#nav').classList.contains('open')){menuOpen(false);menu.focus()}});
$('header').addEventListener('focusout',e=>{if(!e.currentTarget.contains(e.relatedTarget))menuOpen(false)});
function updateNav(){
 const links=all('#nav a[href^="#"]');
 const current=links.filter(a=>$(a.hash).getBoundingClientRect().top<=112).pop() || links[0];
 for(const a of links)if(a===current || (a===links[3] && innerHeight+scrollY>=document.documentElement.scrollHeight-3)){
   if(a!==links[3] && innerHeight+scrollY>=document.documentElement.scrollHeight-3)a.removeAttribute('aria-current');
   else a.setAttribute('aria-current','location');
 } else a.removeAttribute('aria-current');
}
addEventListener('scroll',updateNav,{passive:true});updateNav();

const capabilities=[
 ['radar','Event Radar','Find the right prospects.','found','Match imported lists and contacts you add against your target industries, company characteristics and roles.','Decide who is worth approaching with the time you have.','Northstar is expanding abroad. Maya leads e-commerce, making her a closer match than an events assistant.'],
 ['company','Company Brief','Understand commercial relevance.','brief','Review the company, contact role, relevant signals and a tailored opening question.','Start with the customer’s priorities instead of a generic pitch.','Ask Maya how the team manages product information when entering a new market.'],
 ['badge','Contact Exchange','Connect through digital business cards.','card','Show your digital business card or scan a QR code with a supported camera or an uploaded image. Check the details and any existing contact match before saving.','Keep the right contact linked to the right company and event.','Review Maya’s details against the existing Northstar record before adding a note.'],
 ['mic','Smart Capture','From a note to a follow-up.','summary'],
 ['mail','Instant Follow-up','Prepare personalised messages and next actions.','mailbody','Select material from your library, personalise the draft and set a reminder. You decide when to send it.','Give the customer a useful reason to continue the conversation.','Share a demonstration of the approval workflow and ask Maya whether next week would suit her.'],
 ['memory','Relationship Memory','Remember interactions across different events.','memory','See earlier conversations, outstanding tasks and opportunity context when the company appears again.','Pick up the discussion without making the customer repeat it.','In Manchester, revisit the translation bottleneck Maya described in London.'],
 ['spark','Bring Your Own AI','Use your preferred AI assistant.','prompt','Choose what to include, edit the prompt and manually copy or share it with an external assistant.','Keep control of what leaves the app and check suggestions against what you know.','Request discovery questions about approval delays without including private contact details.'],
 ['chart','Sales Insights','Make better commercial decisions.','insights','Compare events, unique contacts, follow-up progress, industries and agreed meetings. Export records as CSV.','Choose which relationships need attention and assess where to spend time next.','Count London and Manchester as two touchpoints with Northstar, without counting the same opportunity twice.']
];
const stages=[
 ['London','16 March 2027 · London Commerce Forum','Who should I speak to?','Northstar Outdoor is entering new markets. A colleague introduces the salesperson to Maya Ellis, Head of E-commerce, who oversees product content.','london','Illustration of the London Eye and the Elizabeth Tower'],
 ['Discovery','London · At the Northstar stand','What is slowing the launch?','Maya’s team translates product descriptions by hand. Each market needs approval before a product can go live. The wait is delaying launches.','conversation','Maya and the salesperson discussing the product catalogue'],
 ['Follow-up','London · Follow up on 23 March','Turn the conversation into a plan.','The salesperson captures Maya’s priorities, prepares a relevant product demo and sets a reminder for next Tuesday. A meeting is still to be agreed.','exchange','Maya and the salesperson exchanging contact details by phone'],
 ['Manchester','20 April 2027 · Manchester Retail Exchange','Five weeks later, the same customer.','Maya is at another trade fair. Relationship Memory brings back the London conversation, the requested material and the follow-up history.','manchester','Manchester’s industrial buildings and modern skyline'],
 ['Continuity','One potential opportunity · Two events','“Maya, last time we spoke, approvals were holding up your launch. Has that changed?”','A specific question opens the next conversation. The salesperson can assess what has changed before suggesting a next step.','london','Connected illustrations of London and Manchester']
];
function renew(el){
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
  el.animate([{opacity:.55,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],{duration:280,easing:'ease-out'});
}
function tabs(selector,items,id,label,paint){
 const list=$(selector);
 list.innerHTML=items.map((item,k)=>'<button role="tab" id="'+id+k+'" aria-controls="'+id+'">'+label(item,k)+'</button>').join('');
 const buttons=Array.from(list.children);
 let active=0;
 function show(k,focus=false){
  active=(k+items.length)%items.length;
  buttons.forEach((b,j)=>{
   b.tabIndex=j===active?0:-1;
   b.setAttribute('aria-selected',j===active);
   b.classList.toggle('past',j<active);
  });
  const button=buttons[active];
  $('#'+id).setAttribute('aria-labelledby',button.id);
  if(focus)button.focus({preventScroll:true});
  paint(items[active],active);
 }
 buttons.forEach((b,j)=>{b.setAttribute('aria-label',items[j][id==='story'?0:1]);b.onclick=()=>show(j)});
 list.onkeydown=e=>{
  const vertical=list.getAttribute('aria-orientation')==='vertical';
  const move={Home:0,End:items.length-1,ArrowRight:active+1,ArrowLeft:active-1,...(vertical?{ArrowDown:active+1,ArrowUp:active-1}:{})};
  if(e.key in move){e.preventDefault();show(move[e.key],true)}
 };
 show(0);return {show,step:n=>show(active+n)};
}
const select=$('#choose');
capabilities.forEach((item,k)=>select.add(new Option(item[1],k)));
const captureMotion=matchMedia('(prefers-reduced-motion: reduce)');
let captureTimers=[];
function stopCaptureDemo(){
 captureTimers.forEach(clearTimeout);
 captureTimers=[];
}
const captureSteps=[
 ['summary','Your own note','“Met Maya from Northstar Outdoor. They are expanding into Germany and struggling with manual translations. High interest. Send the product demo today and follow up next Tuesday.”'],
 ['suggest','Suggested by local rules','High interest · Translation<br>Signals: Manual translation and international expansion.'],
 ['review','Review before saving','16 March · Send the product demo<br>23 March · Follow up with Maya']
];
function captureFrame(index){
 const [image,label]=captureSteps[index];
 const screen=$('#screen');
 screen.src='assets/screenshots/'+image+'.webp';
 screen.alt='Smart Capture · '+label;
 $('.device').style.setProperty('--shift',index===2?'30%':'0%');
 all('.captureRow').forEach((button,j)=>button.setAttribute('aria-pressed',j===index));
 renew(screen);
}
function playCapture(){
 stopCaptureDemo();
 captureFrame(0);
 if(!captureMotion.matches){
  captureTimers=[setTimeout(()=>captureFrame(1),3300),setTimeout(()=>captureFrame(2),6200)];
 }
}
function captureExample(){
 $('#featureBody').innerHTML='<div class="captureTop"><h3>Smart Capture</h3><button id="replayNote">'+icon('replay')+' Replay</button></div>'+
 '<p class="record">Existing contact · <strong>Maya Ellis, Northstar Outdoor</strong></p>'+
 captureSteps.map(([,label,text],j)=>'<button class="captureRow"><strong>'+icon(['mic','note','calendar'][j])+label+'</strong>'+text+'</button>').join('')+
 '<p class="consent">Type or start dictation yourself. Support varies by browser and device. Your browser may send speech to its provider. Review suggestions before saving.</p>';
 all('.captureRow').forEach((button,j)=>button.onclick=()=>{stopCaptureDemo();captureFrame(j)});
 $('#replayNote').onclick=playCapture;
 if(captureMotion.matches)captureFrame(1);else playCapture();
}
captureMotion.addEventListener('change',stopCaptureDemo);
const features=tabs('.picker',capabilities,'feature',([symbol,title])=>icon(symbol)+title+icon('next'),([symbol,title,benefit,path,how,why,example],k)=>{
 stopCaptureDemo();
 select.value=k;
 $('#featureCount').textContent='0'+(k+1)+' / 08';
 if(symbol==='mic'){captureExample();return}
 $('.device').style.setProperty('--shift',[19,7,0,0,25,24,16,5][k]+'%');
 $('#screen').src='assets/screenshots/'+path+'.webp';$('#screen').alt=title+' view in the v1.6 prototype';
 $('#featureBody').innerHTML='<div class="kicker">'+title+'</div><h3>'+benefit+'</h3><p>'+how+'</p><p>'+why+'</p><div class="example"><strong>In practice</strong>'+example+'</div>';
 renew($('#featureBody'));renew($('#screen'));
});
select.onchange=()=>features.show(+select.value);
all('[data-step]').forEach(b=>b.onclick=()=>features.step(+b.dataset.step));
const story=tabs('.timeline',stages,'story',([title],i)=>'<span>0'+(i+1)+'</span><b>'+title+'</b>',([name,date,title,description,pic,alt],k)=>{
 $('#scene').src='assets/images/'+pic+'.webp';$('#scene').alt=alt;
 $('.scene').className='scene '+(k===4?'both':k===1||k===2?'still':'city');
 $('#storyBody').innerHTML='<div class="kicker">'+date+'</div><h3>'+title+'</h3><p>'+description+'</p>';
 $('#progress').textContent=(k+1)+' of '+stages.length;
 $('#nextStage').innerHTML=(k===4?'Restart':'Next')+icon(k===4?'replay':'next');
 $('#nextStage').setAttribute('aria-label',k===4?'Restart from London':'Next stage: '+stages[k+1][0]);
 renew($('#storyBody'));renew($('.scene'));
});
all('[data-move]').forEach(b=>b.onclick=()=>story.step(+b.dataset.move));
// Only a deliberate, single-finger horizontal gesture changes the stage.
let swipe;
const panel=$('#story');
panel.addEventListener('touchstart',e=>{
 swipe=e.touches.length===1 && !e.target.closest('button,a') ? e.touches[0] : null;
},{passive:true});
panel.addEventListener('touchmove',e=>{
 if(swipe && (e.touches.length!==1 || Math.abs(e.touches[0].clientY-swipe.clientY)>36))swipe=null;
},{passive:true});
panel.addEventListener('touchcancel',()=>{swipe=null});
panel.addEventListener('touchend',e=>{
 if(!swipe)return;
 const end=e.changedTouches[0], dx=end.clientX-swipe.clientX, dy=end.clientY-swipe.clientY;
 if(Math.abs(dx)>65 && Math.abs(dx)>2*Math.abs(dy))story.step(dx<0?1:-1);
 swipe=null;
},{passive:true});
const dialogPreview=$('#zoom');
$('.device').onclick=()=>{
 stopCaptureDemo();
 $('#zoomScreen').src=$('#screen').src;
 $('#zoomScreen').alt=$('#screen').alt;
 dialogPreview.showModal();
};
dialogPreview.onclick=e=>{if(e.target!==$('#zoomScreen'))dialogPreview.close()};
