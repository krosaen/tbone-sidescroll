/* Rules. Every enemy is a note: it hops one step per beat and lands on the gold line exactly on its note.
   Tap it then: knocked out, and the band grows. Tap it off the beat: half damage, and you lose a track.
   Let it through: you lose a heart and a track. */
import * as M from './music.js';
import * as S from './scene.js';
import {LOOKS,PRINTS,build,available,shrink} from './looks.js';
const $=i=>document.getElementById(i),clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,ease=t=>t*t*(3-2*t),q=new URLSearchParams(location.search),bot=q.has('bot');

/* ---- rhythms: two-bar phrases, in beats from the start of the phrase ---- */
const LEVELS=[
 {name:'Steady',p:[[0,2,4,6],[0,2,4,5,6]]},
 {name:'Walking',p:[[0,1,2,4,5,6],[0,1,2,3,4,6]]},
 {name:'Blue lands between beats',p:[[0,2,4.5,6],[0,1.5,4,5.5]]},
 {name:'Three three two',p:[[0,1.5,3,4,6],[0,1.5,3,4,5.5,7]]},
 {name:'Off the beat',p:[[.5,2,3.5,5,6.5],[.5,1.5,2.5,4.5,5.5,6.5]]},
 {name:'Clave',p:[[0,1.5,3,5,6],[1,2,4,5.5,7]]},
 {name:'Double time',p:[[0,1,1.5,2,4,5,5.5,6],[0,.5,1,3,4,4.5,5,7]]},
 {name:'Syncopated',p:[[0,.75,1.5,2.5,3,4,4.75,5.5,6.5],[0,.75,2,2.75,3.5,4.5,5.25,6,7]]}];
/* phrases before the next rhythm; "beats" never leaves the first two, which are all on the beat */
const PACE={beats:6,gentle:6,fast:3},offbeat=n=>Math.abs(n-Math.round(n))>.01;
const INTRO=8,TRAVEL=4,STEP=(S.RIM-S.LINE)/TRAVEL,REACH=1.25,PAIRS=LEVELS.length-2;
/* seconds either side of the beat that still count; set by "Timing window" */
const good=()=>cfg.window/1000,perfect=()=>good()*.45,GAP=.45;

/* ---- settings ---- */
const KEY='popup-proto-v1',cfg={look:'engraving',print:'none',cue:'ring',light:'count',pairs:false,next:true,pace:'gentle',window:180,drift:4,bpm:100,offset:0,safe:false};
try{const o=JSON.parse(localStorage.getItem(KEY));for(const k in cfg)if(typeof o?.[k]===typeof cfg[k])cfg[k]=o[k]}catch{}
for(const k of['look','print','cue','light','pace'])if(q.get(k))cfg[k]=q.get(k);if(q.get('bpm'))cfg.bpm=+q.get('bpm');
if(!PRINTS[cfg.print])cfg.print='none';if(!['hop','ring'].includes(cfg.cue))cfg.cue='ring';cfg.window=clamp(cfg.window||180,80,260);if(!['count','two','fade'].includes(cfg.light))cfg.light='count';if(!PACE[cfg.pace])cfg.pace='gentle';cfg.bpm=clamp(cfg.bpm||100,70,150);
const mine={};for(const k of['hero','foe'])try{const v=localStorage.getItem(KEY+k);if(v)mine[k]=v}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(cfg))}catch{}};

/* ---- state ---- */
let G=null,L=null,playing=false,p0=0,held=0,last=performance.now(),hero=S.figure(1.02),busy=0;
const clockAt=ms=>playing?(ms-p0)/1000:held,beatOf=s=>s*G.bpm/60,pageAt=b=>p0/1000+b*60/G.bpm;
function reset(){G?.foes.forEach(f=>f.fig.gone());G={bpm:cfg.bpm,foes:[],phrase:0,lane:0,hearts:5,score:0,streak:0,best:0,band:1,peak:1,step:0,punch:null,errs:[],n:{perfect:0,good:0,off:0,miss:0},glow:Array(S.LANES).fill(0),hurt:Array(S.LANES).fill(0),over:false,level:-1,lv:0,run:0};held=0;M.layers(1);hud()}

