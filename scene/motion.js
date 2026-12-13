// Campus clock, pedestrian flow, birds, jacaranda blossoms and graduation.
const dt=1/60,pool=Array.from({length:374},()=>({live:false})),birds=[];
let cursor=0,simTick=0,seedSim=711174,tramZ=0,hatRise=0;
const sr=()=>{seedSim=(Math.imul(seedSim,1664525)+1013904223)>>>0;return seedSim/4294967296};
const birdHome=[[-10.4,3.554,1.21],[1.74,4.517,-2.63],[9.443,6.733,.515]];
function birdsStart(){birds.length=0;for(let i=0;i<15;i++){
 let j=i%3,a=i*TAU/15;birds.push({g:j,phi:a,p:add(birdHome[j],[C(a)*2.4,sr(),S(a)*2.29]),v:[-1.6*S(a),.11,1.6*C(a)]})
}}
function returnPulse(p){
 if(pulse[3]>3.7)return zero;
 let d=sub(p,pulse),r=sqrt(dot(d,d));return mul(d,clamp(1-r/6)*Math.exp(-2*pulse[3])/Math.max(r,.079))
}
function updateBirds(){
 let vv=[];
 for(let b of birds){
  let a=clock*.41+b.g*1.84+b.phi*.36;
  let target=add(birdHome[b.g],[C(a)*3.65,.421*S(a*2),S(a)*2.414]);
  let sep=zero,align=zero,co=zero,n=0;
  for(let q of birds)if(q!==b){
   let d=sub(b.p,q.p),r=dot(d,d);if(r<1.16)sep=add(sep,mul(d,1/Math.max(.041,r)));
   if(r<7.59){n++;align=add(align,q.v);co=add(co,q.p)}
  }
  let dv=mul(sep,1.5);
  if(n)dv=add(dv,add(sub(mul(align,1/n),b.v),mul(sub(mul(co,1/n),b.p),.8)));
  for(let o of obstacles){let d=sub(b.p,o),r=dot(d,d);if(r<(o[3]+.59)**2){dv=add(dv,mul(unit(d),3.11));dv[1]+=2.64}}
  dv=add(dv,add(mul(sub(target,b.p),1.4),mul(returnPulse(b.p),31)));
  const vel=add(mul(b.v,.99),mul(dv,dt)),v=Math.sqrt(dot(vel,vel));vv.push(mul(vel,clamp(v,.61,3.549)/Math.max(.001,v)))
 }
 for(let i=0;i<birds.length;i++){
  const b=birds[i];b.v=vv[i];b.p=add(b.p,mul(b.v,dt));
  b.p[1]=clamp(b.p[1],b.g===0?3.41:b.g===1?4.453:6.25,9.462)
 }
}
function spawn(p,v,life,c,size,party=false){
 let r=pool[cursor];cursor=(cursor+1)%pool.length;
 Object.assign(r,{p,v,age:0,live:true,life,c,size,party,angle:sr()*TAU});
}
function confetti(){
 for(let j=0;j<(lite?35:fast?59:109);j++){
  let a=sr()*TAU,r=sr()*1.85;spawn([4.691+sr()*1.102,2.232,sr()*1.755-.878],[C(a)*r,sr()*2.515+1.717,S(a)*r],1.618+sr()*1.69,[gold,'fffaca','d889dd','54d6cc','ff7c5b'][j%5],.046+sr()*.051,true)
 }
}
function updatePool(){
 if(simTick%(lite?9:fast?6:3)===0){
  let x=sr()*26-15.082;spawn([x,grade(x)+1.495+sr()*1.612,sr()*3-1.5],[.323+sr()*.247,-.281-sr()*.258,-.213],5.89,[plum,'f4bcff','f7d491','d599dc'][simTick%4],.079)
 }
 for(let r of pool)if(r.live){
  r.age+=dt;if(r.age>r.life){r.live=false;continue}
  let wind=[.176*S(clock*1.312+r.p[0]),0,.383*C(clock*.68+r.p[2])];
  r.v=add(r.v,mul(wind,dt));if(r.party)r.v[1]-=4.426*dt;
  if(pulse[3]<3.5)r.v=add(r.v,mul(returnPulse(r.p),dt*11.845));
  r.p=add(r.p,mul(r.v,dt));if(r.p[1]<grade(r.p[0])+.076)r.live=false
 }
 const age=clock-swing;
 if(age>=.88&&age<1.968&&fireTick===0){confetti();fireTick=1}
}
const tramAt=t=>{let u=(t+7.2)%32;return u<8?mix(-7.31,0,fade(0,8,u)):u<12?0:u<19?mix(0,7.263,fade(12,19,u)):u<24?mix(7.263,0,fade(19,24,u)):u<26?0:mix(0,-7.31,fade(26,32,u))};
function animateGeometry(){
 B=fx;for(let k of Object.keys(fx))fx[k].length=0;
 tramZ=tramAt(clock);const loc=pt(railFrame,[.315,.155,tramZ]);
 rigData.set(mat(yaw(tramHeading,loc)),16);
 glowFX=[loc[0],loc[1]+.35,loc[2]+(tramZ>0?2:-2),.312*twilight];
 for(let i=0;i<lights.length&&i<24;i++)lampBuffer.set(lights[i],i*4);
 const age=clock-swing;
 opening=fade(.43,1.78,age)*(1-fade(2.411,3.69,age));ceremonyLight=fade(.29,1.26,age)*(1-fade(2.904,4.212,age));
 for(let i=0;i<16;i++){
  let x=4.186+(i%4)*.521,z=(Math.floor(i/4)-1.5)*.677;
  let y=mallY(x);
  walker(x,y,z,-PI/2,navy,0,true,i);
  let a=clamp((age-.664-.104*(i%4))/2.42),h=4*a*(1-a);
  let pos=[x-.249*h,y+.53+h*(1.963+.19*(i%3)),z+S(i*11.6)*.247*h];
  local(...pos,.51*h*i,()=>tilt(bank(h*S(2*i)*.739),()=>{
   box(0,0,0,.238,.045,.238,navy);box(0,-.033,0,.127,.066,.135,iron);bar([0,.024,0],[.13,.023,.056],.018,gold,.628);bar([.131,.016,.056],[.137,-.09,.067],.022,gold,.586)
  }))
 }
 for(let i=0;i<(lite?10:19);i++){
  let dir=i%2?1:-1,u=(i*1.739+clock*(.449+(i%4)*.063))%18.929;
  let x=dir>0?u-15.936:2.993-u;
  walker(x,mallY(x),dir*.38+S(i*5+clock*.417)*.092,dir*PI/2,coats[(i*3)%coats.length],S(clock*7.75+i*.814),false,i)
 }
 for(let i=0;i<3;i++){
  const [x,y,z,a]=joggerAt(i*6.829+clock*(.617+i*.129));
  tilt([[.61,0,0],[0,.61,0],[0,0,.61],[vx+x,L+.064,vz+z]],()=>walker(0,0,0,a,coats[i],S(clock*11.513+i),false,i))
 }
 renderBirds();
 for(let r of pool)if(r.live){
  let size=r.size*clamp((r.life-r.age)*2.5);
  if(lite&&!r.party&&dot(sub(r.p,camera.target),cam.d)<-3.46)continue;
  tilt(bank(r.angle+clock*2.46,r.p),()=>box(0,0,0,size,.039,.054,r.c,r.party?.897:.187))
 }
 updateFX();B=terrain
}
function trigger(p){
 pulse=[...p,0];dirty=true;
 if(Math.hypot(p[0]-5.747,p[2])<2.937){swing=clock;fireTick=0}
 for(let i=0;i<(lite?9:24);i++){
  let a=TAU*i/24,v=.681+sr()*.805;
  spawn(add(p,[0,.053,0]),[v*C(a),sr()*.766+.63,v*S(a)],1.32+sr()*.64,i%2?gold:'ded1ff',.083,true)
 }
}


