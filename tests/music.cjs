/* Deterministic event controller tests (not a replacement for real AudioContext).
 * Uses actual MP3 bytes and actual FFmpeg-decoded PCM; no browser downloads. */
'use strict';
const fs=require('fs'), vm=require('vm'), assert=require('assert').strict;
const {execFileSync}=require('child_process');
const {createHash}=require('crypto');
const original=fs.readFileSync('music/campus.mp3'),fragment=fs.readFileSync('dist/unsw-kensington.html','utf8').split('</script>')[1]+'</script>';
const script=fragment.match(/<script>\s*([\s\S]*?)<\/script>/)[1];
const buf=execFileSync('ffmpeg',['-v','error','-i','music/campus.mp3','-f','f32le','-'],{maxBuffer:2**25});
const pcm=new Float32Array(buf.buffer,buf.byteOffset,buf.length/4);
const duration=pcm.length/2/32000;
assert.equal(duration,47);
console.log('FFmpeg decoded',duration,'s,',pcm.byteLength,'bytes; fragment sha256',createHash('sha256').update(fragment).digest('hex'));
const sample=()=>{const data=[new Float32Array(pcm.length/2),new Float32Array(pcm.length/2)];
 for(let i=0;i<data[0].length;i++){data[0][i]=pcm[i*2];data[1][i]=pcm[i*2+1]}
 return {sampleRate:32000,duration,numberOfChannels:2,length:pcm.length/2,getChannelData:c=>data[c]};
};
function harness(failure='none'){
 const events={},run={ctx:0,convert:0,decodes:0,starts:0,buttons:0,suspends:0};
 let button;
 class Audio {
  constructor(opts){run.ctx++;this.state='suspended';run.audio=this;this.currentTime=0;this.destination={};}
  async resume(){this.state='running';this.onstatechange?.()}
  async suspend(){this.state='suspended';run.suspends++;this.onstatechange?.()}
  decodeAudioData(bytes,yes,no){
   assert.ok(Buffer.from(bytes).equals(original));run.decodes++;
   const reject=failure==='first-decode' && run.decodes===1;
   setTimeout(()=>reject?no(new Error('decode failed intentionally')):yes(sample()),25)
  }
  createGain(){return {connect(){},gain:{value:0,cancelScheduledValues(){},setValueAtTime(v){this.value=v},linearRampToValueAtTime(v,t){run.gain=this.value=v}}}}
  createBufferSource(){return run.s={connect(){},start(t,x){run.starts++;run.offset=x}}}
 }
 const document={
  createElement(tag){assert.equal(tag,'button');button={dataset:{},style:{},setAttribute(k,v){this[k]=v},addEventListener(k,v){events[k]=v}};return button},
  querySelector(k){assert.equal(k,'#ui .tools');return {append(x){assert.equal(x,button);run.buttons++}}},
  addEventListener(k,v){events[k]=v}
 };
 vm.runInNewContext(script,{document,window:{AudioContext:failure==='unavailable'?undefined:Audio},atob:s=>{run.convert++;return Buffer.from(s,'base64').toString('binary')},setTimeout,clearTimeout});
 assert.equal(run.ctx,0);assert.equal(run.convert,0);assert.equal(button.id,'music');assert.equal(button.dataset.state,'idle');assert.equal(button['aria-pressed'],'false');
 return {events,run,button,document};
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const {events:e,run:r,button:b,document:d}=harness();
 await e.click();assert.equal(b.dataset.state,'playing');assert.equal(b['aria-pressed'],'true');
 const s=r.s;
 assert.equal(s.loop,true);assert.equal(s.loopEnd-s.loopStart,46);assert.equal(r.offset,.5);
 assert.equal(s.loopStart,.5);assert.equal(s.loopEnd,46.5);assert.equal(r.gain,.42);
 for(let c=0;c<2;c++){
  const a=s.buffer.getChannelData(c),i=s.loopStart*32000,j=s.loopEnd*32000;
  assert.ok(Math.abs(a[i]-a[j])<1e-7);assert.equal(a[i+640],pcm[(i+640)*2+c]);
  console.log('seam channel',c,'delta',((a[i]-a[j-1])*.42).toFixed(7),'vs following sample',((a[j]-a[j-1])*.42).toFixed(7));
 }
 e.click();await wait(110);assert.equal(r.gain,0);assert.equal(r.audio.state,'suspended');assert.equal(b.dataset.state,'paused');
 await e.click();assert.equal(r.gain,.42);assert.equal(b.dataset.state,'playing');assert.equal(r.audio.state,'running');
 e.click();e.click();e.click();await e.click();await wait(120);assert.equal(b.dataset.state,'playing');assert.equal(r.audio.state,'running');
 d.hidden=true;e.visibilitychange();await wait(110);assert.equal(b.dataset.state,'paused');assert.equal(r.audio.state,'suspended');
 assert.equal(r.decodes,1);assert.equal(r.convert,1);assert.equal(r.ctx,1);assert.equal(r.starts,1);
 console.log('PASS: lazy, single native-loop handoff, pause/resume, cancellation race, hidden-tab suspend');
 const {events:x,run:y,button:z}=harness();
 x.click();assert.equal(z.dataset.state,'loading');x.click();await wait(120);assert.equal(z.dataset.state,'paused');assert.equal(y.starts,0);
 await x.click();assert.equal(z.dataset.state,'playing');assert.equal(y.decodes,1);assert.equal(y.starts,1);
 console.log('PASS: first-click cancellation while decode pending; reused completed PCM');
 const retry=harness('first-decode');
 await retry.events.click();assert.equal(retry.button.dataset.state,'error');assert.equal(retry.run.starts,0);assert.equal(retry.button['aria-pressed'],'false');
 await retry.events.click();assert.equal(retry.button.dataset.state,'playing');assert.equal(retry.run.starts,1);assert.equal(retry.run.decodes,2);
 const unavailable=harness('unavailable');await unavailable.events.click();assert.equal(unavailable.button.dataset.state,'error');
 console.log('PASS: decode failure, retry, unavailable AudioContext');
})().catch(e=>{console.error(e);process.exitCode=1});
