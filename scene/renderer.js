// Native WebGL2 renderer. No image uploads, font downloads, external imports or driver-specific extensions.
const G=gl,programs=[],textures=[],framebuffers=[],fboHandles=[];
const QUALITY={
 lite:    {pixel:[320,180],map:1024,name:'流畅'},
 standard:{pixel:[480,270],map:2048,name:'标准'},
 high:    {pixel:[640,360],map:2048,name:'高清'}
};
// Auto starts at standard, not the most expensive tier. Avoid pressure on very small devices.
const device=window.navigator||{};
const constrained=(device.deviceMemory>0&&device.deviceMemory<=2)||
 (device.maxTouchPoints>0&&device.hardwareConcurrency>0&&device.hardwareConcurrency<=4);
let mode='standard',tier='',lite=false,W,H,PW,PH,gb,staticMap,liveMap,rays,hdr,bloomA,bloomB,pixel,tiltFrame,pickF;
let lastShadow=-1e6,shadowFrames=0;
let updateAt=0,fps=0,windowFrames=0,windowRaf=0,windowMs=0,slowWindows=0,headroom=0,autoDrops=0;
function invalidateCache(){lastShadow=-1e6}
function resetRate(){fps=updateAt=windowFrames=windowRaf=windowMs=slowWindows=headroom=0}
function shader(kind,src,label){
 const sh=G.createShader(kind);G.shaderSource(sh,'#version 300 es\nprecision highp float;\nprecision highp int;\n'+src);G.compileShader(sh);
 if(!G.getShaderParameter(sh,G.COMPILE_STATUS))throw Error(label+': '+G.getShaderInfoLog(sh));
 return sh
}
const screenVS=`out vec2 uv;
void main(){uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(uv*2.-1.,0.,1.);}`;
function program(name,fs,vs=screenVS){
 let p=G.createProgram(),v=shader(G.VERTEX_SHADER,vs,name),f=shader(G.FRAGMENT_SHADER,fs,name);
 G.attachShader(p,v);G.attachShader(p,f);G.linkProgram(p);G.deleteShader(v);G.deleteShader(f);
 if(!G.getProgramParameter(p,G.LINK_STATUS))throw Error(name+': '+G.getProgramInfoLog(p));
 let loc={};for(let i=0;i<G.getProgramParameter(p,G.ACTIVE_UNIFORMS);i++){let n=G.getActiveUniform(p,i).name;loc[n.replace(/\[0\]$/,'')]=G.getUniformLocation(p,n)}
 programs.push(name);return {p,loc}
}
let U;
function use(prog){G.useProgram(prog.p);U=prog.loc}
function uni(n,x){if(U[n])G.uniform1f(U[n],x)}
function intU(n,x){if(U[n])G.uniform1i(U[n],x)}
function v3(n,x){if(U[n])G.uniform3fv(U[n],x)}
function v4(n,x){if(U[n])G.uniform4fv(U[n],x)}
function m4(n,x){if(U[n])G.uniformMatrix4fv(U[n],false,x)}
function tex(n,t,i){if(!U[n])return;G.activeTexture(G.TEXTURE0+i);G.bindTexture(G.TEXTURE_2D,t);intU(n,i)}
function texture(w,h,depth=false,linear=false,compare=false,owned=true){
 let t=G.createTexture();if(!t)throw Error('Texture allocation');if(owned)textures.push(t);G.bindTexture(G.TEXTURE_2D,t);
 G.texStorage2D(G.TEXTURE_2D,1,depth?G.DEPTH_COMPONENT24:G.RGBA8,w,h);
 for(let p of [G.TEXTURE_MIN_FILTER,G.TEXTURE_MAG_FILTER])G.texParameteri(G.TEXTURE_2D,p,linear?G.LINEAR:G.NEAREST);
 for(let p of [G.TEXTURE_WRAP_S,G.TEXTURE_WRAP_T])G.texParameteri(G.TEXTURE_2D,p,G.CLAMP_TO_EDGE);
 if(compare){G.texParameteri(G.TEXTURE_2D,G.TEXTURE_COMPARE_MODE,G.COMPARE_REF_TO_TEXTURE);G.texParameteri(G.TEXTURE_2D,G.TEXTURE_COMPARE_FUNC,G.LEQUAL)}
 return t
}
function fb(w,h,count=1,depth=false,linear=false,compare=false){
 const id=G.createFramebuffer(),color=[],targets=[];if(!id)throw Error('Framebuffer allocation');fboHandles.push(id);G.bindFramebuffer(G.FRAMEBUFFER,id);
 for(let i=0;i<count;i++){
  let t=texture(w,h,false,linear);color.push(t);targets.push(G.COLOR_ATTACHMENT0+i);G.framebufferTexture2D(G.FRAMEBUFFER,G.COLOR_ATTACHMENT0+i,G.TEXTURE_2D,t,0)
 }
 let z=depth?texture(w,h,true,compare,compare):null;
 if(z)G.framebufferTexture2D(G.FRAMEBUFFER,G.DEPTH_ATTACHMENT,G.TEXTURE_2D,z,0);
 G.drawBuffers(count?targets:[G.NONE]);if(!count)G.readBuffer(G.NONE);
 if(G.checkFramebufferStatus(G.FRAMEBUFFER)!==G.FRAMEBUFFER_COMPLETE)throw Error('Framebuffer '+w+'×'+h);
 framebuffers.push([w,h,count,!!depth]);return {id,w,h,z,color,t:color[0]}
}
function target(f,clear=false){
 G.bindFramebuffer(G.FRAMEBUFFER,f.id);G.viewport(0,0,f.w,f.h);
 if(clear){G.clearColor(0,0,0,0);G.clear(G.COLOR_BUFFER_BIT|G.DEPTH_BUFFER_BIT)}
}
// Render-target lifetime is a tier, not a frame. Noise, programs, VAOs and mesh buffers are shared.
function releaseTargets(){
 G.bindFramebuffer(G.FRAMEBUFFER,null);
 for(let i=0;i<8;i++){G.activeTexture(G.TEXTURE0+i);G.bindTexture(G.TEXTURE_2D,null)}
 G.activeTexture(G.TEXTURE0);
 for(const f of fboHandles)G.deleteFramebuffer(f);
 for(const t of textures)G.deleteTexture(t);
 fboHandles.length=textures.length=framebuffers.length=0
}
function allocateTargets(name){
 const preset=QUALITY[name],M=preset.map;
 [PW,PH]=preset.pixel;W=2*PW;H=2*PH;lite=name==='lite';
 if(canvas.width!==4*PW)canvas.width=4*PW;
 if(canvas.height!==4*PH)canvas.height=4*PH;
 if((Number.isFinite(G.drawingBufferWidth)&&G.drawingBufferWidth!==4*PW)||
    (Number.isFinite(G.drawingBufferHeight)&&G.drawingBufferHeight!==4*PH))throw Error('Drawing buffer limit');
 gb=fb(W,H,2,true);staticMap=fb(M,M,0,true,false,true);liveMap=fb(M/2,M/2,0,true,false,true);

 rays=fb(lite?PW/2:PW,lite?PH/2:PH,1,false,true);hdr=fb(W,H,1,false,true);
 const pair=(w,h)=>[fb(w,h,1,false,true),fb(w,h,1,false,true)];
 bloomA=pair(PW,PH);bloomB=lite?null:pair(Math.ceil(W/6),Math.ceil(H/6));
 pixel=fb(PW,PH);tiltFrame=fb(PW,PH);pickF=fb(1,1);
 tier=name;invalidateCache();shadowDirty=dirty=true
}
function changeTier(next){
 if(next!==tier){
  releaseTargets();
  try{allocateTargets(next)}
  catch(e){
   releaseTargets();
   if(next==='lite'||G.isContextLost())throw e;
   allocateTargets('lite');mode='lite';showTip('显存不足，已切换到流畅画质',3400)
  }
 }
 resetRate();fast=lite;qualityLock=false;
 document.body.classList.toggle('eco',lite);
 const q=$('quality');
 q.value=mode;q.title='画质：'+(mode==='auto'?'自动 · ':'')+QUALITY[tier].name+'  '+PW*4+'×'+PH*4;
 $('qLabel').textContent=mode==='auto'?'自动':QUALITY[tier].name;
 dirty=true
}
function chooseQuality(name){
 if(name!=='auto'&&!Object.prototype.hasOwnProperty.call(QUALITY,name))throw Error('Unknown quality: '+name);
 mode=name;autoDrops=0;
 changeTier(mode==='auto'?(constrained?'lite':'standard'):mode)
}
function quality(name){
 if(name!==undefined){chooseQuality(name);render()}
 return state()
}
function raySteps(){return lite?4:fast?8:16}
const noise=texture(256,256,false,true,false,false);let randomPixels=new Uint8Array(256*256*4);
for(let i=0;i<randomPixels.length;i++)randomPixels[i]=Math.floor(rand()*256);
G.texSubImage2D(G.TEXTURE_2D,0,0,0,256,256,G.RGBA,G.UNSIGNED_BYTE,randomPixels);
for(let p of [G.TEXTURE_WRAP_S,G.TEXTURE_WRAP_T])G.texParameteri(G.TEXTURE_2D,p,G.REPEAT);
// Canonical normals are face normals: this is a faceted model even at the closest zoom.
function canonical(type){
 let v=[];
 function poly(a,b,c,d,n){
  n=n||unit(cross(sub(b,a),sub(c,a)));for(let q of d?[a,b,c,a,c,d]:[a,b,c])v.push(...q,...n)
 }
 if(type==='cube'){
  for(let i=0;i<3;i++)for(let s of [-1,1]){
   const corner=(j,k)=>{let p=[];p[i]=s*.5;p[(i+1)%3]=j*.5;p[(i+2)%3]=k*.5;return p};
   poly(corner(-1,-1),corner(1,-1),corner(1,1),corner(-1,1),mul([X,up,Z][i],s))
  }
 }else if(type==='round'){
  const n=12,p=(i,h)=>[C(TAU*i/n)*.5,h,S(TAU*i/n)*.5];
  for(let i=0;i<n;i++){
   poly(p(i,-.5),p(i,.5),p(i+1,.5),p(i+1,-.5));
   for(let s of [-1,1])poly([0,s*.5,0],p(i,s*.5),p(i+1,s*.5),null,[0,s,0])
  }
 }else{
  let ico=[[0,.5,0],[0,-.5,0]];
  for(let j=0;j<10;j++){let a=j*PI/5;ico.push([.466*C(a),j%2?-.225:.225,.466*S(a)])}
  for(let j=0;j<10;j++){
   let p=i=>ico[i%10+2];poly(ico[j%2],p(j),p(j+2));poly(p(j),p(j+1),p(j+2))
  }
 }
 const b=G.createBuffer();G.bindBuffer(G.ARRAY_BUFFER,b);G.bufferData(G.ARRAY_BUFFER,new Float32Array(v),G.STATIC_DRAW);return {b,n:v.length/6}
}
const shapes={cube:canonical('cube'),round:canonical('round'),stone:canonical('stone')};
function attr(i,k,stride,offset,div=0){G.enableVertexAttribArray(i);G.vertexAttribPointer(i,k,G.FLOAT,false,stride*4,offset*4);G.vertexAttribDivisor(i,div)}
function mesh(data,stream=false){
 let entries=[];
 for(let kind of ['tri','cube','round','stone']){
  let a=data[kind],instanced=kind!=='tri',stride=instanced?19:13;if(!a.length&&!stream)continue;
  const vao=G.createVertexArray();G.bindVertexArray(vao);
  let buf=G.createBuffer();G.bindBuffer(G.ARRAY_BUFFER,buf);
  let staging;
  if(stream){staging=new Float32Array(stride*2048);G.bufferData(G.ARRAY_BUFFER,staging.byteLength,G.DYNAMIC_DRAW)}
  else G.bufferData(G.ARRAY_BUFFER,new Float32Array(a),G.STATIC_DRAW);
  if(instanced){
   attr(2,4,19,12,1);attr(3,3,19,16,1);for(let i=0;i<4;i++)attr(i+4,3,19,3*i,1);
   G.bindBuffer(G.ARRAY_BUFFER,shapes[kind].b);attr(0,3,6,0);attr(1,3,6,3)
  }else{attr(0,3,13,0);attr(1,3,13,3);attr(2,4,13,6);attr(3,3,13,10)}
  entries.push({vao,buf,kind,instanced,stride,n:a.length/stride,staging});
  if(!stream)a.length=0
 }
 G.bindVertexArray(null);return entries
}
const fixed=mesh(terrain),moving=mesh(mobile),particles=mesh(fx,true);
function updateFX(){for(let part of particles){
 let src=fx[part.kind];part.n=src.length/part.stride;if(src.length===0)continue;
 G.bindBuffer(G.ARRAY_BUFFER,part.buf);
 if(src.length>part.staging.length){part.staging=new Float32Array(src.length*2);G.bufferData(G.ARRAY_BUFFER,part.staging.byteLength,G.DYNAMIC_DRAW)}
 part.staging.set(src);G.bufferSubData(G.ARRAY_BUFFER,0,part.staging,0,src.length)
}}
function draw(parts){for(let part of parts)if(part.n){
 G.bindVertexArray(part.vao);intU('uInstance',part.instanced?1:0);
 if(part.instanced)G.drawArraysInstanced(G.TRIANGLES,0,shapes[part.kind].n,part.n);
 else G.drawArrays(G.TRIANGLES,0,part.n)
}G.bindVertexArray(null)}
const modelVS=`
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 paint;
layout(location=3) in vec3 props;
layout(location=4) in vec3 ex;
layout(location=5) in vec3 ey;
layout(location=6) in vec3 ez;
layout(location=7) in vec3 origin;
uniform mat4 uVP,rigs[11];
uniform float tm;
uniform int uInstance,mirror;
out vec3 vPos,vN;
out vec4 vC;
out float rough;
void main(){
 vec3 p=position,n=normal;
 if(uInstance==1){p=mat3(ex,ey,ez)*p+origin;
  n=normalize(mat3(ex/max(dot(ex,ex),1e-9),ey/max(dot(ey,ey),1e-9),ez/max(dot(ez,ez),1e-9))*n);}
 int m=int(props.y+.5);
 if(m>0&&m<=10&&m!=8){p=(rigs[m]*vec4(p,1.)).xyz;n=mat3(rigs[m])*n;}
 if(m==8||m==12){
  float s=props.z,f=tm*(m==8?1.85:1.49)-s*1.85+p.x*.69+p.z*.48;
  vec3 wind=vec3(.022+.052*sin(f),.024*sin(f*1.37),.034*cos(f+.6));
  p+=s*wind;n=normalize(n+vec3(-wind.y,.023,-wind.z)*s);
 }
 vPos=p;vN=n;vC=paint;rough=min(props.x,.963);
 if(mirror==1)p.y=-p.y;
 gl_Position=uVP*vec4(p,1.);
}`;
const litFns=`
uniform float night,tm,beacon;
uniform vec3 cam,sun;
uniform vec4 ripple;
float dusk(){return sin(3.14159*night);}
float stage(vec3 p,float e){
 float zone=fract(floor(p.x*.88)*.145+floor(p.y*1.49)*.137+floor(p.z*1.6)*.089);
 float s=mix(.46,.66,zone)-.13*step(.86,e);
 return max(smoothstep(s,s+.194,night),step(.995,e)*.13);
}
vec3 loadColor(vec3 p,vec3 c,float em,float rough){
 if(rough<.31 && em>.34 && em<.954 && c.r>c.b)
 c=mix(vec3(.316,.568,.644)*(.86+.21*em),c,max(.12,stage(p,em)));
 return c;
}`;
const shadowP=program('shadow',`void main(){}`,modelVS);
const gbufferP=program('gbuffer',`in vec3 vPos,vN;
in vec4 vC;
in float rough;
layout(location=0) out vec4 albedo;
layout(location=1) out vec4 surf;
uniform vec3 cam;uniform vec4 nearField;
void main(){
 if(nearField.w>0.&&vPos.y>.335&&dot(vPos-nearField.xyz,cam)>nearField.w)discard;
 vec3 n=normalize(vN);if(dot(n,cam)<0.)n=-n;
 albedo=vC;surf=vec4(n*.5+.5,rough);
}`,modelVS);
const worldFns=`
in vec2 uv;out vec4 result;
uniform mat4 inverseVP,lightVP;
uniform highp sampler2D depthTex,noiseTex;
uniform highp sampler2DShadow shadow0,shadow1;
uniform float scale;uniform int economy;
vec3 atDepth(vec2 st,float z){return (inverseVP*vec4(st*2.-1.,z*2.-1.,1.)).xyz;}
vec3 world(vec2 st){return atDepth(st,texture(depthTex,st).r);}
float shadow(vec3 p){
 vec3 q=(lightVP*vec4(p,1.)).xyz*.5+.5;
 if(any(greaterThan(abs(q.xy-.5),vec2(.498))))return 1.;
 return min(texture(shadow0,q),texture(shadow1,q));
}
float pcf4(highp sampler2DShadow map,vec3 q,float pix){
 vec2 o=vec2(pix*.54,pix*.24);
 return .25*(texture(map,q+vec3(o,0.))+texture(map,q-vec3(o,0.))
   +texture(map,q+vec3(-o.y,o.x,0.))+texture(map,q+vec3(o.y,-o.x,0.)));
}
float visibility(vec3 p,vec3 n){
 vec3 q=(lightVP*vec4(p+.022*n,1.)).xyz*.5+.5;
 if(any(greaterThan(abs(q.xy-.5),vec2(.497))))return 1.;
 q.z-=.00026+.00032*(1.-clamp(dot(n,sun),0.,1.));
 if(economy==1)return min(texture(shadow0,q),texture(shadow1,q));
 return min(pcf4(shadow0,q,1./float(textureSize(shadow0,0).x)),pcf4(shadow1,q,1./float(textureSize(shadow1,0).x)));
}
float bayer(ivec2 px){
 const int pattern[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);
 return (float(pattern[(px.x&3)+4*(px.y&3)])+.5)/16.-.5;
}
`;
const volumeP=program('volumetric',litFns+worldFns+`
uniform int marchCount;
void main(){
 float z=texture(depthTex,uv).r;
 if(z>.99999){result=vec4(0.);return;}
 vec3 p=atDepth(uv,z);
 float extent=min(23.,(10.-p.y)/max(.23,cam.y));
 vec3 delta=cam*max(0.,extent)/float(marchCount);float g=0.;
 for(int i=0;i<16;i++){
  if(i>=marchCount)break;
  vec3 q=p+(float(i)+.5)*delta;
  vec2 n=q.xz+.23*q.yy;
  float mist=.18+.48*texture(noiseTex,n*.0037+vec2(-.00173,.00071)*tm).x+.34*texture(noiseTex,n*.0118+vec2(.00098,-.00225)*tm).g;
  g+=mist*shadow(q)*max(0.,1.-.104*q.y);
 }
 g*=length(delta)*.0107;
 result=vec4(mix(vec3(1.,.81,.53),vec3(.22,.38,.7),night)*g*(1.+1.36*dusk()),1.);
}`);
const shades=program('deferred',litFns+worldFns+`
uniform sampler2D baseTex,normalTex,rayTex;
uniform vec4 lights[24],fxLight;
uniform int lightCount,portrait;

uniform vec3 rt,viewUp;
float ao12(vec3 p,vec3 n){
 float tot=0.;
 const vec2 stepV=vec2(-.7373689,.67549);vec2 dir=vec2(.96,.28);
 for(int i=0;i<12;i++){
  if(economy==1&&i>=4)break;
  vec2 offset=dir*(.068+float(i)*(economy==1?.1185:.0395))/scale/vec2(textureSize(depthTex,0));
  vec3 d=world(uv+offset)-p;float d2=dot(d,d);
  tot+=max(dot(d,n)-.022,0.)*inversesqrt(.00012+d2)*max(0.,1.-d2*1.36);
  dir=mat2(stepV.x,stepV.y,-stepV.y,stepV.x)*dir;
 }
 return 1.-min(.46,(economy==1?.372:.124)*tot);
}
vec3 ambientSky(){
 vec2 st=uv;if(portrait==1)st=vec2(1.-uv.y,uv.x);
 float y=st.y;
 vec3 day=mix(vec3(.968,.912,.758),vec3(.572,.772,.765),smoothstep(-.09,1.11,y));
 day=mix(day,vec3(.996,.873,.669),dusk()*.44*(1.-y));
 vec3 moon=mix(vec3(.238,.206,.334),vec3(.051,.089,.193),smoothstep(-.07,1.,y));
 vec3 clr=mix(day,moon,smoothstep(.27,.94,night));
 clr+=dusk()*.067*vec3(.98,.39,.18);
 vec2 q=st-vec2(.32,.66);clr+=.092*exp(-dot(q,q)*7.)*mix(vec3(1.,.85,.45),vec3(.26,.43,.61),night);
 vec3 p=atDepth(uv,.5);p-=cam*(p.y+1.217)/max(.001,cam.y);
 vec2 b=abs(p.xz)-vec2(20.03,9.43);float sd=length(max(b,0.))+min(max(b.x,b.y),0.)-1.53;
 clr*=1.-.25*exp(-max(sd,0.)*.94)-.15*exp(-max(sd,0.)*.196);
 vec2 pix=floor(gl_FragCoord.xy*.5);float star=texture(noiseTex,(pix+.5)/256.).z;
 clr+=vec3(.41,.55,.84)*step(.998,star)*night*night*max(0.,y-.22);
 return clr;
}
float falloff(vec3 q,float r){float d=length(q);return pow(max(0.,1.-d*d/(r*r)),2.);}
void main(){
 float z=texture(depthTex,uv).r;
 if(z>.99999){result=vec4(ambientSky()*.5,1.);return;}
 vec3 p=atDepth(uv,z);vec4 al=texture(baseTex,uv),surf=texture(normalTex,uv);
 float rough=surf.a;
 vec3 n=normalize(surf.rgb*2.-1.);float vis=visibility(p,n);
 float emit=stage(p,al.a)*al.a;
 vec3 base=loadColor(p,al.rgb,al.a,rough),col;float farAway=smoothstep(14.,21.,abs(p.x));
 float grain=bayer(ivec2(gl_FragCoord.xy)/2)*.02;
 {
  float ao=ao12(p,n),nl=max(0.,dot(n,sun));
  vec3 sky=mix(vec3(.488,.584,.696),vec3(.222,.253,.394),night);
  vec3 key=mix(vec3(.78,.675,.49),vec3(.197,.236,.362),night);
  key+=dusk()*vec3(.235,.041,-.029);
  float diffuse=nl*vis;
  vec3 li=(sky*(.68+.328*n.y)+key*diffuse+vec3(.062,.044,.032)*(1.-night))*ao;
  float intensity=dot(li,vec3(.273,.614,.113));
  float q=floor(clamp(intensity/1.32+grain,0.,1.)*7.+.5)/7.*1.32;
  li*=max(.081,q)/max(.061,intensity);
  col=base*li;
  float shininess=mix(64.,8.,rough);
  float spec=pow(max(0.,dot(n,normalize(cam+sun))),shininess)*vis;
  col+=mix(vec3(1.,.869,.568),vec3(.473,.742,.927),night)*spec*.571*pow(1.-rough,2.);
  col+=base*emit*1.257*mix(vec3(1.),vec3(1.029,.909,.722),smoothstep(.1,.48,base.r-base.b));
  float rim=pow(1.-max(0.,dot(cam,n)),3.)*(1.-rough)*.153;col+=rim*vec3(.56,.832,1.);
 }
 vec3 warm=vec3(0.);
 if(night>.151){
  for(int i=0;i<24;i++){
   if(i>=lightCount)break;
   vec4 l=lights[i];vec3 d=l.xyz-p;
   float f=falloff(d,l.w)*smoothstep(.16,.62,night);
   warm+=vec3(1.,.557,.181)*f*(.218+.611*max(0.,dot(n,normalize(d))));
  }
 }
 float d=distance(p,ripple.xyz);
 float ring=(1.-smoothstep(.043,.213,abs(d-4.21*ripple.w)))*exp(-2.*ripple.w)*(1.-smoothstep(5.3,6.,d));
 col+=ring*vec3(1.,.781,.281);
 float ceremony=falloff(p-vec3(5.743,2.627,0.),4.298);
 col+=warm+vec3(1.,.486,.116)*ceremony*beacon*.916;
 col+=vec3(1.,.557,.293)*falloff(p-fxLight.xyz,1.76)*fxLight.w;
 col+=night*(vec3(.197,.139,.061)*falloff(p-vec3(11.48,7.79,-3.27),3.114)+vec3(.12,.065,.134)*falloff(p-vec3(11.853,3.606,4.867),3.311));
 col+=texture(rayTex,uv).rgb;
 vec3 haze=mix(vec3(.758,.852,.878),vec3(.134,.205,.365),night);
 float air=smoothstep(5.,19.,-dot(cam,p))*.206+farAway*.153;
 col=mix(col,haze,air*(1.-emit*.505));
 result=vec4(max(col,vec3(0.))*.5,1.);
}`);


