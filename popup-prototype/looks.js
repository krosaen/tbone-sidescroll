/* Looks: who you are, who comes at you, and the world around the page.
   To add one: add a row to LOOKS. A figure is either a picture (pic, optional crop outline in picture pixels)
   or a function that draws on a canvas. "right:false" means the figure faces left as drawn.
   Any picture works: a plain background is cut away, and a white paper edge is added. */
const TAU=Math.PI*2;
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d',{willReadFrequently:true})]};

/* ---- drawn figures: flat cut-paper shapes ---- */
function poly(g,col,...p){g.fillStyle=col;g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill()}
function blob(g,col,x,y,rx,ry=rx,a=0){g.fillStyle=col;g.beginPath();g.ellipse(x,y,rx,ry,a,0,TAU);g.fill()}
function limb(g,col,w,...p){g.strokeStyle=col;g.lineWidth=w;g.lineCap=g.lineJoin='round';g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()}
const boxer=(skin,shorts,glove,punch)=>[400,460,g=>{const d=punch?22:0;
 limb(g,skin,34,[165,270],[130,350],[108,425]);limb(g,skin,34,[205,270],[238,350],[250,425]);
 limb(g,'#2a2430',36,[112,405],[108,430],[128,434]);limb(g,'#2a2430',36,[250,405],[250,430],[272,434]);
 poly(g,shorts,[132,232],[232,232],[262,322],[196,326],[186,292],[166,326],[102,318]);poly(g,'#fff6df',[132,226],[233,226],[236,244],[130,244]);
 poly(g,skin,[124+d,128],[222+d,122],[234,232],[132,232]);
 blob(g,skin,190+d,82,38,43);poly(g,'#2a2430',[150+d,78],[156+d,36],[214+d,30],[230+d,58],[178+d,60],[166+d,92]);
 blob(g,'#2a2430',206+d,78,5);limb(g,'#2a2430',8,[200+d,102],[224+d,100]);
 limb(g,skin,30,[140+d,150],[150+d,200],[196+d,180]);blob(g,glove,212+d,166,30,27);
 if(punch){limb(g,skin,30,[212+d,146],[320,138]);blob(g,glove,346,134,38,32)}else{limb(g,skin,30,[214,146],[250,190],[272,140]);blob(g,glove,280,118,32,30)}}];
const bear=swipe=>[420,480,g=>{const b='#7a4a2b',d='#5c351d',l='#c79461';
 blob(g,d,140,425,52,34);blob(g,d,262,425,52,34);blob(g,b,200,300,112,140);blob(g,l,214,318,66,96);
 blob(g,b,146,62,26);blob(g,b,250,58,26);blob(g,l,146,64,13);blob(g,l,250,60,13);blob(g,b,200,116,78,70);
 blob(g,l,226,138,40,30);blob(g,'#20130c',244,124,14,10);blob(g,'#20130c',178,104,8);blob(g,'#20130c',230,98,8);
 poly(g,'#20130c',[210,146],[250,142],[238,168],[216,168]);poly(g,'#fff',[216,147],[226,147],[221,158]);poly(g,'#fff',[234,146],[244,144],[240,156]);
 limb(g,d,56,[110,230],[74,310]);if(swipe){limb(g,b,56,[284,220],[364,150]);for(const y of[112,132,152])poly(g,'#fff6df',[374,y],[414,y-8],[378,y+14])}
 else{limb(g,b,56,[290,230],[338,290]);for(const x of[326,342,358])poly(g,'#fff6df',[x,312],[x+12,310],[x+10,336])}}];