function phrase(){const n=G.phrase++,at=INTRO+n*8;if(G.run>=PACE[cfg.pace]||cfg.pace==='beats'&&G.lv>1){G.run=0;G.lv=cfg.pace==='beats'?(G.lv?0:1):G.lv+1<LEVELS.length&&!G.all?G.lv+1:(G.all=true,3+Math.floor(Math.random()*(LEVELS.length-3)))}const lv=G.lv,run=G.run++,P=LEVELS[lv];
 G.calls=[...(G.calls||[]).filter(c=>!c.done),...(run===0?[{at:at-TRAVEL,name:P.name,lv}]:[])];
 for(const b of P.p[(run>>1)%2]){add(at+b,false,lv<3?.95:.24);if(cfg.pairs&&lv>=PAIRS&&b%4===0)add(at+b,true)}}
/* is a beat free? One enemy per beat, so returning enemies wait for a gap */
const free=(note,gap,me)=>!G.foes.some(o=>o!==me&&!o.out&&Math.abs(o.note-note)<gap);
function add(note,pair,gap){if(!pair&&!free(note,gap)||pair&&G.foes.filter(o=>!o.out&&Math.abs(o.note-note)<.24).length!==1)return;let l,k=0;do{l=(G.lane+[1,2,3,4,5,6,7][Math.random()*7|0])%S.LANES}while(k++<30&&G.foes.some(f=>f.lane===l&&!f.out&&Math.abs(f.note-note)<2.2));G.lane=l;
 G.foes.push({lane:l,note,hp:2,fig:S.figure(.84*L.foeSize),lag:0,out:0,born:note-TRAVEL-.6})}

function band(d){const o=G.band;G.band=clamp(o+d,1,M.TRACKS.length);if(G.band===o)return;G.peak=Math.max(G.peak,G.band);if(d>0){M.layers(G.band,pageAt(Math.ceil(beatOf(clockAt(performance.now())))));M.cheer()}else M.layers(G.band)}
function say(t,c=''){const e=$('say');e.textContent=t;e.className='';void e.offsetWidth;e.className='on '+c}

/* time: when the finger landed, in song seconds */
function strike(f,time){const b=beatOf(time),err=(b-f.note)*60/G.bpm,a=Math.abs(err),r=a<=perfect()?'perfect':a<=good()?'good':'off',[x,z]=spot(f);
 G.n[r]++;if(a<.3){G.errs.push(err);if(G.errs.length>32)G.errs.shift()}
 M.hit(r,Math.round(b*4));G.punch={t:performance.now(),x,z};
 if(r==='off'){f.hp--;G.streak=0;band(-1);G.score+=20;say(err<0?'Too early':'Too late','bad');S.confetti(x,z,4,['#fff','#bbb'])}
 else{f.hp=0;G.streak++;G.best=Math.max(G.best,G.streak);G.score+=(r==='perfect'?100:60)*G.band;if(G.streak%4===0)band(1);say(r==='perfect'?'Perfect':err<0?'Good, a bit early':'Good, a bit late',r);
  S.confetti(x,z,r==='perfect'?14:8,[L.glow,'#fff',L.book]);S.bump(r==='perfect'?.8:.4);if(r==='perfect')S.shout(['POW!','BAM!','WHAM!'][G.n.perfect%3],x,z,['#e2323c','#2f7fd0','#f08a1c'][G.n.perfect%3])}
 if(f.hp<=0){f.out=performance.now();f.outR=radius(f,b)}
 else{const old=radius(f,b);/* always come back on a whole beat, where there is room */
  const gap=G.level<3?.95:GAP;let n=Math.ceil(f.note+2-.01),k=0;while(k++<24&&!free(n,gap,f))n++;f.note=n;f.lag=old-radius(f,b)}
 hud()}
function miss(f){f.out=performance.now();f.outR=S.LINE;f.won=true;G.n.miss++;G.streak=0;if(!cfg.safe)G.hearts--;G.hurt[f.lane]=1;band(-1);M.hurt();S.bump(1.6);say('Missed','bad');try{navigator.vibrate?.(60)}catch{}hud();if(G.hearts<=0){G.over=true;pause()}}

