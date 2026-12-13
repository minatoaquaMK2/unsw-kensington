// Physical model island. The reference grid follows University Mall, rising west to east.
Object.assign(signs,{"1":["010","110","010","010","111"],"7":["111","001","010","010","010"],"3":["111","001","011","001","111"],Q:["010","101","101","111","011"],D:["110","101","101","101","110"]});
const gold='ffce27',leaf='51904d',pathTan='e5ccb0',pewter='425b66',steel='607b82',stone='ddbe93',brick='b66345',plum='9670c1',ash='d4d4c8',bluestone='47505b',whiteCap='f9edcd',opal='85b2b3',coralRed='ea3946';
const lights=[],obstacles=[];
function light(x,y,z,r=2.2){if(lights.length<24)lights.push([...pt(M,[x,y,z]),r])}
function obstacle(x,y,z,r){obstacles.push([...pt(M,[x,y,z]),r])}
const L=.28,P=.79,A=2.21;
function grade(x){return x<-3.6?L:x<6.2?P:A}
function stair(xa,xb,y0,y1,z,width,n,c=stone,hand=true){
 const step=(xb-xa)/n,h=(y1-y0)/n;
 for(let i=0;i<n;i++){
  let x=xa+step*(i+.5),y=y0+(i+1)*h;
  box(x,(y+y0)/2-.012,z,step+.008,y-y0+.024,width,tint(c,i%2?.98:1));
  box(x-step*.42,y+.009,z,.036,.02,width+.01,cream,i%4===0?.32:.03)
 }
 if(hand)for(let k of [-1,1]){
  let zz=z+(width*.5-.043)*k;
  bar([xa,y0+.105,zz],[xb,y1+.105,zz],.127,c,.04,.194);
  bar([xa,y0+.35,zz],[xb,y1+.35,zz],.037,pewter);
  for(let i=0;i<=4;i++){
   let x=mix(xa,xb,i/4),y=mix(y0,y1,i/4);cyl(x,y+.217,zz,.022,.264,pewter)
  }
 }
}
function bench(x,y,z,a=0){
 local(x,y,z,a,()=>{
  for(let i=-1;i<=1;i++)box(0,.168,i*.079,.737,.042,.066,oak);
  for(let i of [-1,1])box(.26*i,.085,0,.056,.169,.198,iron);
  box(0,.302,-.114,.737,.064,.042,wood)
 })
}
function post(x,y,z,h=1.15,banner=false){
 cyl(x,y+h*.5,z,.029,h,iron);cyl(x,y+.119,z,.055,.238,pewter);
 box(x,y+h,z,.14,.051,.145,steel);box(x,y+h-.061,z,.117,.084,.125,'ffd383',1);
 if(banner){
  bar([x,y+h-.126,z],[x+.255,y+h-.126,z],.024,navy);
  let old=rig;rig=12;weight=.27;box(x+.143,y+h-.353,z,.189,.422,.035,gold,.175);box(x+.143,y+h-.249,z+.022,.136,.047,.013,iron);weight=0;rig=old
 }
}
function totem(x,y,z,s='',a=0){
 local(x,y,z,a,()=>{
  box(0,.41,0,.404,.82,.085,navy);
  box(0,.709,.003,.417,.217,.091,gold,.23);
  if(s)lettering(s,0,.702,.051,.029,navy);
  for(let i=0;i<3;i++)box(-i*.017,.51-i*.062,.046,.277-i*.047,.017,.012,'fbe4b4',.34)
 })
}
const greens=['4f914a','4e804b','57864c','64994b','367859','628e3a','569477'];
function tree(x,y,z,size=1,style=0){
 const palette=style===1?['9a78c8','b984cf','8c80c3','bda0de']:style===2?['317561','326b50','488358']:greens;
 const c=choose(palette),f=style===2?.52:1;
 const s=size;
 local(x,y,z,R(0,6.28),()=>{
  let base=[0,.03,0],node=[.063*s,.755*s,0];
  bar(base,node,.116*s,'73553d');bar([0,.02,0],[0,.24*s,0],.147*s,'85644b');
  for(let i=0;i<4;i++){
   let a=i*PI/2+.32,k=.425*s*f,v=[k*C(a),s*R(1,1.32),k*S(a)];
   bar(node,v,.064*s,'8d6944');
   let o=rig;rig=12;weight=.55*s;
   gem(v[0],v[1]+.106*s,v[2],s*.908*f,s*(style===2?1.27:.85),s*.88*f,tint(c,R(.8,1.16)),.015);
   if(style===1||size>1.1)gem(v[0]*1.23,v[1]+.263*s,v[2]*1.32,.56*s,.48*s,.56*s,choose(palette),.037);
   rig=o;weight=0
  }
  let o=rig;rig=12;weight=s*.76;
  gem(0,s*(style===2?1.799:1.55),0,1.22*s*f,s*1.014,s*1.152*f,tint(c,1.15));
  weight=0;rig=o
 })
}
function hedge(x,y,z,w,d,h=.231){
 box(x,y+h*.5,z,w,h,d,'366e48');
 for(let j=0;j<Math.max(2,Math.floor(w*d*4));j++)gem(x+R(-.44,.44)*w,y+h,z+R(-.381,.381)*d,R(.26,.46),R(.21,.41),R(.25,.45),choose(greens))
}
function lineTrees(x1,z1,x2,z2,n,y,s=.9,v=5){
 for(let i=0;i<n;i++){let t=(i+.5)/n;tree(mix(x1,x2,t)+R(-.13,.13),y,mix(z1,z2,t)+R(-.14,.14),s*R(.83,1.16),v&&i%v===1?1:0)}
}
function walker(x,y,z,a,clothes,phase=0,graduate=false,id=0){
 local(x,y,z,a,()=>{
  const skin=['daa176','fed0a1','c47f52','925337'][id%4];
  for(let d of [-1,1]){
   bar([.045*d,.175,0],[.046*d,.047,.069*phase*d],.061,'263c50');
   box(.047*d,.036,.069*phase*d+.014,.068,.062,.114,ivory);
   bar([.088*d,.31,0],[.11*d,.21,-.048*d*phase],.051,skin)
  }
  box(0,.245,0,.187,.189,.128,clothes);
  box(0,.412,0,.145,.137,.134,skin);
  box(0,.468,-.016,.169,.064,.164,['402f2d','362832','503023','835839','2c2430'][id%5]);
  if(graduate){
   for(let d of [-1,1])bar([.09*d,.328,.06],[.033*d,.235,.075],.035,gold,.35);
   box(0,.144,0,.213,.086,.152,navy)
  }else if(id%3)box(0,.25,-.088,.147,.135,.074,id%2?'844a3b':'253842')
 })
}
const coats=['f0ac23','ed7856','e7efe2','214357','5588a2','659262','d55a63','949cc3'];
function student(x,y,z,a=R(0,TAU)){walker(x,y,z,a,choose(coats),0,false,Math.floor(R(0,180)))}
// Capped, jointed sandstone plinth and the three campus levels.
bevel(0,-1.02,0,42.46,.26,21.23,1.01,'293e48','46554b');
bevel(0,-.858,0,42.68,.106,21.42,.986,'cf974d','f1cc77');
bevel(0,-.426,0,42.8,.779,21.6,.978,'987049','b18a5e');
bevel(0,.004,0,42.774,.111,21.578,.962,'d5b484','679153');
bevel(2.15,.154,0,36.64,.248,19.13,.38,'b38f67','a7ae79');
bevel(8.36,.524,0,23.93,.532,18.82,.34,'bf9069','bcb18e');
bevel(13.16,1.49,-1.1,13.93,1.438,16.5,.37,'c69b72','babb93');
for(let [x,y,z,w,d] of [[8.32,.471,9.43,22.94,.066],[8.4,.517,-9.45,23.168,.056],[13.3,1.339,-9.402,13.03,.063],[13.19,1.67,7.174,12.982,.085],[13.18,2.023,7.166,13.074,.077]]){
 box(x,y,z,w,.072,d,sand)
}
for(let z of [-10.76,10.76])for(let n=0;n<18;n++)box((n-8.5)*2.24,-.467,z,2.196,.601,.105,tint('b1885f',R(.88,1.048)));
for(let x of [-21.38,21.38])for(let n=0;n<10;n++)box(x,-.456,(n-4.5)*1.935,.08,.621,1.896,tint('ae8255',R(.88,1.046)));
for(let z of [-10.046,10.033]){
 floor(1.47,.088,z,36.1,1.02,'535c63',.053);
 for(let i=0;i<34;i++)floor(i*1.044-15.42,.098,z,.518,.034,cream,.015);
 for(let d of [-1,1])floor(1.47,.111,z+.514*d,36.1,.089,ash,.053)
}
floor(20.69,.097,-1.2,.947,17.8,'50565d',.08);
for(let i=0;i<17;i++)floor(20.69,.108,-9.15+i,.042,.52,white,.017);
function car(x,y,z,a,c){
 local(x,y,z,a,()=>{
  box(0,.151,0,.68,.175,.318,c);
  box(0,.269,0,.384,.132,.299,deepglass);box(0,.339,0,.353,.05,.307,c);
  for(let k of [-1,1]){for(let j of [-1,1])box(k*.227,.089,.154*j,.13,.132,.047,coal);box(.342,.176,k*.106,.036,.048,.091,cream,.9)}
 })
}
for(let [x,z] of [[-12.68,-10.28],[-3.3,-9.79],[2.1,-10.26],[16.1,-9.81],[10.2,10.28],[4.85,9.82],[-9.78,10.27],[-10.98,10.27]])car(x,.088,z,choose([0,PI]),choose([scarlet,white,white,teal,amber]));
// Anzac Parade and the articulated red-and-white L3 tram.
const tramHeading=Math.atan(.13),tramX=-17.89;
const railFrame=yaw(tramHeading,[tramX,0,0]);
local(tramX,0,0,tramHeading,()=>{
 floor(0,.103,0,2.176,21.44,'596165',.072);
 floor(0,.128,0,1.22,21.489,'919082',.044);
 for(let k of [-1,1]){
  for(let j of [-1,1])floor(.317*k+.171*j,.156,0,.046,21.43,'dad4be',.052);
  for(let t=-10;t<=10;t++)floor(.932*k,.116,t,.033,.47,white,.024);
  floor(k*.914,.233,.16,.57,5.7,'d0c8b6',.156);
  floor(k*.677,.243,.16,.055,5.65,gold,.016);
  for(let z of [-2.33,-1.32,.98,2.18]){
   box(1.081*k,.654,z,.057,.861,.07,iron);
   box(.912*k,1.067,z,.543,.09,1.213,'395662');
   box(.912*k,1.128,z,.573,.039,1.198,'ba423b');
   box(.941*k,1.018,z,.051,.046,.857,'ffbc66',.91)
  }
 }
 for(let i=-9;i<=9;i+=3){cyl(-.019,.888,i,.024,1.58,iron);box(0,1.635,i,1.163,.036,.033,iron)}
 for(let k of [-1,1])box(.311*k,1.60,0,.019,.024,21.44,iron)
});
motion(1,()=>{
 for(let j=-1;j<=1;j++){
  let z=j*1.648;
  bevel(0,.349,z,.505,.257,1.596,.089,'e94842','d83a34');
  bevel(0,.687,z,.501,.418,1.591,.082,'274757','34525b');
  bevel(0,.931,z,.522,.106,1.626,.087,'ed4345','f65b4d');
  box(0,.999,z,.376,.075,1.112,ivory);
  for(let k of [-1,1]){
   for(let m=-2;m<=2;m++)box(.254*k,.676,z+.272*m,.017,.348,.035,silver);
   box(.254*k,.451,z,.026,.113,1.49,ivory);
   for(let m of [-1,1])box(.244*k,.726,z+.539*m,.04,.224,.192,'edbd67',.765,.229)
  }
  if(j!==0){box(0,.591,j*.83,.431,.561,.118,coal);
   for(let k of [-1,1])box(k*.17,.429,z+j*.8,.068,.073,.046,white,.98);
   box(0,.806,z+j*.804,.29,.067,.024,amber,.98)
  }
 }
 for(let x of [-.09,.09])lines([[x,1.04,-.18],[x,1.32,.29],[x,1.57,-.178]],.024,iron);
 box(0,1.578,-.17,.351,.029,.056,navy)
});
lineTrees(-20.571,-8.34,-18.367,9.36,11,.067,.824,4);
// University Mall. Jointed ochre pavers are tied to the actual grade breaks.
const firstSteps=12;
function mallY(x){
 if(x< -4.541)return L+.045;
 if(x< -3.569)return L+.045+(P-L)*Math.ceil((x+4.541)*firstSteps/.972)/firstSteps;
 if(x<3.791)return P+.045;
 return P+.045+(A-P)*clamp(Math.ceil((x-3.791)*22/2.483)/22)
}
function walk(xa,xb,y,z,d,lanes=4){
 const n=Math.ceil((xb-xa)/.595);
 floor((xa+xb)/2,y+.009,z,xb-xa,d,'a1876d',.055);
 for(let j=0;j<lanes;j++)for(let i=0;i<n;i++){
  let a=(xb-xa)/n;
  floor(xa+a*(i+.5),y+.036,z+((j+.5)/lanes-.5)*d,a-.014,d/lanes-.012,tint(pathTan,R(.83,1.032)),.045)
 }
 for(let d2 of [-1,1])box((xa+xb)/2,y+.037,z+(d/2-.045)*d2,xb-xa,.031,.079,ivory)
}
floor(-16.421,L,-.006,.768,2.144,pathTan,.23);walk(-16.73,-4.535,L,0,2.133);stair(-4.54,-3.56,L+.042,P+.042,0,2.12,12,'d7be9c');
walk(-3.574,3.794,P,0,2.191);stair(3.786,6.286,P+.041,A+.041,0,3.34,22,'dfb98a');
walk(6.27,16.99,A,0,1.374,3);
for(let i=0;i<8;i++)for(let side of [-1,1]){
 const x=-15.743+1.451*i;
 if(i!==2&&i!==6)tree(x,L,side*1.046,R(.666,.929),i%4===1?1:0);
 if(i%2===0){post(x+.329,L,.815*side,1.11,true);if(side>0)light(x+.329,L+1.08,.815*side,2.35)}
}
for(let i=0;i<5;i++){
 let x=-3.052+1.394*i;
 post(x,P,.905,1.051,i%2===0);
 if(i%2===0)light(x,P+.991,.907,2.18)
}
for(let x of [-16.186,-15,-11.42,-7.122,-4.884,-1.88,-.48,2.11])for(let side of [-1,1])student(x,grade(x)+.046,side*.69);
local(-16.122,L+.066,-.965,-PI*.5,()=>{
 box(0,.378,0,1.564,.765,.155,'b69569');
 box(0,.399,.087,1.473,.659,.036,coal);
 lettering('UNSW',0,.399,.125,.071,gold,.37);
 box(0,.782,0,1.632,.047,.234,ivory)
});
for(let z of [-.47,0,.47])box(-16.675,.192,z,.433,.147,.44,'e6c499');

