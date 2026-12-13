function free(){if(tourTime>=0)tourTime=-1;fly=null;wanted={...camera};desiredLight=twilight;dirty=true}
function tweenTo(view,duration=.975){
 free();fly={from:camera,to:view,at:0,duration};wanted=view;dirty=true
}
function viewMix(a,b,t){
 return {az:mix(a.az,b.az,t),el:mix(a.el,b.el,t),target:vlerp(a.target,b.target,t),width:mix(a.width,b.width,t)}
}
const key=(az,el,width,x,y,z)=>({az,el,width,target:[x,y,z]});
const landmarks=[
 ['全景',defaultView],
 ['L3 轻轨 · Anzac Parade',key(34,29,13.6,-15.648,1.109,-.344)],
 ['圆形会馆 · Roundhouse',key(69,23,8.77,-14.603,1.083,-3.561)],
 ['运动场 · Village Green',key(-41,54,15.7,-9.06,.588,4.516)],
 ['中庭钟楼 · Quadrangle',key(24,34,13.32,-.964,2.221,-3.534)],
 ['计算机学院 · K17',key(-13,25,11.1,3.142,1.997,5.987)],
 ['主图书馆 · F21',key(39,22,17,11.323,4.784,-2.616)],
 ['毕业台阶 · Scientia',key(82,29,12.25,5.956,2.558,.023)],
 ['林荫大道 · University Mall',key(56,24,20.1,-7.497,1.311,.114)],
 ['草地观鸟 · Village Green',key(birdBearing,26,1.73,...birdLens)]
];
const tourKeys=[
 [0,defaultView,'肯辛顿校区'],[4.6,key(28,34,47,-1,1.75,0),'肯辛顿校区'],
 [7.35,landmarks[1][1],landmarks[1][0]],[10.6,key(55,26,9.937,-14.083,1.198,-3.509),landmarks[2][0]],
 [13.764,landmarks[3][1],landmarks[3][0]],[16.93,landmarks[8][1],landmarks[8][0]],
 [21,key(129,35,20.78,-1.416,1.819,-3.443),landmarks[4][0]],
 [24.7,key(171,37,35.43,1.841,1.913,.032),'工程学院'],
 [28.3,key(318,32,13.56,3.39,2.167,5.709),landmarks[5][0]],
 [30.35,key(343,28,11.72,3.15,2.049,5.833),landmarks[5][0]],
 [33.872,key(390,25,18.167,11.584,4.358,-2.877),landmarks[6][0]],
 [36.51,key(407,28,16.828,10.96,4.34,-2.854),landmarks[6][0]],
 [38.641,key(442,27,14.831,5.93,2.829,.032),'毕业礼 · 抛帽'],
 [41,key(434,28,14.193,5.718,2.577,.078),'毕业礼 · 抛帽'],
 [46,key(385,32,50,0,1.4,0),'夜幕下的校园']
];


function guideAt(t){
 let i=1;while(i<tourKeys.length-1&&tourKeys[i][0]<t)i++;
 let [a,p]=tourKeys[i-1],[b,q,label]=tourKeys[i];
 camera=viewMix(p,q,fade(a,b,t));wanted={...camera};tip=label;
 twilight=desiredLight=fade(3.63,44,t)
}
function animateCamera(q){
 if(fly){
  fly.at+=q;let t=clamp(fly.at/fly.duration);
  camera=viewMix(fly.from,fly.to,ease(t));
  if(fly.at>=fly.duration)fly=null
 }
 else camera=viewMix(camera,wanted,1-Math.exp(-q*10.64));
 twilight=mix(twilight,desiredLight,1-Math.exp(-q*3.13));
 if(abs(twilight-desiredLight)<.00085)twilight=desiredLight
}
// Camera and tour follow wall time; physics can shed backlog without slowing navigation.
function present(q,live=false){
 if(tourTime>=0){
  let last=tourTime;tourTime+=q;guideAt(Math.min(46,tourTime));
  if(last<37.43&&tourTime>=37.43){swing=clock;fireTick=0}
  if(live&&tourTime>=37.43)swing=clock-(tourTime-37.43);
  if(tourTime>=46){tourTime=-1;tip=''}
 }else animateCamera(q)
}
function simulate(replay=true){
 clock+=dt;simTick++;pulse[3]+=dt;
 if(replay)present(dt);
 updateBirds();updatePool()
}
function initState(){
 invalidateCache();seedSim=0x1849b;clock=0;cursor=simTick=0;pulse=[0,0,0,100];swing=-100;fireTick=-1;
 glowFX=[0,0,0,0];birdsStart();for(let p of pool)p.live=false
}
function stepSeconds(seconds){
 const steps=Math.max(0,Math.round(seconds*60));
 for(let i=0;i<steps;i++)simulate()
}


