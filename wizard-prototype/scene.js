/* Everything you see. The mountain is drawn once with its blur baked in, so phones only draw the fight itself each frame. */
import * as THREE from 'three';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {TAU,SHIELD_R,SHIELD_W} from './game.js';
import {hugeDragon,crystalEagle} from './beasts.js';
const {sin,cos,abs,min,max,PI,hypot}=Math,V=(x,y,z)=>new THREE.Vector3(x,y,z),C=(...a)=>new THREE.Color(...a);
const ELEV=50*PI/180,FOOT=-1.42,MOON=V(-.55,1,-.62).normalize();
const clamp=(v,a=0,b=1)=>max(a,min(b,v)),smooth=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)};
export const SQUASH=sin(ELEV); /* how much the tilted camera flattens up and down */

/* ---------- noise ---------- */
function h3(x,y,z){let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(z,2147483647)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296}
function noise(x,y,z){const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),f=t=>t*t*(3-2*t),u=f(x-X),v=f(y-Y),w=f(z-Z),l=(a,b,t)=>a+(b-a)*t;
 return l(l(l(h3(X,Y,Z),h3(X+1,Y,Z),u),l(h3(X,Y+1,Z),h3(X+1,Y+1,Z),u),v),l(l(h3(X,Y,Z+1),h3(X+1,Y,Z+1),u),l(h3(X,Y+1,Z+1),h3(X+1,Y+1,Z+1),u),v),w)}
function ridged(x,y,z,o=5){let s=0,a=.5,n=0;for(let i=0;i<o;i++){const r=1-abs(noise(x,y,z)*2-1);s+=r*r*a;n+=a;a*=.5;x=x*2.07+7;y=y*2.07+3;z=z*2.07+5}return s/n}
const GN=`
float h31(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n3(p);a*=.5;p=p*2.03+11.;}return s;}`;

/* Adds moonlight along edges and planes that face up, on top of a normal material */
const T={value:0};
function moonlit(m,{rim=1,vert='',vhead='',fhead='',out='',fnormal=''}={}){
 m.onBeforeCompile=s=>{s.uniforms.uT=T;
  s.vertexShader='uniform float uT;varying vec3 vWP;\n'+vhead+'\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+vert)
   .replace('#include <project_vertex>','#include <project_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvWP=(modelMatrix*q).xyz;}');
  s.fragmentShader='uniform float uT;varying vec3 vWP;\n'+GN+fhead+'\n'+s.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+fnormal)
   .replace('#include <opaque_fragment>',`{vec3 VV=normalize(vViewPosition);float nv=clamp(dot(normal,VV),0.,1.);float up=inverseTransformDirection(normal,viewMatrix).y;
   ${out}
   outgoingLight+=vec3(.62,.78,1.15)*${rim.toFixed(2)}*pow(1.-nv,2.6)*smoothstep(-.15,.75,up);}\n#include <opaque_fragment>`)};
 m.customProgramCacheKey=()=>rim+vert+out+fnormal;return m}

/* ---------- mountain ---------- */
function spire(rings,segs,depth,top,seed,scale=1){const p=[],ix=[];
 for(let i=0;i<=rings;i++){const t=i/rings,cap=min(1,i/7),h=i<=7?0:depth*Math.pow((i-7)/(rings-7),1.75);
  for(let j=0;j<=segs;j++){const a=j%segs/segs*TAU,cx=cos(a),cz=sin(a);
   const base=(.92*cap+h*.2+Math.pow(h,1.25)*.035)*scale,big=ridged(cx*1.6+seed,h*.035+seed,cz*1.6,3)-.45,mid=ridged(cx*(2+h*.25)+seed*2,h*.33,cz*(2+h*.25),5)-.4;
   const amt=smooth(0,2.2,h),r=base*(1+big*.75*amt)+mid*(.12+h*.085)*(i<4?0:1)*scale;
   const y=-h-(i<=7?ridged(cx*cap*2+9,1,cz*cap*2,4)*.09*cap:0)+(ridged(cx*3+seed,h*.8,cz*3,3)-.5)*min(.5,h*.25);
   p.push(cx*r,top+y,cz*r)}}
 for(let i=0;i<rings;i++)for(let j=0;j<segs;j++){const a=i*(segs+1)+j,b=a+segs+1;ix.push(a,a+1,b,a+1,b+1,b)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();
 /* close the seam in the shading */
 const n=g.attributes.normal;for(let i=0;i<=rings;i++){const a=i*(segs+1),b=a+segs;n.setXYZ(b,n.getX(a),n.getY(a),n.getZ(a))}
 for(let j=0;j<=segs;j++)n.setXYZ(j,0,1,0);
 return g}
const rock=blur=>moonlit(new THREE.MeshStandardMaterial({color:0x6d7078,roughness:.86,metalness:.05,transparent:blur,blending:blur?THREE.NoBlending:THREE.NormalBlending}),{rim:.55,
 fnormal:`{float d=length(vViewPosition);vec3 q=vWP*vec3(1.5,2.1,1.5);float e=.07;float b0=fbm(q)+.45*fbm(q*3.7);
  vec3 g=vec3(fbm(q+vec3(e,0,0))+.45*fbm((q+vec3(e,0,0))*3.7)-b0,fbm(q+vec3(0,e,0))+.45*fbm((q+vec3(0,e,0))*3.7)-b0,fbm(q+vec3(0,0,e))+.45*fbm((q+vec3(0,0,e))*3.7)-b0)/e;
  normal=normalize(normal-(viewMatrix*vec4(g,0.)).xyz*.62);}`,
 out:`float cr=fbm(vWP*vec3(1.1,2.6,1.1));outgoingLight*=.5+1.05*cr;
  float sn=smoothstep(.62,.86,up+.25*(fbm(vWP*4.)-.5));outgoingLight+=vec3(.10,.125,.17)*sn;
  ${blur?`float dp=smoothstep(-7.,-62.,vWP.y);outgoingLight=mix(outgoingLight*mix(vec3(1.),vec3(.34,.42,.8),dp),vec3(.004,.007,.024),pow(dp,1.05)*.94);diffuseColor.a=dp;if(!(dot(outgoingLight,outgoingLight)<400.))outgoingLight=vec3(.02,.04,.1);`:''}`});

/* ---------- robe art: gold drawn onto the cloth, bands follow the hem and cuffs ---------- */
function art(w,h,paint){const mk=()=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c},a=mk(),b=mk();
 for(const[c,gold,mask]of[[a,'#e9b84e',false],[b,'#ffffff',true]])paint(c.getContext('2d'),gold,mask,w,h);
 const t=c=>{const t=new THREE.CanvasTexture(c);t.wrapS=THREE.RepeatWrapping;t.anisotropy=8;return t},m=t(a),k=t(b);m.colorSpace=THREE.SRGBColorSpace;return[m,k]}
function runes(x,X,y,s,n,seed){for(let i=0;i<n;i++){const cx=X*(i+.5)/n;x.save();x.translate(cx,y);x.beginPath();const r=k=>h3(i,k,seed);
  x.moveTo(0,-s);x.lineTo(0,s);for(let k=0;k<3;k++){const yy=(r(k)-.5)*1.6*s,d=r(k+5)<.5?-1:1;x.moveTo(0,yy);x.lineTo(d*s*.65,yy+(r(k+9)-.5)*s)}
  if(r(20)<.4){x.moveTo(s*.4,0);x.arc(0,0,s*.4,0,TAU)}x.stroke();x.restore()}}
const line=(x,w,y,t)=>{x.fillRect(0,y-t/2,w,t)};
function star(x,cx,cy,r,n=5,k=.42){x.beginPath();for(let i=0;i<n*2;i++){const a=i*PI/n-PI/2,q=i%2?r*k:r;x[i?'lineTo':'moveTo'](cx+cos(a)*q,cy+sin(a)*q)}x.closePath();x.fill()}
function serpent(x,pts,wid,gold,dark){const n=pts.length;x.lineCap='round';
 for(const[g,c]of[[1.35,gold],[1,dark]])for(let i=0;i<n-1;i++){const t=i/n,w=wid*(.25+.95*Math.pow(sin(PI*min(1,t*1.04+.03)),.6));x.strokeStyle=c;x.lineWidth=w*g;x.beginPath();x.moveTo(...pts[i]);x.lineTo(...pts[i+1]);x.stroke()}
 x.strokeStyle=x.fillStyle=gold;for(let i=2;i<n-3;i+=2){const[a,b]=pts[i],[c,d]=pts[i+1],A=Math.atan2(d-b,c-a),t=i/n,w=wid*.5*(.25+.95*Math.pow(sin(PI*min(1,t*1.04+.03)),.6));
  x.lineWidth=wid*.07;x.beginPath();x.arc(a,b,w*.8,A-1.25,A+1.25);x.stroke();
  x.beginPath();x.moveTo(a+cos(A-PI/2)*w,b+sin(A-PI/2)*w);x.lineTo(a+cos(A-PI/2-.5)*w*2,b+sin(A-PI/2-.5)*w*2);x.lineTo(c+cos(A-PI/2)*w,d+sin(A-PI/2)*w);x.fill()}
 for(const f of[.3,.62]){const i=Math.floor(n*f),[a,b]=pts[i];for(const s of[-1,1]){x.lineWidth=wid*.16;x.beginPath();x.moveTo(a,b);x.quadraticCurveTo(a+s*wid*1.1,b+wid*.5,a+s*wid*1.3,b+wid*1.3);x.stroke();for(const q of[-.4,0,.4]){x.lineWidth=wid*.09;x.beginPath();x.moveTo(a+s*wid*1.3,b+wid*1.3);x.lineTo(a+s*wid*1.3+q*wid,b+wid*1.8);x.stroke()}}}
 const[a,b]=pts[n-1],[c,d]=pts[n-4],A=Math.atan2(b-d,a-c);x.save();x.translate(a,b);x.rotate(A);x.scale(wid/40,wid/40);if(abs(A)>PI/2)x.scale(1,-1);
 x.fillStyle=gold;x.beginPath();x.moveTo(-14,-24);x.lineTo(-52,-54);x.lineTo(-8,-34);x.lineTo(-30,-72);x.lineTo(12,-32);x.quadraticCurveTo(50,-30,84,-12);x.lineTo(80,0);x.lineTo(34,4);x.lineTo(76,16);x.quadraticCurveTo(36,34,-10,26);x.closePath();x.fill();
 x.fillStyle=dark;x.beginPath();x.ellipse(22,-14,8,5,.2,0,TAU);x.fill();x.strokeStyle=gold;x.lineWidth=4;for(const s of[-1,1]){x.beginPath();x.moveTo(78,-8);x.bezierCurveTo(120,-30*s,130,30*s,170,-8*s);x.stroke()}x.restore()}