const extract=program('bloom cutoff',`
in vec2 uv;out vec4 result;uniform highp sampler2D inputTex;uniform int divisor;
void main(){ivec2 b=ivec2(gl_FragCoord.xy)*divisor;vec3 sum=vec3(0.),top=vec3(0.);
 for(int y=0;y<6;y++){if(y>=divisor)break;
  for(int x=0;x<6;x++){if(x>=divisor)break;
   vec3 c=texelFetch(inputTex,min(b+ivec2(x,y),textureSize(inputTex,0)-ivec2(1)),0).rgb*2.;
   float l=max(c.r,max(c.g,c.b));
   vec3 glow=c*max(l-.8,0.)/max(l,.001);sum+=glow;top=max(top,glow);
  }
 }
 result=vec4(mix(sum/float(divisor*divisor),top,.189),1.);
}`);
const gauss=program('separable gaussian',`
in vec2 uv;out vec4 result;uniform sampler2D inputTex;uniform vec2 direction;
void main(){
 vec3 c=texture(inputTex,uv).rgb*.227027;
 c+=.316216*(texture(inputTex,uv+direction*1.384615).rgb+texture(inputTex,uv-direction*1.384615).rgb);
 c+=.07027*(texture(inputTex,uv+direction*3.230769).rgb+texture(inputTex,uv-direction*3.230769).rgb);
 result=vec4(c,1.);
}`);
const compose=program('pixel resolve',`
in vec2 uv;out vec4 result;
uniform highp sampler2D inputTex,depthTex,nearBloom,farBloom;
uniform float night,scale;uniform int economy;
float nearZ(ivec2 p){
 p=clamp(p,ivec2(0),textureSize(depthTex,0)-ivec2(2));return min(min(texelFetch(depthTex,p,0).x,texelFetch(depthTex,p+ivec2(1,0),0).x),min(texelFetch(depthTex,p+ivec2(0,1),0).x,texelFetch(depthTex,p+ivec2(1),0).x));
}
void main(){
 ivec2 p=ivec2(gl_FragCoord.xy)*2;
 vec3 a=texelFetch(inputTex,p,0).rgb,b=texelFetch(inputTex,p+ivec2(1,0),0).rgb,c=texelFetch(inputTex,p+ivec2(0,1),0).rgb,d=texelFetch(inputTex,p+ivec2(1),0).rgb;
 vec3 col=(a+b+c+d)*.5,peak=max(max(a,b),max(c,d))*2.;
 col=mix(col,peak,smoothstep(.82,1.36,max(peak.r,max(peak.g,peak.b)))*.544);
 float z=nearZ(p),right=nearZ(p+ivec2(2,0)),left=nearZ(p-ivec2(2,0)),up=nearZ(p+ivec2(0,2)),down=nearZ(p-ivec2(0,2));
 float thresh=scale*7./110.,edge=smoothstep(thresh,thresh*2.17,max(max(left,right),max(up,down))-z);
 float rim=smoothstep(thresh,thresh*1.81,up-z);
 col*=1.-edge*.266;
 col+=rim*vec3(.132,.108,.063)*(1.-.52*night);
 vec3 bloom=texture(nearBloom,uv).rgb*(economy==1?.932:.644);
 if(economy==0)bloom+=texture(farBloom,uv).rgb*.484;
 col+=bloom*(.293+night*1.279);
 // A shallow shoulder retains hue near bright white, unlike per-channel hard clipping.
 col=clamp(min(col,vec3(.817))+.19*(1.-exp(-max(col-.817,0.)*5.73)),0.,1.);
 result=vec4(col,z);
}`);
const tiltShift=program('tilt shift',`
in vec2 uv;out vec4 result;
uniform mat4 inverseVP;uniform vec3 focus,cam;uniform float tiltStrength;
uniform highp sampler2D inputTex,depthTex;uniform float scale;uniform int economy;
void main(){
 vec4 center=texture(inputTex,uv);float z=texture(depthTex,uv).r;
 if(z>.99999){result=vec4(center.rgb,1.);return;}
 vec3 p=(inverseVP*vec4(uv*2.-1.,z*2.-1.,1.)).xyz;
 float d=dot(p-focus,normalize(vec3(cam.x,0.,cam.z)))+.7*(p.y-focus.y);
 float radius=3.*smoothstep(4.,18.,abs(d));
 if(radius<.49){result=vec4(center.rgb,1.);return;}
 vec3 c=center.rgb*2.45;float w=2.45;
 const vec2 turn=vec2(-.7373689,.67549);vec2 a=vec2(.87,.493);
 for(int i=0;i<15;i++){
  if(economy==1&&i>=6)break;
  vec2 st=uv+round(a*radius*sqrt((float(i)+.5)/(economy==1?6.:15.)))/vec2(textureSize(inputTex,0));
  float z2=texture(depthTex,st).r;
  if(abs(z2-z)*110.<max(.38,scale*radius*6.74)){
   float sum=1.-.036*float(i);
   c+=texture(inputTex,st).rgb*sum;w+=sum;
  }
  a=mat2(turn.x,turn.y,-turn.y,turn.x)*a;
 }
 // The kernel stays on the pixel grid. Mixing amounts gives useful strength below one-pixel radii.
 result=vec4(mix(center.rgb,c/w,tiltStrength),1.);
}`);
const depthProbe=program('read depth',`
out vec4 result;uniform highp sampler2D depthTex;uniform vec2 probe;
void main(){
 uint q=uint(texture(depthTex,probe).x*16777215.);
 result=vec4(float((q>>16u)&255u),float((q>>8u)&255u),float(q&255u),255.)/255.;
}`);
const sunCam=ortho(36,57,53,50,[0,1.6,0],53),rigData=new Float32Array(16*11);
let cam,aspect,rotated=false,coverW=0,coverH=0,frameWidth=54,frameHeight=30.375,fast=false,qualityLock=false;
let timestamp=0,clock=0,frame=0,dragging=false,hold=false,twilight=.13,phase=0,desiredLight=.13,fly=null,tourTime=-1,tip='',swing=-100,fireTick=-1,paused=false,hidden=false,dirty=true;
let pulse=[0,0,0,100],glowFX=[0,0,0,0],ceremonyLight=0,opening=0;
const defaultView={az:25,el:32,width:50,target:[0,1.4,0]};
const tiltKey='unsw-kensington.tilt.v1';
let tiltLevel=35;
function setTilt(level,persist=false){
 const n=Number(level);
 if(!Number.isFinite(n))return;
 tiltLevel=clamp(Math.round(n),0,100);
 const slider=$('tilt'),label=tiltLevel+'%';
 slider.value=String(tiltLevel);slider.setAttribute('aria-valuetext',tiltLevel?label:'0%，已关闭');
 $('tiltValue').textContent=label;
 // Browsers may isolate or disable localStorage on file:// and in private windows.
 if(persist){try{window.localStorage.setItem(tiltKey,String(tiltLevel))}catch{}}
}
try{
 const saved=window.localStorage.getItem(tiltKey);
 if(saved!==null&&saved.trim()!=='')setTilt(saved)
}catch{}
setTilt(tiltLevel);
let camera={...defaultView},wanted={...camera};
function size(){
 let w=innerWidth,h=innerHeight,ratio=w/h;aspect=ratio;rotated=ratio<.86;
 if(!rotated){
  coverW=Math.max(w,h*16/9);coverH=coverW*9/16;
  canvas.style.width=coverW+'px';canvas.style.height=coverH+'px';
  canvas.style.transform='translate(-50%,-50%)'
 }else{
  coverW=Math.max(w,h*9/16);coverH=coverW*16/9;
  canvas.style.width=coverH+'px';canvas.style.height=coverW+'px';
  canvas.style.transform='translate(-50%,-50%) rotate(-90deg)'
 }
 dirty=true
}
function configure(){
 let width=camera.width;
 // Retain the specified composition at 16:9; recover every cropped degree on squarer views.
 let fitX=coverW/innerWidth,fitY=coverH/innerHeight;
 let k=rotated?fitX*1.672:Math.max(fitX,fitY);
 frameWidth=width*k;frameHeight=frameWidth*9/16;
 let V=ortho(camera.az,camera.el,frameWidth,frameHeight,camera.target,55);
 if(rotated){
  // CSS -90° maps GL +x to screen up, GL +y to screen left.
  let rr=V.u,uu=mul(V.r,-1),dd=V.d,o=camera.target;
  let x=mul(rr,2/frameWidth),y=mul(uu,2/frameHeight),z=mul(dd,-1/55);
  V.m=new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,o),-dot(y,o),-dot(z,o),1]);
  V.inv=mat([mul(rr,frameWidth*.5),mul(uu,frameHeight*.5),mul(dd,-55),o])
 }
 cam=V
}
function project(pt){
 let v=cam.m,q=sub(pt,camera.target);
 let x=dot(q,cam.r),y=dot(q,cam.u);
 let unit=coverW/(rotated?frameHeight:frameWidth);
 return [innerWidth*.5+x*unit,innerHeight*.5-y*unit]
}
function pick(x,y){
 const ndx=(x-innerWidth*.5)/coverW,ndy=(innerHeight*.5-y)/coverH;
 const u=.5+(rotated?ndy:ndx),v=.5+(rotated?-ndx:ndy);
 target(pickF);use(depthProbe);tex('depthTex',gb.z,0);G.uniform2f(U.probe,u,v);screenDraw();
 let rgba=new Uint8Array(4);G.readPixels(0,0,1,1,G.RGBA,G.UNSIGNED_BYTE,rgba);
 let z=(rgba[0]*65536+rgba[1]*256+rgba[2])/16777215;
 if(z>.99993)return null;
 let q=cam.inv,a=u*2-1,b=v*2-1,c=z*2-1;
 return [q[0]*a+q[4]*b+q[8]*c+q[12],q[1]*a+q[5]*b+q[9]*c+q[13],q[2]*a+q[6]*b+q[10]*c+q[14]]
}
function screenDraw(){G.bindVertexArray(null);G.drawArrays(G.TRIANGLES,0,3)}
const lampBuffer=new Float32Array(24*4);
function globals(){
 uni('tm',clock);uni('night',twilight);uni('beacon',ceremonyLight);
 uni('scale',frameWidth/W);v3('cam',cam.d);v3('sun',sunCam.d);v3('rt',cam.r);v3('viewUp',cam.u);
 v4('ripple',pulse);v4('fxLight',glowFX);
 m4('inverseVP',cam.inv);m4('lightVP',sunCam.m);
 intU('portrait',rotated?1:0);intU('economy',lite?1:0)
}
function geometry(shader,v,mirror=0){
 use(shader);globals();m4('uVP',v.m);m4('rigs',rigData);intU('mirror',mirror)
}
function shadowPass(f,parts){
 target(f,true);geometry(shadowP,sunCam);G.enable(G.POLYGON_OFFSET_FILL);G.polygonOffset(1.1,1.65);
 for(let p of parts)draw(p);
 G.disable(G.POLYGON_OFFSET_FILL)
}
function screenTex(){
 tex('depthTex',gb.z,0);tex('noiseTex',noise,1);tex('shadow0',staticMap.z,2);tex('shadow1',liveMap.z,3)
}
function bloom(arr,k){
 target(arr[0]);use(extract);intU('divisor',k);tex('inputTex',hdr.t,0);screenDraw();
 for(let j=0;j<2;j++){use(gauss);target(arr[1-j]);tex('inputTex',arr[j].t,0);G.uniform2f(U.direction,j===0?1/arr[0].w:0,j===1?1/arr[0].h:0);screenDraw()}
}
let shadowDirty=true;
function render(){
 configure();animateGeometry();G.enable(G.DEPTH_TEST);G.depthMask(true);G.depthFunc(G.LESS);
 if(shadowDirty){shadowPass(staticMap,[fixed]);shadowDirty=false;invalidateCache()}
 // Lite shares the live depth atlas for two 30 Hz presentation intervals. A moving span always refreshes.
 if(!lite||clock-lastShadow>=.0665||clock<lastShadow||opening>.001){
  shadowPass(liveMap,lite?[moving]:[moving,particles]);lastShadow=clock;shadowFrames++
 }
 target(gb,true);geometry(gbufferP,cam);v4('nearField',[...camera.target,atBirds()?.861:0]);draw(fixed);draw(moving);draw(particles);
 G.disable(G.DEPTH_TEST);
 target(rays);use(volumeP);globals();screenTex();intU('marchCount',raySteps());screenDraw();
 target(hdr);use(shades);globals();screenTex();
 tex('baseTex',gb.color[0],4);tex('normalTex',gb.color[1],5);tex('rayTex',rays.t,7);
 intU('lightCount',Math.min(24,lights.length));v4('lights',lampBuffer);
 screenDraw();
 bloom(bloomA,2);if(bloomB)bloom(bloomB,6);
 target(pixel);use(compose);globals();tex('inputTex',hdr.t,0);tex('depthTex',gb.z,1);
 tex('nearBloom',bloomA[0].t,2);tex('farBloom',(bloomB||bloomA)[0].t,3);screenDraw();
 finishPixels();dirty=false;updateHUD()
}
// Retain the sharp composited colour and depth. A slider change only needs this final stage,
// so scrubbing works while paused without redoing geometry, changing the camera or stepping time.
function finishPixels(){
 if(tiltLevel>0){
  target(tiltFrame);use(tiltShift);globals();uni('tiltStrength',tiltLevel*.01);
  v3('focus',camera.target);
  tex('inputTex',pixel.t,0);tex('depthTex',gb.z,1);screenDraw()
 }
 G.bindFramebuffer(G.READ_FRAMEBUFFER,tiltLevel>0?tiltFrame.id:pixel.id);G.bindFramebuffer(G.DRAW_FRAMEBUFFER,null);
 G.blitFramebuffer(0,0,PW,PH,0,0,PW*4,PH*4,G.COLOR_BUFFER_BIT,G.NEAREST);G.bindFramebuffer(G.FRAMEBUFFER,null);
 frame++
}