/* ---- movement ---- */
const hop=u=>{const k=Math.ceil(u-1e-9),h=clamp((k-u-.5)/.5);return{n:k-ease(h),y:Math.sin(Math.PI*h)*.2}};
function radius(f,b){const u=f.note-b;if(u<=0)return S.LINE;return S.LINE+STEP*Math.min(TRAVEL,cfg.cue==='hop'?hop(u).n:u)}
const spot=f=>[f.x??0,f.z??0];
function place(f,b,now,dt){const u=f.note-b,a=S.laneAngle(f.lane);f.lag*=Math.exp(-dt*9);let r=radius(f,b)+f.lag,y=cfg.cue==='hop'&&u>0&&u<TRAVEL?hop(u).y:0,up=ease(clamp((b-f.born)/.5)),art=L.foe[0],fade=1;
 if(f.out){const t=(now-f.out)/1000;if(f.won){art=L.foe.at(-1);r=S.LINE-.5*Math.sin(Math.PI*clamp(t/.35));up=1-ease(clamp((t-.3)/.25))}else{r=f.outR+.75*ease(clamp(t/.3));y=Math.sin(Math.PI*clamp(t/.3))*.35;up=1-ease(clamp(t/.3))}fade=1-clamp((t-.45)/.2);if(t>.65)return false}
 else if(u<.35&&u>-1)art=L.foe.at(-1);
 f.x=Math.sin(a)*r;f.z=Math.cos(a)*r;const s=S.side(f.x,f.z);if(Math.abs(s)>.12||!f.face)f.face=s>0?-1:1;
 f.fig.set({x:f.x,z:f.z,y,up,art,face:f.face,fade,squash:!f.out&&u<TRAVEL&&u>0&&cfg.cue==='hop'&&hop(u).y<.01?.95+.05*clamp((Math.ceil(u)-u)*5):1,tint:f.hp<2&&!f.out?.72:1,blue:offbeat(f.note)});if(!f.out&&offbeat(f.note))S.disc(f.x,f.z,.3*up);return true}

/* amber on the beat before, green on the beat for as long as a tap still counts as on the beat */
function light(f,u,ready,fill,go,off){const l=f.lane,late=-u*60/G.bpm;if(u>1||late>good()+.12)return;
 if(u>0){ready[l]=1;off[l]=offbeat(f.note);if(cfg.light==='count')fill[l]=Math.max(fill[l],1-u)}else go[l]=Math.max(go[l],1-clamp((late-good())/.12))}

function frame(){requestAnimationFrame(frame);const now=performance.now(),dt=clamp((now-last)/1000,0,.1);last=now;if(!L||!G)return;M.sync();
 if(playing&&!bot&&M.exists()&&!M.on()&&now-woke>1500)pause();
 const s=clockAt(now),b=beatOf(s);
 if(playing){while(G.step/4<b+.35*G.bpm/60){M.step(G.step,pageAt(G.step/4),15/G.bpm,G.level>1);G.step++}
  while(INTRO+G.phrase*8<b+TRAVEL+2)phrase();
  for(const c of G.calls||[])if(!c.done&&b>=c.at){c.done=true;G.level=c.lv;if(c.lv&&G.hearts<5)G.hearts++;$('title').textContent=c.name;$('title').className='';void $('title').offsetWidth;$('title').className='on';hud()}
  if(bot)think(b,s);
  for(const f of G.foes)if(!f.out&&playing&&(b-f.note)*60/G.bpm>good()+.11)miss(f)}
 const glow=Array(S.LANES).fill(0),ready=[...glow],fill=[...glow],go=[...glow],off=[...glow],soon=G.foes.reduce((m,f)=>f.out||f.note<b?m:Math.min(m,f.note),1e9);
 G.foes=G.foes.filter(f=>{if(!f.out&&b<f.born){f.fig.g.visible=f.fig.s.visible=false;return true}f.fig.g.visible=f.fig.s.visible=true;const ok=place(f,b,now,dt);if(!ok){f.fig.gone();return false}
  if(!f.out&&(!cfg.next||f.note<=soon+.01)){const u=f.note-b;if(cfg.light==='fade'){if(u<1){const v=u>0?.75*(1-u)**2:1;glow[f.lane]=Math.max(glow[f.lane],v)}}else light(f,u,ready,fill,go,off)
   if(cfg.cue==='ring'&&u<2){const a=S.laneAngle(f.lane);S.ring(Math.sin(a)*S.LINE,Math.cos(a)*S.LINE,.2+Math.max(0,u)*.42,u<1?'#ffffff':offbeat(f.note)?S.OFF:L.glow,clamp((2-u)*2))}}
  return true});
 G.glow=G.glow.map((v,i)=>glow[i]>v?glow[i]:Math.max(glow[i],v-dt*5));G.hurt=G.hurt.map(v=>v*Math.exp(-dt*5));
 const ph=b-Math.floor(b),pulse=playing?(1-ph)**2:0;let hx=0,hz=0,art=L.hero[0],sq=1+.05*pulse;
 if(G.punch){const t=(now-G.punch.t)/1000,k=Math.sin(Math.PI*clamp(t/.2));hx=G.punch.x*.3*k;hz=G.punch.z*.3*k;if(t<.24)art=L.hero.at(-1);const d=S.side(G.punch.x,G.punch.z);if(t<.05&&Math.abs(d)>.05)hero.face=d>0?1:-1;if(L.hero.length<2)sq+=.12*k}
 hero.set({x:hx,z:hz,art,face:hero.face||1,squash:sq,up:G.over?1-ease(clamp((now-over)/400)):1});
 S.draw(dt,cfg.drift*Math.PI/180*(playing||!G.step?1:0),G.glow,G.hurt,pulse,ready,fill,go,off)}