const robeArt=()=>art(2048,1024,(x,gold,mask,w,h)=>{const dark=mask?'#000':'#2a0a58';
 if(mask){x.fillStyle='#000';x.fillRect(0,0,w,h)}else{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#8a24c4');g.addColorStop(.55,'#6d17a8');g.addColorStop(1,'#480c80');x.fillStyle=g;x.fillRect(0,0,w,h);
  x.globalAlpha=.16;x.strokeStyle='#b58cff';x.lineWidth=2;for(let i=0;i<32;i++)for(let j=0;j<14;j++){x.beginPath();x.arc(i*64+(j%2)*32,j*64+20,20,0,TAU);x.stroke();x.beginPath();x.arc(i*64+(j%2)*32,j*64+20,9,0,TAU);x.stroke()}x.globalAlpha=1}
 x.fillStyle=x.strokeStyle=gold;
 /* hem: rings, runes and flames */
 line(x,w,1010,20);line(x,w,984,6);line(x,w,886,8);line(x,w,872,3);x.lineWidth=7;runes(x,w,935,27,38,3);
 for(let i=0;i<32;i++){const c=i*64+32;x.beginPath();x.moveTo(c-30,868);x.quadraticCurveTo(c-16,836,c,806);x.quadraticCurveTo(c+16,836,c+30,868);x.closePath();x.lineWidth=4;x.stroke();x.beginPath();x.arc(c,848,6,0,TAU);x.fill()}
 /* belt and collar */
 line(x,w,392,12);line(x,w,336,12);x.lineWidth=5;for(let i=0;i<64;i++){x.beginPath();x.moveTo(i*32,342);x.lineTo(i*32+16,386);x.lineTo(i*32+32,342);x.stroke()}
 line(x,w,30,16);line(x,w,54,5);for(let i=0;i<16;i++){star(x,i*128+64,110,16,4,.3);x.beginPath();x.arc(i*128,110,11,.6,5.4);x.lineWidth=5;x.stroke()}
 /* two dragons wind right around the robe */
 for(const o of[0,.5]){const p=[];for(let i=0;i<74;i++){const t=i/73;p.push([(o+.03+t*.37)*w,672+sin(t*PI*4.4)*84*(1-t*.2)-t*20])}serpent(x,p,46,gold,mask?'#000':'#1b0538');
  x.fillStyle=gold;star(x,(o+.46)*w%w,560,26,8,.5);x.lineWidth=5;x.strokeStyle=gold;x.beginPath();x.arc((o+.46)*w%w,560,38,0,TAU);x.stroke()}
 for(let i=0;i<46;i++){x.fillStyle=gold;star(x,h3(i,1,1)*w,430+h3(i,2,1)*360,3+h3(i,3,1)*6,4,.3)}});
const sleeveArt=()=>art(512,512,(x,gold,mask,w,h)=>{x.fillStyle=mask?'#000':'#7219ac';x.fillRect(0,0,w,h);x.fillStyle=x.strokeStyle=gold;
 for(const y of[70,128,186])line(x,w,y,9);x.lineWidth=5;for(let i=0;i<16;i++){x.beginPath();x.moveTo(i*32,75);x.lineTo(i*32+16,122);x.lineTo(i*32+32,75);x.stroke()}
 const p=[];for(let i=0;i<40;i++)p.push([30+i/39*380,290+sin(i/39*PI*3)*42]);serpent(x,p,17,gold,mask?'#000':'#2a0a58');x.fillStyle=x.strokeStyle=gold;
 line(x,w,376,6);line(x,w,496,26);line(x,w,460,5);x.lineWidth=6;runes(x,w,418,22,11,8)});
const cloth=([map,mask],wave)=>moonlit(new THREE.MeshStandardMaterial({map,roughness:.86,metalness:0,side:THREE.DoubleSide,emissive:0xff9a1c,emissiveMap:mask,emissiveIntensity:.42}),{rim:.6,
 vhead:'uniform float uC;',vert:wave,out:'outgoingLight*=vec3(1.35,.95,1.1);'});
function lathe(pts,seg,fold,vs){const p=new THREE.SplineCurve(pts.map(q=>new THREE.Vector2(...q))).getPoints(36),pos=[],uv=[],ix=[],n=p.length;
 for(let i=0;i<n;i++)for(let j=0;j<=seg;j++){const a=j%seg/seg*TAU,r=p[i].x*(1+fold(a,i/(n-1)));pos.push(cos(a)*r,p[i].y,sin(a)*r);uv.push(j/seg,1-(vs?vs(i/(n-1)):i/(n-1)))}
 for(let i=0;i<n-1;i++)for(let j=0;j<seg;j++){const a=i*(seg+1)+j,b=a+seg+1;ix.push(a,a+1,b,a+1,b+1,b)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
 const N=g.attributes.normal;for(let i=0;i<n;i++){const a=i*(seg+1);N.setXYZ(a+seg,N.getX(a),N.getY(a),N.getZ(a))}return g}

/* ---------- glowing energy: spheres, fireballs, weak points ---------- */
const ENERGY=(shield)=>new THREE.ShaderMaterial({uniforms:{uT:T,uK:{value:1},uA:{value:1}},transparent:true,depthWrite:false,side:shield?THREE.DoubleSide:THREE.FrontSide,
 blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
 vertexShader:`attribute vec3 aCol;attribute float aSeed;varying vec3 vN,vP,vV,vC;varying float vS;varying vec2 vUv;uniform float uT;
 void main(){vUv=uv;vC=aCol;vS=aSeed;vP=position;vec4 p=vec4(position,1.);vec3 n=normal;
 #ifdef USE_INSTANCING
 p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
 #endif
 p=modelViewMatrix*p;vN=normalize(normalMatrix*n);vV=normalize(-p.xyz);gl_Position=projectionMatrix*p;}`,
 fragmentShader:`uniform float uT,uK,uA;varying vec3 vN,vP,vV,vC;varying float vS;varying vec2 vUv;${GN}
 void main(){float nv=min(1.,abs(dot(normalize(vN),vV)));vec3 q=${shield?'vP*3.2':'normalize(vP)*1.9'}+vS*7.;
 float a=abs(n3(q*1.7+vec3(0.,uT*3.1,uT*2.))*2.-1.),b=abs(n3(q*3.6-vec3(uT*4.,0.,uT*3.))*2.-1.);
 float bolt=pow(1.-a,14.)+.7*pow(1.-b,16.);float sw=fbm(q*1.4+uT*.8);
 ${shield?`float e=max(smoothstep(.93,.985,abs(vUv.x*2.-1.)),smoothstep(.86,.97,abs(vUv.y*2.-1.)));
 vec3 c=vC*(.35+sw*.9+pow(1.-nv,2.)*.8)*uK+(vec3(.9,.8,1.)*bolt*1.5+vC*e*3.+e*.8)*uK;float al=clamp(.38+e+bolt*.5,0.,1.)*uA;gl_FragColor=vec4(c*uA,al);`
 :`vec3 c=vC*(.55+1.5*sw)+vC*2.2*pow(1.-nv,2.)+vec3(1.,.96,1.)*(bolt*2.4+pow(nv,5.)*.55);gl_FragColor=vec4(c*uK,.92*smoothstep(0.,.25,nv));`}}`});

/* ---------- dragon parts, all pointing along +x ---------- */
function paint(g,f){g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const p=g.attributes.position,c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++)c.set(f(p.getX(i),p.getY(i),p.getZ(i)),i*3);g.setAttribute('color',new THREE.BufferAttribute(c,3));return g}
const m4=(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),V(sx,sy,sz));
function plate(){/* one body ring: narrow in front, a flared lip over the next one, a spine on top */
 const pr=[[.02,-.36],[.25,-.36],[.335,-.27],[.345,-.2],[.3,-.12],[.27,.05],[.22,.22],[.15,.36],[.02,.42]].map(q=>new THREE.Vector2(...q));
 const b=new THREE.LatheGeometry(pr,18);b.rotateZ(-PI/2);b.scale(1,.82,1.08);
 const s=new THREE.ConeGeometry(.075,.3,5);s.applyMatrix4(m4(-.14,.33,0,0,0,.95,1,1,.55));
 const s2=[-1,1].map(k=>{const c=new THREE.ConeGeometry(.045,.17,4);c.applyMatrix4(m4(-.18,.24,k*.17,k*.5,0,1,1));return c});
 return mergeGeometries([paint(b,(x,y)=>y<-.12?[.55,.62,.5]:[.8,.8,.8]),paint(s,()=>[1.5,1.5,1.5]),...s2.map(q=>paint(q,()=>[1.4,1.4,1.4]))])}
