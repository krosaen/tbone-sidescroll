/* The band. Five tracks always play in step; each has its own volume, so tracks can join and drop out.
   To use real stems later: play one looped file per track into bus[i] instead of the notes in step(). */
export const TRACKS=['Kick','Hats','Bass','Chords','Tune'];
const ROOTS=[45,41,48,43],            /* A F C G, one per bar */
 CHORDS=[[57,60,64],[57,60,65],[55,60,64],[55,59,62]],
 TUNE=[76,0,0,72,0,0,74,0,76,0,0,79,0,0,74,0, 72,0,0,69,0,0,72,0,74,0,72,0,69,0,0,0, 67,0,0,72,0,0,76,0,79,0,0,76,0,0,74,0, 74,0,0,71,0,0,67,0,71,0,74,0,79,0,0,0],
 hz=m=>440*2**((m-69)/12);
const mod=(a,n)=>((a%n)+n)%n;

let ac=null,bus=[],master,hiss,off=null,booked=[],muted=false;
export const on=()=>!!ac&&ac.state==='running';
export const exists=()=>!!ac;

/* iPhone: sound may only start from a finished tap, so this is called on every tap */
export function wake(){
 try{if(navigator.audioSession&&navigator.audioSession.type!=='playback')navigator.audioSession.type='playback'}catch{}
 if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
  try{ac=new A({latencyHint:'interactive'})}catch{return}
  const c=ac.createDynamicsCompressor();c.threshold.value=-14;c.ratio.value=4;master=ac.createGain();master.gain.value=muted?0:.9;master.connect(c).connect(ac.destination);
  bus=TRACKS.map((_,i)=>{const g=ac.createGain();g.gain.value=i?0:1;g.connect(master);return g});
  hiss=ac.createBuffer(1,ac.sampleRate*.4,ac.sampleRate);const d=hiss.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 if(ac.state!=='running')ac.resume().catch(()=>{})}

/* page clock -> audio clock. currentTime moves in small jumps, always a little behind, so follow the highest reading */
export function sync(){if(!on())return;const s=ac.currentTime-performance.now()/1000;off=off===null||off-s>.1||s>off?s:off-2e-6}
const latency=()=>Math.min(ac.outputLatency||ac.baseLatency||0,.25);
export function mute(m){muted=m;if(ac)master.gain.setTargetAtTime(m?0:.9,ac.currentTime,.02)}
export function layers(n,at){if(!ac)return;const t=Math.max(ac.currentTime,at!==undefined&&off!==null?at+off-latency():0);
 bus.forEach((b,i)=>{b.gain.cancelScheduledValues(ac.currentTime);b.gain.setTargetAtTime(i<n?1:0,i<n?t:ac.currentTime,i<n?.015:.05)})}
export function stop(){booked.forEach(o=>{try{o.stop()}catch{}});booked=[]}

function env(t,d,v,out){const g=ac.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+d);g.connect(out);return g}
function keep(o,t,d){o.start(t);o.stop(t+d+.03);booked.push(o);o.onended=()=>{booked=booked.filter(x=>x!==o)}}
function tone(out,t,f,d,v,type='sine',to=f,cut=0){const o=ac.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);if(to!==f)o.frequency.exponentialRampToValueAtTime(to,t+d*.6);
 let g=env(t,d,v,out);if(cut){const l=ac.createBiquadFilter();l.type='lowpass';l.frequency.value=cut;l.connect(g);g=l}o.connect(g);keep(o,t,d)}
function noise(out,t,d,v,f,type='highpass'){const o=ac.createBufferSource();o.buffer=hiss;const l=ac.createBiquadFilter();l.type=type;l.frequency.value=f;o.connect(l).connect(env(t,d,v,out));keep(o,t,d)}

/* k counts sixteenths from the start; at = page-clock seconds when it should be heard */
export function step(k,at,len,ands){if(!on()||off===null)return;let t=at+off-latency();if(t<ac.currentTime-.03)return;t=Math.max(t,ac.currentTime);
 const s=mod(k,16),bar=mod(Math.floor(k/16),4);
 if(s%4===0){tone(bus[0],t,165,.22,.95,'sine',48);noise(bus[0],t,.02,.25,2000)}
 /* once enemies land between beats, a woodblock marks the halfway points even when the hats are out */
 if(ands&&s%4===2)tone(master,t,1150,.06,.16,'triangle',900);
 if(s%2===0)noise(bus[1],t,s%4===2?.09:.035,s%4===2?.2:.13,8000);
 if(s===4||s===12){noise(bus[1],t,.16,.42,1500,'bandpass');tone(bus[1],t,210,.09,.25,'triangle',150)}
 if([0,3,6,8,11,14].includes(s))tone(bus[2],t,hz(ROOTS[bar]+(s===6||s===14?12:0)),len*2.2,.5,'sawtooth',undefined,620);
 if(s===2||s===7||s===10)for(const m of CHORDS[bar])tone(bus[3],t,hz(m),.3,.11,'square',undefined,1700);
 const m=TUNE[mod(k,64)];if(m)tone(bus[4],t,hz(m),.34,.2,'triangle')}

/* the player's own part: a punch, tuned to the chord playing now */
export function hit(q,k){if(!on())return;const t=ac.currentTime,c=CHORDS[mod(Math.floor(k/16),4)],n=c[mod(k>>1,3)];
 if(q==='off'){tone(master,t,110,.16,.4,'square',60,500);noise(master,t,.08,.2,500,'bandpass');return}
 noise(master,t,.09,q==='perfect'?.7:.45,900,'bandpass');tone(master,t,190,.13,.6,'sine',60);tone(master,t,hz(n+12),.28,q==='perfect'?.28:.16,'triangle');if(q==='perfect')tone(master,t,hz(n+24),.2,.09)}
export function hurt(){if(!on())return;const t=ac.currentTime;tone(master,t,240,.35,.4,'sawtooth',50,900);noise(master,t,.2,.3,300,'lowpass')}
export function cheer(){if(!on())return;[0,.07,.14].forEach((d,i)=>tone(master,ac.currentTime+d,hz([72,76,81][i]),.25,.12,'triangle'))}