// Facade grammar: recessed floors, cantilever blades, glazing, mullions and rooftop mechanical plant.
function block(x,y,z,w,d,n,style=0,h=.473){
 const wall=[stone,ivory,'b37759','cad4cf','d6935f','c4bca0'][style],mull=[pewter,ivory,brick,silver,'cf6d3e',ash][style];
 const height=n*h;
 local(x,y,z,0,()=>{
  box(0,height*.5,0,w-.128,height,d-.128,wall);
  for(let i=0;i<n;i++){
   const a=h*i;
   box(0,a+.049,0,w,.098,d,i===0?pewter:wall);
   box(0,a+h*.557,0,w-.079,h*.574,d-.054,style===4?'293f4c':choose(['315969','366779','3a656f']),.054,.248);
   for(let axis=0;axis<4;axis++){
    const len=axis%2?d:w,off=axis%2?w:d;
    local(0,0,0,axis*PI/2,()=>{
     const q=Math.max(2,Math.floor(len/(style===2?.54:.39)));
     for(let j=0;j<q;j++){
      const u=len*((j+.5)/q-.5);
      if(rand()<(style===2?.36:.47))box(u,a+h*.565,off*.5-.025,len/q*.69,h*.471,.046,'efb66d',R(.4,.911),.216);
      if(i===0||style===4)box(len*(j/q-.5)+.033,style===4?a+h*.5:height*.5,off*.5-.01,style===4?.068:.05,style===4?h:height,.095,mull)
     }
    })
   }
  }
  box(0,height,0,w+.126,.122,d+.126,wall);
  floor(0,height+.082,0,w-.113,d-.11,'7b8981',.041);
  for(let s of [-1,1])box(0,height+.105,s*(d/2-.052),w,.099,.074,ash);
  box(-w*.191,height+.181,-d*.135,Math.min(.829,w*.314),.263,Math.min(.631,d*.346),ash);
  for(let s of [-1,1])cyl(w*.294,height+.17,d*.161*s,.134,.175,'bcc3b7');
  for(let a of [-1,1])for(let k of [-1,1])box(a*(w/2-.059),height*.5,k*(d/2-.055),.133,height,.123,wall)
 });
 obstacle(x,y+height,z,Math.max(w,d)*.48)
}
function panels(x,y,z,n,m,a=0){
 local(x,y,z,a,()=>{
  for(let i=0;i<n;i++)for(let k=0;k<m;k++)tilt(pitch(-.191,[(i-(n-1)*.5)*.431,0,(k-(m-1)*.5)*.315]),()=>{
   box(0,.06,0,.421,.059,.294,ash);
   box(0,.094,0,.407,.017,.274,'294960',.058,.184)
  })
 })
}
// E6. TZG's post-refurbishment photographs show an unbroken stone spandrel,
// lower glass doors, slim steel fins and a pierced folded wing at the west portal.
const roundAt=[-14.296,L,-3.534];
local(...roundAt,0,()=>{
 cone(0,0,0,.081,1.86,1.84,'b6ac9e',0,48);
 cone(0,.075,0,1.197,1.514,1.514,deepglass,.068,48);
 for(let i=0;i<48;i++)local(0,0,0,TAU*i/48,()=>{
  box(0,.352,1.515,.193,.505,.039,i%3?'7a9390':'5a747a',i%3?.432:.226,.209);
  box(0,.984,1.525,.192,.386,.04,i%4?'71929b':'44616e',i%4?.346:.14,.212);
  box(.096,.334,1.548,.026,.497,.037,ash);
  box(.097,1.009,1.579,.024,.422,.067,navy);
  if(i%2===0){
   box(.062,.843,1.696,.025,.737,.054,'202e32');
   box(-.022,1.182,1.664,.037,.022,.057,white,.661)
  }
 });
 cone(0,.546,0,.246,1.724,1.705,i=>i%3?'acaca1':'939b98',0,48);
 ring(0,.575,0,1.719,1.719,.034,'e2c484',.533,.029,48);
 for(let j of [.823,.94,1.069])ring(0,j,0,1.644,1.644,.022,'a9aca4',.026,.019,48);
 cone(0,1.198,0,.073,1.79,1.805,'253b46',0,48);
 ring(0,1.186,0,1.758,1.758,.042,'ffd783',.474,.024,48);
 cone(0,1.269,0,.048,1.759,1.61,'b6bcb5',0,48);
 cone(0,1.314,0,.129,1.493,1.327,'bec5c3',0,48);
 cone(0,1.441,0,.054,1.335,.432,'d3d5cd',0,48);
 cone(0,1.494,0,.054,.478,.425,'788f90',0,24);
 for(let i=0;i<24;i++){let a=TAU*i/24;bar([C(a)*.471,1.505,S(a)*.471],[C(a)*1.286,1.459,S(a)*1.286],.017,ivory)}
 local(0,0,0,-1.353,()=>{
  floor(0,.061,1.932,1.489,.751,'b49f86',.119);
  for(let k=-3;k<=3;k++){
   box(k*.206,.315,1.519,.197,.441,.1,'dfb781',.55,.251);
   box(k*.206+.087,.325,1.582,.021,.427,.037,silver)
  }
  for(let k of [-1,1]){
   let a=[0,.518,2.152],b=[.893*k,.695,2.038],c=[.822*k,.54,1.326],d=[0,.532,1.513];
   face(a,b,c,d,'a7936f',.094,.651);
   bar(a,b,.037,cream,.251,.044);bar(b,c,.046,iron);
   bar([.751*k,.069,1.698],[.773*k,.578,1.717],.055,pewter)
  }
  box(0,.679,1.756,1.773,.23,.082,'28373d');
  lettering('ROUNDHOUSE',0,.68,1.81,.036,white,.652)
 });
 for(let i=0;i<3;i++){
  let x=-1.04+i*.683,z=-1.956+.178*(i%2);
  cyl(x,.249,z,.028,.497,pewter);cyl(x,.186,z,.199,.051,oak);
  cone(x,.509,z,.159,.404,.057,'e6d1a3',.11,8);
  for(let j of [-1,1])box(x+.228*j,.12,z,.122,.236,.176,wood)
 }
});
light(-16.047,1.129,-3.311,2.275);
rng=219917437;

