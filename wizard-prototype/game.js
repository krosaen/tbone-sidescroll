/* The rules of the game, with no drawing or sound, so it can also run without a screen.
   The wizard stands at 0,0. x is right, y is down the screen (towards the camera). Angles are atan2(y,x). */
export const TAU=Math.PI*2;
export const RING=4.2,HIT=.45,SHIELD_R=1.35,SHIELD_W=.62;
const {cos,sin,abs,hypot,atan2,min,max,PI}=Math;
export const wrap=a=>{a=(a+PI)%TAU;return(a<0?a+TAU:a)-PI};
const turn=(a,b,k)=>a+max(-k,min(k,wrap(b-a)));

export const UPGRADES={rate:{name:'Speed boost',max:3},size:{name:'Double size',max:1},seek:{name:'Heat seeking',max:1},ward:{name:'Shield',max:1}};

export function createGame({mode='cast',rim=()=>10,rnd=Math.random,wave=1,pace=1}={}){
 const g={mode,t:0,hearts:3,score:0,over:false,inv:0,face:PI/2,waveNo:0,loop:0,kind:0,gap:1.2,
  dragons:[],shots:[],fire:[],eagle:null,eagleT:20,up:{rate:0,size:0,seek:0,ward:0},ev:[],ring:null,
  hand:{l:{a:PI,on:false,cd:0,q:0,k:0},r:{a:0,on:false,cd:0,q:0,k:0}},shield:{on:false,a:0,parry:0,cd:0,armed:true,flash:0},id:1};
 const ev=(type,o={})=>g.ev.push({type,...o});
 const track=()=>Math.floor(rnd()*8)*PI/4; /* dragons still arrive along the eight straight lines */
 const hard=()=>(1+min(g.loop,6)*.12)*pace;

 /* A flight path is a list of points a fixed distance apart; bodies follow the exact line their head took */
 const DS=.06;
 function swarmPath(){const a=track(),spin=rnd()<.5?-1:1,p=[],r0=rim(a)+.6;let x=cos(a)*r0,y=sin(a)*r0,h=a+PI,round=0,seen=false,phase=0;
  for(let i=0;i<4000;i++){p.push(x,y);const r=hypot(x,y),th=atan2(y,x);let want;
   if(phase===0){const vr=max(-1,min(1,(3.5-r)*.9));want=atan2(vr*sin(th)+spin*cos(th)*Math.sqrt(1-vr*vr),vr*cos(th)-spin*sin(th)*Math.sqrt(1-vr*vr));
    if(abs(r-3.5)<.35)seen=true;if(seen&&round>=TAU)phase=1}
   else{want=atan2(-y,-x);if(r<.12)break}
   h=turn(h,want,2.4*DS);const nx=x+cos(h)*DS,ny=y+sin(h)*DS;if(seen)round+=abs(wrap(atan2(ny,nx)-th));x=nx;y=ny}
  return{p,ram:true}}
 function passPath(off){const a=track()+(rnd()-.5)*.5,side=rnd()<.5?-1:1,p=[],r0=rim(a)+1,r1=rim(a+PI)+4;
  for(let d=-r0;d<(off?r1:-.1);d+=DS){const o=off*side*(1+.035*d*d);p.push(cos(a)*-d-sin(a)*o,sin(a)*-d+cos(a)*o)}
  return{p,ram:!off}}
 function at(path,s,w,out){const p=path.p,n=p.length/2,f=s/DS,i=max(0,min(n-2,Math.floor(f))),k=f-i;
  const dx=p[i*2+2]-p[i*2],dy=p[i*2+3]-p[i*2+1],l=hypot(dx,dy)||1,wv=sin(s*2.1)*w;
  out.x=p[i*2]+dx*k-dy/l*wv;out.y=p[i*2+1]+dy*k+dx/l*wv;out.a=atan2(dy,dx)+atan2(cos(s*2.1)*2.1*w,1);out.z=sin(s*1.3)*.1;return out}

 function dragon(kind,n,o){const d={id:g.id++,kind,dead:false,flash:0,look:0,charge:0,segs:Array.from({length:n},()=>({x:99,y:99,z:0,a:0})),weak:[],...o};g.dragons.push(d);return d}
 function startWave(){g.waveNo++;g.kind=(g.waveNo+wave-2)%3+1;g.loop=Math.floor((g.waveNo+wave-2)/3);g.ring=null;
  if(g.kind===1){const path=swarmPath();for(let i=0;i<10;i++)dragon('small',8,{path,s:-i*1.55,v:4.6*hard(),r:.27,size:.5,gap:.17,hp:1})}
  else if(g.kind===2){g.ring={R:max(rim(0),rim(PI/2),rim(PI/4))+.5,th:rnd()*TAU,spin:rnd()<.5?-1:1,turned:0,settled:false,squeeze:false,next:0,shoot:1.6,who:null};
   for(let i=0;i<3;i++)dragon('ring',15,{slot:i,r:.33,size:1,gap:.56,weak:[{seg:4,hp:4},{seg:10,hp:4}]})}
  else for(let i=0,n=min(3,1+g.loop);i<n;i++)dragon('racer',11,{path:passPath(1.55),s:-i*5,v:9.5*hard(),r:.36,size:.62,gap:.21,hp:3,pass:1,spit:3});
  ev('wave',{kind:g.kind,no:g.waveNo})}

 function kill(d){if(d.dead)return;d.dead=true;const pts={small:100,ring:1000,racer:500}[d.kind];g.score+=pts;ev('kill',{kind:d.kind,d,segs:d.segs.map(s=>({...s}))})}
 function pop(f,by){f.dead=true;g.score+=25;ev('pop',{x:f.x,y:f.y,by})}
 function hurt(x,y){if(g.inv>0||g.over)return false;
  if(g.up.ward){g.up.ward=0;g.inv=1.1;ev('ward',{x,y})}
  else{g.hearts--;g.inv=1.6;ev('hurt',{x,y});if(g.hearts<=0){g.over=true;ev('over')}}
  /* a hit clears the space around the wizard, so one mistake cannot cost every heart */
  for(const f of g.fire)if(!f.mine&&hypot(f.x,f.y)<2.4)f.dead=true;
  for(const d of g.dragons)if(d.kind==='small'&&hypot(d.segs[0].x,d.segs[0].y)<2.6)kill(d);
  return true}
 function spit(d){const s=d.segs[0],a=atan2(-s.y,-s.x);g.fire.push({id:g.id++,x:s.x+cos(a)*.4,y:s.y+sin(a)*.4,vx:cos(a)*2.7*hard(),vy:sin(a)*2.7*hard(),r:.3,t:0,mine:false,dead:false});ev('spit',{x:s.x,y:s.y})}
 function damage(d,n,weak){d.flash=1;if(weak){weak.hp-=n;const s=d.segs[weak.seg];
   if(weak.hp<=0){ev('weak',{x:s.x,y:s.y});g.score+=150;if(d.weak.every(w=>w.hp<=0))kill(d)}else ev('hit',{x:s.x,y:s.y})}
  else{d.hp-=n;ev('hit',{x:d.segs[0].x,y:d.segs[0].y});if(d.hp<=0)kill(d)}}

 /* things worth aiming at: used by heat seeking, reflected fireballs and the self-playing test player */
 function targets(){const o=[];for(const f of g.fire)if(!f.mine&&!f.dead)o.push({x:f.x,y:f.y,vx:f.vx,vy:f.vy,fire:f});
  for(const d of g.dragons)if(!d.dead){if(d.weak.length){for(const w of d.weak)if(w.hp>0){const s=d.segs[w.seg];o.push({x:s.x,y:s.y,vx:s.vx||0,vy:s.vy||0,d})}}else{const s=d.segs[0];o.push({x:s.x,y:s.y,vx:s.vx||0,vy:s.vy||0,d})}}
  if(g.eagle&&!g.eagle.orb)o.push({x:g.eagle.x,y:g.eagle.y,vx:g.eagle.vx,vy:0,eagle:true});return o}
 g.targets=targets;

 function shoot(h,a,big){const right=h==='r'?1:-1,side=big?0:right*.36,sp=11,r=(big?.4:.2)*(g.up.size?2:1);
  g.shots.push({id:g.id++,x:cos(a)*.8-sin(g.face)*side,y:sin(a)*.8+cos(g.face)*side,a,sp,r,dmg:big?3:1,big,t:0,bend:g.up.seek?.2*PI:0,dead:false});
  ev('shoot',{a,big,h,x:cos(a)*.8-sin(g.face)*side,y:sin(a)*.8+cos(g.face)*side})}
 const blocks=(x,y)=>g.shield.on&&hypot(x,y)<SHIELD_R+.25&&abs(wrap(atan2(y,x)-g.shield.a))<SHIELD_W;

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
  if(!g.dragons.length){g.gap-=dt;if(g.gap<=0){g.gap=.7;startWave()}}
  }
  /* ---- dragons ---- */
  const G=g.ring;if(G){G.th+=G.spin*dt*min(1.5,3.3*hard()/max(G.R,1));const live=g.dragons;
   if(!G.settled){G.R-=dt*3.2;if(G.R<=RING){G.R=RING;G.settled=true}}
   else if(!G.squeeze){G.turned+=dt*min(1.5,3.3*hard()/G.R);if(G.turned>=TAU*3){G.squeeze=true;ev('squeeze')}}
   else{G.R=max(.8,G.R-dt*.36*hard());if(mode==='shield'&&S.parry>0&&G.R<1.9){G.R+=1.3;S.parry=0;S.cd=.45;ev('reflect',{x:cos(S.a)*SHIELD_R,y:sin(S.a)*SHIELD_R})}
    if(G.R<1.02&&hurt(0,0))G.R=2.5}
   if(G.settled&&live.length&&!g.over){G.shoot-=dt;
    if(!G.who&&G.shoot<=.75){for(let i=0;i<3&&!G.who;i++){G.who=live.find(d=>d.slot===G.next%3&&!d.dead)||null;G.next++}if(G.who)ev('inhale',{x:G.who.segs[0].x,y:G.who.segs[0].y})}
    if(G.who?.dead){G.who=null;G.shoot=.9}
    if(G.shoot<=0){if(G.who)spit(G.who);G.who=null;G.shoot=2/hard()}}}
  for(const d of g.dragons){d.flash=max(0,d.flash-dt*6);const o={};
   const aim=G&&G.who===d;d.look+=((aim?1:0)-d.look)*min(1,dt*7);d.charge=aim?1-max(0,G.shoot)/.75:max(0,d.charge-dt*5);
   if(d.kind==='ring'){const R=G.R,step=d.gap/max(R,.7);d.segs.forEach((s,j)=>{const th=G.th-G.spin*(d.slot*TAU/3+j*step),q=g.t*3-j*.55+d.slot*2,r=R+sin(q)*.13*min(1,R/3);
     const nx=cos(th)*r,ny=sin(th)*r;s.vx=(nx-s.x)/dt;s.vy=(ny-s.y)/dt;s.x=nx;s.y=ny;s.a=th+G.spin*(PI/2-atan2(cos(q)*.4,3)*.5);
     /* when the circle tightens, heads ride over the tail in front */
     s.z=sin(q*.8+1)*.1+(G.squeeze?max(0,1-j/6)*.5*min(1,(RING-R)):0)})}
   else{d.s+=d.v*dt;d.segs.forEach((s,j)=>{at(d.path,d.s-j*d.gap,d.kind==='small'?.09:.13,o);s.vx=(o.x-s.x)/dt;s.vy=(o.y-s.y)/dt;s.x=o.x;s.y=o.y;s.a=o.a;s.z=o.z});
    const s=d.segs[0],r=hypot(s.x,s.y),end=d.path.p.length/2*DS;
    if(d.kind==='racer'){if(d.pass===1&&d.spit&&d.s>1.6+(3-d.spit)*1.5){d.spit--;if(!g.over)spit(d)}
     if(!d.path.ram&&d.s>end){d.pass++;d.path=passPath(d.pass>5?0:1.55);d.s=-1.5;if(d.pass>5){d.v*=.72;ev('dive')}else ev('swoosh')}}
    if(d.path.ram&&!d.dead&&!g.over&&d.s>0){
     if(blocks(s.x,s.y)){S.flash=1;ev('block',{x:s.x,y:s.y});kill(d)}
     else if(r<HIT+d.r*.5){hurt(s.x,s.y);kill(d)}}
    else if(d.path.ram&&g.over&&r<HIT)d.dead=true}}
  /* ---- fireballs ---- */
  for(const f of g.fire){f.t+=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;const r=hypot(f.x,f.y);
   if(f.mine){for(const d of g.dragons){if(d.dead||f.dead)continue;const w=d.weak.filter(w=>w.hp>0);
      if(d.segs.some(s=>hypot(s.x-f.x,s.y-f.y)<d.r+f.r)){f.dead=true;ev('burst',{x:f.x,y:f.y});
       if(w.length){w.sort((p,q)=>hypot(d.segs[p.seg].x-f.x,d.segs[p.seg].y-f.y)-hypot(d.segs[q.seg].x-f.x,d.segs[q.seg].y-f.y));damage(d,4,w[0])}else damage(d,4)}}
    if(r>14)f.dead=true}
   else if(!g.over){if(blocks(f.x,f.y)){if(S.parry>0){let b=null,bd=1e9;for(const t of targets())if(t.d){const q=hypot(t.x-f.x,t.y-f.y);if(q<bd){bd=q;b=t}}
       const sp=9,lead=bd<1e9?bd/sp:0,a=b?atan2(b.y+b.vy*lead-f.y,b.x+b.vx*lead-f.x):S.a;f.vx=cos(a)*sp;f.vy=sin(a)*sp;f.mine=true;S.flash=1;g.score+=50;ev('reflect',{x:f.x,y:f.y})}
      else{f.dead=true;S.flash=1;ev('block',{x:f.x,y:f.y})}}
    else if(r<HIT+f.r*.6){f.dead=true;hurt(f.x,f.y)}}
   else if(r>14||r<.3)f.dead=true}
  /* ---- the wizard's spheres ---- */
  for(const s of g.shots){s.t+=dt;
   if(s.bend>0){let b=null,bs=.7;for(const t of targets()){const q=hypot(t.x-s.x,t.y-s.y);if(q>7)continue;const e=abs(wrap(atan2(t.y+t.vy*q/s.sp-s.y,t.x+t.vx*q/s.sp-s.x)-s.a))+q*.03;if(e<bs){bs=e;b=atan2(t.y+t.vy*q/s.sp-s.y,t.x+t.vx*q/s.sp-s.x)}}
    if(b!==null){const k=min(s.bend,dt*5),n=turn(s.a,b,k);s.bend-=abs(wrap(n-s.a));s.a=n}}
   s.x+=cos(s.a)*s.sp*dt;s.y+=sin(s.a)*s.sp*dt;if(hypot(s.x,s.y)>rim(s.a)+.2){s.dead=true;continue}
   for(const f of g.fire)if(!f.dead&&!f.mine&&hypot(f.x-s.x,f.y-s.y)<f.r+s.r+.1){pop(f,'shot');if(!s.big)s.dead=true;break}
   if(s.dead)continue;const e=g.eagle;
   if(e&&!e.orb&&hypot(e.x-s.x,e.y-s.y)<.6+s.r){e.orb=true;e.v=3;s.dead=true;g.score+=250;ev('eagle',{x:e.x,y:e.y});continue}
   for(const d of g.dragons){if(d.dead)continue;const w=d.weak.find(w=>w.hp>0&&hypot(d.segs[w.seg].x-s.x,d.segs[w.seg].y-s.y)<.46+s.r);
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
 else{const f=T.filter(t=>t.fire||(t.d?.path?.ram)).sort((a,b)=>hypot(a.x,a.y)-hypot(b.x,b.y))[0];
  const near=f&&hypot(f.x,f.y)<2.6;inp.l.on=!!f;if(f)inp.l.a=atan2(f.y,f.x);
  if(near&&hypot(f.x,f.y)<1.95&&g.shield.armed){inp.r.on=true;inp.r.a=inp.l.a}else set(inp.r,T.find(t=>!t.fire)||T[0]);
  const G=g.ring;if(G?.squeeze&&G.R<1.7){inp.l.on=inp.r.on=g.t%.3<.15;inp.l.a=inp.r.a}}
}
