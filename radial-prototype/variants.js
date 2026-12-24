/* Variations: each is a set of starting settings, a look, and (for some) its own idea of what is worth catching.
   The engine in index.html knows nothing about spelling or cooking; it asks judge() about each item:
   'want' catch it, 'bad' block it, 'friend' leave it alone, 'extra' harmless. */
const VARIANTS=(()=>{
const from=(a,r)=>a[r()*a.length|0];
const tiles=(a,on)=>a.map((g,i)=>`<b class="${on(g,i)}">${g}</b>`).join('');

/* picture, English, Spanish, French */
const WORDS=[['🐱','CAT','GATO','CHAT'],['🐶','DOG','PERRO','CHIEN'],['☀️','SUN','SOL','SOLEIL'],['🐟','FISH','PEZ','POISSON'],['🌙','MOON','LUNA','LUNE'],['🍎','APPLE','MANZANA','POMME'],['🏠','HOUSE','CASA','MAISON'],['🌳','TREE','ÁRBOL','ARBRE'],['🍞','BREAD','PAN','PAIN'],['🥛','MILK','LECHE','LAIT'],['🐴','HORSE','CABALLO','CHEVAL'],['⭐','STAR','ESTRELLA','ÉTOILE']];
const LANG={en:1,es:2,fr:3};

/* a dish needs everything in must, then any of the others until it has n ingredients */
const DISHES=[
 {name:'Pizza',pic:'🍕',must:['🍅','🧀'],any:['🍄','🫒','🌶️','🧅','🍍'],n:4},
 {name:'Salad',pic:'🥗',must:['🥬'],any:['🍅','🥒','🥕','🥑','🧅'],n:4},
 {name:'Tacos',pic:'🌮',must:['🌽','🥩'],any:['🥑','🍅','🧅','🌶️','🧀'],n:4},
 {name:'Pancakes',pic:'🥞',must:['🥚','🥛','🧈'],any:['🍓','🫐','🍌','🍯'],n:4},
 {name:'Soup',pic:'🍲',must:['🧅','🥕'],any:['🥔','🌽','🍄','🧄','🥦'],n:4},
 {name:'Smoothie',pic:'🥤',must:['🥛'],any:['🍓','🍌','🥭','🫐','🍍'],n:3}];
const FOODS=[...new Set(DISHES.flatMap(d=>[...d.must,...d.any]))],JUNK=['🧦','👟','🧽','🔩','🧸','🪥'];

const GOOD={'💧':'Have a glass of water.','🌳':'Step outside for a minute.','😴':'Give yourself an early night.','🧘':'Breathe in slowly. And out.','📞':'Call someone who makes you laugh.','🎵':'Put on a song you love.','🚶':'Take a short walk.','✏️':'Write down one good thing from today.'};
const STRESS=['📧','⏰','📰','💸','🚗','📱','🗂️'];

const cookLeft=G=>{const d=G.dish,must=d.must.filter(x=>!G.have.includes(x)),free=d.n-G.have.length-must.length;return[...must,...(free>0?d.any.filter(x=>!G.have.includes(x)):[])]};

return{
original:{name:'Original',hero:'blob',how:'Turn to face a segment. Shoot the red things. Grab the gold ones, or face them and let them land.',set:{}},

tap:{name:'Beat tap',rhythm:true,solo:true,hero:'drum',shoot:'Hit',pows:['heal','blast'],pal:['#4a2a6b','#553179','#a05bd0','#1f1030','#331c4d','#22123a'],
 how:'No shooting. Tap a segment at the moment its enemy touches the gold ring, right on the beat. Armoured ones bounce back for a second hit on the next beat. Keys: turn, then Space.',
 set:{play:'tap',drums:true,snap:'beat',segs:4,rings:4,bpm:92,rate:62,enemy:94,fast:0,tough:10,jitter:25,ramp:0,turn:40,grow:4,maxsegs:10,bpmup:4,maxbpm:150,life:6}},

pulse:{name:'Power beat',rhythm:true,hero:'speaker',pows:['heal','slow','blast'],pal:['#1f4a63','#25566f','#3d9bb8','#0b2130','#143446','#0d2534'],
 how:'Your power builds and peaks on every beat. Shoot right on it for a blast across three segments. Close is a normal shot; off the beat only fizzles.',
 set:{beatshot:'power',drums:true,snap:'beat',move:'step',segs:5,rings:7,bpm:96,rate:66,enemy:92,fast:10,tough:25,jitter:15,ramp:0,wide:1,cool:120,shot:110,turn:60,grow:4,maxsegs:10,bpmup:4,maxbpm:150,tap:'turn'}},

clock:{name:'Clockwork',rhythm:true,solo:true,hero:'clock',pows:['heal','slow','blast'],pal:['#6b5324','#785e2b','#d0a045','#2c200a','#43320f','#2e220a'],
 how:'One button. You step to the next segment on every beat; shoot on the beat you land on an enemy. Each segment has its own note, so you play the tune. Left and right change direction.',
 set:{beatshot:'power',spin:true,drums:true,snap:'beat',move:'step',segs:5,rings:10,bpm:96,rate:40,enemy:100,fast:0,tough:0,jitter:20,ramp:0,wide:0,cool:100,shot:110,turn:50,grow:4,maxsegs:9,bpmup:4,maxbpm:140}},

monk:{name:'Still monk',hero:'monk',shoot:'Strike',foe:'ninja',pal:['#6b4a3a','#75523f','#a87850','#2a1a14','#3a2620','#2a1a15'],
 how:'Stay still and the ring around you fills. Strike when it is full for a huge blow across three segments. Move or strike too soon and you only get a short jab.',
 set:{segs:8,still:.9,wide:1,shot:160,cool:200,travel:4.6,rate:62,enemy:92,fast:20,tough:20,turn:80,tap:'fire',breaks:false}},

sitter:{name:'Toddlers',hero:'sitter',shoot:'Send off',grabs:'Catch',foe:'toddler',pows:['heal','slow','blast'],pal:['#4b4a7d','#555490','#7f7cc4','#24233f','#33325c','#26254a'],
 how:'No hitting! Catch a zombie toddler, turn, and gently send them tumbling back. They bowl over anyone in the way. One pair of hands, so send one off before you catch the next.',
 set:{segs:7,armed:false,throws:true,claw:180,reach:75,cool:150,rate:40,travel:5.2,enemy:88,fast:15,tough:20,shot:420,tap:'grab',breaks:false}},

cell:{name:'White cell',hero:'cell',shoot:'Antibody',grabs:'Swallow',foe:'germ',tell:true,pal:['#8c2f3f','#983647','#c4566a','#4a121d','#5c1a28','#43111c'],
 how:'Swallow germs up close, or fire antibodies from a distance. Every fifth germ you swallow heals you. Red blood cells are friends: let them through, never shoot them.',
 set:{segs:9,eats:true,reach:60,claw:180,cool:420,rate:70,enemy:68,fast:20,tough:15,tap:'grab'},
 pick:()=>'rbc',onlyGood:true,judge:()=>'friend',goal:S=>`<span>Swallowed</span>${tiles(Array(5).fill(''),(g,i)=>i<S.fed%5?'got dot':'dot')}`},

spell:{name:'Spelling',hero:'pencil',shoot:'Bounce',grabs:'Grab',say:true,harmless:true,pal:['#2f5fa0','#386bb0','#69a0e0','#15305a','#1d4175','#15305a'],
 how:'Grab the letters in order to spell the word. Wrong letters are harmless unless you grab them. Pick a language under Tuning.',
 set:{segs:6,travel:6.5,rate:44,enemy:55,claw:220,reach:95,ramp:0,life:5,tap:'grab',jitter:20},
 start(S,r){let w;do w=from(WORDS,r);while(S.goal&&w===S.goal.w);S.goal={w,i:0}},
 word:(G,c)=>G.w[LANG[c.lang]],
 need(G,c){return[this.word(G,c)[G.i]]},
 pick(good,G,c,r){const w=this.word(G,c);return good?w[r()*w.length|0]:from('ABCDEFGHIJKLMNOPRSTUVY',r)},
 judge(g,G,c){return g===this.word(G,c)[G.i]?'want':'bad'},
 got(g,G,c){G.i++;const w=this.word(G,c);return G.i>=w.length?{done:true,say:w.toLowerCase(),lang:c.lang}:{}},
 goal(S,c){const w=this.word(S.goal,c);return`<span class="pic">${S.goal.w[0]}</span>`+tiles([...w].map((x,i)=>i<S.goal.i||c.hint==='show'?x:'·'),(g,i)=>i<S.goal.i?'got':i===S.goal.i?'next':'')}},

cook:{name:'Kitchen',hero:'pot',shoot:'Block',grabs:'Add',pal:['#8a5a2b','#966433','#d09a55','#432810','#563617','#3e260f'],
 how:'Catch ingredients that fit the dish and block the ones that don’t. Most dishes have more than one right answer, so choose your own mix.',
 set:{segs:7,travel:5.6,rate:42,enemy:50,claw:220,reach:85,ramp:5,tap:'turn'},
 start(S,r){let d;do d=from(DISHES,r);while(S.goal&&d===S.goal.dish);S.goal={dish:d,have:[]}},
 need:cookLeft,
 pick(good,G,c,r){const d=G.dish,fit=[...d.must,...d.any];return good?from(fit,r):r()<.5?from(JUNK,r):from(FOODS.filter(f=>!fit.includes(f)),r)},
 judge(g,G){return cookLeft(G).includes(g)?'want':G.dish.must.includes(g)||G.dish.any.includes(g)?'extra':'bad'},
 got(g,G){G.have.push(g);return G.have.length>=G.dish.n?{done:true,say:G.dish.name+' is ready!'}:{}},
 goal(S){const G=S.goal,d=G.dish,miss=d.must.filter(x=>!G.have.includes(x)),free=d.n-G.have.length-miss.length;
  return`<span class="pic">${d.pic}</span><span>${d.name}</span>`+tiles([...G.have,...miss,...Array(free).fill('?')],(g,i)=>i<G.have.length?'got':g==='?'?'':'next')}},

calm:{name:'Wellness',hero:'lotus',shoot:'Block',grabs:'Catch',say:true,tell:true,pal:['#3f6f73','#467a7c','#80b8ac','#1c3a40','#28505a','#1c3a42'],
 how:'Block the things that stress you. Catch the things that build you up, and hear a small tip for each. You can’t lose.',
 set:{segs:6,travel:7.5,rate:30,enemy:50,ramp:0,jitter:20,god:true,juice:30,claw:300,reach:90,tap:'turn'},
 start(S){S.goal={tip:'Catch the gold ones.'}},need:()=>[],
 pick:(good,G,c,r)=>from(good?Object.keys(GOOD):STRESS,r),
 judge:g=>GOOD[g]?'want':'bad',got(g,G){G.tip=GOOD[g];return{say:G.tip}},
 goal:S=>`<span>${S.goal.tip}</span>`}};
})();