// Narrow squarehouse terrace projects west over the natural triangular lot.
floor(-16.559,L,-6.791,1.368,4.698,'a7ae79',.224);
floor(-16.184,L,-2.113,.731,4.837,'a7ae79',.223);
block(-16.055,L,-7.45,1.976,2.961,3,2);block(-13.435,L,-7.648,2.41,2.106,3,1);
block(-10.496,L,-2.71,3.408,2.594,4,1);
for(let k=0;k<12;k++)box(-12.083+k*.286,L+1.381,-1.353,.08,1.182,.158,'9ca9a1');
box(-11.045,L+.676,-1.287,1.711,.33,.127,deepglass);lettering('LAW',-11.039,L+.676,-1.21,.049,white,.685);
block(-10.516,L,-5.781,2.957,2.492,5,3);
block(-7.203,L,-5.611,2.767,2.714,5,5);
for(let k of [-1,1])box(-8.863,L+1.067,-5.561+k*.284,1.16,.467,.062,opal,.14);
box(-8.863,L+1.309,-5.56,1.16,.1,.656,ivory);
block(-7.016,L,-2.553,2.613,1.975,3,3);block(-4.932,L,-2.842,1.162,2.51,3,2);
for(let k=0;k<4;k++)block(-10.32+1.91*k,L,-8.281,1.65,1.594,k%2+3,2,.415);
lineTrees(-11.46,-7.302,-3.96,-7.368,9,L,.714,4);
tree(-16.328,L,-5.13,.6);tree(-16.154,L,-1.963,.433,1);
// H6 — terracotta screen, white truss and a subtly bowed photovoltaic roof.
block(-14.898,L,2.974,2.297,3.051,4,4,.512);
for(let k of [-1,1]){
 const pts=catmull([[-16.236,L+2.322,2.961+k*1.666],[-15.325,L+2.48,2.961+k*1.666],[-14.531,L+2.367,2.961+k*1.666],[-13.419,L+2.506,2.961+k*1.666]],4);
 if(k<0)archBand(pts,[0,0,3.332],silver);
 lines(pts,.055,white);
 for(let i=1;i<pts.length;i++)bar(add(pts[i-1],[0,-.017,0]),add(pts[i],[0,-.28,0]),.041,ivory)
}
panels(-14.82,L+2.455,3.07,5,6);
block(-14.237,L,6.155,1.436,1.924,3,0);
for(let i=0;i<3;i++){block(-12.106+3.04*i,L,8.585,2.672,1.312,2+(i===2?1:0),2,.411)}
// Village Green: layout reconstructed from Sam Crawford Architects' overhead photo.
// The turf runs DOWN from University Mall to Southern Drive, not along the Mall.
const vx=-9.125,vz=4.575,ground=.054;
function survey(px,pz){
 const x=(px-481)*.01347,z=(pz-406)*.01347;
 return [x*.98815+z*.1534,.076,z*.98815-x*.1534]
}
const perimeter=catmull([[374,195],[422,189],[613,216],[694,228],[723,252],[718,285],[655,442],[597,586],[579,624],[550,633],[437,617],[339,600],[306,578],[277,505],[281,351],[293,296],[319,248]].map(q=>survey(...q)),7,true);
const routeS=[0];
for(let i=1;i<perimeter.length;i++)routeS.push(routeS[i-1]+Math.hypot(...sub(perimeter[i],perimeter[i-1])));
function joggerAt(t){
 let s=(t%routeS.at(-1)+routeS.at(-1))%routeS.at(-1),i=1;while(i<routeS.length-1&&s>routeS[i])i++;
 let d=sub(perimeter[i],perimeter[i-1]);
 return [...vlerp(perimeter[i-1],perimeter[i],(s-routeS[i-1])/(routeS[i]-routeS[i-1])),Math.atan2(d[0],d[2])]
}
function fence(x1,z1,x2,z2,h,n,base=.05,wire=0){
 const pt=(u,y)=>[mix(x1,x2,u),y+base,mix(z1,z2,u)];
 for(let i=0;i<=n;i++)bar(pt(i/n,0),pt(i/n,h),.019,iron);
 bar(pt(0,h),pt(1,h),.015,iron);
 if(wire)for(let i=1;i<=wire;i++)bar(pt(0,i*h/(wire+1)),pt(1,i*h/(wire+1)),.006,'4b5d5c')
}
function court(px,pz,angle,half=false,cage=false){
 let [x,_,z]=survey(px,pz);
 local(x,0,z,angle,()=>{
  const len=half?.67:1.34,w=.644;
  floor(0,.042,0,w+.244,len+.167,'236db2',.054);
  floor(0,.049,0,w,len,'df6f9e',.035);
  for(let side of [-1,1]){
   box(side*w/2,.056,0,.015,.009,len,white);
   box(0,.056,side*len*.5,w,.01,.015,white);
   if(half&&side===-1)continue;
   const g=side*(len*.5-.099);
   ring(0,.061,g,.285,.285,.014,ivory,0,.011,13,side===1?PI:0,side===1?TAU:PI);
   for(let j of [-1,1])box(j*.076,.059,side*(len/2-.116),.014,.012,.234,white);
   box(0,.06,side*(len/2-.227),.151,.01,.013,white);
   cyl(0,.205,side*(len*.5+.052),.017,.329,navy);
   box(0,.331,g,.031,.031,.28,iron);box(0,.369,g,.211,.129,.024,white);
   box(0,.353,g-side*.015,.089,.057,.017,scarlet);box(0,.351,g-side*.024,.067,.041,.015,white);
   ring(0,.327,g-side*.058,.045,.045,.013,scarlet,.05,.016,9)
  }
  if(!half){
   ring(0,.057,0,.119,.119,.016,white,0,.008,12);box(0,.058,0,w,.01,.013,white)
  }
  if(cage){
   for(let k of [-1,1]){
    if(k>0)fence(-.429,k*(len/2+.085),.429,k*(len/2+.085),.516,4,.047,4);
    fence(k*.425,-len/2-.079,k*.425,len/2+.078,.472,6,.047,4)
   }
  }
 })
}
local(vx,L,vz,0,()=>{
 floor(.46,.018,0,9.44,6.43,'9bae69',.083);
 // Southern Drive and Science Road. Clear space between the track and the residences.
 floor(.21,.026,3.168,7.496,.301,'677073',.052);
 for(let x of [-1.047,-.423,.2,1.055]){floor(x,.04,3.039,.557,.024,ivory,.023)}
 for(let x of [-1.911,-.969,.754,1.72])car(x,.039,3.158,PI,choose([white,pewter,deepglass,coralRed]));
 floor(4.314,.029,.05,.431,6.122,'bda683',.042);
 for(let j of [-1,1])floor(4.314+j*.194,.041,.05,.026,6.122,ivory,.027);
 // Slightly mottled synthetic grass, not alternating mowing stripes.
 floor(0,ground,0,3.433,5.216,'337746',.069);
 for(let i=0;i<16;i++)floor(0,ground+.002,(i-7.5)*.324,3.41,.321,i%2?'398548':'3b8849',.025);
 const chalk='fff5d8',touch='e6bf53',tw=1.451,tl=2.236;
 for(let k of [-1,1]){
  box(k*tw,.069,0,.026,.016,tl*2,white);
  box(0,.069,k*tl,tw*2,.016,.031,white);
  box(k*1.538,.065,0,.015,.012,4.944,touch);
  box(0,.065,k*2.458,3.095,.012,.016,touch);
  box(0,.065,k*1.244,3.023,.012,.019,touch);
  for(let h of [.425,.998,1.975])for(let i=-3;i<=3;i++)box(i*.452,.065,h*k,.189,.011,.016,touch);
  for(let j of [-1,1]){
   for(let h of [.42,1.242,1.943])box(j*1.265,.065,h*k,.014,.012,.162,touch);
   for(let [w,d] of [[.845,.691],[.377,.239]])box(w*j,.071,(tl-d/2)*k,.023,.014,d,chalk)
  }
  for(let [w,d] of [[.845,.691],[.377,.239]])box(0,.071,(tl-d)*k,w*2,.014,.023,chalk);
  cyl(0,.071,1.776*k,.033,.021,white);
  ring(0,.069,1.776*k,.378,.378,.021,chalk,0,.018,11,k===1?3.79:.648,k===1?5.64:2.496);
  // Match-day goals, side stays and netting.
  for(let j of [-1,1]){
   box(.211*j,.169,k*tl,.027,.211,.026,white);bar([.211*j,.268,k*tl],[.211*j,.067,k*(tl+.182)],.017,ivory);
   box(.211*j,.069,k*(tl+.089),.018,.021,.187,white)
  }
  box(0,.267,k*tl,.449,.028,.026,white);
  for(let i=-3;i<=3;i++)bar([i*.055,.262,k*tl],[i*.055,.069,k*(tl+.172)],.009,'c5d5c9');
  for(let i=0;i<3;i++)box(0,.072+i*.065,k*(tl+.175-i*.057),.419,.011,.012,'c5d5c9');
  // Low black side rails and tall backstops, with a break at midfield for teams.
  fence(-1.711,k*2.615,1.711,k*2.615,.52,11,.051,4);
  for(let side of [-1,1])fence(side*1.709,k*.186,side*1.709,k*2.598,.136,7,.051,1);
  local(0,.076,k*2.526,k<0?PI:0,()=>tilt(pitch(-PI/2),()=>lettering('UNSW',0,0,0,.022,white,.219)));
  // Tall, raked sports luminaires.
  for(let side of [-1,1]){
   let x=side*1.809,z=k*1.898;
   cyl(x,.974,z,.024,1.891,'38454c');
   box(x,1.905,z,.123,.123,.451,iron);
   for(let j=-1;j<=1;j++)box(x-side*.05,1.912,z+j*.154,.101,.086,.127,'f2faff',.765)
  }
 }
 box(0,.073,0,2.925,.014,.026,white);ring(0,.073,0,.392,.392,.026,chalk,0,.015,29);
 cyl(0,.072,0,.031,.014,white);
 // The 500 m public path turns behind the stand and past the cafe.
 const rim=(h,w)=>perimeter.map((p,i)=>{
  const n=perimeter.length-1,q=unit(sub(perimeter[(i+1)%n],perimeter[(i-1+n)%n]));
  return [p[0]-w*q[2],h,p[2]+w*q[0]]
 });
 const strip=(a,b,col)=>{for(let i=1;i<a.length;i++)face(a[i-1],a[i],b[i],b[i-1],col,0,.89,up)};
 strip(rim(.052,-.13),rim(.052,.13),'dce0dc');
 strip(rim(.059,-.093),rim(.059,.093),'388bc2');
 let center=rim(.068,0);
 for(let i=1;i<center.length;i+=2)bar(center[i-1],center[i],.011,'a9d6e0',0,.006);
 // Social terrace, Moya Dodd Stand, gym and three-and-a-half multi-use courts.
 
 court(228,385,.29,false,true);court(244,501,.29,false,true);court(347,281,0,true);court(735,390,-.055);
 const [gx,,gz]=survey(333,409);
 floor(gx-.132,.048,gz,1.142,2.633,'6b994f',.038);
 for(let n=0;n<6;n++){
  const h=(n+1)*.064,xx=-1.858-n*.088;
  floor(xx,h+.058,.181,.099,2.3,'a9afaa',h+.05);
  for(let k=-1;k<=1;k++){
   let z=.181+k*.773;
   box(xx+.014,h+.075,z,.092,.04,.675,'ffb524',.145);
   for(let i=-3;i<=3;i++)box(xx-.035,h+.12,z+i*.096,.026,.089,.082,'f7b523',.147)
  }
 }
 for(let k of [-1,0,1]){
  let z=.181+.818*k;
  for(let side of [-1,1])bar([-2.388,.201,z+.347*side],[-2.317,.854,z+.316*side],.046,pewter);
  tilt(bank(.066,[-2.087,.879,z]),()=>{
   bevel(0,0,0,.796,.09,.809,.069,'778489','f8f8ed');
   box(.356,-.05,0,.054,.04,.739,cream,.437)
  })
 }
 for(let k of [-1,1])for(let n=0;n<4;n++){
  let h=.227-.048*n;
  floor(-2.048,h,.181+k*(1.212+n*.106),.501,.114,'739a46',h)
 }
 local(-2.167,.433,1.668,PI/2,()=>{box(0,0,0,.469,.292,.05,navy);lettering('1 1',0,0,.036,.032,gold,.624)});
 // Home Ground cafe: rounded ends on the eastern social terrace.
 local(2.178,0,-1.844,-.115,()=>{
  bevel(0,.217,0,.524,.365,1.041,.131,'6c5136',wood);
  bevel(0,.299,0,.538,.134,1.049,.129,deepglass,navy);
  bevel(0,.437,0,.692,.097,1.236,.233,'b4c5bf','efe5cb');
  box(-.266,.237,.006,.039,.128,.666,'ffb961',.617);
  for(let j=-2;j<=2;j++)box(-.33,.232,.216*j,.029,.413,.028,pewter)
 });
 local(-2.639,0,-2.743,-.732,()=>{
  box(0,.166,0,.761,.309,.804,'ad8155');box(0,.458,0,.735,.294,.797,'395b6c');
  for(let j=-2;j<=2;j++)box(j*.161,.457,.404,.036,.322,.046,ivory);
  box(0,.638,0,.871,.067,.949,'bdc2b6');box(0,.563,.437,.902,.064,.321,white)
 });
 // Bouldering ring, bars and exercise pads.
 floor(2.061,.042,-.535,.625,1.307,'337eb3',.033);
 for(let j=0;j<4;j++){
  const x=1.917+j%2*.253,z=-.82+Math.floor(j/2)*.429;
  cyl(x,.212,z,.021,.319,pewter);box(x,.377,z,.235,.036,.037,'4ad4ba')
 }
 ring(1.982,.495,-1.115,.184,.184,.04,'ad364f',.238,.046,13);
 for(let j of [-1,1])cyl(1.98+j*.153,.256,-1.116,.019,.453,'ce4e60');
 // Smaller athletic figures follow a tighter scale than pedestrians on the Mall.
 for(let [i,[x,z]] of [[-.67,-1.263],[.625,.664],[-1.088,.231],[.891,-1.277],[.613,-.346],[-.521,-.307],[-.161,-.036],[.062,1.53],[-.211,2.117],[.057,-1.93]].entries()){
  tilt([[.54,0,0],[0,.54,0],[0,0,.54],[x,.076,z]],()=>walker(0,0,0,i%2?PI:0,i%2?gold:'294a70',S(8.4*i),false,i))
 }
 gem(.083,.122,-.033,.078,.078,.079,white,.246);
 floor(3.094,.047,1.431,1.833,2.145,'78a54f',.047);
 // Miniature grass clusters and fallen flowers at the lawn's edge.
 for(let j=0;j<156;j++){
  const x=R(2.555,3.733),z=R(.78,2.168);
  if(((x-3.054)*2.83)**2+((z-1.466)*1.476)**2<1)continue;
  const c=j%13===0?'deb6eb':j%7===0?'e1d39a':choose(['5b9337','61993e','a3bd57','4c823f']);
  gem(x,.055,z,.026,.012,.017,c,.046);
  if(j%5===0)bar([x,.05,z],[x-.008,.075,z],.009,'497a39')
 }
 for(let j=0;j<5;j++)floor(2.398+j*.363,.05,1.435,.36,2.023,j%2?'7aa652':'79a34c',.011);
 bench(3.148,.048,.512,.01);
 tree(3.947,.047,.487,.408);tree(2.897,.047,.254,.271,1);
 for(let [x,z] of [[-3.733,-1.93],[-3.985,-.953],[3.881,-1.945],[3.927,-.67],[-3.701,2.628]])tree(x,.028,z,.597)
});
light(vx-1.92,L+1.49,vz+1.298,3.35);light(vx+1.825,L+1.398,vz-1.52,3.514);
rng=2884041786; // keep subsequent precincts reproducible across district revisions

