/* The rules of the game, with no drawing or sound, so it can also run without a screen.
   The wizard stands at 0,0. x is right, y is down the screen (towards the camera). Angles are atan2(y,x). */
import {layPattern,PATTERNS,DS} from './paths.js';
export const TAU=Math.PI*2;
export const RING=4.2,HIT=.45,SHIELD_R=1.35,SHIELD_W=.62;
const {cos,sin,abs,hypot,atan2,min,max,PI}=Math;
export const wrap=a=>{a=(a+PI)%TAU;return(a<0?a+TAU:a)-PI};
const smooth=(a,b,v)=>{v=max(0,min(1,(v-a)/(b-a)));return v*v*(3-2*v)};
const turn=(a,b,k)=>a+max(-k,min(k,wrap(b-a)));

export const UPGRADES={rate:{name:'Speed boost',max:3},size:{name:'Double size',max:1},seek:{name:'Heat seeking',max:1},ward:{name:'Shield',max:1}};

export function createGame({mode='cast',rim=()=>10,rnd=Math.random,wave=1,pace=1,path=-1}={}){
 const g={mode,t:0,hearts:3,score:0,over:false,inv:0,face:PI/2,waveNo:0,loop:0,kind:0,gap:1.2,
  dragons:[],shots:[],fire:[],eagle:null,eagleT:20,up:{rate:0,size:0,seek:0,ward:0},ev:[],ring:null,huge:null,boss:null,bossAt:0,last:0,
  hand:{l:{a:PI,on:false,cd:0,q:0,k:0},r:{a:0,on:false,cd:0,q:0,k:0}},shield:{on:false,a:0,parry:0,cd:0,armed:true,flash:0},id:1};
 const ev=(type,o={})=>g.ev.push({type,...o});
 const hard=()=>(1+min(g.loop,6)*.1)*pace;
 /* every flight pattern comes up once before any repeats */
 let bag=[];const pattern=()=>{if(path>=0)return path;if(!bag.length)bag=PATTERNS.map((_,i)=>i).filter(i=>i!==g.last);return g.last=bag.splice(Math.floor(rnd()*bag.length),1)[0]};

 function at(path,s,w,out){const p=path.p,n=p.length/2,f=s/DS,i=max(0,min(n-2,Math.floor(f))),k=f-i;
  const dx=p[i*2+2]-p[i*2],dy=p[i*2+3]-p[i*2+1],l=hypot(dx,dy)||1,wv=sin(s*2.1)*w;
  out.x=p[i*2]+dx*k-dy/l*wv;out.y=p[i*2+1]+dy*k+dx/l*wv;out.a=atan2(dy,dx)+atan2(cos(s*2.1)*2.1*w,1);out.z=sin(s*1.3)*.1;return out}

 function dragon(kind,n,o){const d={id:g.id++,kind,dead:false,flash:0,look:0,charge:0,segs:Array.from({length:n},()=>({x:99,y:99,z:0,a:0})),weak:[],...o};g.dragons.push(d);return d}
 /* Mostly swarms. Every 10 to 12 boards a boss comes: the ring and the huge dragon take turns */
 function startWave(){g.waveNo++;g.loop=Math.floor((g.waveNo-1)/4);g.ring=null;g.huge=null;
  if(g.waveNo===1&&wave>1){g.kind=wave;g.boss=wave;g.bossAt=1}else if(g.waveNo===1){g.kind=1;g.boss=rnd()<.5?2:3;g.bossAt=11+Math.floor(rnd()*3)}
  else g.kind=g.waveNo===g.bossAt?g.boss:1;
  if(g.bossAt<=g.waveNo){if(g.kind>1)g.boss=5-g.kind;g.bossAt=g.waveNo+11+Math.floor(rnd()*3)}
  if(g.kind===1)swarm();
  else if(g.kind===2){g.ring={R:max(rim(0),rim(PI/2),rim(PI/4))+.5,th:rnd()*TAU,spin:rnd()<.5?-1:1,turned:0,settled:false,squeeze:false,next:0,shoot:1.6,who:null,did:false,vol:0,q:[],curl:0,k:0,turns:0};
   for(let i=0;i<3;i++)dragon('ring',15,{slot:i,r:.33,size:1,gap:.56,weak:[{seg:4,hp:8},{seg:10,hp:8}]})}
  else{g.huge={left:3,a:0};comeAgain()}
  ev('wave',{kind:g.kind,no:g.waveNo})}
 function swarm(){const no=pattern(),lines=layPattern(no,rim,rnd()<.5),v=4.6*hard(),far=rnd()<.5,two=lines.length>1||rnd()<.5,mix=rnd()<.5;
  /* one long line of ten, or two groups of five from different ends, the second flying underneath */
  for(let i=0;i<10;i++){const b=two?i%2:0,n=two?i>>1:i,l=lines[b%lines.length],rev=lines.length>1?(b&&mix?!far:far):(b?!far:far);
   dragon('small',8,{path:rev?l.back:l.fwd,s:-n*1.55,v,r:.27,size:.5,gap:.17,hp:1,low:b?.42:0,spat:false})}
  g.pattern=no}
 /* the huge dragon picks a new place on the edge of the screen and shows its nose there first */
 function comeAgain(){const h=g.huge,was=h.a;do h.a=rnd()*TAU-PI;while(h.phase&&abs(wrap(h.a-was))<1);
  Object.assign(h,{phase:'tell',t:0,p:0,dir:rnd()<.5?-1:1,max:mode==='cast'?40:22,hp:mode==='cast'?40:22,open:.1,near:0,flash:0,flinch:0,bites:0,vx:0,vy:0});h.edge=rim(h.a);h.r=h.edge+2;h.x=cos(h.a)*h.r;h.y=sin(h.a)*h.r}

 function kill(d){if(d.dead)return;d.dead=true;const pts={small:100,ring:1000}[d.kind];g.score+=pts;ev('kill',{kind:d.kind,d,segs:d.segs.map(s=>({...s}))})}
 function pop(f,by){f.dead=true;g.score+=25;ev('pop',{x:f.x,y:f.y,by})}
 function hurt(x,y){if(g.inv>0||g.over)return false;
  if(g.up.ward){g.up.ward=0;g.inv=1.1;ev('ward',{x,y})}
  else{g.hearts--;g.inv=1.6;ev('hurt',{x,y});if(g.hearts<=0){g.over=true;ev('over')}}
  /* a hit clears the space around the wizard, so one mistake cannot cost every heart */
  for(const f of g.fire)if(!f.mine&&hypot(f.x,f.y)<2.4)f.dead=true;
  return true}
 function spit(s,r=.3,sp=2.7){const a=atan2(-s.y,-s.x);g.fire.push({id:g.id++,x:s.x+cos(a)*.4,y:s.y+sin(a)*.4,vx:cos(a)*sp*hard(),vy:sin(a)*sp*hard(),r,t:0,mine:false,dead:false});ev('spit',{x:s.x,y:s.y})}
 function damage(d,n,weak){d.flash=1;if(weak){weak.hp-=n;const s=d.segs[weak.seg];
   if(weak.hp<=0){ev('weak',{x:s.x,y:s.y});g.score+=150;if(d.weak.every(w=>w.hp<=0))kill(d)}else ev('hit',{x:s.x,y:s.y})}
  else if(d.kind==='small'){d.hp-=n;ev('hit',{x:d.segs[0].x,y:d.segs[0].y});if(d.hp<=0)kill(d)}}
 function bash(n,x,y){const h=g.huge;if(h.phase!=='come')return;h.hp-=n;h.flash=1;h.flinch=min(1,h.flinch+.22*n);ev('hit',{x,y});
  if(h.hp<=0){h.left--;h.phase='recoil';h.t=0;h.r0=h.r;g.score+=500;ev('recoil',{x:h.x,y:h.y,left:h.left})}}

 /* things worth aiming at: used by heat seeking, reflected fireballs and the self-playing test player */
 function targets(){const o=[];for(const f of g.fire)if(!f.mine&&!f.dead)o.push({x:f.x,y:f.y,vx:f.vx,vy:f.vy,fire:f});
  for(const d of g.dragons)if(!d.dead){if(d.weak.length){for(const w of d.weak)if(w.hp>0){const s=d.segs[w.seg];o.push({x:s.x,y:s.y,vx:s.vx||0,vy:s.vy||0,d})}}else{const s=d.segs[0];o.push({x:s.x,y:s.y,vx:s.vx||0,vy:s.vy||0,d})}}
  const h=g.huge;if(h&&h.phase==='come')o.push({x:h.x,y:h.y,vx:h.vx,vy:h.vy,d:h});
  if(g.eagle&&!g.eagle.orb)o.push({x:g.eagle.x,y:g.eagle.y,vx:g.eagle.vx,vy:0,eagle:true});return o}
 g.targets=targets;

 function shoot(h,a,big){const right=h==='r'?1:-1,side=big?0:right*.36,sp=11,r=(big?.4:.2)*(g.up.size?2:1);
  g.shots.push({id:g.id++,x:cos(a)*.8-sin(g.face)*side,y:sin(a)*.8+cos(g.face)*side,a,sp,r,dmg:big?3:1,big,t:0,bend:g.up.seek?.2*PI:0,dead:false});
  ev('shoot',{a,big,h,x:cos(a)*.8-sin(g.face)*side,y:sin(a)*.8+cos(g.face)*side})}
 const blocks=(x,y)=>g.shield.on&&hypot(x,y)<SHIELD_R+.25&&abs(wrap(atan2(y,x)-g.shield.a))<SHIELD_W;

 /* A ring dragon is a chain of joints that can only bend, never stretch. It rolls into a tight coil, the coil tumbles over, and it unrolls facing the other way */
 function ringBody(d,G,dt){const n=d.segs.length,m=(n-1)/2,k=G.k,u=G.curl,spin=G.spin,R=G.R,c=G.th+d.slot*TAU/3,side=u>.5?-spin:spin,flip=PI*smooth(.28,.72,u),cf=cos(flip),sf=sin(flip),cc=cos(c),sc=sin(c);
  const step=d.gap/max(R,.7),chord=2*max(R,.7)*sin(step/2);let h=c+spin*PI/2+(u?spin*3*PI*smooth(.12,.88,u):0),x=0,y=0,X=0,Y=0;const P=Array(n);
  /* the coil is tightest at the head, which tucks into the middle */
  const bendAt=j=>{const r=Math.sqrt(.40*.40+(j+.5)*d.gap*.165);return spin*((1-k)*step+k*d.gap/r)};
  P[m]=[0,0,h];for(let j=m-1,a=h;j>=0;j--){const b=bendAt(j);a+=b/2;x+=cos(a)*chord;y+=sin(a)*chord;a+=b/2;P[j]=[x,y,a]}
  x=y=0;for(let j=m+1,a=h;j<n;j++){const b=bendAt(j-1);a-=b/2;x-=cos(a)*chord;y-=sin(a)*chord;a-=b/2;P[j]=[x,y,a]}
  for(const p of P){X+=p[0]/n;Y+=p[1]/n}const Q=R-k*.75;
  d.segs.forEach((s,j)=>{const q=g.t*3-j*.55+d.slot*2,w=(1-k)*min(1,R/3)*.13*sin(q);const px=P[j][0]-X*k,py=P[j][1]-Y*k,ra=px*cc+py*sc,ta=py*cc-px*sc,ha=P[j][2]-c;let nx=cc*(Q+ra*cf)-sc*ta,ny=sc*(Q+ra*cf)+cc*ta;const r=hypot(nx,ny)||1;nx+=nx/r*w;ny+=ny/r*w;
   s.vx=(nx-s.x)/dt;s.vy=(ny-s.y)/dt;s.x=nx;s.y=ny;s.a=c+atan2(sin(ha),cos(ha)*cf)-(1-k)*side*atan2(cos(q)*.4,3)*.5;
   s.z=(1-k)*(sin(q*.8+1)*.1+(G.squeeze?max(0,1-j/6)*.5*min(1,RING-R):0))-k*.35*(1-j/n)+ra*sf*k})}

 /* ---- the huge dragon: h.a is where on the edge it comes from, h.r how far its nose is from the wizard ---- */
 function inHead(x,y,pad){const h=g.huge;if(h.phase!=='come')return false;const f=x*cos(h.a)+y*sin(h.a)-h.r;return f>-.05&&abs(y*cos(h.a)-x*sin(h.a))<min(1.6,.62+f*.35)+pad}
 function hugeStep(dt){const h=g.huge,S=g.shield;h.t+=dt;h.flash=max(0,h.flash-dt*7);h.flinch=max(0,h.flinch-dt*3);h.edge+=(rim(h.a)-h.edge)*min(1,dt*4);const x=h.x,y=h.y,to=(v,k)=>h.open+=(v-h.open)*min(1,dt*k);
  if(h.phase==='tell'){const u=h.t/1.7;if(!h.told){h.told=true;ev('growl',{x:cos(h.a)*h.edge,y:sin(h.a)*h.edge})}
   h.r=h.edge+1.6-3.5*smooth(0,.3,u)*(1-.75*smooth(.66,1,u));to(.1+.14*sin(PI*min(1,u)),6);h.near*=1-min(1,dt*3);
   if(u>=1){h.phase='come';h.t=0;h.from=h.r}}
  else if(h.phase==='come'){if(!g.over)h.p=min(1,h.t/(7.6/hard()));const p=h.p;h.a=wrap(h.a+h.dir*dt*.36*hard()*smooth(0,.12,p)*(1-smooth(.88,1,p)));
   const reach=min(h.from,h.edge-.5),want=reach+(1.15-reach)*(.45*p+.55*p*p);h.r+=(want+h.flinch*.4-h.r)*min(1,dt*9);
   /* four bites at the air, each wider, then a last one that lands if nobody stops it */
   const bites=Math.floor(p*4.5);h.open=(.42+.58*p)*sin(PI*4.5*p)**2;if(bites>h.bites){h.bites=bites;ev('chomp',{x:h.x,y:h.y,near:p})}
   h.near=smooth(.2,.95,p);
   if(p>=1){if(mode==='shield'&&S.on&&abs(wrap(h.a-S.a))<SHIELD_W+.25){S.flash=1;ev(S.parry>0?'reflect':'block',{x:cos(S.a)*SHIELD_R,y:sin(S.a)*SHIELD_R});if(S.parry>0)bash(h.hp,h.x,h.y);else{h.phase='leave';h.t=0;h.r0=h.r}}
    else{h.phase='bite';h.t=0}}
   else if(g.over){h.phase='leave';h.t=0;h.r0=h.r}}
  else if(h.phase==='bite'){h.r+=(.55-h.r)*min(1,dt*16);to(.05,20);if(h.t>.17){ev('chomp',{x:0,y:0,near:1.5});hurt(0,0);h.phase='leave';h.t=0;h.r0=h.r}}
  else{const rec=h.phase==='recoil',u=min(1,h.t/(rec?1.05:1.5));h.r=h.r0+(h.edge+6-h.r0)*(rec?1-(1-u)**2.2:u*u);if(rec){h.a=wrap(h.a+h.dir*-.35*dt*(1-u));to(1-.6*u,14)}else to(.08,5);h.near*=1-min(1,dt*2);
   if(u>=1&&!g.over){if(!h.left){g.score+=1500;ev('beaten');g.huge=null;return}h.told=false;comeAgain();return}}
  h.x=cos(h.a)*h.r;h.y=sin(h.a)*h.r;h.vx=(h.x-x)/dt;h.vy=(h.y-y)/dt}

 g.step=(dt,inp)=>{g.t+=dt;if(g.inv>0)g.inv-=dt;const H=g.hand,S=g.shield;
  if(!g.over){
  /* ---- hands ---- */
  for(const k of['l','r']){const h=H[k],i=inp[k];if(i.on){h.a=i.a;if(!h.on)h.q=.15}h.on=i.on;h.cd-=dt;h.q-=dt;h.k=max(0,h.k-dt*5)}
  const both=H.l.on&&H.r.on,diff=wrap(H.l.a-H.r.a),same=both&&abs(diff)<.45,every=.27/(1+g.up.rate*.35);
  if(H.l.on||H.r.on){let f=both?H.r.a+diff/2:H.l.on?H.l.a:H.r.a;if(both&&diff>1.75)f+=PI;g.face=turn(g.face,f,dt*13)}
  if(mode==='cast'){
   if(same){if(H.l.cd<=0&&H.r.cd<=0){shoot('r',H.r.a+diff/2,true);H.l.cd=H.r.cd=every*1.25;H.l.q=H.r.q=0;H.l.k=H.r.k=1}}
   else for(const k of['l','r']){const h=H[k];if((h.on||h.q>0)&&h.cd<=0){shoot(k,h.a,false);h.cd=every;h.q=0;h.k=1}}
  }else{
   S.cd-=dt;S.flash=max(0,S.flash-dt*4);S.on=H.l.on;if(S.on)S.a=H.l.a;
   if(!same)S.armed=true;
   if(S.parry>0){S.parry-=dt;if(!same||S.parry<=0){S.parry=0;S.cd=.45}}
   else if(same&&S.armed&&S.cd<=0){S.parry=.55;S.armed=false;ev('parry',{a:S.a})}
   const h=H.r;if((h.on||h.q>0)&&h.cd<=0&&!S.parry){shoot('r',h.a,false);h.cd=every;h.q=0;h.k=1}
  }
  /* ---- waves ---- */
  if(!g.dragons.length&&!g.huge){g.gap-=dt;if(g.gap<=0){g.gap=.7;startWave()}}
  }
  /* ---- dragons ---- */
  const G=g.ring;if(G){const live=g.dragons,w=min(1.5,5.2*hard()/max(G.R,1)),free=G.settled&&!G.squeeze&&!G.curl;
   /* turning is slowest in the middle of the roll-up, then picks up the other way */
   G.th+=G.spin*dt*w*(G.curl?cos(PI*min(1,G.curl)):1);
   if(!G.settled){G.R-=dt*3.6;if(G.R<=RING){G.R=RING;G.settled=true}}
   else if(G.curl){G.curl+=dt/2.1;const u=G.curl;G.k=smooth(0,.36,u)*(1-smooth(.62,1,u));
    if(u>=1){G.curl=0;G.k=0;G.spin*=-1;G.turned=0;G.did=false;G.turns++;G.shoot=1.4;if(G.turns===2){G.squeeze=true;ev('squeeze')}}}
   else if(!G.squeeze){G.turned+=dt*w;
    if(!G.did&&G.turned>=TAU*2){G.did=true;G.vol=1;G.who=null;ev('turnaway')}
    if(G.turned>=TAU*3&&!G.vol&&!G.q.length){G.curl=1e-6;G.who=null;ev('curl')}}
   else{G.R=max(.8,G.R-dt*.36*hard());if(mode==='shield'&&S.parry>0&&G.R<1.9){G.R+=1.3;S.parry=0;S.cd=.45;ev('reflect',{x:cos(S.a)*SHIELD_R,y:sin(S.a)*SHIELD_R})}
    if(G.R<1.02&&hurt(0,0))G.R=2.5}
   /* heads look away and every weak spot that is left fires, one just after the other */
   if(G.vol>0&&!g.over){G.vol-=dt;if(G.vol<=0){G.vol=0;let n=0;for(const d of live)for(const w of d.weak)if(w.hp>0)G.q.push({d,w,t:.13*n++})}}
   for(const q of G.q){q.t-=dt;if(q.t<=0&&!q.d.dead&&q.w.hp>0&&!g.over)spit(q.d.segs[q.w.seg],.22,2.3)}G.q=G.q.filter(q=>q.t>0);
   G.away=G.vol>0||G.q.length>0;
   if((free||G.squeeze)&&!G.away&&live.length&&!g.over){G.shoot-=dt;
    if(!G.who&&G.shoot<=.75){for(let i=0;i<3&&!G.who;i++){G.who=live.find(d=>d.slot===G.next%3&&!d.dead)||null;G.next++}if(G.who)ev('inhale',{x:G.who.segs[0].x,y:G.who.segs[0].y})}
    if(G.who?.dead){G.who=null;G.shoot=.9}
    if(G.shoot<=0){if(G.who)spit(G.who.segs[0]);G.who=null;G.shoot=2/hard()}}}
  for(const d of g.dragons){d.flash=max(0,d.flash-dt*6);const o={};
   const aim=G&&G.who===d;d.look+=((aim?1:G?.away?-1:0)-d.look)*min(1,dt*7);d.arm=G&&G.vol>0?1-G.vol:max(0,(d.arm||0)-dt*2);d.charge=aim?1-max(0,G.shoot)/.75:max(0,d.charge-dt*5);
   if(d.kind==='ring'){ringBody(d,G,dt);continue}
   d.s+=d.v*dt;d.segs.forEach((s,j)=>{at(d.path,d.s-j*d.gap,.09,o);s.vx=(o.x-s.x)/dt;s.vy=(o.y-s.y)/dt;s.x=o.x;s.y=o.y;s.a=o.a;s.z=o.z-d.low});
   /* swarm dragons hold their fire until they leave */
   if(!d.spat&&d.s>=d.path.out){d.spat=true;if(!g.over)spit(d.segs[0])}
   if(d.s>d.path.out+3)d.dead=true}
  if(g.huge)hugeStep(dt);
  /* ---- fireballs ---- */
  for(const f of g.fire){f.t+=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;const r=hypot(f.x,f.y);
   if(f.mine){for(const d of g.dragons){if(d.dead||f.dead)continue;const w=G?.curl?[]:d.weak.filter(w=>w.hp>0);
      if(d.segs.some(s=>hypot(s.x-f.x,s.y-f.y)<d.r+f.r)){f.dead=true;ev('burst',{x:f.x,y:f.y});
       if(w.length){w.sort((p,q)=>hypot(d.segs[p.seg].x-f.x,d.segs[p.seg].y-f.y)-hypot(d.segs[q.seg].x-f.x,d.segs[q.seg].y-f.y));damage(d,4,w[0])}else damage(d,4)}}
    if(g.huge&&!f.dead&&inHead(f.x,f.y,f.r)){f.dead=true;ev('burst',{x:f.x,y:f.y});bash(6,f.x,f.y)}
    if(r>17)f.dead=true}
   else if(!g.over){if(blocks(f.x,f.y)){if(S.parry>0){let b=null,bd=1e9;for(const t of targets())if(t.d){const q=hypot(t.x-f.x,t.y-f.y);if(q<bd){bd=q;b=t}}
       const sp=9,lead=bd<1e9?bd/sp:0,a=b?atan2(b.y+b.vy*lead-f.y,b.x+b.vx*lead-f.x):S.a;f.vx=cos(a)*sp;f.vy=sin(a)*sp;f.mine=true;S.flash=1;g.score+=50;ev('reflect',{x:f.x,y:f.y})}
      else{f.dead=true;S.flash=1;ev('block',{x:f.x,y:f.y})}}
    else if(r<HIT+f.r*.6){f.dead=true;hurt(f.x,f.y)}}
   else if(r>17||r<.3)f.dead=true}
  /* ---- the wizard's spheres ---- */
  for(const s of g.shots){s.t+=dt;
   if(s.bend>0){let b=null,bs=.7;for(const t of targets()){const q=hypot(t.x-s.x,t.y-s.y);if(q>7)continue;const e=abs(wrap(atan2(t.y+t.vy*q/s.sp-s.y,t.x+t.vx*q/s.sp-s.x)-s.a))+q*.03;if(e<bs){bs=e;b=atan2(t.y+t.vy*q/s.sp-s.y,t.x+t.vx*q/s.sp-s.x)}}
    if(b!==null){const k=min(s.bend,dt*5),n=turn(s.a,b,k);s.bend-=abs(wrap(n-s.a));s.a=n}}
   s.x+=cos(s.a)*s.sp*dt;s.y+=sin(s.a)*s.sp*dt;if(hypot(s.x,s.y)>rim(s.a)+.2){s.dead=true;continue}
   for(const f of g.fire)if(!f.dead&&!f.mine&&hypot(f.x-s.x,f.y-s.y)<f.r+s.r+.1){pop(f,'shot');if(!s.big)s.dead=true;break}
   if(s.dead)continue;const e=g.eagle;
   if(e&&!e.orb&&hypot(e.x-s.x,e.y-s.y)<.6+s.r){e.orb=true;e.v=3;s.dead=true;g.score+=250;ev('eagle',{x:e.x,y:e.y});continue}
   if(g.huge&&inHead(s.x,s.y,s.r)){s.dead=true;bash(s.dmg,s.x,s.y);continue}
   for(const d of g.dragons){if(d.dead)continue;const w=!G?.curl&&d.weak.find(w=>w.hp>0&&hypot(d.segs[w.seg].x-s.x,d.segs[w.seg].y-s.y)<.46+s.r);
    if(w){damage(d,s.dmg,w);s.dead=true;break}
    const b=d.segs.find(q=>hypot(q.x-s.x,q.y-s.y)<d.r+s.r);if(b){s.dead=true;if(d.weak.length)ev('tink',{x:s.x,y:s.y});else damage(d,s.dmg);break}}}
  /* ---- the eagle ---- */
  if(!g.eagle&&!g.over){g.eagleT-=dt;if(g.eagleT<=0){const s=rnd()<.5?-1:1,y=(rnd()<.6?-1:1)*(2.1+rnd()*.7);g.eagle={x:-s*(rim(s>0?PI:0)+.5),y,y0:y,vx:s*3,a:s>0?0:PI,t:0,orb:false,end:rim(s>0?0:PI)+1.5};ev('kaw')}}
  const e=g.eagle;if(e){e.t+=dt;
   if(e.orb){e.v+=dt*16;const r=hypot(e.x,e.y),k=min(r,e.v*dt);e.x-=e.x/r*k||0;e.y-=e.y/r*k||0;
    if(r<.5){const free=Object.keys(UPGRADES).filter(k=>g.up[k]<UPGRADES[k].max),k=free[Math.floor(rnd()*free.length)];
     if(k){g.up[k]++;ev('upgrade',{kind:k,name:UPGRADES[k].name})}else{g.score+=1000;ev('upgrade',{kind:'',name:'+1000'})}g.eagle=null;g.eagleT=28+rnd()*4}}
   else{e.x+=e.vx*dt;e.y=e.y0+sin(e.t*1.5)*.35;if(e.x*Math.sign(e.vx)>e.end){g.eagle=null;g.eagleT=28+rnd()*4}}}
  const keep=o=>!o.dead;g.dragons=g.dragons.filter(keep);g.shots=g.shots.filter(keep);g.fire=g.fire.filter(keep);
 };
 return g}