/* ---------- Characters, seen from above, facing +x, radius s ---------- */
const HEROES=(()=>{
const T=Math.PI*2,o=(g,x,y,r,c,ry=r)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,r,ry,0,0,T);g.fill()};
const p=(g,c,...a)=>{g.fillStyle=c;g.beginPath();for(let i=0;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);g.closePath();g.fill()};
const eyes=(g,s,x,y,r,c)=>{o(g,x*s,-y*s,r*s,c);o(g,x*s,y*s,r*s,c)};
const ln=(g,c,w,...a)=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap=g.lineJoin='round';g.beginPath();for(let i=0;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);g.stroke()};
return{
 blob:{name:'Turret',draw(g,s,c){g.fillStyle='#d9c79c';g.beginPath();g.roundRect(s*.5,-s*.32,s*.95,s*.64,s*.16);g.fill();o(g,0,0,s,c);eyes(g,s,.4,.38,.17,'#0b4442')}},
 drum:{name:'Drum',draw(g,s,c,pose){const h=pose.hit;for(const e of[-1,1])ln(g,'#e2b77a',s*.17,-s*.5,e*s*1.3,s*(.55+.3*h),e*s*(.55-.3*h));o(g,0,0,s*(1.08+.1*h),'#c23b57');o(g,0,0,s*(.88+.08*h),c);for(let i=0;i<8;i++){const a=i*T/8;o(g,Math.cos(a)*s*.98,Math.sin(a)*s*.98,s*.08,'#ffd24a')}eyes(g,s,.35,.3,.13,'#3a1230');p(g,'#ffd24a',s*1.2,-s*.25,s*1.6,0,s*1.2,s*.25)}},
 speaker:{name:'Speaker',draw(g,s,c,pose){const h=pose.hit;g.fillStyle='#2a3440';g.beginPath();g.roundRect(-s,-s*.95,s*1.7,s*1.9,s*.25);g.fill();p(g,'#ff6a4d',s*.6,-s*.45,s*1.45,-s*.85,s*1.45,s*.85,s*.6,s*.45);o(g,-s*.15,0,s*(.68+.12*h),'#111920');o(g,-s*.15,0,s*(.5+.12*h),c);eyes(g,s,.02,.2,.1,'#111920')}},
 clock:{name:'Clock',draw(g,s,c){o(g,0,0,s*1.12,'#d0a045');o(g,0,0,s*.94,c);for(let i=0;i<12;i++){const a=i*T/12;o(g,Math.cos(a)*s*.78,Math.sin(a)*s*.78,s*.06,'#5c430f')}ln(g,'#5c430f',s*.2,0,0,s*1.45,0);p(g,'#5c430f',s*1.3,-s*.28,s*1.75,0,s*1.3,s*.28);o(g,0,0,s*.18,'#ff6a4d')}},
 wizard:{name:'Cloaked wizard',draw(g,s,c){ln(g,'#b98a4a',s*.16,s*.1,s*1.05,s*1.35,s*.75);o(g,s*1.4,s*.74,s*.24,'#9fe8ff');p(g,'#4b2f86',s*.75,-s*.85,s*.75,s*.85,-s*.6,s*1.15,-s*1.5,0,-s*.6,-s*1.15);o(g,s*.15,0,s*.98,'#6a45b5',s*.98);o(g,s*.45,0,s*.5,c);p(g,'#e9e4f5',s*.55,-s*.38,s*1.25,0,s*.55,s*.38);p(g,'#3b2370',s*.4,-s*.7,s*.4,s*.7,-s*1.15,s*.15);o(g,-s*.15,0,s*.13,'#ffd24a')}},
 mech:{name:'Space mech',draw(g,s,c){for(const e of[-1,1]){g.fillStyle='#7c8fa3';g.fillRect(-s*.55,e*s*.98-s*.3,s*1.1,s*.6);g.fillStyle='#4a5a6b';g.fillRect(s*.35,e*s*.98-s*.15,s*1.05,s*.3)}p(g,'#b9c7d6',s*.9,-s*.4,s*.9,s*.4,s*.4,s*.8,-s*.8,s*.7,-s*.8,-s*.7,s*.4,-s*.8);o(g,s*.15,0,s*.46,c);o(g,s*.25,0,s*.32,'#38c6e8')}},
 monk:{name:'Monk',draw(g,s,c,pose){const h=pose.hit;o(g,-s*.1,0,s*.85,'#d9742b',s*1.15);p(g,'#a94f17',s*.3,-s*.95,s*.55,-s*.6,-s*.6,s*.95,-s*.85,s*.6);
  /* palms together at rest, thrown out on a strike */
  for(const e of[-1,1]){ln(g,'#e8b98d',s*.26,s*.05,e*s*.9,s*(.6+h*.8),e*s*(.12+h*.55));o(g,s*(.75+h*.9),e*s*(.1+h*.55),s*(.16+h*.12),'#e8b98d')}
  o(g,s*.05,0,s*.56,c==='#fff4dc'?'#f0c79c':c);for(const e of[-1,1])ln(g,'#5b2f16',s*.07,s*.34,e*s*.12,s*.36,e*s*.3)}},
 cell:{name:'White blood cell',draw(g,s,c,pose){g.fillStyle=c;g.beginPath();for(let i=0;i<=40;i++){const a=i/40*T,r=s*(1.12+.1*Math.sin(a*5+pose.t*2)+.07*Math.sin(a*3-pose.t*3));g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.fill();o(g,-s*.3,-s*.22,s*.36,'#b79be0');o(g,-s*.35,s*.25,s*.32,'#a585d6');eyes(g,s,.5,.32,.15,'#3a1f5c')}},
 sitter:{name:'Babysitter',draw(g,s,c){for(const e of[-1,1]){ln(g,'#4fc3b0',s*.32,0,e*s*.85,s*.7,e*s*.75);o(g,s*.95,e*s*.68,s*.2,'#f0c79c')}o(g,-s*.05,0,s*.62,'#4fc3b0',s*1.05);o(g,-s*.62,0,s*.32,'#8a4b22');o(g,0,0,s*.62,'#8a4b22');o(g,s*.2,0,s*.46,c==='#fff4dc'?'#f0c79c':c);eyes(g,s,.38,.2,.08,'#3b1d0a')}},
 pencil:{name:'Pencil',draw(g,s,c){g.fillStyle='#f28ba8';g.fillRect(-s*1.35,-s*.45,s*.4,s*.9);g.fillStyle='#c9d2da';g.fillRect(-s*1,-s*.48,s*.25,s*.96);g.fillStyle='#ffc93c';g.fillRect(-s*.8,-s*.48,s*1.35,s*.96);p(g,'#f3dcb3',s*.55,-s*.48,s*.55,s*.48,s*1.45,0);p(g,'#33302c',s*1.17,-s*.15,s*1.17,s*.15,s*1.45,0);o(g,s*.1,-s*.2,s*.17,c);o(g,s*.1,s*.2,s*.17,c);eyes(g,s,.15,.2,.08,'#33302c')}},
 pot:{name:'Cooking pot',draw(g,s,c,pose){ln(g,'#2f2f36',s*.3,-s*.8,0,-s*1.6,0);o(g,0,0,s*1.1,'#4a4a55');o(g,0,0,s*.92,c==='#fff4dc'?'#e2853a':c);for(let i=0;i<5;i++){const a=i*2.4+pose.t*.5;o(g,Math.cos(a)*s*.5,Math.sin(a)*s*.5,s*.13,'#f7b665')}ln(g,'#f3dcb3',s*.16,s*.1,0,s*1.45,0)}},
 lotus:{name:'Lotus',draw(g,s,c,pose){const b=1+.06*Math.sin(pose.t*1.2);for(const[n,r,col]of[[8,1.25,'#d98bb0'],[6,.9,'#f0b3cd']])for(let i=0;i<n;i++){g.save();g.rotate(i*T/n);o(g,s*r*.55*b,0,s*r*.5*b,col,s*.26);g.restore()}o(g,0,0,s*.42,c);o(g,s*.95,0,s*.14,'#ffd24a')}}};
})();