const wolf=leap=>[480,320,g=>{const a='#59647a',d='#3b4356',l='#b9c3d4',y=leap?-18:0;
 poly(g,d,[90,150+y],[10,leap?96:196],[30,leap?140:230],[110,190+y]);
 limb(g,d,24,[140,190+y],leap?[80,250]:[128,250],leap?[40,280]:[138,298]);limb(g,d,24,[300,190+y],leap?[370,232]:[290,250],leap?[420,238]:[300,298]);
 limb(g,a,26,[118,186+y],leap?[60,226]:[100,246],leap?[22,250]:[104,298]);limb(g,a,26,[320,190+y],leap?[390,206]:[330,250],leap?[440,204]:[336,298]);
 poly(g,a,[80,140+y],[210,120+y],[330,92+y],[356,180+y],[290,224+y],[150,214+y],[92,206+y]);
 poly(g,l,[250,214+y],[350,166+y],[340,204+y],[290,226+y]);
 poly(g,a,[300,110+y],[322,40+y],[346,70+y],[372,34+y],[384,84+y],[462,122+y],[452,142+y],[388,152+y],[340,176+y]);
 poly(g,l,[384,128+y],[458,128+y],[448,144+y],[388,154+y]);poly(g,'#fff',[412,144+y],[424,143+y],[419,160+y]);poly(g,'#fff',[434,143+y],[444,142+y],[440,156+y]);
 blob(g,'#ffd24a',388,98+y,8,6);blob(g,'#20130c',458,120+y,8,7)}];
/* a scribbled pest, in the spirit of the doodled wizard */
const scribble=mad=>[300,320,g=>{g.fillStyle='#fff';const L=(w,f)=>{g.strokeStyle='#111';g.lineWidth=w;g.lineCap=g.lineJoin='round';g.beginPath();f();g.stroke()};
 g.beginPath();g.moveTo(70,250);g.bezierCurveTo(30,60,120,50,150,56);g.bezierCurveTo(260,60,250,170,238,254);g.closePath();g.fill();L(6,()=>{g.moveTo(74,252);g.bezierCurveTo(30,60,120,50,150,56);g.bezierCurveTo(262,60,250,170,238,250);g.lineTo(206,228);g.lineTo(182,256);g.lineTo(150,230);g.lineTo(118,258);g.lineTo(96,232);g.closePath()});
 L(6,()=>{g.moveTo(96,74);g.lineTo(78,22);g.lineTo(126,58);g.moveTo(186,60);g.lineTo(222,18);g.lineTo(222,82)});
 L(6,()=>{g.moveTo(110,112);g.lineTo(142,126);g.moveTo(206,108);g.lineTo(176,126)});blob(g,'#111',130,138,7);blob(g,'#111',190,138,7);
 L(5,()=>{g.moveTo(112,184);for(let i=1;i<8;i++)g.lineTo(112+i*13,i%2?(mad?212:196):180)});
 L(6,()=>{g.moveTo(66,170);g.lineTo(24,mad?120:206);g.moveTo(244,170);g.lineTo(286,mad?112:204);g.moveTo(116,256);g.lineTo(108,300);g.lineTo(88,302);g.moveTo(192,254);g.lineTo(200,300);g.lineTo(222,302)})}];

/* ---- drawn worlds: 2048x1024, horizon half way up ---- */
const rnd=s=>()=>(s=(s*16807)%2147483647)/2147483647;
function world(top,low,ground,draw){return()=>{const[c,g]=cv(2048,1024),q=g.createLinearGradient(0,150,0,560);q.addColorStop(0,top);q.addColorStop(1,low);g.fillStyle=q;g.fillRect(0,0,2048,1024);draw(g,rnd(7));const f=g.createLinearGradient(0,555,0,720);f.addColorStop(0,ground+'00');f.addColorStop(.15,ground);g.fillStyle=f;g.fillRect(0,555,2048,469);return c}}
const crowd=world('#3b1d3f','#c2543f','#1d1022',(g,r)=>{for(let n=0;n<3;n++)for(let i=0;i<70;i++){const x=i*30+r()*20,y=470+n*32+r()*14;const c=['#8c3346','#5d2440','#331631'][n];blob(g,c,x,y,14,17);blob(g,c,x,y+42,24,30)}for(let i=0;i<8;i++)poly(g,'#ffe9a828',[i*256+128,120],[i*256+40,560],[i*256+216,560])});
const forest=world('#20344f','#e0a06a','#1a2620',(g,r)=>{blob(g,'#fff0c4',520,400,46);blob(g,'#fff0c4',1544,400,46);for(let n=0;n<3;n++)for(let i=0;i<64;i++){const x=i*33+r()*16,h=90+r()*70-n*14,y=575;const c=['#6f7f78','#41584f','#22362f'][n];for(let k=0;k<3;k++)poly(g,c,[x,y-h+k*h*.22],[x-14-k*7,y-h*.55+k*h*.25],[x+14+k*7,y-h*.55+k*h*.25])}});
const notebook=()=>{const[c,g]=cv(2048,1024);g.fillStyle='#f4efe0';g.fillRect(0,0,2048,1024);g.fillStyle='#9cc3dd';for(let y=0;y<1024;y+=26)g.fillRect(0,y,2048,2);g.strokeStyle='#333';g.lineWidth=5;const r=rnd(3);for(let k=0;k<2;k++){g.beginPath();g.moveTo(0,520);for(let x=0;x<=2048;x+=64)g.lineTo(x,x%2048?520-r()*110*(k?.5:1):520);g.stroke()}for(let i=0;i<14;i++){const x=70+i*146,y=300+r()*110;g.beginPath();for(let a=0;a<6;a++){const t=a*TAU*2/5-TAU/4;g.lineTo(x+18*Math.cos(t),y+18*Math.sin(t))}g.stroke()}return c};

