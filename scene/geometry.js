
"use strict";
(function(){
const $=id=>document.getElementById(id), canvas=$('scene');
function fail(e){$('loading').hidden=true;$('err').style.display='block';$('err').textContent='此景观需要 WebGL 2，请开启浏览器硬件加速。\n\n'+e;console.error(e)}
try{
const gl=canvas.getContext('webgl2',{depth:false,alpha:false,antialias:false,stencil:false,premultipliedAlpha:false,preserveDrawingBuffer:true});
if(!gl)throw Error('WebGL 2 not available');
const PI=Math.PI,TAU=PI*2,D=PI/180,C=Math.cos,S=Math.sin,abs=Math.abs,sqrt=Math.sqrt;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t;
function ease(x){x=clamp(x);return x*x*(3-2*x)}
const fade=(a,b,t)=>ease((t-a)/(b-a)),add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>mul(a,1/(sqrt(dot(a,a))||1)),vlerp=(a,b,t)=>add(a,mul(sub(b,a),t));
const seed=0x5eada117;let rng=seed;
const rand=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296},R=(a,b)=>mix(a,b,rand()),choose=a=>a[Math.floor(rand()*a.length)];
const colorCache=new Map;
function rgb(s){if(typeof s!=='string')return s;let v=colorCache.get(s);if(!v){const i=parseInt(s.replace('#',''),16);colorCache.set(s,v=[(i>>16)/255,(i>>8&255)/255,(i&255)/255])}return v}
const tint=(c,k)=>mul(rgb(c),k), hue=(a,b,t)=>vlerp(rgb(a),rgb(b),t);
// World coordinates in model units. X east, -Z north. All camera axes stay orthonormal.
const up=[0,1,0],zero=[0,0,0],X=[1,0,0],Z=[0,0,1],I=[X,up,Z,zero];
function vec(m,p){return [0,1,2].map(i=>m[0][i]*p[0]+m[1][i]*p[1]+m[2][i]*p[2])}
function pt(m,p){return add(m[3],vec(m,p))}
const prod=(a,b)=>[vec(a,b[0]),vec(a,b[1]),vec(a,b[2]),pt(a,b[3])];
function yaw(a,p=zero){return [[C(a),0,-S(a)],up,[S(a),0,C(a)],p]}
function bank(a,p=zero){return [[C(a),S(a),0],[-S(a),C(a),0],Z,p]}
function pitch(a,p=zero){return [X,[0,C(a),S(a)],[0,-S(a),C(a)],p]}
function around(m,p,q=p){m[3]=sub(q,vec(m,p));return m}
function mat(m){return new Float32Array([...m[0],0,...m[1],0,...m[2],0,...m[3],1])}
function ortho(az,el,width,height,o,range=46){
 const a=az*D,b=el*D,r=[C(a),0,S(a)],d=[-S(a)*C(b),S(b),C(a)*C(b)],u=cross(d,r);
 const x=mul(r,2/width),y=mul(u,2/height),z=mul(d,-1/range);
 return {r,u,d,o,m:new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,o),-dot(y,o),-dot(z,o),1]),inv:mat([mul(r,width*.5),mul(u,height*.5),mul(d,-range),o])}
}
function catmull(points,subdiv=5,wrap=false){
 const out=[],n=points.length,at=i=>points[wrap?(i+n)%n:clamp(i,0,n-1)];
 for(let i=0;i<(wrap?n:n-1);i++){
  const a=at(i-1),b=at(i),c=at(i+1),d=at(i+2);
  for(let s=0;s<subdiv;s++){const t=s/subdiv;
   out.push(b.map((x,k)=>x+.5*t*(c[k]-a[k]+t*(2*a[k]-5*x+4*c[k]-d[k]+t*(3*x-3*c[k]+d[k]-a[k])))))}
 }out.push(wrap?out[0]:points[n-1]);return out
}
// Geometry: indexed canonical primitives use a per-instance 3x4 affine frame.
// The remaining sweeps, strips, gables and lofts are flattened into one batch per motion class.
function batch(){return {tri:[],cube:[],round:[],stone:[]}}
const terrain=batch(),mobile=batch(),fx=batch();
let B=terrain,M=I,rig=0,weight=0;
function motion(id,f){let o=B,l=rig;rig=id;B=mobile;f();B=o;rig=l}
function local(x,y,z,a,f){const m=M;M=prod(m,yaw(a,[x,y,z]));f();M=m}
function tilt(m,f){const o=M;M=prod(o,m);f();M=o}
function rawTri(a,b,c,co,e,r,n,w1=weight,w2=w1,w3=w1){
 const normal=n||unit(cross(sub(b,a),sub(c,a))),col=rgb(co);
 for(const [v,w] of [[a,w1],[b,w2],[c,w3]])B.tri.push(...v,...normal,...col,e,r,rig,w)
}
function face(a,b,c,d,co,e=0,r=.67,n=null,w1=weight,w2=weight){
 a=pt(M,a);b=pt(M,b);c=pt(M,c);if(n)n=unit(vec(M,n));
 rawTri(a,b,c,co,e,r,n,w1,w1,w2);
 if(d)rawTri(a,c,pt(M,d),co,e,r,n,w1,w2,w2)
}
function inst(kind,m,co,e,r,w=weight){
 const t=prod(M,m);B[kind].push(...t[0],...t[1],...t[2],...t[3],...rgb(co),e,r,rig,w)
}
function box(x,y,z,w,h,d,c,e=0,r=.72){inst('cube',[[w,0,0],[0,h,0],[0,0,d],[x,y,z]],c,e,r)}
function cyl(x,y,z,rad,h,c,e=0,r=.58,radZ=rad){inst('round',[[2*rad,0,0],[0,h,0],[0,0,2*radZ],[x,y,z]],c,e,r)}
function gem(x,y,z,w,h,d,c,e=0,r=.85){inst('stone',[[w,0,0],[0,h,0],[0,0,d],[x,y,z]],c,e,r)}
function bar(a,b,w,c,e=0,h=w,r=.54){
 const delta=sub(b,a),ax=unit(delta),side=unit(cross(ax,abs(ax[1])>.98?Z:up)),v=cross(side,ax);
 inst('cube',[delta,mul(v,h),mul(side,w),vlerp(a,b,.5)],c,e,r)
}
function lines(pts,w,c,e=0,h=w){for(let i=1;i<pts.length;i++)bar(pts[i-1],pts[i],w,c,e,h)}
function ring(x,y,z,rx,rz,w,c,e=0,h=w,n=28,start=0,end=TAU){const pts=[];for(let i=0;i<=n;i++){let a=mix(start,end,i/n);pts.push([x+rx*C(a),y,z+rz*S(a)])}lines(pts,w,c,e,h)}
function sweep(pts,rad,c,e=0,k=4,steps=4){
 let path=catmull(pts,steps),last=null,u;
 for(let i=0;i<path.length;i++){
  let t=unit(sub(path[Math.min(i+1,path.length-1)],path[Math.max(0,i-1)]));
  let v=unit(cross(t,u||(abs(t[1])>.92?X:up)));u=unit(cross(v,t));
  let radAt=typeof rad==='function'?rad(i/(path.length-1)):rad,section=[];
  for(let j=0;j<k;j++)section.push(add(path[i],add(mul(u,C(TAU*j/k)*radAt),mul(v,S(TAU*j/k)*radAt))));
  if(last)for(let j=0;j<k;j++)face(last[j],last[(j+1)%k],section[(j+1)%k],section[j],c,e,.58);
  last=section
 }
}
function bevel(x,y,z,w,h,d,b,c,top=c,e=0){
 let a=w/2,k=d/2;let corners=[[-a+b,-k],[a-b,-k],[a,-k+b],[a,k-b],[a-b,k],[-a+b,k],[-a,k-b],[-a,-k+b]].map(p=>[x+p[0],y+h/2,z+p[1]]);
 for(let i=0;i<8;i++){let p=corners[i],q=corners[(i+1)%8];face([x,y+h*.5,z],q,p,null,top,e,.74,up);face(p,q,add(q,[0,-h,0]),add(p,[0,-h,0]),c,e)}
}
function cone(x,y,z,h,r1,r2,c,e=0,n=10,theta=0){
 for(let i=0;i<n;i++){let a=theta+i*TAU/n,b=theta+(i+1)*TAU/n;
 const bot=t=>[x+r1*C(t),y,z+r1*S(t)],top=t=>[x+r2*C(t),y+h,z+r2*S(t)];
 face(bot(a),top(a),top(b),bot(b),typeof c==='function'?c(i):c,e,.63);
 if(r2>0)face(top(a),[x,y+h,z],top(b),null,typeof c==='function'?c(i):c,e,.63,up)
 }}