let over=0,woke=0;

/* ---- taps: on the enemy itself ---- */
function pick(x,y,b){let best=null,bd=1e9;for(const f of G.foes){if(f.out||b<f.born||!f.fig.p)continue;const[[x1,y1],[x2,y2]]=S.onScreen(f.fig),dx=x2-x1,dy=y2-y1,h=Math.hypot(dx,dy),t=clamp(((x-x1)*dx+(y-y1)*dy)/(h*h||1)),d=Math.hypot(x-x1-dx*t,y-y1-dy*t),near=f.note-b<=REACH;
  if(d>Math.max(40,h*.5))continue;const w=d+(near?0:1000)+Math.max(0,f.note-b)*8;if(w<bd){bd=w;best={f,near}}}return best}
function tap(x,y,stamp){const now=performance.now(),at=now-stamp>=0&&now-stamp<250?stamp:now,s=clockAt(at)-cfg.offset/1000,h=pick(x,y,beatOf(s));if(!h)return;if(!h.near){say('Not close enough yet');return}strike(h.f,s)}
$('c').addEventListener('pointerdown',e=>{if(playing&&!bot){e.preventDefault();tap(e.clientX,e.clientY,e.timeStamp)}});
for(const t of['touchstart','touchmove','touchend'])$('c').addEventListener(t,e=>e.preventDefault(),{passive:false});
for(const t of['pointerup','touchend','click'])addEventListener(t,()=>{if(M.exists()&&!M.on())M.wake()},{passive:true});
addEventListener('keydown',e=>{if(e.repeat)return;if(e.key==='p'||e.key==='Escape')playing?pause():$('card').hidden||play();
 if(e.key===' '&&playing){e.preventDefault();const s=clockAt(performance.now())-cfg.offset/1000,b=beatOf(s),f=G.foes.filter(f=>!f.out&&f.note-b<=REACH).sort((a,c)=>a.note-c.note)[0];if(f)strike(f,s)}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing&&!bot)pause()});
function think(b,s){for(const f of G.foes){if(f.out)continue;if(f.plan!==f.note){f.plan=f.note;f.err=(Math.random()+Math.random()-1)*.09+(Math.random()<.04?.2:0)}if(s>=f.note*60/G.bpm+f.err)strike(f,s)}}

/* ---- page ---- */
function hud(){$('hearts').innerHTML='♥'.repeat(Math.max(0,G.hearts))+`<s>${'♥'.repeat(5-Math.max(0,G.hearts))}</s>`;$('score').textContent=G.score.toLocaleString();$('streak').textContent=G.streak>1?G.streak+' in a row':'';
 $('band').innerHTML=M.TRACKS.map((t,i)=>`<b class="${i<G.band?'on':''}">${t}</b>`).join('')}
