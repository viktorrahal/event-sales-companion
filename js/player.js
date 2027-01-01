'use strict';
const v=$('#video'), player=$('#player'), controls=$('.controls'), scrub=$('#position');
const minutes=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
function control(id,name,symbol){
 const button=$(id);
 button.setAttribute('aria-label',name);button.title=name;button.innerHTML=icon(symbol);
}
function seek(time){v.currentTime=Math.max(0,Math.min(v.duration||175,time))}
function playAt(time){
 if(!v.getAttribute('src'))v.src='assets/video/overview.mp4';
 $('#filmStatus').textContent='';
 $('#finished').hidden=true;$('#start').hidden=true;controls.hidden=false;
 if(time!==undefined)seek(time);
 v.play().catch(e=>{if(e.name!=='AbortError')$('#filmStatus').textContent='Playback paused. Press Play to try again.'});
}
function toggle(){if(v.paused)playAt(v.ended?0:undefined);else v.pause()}
function fullscreen(){
 if(document.fullscreenElement)return document.exitFullscreen();
 if(player.requestFullscreen)return player.requestFullscreen().catch(()=>v.webkitEnterFullscreen?.());
 v.webkitEnterFullscreen?.();
}
$('#expand').onclick=fullscreen;
document.addEventListener('fullscreenchange',()=>control('#expand',document.fullscreenElement?'Exit fullscreen':'Enter fullscreen',document.fullscreenElement?'shrink':'full'));
all('[data-time]').forEach(a=>a.addEventListener('click',()=>{
 playAt(Number(a.dataset.time));
 if(a.closest('#chapters') && player.getBoundingClientRect().top<$('header').offsetHeight)
   player.scrollIntoView({block:'center'});
 if(a.closest('#finished'))v.focus({preventScroll:true});
}));
$('#start').onclick=()=>{playAt(0);v.focus({preventScroll:true})};
$('#toggle').onclick=toggle;
v.onclick=toggle;
v.onplay=()=>control('#toggle','Pause','pause');
v.onpause=()=>control('#toggle','Play','play');
v.onended=()=>{
 controls.hidden=true;$('#finished').hidden=false;
 if(player.contains(document.activeElement))$('#finished button').focus({preventScroll:true});
};
$('#finished a').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen()};
v.ontimeupdate=()=>{
 scrub.value=v.currentTime;
 scrub.style.setProperty('--pos',(v.currentTime/175*100)+'%');
 $('#clock').textContent=minutes(v.currentTime)+' / 2:55';
 scrub.setAttribute('aria-valuetext',$('#clock').textContent);
};
scrub.oninput=()=>seek(+scrub.value);
$('#mute').onclick=()=>{if(!v.volume){v.volume=.7;v.muted=false}else v.muted=!v.muted};
$('#volume').oninput=e=>{v.volume=+e.target.value;v.muted=!v.volume};
v.onvolumechange=()=>{
 const off=v.muted||!v.volume;
 control('#mute',off?'Unmute':'Mute',off?'quiet':'volume');
 $('#volume').value=off?0:v.volume;
};
player.onkeydown=e=>{
 if(e.target.closest('button,input,a')||e.ctrlKey||e.altKey||e.metaKey)return;
 const actions={' ':toggle,Enter:toggle,ArrowLeft:()=>seek(v.currentTime-5),ArrowRight:()=>seek(v.currentTime+5),m:()=>$('#mute').click(),f:fullscreen};
 const act=actions[e.key.toLowerCase()];if(act){e.preventDefault();act()}
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)v.pause()});
new IntersectionObserver(([entry])=>{if(!entry.isIntersecting&&!document.fullscreenElement&&!v.webkitDisplayingFullscreen)v.pause()}).observe(player);