function floor(x,y,z,w,d,c,h=.18){box(x,y-h/2,z,w,h,d,c)}
function archBand(curve,side,co,e=0,rough=.63){for(let i=1;i<curve.length;i++)face(curve[i-1],curve[i],add(curve[i],side),add(curve[i-1],side),co,e,rough)}
const navy='18394a',iron='24394a',wood='ae6740',oak='c88d5c',grout='836552',coal='21303f',cream='ffe6b6',white='fff9e9',ivory='efe7d2',silver='bdd2d2',brass='dfa349',sand='dec398',teal='237475',glass='397d90',deepglass='225064',coral='d3533e',scarlet='c94b3c',aqua='66dcd9',amber='ffb34b',bulb='ffd689',concrete='b1ad9e';
const signs={
 A:["010","101","111","101","101"],B:["110","101","110","101","110"],C:["011","100","100","100","011"],D:["110","101","101","101","110"],E:["111","100","110","100","111"],F:["111","100","110","100","100"],G:["011","100","101","101","011"],H:["101","101","111","101","101"],I:["111","010","010","010","111"],K:["101","101","110","101","101"],L:["100","100","100","100","111"],M:["10001","11011","10101","10001","10001"],N:["1001","1101","1011","1001","1001"],O:["010","101","101","101","010"],P:["110","101","110","100","100"],R:["110","101","110","101","101"],S:["011","100","010","001","110"],T:["111","010","010","010","010"],U:["101","101","101","101","111"],V:["101","101","101","101","010"],W:["10101","10101","10101","10101","01010"],Y:["101","101","010","010","010"]," ":["0","0","0","0","0"]};
function lettering(s,x,y,z,scale,c,e=0){
 let w=Array.from(s).reduce((n,q)=>n+signs[q][0].length+1,0);x-=scale*(w-2)/2;
 for(const ch of s){let g=signs[ch];for(let j=0;j<5;j++)for(let i=0;i<g[0].length;i++)if(g[j][i]==='1')box(x+i*scale,y+(2-j)*scale,z,scale*.995,scale*.995,.032,c,e,.6);x+=scale*(g[0].length+1)}
}