function headGeo(){const top=new THREE.SphereGeometry(.34,20,14),p=top.attributes.position;
 for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const f=clamp(x/.34);x=x>0?x*(1+f*1.15):x*1.05;const w=1-f*.5;z*=w;y*=.72-f*.24;if(f>.75)y+=.045*(f-.75)*4;y-=f*.03;p.setXYZ(i,x,y,z)}top.computeVertexNormals();
 const jaw=new THREE.SphereGeometry(.2,14,8);jaw.applyMatrix4(m4(.24,-.17,0,0,0,-.16,1.9,.42,.9));const G=[paint(top,()=>[.95,.95,.95]),paint(jaw,()=>[.7,.75,.65])];
 for(const k of[-1,1]){const c=new THREE.CatmullRomCurve3([V(-.08,.16,k*.16),V(-.34,.36,k*.27),V(-.68,.42,k*.3),V(-.92,.56,k*.25)]),h=new THREE.TubeGeometry(c,12,.055,7),q=h.attributes.position;
  for(let i=0;i<13;i++){const o=c.getPointAt(i/12),s=1-i/12*.92;for(let j=0;j<=7;j++){const n=i*8+j;q.setXYZ(n,o.x+(q.getX(n)-o.x)*s,o.y+(q.getY(n)-o.y)*s,o.z+(q.getZ(n)-o.z)*s)}}h.computeVertexNormals();G.push(paint(h,()=>[1.7,1.7,1.6]));
  for(let i=0;i<3;i++){const s=new THREE.ConeGeometry(.05,.3-i*.05,4);s.applyMatrix4(m4(-.2-i*.02,.02-i*.1,k*(.3-i*.02),k*(PI/2-.5),0,1.05,1));G.push(paint(s,()=>[1.3,1.3,1.3]))}
  const br=new THREE.SphereGeometry(.09,8,6);br.applyMatrix4(m4(.17,.16,k*.15,0,k*.3,-.25,1.7,.6,.7));G.push(paint(br,()=>[1.3,1.3,1.3]));
  const w=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(.66,-.02,k*.1),V(.74,.0,k*.32),V(.5,.04,k*.6),V(.25,.02,k*.62)]),10,.014,4);G.push(paint(w,()=>[1.6,1.6,1.4]))}
 return mergeGeometries(G)}
function eyeGeo(){return mergeGeometries([-1,1].map(k=>{const e=new THREE.SphereGeometry(.052,8,6);e.applyMatrix4(m4(.23,.1,k*.19,0,k*.4,0,1.35,1,.8));return e}))}
function finGeo(){/* a leg that works like an oar */const s=new THREE.Shape();s.moveTo(.1,0);s.quadraticCurveTo(.1,.3,-.12,.62);s.quadraticCurveTo(-.1,.3,-.12,0);const g=new THREE.ExtrudeGeometry(s,{depth:.015,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:1,curveSegments:5});g.rotateX(PI/2);return paint(g,(x,y,z)=>[.6+z*1.4,.7+z*1.4,.7+z*1.2])}
function wingGeo(){const s=new THREE.Shape();s.moveTo(.22,0);s.lineTo(.34,.55);s.lineTo(.1,1.35);s.lineTo(-.28,1.95);s.quadraticCurveTo(-.32,1.5,-.62,1.42);s.quadraticCurveTo(-.5,1.05,-.8,.8);s.quadraticCurveTo(-.55,.5,-.6,.1);s.lineTo(-.2,0);const m=new THREE.ShapeGeometry(s,8);m.rotateX(PI/2);
 const b=(a,c,r)=>{const g=new THREE.TubeGeometry(new THREE.LineCurve3(V(a[0],.01,a[1]),V(c[0],.01,c[1])),1,r,5);return paint(g,()=>[1.5,1.5,1.5])};
 return mergeGeometries([paint(m,(x,y,z)=>[.75,.85,.9]),b([.22,0],[.34,.55],.04),b([.34,.55],[.1,1.35],.03),b([.1,1.35],[-.28,1.95],.02),b([.34,.55],[-.62,1.42],.018),b([.34,.55],[-.8,.8],.018),b([.3,.4],[-.6,.1],.015)])}
const scaleMat=(o={})=>moonlit(new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.33,metalness:.42,...o}),{rim:.55,
 vhead:'attribute vec3 aFx;varying vec3 vFx;varying vec3 vOP;',vert:'vFx=aFx;vOP=position;',fhead:'varying vec3 vFx;varying vec3 vOP;',
 fnormal:'{float a=atan(vOP.z,vOP.y)*7.;float sc=sin(a+floor(vOP.x*16.)*3.14)*sin(vOP.x*50.);normal=normalize(normal+vec3(0.,sc*.13,sc*.13));}',
 out:`float lit=dot(outgoingLight,vec3(.33));float ph=nv*1.05+vFx.x+up*.22;vec3 ir=.5+.5*cos(6.2832*(ph*vec3(.9,.8,.62)+vec3(.62,.18,.98)));
  ir=mix(vec3(.02,.2,.95),mix(vec3(.0,.85,.62),vec3(.1,1.,.28),ir.r),smoothstep(.1,.9,ir.g));ir=mix(ir,vec3(.45,.12,1.),pow(ir.b*.0+smoothstep(.82,1.,ir.r)*.5,1.));
  outgoingLight=ir*(pow(lit,1.35)*1.15+.03)+vec3(.8,.95,1.)*max(0.,lit-.75)*.45+ir*pow(1.-nv,2.)*.22;
  outgoingLight=mix(outgoingLight,vec3(3.,2.6,3.4),vFx.y);outgoingLight+=vec3(3.2,1.1,.15)*vFx.z;`});

/* Dragon fire: a small dark red sun. Fine bright threads drift over its face, with a hot edge and short flames around it */
const SUN=new THREE.ShaderMaterial({uniforms:{uT:T},transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
 vertexShader:'attribute float aSeed,aMine;varying vec2 u;varying float s,m;void main(){u=uv*2.-1.;s=aSeed;m=aMine;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
 fragmentShader:`uniform float uT;varying vec2 u;varying float s,m;${GN}
 float threads(vec3 q,float t){/* long thin lines that follow a slowly turning flow */vec3 w=vec3(n3(q*1.7+t*.25),n3(q*1.7+9.+t*.2),n3(q*1.7+21.))-.5;q+=w*1.1;float a=1.-abs(n3(vec3(q.x*2.2,q.y*12.,q.z*2.2+t*.9))*2.-1.),b=1.-abs(n3(vec3(q.x*4.,q.y*25.+t*.7,q.z*4.))*2.-1.);return pow(a,5.)*.75+pow(b,6.)*.45;}
 void main(){float R=.56,d=length(u)/R,t=uT+s*13.;vec3 c=vec3(0.);float al=0.;
  float a=atan(u.y,u.x),fl=n3(vec3(cos(a)*3.2,sin(a)*3.2,t*1.8-d*1.6))*.65+n3(vec3(cos(a)*9.,sin(a)*9.,t*2.6-d*3.))*.35;
  float co=max(0.,1.-(d-1.)/(.2+.62*fl))*step(1.,d);co*=co;c+=vec3(1.7,.13,.02)*co;al=max(.75*co,.55*smoothstep(1.75,1.,d));
  if(d<1.04){float z=sqrt(max(0.,1.-d*d));vec3 q=vec3(u/R,z);float r=t*.55;q.xz=mat2(cos(r),sin(r),-sin(r),cos(r))*q.xz;q.xy=mat2(.8,.6,-.6,.8)*q.xy;
   float th=threads(q+s,t),big=fbm(q*1.6+s-t*.12);vec3 k=mix(vec3(.050,.0,.002),vec3(.17,.002,.004),smoothstep(.25,.7,big));k+=vec3(.62,.020,.018)*th*(.3+big);k+=vec3(.95,.16,.12)*pow(th,3.)*.5;
   float e=smoothstep(.80,1.,d);k+=vec3(3.2,.42,.07)*e*e*e*(.75+.5*fl);float in_=smoothstep(1.04,.97,d);c=mix(c,k,in_);al=max(al,in_);}
  c=mix(c,c.gbr*vec3(1.2,.8,1.)+c.r*vec3(.35,.05,.9),m*.75);gl_FragColor=vec4(c,al);}`});

class Pool{constructor(scene,geo,mat,n,attrs){this.g=geo;this.m=new THREE.InstancedMesh(geo,mat,n);this.m.frustumCulled=false;this.n=0;this.max=n;this.a={};
  for(const k in attrs){this.a[k]=new THREE.InstancedBufferAttribute(new Float32Array(n*attrs[k]),attrs[k]);this.a[k].setUsage(THREE.DynamicDrawUsage);geo.setAttribute(k,this.a[k])}
  this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(this.m)}
 add(mx,o){if(this.n>=this.max)return;this.m.setMatrixAt(this.n,mx);for(const k in o){const a=this.a[k];Array.isArray(o[k])?a.array.set(o[k],this.n*a.itemSize):a.array[this.n]=o[k]}this.n++}
 done(){this.m.count=this.n;this.m.instanceMatrix.needsUpdate=true;for(const k in this.a)this.a[k].needsUpdate=true;this.m.visible=this.n>0;this.n=0}}

const PURPLE=[.62,.1,1.9],GOLD=[1.7,.85,.06];

