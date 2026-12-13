// Run against the built page using a deterministic WebGL and DOM shim. This is not a GPU test.
const fs = require('fs'),vm=require('vm');
let noOp=()=>{},params=0,memo=new Map,actions={};
function el(){return {style:{},addEventListener:(name,fn)=>actions[name]=fn,classList:{toggle:noOp,remove:noOp},setAttribute:noOp,querySelector:()=>({}),getContext:()=>gl,append:noOp,remove:noOp,click:noOp,setPointerCapture:noOp}}
const document={createElement:()=>el(),body:el(),getElementById:k=>(memo.has(k)||memo.set(k,el()),memo.get(k))};
const counts=[];
const gl=new Proxy({createTexture:()=>({}),createFramebuffer:()=>({}),getProgramParameter:(p,n)=>n==='ACTIVE_UNIFORMS'?0:true,getShaderParameter:()=>true,checkFramebufferStatus:()=>1,FRAMEBUFFER_COMPLETE:1,
bufferData:(t,d,s)=>{if(typeof d==='number')return; if(d.some(n=>!isFinite(n)))throw Error('Nonfinite numbers in vertices: '+d.filter(n=>!isFinite(n)).length+' of '+d.length);counts.push(d.length)},bufferSubData:(t,d,a,off,count)=>{if(a.some(n=>!isFinite(n)))throw Error('Invalid instance');}},{get:(o,k)=>k in o?o[k]:k.toUpperCase()===k?k:noOp});
const ctx={document,window:{},console,performance,requestAnimationFrame:noOp,addEventListener:noOp,innerWidth:1920,innerHeight:1080,setTimeout,clearTimeout};
let src=fs.readFileSync('dist/index.html','utf8').split('<script>')[1].split('</script>')[0];
let raf,now=1000,passed=0,tbl=new Map,screens=0,blits=0,tid=0,fbo=new Set,tex=new Set;
ctx.requestAnimationFrame=f=>{raf=f};ctx.addEventListener=(n,f)=>actions[n]=f;
gl.createFramebuffer=()=>{let t=++tid;fbo.add(t);return t};
gl.createTexture=()=>{let t=++tid;tex.add(t);return t};
gl.deleteFramebuffer=h=>{if(!fbo.delete(h))throw Error('double framebuffer release')};gl.deleteTexture=h=>{if(!tex.delete(h))throw Error('double texture release')};
gl.bindFramebuffer=(k,id)=>{if(id&&!fbo.has(id))throw Error('stale fbo')};gl.bindTexture=(k,id)=>{if(id&&!tex.has(id))throw Error('stale texture')};
gl.drawArrays=(m,s,n)=>{if(n===3)screens++};gl.blitFramebuffer=()=>blits++;
gl.readPixels=(a,b,w,h,f,o,out)=>{out[0]=128;out[1]=0;out[2]=0;out[3]=255};
ctx.window.localStorage={getItem:k=>tbl.get(k)??null,setItem:(k,v)=>tbl.set(k,v)};
function load(){vm.runInNewContext(src,ctx);return ctx.window.__campus}
let api=load(),s=api.state(),check=(x,n)=>{if(!x)throw Error(n);passed++;console.log('PASS',n)},click=k=>memo.get(k).onclick(),slider=v=>memo.get('tilt').oninput({target:{value:v}});
const press=(k,tag='CANVAS')=>{let caught=false;actions.keydown({key:k,target:{tagName:tag},preventDefault(){caught=true}});return caught};
function pump(t,fps=10){for(let i=0;i<Math.ceil(t*fps);i++)raf((now+=1000/fps));return api.state()}
function ev(name,id,x,y){actions[name]({button:0,pointerId:id,clientX:x,clientY:y,type:name,preventDefault(){}})}
check(s.quality==='standard'&&s.resolution.join()==='1920,1080'&&s.tilt===35,'1080p fixed + 35% tilt');
let initial=s.tramZ;s=pump(3.4,5);check(initial!==s.tramZ&&s.time<=5*3.4/15+.0002&&s.resolution[0]===1920,'tram, 4-step cap + fixed display with slow RAF');
ev('pointerdown',1,100,500);ev('pointermove',1,255,576);ev('pointerup',1,255,576);
s=pump(.7);check(s.camera.az>35&&s.camera.el>39,'orbit');
ev('pointerdown',1,300,500);ev('pointerdown',2,450,500);ev('pointermove',2,630,500);ev('pointerup',2,630,500);ev('pointerup',1,300,500);s=pump(.6);check(s.camera.width<27,'pinch');
actions.wheel({deltaY:-140,deltaMode:0,preventDefault(){}});s=pump(.6);check(s.camera.width<21,'wheel');
ev('dblclick',1,506,512);s=pump(1.1);check(s.camera.width<11,'double-tap zoom');
click('pause');s=pump(.2);let t=s.time,sc=screens,bl=blits;
slider(0);check(api.state().time===t&&blits===bl+1&&screens===sc,'zero bypasses tilt while paused');
slider(100);check(api.state().tilt===100&&screens===sc+1,'100% tilt only rerenders one pass');
slider(35);check(memo.get('tiltValue').textContent==='35%'&&tbl.get('unsw-kensington.tilt.v1')==='35','tilt label and persistence');
check(!press('Home','INPUT')&&!press('ArrowLeft','INPUT')&&!press('End','INPUT'),'range keyboard keys');
for(let i=0;i<api.landmarks.length;i++){
 memo.get('places').onchange({target:{value:i,blur(){}}});s=pump(1.4);let q=api.landmarks[i][1];
 check(api.state().time===t&&Math.abs(s.camera.width-q.width)<.01&&Math.hypot(...s.camera.target.map((v,j)=>q.target[j]-v))<.02,'paused landmark: '+api.landmarks[i][0])
}
click('night');s=pump(2.55);check(s.night===1&&s.time===t,'paused twilight');
click('startnight');s=pump(2.75);check(s.night===0,'daylight');
click('hide');check(api.state().hidden,'hide');click('return');check(!api.state().hidden,'show');
click('watchBirds');s=pump(1.35);
check(s.birdwatch && s.species.length===3 && !memo.get('fieldGuide').hidden,'bird viewpoint and species guide');
click('home');s=pump(1.41);
check(!s.birdwatch && memo.get('fieldGuide').hidden,'return to campus from lawn');check(s.camera.width===50&&s.camera.az===25,'home');
for(let [w,h] of [[1920,1080],[1363,936],[393,852],[320,667],[852,393]]){
 ctx.innerWidth=w;ctx.innerHeight=h;actions.resize();pump(.3);
 check(Object.values(api.positions).map(p=>api.project(p)).every(([x,y])=>x>=0&&y>=0&&x<w&&y<h),'landmarks inside viewport '+w+'x'+h)
}
let f0=fbo.size,t0=tex.size;for(let k=0;k<5;k++)for(let q of ['lite','high','auto','standard']){s=api.quality(q);if(s.resolution[0]!==({lite:1280,standard:1920,high:2560,auto:1920})[q])throw Error('tier')}
check(fbo.size===f0&&tex.size===t0,'20 quality switches, no target growth or stale handles');
api.setView({paused:true,night:0,az:25,width:50,el:32,target:[0,1.4,0],time:2.5});click('graduate');s=api.advance(1.86);
check(s.graduation>.976&&s.confetti===1&&s.particles>74&&s.camera.width===12.25,'graduation toss');
s=api.advance(2.2);check(s.graduation===0,'hats return');
api.trigger(api.positions.scientia);s=api.advance(1.87);check(s.graduation>.97&&s.confetti===1,'tap on stairs');
s=api.seekTour(39.5);check(s.graduation>.99&&s.night>.89,'graduation on tour');
s=api.seekTour(46);check(s.night===1&&s.camera.width===50&&s.tour===-1,'night finale');
click('tour');s=pump(21.25,4);check(s.tour===21&&s.camera.az===129,'4 Hz navigation / tour wall-time');
click('pause');s=pump(2,4);check(s.tour===21,'pause holds tour at 21 s');
click('pause');s=pump(25.25,4);check(s.tour<0&&s.night===1&&s.camera.width===50,'46s tour despite 4Hz');
console.log('TOTAL',passed,'cases',screens,'screen draws',blits,'blits; live',fbo.size,'FBOs',tex.size,'textures')