const GUARD=[[40,40],[196,40],[196,182],[290,182],[290,594],[40,594]],PUNCH=[[197,40],[620,40],[620,580],[291,580],[291,181],[197,181]];
const box=(crop,right,paper)=>({pic:'boxers.jpg',crop,right,paper});
const night={page:['#d9ccb0','#cbbd9f'],book:'#7b2f2a',ground:'#05070c',glow:'#ffbf2e'};
export const LOOKS={
 engraving:{name:'Engraved boxers',world:'city.jpg',...night,hero:[box(GUARD,true,'#ffd97a'),box(PUNCH,false,'#ffd97a')],foe:[box(GUARD,true,'#ffffff'),box(PUNCH,false,'#ffffff')]},
 collage:{name:'Photo drummer',world:'city.jpg',...night,page:['#3a3a40','#313137'],book:'#111114',hero:[{pic:'drummer.png',right:true,paper:'#ffffff'}],foe:[box(GUARD,true,'#ff9d8a'),box(PUNCH,false,'#ff9d8a')]},
 doodle:{name:'Doodled wizard',world:notebook,page:['#fffdf5','#f1ecdd'],book:'#4a6fa5',ground:'#f4efe0',glow:'#ff9e2c',hero:[{pic:'wizard.jpg',crop:[[60,12],[372,12],[372,340],[60,340]],right:true,paper:'#fff3b0'}],foe:[{draw:scribble(false),right:true},{draw:scribble(true),right:true}]},
 paper:{name:'Cut-paper boxers',world:crowd,page:['#f2dfb4','#e6cf9d'],book:'#1f5a66',ground:'#1d1022',glow:'#ff9e1f',hero:[box(GUARD,true,'#ffc23d'),box(PUNCH,false,'#ffc23d')],foe:[box(GUARD,true,'#ff8a78'),box(PUNCH,false,'#ff8a78')]},
 drawn:{name:'Drawn boxers',world:crowd,page:['#f2dfb4','#e6cf9d'],book:'#1f5a66',ground:'#1d1022',glow:'#ff9e1f',hero:[{draw:boxer('#c98a5e','#1f5a66','#ffb52e',false),right:true},{draw:boxer('#c98a5e','#1f5a66','#ffb52e',true),right:true}],foe:[{draw:boxer('#e2b48c','#a8323a','#c9303c',false),right:true},{draw:boxer('#e2b48c','#a8323a','#c9303c',true),right:true}]},
 bear:{name:'Bear and wolves',world:forest,page:['#dfe6d2','#cdd8bf'],book:'#3f5a3a',ground:'#1a2620',glow:'#ffb52e',foeSize:.62,hero:[{draw:bear(false),right:true},{draw:bear(true),right:true}],foe:[{draw:wolf(false),right:true},{draw:wolf(true),right:true}]}};
export const PRINTS={none:'As it is',ink:'Black ink',dots:'Comic dots',duo:'Two-colour print'};

