/* All sound is made on the spot, no files. iPhones only let it start from a finished tap or a key press. */
let ac,out,echo,nz,crush,on=true;
export function setSound(v){on=v;if(out)out.gain.value=v?.8:0}
export function wake(){if(!on)return;try{const s=navigator.audioSession;if(s&&s.type!=='playback')s.type='playback'}catch{}
 try{if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();out=ac.createGain();out.gain.value=.8;const c=ac.createDynamicsCompressor();out.connect(c).connect(ac.destination);
   echo=ac.createDelay(1);echo.delayTime.value=.13;const f=ac.createGain(),w=ac.createGain(),lp=ac.createBiquadFilter();f.gain.value=.36;w.gain.value=.34;lp.type='lowpass';lp.frequency.value=3600;echo.connect(lp).connect(f).connect(echo);lp.connect(w).connect(out);
   nz=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=nz.getChannelData(0);let h=0;for(let i=0;i<d.length;i++){d[i]=Math.random()*2-1}
   crush=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const e=crush.getChannelData(0);for(let i=0;i<e.length;i++){if(i%7===0)h=Math.round((Math.random()*2-1)*5)/5;e[i]=h} /* held, stepped noise: the digital edge */
   const w0=ac.createBufferSource(),wf=ac.createBiquadFilter(),wg=ac.createGain(),lf=ac.createOscillator(),lg=ac.createGain();w0.buffer=nz;w0.loop=true;wf.type='bandpass';wf.frequency.value=420;wf.Q.value=.8;wg.gain.value=.035;lf.frequency.value=.11;lg.gain.value=220;lf.connect(lg).connect(wf.frequency);w0.connect(wf).connect(wg).connect(out);w0.start();lf.start()}
  if(ac.state!=='running')ac.resume().catch(()=>{})}catch{}}
export const state=()=>ac?.state||'none';
export function hush(v){try{if(ac)v?ac.suspend():ac.resume()}catch{}}
const ok=()=>ac&&ac.state==='running'&&on;
function env(g,n,v,a,d){g.gain.setValueAtTime(.0001,n);g.gain.exponentialRampToValueAtTime(v,n+a);g.gain.exponentialRampToValueAtTime(.0001,n+a+d)}
function noise(buf,t,d,v,f0,f1,q=1,type='bandpass',wet=0,a=.01,rate=1){const n=ac.currentTime+t,s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=buf;s.playbackRate.value=rate;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,n);f.frequency.exponentialRampToValueAtTime(f1,n+a+d);env(g,n,v,a,d);s.connect(f).connect(g).connect(out);if(wet){const w=ac.createGain();w.gain.value=wet;g.connect(w).connect(echo)}s.start(n,Math.random()*.4);s.stop(n+a+d+.03)}
function tone(t,f0,f1,d,v,type='sine',wet=0,a=.005){const n=ac.currentTime+t,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,n);o.frequency.exponentialRampToValueAtTime(f1,n+a+d);env(g,n,v,a,d);o.connect(g).connect(out);if(wet){const w=ac.createGain();w.gain.value=wet;g.connect(w).connect(echo)}o.start(n);o.stop(n+a+d+.03)}
function kaw(){const say=(t,d,p0,p1,p2,f0,f1,v)=>{const n=ac.currentTime+t,g=ac.createGain(),sh=ac.createWaveShaper(),c=new Float32Array(256);for(let i=0;i<256;i++)c[i]=Math.tanh((i/128-1)*5);sh.curve=c;const mod=ac.createOscillator(),mg=ac.createGain();mod.type='square';mod.frequency.value=74;mg.gain.value=130;mod.connect(mg);
   for(const k of[1,1.51]){const o=ac.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(p0*k,n);o.frequency.linearRampToValueAtTime(p1*k,n+d*.25);o.frequency.exponentialRampToValueAtTime(p2*k,n+d);mg.connect(o.frequency);o.connect(sh);o.start(n);o.stop(n+d+.05)}
   mod.start(n);mod.stop(n+d+.05);const h=ac.createBiquadFilter();h.type='highpass';h.frequency.value=500;sh.connect(h);for(const[m,q,a]of[[1,5,1],[2.3,7,.6]]){const b=ac.createBiquadFilter(),bg=ac.createGain();b.type='bandpass';b.Q.value=q;b.frequency.setValueAtTime(f0*m,n);b.frequency.exponentialRampToValueAtTime(f1*m,n+d);bg.gain.value=a;h.connect(b).connect(bg).connect(g)}
   env(g,n,v,.015,d);g.connect(out);const w=ac.createGain();w.gain.value=.7;g.connect(w).connect(echo);noise(nz,t,d*.8,v*.16,2600,1700,1.5)};
 say(0,.13,620,820,760,1500,1700,.6);say(.2,.62,700,1080,480,1750,900,1)}