/* A simple computer player, for testing and for watching (?bot) */
export function bot(g,inp,skill=1){const T=g.targets().map(t=>{const d=hypot(t.x,t.y),k=d/11,x=t.x+t.vx*k*skill,y=t.y+t.vy*k*skill;return{...t,d,a:atan2(y,x),u:t.fire?d*.6:t.eagle?d+1:d}}).filter(t=>t.d<8.5).sort((a,b)=>a.u-b.u);
 const set=(h,t)=>{h.on=!!t;if(t)h.a=t.a};
 if(g.mode==='cast'){set(inp.l,T[1]||T[0]);set(inp.r,T[0])}
 else{const f=T.filter(t=>t.fire||t.d?.phase).sort((a,b)=>hypot(a.x,a.y)-hypot(b.x,b.y))[0];
  const near=f&&hypot(f.x,f.y)<2.6;inp.l.on=!!f;if(f)inp.l.a=atan2(f.y,f.x);
  if(near&&hypot(f.x,f.y)<1.95&&g.shield.armed){inp.r.on=true;inp.r.a=inp.l.a}else set(inp.r,T.find(t=>!t.fire)||T[0]);
  const G=g.ring;if(G?.squeeze&&G.R<1.7){inp.l.on=inp.r.on=g.t%.3<.15;inp.l.a=inp.r.a}}
}