/* ---- pictures to paper cutouts ---- */
const cache={};
function img(src){return cache[src]||=new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=()=>{delete cache[src];no(Error('no picture '+src))};i.src=src})}
function printed(g,w,h,mode){if(mode==='none')return;const d=g.getImageData(0,0,w,h),p=d.data,L=new Float32Array(w*h);for(let i=0;i<L.length;i++)L[i]=(p[i*4]*.3+p[i*4+1]*.59+p[i*4+2]*.11)/255;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;let c;
  if(mode==='ink')c=L[i]<.5?[18,16,22]:[255,255,255];
  else if(mode==='dots'){const s=9,u=(x+y)/s,v=(x-y)/s,r=Math.hypot(u-Math.round(u),v-Math.round(v));c=r<(1-L[i])*.78?[28,24,60]:[255,255-90*(1-L[i]),255-150*(1-L[i])]}
  else c=L[i]<.38?[32,42,110]:L[i]<.72?[240,86,80]:[255,240,215];
  p[i*4]=c[0];p[i*4+1]=c[1];p[i*4+2]=c[2]}
 g.putImageData(d,0,0)}
function grow(a,w,h,r){const b=new Uint8Array(w*h),c=new Uint8Array(w*h);
 for(let y=0;y<h;y++){let n=-1e9;for(let x=0;x<w;x++){if(a[y*w+x])n=x;if(x-n<=r)b[y*w+x]=1}n=1e9;for(let x=w-1;x>=0;x--){if(a[y*w+x])n=x;if(n-x<=r)b[y*w+x]=1}}
 for(let x=0;x<w;x++){let n=-1e9;for(let y=0;y<h;y++){if(b[y*w+x])n=y;if(y-n<=r)c[y*w+x]=1}n=1e9;for(let y=h-1;y>=0;y--){if(b[y*w+x])n=y;if(n-y<=r)c[y*w+x]=1}}return c}