/* ---------- Things that come at you, facing +x, radius s. k is basic, fast or tough ---------- */
const FOES=(()=>{
const T=Math.PI*2,o=(g,x,y,r,c,ry=r)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,r,ry,0,0,T);g.fill()};
return{
 ninja(g,k,s,w){const c=w?'#fff':k==='tough'?'#8e2430':k==='fast'?'#33506e':'#2b2b38';if(k==='tough')o(g,-s*.1,0,s*.9,'#5c1520',s*1.35);
  for(const e of[-1,1]){g.fillStyle=c;g.beginPath();g.moveTo(-s*.6,e*s*.1);g.lineTo(-s*1.6,e*s*.55);g.lineTo(-s*1.2,e*s*.05);g.fill()}
  o(g,0,0,s,c);o(g,s*.42,0,s*.3,'#f0c79c',s*.68);for(const e of[-1,1])o(g,s*.52,e*s*.3,s*.12,'#1a1a1a')},
 toddler(g,k,s,w){const skin=w?'#fff':'#a9cf8c',shirt=k==='tough'?'#e0574f':k==='fast'?'#ffb03a':'#6fb7e8';
  for(const e of[-1,1]){g.strokeStyle=skin;g.lineWidth=s*.34;g.lineCap='round';g.beginPath();g.moveTo(0,e*s*.7);g.lineTo(s*1.25,e*s*.55);g.stroke()}
  o(g,-s*.35,0,s*.7,shirt,s*(k==='tough'?1.15:.95));o(g,0,0,s*.85,skin);o(g,-s*.3,0,s*.5,'#6b4a2b',s*.6);
  for(const e of[-1,1]){o(g,s*.42,e*s*.34,s*.23,'#fff');o(g,s*.48,e*s*.32,s*.09,'#333')}o(g,s*.74,0,s*.1,'#7a3b4a',s*.17)},
 germ(g,k,s,w){const c=w?'#fff':k==='tough'?'#7a4fc0':k==='fast'?'#c9d93a':'#6fc04a';g.strokeStyle=c;g.lineWidth=s*.2;g.lineCap='round';
  for(let i=0;i<9;i++){const a=i*T/9;g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(a)*s*1.4,Math.sin(a)*s*1.4);g.stroke();o(g,Math.cos(a)*s*1.4,Math.sin(a)*s*1.4,s*.17,c)}
  o(g,0,0,s*(k==='fast'?1.15:1),c,s*(k==='fast'?.75:1));for(const e of[-1,1]){o(g,s*.35,e*s*.32,s*.24,'#fff');o(g,s*.45,e*s*.28,s*.12,'#1d2b12')}}};
})();
