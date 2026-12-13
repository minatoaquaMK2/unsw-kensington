// The three birds reported on the UNSW campus. Stylised anatomical cues follow BirdLife Australia.
// The observation point is on the grass east of the pitch, not a second scene.
const birdGrove=[-6.074,.331,6.026],birdBearing=61,groundFlock=[
 {name:'澳洲白鹮',en:'Australian White Ibis',x:-.483,z:-.004,angle:.089},
 {name:'冠鸠',en:'Crested Pigeon',x:.041,z:.011,angle:-.108},
 {name:'家八哥',en:'Common Myna',x:.441,z:-.034,angle:PI-.181}
];
const birdLens=[birdGrove[0],.472,birdGrove[2]];
const blackFeather='20212b',plume='fff6de',bronzeWing='34866d';
function birdEye(x,y,z,hue,size=.014){
 for(const d of [-1,1]){
  gem(x,y,d*z,size*1.42,size*1.42,size*.61,hue,.301);
  gem(x+.001,y,d*(z+.0035),size*.788,size*.892,size*.487,'121927',.081)
 }
}
function birdLegs(h,phase,stride,c){
 for(let j of [-1,1]){
  let z=j*.018,k=stride*S(phase+j*PI*.5),rise=Math.max(0,C(phase+j*PI*.5))*stride*.506;
  bar([-.003,h+.012,z],[-.019+k*.45,h*.511,z],.011,c);
  bar([-.019+k*.45,h*.511,z],[k,.008+rise,z],.009,c);
  bar([k-.005,.006+rise,z],[k+.031,.006+rise,z],.011,c,0,.007)
 }
}
function bodyBird(g,t,alarm){
 let ibis=g===0,pigeon=g===1,lightP=1-alarm;
 const peck=lightP*(pigeon?fade(.23,.9,S(t*4.2))*fade(-.7,-.1,C(.93*t)):ibis?fade(.29,.931,-S(.98*t-.614)):fade(.35,.903,C(2.394*t)));
 const step=(1-peck)*lightP;
 if(ibis){
  birdLegs(.149,t*5.1,.028*step,'413334');
  // Mantle and the dark fringe of the trailing ornamental plumes.
  tilt(bank(.257,[0,.158,0]),()=>{
   gem(0,0,0,.239,.147,.143,'ece1c8',.114);
   gem(-.022,.021,0,.229,.113,.15,plume,.131);
   for(let i=-2;i<=2;i++){
    let z=.025*i;
    bar([-.067,.043,z],[-.154+.008*abs(i),.014-.014*abs(i),z],.029,i%2?'3d3431':'292632',.087,.021);
    bar([-.027,.058,z],[-.102,.036-.006*abs(i),z],.028,white,.155,.026)
   }
  });
  const neck=[.079,.193,0],mid=[.097+.037*peck,.232-.073*peck,0];
  const head=[.112+.099*peck,.298-.174*peck+.004*C(3*t),0];
  bar(neck,mid,.075,ivory,.106,.068);bar(mid,head,.048,blackFeather,.095,.051);
  gem(...mid,.074,.077,.068,'f4e7cb',.149);
  tilt(bank(-.442*peck,head),()=>{
   gem(0,0,0,.078,.074,.068,blackFeather,.078);
   birdEye(.013,.007,.031,'b59765',.012);
   let prev=[.015,-.003,0];
   for(let i=1;i<=7;i++){
    let u=i/7,n=[.018+.136*u,-.003-.027*u-.043*u*u,0];
    bar(prev,n,.019-.009*u,'22202a',.066,.023-.015*u);prev=n
   }
  })
 }else{
  const headColor=pigeon?'b3b4ba':blackFeather,wings=pigeon?'978883':'614134';
  birdLegs(pigeon?.077:.084,t*8,.016*step,pigeon?'c85f60':'ffb61f');
  const nod=pigeon?.186:0;
  tilt(bank(.277-peck*.576,[0,pigeon?.089:.097,0]),()=>{
   gem(.009,0,0,.147,.108,.102,pigeon?'cc9e94':'885033',.102);
   gem(-.027,.018,0,.131,.072,.093,wings,.094);
   const end=-(pigeon?.153:.123);
   for(let i=-1;i<=1;i++){
    let v=[end,.013+.022*nod,i*.024];
    bar([-.044,.017,i*.014],v,.025,pigeon?'595562':'25222c',.117,.013);
    bar(v,add(v,[-.014,0,0]),.026,ivory,.146,.012)
   }
   for(let j of [-1,1]){
    gem(-.019,.009,j*.034,.139,.079,.05,wings,.09);
    for(let i=0;i<3;i++){
     bar([-.021-i*.021,.039-i*.005,j*.046],[-.048-i*.021,-.008,j*.054],.012,pigeon?blackFeather:'442e26',.065,.011)
    }
    bar([-.013,.022,j*.056],[-.047,-.009,j*.059],.015,pigeon?bronzeWing:white,.231,.023);
    if(pigeon)bar([-.031,.017,j*.057],[-.068,-.013,j*.057],.012,'805788',.186,.013)
   }
  });
  const head=[.054+.032*peck+.009*step*S(5*t),.17-.109*peck+(pigeon?.009:0),0];
  bar([.042,.119,0],head,.066,headColor,.107,.064);
  tilt(bank(-.876*peck,head),()=>{
   gem(0,0,0,.086,.084,.078,headColor,.091);
   if(pigeon){
    bar([-.017,.018,0],[-.042,.091,0],.014,'171f2a',.065,.018);
    bar([-.042,.09,0],[-.048,.108,0],.009,'171f2a',.067,.011);
    birdEye(.011,.003,.036,'f25a32',.017);
    bar([.027,-.006,0],[.071,-.018,0],.018,coal,.101,.016)
   }else{
    for(let j of [-1,1])bar([-.014,.011,j*.032],[.029,.004,j*.034],.012,gold,.237,.018);
    birdEye(.01,.009,.039,gold,.014);
    bar([.027,-.001,0],[.059,-.002,0],.029,'ffc510',.284,.024);
    bar([.057,-.002,0],[.079,-.006,0],.018,'f6aa1c',.296,.013)
   }
  })
 }
}
// Broad black-tipped ibis primaries, barred pigeon glide and the myna's white wing flashes.
function flightBird(g,t){
 const leg=g===0,pg=g===1,c=leg?white:pg?'b7a6a1':'7c5035',scale=leg?1:pg?.683:.591;
 const flap=S((leg?5.7:pg?11.46:14.81)*t),glide=fade(.06,.78,S(t*(leg?.897:1.731)));
 tilt([[scale,0,0],[0,scale,0],[0,0,scale],zero],()=>{
  gem(0,0,0,.271,.114,.109,c,.126);
  let start=[.075,.017,0],end=[leg?.225:.127,leg?.049:.066,0];
  bar(start,end,leg?.045:.067,leg?plume:pg?'aa9698':blackFeather,.104);
  gem(...end,.081,.083,.074,pg?'bfadaf':blackFeather,.135);
  if(leg){
   bar([.23,.046,0],[.306,.032,0],.023,blackFeather);
   bar([.303,.034,0],[.353,-.01,0],.018,blackFeather);
   for(let k of [-1,1])bar([-.069,-.033,k*.015],[-.214,-.047,k*.025],.012,blackFeather)
  }else if(pg)bar([.119,.085,0],[.078,.133,0],.019,blackFeather);
  else bar([.145,.055,0],[.198,.061,0],.025,gold,.211);
  box(-.138,.008,0,pg?.154:.105,.03,.09,leg?blackFeather:pg?'675761':'312637',.106);
  for(let side of [-1,1]){
   let a=[.013,.017,0],k=[-.01,.03+.111*flap*(1-glide),.169*side];
   let tip=[-.05,.044+.195*(flap-.18)*(1-glide)-(pg?.114:.04)*glide,.319*side];
   const chord=(from,to,w,col)=>{
    let ax=sub(to,from);
    inst('cube',[[w,0,0],mul(unit(cross(ax,X)),.027),ax,vlerp(from,to,.5)],col,.117,.74)
   };
   chord(a,k,.141,c);chord(k,tip,.097,leg?plume:pg?'70636b':white);
   chord(tip,add(tip,[-.048,-.025,.063*side]),.056,blackFeather)
  }
 })
}
function renderBirds(){
 for(let b of birds){
  local(...b.p,Math.atan2(-b.v[2],b.v[0]),()=>flightBird(b.g,clock+b.phi))
 }
 local(...birdGrove,-birdBearing*D,()=>{
  for(let i=0;i<groundFlock.length;i++){
   let b=groundFlock[i],t=clock+2.42*i;
   const dist=Math.hypot(...sub(pt(M,[b.x,0,b.z]),pulse));
   const alert=clamp(1-dist/1.92)*Math.exp(-2*pulse[3])*fade(0,.125,pulse[3]);
   const bob=i===2?.036*Math.pow(Math.max(0,S(t*4.17)),9):0;
   const x=b.x+.031*S(t*.932)+(i===0?-1:1)*alert*.135,z=b.z+.023*C(t*.734);
   local(x,bob+alert*(i?.177:.038),z,b.angle+.132*S(t*1.098),()=>bodyBird(i,t,alert))
  }
 })
}