async function cutout(f,print){let src,sw,sh,o=[0,0],plain=false;
 if(f.draw){const[w,h,fn]=f.draw,[c,g]=cv(w,h);fn(g);src=c;sw=w;sh=h}
 else{const i=await img(f.url||'pics/'+f.pic);sw=i.naturalWidth;sh=i.naturalHeight;src=i;
  if(f.crop){const xs=f.crop.map(p=>p[0]),ys=f.crop.map(p=>p[1]);o=[Math.min(...xs),Math.min(...ys)];sw=Math.max(...xs)-o[0];sh=Math.max(...ys)-o[1];plain=true}}
 const k=Math.min(1,480/Math.max(sw,sh)),pad=14,iw=Math.round(sw*k),ih=Math.round(sh*k),w=iw+pad*2,h=ih+pad*2,[a,g]=cv(w,h);
 if(f.crop){g.fillStyle='#fff';g.fillRect(0,0,w,h);g.beginPath();f.crop.forEach(([x,y])=>g.lineTo((x-o[0])*k+pad,(y-o[1])*k+pad));g.clip()}
 g.drawImage(src,0,0,src.naturalWidth||sw,src.naturalHeight||sh,pad-o[0]*k,pad-o[1]*k,(src.naturalWidth||sw)*k,(src.naturalHeight||sh)*k);
 /* what is figure and what is background? see-through pixels, else a plain background colour, else keep the whole photo */
 const p=g.getImageData(0,0,w,h).data,ink=new Uint8Array(w*h);let clear=0,mult=false;
 for(let y=pad;y<h-pad;y+=3)for(let x=pad;x<w-pad;x+=3)if(p[(y*w+x)*4+3]<100)clear++;
 if(!plain&&clear>iw*ih/9*.02){for(let i=0;i<ink.length;i++)ink[i]=p[i*4+3]>90}
 else{const e=[];for(let x=pad+3;x<w-pad-3;x+=4)e.push((pad+3)*w+x,(h-pad-4)*w+x);for(let y=pad+3;y<h-pad-3;y+=4)e.push(y*w+pad+3,y*w+w-pad-4);
  const med=c=>e.map(i=>p[i*4+c]).sort((x,y)=>x-y)[e.length>>1],bg=plain?[255,255,255]:[med(0),med(1),med(2)],far=i=>Math.abs(p[i*4]-bg[0])+Math.abs(p[i*4+1]-bg[1])+Math.abs(p[i*4+2]-bg[2]);
  const flat=plain||e.filter(i=>far(i)<60).length>e.length*.8;
  for(let y=pad+2;y<h-pad-2;y++)for(let x=pad+2;x<w-pad-2;x++){const i=y*w+x;ink[i]=flat?far(i)>110:1}
  mult=flat&&Math.min(...bg)>200}
 const near=grow(ink,w,h,5),out=new Uint8Array(w*h),q=[0];out[0]=1;while(q.length){const i=q.pop(),x=i%w;for(const j of[x?i-1:-1,x<w-1?i+1:-1,i-w,i+w])if(j>=0&&j<out.length&&!out[j]&&!near[j]){out[j]=1;q.push(j)}}
 let x0=w,x1=0,y0=h,y1=0;for(let i=0;i<out.length;i++)if(!out[i]){const x=i%w,y=i/w|0;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
 if(x1<=x0)return cutout({draw:scribble(false),right:true},print);
 const[t,b]=cv(w,h);b.fillStyle='#fff';b.fillRect(0,0,w,h);b.drawImage(a,0,0);printed(b,w,h,print);
 const[m,mg]=cv(w,h),md=mg.createImageData(w,h);for(let i=0;i<out.length;i++)md.data[i*4+3]=out[i]?0:255;mg.putImageData(md,0,0);
 const[r,z]=cv(x1-x0+3,y1-y0+3);z.translate(1-x0,1-y0);z.drawImage(m,0,0);z.globalCompositeOperation='source-in';z.fillStyle=f.paper||'#fff';z.fillRect(0,0,w,h);z.globalCompositeOperation='source-atop';
 if(!mult&&print==='none')z.drawImage(a,0,0);else{z.globalCompositeOperation='multiply';z.drawImage(t,0,0);z.globalCompositeOperation='destination-in';z.drawImage(m,0,0)}
 return{canvas:r,right:f.right!==false,ratio:r.width/r.height}}

/* mine: {hero:url, foe:url} pictures the player added */
export async function build(id,print,mine={}){const L=LOOKS[id],own=u=>[{url:u,right:true}],set=a=>Promise.all(a.map(f=>cutout(f,print)));
 const[hero,foe,w]=await Promise.all([set(mine.hero?own(mine.hero):L.hero),set(mine.foe?own(mine.foe):L.foe),typeof L.world==='function'?L.world():img('pics/'+L.world)]);
 return{...L,id,hero,foe,world:w,foeSize:mine.foe?1:L.foeSize||1}}
export async function available(){const ok=[];for(const[id,L]of Object.entries(LOOKS)){const p=[...L.hero,...L.foe].map(f=>f.pic).concat(typeof L.world==='string'?L.world:[]).filter(Boolean);try{await Promise.all(p.map(x=>img('pics/'+x)));ok.push(id)}catch{}}return ok}
/* shrink a photo from the phone before keeping it */
export async function shrink(file){const u=URL.createObjectURL(file);try{const i=await img(u),k=Math.min(1,520/Math.max(i.naturalWidth,i.naturalHeight)),[c,g]=cv(Math.round(i.naturalWidth*k),Math.round(i.naturalHeight*k));g.drawImage(i,0,0,c.width,c.height);return c.toDataURL('image/png')}finally{delete cache[u];URL.revokeObjectURL(u)}}
export function word(text,col){const[c,g]=cv(360,200);g.translate(180,100);g.rotate(-.1);g.beginPath();for(let i=0;i<28;i++){const a=i/28*TAU,r=i%2?1:.74;g.lineTo(Math.cos(a)*172*r,Math.sin(a)*92*r)}g.closePath();g.fillStyle='#fff';g.fill();g.save();g.clip();g.scale(.92,.9);g.beginPath();for(let i=0;i<28;i++){const a=i/28*TAU,r=i%2?1:.74;g.lineTo(Math.cos(a)*172*r,Math.sin(a)*92*r)}g.fillStyle=col;g.fill();g.restore();g.font='900 66px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=10;g.strokeStyle='#221a2c';g.lineJoin='round';g.strokeText(text,0,4);g.fillStyle='#fff';g.fillText(text,0,4);return c}