// The Quad and its sunlit cloister.
block(-1.72,P,-8.118,3.014,1.975,4,2);
block(1.48,P,-8.139,2.574,1.713,3,0);
block(4.564,P,-8.184,2.186,1.829,4,2);
const qx=-.625,qz=-4.14;
local(qx,P,qz,0,()=>{
 floor(0,.036,0,5.52,5.137,'e3bf93');
 floor(0,.055,0,3.556,2.837,'7ca94f');
 for(let k of [0,1,2,3])local(0,0,0,k*PI/2,()=>{
  const wide=k%2===0,d=wide?2.091:2.318,len=wide?5.445:3.418;
  const n=wide?11:7;
  box(0,1.18,d,len,.979,.771,'c59763');box(0,1.737,d,len+.065,.139,.923,ivory);
  box(0,.716,d,len+.095,.137,.964,'bf784b');box(0,.362,d+.258,len,.718,.179,k===0?'755239':'986744');
  for(let j=0;j<n;j++){
   let u=len*((j+.5)/n-.5);box(u,.345,d-.38,.084,.667,.094,cream);
   box(u,.346,d+.38,.081,.657,.076,stone);
   for(let i of [-1,1])box(u,1.213,d+i*.404,.275,.593,.068,choose([glass,'315664','ffd99e']),R(.121,.617),.227)
  }
  if(k===0||k===2)for(let i of [-1,1])bench(1.126*i,.054,1.445,PI)
 });
 tree(1.37,.065,-1.14,.776);tree(-1.281,.068,1.001,.726,1);
 for(let i=0;i<6;i++)student(R(-.91,.786),.084,R(-1.1,1.1));
 local(-1.852,0,2.131,0,()=>{
  box(0,1.823,0,.697,3.646,.684,brick);
  for(let a of [-1,1])for(let b of [-1,1])box(a*.351,1.746,b*.349,.12,3.521,.116,stone);
  for(let h of [2.3,2.428,3.433,3.583])box(0,h,0,.938,.083,.925,ivory);
  for(let k=0;k<4;k++)local(0,0,0,k*PI/2,()=>{
   tilt(pitch(PI/2,[0,2.985,.365]),()=>cyl(0,0,0,.315,.08,'ffe7b1',.624));
   bar([0,2.985,.416],[.156,3.113,.417],.049,navy);bar([0,2.985,.414],[-.117,3.161,.415],.034,navy)
  });
  cone(0,3.608,0,.553,.677,.045,'486968',0,4,PI/4);cyl(0,4.27,0,.024,.309,brass)
 })
});
light(qx,P+.931,qz,2.729);
for(let x of [2.774,3.31,4.035])tree(x,P,-5.665,.883,2);
stair(3.586,6.32,P+.031,A+.025,-4.137,1.44,23,ash);
for(let x of [3.718,5.666])for(let z of [-3.285,-4.935])post(x,P+.091+clamp((x-3.586)/2.734)*1.37,z,1.087);
block(-2.031,P,2.768,2.552,2.485,3,3);block(1.603,P,2.143,3.675,1.752,4,1);
for(let i=0;i<10;i++)box(.067+i*.34,P+1.264,3.086,.091,1.409,.136,i%2?white:'dab267');
block(2.301,P,4.012,3.538,1.021,3,0);block(-1.199,P,5.74,4.146,1.947,3,2);
for(let j=0;j<13;j++)box(-3.162+j*.318,P+.97,6.741,.066,1.465,.154,cream);
block(-.263,P,8.263,4.989,1.42,2,2);
block(5.441,P,8.351,1.262,1.482,2,4);
lineTrees(-2.61,7.296,1.162,7.245,4,P,.587,4);
// School of Computer Science and Engineering, K17. White pilotis, glazed curtain wall, blue entry.
const cseAt=[3.104,P,5.928];
local(...cseAt,0,()=>{
 box(0,.249,0,2.895,.518,1.596,deepglass);
 for(let j=0;j<7;j++)box(-1.403+j*.462,.34,1.042,.091,.687,.095,ivory);
 box(0,1.364,0,3.246,1.436,1.99,'244b59');
 for(let k=0;k<4;k++)local(0,0,0,k*PI/2,()=>{
  let n=k%2?5:9,w=k%2?1.998:3.249,d=k%2?1.639:1.007;
  for(let i=0;i<n;i++){
   let u=((i+.5)/n-.5)*w;
   box(u-w/n*.5,1.328,d,.046,1.493,.091,ivory);
   for(let j=0;j<3;j++)box(u,.92+j*.419,d,w/n*.857,.327,.041,choose(['518693','4d8090','90adb4','ffd080']),R(.12,.681),.183)
  }
 });
 for(let i=0;i<4;i++)box(0,.704+.43*i,0,3.397,.066,2.123,silver);
 box(0,2.095,0,3.579,.137,2.311,ivory);
 box(.978,1.217,.834,.891,2.424,.663,'346079');box(.983,2.459,.837,.942,.093,.708,white);
 lettering('K17',.994,1.966,1.182,.069,gold,.737);
 box(-.728,.622,1.15,1.783,.234,.366,'102d4c');lettering('CSE',-.756,.628,1.346,.039,white,.737);
 panels(-.25,2.222,-.321,5,3)
});
light(3.355,1.735,7.001,2.137);totem(4.807,P,6.873,'K17');student(3.111,P,7.151);student(3.45,P,7.12);
// John Niland Scientia: split sandstone podium flanks the continuation of the Mall.
// Laminated tree columns share a top chord under sloping translucent canopies.
const scientia=[6.71,A,0];
for(let k of [-1,1]){
 box(6.626,1.714,k*2.337,3.721,1.166,1.467,'bb8154');
 for(let i=0;i<7;i++)for(let j=0;j<3;j++)box(4.749,1.041+j*.457,k*(1.749+i*.203),.101,.415,.192,tint(stone,R(.826,1.057)));
 box(6.987,A+.911,k*2.24,2.382,1.769,1.771,'cea172');
 box(7.151,A+1.788,k*2.265,2.429,.093,1.842,'8a6b57');
 box(6.883,A+1.424,k*2.271,2.389,.349,1.831,deepglass,.154,.16);
 for(let j=0;j<9;j++)box(5.643,A+.983,k*(1.478+j*.195),.097,1.791,.073,'8a5a37');
 for(let j=0;j<11;j++)box(6.015+j*.205,A+1.166,k*3.177,.069,1.46,.105,cream);
 for(let i=0;i<2;i++){
  let x=5.699+i*1.588,z=k*1.187;
  bar([x,A-.091,z],[x,A+.983,z],.185,'7e492e');
  for(let a of [-1,1])for(let b of [-1,1]){
   const tip=[x+.696*a,A+2.681-.185*a,z+.95*b];
   const basis=[x,A+.648,z];
   const mid=add(vlerp(basis,tip,.552),[.099*a,-.254,.123*b]);
   lines([basis,mid,tip],.116,'965c35');bar(add(mid,[0,-.155,0]),add(tip,[0,-.027,-.174*b]),.047,'d6955d')
  }
 }
 for(let j=0;j<7;j++){
  const z0=k*(.009+j*.35),z1=z0+k*.338;
  const point=(x,z)=>[x,A+2.657-(x-6.596)*.179-.043*abs(z),z];
  face(point(4.921,z0),point(8.264,z0),point(8.264,z1),point(4.921,z1),j%2?'78abac':'9dc4ba',.092,.231);
  bar(point(4.91,z0),point(8.32,z0),.043,white);
  for(let x of [4.925,5.669,6.516,7.364,8.242])bar(point(x,z0),point(x,z1),.074,navy)
 }
 for(let j of [0,1])box(7.398,A+1.074,k*(.807+j*.378),.055,2.137,.32,'d89a54',.603,.184);
 for(let i=0;i<4;i++)post(4.994+i*.876,i<2?P:A,3.354*k,.691);
 light(5.82,A+.978,1.366*k,2.473)
}
local(5.188,A+1.863,0,-PI/2,()=>{
 box(0,0,0,1.869,.663,.138,navy);box(0,.293,.083,1.857,.06,.029,amber,.9);lettering('UNSW',0,.014,.087,.082,white,.787)
});
for(let k of [-1,1]){
 for(let j=0;j<7;j++)tree(8.499+j*.53,A,.983*k,.807,2);
 for(let x of [8.445,9.839,11.763])bench(x,A,1.347*k,k<0?0:PI)
}
light(9.528,A+.95,.223,2.714);
// F21 Library. Paired concrete blade walls with closely spaced vertical slot windows.
const lib=[11.69,A,-3.122];
local(...lib,0,()=>{
 box(0,.814,0,4.226,1.653,3.011,'c4b292');
 for(let k=0;k<4;k++)local(0,0,0,k*PI/2,()=>{
  let d=k%2?2.121:1.517,n=k%2?8:12;
  for(let i=0;i<n;i++){
   let u=(i-(n-1)/2)*.342;
   box(u,.946,d,.252,.903,.054,'fbc072',R(.38,.77),.24);box(u+.157,.814,d,.09,1.542,.098,ivory)
  }
 });
 box(0,1.66,0,4.427,.155,3.294,ash);
 box(0,1.793,0,4.201,.132,3.022,'87a09b');
 box(-.223,3.715,-.273,2.86,4.429,1.841,'bba686');
 for(let k=0;k<4;k++)local(-.223,0,-.273,k*PI/2,()=>{
  let d=k%2?1.45:.936,w=k%2?1.887:2.937,n=k%2?7:11;
  for(let i=0;i<n;i++){
   let u=((i+.5)/n-.5)*w;
   box(u,3.636,d,.096,3.604,.119,'314956');
   for(let j=0;j<7;j++)if(rand()<.428)box(u,2.164+j*.46,d+.065,.079,.317,.029,'ffc87b',R(.445,.85),.229);
   box(u+.091,3.77,d+.045,.103,3.849,.14,i%3?'d7be99':'dec6a0')
  }
  box(0,5.838,d+.024,w,.831,.224,'dfcfb6');
  lettering('UNSW',0,5.876,d+.175,k%2?.089:.133,'243848',.151);
  box(0,6.137,d+.17,w*.94,.047,.045,'ffbf46',.866)
 });
 box(-.199,6.305,-.265,3.014,.114,2.062,'efdfbd');
 box(-.241,6.428,-.224,2.114,.147,1.33,'928e7b');
 for(let i=0;i<5;i++)box(-.92+i*.318,6.561,-.444,.238,.133,.443,'c2b497');
 box(0,.704,1.754,3.986,.127,.926,ivory);box(.161,.648,2.219,2.431,.112,.086,'ffbe51',.766);
 for(let k of [-1,1])box(k*1.786,.356,2.026,.076,.707,.075,pewter)
});
obstacle(11.46,8.476,-3.37,1.983);
local(10.943,A,3.534,0,()=>{
 floor(0,.036,0,4.782,4.876,'6e9a42');
 for(let i=0;i<7;i++)floor(-1.984+i*.656,.054,0,.649,4.528,i%2?'8fb451':'83ad4c',.03);
 tree(.98,.051,1.077,1.144,1);
 for(let i=0;i<11;i++)student(R(-1.832,.252),.066,R(-1.944,1.646));
 for(let i=0;i<4;i++){let x=-1.843+i*1.29;bench(x,.06,2.21,PI);post(x,.046,2.466,.958)}
});
light(11.662,A+1.258,-.671,2.259);light(11.987,A+1.088,4.5,3.03);
for(let b of [
 [7.603,-6.328,1.958,2.584,4,0],[10.123,-7.197,2.388,2.772,3,2],
 [13.229,-7.439,2.805,2.496,3,1],[15.641,-3.957,2.71,3.629,6,3],[16.442,-7.521,2.751,2.642,4,5],
 [18.764,-4.93,1.584,4.778,4,4],[18.363,-.695,2.052,2.765,4,0],[15.011,2.338,2.682,2.285,3,2],
 [18.08,3.249,2.235,3.871,3,4],[15.511,5.672,2.751,1.919,2,1],[7.544,5.191,1.452,2.519,3,3]
])block(b[0],A,b[1],...b.slice(2));
lineTrees(6.914,-8.926,19.086,-8.873,11,A,.814,3);
lineTrees(8.14,6.736,19.303,6.751,11,A,.638,4);
lineTrees(13.398,-.779,19.188,-1.616,7,A,.724,4);
lineTrees(8.841,-4.721,8.912,-1.773,4,A,.897,3);
for(let j=0;j<7;j++){
 let x=7.61+j*1.757;
 box(x,P+.066,8.352,1.417,.12,1.684,'4d6262');car(x,P+.138,8.22,PI/2,choose([white,white,scarlet,navy,ivory]));
 post(x+.683,P,7.924,.757)
}
for(let x of [-12.022,-7.474,-1.452,2.84,8.218,15.98])light(x,grade(x)+1.634,-6.087,3.169);
for(let x of [-14.151,-10.632,-2.48,3.81,8.31,14.808])light(x,grade(x)+1.312,3.359,2.945);
for(let i=0;i<30;i++){
 let x=R(-15.52,3.539),z=R(-8.812,8.964);
 if(x>-13.55&&x<-3.61&&z>1)continue;
 if(x>-.08&&x<2.43&&z<-1.713||x>-.14&&x<4.16&&z>5.868)continue;
 if(x>-4.92&&x<-3.432)continue;
 if(z>-.92&&z<.93)continue;
 if(x>-.983&&z>6.24)continue;
 if(z< -6.471&&z> -7.332||z>7.116&&z<7.532)hedge(x,grade(x),z,.729,.376)
}
B=terrain;