let lastTink=0;
export function play(e){if(!ok())return;const r=.92+Math.random()*.16;switch(e.type){
 case'shoot':/* something big slicing through the air, slightly digital, slight echo */
  if(e.big){noise(nz,0,.3,.7,3200*r,240,1.1,'bandpass',.5,.035);noise(crush,0,.2,.2,2600*r,420,1.6,'bandpass',.7,.02);tone(0,190,48,.26,.42,'sine',.15);tone(0,1300*r,170,.17,.05,'square',.5)}
  else{noise(nz,0,.17,.4,4200*r,480,1.3,'bandpass',.45,.025);noise(crush,0,.12,.13,3600*r,700,1.8,'bandpass',.6,.015);tone(0,1500*r,260,.1,.028,'square',.4)}break;
 case'pop':/* higher, bell-like: a fireball undone */{const b=1318*[1,1.122,1.26,1.498][Math.floor(Math.random()*4)];[1,1.5,2,2.52,3].forEach((k,i)=>tone(i*.035,b*k,b*k*1.01,.55-i*.06,.13/(1+i*.3),'sine',.6));tone(0,b*4.1,b*2,.2,.03,'triangle',.7);noise(nz,0,.35,.16,7000,3000,.8,'highpass',.5);tone(0,150,50,.18,.25)}break;
 case'hit':tone(0,520*r,180,.09,.14,'triangle');noise(nz,0,.07,.18,1800,700,1);break;
 case'tink':{const n=ac.currentTime;if(n-lastTink<.05)break;lastTink=n;tone(0,2300*r,1900,.05,.045,'triangle')}break;
 case'weak':tone(0,880,220,.3,.2,'sawtooth',.4);noise(nz,0,.35,.4,2600,200,.8,'bandpass',.3);[0,.06,.12].forEach((t,i)=>tone(t,990*(1+i*.34),990*(1+i*.34),.2,.09,'triangle',.4));break;
 case'kill':if(e.kind==='small'){noise(nz,0,.15,.3,1500*r,200,.8);tone(0,700*r,120,.16,.14,'triangle',.2)}else{noise(nz,0,.7,.6,1800,90,.6,'lowpass',.4);tone(0,420,50,.75,.3,'sawtooth',.4);tone(.05,300,40,.7,.25)}break;
 case'inhale':noise(nz,0,.55,.1,300,1700,1.4,'bandpass',0,.4);break;
 case'spit':noise(nz,0,.42,.4,900,160,.7,'bandpass',.15,.02);tone(0,130,60,.35,.25,'sawtooth');break;
 case'turnaway':[0,.12,.24].forEach((t,i)=>tone(t,300-i*50,520-i*60,.3,.12,'sawtooth',.4));break;
 case'curl':noise(nz,0,.6,.35,500,2600,1.2,'bandpass',.3,.25);for(let i=0;i<9;i++)noise(nz,.08+i*.055,.03,.22,2600-i*120,900,3);tone(0,90,160,.7,.2,'triangle',.2,.2);break;
 case'growl':{const n=ac.currentTime,g=ac.createGain(),f=ac.createBiquadFilter(),lf=ac.createOscillator(),lg=ac.createGain();f.type='lowpass';f.frequency.setValueAtTime(260,n);f.frequency.linearRampToValueAtTime(900,n+.6);f.frequency.exponentialRampToValueAtTime(180,n+1.7);lf.frequency.value=23;lg.gain.value=26;lf.connect(lg);for(const k of[1,1.49,2.02]){const o=ac.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(52*k,n);o.frequency.linearRampToValueAtTime(74*k,n+.6);o.frequency.exponentialRampToValueAtTime(40*k,n+1.7);lg.connect(o.frequency);o.connect(f);o.start(n);o.stop(n+1.8)}lf.start(n);lf.stop(n+1.8);env(g,n,.5,.3,1.4);f.connect(g).connect(out);g.connect(echo);noise(nz,0,1.3,.25,300,120,.8,'bandpass',.3,.3)}break;
 case'chomp':{const k=Math.min(1,.4+e.near*.6);noise(nz,0,.05,.5*k,3400*r,900,1.4,'bandpass',.25,.002);tone(0,150,46,.16,.5*k,'triangle',.15);noise(nz,.02,.2,.25*k,700,140,.8,'lowpass')}break;
 case'recoil':tone(0,230,60,1,.35,'sawtooth',.5,.05);tone(.04,347,92,.9,.18,'sawtooth',.5,.05);noise(nz,0,.8,.5,1600,160,.7,'bandpass',.4);break;
 case'beaten':[0,3,7,10,15].forEach((s,i)=>tone(i*.1,294*2**(s/12),294*2**(s/12),.6,.13,'triangle',.5));break;
 case'swoosh':noise(nz,0,.35,.2,600,2400,1.2,'bandpass',.2,.12);break;
 case'dive':tone(0,500,1500,.4,.1,'sawtooth',.4);break;
 case'wave':if(e.kind===2){tone(0,95,58,1.1,.35,'sawtooth',.4,.1);noise(nz,0,1.1,.3,500,140,1.2,'bandpass',.4,.12)}else if(e.kind===1)[0,.08,.15,.25].forEach((t,i)=>tone(t,900+i*140,600,.09,.06,'sawtooth',.5));else{tone(0,700,1500,.22,.12,'sawtooth',.5);noise(nz,0,.5,.3,600,3400,1.4,'bandpass',.4,.2)}break;
 case'squeeze':tone(0,70,46,1.4,.45,'sawtooth',.3,.2);break;
 case'hurt':tone(0,220,45,.5,.5,'sawtooth',.2);noise(nz,0,.35,.5,900,100,.7,'lowpass');break;
 case'ward':[1800,2400,3100].forEach((f,i)=>tone(i*.03,f,f*.6,.3,.09,'triangle',.5));noise(nz,0,.4,.3,5000,900,.8,'bandpass',.4);break;
 case'block':tone(0,320,240,.16,.22,'triangle',.3);noise(nz,0,.1,.2,2400,900,2);break;
 case'parry':tone(0,340,900,.2,.13,'sawtooth',.5);break;
 case'reflect':[1,1.5,2.01].forEach(k=>tone(0,1050*k,1000*k,.5,.13,'triangle',.6));noise(nz,0,.16,.45,6000,1800,1,'bandpass',.5);tone(0,190,60,.2,.4);break;
 case'burst':noise(nz,0,.3,.4,1200,150,.7);break;
 case'kaw':kaw();break;
 case'eagle':[0,.05,.1,.15].forEach((t,i)=>tone(t,700*Math.pow(1.335,i),760*Math.pow(1.335,i),.25,.1,'triangle',.5));break;
 case'upgrade':[0,4,7,12,16].forEach((s,i)=>tone(i*.075,440*2**(s/12),440*2**(s/12),.42,.13,'triangle',.5));break;
 case'over':[0,-2,-5,-9].forEach((s,i)=>tone(.3+i*.24,330*2**(s/12),325*2**(s/12),.6,.17,'triangle',.5))}}