// Input goes through the actual 24-bit scene depth at the pointer, including in portrait.
const controls=new Map;let moved=false,startAt=null,lastTap=[-1000,0,0],pinch=0,pointerWait=0,tipUntil=0,reactUntil=0;
let pressRelease=0,lastDouble=-1e6;
function showTip(text,ms=2400){
 tip=text;tipUntil=performance.now()+ms;dirty=true
}
function setHidden(h){
 hidden=h;$('ui').classList.toggle('gone',hidden);$('return').classList.toggle('show',hidden);
 if(h){clearTimeout(pointerWait);pointerWait=setTimeout(()=>$('return').classList.remove('show'),2100)}
}
function setStopped(v){
 if(paused!==v){resetRate();timestamp=0}
 paused=v;$('pause').setAttribute('aria-label',paused?'继续':'暂停');$('pause').innerHTML=paused?'<svg viewBox="0 0 24 24"><path d="M6 4v16l13-8Z" fill="currentColor"/></svg>':'<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14" stroke-width="3"/></svg>';dirty=true
}
function goHome(){
 const light=desiredLight;
 tweenTo({...defaultView,az:defaultView.az+360*Math.round((camera.az-defaultView.az)/360)},1.164);
 desiredLight=light;tip=''
}
function campusView(i){
 const dest=landmarks[i]?.[1];if(!dest)return;
 const light=desiredLight;
 tweenTo({...dest,az:dest.az+360*Math.round((camera.az-dest.az)/360)},1.137);
 desiredLight=light;showTip(i===9?'':landmarks[i][0],3641)
}
function graduate(){
 setStopped(false);campusView(7);swing=clock;fireTick=0;
 showTip('毕业快乐 · Scientia',3936)
}
$('places').innerHTML='<option value="" disabled selected>选择地标</option>'+landmarks.map((o,i)=>'<option value="'+i+'">'+o[0]+'</option>').join('');
$('places').onchange=e=>{campusView(+e.target.value);e.target.value='';e.target.blur()};
$('watchBirds').onclick=()=>campusView(9);
function atBirds(){return camera.width<3.65&&Math.hypot(...sub(camera.target,birdLens))<.82}
function setTour(){
 if(tourTime>=0){free();showTip('自由游览',1370);return}
 initState();fly=null;tourTime=0;guideAt(0);setStopped(false)
}
function updateHUD(){
 const birdView=atBirds();$('fieldGuide').hidden=!birdView;$('watchBirds').setAttribute('aria-pressed',String(birdView));
 $('guide').style.display=birdView?'none':'';

 $('degree').textContent=Math.round((camera.az%360+360)%360)%360+'°';
 $('dial').style.transform='rotate('+(-camera.az)+'deg)';
 $('dusk').value=Math.round(twilight*1000);document.body.classList.toggle('dark',twilight>.682);
 $('graduate').classList.toggle('on',opening>.006);$('tour').querySelector('span').textContent=tourTime<0?'自动导览':'退出 '+Math.min(46,Math.floor(tourTime))+'s';
 $('cue').textContent=tip;$('cue').style.display=tip&&(tourTime>=0||performance.now()<tipUntil)?'block':'none';
 if(clock>9.7)$('guide').style.opacity='0'
}
function pointAt(x,y){
 let p=pick(x,y);if(!p)return;
 free();trigger(p);if(paused)render()
}
function approach(x,y){
 let p=pick(x,y);if(!p)return;
 let az=camera.az,el=camera.el;widthCheck();
 tweenTo({az,el,width:Math.max(atBirds()?.857:7.1,camera.width*.485),target:p},.869);
 function widthCheck(){if(camera.width<11&&el<24)el=24}
}
function zoom(f){
 if(tourTime>=0||fly)free();
 wanted={...wanted,width:clamp(wanted.width*f,Math.hypot(...sub(camera.target,birdLens))<.82?.857:7.1,76)};dirty=true
}
canvas.addEventListener('pointerdown',e=>{
 if(e.button!==0)return;free();canvas.setPointerCapture(e.pointerId);
 controls.set(e.pointerId,[e.clientX,e.clientY]);
 if(controls.size===1){moved=false;dragging=true;startAt=[e.clientX,e.clientY]}
 if(controls.size===2){let [a,b]=Array.from(controls.values());pinch=Math.hypot(a[0]-b[0],a[1]-b[1]);moved=true}
});
canvas.addEventListener('pointermove',e=>{
 if(hidden){$('return').classList.add('show');clearTimeout(pointerWait);pointerWait=setTimeout(()=>$('return').classList.remove('show'),1700)}
 if(!controls.has(e.pointerId))return;
 let [x,y]=controls.get(e.pointerId);controls.set(e.pointerId,[e.clientX,e.clientY]);
 if(controls.size===2){
  let [a,b]=Array.from(controls.values()),next=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch>3&&next>3)zoom(pinch/next);pinch=next;return
 }
 if(!startAt)return;
 if(Math.hypot(e.clientX-startAt[0],e.clientY-startAt[1])>4)moved=true;
 if(moved){
  wanted={...wanted,az:wanted.az+(e.clientX-x)*200/Math.max(492,innerWidth),el:clamp(wanted.el+(e.clientY-y)*.184,11,73)};
  dirty=true
 }
});
function release(e){
 if(!controls.has(e.pointerId))return;
 controls.delete(e.pointerId);
 if(!controls.size){
  dragging=false;startAt=null;
  if(!moved&&e.type==='pointerup'){
   let t=performance.now(),x=e.clientX,y=e.clientY;
   if(t-lastTap[0]<339&&Math.hypot(lastTap[1]-x,lastTap[2]-y)<27){approach(x,y);lastDouble=t;lastTap=[-1e5,0,0]}
   else{pointAt(x,y);lastTap=[t,x,y]}
  }
 }
}
for(let evt of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(evt,release);
canvas.addEventListener('dblclick',e=>{e.preventDefault();if(performance.now()-lastDouble>350)approach(e.clientX,e.clientY)});
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY*(e.deltaMode===1?.03:.00139),-.41,.41)))},{passive:false});
$('quality').onchange=e=>{quality(e.target.value);e.target.blur()};
$('pause').onclick=()=>setStopped(!paused);
$('tour').onclick=setTour;$('home').onclick=goHome;
$('tilt').oninput=e=>{
 setTilt(e.target.value,true);
 if(dirty)render();else finishPixels()
};
$('graduate').onclick=graduate;$('hide').onclick=()=>setHidden(true);$('return').onclick=()=>setHidden(false);
// Light changes do not interrupt free-navigation camera moves.
function lightTo(value,instant=false){
 if(tourTime>=0)free();
 desiredLight=value;if(instant)twilight=value;dirty=true
}
$('night').onclick=()=>{lightTo(1)};
$('startnight').onclick=()=>lightTo(0);
$('dusk').oninput=e=>lightTo(Number(e.target.value)/1000,true);
function save(){
 render();let snapshot=canvas;
 if(rotated){
  snapshot=document.createElement('canvas');snapshot.width=canvas.height;snapshot.height=canvas.width;
  let cx=snapshot.getContext('2d');cx.translate(0,canvas.width);cx.rotate(-PI/2);cx.drawImage(canvas,0,0)
 }
 snapshot.toBlob(blob=>{
  if(!blob){showTip('无法保存，请使用浏览器截图');return}
  let url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='UNSW-Kensington-'+String(Math.round(clock*60)).padStart(4,'0')+'.png';
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),20000)
 },'image/png')
}
$('save').onclick=save;
addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey||e.repeat||e.target.tagName==='SELECT')return;
 const k=e.key.toLowerCase();
 if(k===' '&&e.target.tagName==='BUTTON')return;
 const route={' ':()=>setStopped(!paused),h:()=>setHidden(!hidden),t:setTour,s:save,r:goHome,b:graduate,g:()=>campusView(9),n:()=>$(twilight>.49?'startnight':'night').click(),escape:()=>{setHidden(false);if(tourTime>=0)free()},'+':()=>zoom(.769),'-':()=>zoom(1.31),f:graduate};
 if(route[k]){e.preventDefault();route[k]()}
});
addEventListener('resize',size);
// Measure presented frames separately from RAF callbacks: a 30 fps cap cannot prove headroom.
// Auto never starts at High. Two slow windows step down; only sustained spare callbacks
// permit one recovery trial, so a borderline device cannot continually reallocate targets.
function sampleRate(elapsed,drew){
 if(!elapsed||paused||document.hidden)return;
 windowRaf++;windowMs+=elapsed*1000;if(drew)windowFrames++;
 if(windowMs<1000)return;
 fps=Math.round(windowFrames*10000/windowMs)/10;
 let callbacks=windowRaf*1000/windowMs;
 windowMs=windowRaf=windowFrames=0;
 if(!qualityLock&&!lite){if(fps<30)fast=true;else if(fps>=39)fast=false}
 if(mode!=='auto'||qualityLock)return;
 if(!lite){
  slowWindows=fps<29?slowWindows+1:0;
  if(slowWindows>=2){autoDrops++;changeTier('lite')}
 }else if(!constrained&&autoDrops<2){
  headroom=callbacks>=50&&fps>=28?headroom+1:0;
  if(headroom>=15)changeTier('standard')
 }
}
addEventListener('visibilitychange',()=>{timestamp=0;resetRate()});
function loop(now){
 const elapsed=timestamp?Math.max(0,(now-timestamp)/1000):0;timestamp=now;
 if(!paused){
  phase=Math.min(phase+elapsed,dt*4);
  let count=0;while(phase>=dt&&count<4){simulate(false);phase-=dt;count++}
  if(elapsed>0)present(Math.min(1.25,elapsed),true);
  if(count>0)dirty=true;
 }else if(tourTime<0&&(fly||abs(twilight-desiredLight)>.0008||abs(camera.az-wanted.az)+abs(camera.el-wanted.el)+abs(camera.width-wanted.width)>.0008)){
  animateCamera(Math.min(1.25,elapsed));dirty=true
 }
 const drew=dirty&&(!lite||paused||now+1>=updateAt);
 const previous=tier;sampleRate(elapsed,drew);
 if(drew||previous!==tier){
  render();
  if(lite){
   const period=1000/30;
   updateAt=updateAt&&now-updateAt<period?updateAt+period:now+period
  }
 }else if(tourTime<0&&now>tipUntil)$('cue').style.display='none';
 requestAnimationFrame(loop)
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();setStopped(true);showTip('图形上下文暂不可用，恢复后会重新载入',4200)});
canvas.addEventListener('webglcontextrestored',()=>location.reload());
function state(){return {camera:{...camera,target:camera.target.slice()},night:twilight,time:clock,paused,tramZ,tilt:tiltLevel,hidden,tour:tourTime,graduation:opening,pulse:pulse.slice(),confetti:fireTick,rendered:frame,quality:mode,tier,fps,gbuffer:[W,H],pixel:[PW,PH],resolution:[PW*4,PH*4],raySteps:raySteps(),shadowMaps:[staticMap.w,liveMap.w],aoSamples:lite?4:12,bloomLayers:bloomB?2:1,shadowFrames,targetCount:framebuffers.length,lights:lights.length,portrait:rotated,particles:pool.reduce((n,s)=>n+Number(s.live),0),boids:birds.length,birdwatch:atBirds(),species:groundFlock.map(b=>b.en)}}
function setView(o={}){
 if(o.quality!==undefined)chooseQuality(o.quality);
 if(o.tilt!==undefined)setTilt(o.tilt);
 free();if(o.paused!==undefined)setStopped(o.paused);
 camera={az:o.az??camera.az,el:clamp(o.el??camera.el,11,73),width:clamp(o.width??camera.width,.857,83),target:(o.target||camera.target).slice()};
 wanted={...camera};twilight=desiredLight=clamp(o.night??twilight);
 if(o.time!==undefined){initState();stepSeconds(o.time)}
 if(o.hidden!==undefined)setHidden(o.hidden);if(o.low!==undefined){qualityLock=true;fast=lite||!!o.low}
 phase=0;render();return state()
}
function seekTour(t){initState();fly=null;tourTime=0;guideAt(0);setStopped(true);stepSeconds(clamp(t,0,46));if(t>=46){guideAt(46);tourTime=-1;tip=''}render();return state()}
window.__campus=Object.freeze({setView,state,quality,render,project,pick,seekTour,advance(seconds){stepSeconds(seconds);render();return state()},trigger(p){trigger(p);render()},positions:{scientia:[5.75,2.78,0],library:[11.463,4.77,-2.816],quad:[-2.484,3.68,-2.016],roundhouse:[-14.296,1.199,-3.534],cse:[3.104,1.973,5.928],mall:[-7.113,1.15,0],green:[vx,L+.082,vz],birds:birdLens,tram:[-17.622,.757,.018]},landmarks,programs,framebuffers});
chooseQuality(mode);initState();size();render();$('loading').hidden=true;requestAnimationFrame(loop);
}catch(e){fail(e.stack||e)}
})();