/* Every wizard stays selectable. shoulder: height the arms turn from; fold: at rest the elbows go out and the hands meet in front */
export const LOOKS={sketch:{name:'Dark, with tendrils',file:'./wizard-sketch.glb',shoulder:.66,fold:true},bearded:{name:'White beard',file:'./wizard.glb',shoulder:.5},simple:{name:'Simple stand-in',shoulder:.5}};
export function createView(canvas,{look='sketch'}={}){const L=LOOKS[look];
 const R=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});R.outputColorSpace=THREE.LinearSRGBColorSpace;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.autoClear=false;
 const scene=new THREE.Scene(),back=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,1,220);
 function lights(s,shadow){const d=new THREE.DirectionalLight(0xbfd4ff,3.6);d.position.copy(MOON).multiplyScalar(24);s.add(d,d.target,new THREE.HemisphereLight(0x3b5aa8,0x120a24,.55));
  if(shadow){d.castShadow=true;d.shadow.mapSize.set(1024,1024);Object.assign(d.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:4,far:44});d.shadow.bias=-.002;d.shadow.normalBias=.03}
  const f=new THREE.DirectionalLight(0x6a4cff,.35);f.position.set(3,1,8);s.add(f)}
 lights(scene,true);lights(back,false);
 {/* a small night sky for reflections: dark blue with one bright patch where the moon is */
  const s=new THREE.Scene(),m=new THREE.Mesh(new THREE.SphereGeometry(10,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec3 p;void main(){vec3 q=normalize(p);float m=max(0.,dot(q,vec3(${MOON.x},${MOON.y},${MOON.z})));gl_FragColor=vec4(mix(vec3(.01,.01,.03),vec3(.05,.1,.24),smoothstep(-.3,.9,q.y))+vec3(5.,6.,8.)*pow(m,60.)+vec3(.25,.3,.5)*pow(m,6.),1.);}`}));s.add(m);
  const pm=new THREE.PMREMGenerator(R);scene.environment=pm.fromScene(s,.03).texture;scene.environmentIntensity=.9}

 /* mountain, the same shape in the baked background and, near the wizard, in the live scene */
 const RINGS=300,SEGS=300,peak=spire(RINGS,SEGS,95,FOOT,3.7);back.add(new THREE.Mesh(peak,rock(true)));
 const near=new THREE.BufferGeometry();for(const k of['position','normal'])near.setAttribute(k,peak.attributes[k]);near.setIndex(peak.index);near.setDrawRange(0,46*SEGS*6);
 const top=new THREE.Mesh(near,rock(false));top.receiveShadow=true;top.frustumCulled=false;scene.add(top);
 /* The far ranges have their own, flatter camera, so there is a horizon with sky above it */
 const far=new THREE.Scene(),cam2=new THREE.PerspectiveCamera(30,1,1,400);{const d=new THREE.DirectionalLight(0xa9c2ff,2.1);d.position.set(-.8,.62,-.35);far.add(d,new THREE.HemisphereLight(0x2c4488,0x05030c,.32));
  const nx=330,nz=230,p=[],ix=[];for(let i=0;i<=nz;i++){const u=i/nz,z=8-u*u*205-u*38,w=30+u*154;for(let j=0;j<=nx;j++){const x=(j/nx*2-1)*w,k=1/(17+u*17);
    /* chains of peaks lie one behind the other, with valleys of mist between */
    const row=.5+.5*sin(z*.115+noise(x*.035,3,z*.02)*7),b=ridged(x*k+5,z*k*1.25,2.5,6),m=smooth(3,20,abs(x))*.45+.55;p.push(x,-16+(7+u*15)*(.2+.95*row)*(b*1.55+.12*ridged(x*.42,z*.42,9,4))*m,z)}}
  for(let i=0;i<nz;i++)for(let j=0;j<nx;j++){const a=i*(nx+1)+j,b=a+nx+1;ix.push(a,a+1,b,a+1,b+1,b)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();
  far.add(new THREE.Mesh(g,moonlit(new THREE.MeshStandardMaterial({color:0x6a7082,roughness:.9,transparent:true,blending:THREE.NoBlending,side:THREE.DoubleSide}),{rim:.12,
   fnormal:`{vec3 q=vWP*.55;float e=.12,b0=fbm(q);vec3 g=vec3(fbm(q+vec3(e,0,0))-b0,fbm(q+vec3(0,e,0))-b0,fbm(q+vec3(0,0,e))-b0)/e;normal=normalize(normal-(viewMatrix*vec4(g,0.)).xyz*.55);}`,
   out:`float ds=smoothstep(20.,210.,-vViewPosition.z*-1.);float sn=smoothstep(.45,.8,up+.5*(fbm(vWP*.7)-.5))*smoothstep(-13.,-3.,vWP.y);outgoingLight*=.35+.9*fbm(vWP*.5);outgoingLight+=dot(outgoingLight,vec3(.33))*vec3(1.,1.25,1.7)*sn*1.7;
    float mist=smoothstep(-6.5,-15.5,vWP.y+2.5*fbm(vec3(vWP.xz*.09,1.)));vec3 air=mix(vec3(.0045,.0075,.026),vec3(.010,.017,.052),ds);outgoingLight=mix(outgoingLight*.62,air,max(mist*.92,pow(ds,.6)*.86));diffuseColor.a=mix(.2,.95,pow(ds,.7));`})))}

 /* ---- wizard ---- */
 const uC={value:0},wiz=new THREE.Group(),lean=new THREE.Group();wiz.add(lean);scene.add(wiz);wiz.scale.setScalar(1.12);
 const WAVE=`float k=smoothstep(.35,-1.25,position.y);float an=atan(position.z,position.x);
  float fl=sin(an*5.+uT*2.6+position.y*2.2)*.045+sin(an*3.-uT*3.7+position.y*3.)*.035;
  transformed.xz*=1.+k*(fl*1.5+uC*.16);transformed.x-=k*k*(.16+.07*sin(uT*2.1+position.y*2.));transformed.z+=k*k*.1*sin(uT*1.7+position.y*1.6);transformed.y+=k*k*(uC*.12+.05*sin(an*4.+uT*3.));`;
 const mats=[];const dress=(tex,w)=>{const m=cloth(tex,w),o=m.onBeforeCompile;m.onBeforeCompile=s=>{o(s);s.uniforms.uC=uC};mats.push(m);return m};
 const ra=robeArt(),rm=dress(ra,WAVE);
 const add=(p,g,m)=>{const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;p.add(o);return o};
 const fold=(a,t)=>smooth(.3,1,t)*(.1*sin(a*9+t*2)+.05*sin(a*14-t*3+1));
 add(lean,lathe([[.13,.78],[.3,.62],[.33,.35],[.27,.02],[.3,-.15],[.42,-.55],[.62,-1],[.8,-1.3]],96,fold),rm);
 add(lean,lathe([[.14,.84],[.32,.72],[.45,.52],[.5,.36],[.52,.31]],72,(a,t)=>t*.07*sin(a*8),t=>.62+t*.38),dress(ra,'float an=atan(position.z,position.x);float k=smoothstep(.7,.2,position.y);transformed.xz*=1.+k*(.05*sin(an*6.+uT*3.)+uC*.22);transformed.y+=k*uC*.1;'));
 {/* hood */const g=new THREE.SphereGeometry(.34,40,28),p=g.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const b=clamp(-x/.34),u=clamp(y/.34);x-=b*b*.2+u*b*.14;y+=u*u*.12-b*.06;z*=.88;
   const f=clamp((x-.12)/.22)*clamp(1-hypot(y+.03,z)/.27);x-=f*.62;x-=Math.pow(b,3)*.1;y+=Math.pow(b,4)*.0;p.setXYZ(i,x,y+.98,z)}
  g.computeVertexNormals();const m=add(lean,g,dress(art(1024,512,(x,gold,mask,w,h)=>{x.fillStyle=mask?'#000':'#7219ac';x.fillRect(0,0,w,h);x.fillStyle=x.strokeStyle=gold;line(x,w,440,8);line(x,w,424,3);x.lineWidth=5;runes(x,w,390,17,30,5);for(let i=0;i<34;i++)star(x,h3(i,4,2)*w,60+h3(i,5,2)*270,4+h3(i,6,2)*9,4,.3)}),''));m.material.side=THREE.FrontSide;
  const rimg=new THREE.TorusGeometry(.262,.028,8,40);rimg.rotateY(PI/2);rimg.scale(1,1.04,.92);rimg.translate(.19,.955,0);add(lean,rimg,new THREE.MeshStandardMaterial({color:0xe9b84e,metalness:.75,roughness:.3,emissive:0xa86a10,emissiveIntensity:.35}));
  const face=new THREE.Mesh(new THREE.SphereGeometry(.2,20,16),new THREE.MeshStandardMaterial({color:0x05020a,roughness:1}));face.position.set(.08,.96,0);face.scale.set(.7,1.1,1);lean.add(face);
  const eye=new THREE.MeshBasicMaterial({color:C(2.6,1.7,4.5)});for(const k of[-1,1]){const e=new THREE.Mesh(new THREE.SphereGeometry(.03,10,8),eye);e.position.set(.215,1,k*.075);e.scale.set(.7,.7,1.3);lean.add(e)}
  /* beard */const bg=new THREE.ConeGeometry(.15,.62,20,10),q=bg.attributes.position;for(let i=0;i<q.count;i++){const a=Math.atan2(q.getZ(i),q.getX(i)),r=1+.13*sin(a*7+q.getY(i)*9);q.setXYZ(i,q.getX(i)*r*.62,q.getY(i),q.getZ(i)*r)}bg.computeVertexNormals();bg.rotateX(PI);bg.rotateZ(.42);bg.translate(.33,.64,0);add(lean,bg,moonlit(new THREE.MeshStandardMaterial({color:0xcfd3e6,roughness:.8}),{rim:.9}))}
 const st=sleeveArt(),arms=['l','r'].map(k=>{const s=k==='r'?1:-1,g=new THREE.Group();g.position.set(0,L.shoulder,s*.24);
  const sl=lathe([[.13,0],[.15,.18],[.18,.42],[.27,.68],[.33,.74]],40,(a,t)=>t*.06*sin(a*6)+(sin(a)>0?t*t*.0:0));sl.rotateZ(-PI/2);{const p=sl.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);if(y<0)p.setY(i,y*(1+x*x*1.5))}sl.computeVertexNormals()}
  add(g,sl,dress(st,'transformed.y+=smoothstep(.2,.75,position.x)*.03*sin(uT*4.+position.z*8.);'));
  const h=add(g,new THREE.SphereGeometry(.085,14,10),new THREE.MeshStandardMaterial({color:0xb98f7c,roughness:.7}));h.position.x=.8;h.scale.set(1.35,.75,1);lean.add(g);return{g,s,h,q:new THREE.Quaternion(),k:0,f:1,bend:{value:new THREE.Vector4(0,0,0,1)}}});
 /* The modelled wizard. Parts are matched by name, so a new wizard.glb with the same names drops straight in */
 const ready=!L.file?Promise.resolve():new GLTFLoader().loadAsync(L.file).then(({scene:f})=>{const part={};f.updateMatrixWorld(true);f.traverse(o=>{if(o.isMesh)part[o.name||o.parent.name]=o});
  for(const n of['robe','hood','face','sleeve_l','sleeve_r','hand_l','hand_r'])if(!part[n])throw Error(L.file+' has no part called '+n);
  const hoodArt=art(1024,512,(x,gold,mask,w,h)=>{x.fillStyle=mask?'#000':'#7219ac';x.fillRect(0,0,w,h);x.fillStyle=x.strokeStyle=gold;line(x,w,16,20);line(x,w,36,4);line(x,w,92,6);line(x,w,102,2);x.lineWidth=5;runes(x,w,64,18,26,5);
   for(let i=0;i<20;i++){const c=i*w/20+w/40;x.beginPath();x.moveTo(c-22,108);x.quadraticCurveTo(c-8,130,c,158);x.quadraticCurveTo(c+8,130,c+22,108);x.lineWidth=3;x.stroke()}for(let i=0;i<46;i++)star(x,h3(i,4,2)*w,180+h3(i,5,2)*300,4+h3(i,6,2)*8,4,.3)});
  const plain=art(8,8,(x,g,mask,w,h)=>{x.fillStyle=mask?'#000':'#6d17a8';x.fillRect(0,0,w,h)}),vc=m=>{m.vertexColors=true;return m},solid=(c,o)=>vc(moonlit(new THREE.MeshStandardMaterial({color:c,roughness:.7,...o}),{rim:.6}));
  const flap='transformed.y+=smoothstep(.2,.75,position.x)*.03*sin(uT*4.+position.z*8.)*smoothstep(.1,-.4,position.y);',capeW='float an=atan(position.z,position.x);float k=smoothstep(.62,.25,position.y);transformed.xz*=1.+k*(.03*sin(an*6.+uT*3.)+uC*.16);transformed.y+=k*uC*.1;';
  const dark=L.fold,bendV=`{float w=smoothstep(.2,.52,position.x);vec4 q=normalize(mix(vec4(0.,0.,0.,1.),uQ,w));vec3 p=transformed-vec3(.4,0.,0.);transformed=vec3(.4,0.,0.)+p+2.*cross(q.xyz,cross(q.xyz,p)+q.w*p);}`;
  const armCloth=(m,a)=>{if(!dark)return m;const o=m.onBeforeCompile;m.onBeforeCompile=s=>{o(s);s.uniforms.uQ=a.bend;s.vertexShader='uniform vec4 uQ;\n'+s.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
   {float w=smoothstep(.2,.52,position.x);vec4 q=normalize(mix(vec4(0.,0.,0.,1.),uQ,w));objectNormal+=2.*cross(q.xyz,cross(q.xyz,objectNormal)+q.w*objectNormal);}`)};const k=m.customProgramCacheKey;m.customProgramCacheKey=()=>'arm'+k();return m};
  const tailArt=dark&&art(1024,256,(x,gold,mask,w,h)=>{if(mask){x.fillStyle='#000';x.fillRect(0,0,w,h)}else{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#9a2fd6');g.addColorStop(.5,'#5a129a');g.addColorStop(1,'#8a24c4');x.fillStyle=g;x.fillRect(0,0,w,h)}x.fillStyle=x.strokeStyle=gold;line(x,w,8,10);line(x,w,h-8,10);line(x,w,26,3);line(x,w,h-26,3);
   const p=[];for(let i=0;i<=96;i++)p.push([i*w/96,h/2+sin(i/96*TAU*3)*34]);x.lineWidth=6;x.beginPath();p.forEach((q,i)=>x[i?'lineTo':'moveTo'](...q));x.stroke();for(let i=0;i<12;i++)star(x,(i+.5)*w/12,h/2-sin((i+.5)/12*TAU*3)*34,12,4,.3)});
  const tailW=`float rr=length(position.xz),an=atan(position.z,position.x);float k=smoothstep(.3,1.05,rr);transformed.y+=k*(.07*sin(uT*2.3-rr*5.+an*2.)+uC*.1);transformed.xz*=1.+k*(.05*sin(uT*1.7+an*3.)+uC*.14);float tw=k*.09*sin(uT*1.3+position.y*3.);transformed.xz=mat2(cos(tw),sin(tw),-sin(tw),cos(tw))*transformed.xz;`;
  const skin=dark?solid(0x5a12b8,{emissive:0x2a0670,emissiveIntensity:.8}):solid(0xc89878,{emissive:0x5a2c1c,emissiveIntensity:.5}),sleeve=a=>armCloth(vc(dress(st,flap+(dark?bendV:''))),a),palm=a=>dark?armCloth(vc(moonlit(new THREE.MeshStandardMaterial({color:0x8a4be0,roughness:.6,emissive:0x2a0670,emissiveIntensity:.6}),{rim:.8,vert:bendV})),a):skin;
  const M={robe:vc(dress(ra,WAVE)),tails:dark&&vc(dress(tailArt,tailW)),sash:dark&&solid(0xd3bff2,{emissive:0x4a3a78,emissiveIntensity:.6}),cape:vc(dress(ra,capeW)),hood:vc(dress(hoodArt,'')),cowl:vc(dress(plain,'')),sleeve_l:sleeve(arms[0]),sleeve_r:sleeve(arms[1]),face:skin,hand_l:palm(arms[0]),hand_r:palm(arms[1]),beard:dark?solid(0x0a0514,{roughness:.55}):solid(0xf2f2f6,{roughness:.85,emissive:0x34343c,emissiveIntensity:1,side:THREE.DoubleSide}),gold:solid(0xffb52e,{metalness:.8,roughness:.32,emissive:0x8a5205,emissiveIntensity:.4}),eyes:new THREE.MeshBasicMaterial({color:C(2.6,1.7,4.5)})};
  for(const o of[...lean.children])if(!arms.some(a=>a.g===o))lean.remove(o);for(const a of arms)a.g.clear();
  for(const n in part){const g=part[n].geometry.clone().applyMatrix4(part[n].matrixWorld),u=g.attributes.uv;if(u)for(let i=0;i<u.count;i++){u.setXY(i,u.getX(i)+(n==='robe'?.21:0),1-u.getY(i))}const ao=g.attributes.color;if(ao)g.setAttribute('color',new THREE.Float32BufferAttribute(Array.from({length:ao.count*3},(_,i)=>.42+.58*ao.getX(i/3|0)),3));const o=new THREE.Mesh(g,M[n]||skin),arm=arms.find(a=>n.endsWith(a.s>0?'_r':'_l')&&/^(sleeve|hand)/.test(n));
   o.castShadow=o.receiveShadow=n!=='eyes';(arm?arm.g:lean).add(o)}
  for(const a of arms){a.h=new THREE.Object3D();a.h.position.set(.95,.03,0);a.g.add(a.h)}}).catch(e=>console.warn('Using the simple wizard:',e.message));
 const hl=new THREE.PointLight(0x9a4dff,0,7,1.6),fl=new THREE.PointLight(0xff3a18,0,8,1.6);scene.add(hl,fl);

 /* ---- dragons, energy, eagle, shields ---- */
 const plateP=new Pool(scene,plate(),scaleMat(),260,{aFx:3}),headP=new Pool(scene,headGeo(),scaleMat(),14,{aFx:3}),finP=new Pool(scene,finGeo(),scaleMat({side:THREE.DoubleSide}),520,{aFx:3}),wingP=new Pool(scene,wingGeo(),scaleMat({side:THREE.DoubleSide,roughness:.72,metalness:.12}),28,{aFx:3});
 const sun=new Pool(scene,new THREE.PlaneGeometry(2,2),SUN,48,{aSeed:1,aMine:1});sun.m.renderOrder=3;
 const eyeP=new Pool(scene,eyeGeo(),new THREE.MeshBasicMaterial({color:C(5,3.1,.5)}),14,{});for(const p of[plateP,headP,wingP])p.m.castShadow=true;
 const orb=mergeVertices(new THREE.IcosahedronGeometry(1,3)),eng=new Pool(scene,orb,ENERGY(false),90,{aCol:3,aSeed:1});eng.m.renderOrder=3;
 const shGeo=(()=>{const n=28,m=8,p=[],uv=[],ix=[],W=SHIELD_W*.92;for(const o of[0,1])for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){const a=(i/n*2-1)*W,t=j/m*2-1,r=SHIELD_R+(o?.07:0)-t*t*.16;p.push(cos(a)*r,t*.62*(1-.25*Math.pow(abs(i/n*2-1),4))-.05,sin(a)*r);uv.push(i/n,j/m)}
  const w=(n+1)*(m+1);for(const o of[0,w])for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=o+i*(m+1)+j,b=a+m+1;ix.push(a,b,a+1,a+1,b,b+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('aCol',new THREE.Float32BufferAttribute(p.map((_,i)=>PURPLE[i%3]),3));g.setAttribute('aSeed',new THREE.Float32BufferAttribute(new Float32Array(p.length/3),1));g.setIndex(ix);g.computeVertexNormals();return g})();
 const shield=new THREE.Mesh(shGeo,ENERGY(true));shield.renderOrder=4;scene.add(shield);
 const glow=(col,k)=>new THREE.ShaderMaterial({uniforms:{uT:T,uA:{value:1},uC:{value:C(...col)}},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
  vertexShader:'varying vec3 vN,vV,vP;void main(){vP=position;vec4 p=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-p.xyz;gl_Position=projectionMatrix*p;}',
  fragmentShader:`uniform float uT,uA;uniform vec3 uC;varying vec3 vN,vV,vP;${GN}void main(){float f=max(0.,1.-abs(dot(normalize(vN),normalize(vV))));gl_FragColor=vec4(uC*(${k})*uA,1.);}`});
 const ward=new THREE.Mesh(new THREE.SphereGeometry(1.25,40,28),glow([.5,.3,1.6],'.05+pow(f,2.4)*1.1+.35*pow(1.-abs(n3(vP*3.+uT*.7)*2.-1.),9.)'));ward.position.y=-.2;scene.add(ward);
 const bird=crystalEagle({T,GN}),eagle=bird.root;scene.add(eagle);
 const huge=hugeDragon({moonlit,T,GN});scene.add(huge.root);

 /* ---- sparks and shock rings ---- */
 const PN=1600,ps={x:new Float32Array(PN*3),c:new Float32Array(PN*3),s:new Float32Array(PN),v:new Float32Array(PN*3),l:new Float32Array(PN),d:new Float32Array(PN),z:new Float32Array(PN),g:new Float32Array(PN),i:0},pg=new THREE.BufferGeometry();
 pg.setAttribute('position',new THREE.BufferAttribute(ps.x,3));pg.setAttribute('aC',new THREE.BufferAttribute(ps.c,3));pg.setAttribute('aS',new THREE.BufferAttribute(ps.s,1));const uP={value:1};
 const pts=new THREE.Points(pg,new THREE.ShaderMaterial({uniforms:{uP},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'attribute vec3 aC;attribute float aS;varying vec3 c;uniform float uP;void main(){c=aC;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=aS*uP/-p.z;}',
  fragmentShader:'varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),2.2);gl_FragColor=vec4(c*a+a*a*a*length(c)*.35,1.);}'}));pts.frustumCulled=false;pts.renderOrder=5;scene.add(pts);
 function spark(x,y,z,vx,vy,vz,life,size,col,grav=0){const i=ps.i;ps.i=(i+1)%PN;ps.x.set([x,y,z],i*3);ps.v.set([vx,vy,vz],i*3);ps.c.set(col,i*3);ps.d[i]=ps.l[i]=life;ps.z[i]=size;ps.g[i]=grav;ps.col??=new Float32Array(PN*3);ps.col.set(col,i*3)}
 const rnd=(a=1)=>(Math.random()*2-1)*a;
 function burst(x,z,n,sp,size,col,life=.6,y=0,grav=2){for(let i=0;i<n;i++){const a=Math.random()*TAU,u=rnd(),r=Math.sqrt(1-u*u),v=sp*(.3+Math.random());spark(x,y,z,cos(a)*r*v,u*v,sin(a)*r*v,life*(.5+Math.random()*.8),size*(.5+Math.random()),col,grav)}}
 const rings=[];const ringG=new THREE.PlaneGeometry(2,2);ringG.rotateX(-PI/2);
 for(let i=0;i<14;i++){const m=new THREE.Mesh(ringG,new THREE.ShaderMaterial({uniforms:{uT:T,k:{value:0},c:{value:C()},s:{value:0}},transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 u;uniform float k,s,uT;uniform vec3 c;${GN}void main(){float r=length(u),a=atan(u.y,u.x);float e=.9*k+.05+.05*(n3(vec3(cos(a)*3.,sin(a)*3.,s+uT*2.))-.5);float w=.13*(1.-k)+.015;float b=exp(-pow((r-e)/w,2.));
  float star=pow(abs(sin(a*4.+s)),40.)*smoothstep(e,0.,r)*(1.-k)*1.2;gl_FragColor=vec4((c*(b*1.3+star)+b*b*.25)*(1.-k)*(1.-k*.4)*step(r,1.),1.);}`}));m.visible=false;m.renderOrder=4;scene.add(m);rings.push({m,t:0,d:1})}
 let ri=0;function ring(x,z,size,col,d=.5,y=0){const r=rings[ri++%rings.length];r.m.position.set(x,y,z);r.m.scale.setScalar(size);r.t=0;r.d=d;r.m.visible=true;const u=r.m.material.uniforms;u.c.value.setRGB(...col);u.s.value=Math.random()*9}

 /* ---- picture pipeline ---- */
 const HF=THREE.HalfFloatType,mkRT=(o={})=>new THREE.WebGLRenderTarget(4,4,{type:HF,depthBuffer:false,...o}),main=mkRT({depthBuffer:true,samples:4}),bgA=mkRT({depthBuffer:true,samples:4}),bgB=mkRT(),bgC=mkRT(),mk1=mkRT({depthBuffer:true,samples:4}),mk2=mkRT(),bl=[0,1,2].map(()=>[mkRT(),mkRT()]);
 const qcam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),qs=new THREE.Scene();quad.frustumCulled=false;qs.add(quad);
 const FS=(u,f)=>new THREE.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,blending:THREE.NoBlending,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 u;'+f});
 const pass=(m,t)=>{quad.material=m;R.setRenderTarget(t);R.render(qs,qcam)};
 const mBlur=FS({t:{value:null},px:{value:new THREE.Vector2()},k:{value:.03}},`uniform sampler2D t;uniform vec2 px;uniform float k;void main(){vec4 o=texture2D(t,u);float r=o.a*k;vec4 s=vec4(o.rgb,1.);for(int i=1;i<64;i++){float f=sqrt(float(i)/64.),a=float(i)*2.39996;vec4 q=texture2D(t,u+vec2(cos(a),sin(a))*f*r*px);float w=smoothstep(0.,.25,q.a+.02-o.a*.35);s+=vec4(q.rgb*w,w);}gl_FragColor=vec4(s.rgb/s.a,o.a);}`);
 const mBack=FS({t:{value:null},uT:T,sh:{value:new THREE.Vector2()},asp:{value:1},hit:{value:0}},`uniform sampler2D t;uniform float uT,asp,hit;uniform vec2 sh;${GN}void main(){vec4 b=texture2D(t,(u-.5)*.985+.5+sh);vec2 q=(u-.5)*vec2(asp,1.);
  float m=0.;if(b.a>.05)m=fbm(vec3(q*vec2(2.6,4.2)+vec2(uT*.035,uT*.012),uT*.05));m=smoothstep(.42,.8,m);gl_FragColor=vec4(b.rgb+vec3(.0075,.013,.036)*m*smoothstep(.12,.75,b.a)+vec3(.3,.02,.06)*hit*b.a,1.);}`);
 const mBright=FS({t:{value:null}},'uniform sampler2D t;void main(){vec3 c=min(texture2D(t,u).rgb,vec3(9.));float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.75,1.7,l),1.);}');
 const mG=FS({t:{value:null},d:{value:new THREE.Vector2()}},'uniform sampler2D t;uniform vec2 d;void main(){gl_FragColor=texture2D(t,u)*.227+(texture2D(t,u+d*1.385)+texture2D(t,u-d*1.385))*.316+(texture2D(t,u+d*3.231)+texture2D(t,u-d*3.231))*.0703;}');
 const mOut=FS({t:{value:null},a:{value:null},b:{value:null},c:{value:null},uT:T,hit:{value:0}},`uniform sampler2D t,a,b,c;uniform float uT,hit;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
  void main(){vec3 x=min(texture2D(t,u).rgb,vec3(20.))+(texture2D(a,u).rgb*.55+texture2D(b,u).rgb*.5+texture2D(c,u).rgb*.55)*.55;
  vec2 q=u-.5;x*=1.-dot(q,q)*.85;x=aces(x*1.1);float l=dot(x,vec3(.3,.55,.15)),mx=max(x.r,max(x.g,x.b)),mn=min(x.r,min(x.g,x.b));x=max(vec3(0.),mix(vec3(l),x,1.+.5*(1.-(mx-mn))));
  x=mix(x,vec3(.8,.02,.06),hit*dot(q,q)*1.3);x=pow(x,vec3(1./2.2));gl_FragColor=vec4(x+(h(u+fract(uT))-.5)*.022,1.);}`);
 /* late-night sky: a dim river of tiny stars, drawn once behind the blurred mountains */
 const mSky=FS({},`${GN}void main(){float y=u.y;gl_FragColor=vec4(mix(vec3(.0085,.0145,.046),vec3(.0012,.0018,.0085),smoothstep(.55,1.,y)),1.);}`);
 const mStars=FS({t:{value:null},m:{value:null},res:{value:new THREE.Vector2()}},`uniform sampler2D t,m;uniform vec2 res;${GN}
  float stars(vec2 p,float dens,float r){vec2 i=floor(p),f=fract(p);float h=h31(vec3(i,3.));if(h>dens)return 0.;vec2 c=vec2(h31(vec3(i,11.)),h31(vec3(i,23.)))*.7+.15;float d=length(f-c);return smoothstep(r,0.,d)*(.25+.75*pow(h31(vec3(i,31.)),4.));}
  void main(){vec4 b=texture2D(t,u);float sky=smoothstep(.55,1.,texture2D(m,u).r);vec2 p=u*res/min(res.x,res.y);vec2 q=mat2(.86,.5,-.5,.86)*(p-vec2(.5*res.x/min(res.x,res.y),res.y/min(res.x,res.y)*.86));
   float w=fbm(vec3(q*3.,4.));float band=exp(-pow((q.y+.10*(w-.5))/.17,2.)),dust=smoothstep(.42,.72,fbm(vec3(q*vec2(4.,9.),7.)));float px=min(res.x,res.y);
   float s=stars(p*px/5.,.05+.42*band*(1.-dust*.8),.30)*.30+stars(p*px/9.+40.,.07+.22*band,.17)*.42+stars(p*px/26.+90.,.07,.075)*.62;
   vec3 tint=mix(vec3(.75,.85,1.2),vec3(1.15,.95,.85),h31(vec3(floor(p*px/9.),5.)));vec3 c=tint*s*.42+(vec3(.012,.013,.034)+vec3(.016,.006,.024)*w)*band*(1.-dust*.75)*(.4+w);gl_FragColor=vec4(b.rgb+c*sky,b.a*(1.-sky));}`);
 const black=new THREE.MeshBasicMaterial({color:0,side:THREE.DoubleSide});
 const liveBack=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mBack);liveBack.frustumCulled=false;liveBack.renderOrder=-10;scene.add(liveBack);

 let W=1,H=1,pr=1,shake=0,hit=0,slow=0,fast=0;const v3=V(0,0,0);
 function px(){const w=max(2,Math.round(W*pr)),h=max(2,Math.round(H*pr));R.setPixelRatio(pr);R.setSize(W,H,false);main.setSize(w,h);bl.forEach((p,i)=>p.forEach(t=>t.setSize(max(1,w>>i+2),max(1,h>>i+2))));uP.value=h/2/Math.tan(cam.fov*PI/360)*.5}
 function place(d){const f=V(0,sin(ELEV),cos(ELEV)).multiplyScalar(d);cam.position.copy(f);cam.lookAt(0,0,0)}
 const proj=(x,y,z)=>v3.set(x,y,z).project(cam);
 function resize(w,h){W=w;H=h;const tall=h>w;cam.aspect=w/h;pr=min(devicePixelRatio||1,2);
  /* leave thumb room below in portrait; the far mountain still fills it */
  cam.setViewOffset(w,h,0,tall?h*.075:h*.015,w,h);
  let a=6,b=90;for(let i=0;i<24;i++){const d=(a+b)/2;place(d);cam.updateProjectionMatrix();cam.updateMatrixWorld();let ok=true;for(let k=0;k<24;k++){const t=k/24*TAU,p=proj(cos(t)*4.75,0,sin(t)*4.75);if(abs(p.x)>.99||p.y>.9||p.y<-.97)ok=false}ok?b=d:a=d}place(b);cam.updateProjectionMatrix();cam.updateMatrixWorld();px();
  cam2.aspect=w/h;cam2.position.set(0,3,26);cam2.rotation.set(-.075,0,0);cam2.updateProjectionMatrix();cam2.updateMatrixWorld();
  const s=min(2,2200/max(w,h)),bw=w*s|0,bh=h*s|0;for(const t of[bgA,bgB,bgC,mk1,mk2])t.setSize(bw,bh);
  pass(mSky,bgA);R.setRenderTarget(bgA);R.clearDepth();R.render(far,cam2);R.clearDepth();R.render(back,cam);
  R.setRenderTarget(mk1);R.setClearColor(0xffffff,1);R.clear();far.overrideMaterial=back.overrideMaterial=black;R.render(far,cam2);R.clearDepth();R.render(back,cam);far.overrideMaterial=back.overrideMaterial=null;
  for(let i=0;i<4;i++){const q=(i+1)*max(1,bw/900);mG.uniforms.t.value=mk1.texture;mG.uniforms.d.value.set(q/bw,0);pass(mG,mk2);mG.uniforms.t.value=mk2.texture;mG.uniforms.d.value.set(0,q/bh);pass(mG,mk1)}
  const u=mBlur.uniforms;u.px.value.set(h/w,1);u.t.value=bgA.texture;u.k.value=.022*min(1,1.15*w/h);pass(mBlur,bgB);u.t.value=bgB.texture;u.k.value=.008*min(1,1.15*w/h);pass(mBlur,bgA);
  mStars.uniforms.t.value=bgA.texture;mStars.uniforms.m.value=mk1.texture;mStars.uniforms.res.value.set(bw,bh);pass(mStars,bgC);mBack.uniforms.t.value=bgC.texture;mBack.uniforms.asp.value=w/h}
 function rim(a){let r=4.5;for(;r<17;r+=.25){const p=proj(cos(a)*r,0,sin(a)*r);if(abs(p.x)>1.04||abs(p.y)>1.04)break}return r}

 /* what the rules report, turned into light */
 function event(e){const x=e.x||0,z=e.y||0,P=PURPLE;
  if(e.type==='shoot'){const n=e.big?16:7;for(let i=0;i<n;i++){const a=e.a+rnd(.6),v=3+Math.random()*6;spark(x,rnd(.1),z,cos(a)*v,rnd(1.5),sin(a)*v,.28,e.big?.4:.26,[1.1,.5,2.4])}if(e.big)ring(x,z,.9,[.7,.2,1.8],.25)}
  if(e.type==='pop'){/* a fireball destroyed: the big magic moment */ring(x,z,2.6,[.75,.25,2.2],.6);ring(x,z,1.5,[1.8,1.3,2.4],.35);ring(x,z,3.4,[.15,.6,1.6],.85);burst(x,z,46,6.5,.3,[1.2,.35,2.6],.75);burst(x,z,24,3.5,.42,[2,.3,.12],.55);burst(x,z,18,9,.2,[1.6,1.8,2.6],.5);shake=max(shake,.35)}
  if(e.type==='hit'||e.type==='tink')burst(x,z,e.type==='hit'?14:6,4,.24,e.type==='hit'?[.6,1.6,2.2]:[.5,.6,.9],.35);
  if(e.type==='weak'){ring(x,z,2,[2.2,1.2,.2],.5);burst(x,z,40,6,.34,[2.4,1.4,.2],.7);shake=max(shake,.3)}
  if(e.type==='kill'){const big=e.kind!=='small';for(const s of e.segs)burst(s.x,s.y,big?9:4,big?4.5:3.2,big?.36:.26,Math.random()<.5?[.2,1.2,2.2]:[.2,2,.9],big?1:.6,s.z);ring(e.segs[0].x,e.segs[0].y,big?2.4:1.1,[.2,1,1.4],.5);if(big)shake=max(shake,.6)}
  if(e.type==='spit')burst(x,z,14,3,.35,[2,.25,.05],.4);
  if(e.type==='turnaway')shake=max(shake,.25);
  if(e.type==='curl')for(const d of ringNow)ring(d.segs[7].x,d.segs[7].y,2.2,[.06,.32,.45],.5);
  if(e.type==='growl'){shake=max(shake,.45);for(let i=0;i<30;i++)spark(x+rnd(.8),rnd(.6),z+rnd(.8),-x*.12+rnd(1),.6+rnd(.6),-z*.12+rnd(1),1.3,.8,[.10,.16,.3],-.3)}
  if(e.type==='chomp'){shake=max(shake,.25+.35*e.near);burst(x,z,10,3,.2,[.7,1.1,1.6],.35)}
  if(e.type==='recoil'){shake=.8;ring(x,z,4,[.4,1.2,2.2],.7);ring(x,z,2.4,[1.6,.9,2.6],.45);burst(x,z,70,8,.4,[.9,.7,2.6],.8);burst(x,z,40,5,.34,[.2,1.8,1.6],1)}
  if(e.type==='beaten'){ring(0,0,5,[.5,1.2,2.4],1);burst(0,0,60,8,.3,[.6,1.6,2.4],1)}
  if(e.type==='hurt'){hit=1;shake=1;ring(0,0,3,[2.2,.2,.3],.6);burst(0,0,40,6,.36,[2.2,.3,.5],.7)}
  if(e.type==='ward'){ring(0,0,3,[.6,.5,2.4],.7);burst(0,0,60,6,.34,[.8,.6,2.4],.8);shake=.6}
  if(e.type==='block')burst(x,z,16,4,.28,P.map(v=>v*1.2),.4);
  if(e.type==='parry')ring(0,0,2.1,[1,.5,2.6],.4);
  if(e.type==='reflect'||e.type==='burst'){ring(x,z,2.2,[1.3,.9,2.6],.45);burst(x,z,36,8,.3,[1.4,1,2.8],.5);shake=max(shake,.4)}
  if(e.type==='eagle'){ring(x,z,2.4,[.8,.2,2.2],.6);burst(x,z,50,5,.36,[.9,.25,2.4],.9)}
  if(e.type==='upgrade'){ring(0,0,3.2,[.9,.35,2.4],.9);ring(0,0,1.8,[1.8,1.4,2.6],.5);for(let i=0;i<70;i++){const a=Math.random()*TAU,r=.4+Math.random()*.7;spark(cos(a)*r,-1.2,sin(a)*r,-sin(a)*2,2+Math.random()*3.5,cos(a)*2,1,.3,[1,.4,2.4],-1)}}}

 const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Q2=new THREE.Quaternion(),E=new THREE.Euler(0,0,0,'YXZ'),S=V(1,1,1),X=V(1,0,0),M2=new THREE.Matrix4(),dir=V(0,0,0);let fire0=0,ringNow=[];
 const sunAt=(x,y,z,r,seed,mine=0)=>{M.compose(v3.set(x,y,z),Q.copy(cam.quaternion),S.setScalar(r*2.15));sun.add(M,{aSeed:seed%17,aMine:mine})};
 const orbAt=(x,y,z,r,col,seed)=>{M.compose(v3.set(x,y,z),Q.identity(),S.setScalar(r));eng.add(M,{aCol:col,aSeed:seed%9})};
 function draw(g,dt,real){T.value+=dt;const t=T.value;
  /* wizard */
  const H=g.hand,k=max(H.l.k,H.r.k);uC.value+=((k>.5?k:0)-uC.value)*min(1,dt*(k>.5?30:6));wiz.rotation.y=-g.face;lean.rotation.z=-uC.value*.1+.02*sin(t*1.3);lean.position.y=.02*sin(t*1.7);wiz.visible=!(g.inv>0&&!g.over&&g.inv%.2<.07);
  if(g.over){lean.scale.y+=(.25-lean.scale.y)*min(1,dt*3)}else lean.scale.y=1;
  for(const a of arms){const h=a.s>0?H.r:H.l,on=h.on||h.k>0,w=wrapA(h.a-g.face);dir.set(cos(w),on?.02:-.75,sin(w));if(!on)L.fold?dir.set(.22,-.6,a.s*.78):dir.set(.55,-.62,a.s*.75);if(g.mode==='shield'&&a.s<0&&on)dir.y=.15;dir.normalize();Q.setFromEuler(E.set(0,-Math.atan2(dir.z,dir.x),Math.asin(dir.y),'YZX'));E.order='YXZ';a.q.slerp(Q,min(1,dt*22));a.g.quaternion.copy(a.q);if(L.fold){/* bend at the elbow: worked out in the arm's own frame, so it eases from hands-together to a straight throw */
    a.f+=((on||g.over?0:1)-a.f)*min(1,dt*(on?24:7));dir.set(.5,-.34,-a.s*.8).normalize();Q.setFromEuler(E.set(0,-Math.atan2(dir.z,dir.x),Math.asin(dir.y),'YZX'));E.order='YXZ';Q.premultiply(Q2.copy(a.q).invert());if(Q.w<0)Q.set(-Q.x,-Q.y,-Q.z,-Q.w);Q2.identity().slerp(Q,a.f);a.bend.value.set(Q2.x,Q2.y,Q2.z,Q2.w);a.h.position.set(.55,.03,0).applyQuaternion(Q2);a.h.position.x+=.4}
   a.k+=(h.k-a.k)*min(1,dt*35);a.g.scale.set(1+a.k*.28-(on&&h.k<.5?.12*(1-h.k):0),1,1)}
  hl.intensity=(g.shots.length?9:3)+uC.value*11+(g.shield.on?10:0);{const s=g.shots[g.shots.length-1];hl.position.set(cos(g.face)*1.7,1.1,sin(g.face)*1.7);if(s&&s.t<.12)hl.position.set(s.x*1.5,.9,s.y*1.5)}
  for(const a of arms){const h=a.s>0?H.r:H.l;if(g.over)break;a.h.getWorldPosition(dir);orbAt(dir.x,dir.y+.06,dir.z,.07+.09*h.k+(h.on?.04:0),PURPLE,a.s+2);if(Math.random()<dt*14)spark(dir.x,dir.y,dir.z,rnd(.4),.5,rnd(.4),.5,.16,[.7,.2,1.8])}
  /* dragons */
  if(g.ring)ringNow=g.dragons;const curl=g.ring?.k||0;huge.update(g.huge,dt,t);
  for(const d of g.dragons){const z=d.size,n=d.segs.length,ph=d.id*.137%1;d.segs.forEach((s,j)=>{if(abs(s.x)+abs(s.y)>40)return;const tl=j/(n-1),taper=d.kind==='ring'?1-.45*Math.pow(tl,3):1-.62*Math.pow(tl,1.5);
     const nx=d.segs[j?j-1:0],px=d.segs[min(n-1,j+1)],pitch=j||n>1?Math.atan2(nx.z-px.z,hypot(nx.x-px.x,nx.y-px.y)||1):0;const fx=[ph+j*.075+t*.05,d.flash*(d.kind==='ring'?.07:.6),0];
     let yaw=-s.a;if(j===0&&abs(d.look)>.01)yaw=-(s.a+wrapA((d.look>0?Math.atan2(-s.y,-s.x):Math.atan2(s.y,s.x))-s.a)*abs(d.look)*.92);
     /* rolled up, the armoured backs turn outwards */E.set(sin(t*5-j*.6+ph*9)*.13*(1-curl)+curl*(g.ring?-g.ring.spin*.95:0),yaw,pitch);Q.setFromEuler(E);S.setScalar(z*taper);
     if(j===0){S.setScalar(z*1.12);M.compose(v3.set(s.x,s.z+.05*z,s.y),Q,S);fx[2]=d.charge*.35;headP.add(M,{aFx:fx});eyeP.add(M,{});
      if(d.charge>.05){dir.set(cos(yaw)*z*.95,.0,-sin(yaw)*z*.95);sunAt(s.x+dir.x,s.z+.1,s.y+dir.z,.1+.24*d.charge,d.id);if(Math.random()<dt*50){const a=Math.random()*TAU;spark(s.x+dir.x+cos(a),s.z,s.y+dir.z+sin(a),-cos(a)*3,0,-sin(a)*3,.3,.25,[1.8,.22,.05])}}}
     else{M.compose(v3.set(s.x,s.z,s.y),Q,S);M.scale(S.set(d.gap/(.56*z*taper)*1.12,1,1));plateP.add(M,{aFx:fx})}
     M.compose(v3.set(s.x,s.z,s.y),Q,S.setScalar(z*taper));
     if(j)for(const q of[-1,1]){const sw=sin(t*(d.kind==='ring'?7:15)-j*.75+(q>0?0:.6));M2.compose(v3.set(0,-.08,q*.2),Q.setFromEuler(E.set(q*(.28+sw*.38*(1-curl)+curl*.75),-q*sw*.35,0,'XYZ')),S.set(1,1,q));E.order='YXZ';M2.premultiply(M);finP.add(M2,{aFx:[fx[0]+.25,fx[1],0]})}
     if(j===2)for(const q of[-1,1]){const fl=sin(t*(d.kind==='ring'?4.2:11)*(1-curl)+d.id);M2.compose(v3.set(0,.15,q*.12),Q.setFromEuler(E.set(-q*(.18+fl*.55),0,0,'XYZ')),S.set((d.kind==='ring'?.62:.95)*(1-.55*curl),1,q*(d.kind==='ring'?.6:.95)*(1-.8*curl)));E.order='YXZ';M2.premultiply(M);wingP.add(M2,{aFx:[fx[0]+.4,fx[1],0]})}
     const w=d.weak.find(w=>w.seg===j);if(w&&w.hp>0){if(curl<.6)orbAt(s.x,s.z+.3-curl*.5,s.y,(.21+.03*sin(t*6+j)+d.flash*.05)*(1-curl)*(1+.25*(d.arm||0)),GOLD.map(v=>v*(.85+.3*sin(t*6+j))),j);if(d.arm>.03)sunAt(s.x*(1-.12*d.arm),s.z+.45,s.y*(1-.12*d.arm),.24*d.arm,j+d.id)}});
    }
  for(const p of[plateP,headP,finP,wingP,eyeP])p.done();
  /* spheres and fireballs */
  for(const s of g.shots){orbAt(s.x,0,s.y,s.r*(1+.08*sin(t*40+s.id))*min(1,.4+s.t*8),s.big?PURPLE.map(v=>v*1.25):PURPLE,s.id);for(let i=0;i<(s.big?3:1);i++)if(Math.random()<dt*70)spark(s.x+rnd(s.r*.7),rnd(s.r*.7),s.y+rnd(s.r*.7),rnd(.6),rnd(.6),rnd(.6),.32,s.r*(s.big?1.1:1.5),[.6,.16,1.7])}
  let nf=null;for(const f of g.fire){sunAt(f.x,0,f.y,f.r*(1.12+.05*sin(t*19+f.id)),f.id,f.mine?1:0);if(!nf||hypot(f.x,f.y)<hypot(nf.x,nf.y))nf=f;if(Math.random()<dt*60)spark(f.x-f.vx*.1+rnd(.12),rnd(.12)-.05,f.y-f.vy*.1+rnd(.12),-f.vx*.2+rnd(.3),.4,-f.vy*.2+rnd(.3),.5,.3,[1.5,.13,.03])}
  fire0+=((nf?14:0)-fire0)*min(1,dt*10);fl.intensity=fire0*(1+.25*sin(t*31));if(nf)fl.position.set(nf.x,.4,nf.y);
  const e=g.eagle;eagle.visible=!!e&&!e.orb;if(e){if(e.orb){orbAt(e.x,.1,e.y,.34+.05*sin(t*20),[1.1,.25,2.4],3);for(let i=0;i<2;i++)spark(e.x+rnd(.2),rnd(.2),e.y+rnd(.2),rnd(),rnd(),rnd(),.5,.4,[.9,.25,2.4])}
   else{eagle.position.set(e.x,.45+sin(t*3)*.1,e.y);eagle.rotation.y=-e.a;eagle.rotation.z=.06*sin(t*3);bird.update(t);if(Math.random()<dt*50)spark(e.x-Math.sign(e.vx)*(.6+Math.random()),.4,e.y+rnd(.5),rnd(.3),-.3,rnd(.3),.9,.2,[.9,.5,2.2])}}
  eng.done();sun.done();
  const sh=g.shield,on=g.mode==='shield'&&sh.on&&!g.over;shield.visible=on;if(on){shield.rotation.y=-sh.a;const p=sh.parry>0;shield.material.uniforms.uK.value=p?2.6:1+sh.flash*1.6;shield.scale.setScalar(p?1.14+.03*sin(t*50):1+sh.flash*.05);if(p&&Math.random()<dt*90){const a=sh.a+rnd(.6);spark(cos(a)*1.5,rnd(.5),sin(a)*1.5,cos(a)*2,rnd(),sin(a)*2,.3,.3,[1.3,.8,2.8])}}
  ward.visible=!!g.up.ward&&!g.over;
  /* sparks */
  const dr=Math.exp(-dt*2.2);for(let i=0;i<PN;i++){if(ps.l[i]<=0){if(ps.s[i]){ps.s[i]=0}continue}ps.l[i]-=dt;const f=max(0,ps.l[i]/ps.d[i]),j=i*3;ps.v[j]*=dr;ps.v[j+1]=ps.v[j+1]*dr-ps.g[i]*dt;ps.v[j+2]*=dr;for(let q=0;q<3;q++){ps.x[j+q]+=ps.v[j+q]*dt;ps.c[j+q]=ps.col[j+q]*f}ps.s[i]=ps.z[i]*(.4+f*.6)*2}
  for(const a of['position','aC','aS'])pg.attributes[a].needsUpdate=true;
  for(const r of rings)if(r.m.visible){r.t+=dt;if(r.t>r.d)r.m.visible=false;r.m.material.uniforms.k.value=1-Math.pow(1-r.t/r.d,2)}
  shake=max(0,shake-dt*3);hit=max(0,hit-dt*1.8);const sx=sin(t*71)*shake*shake*.11,sy=cos(t*83)*shake*shake*.11;cam.position.x=sx;const cy=cam.position.y;cam.position.y=cy+sy;mBack.uniforms.sh.value.set(sx*.01,sy*.01);mBack.uniforms.hit.value=hit*.5;mOut.uniforms.hit.value=hit;
  R.setRenderTarget(main);R.setClearColor(0,1);R.clear();R.render(scene,cam);cam.position.y=cy;
  mBright.uniforms.t.value=main.texture;pass(mBright,bl[0][0]);bl.forEach((p,i)=>{if(i){mG.uniforms.t.value=bl[i-1][0].texture;mG.uniforms.d.value.set(0,0);pass(mG,p[0])}for(let n=0;n<2;n++){mG.uniforms.t.value=p[0].texture;mG.uniforms.d.value.set(1/p[0].width,0);pass(mG,p[1]);mG.uniforms.t.value=p[1].texture;mG.uniforms.d.value.set(0,1/p[0].height);pass(mG,p[0])}});
  const u=mOut.uniforms;u.t.value=main.texture;u.a.value=bl[0][0].texture;u.b.value=bl[1][0].texture;u.c.value=bl[2][0].texture;pass(mOut,null);
  /* slow phone: draw fewer dots rather than fewer frames */
  if(real>.024)slow++;else slow=max(0,slow-2);if(slow>50&&pr>.8){slow=0;pr*=.82;px()}}
 const wrapA=a=>{a=(a+PI)%TAU;return(a<0?a+TAU:a)-PI};
 huge.ready.then(()=>{/* prepare every effect up front, once the big head has loaded too */const hid=[];scene.traverse(o=>{if(!o.visible){hid.push(o);o.visible=true}});place(20);cam.updateMatrixWorld();R.setRenderTarget(main);R.compile(scene,cam);R.render(scene,cam);R.setRenderTarget(null);for(const o of hid)o.visible=false});
 return{ready:Promise.all([ready,huge.ready]),huge,bird,peakAt:(f)=>f(cam),resize,rim,event,draw,get ratio(){return pr},info:R.info,scene,lean}}