function play(){if(busy)return;M.wake();woke=performance.now();if(G.over||cfg.bpm!==G.bpm)reset();p0=performance.now()-held*1000;if(!G.step)p0+=250;G.step=Math.max(G.step&&Math.ceil(beatOf(held)*4),0);M.layers(G.band);playing=true;$('card').hidden=true;document.body.classList.add('playing')}
function pause(){if(playing)held=(performance.now()-p0)/1000;playing=false;M.stop();if(G.over)over=performance.now();document.body.classList.remove('playing');setTimeout(card,G.over?700:0)}
function card(){if(playing)return;const n=G.n,all=n.perfect+n.good+n.off+n.miss;$('go').textContent=G.over?'Play again':G.step?'Carry on':'Play';$('again').hidden=!G.step||G.over;
 $('h').textContent=G.over?'Down for the count':G.step?'Paused':'Pop-Up Beat';
 $('how').innerHTML=all?`Score <b>${G.score.toLocaleString()}</b>. Best run <b>${G.best}</b>. On the beat <b>${Math.round((n.perfect+n.good)/all*100)}%</b>.`:'Amber means get ready. Tap the enemy when its wedge turns green. Blue enemies land between the beats. Good timing grows the band; bad timing loses a track.';
 const e=G.errs,m=e.length>7?Math.round(e.reduce((a,x)=>a+x,0)/e.length*1000):null;$('fix').hidden=m===null||Math.abs(m)<12;if(m!==null)$('fix').textContent=`You tap about ${Math.abs(m)} ms ${m<0?'early':'late'}. Adjust for that`;$('fix').onclick=()=>{cfg.offset=clamp(cfg.offset+m,-250,250);G.errs=[];show();save();$('fix').hidden=true};
 $('card').hidden=false}
function show(){for(const k of['look','print','cue','light','pace','drift','bpm','offset','window'])$(k).value=cfg[k];$('safe').checked=cfg.safe;$('pairs').checked=cfg.pairs;$('next').checked=cfg.next;$('window-o').textContent='± '+cfg.window+' ms';$('drift-o').textContent=cfg.drift?cfg.drift+'° a second':'still';$('bpm-o').textContent=cfg.bpm+' bpm';$('offset-o').textContent=cfg.offset+' ms';for(const k of['hero','foe'])$('no-'+k).hidden=!mine[k]}
async function dress(){const n=++busy;$('go').disabled=true;try{let l;try{l=await build(cfg.look,cfg.print,mine)}catch{delete mine.hero;delete mine.foe;l=await build(cfg.look,cfg.print)}if(n!==busy)return;S.setLook(l);L=l;G?.foes.forEach(f=>{f.fig.size=.84*L.foeSize})}catch(e){say('That look could not load','bad');console.warn(e)}finally{if(n===busy){busy=0;$('go').disabled=false}}}

for(const k of['look','print','cue','light','pace'])$(k).onchange=e=>{cfg[k]=e.target.value;save();const u=new URL(location);u.searchParams.set(k,cfg[k]);history.replaceState(null,'',u);if(k==='look'||k==='print')dress()};
for(const k of['drift','bpm','offset','window'])$(k).oninput=e=>{cfg[k]=+e.target.value;show();save()};
for(const k of['safe','pairs','next'])$(k).onchange=e=>{cfg[k]=e.target.checked;save()};
for(const k of['hero','foe']){$('my-'+k).onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{mine[k]=await shrink(f)}catch{say('That picture could not be read','bad');return}try{localStorage.setItem(KEY+k,mine[k])}catch{}show();dress()};$('no-'+k).onclick=()=>{delete mine[k];try{localStorage.removeItem(KEY+k)}catch{}show();dress()}}
$('go').onclick=play;$('again').onclick=()=>{reset();play()};$('pause').onclick=()=>pause();$('mute').onclick=e=>{const m=e.currentTarget.getAttribute('aria-pressed')!=='true';e.currentTarget.setAttribute('aria-pressed',m);e.currentTarget.textContent=m?'Sound off':'Sound on';M.mute(m)};

const ok=await available();if(!ok.includes(cfg.look))cfg.look=['engraving','paper','drawn'].find(k=>ok.includes(k));
$('look').innerHTML=ok.map(k=>`<option value="${k}">${LOOKS[k].name}</option>`).join('');$('print').innerHTML=Object.entries(PRINTS).map(([k,v])=>`<option value="${k}">${v}</option>`).join('');
await dress();reset();show();card();requestAnimationFrame(frame);if(bot)play();
window.popup={get G(){return G},get cfg(){return cfg},S,M,clock:()=>beatOf(clockAt(performance.now())),pageAt,get playing(){return playing}};
