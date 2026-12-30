/* The two showpieces: the huge dragon's living head and the crystal eagle */
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const {sin,cos,abs,min,max,PI,sign}=Math,TAU=PI*2,V=(x,y,z)=>new THREE.Vector3(x,y,z);
const clamp=(v,a=0,b=1)=>max(a,min(b,v)),smooth=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)};

/* ---------- huge dragon ---------- */
const HINGE=[-3.45,-.38],MODELLED=32*PI/180,SIZE=1.22;
/* Everything that moves under the skin happens here. aW: x soft shadow, y follows the jaw, z lip, w inside of the mouth */
const FLESH=`attribute vec4 aW;varying vec4 vW;varying vec3 vOP;varying float vT;uniform float uJaw,uLip,uSquint,uBite,uStrain,uBend,uShut;
vec3 gN;
void bulge(inout float d,inout vec3 g,vec3 p,vec3 c,vec3 r,float a){vec3 q=(p-c)/r;float e=a*exp(-dot(q,q));d+=e;g-=2.*e*q/r;}
vec3 flesh(vec3 p,vec3 n){float s=p.z<0.?-1.:1.;vec3 m=vec3(p.xy,abs(p.z)),g=vec3(0.);float d=0.;
 /* jaw muscle, temple muscle, the two that lift the lip, and the neck */
 bulge(d,g,m,vec3(-3.62,-.42,1.02),vec3(.5,.62,.5),.03+.2*uBite);
 bulge(d,g,m,vec3(-3.3,-.02,1.0),vec3(.24,.4,.4),.11*uBite);
 bulge(d,g,m,vec3(-3.55,.98,.62),vec3(.6,.24,.34),.02+.13*uBite);
 bulge(d,g,m,vec3(-1.75,.5,.6),vec3(.75,.12,.3),.1*uLip);bulge(d,g,m,vec3(-1.15,.22,.6),vec3(.55,.1,.3),.08*uLip);
 bulge(d,g,m,vec3(-5.1,-.62,.95),vec3(1.1,.2,.4),.05+.12*uStrain);bulge(d,g,m,vec3(-5.2,.25,1.15),vec3(1.2,.2,.4),.09*uStrain);
 /* the muzzle wrinkles as the lip rises */
 float wr=uLip*smoothstep(-2.5,-1.7,m.x)*smoothstep(-.2,-.6,m.x)*smoothstep(.05,.3,m.y)*smoothstep(.95,.5,m.y)*(1.-aW.y);float ph=m.x*17.+m.y*9.;d+=.028*wr*sin(ph);g+=.028*wr*cos(ph)*vec3(17.,9.,0.);
 g.z*=s;p+=n*d;gN=normalize(n-(g-n*dot(g,n)));
 float up=1.-aW.y,l=aW.z*uLip;p.y+=l*(.36*up-.2*aW.y);p.z+=s*l*.17*smoothstep(0.,.3,m.z);p.x+=l*.05*smoothstep(-.6,0.,m.x);
 /* brows press down over the eyes */
 vec3 bq=(m-vec3(-2.75,1.06,.78))/vec3(.62,.3,.36);float br=exp(-dot(bq,bq));p.y-=br*.15*uSquint;p.x+=br*.05*uSquint;
 vec3 cq=(m-vec3(-2.6,.24,.92))/vec3(.5,.2,.3);p.y+=exp(-dot(cq,cq))*.11*uSquint;
 float a=-uJaw*aW.y,c=cos(a),z=sin(a);vec2 h=p.xy-vec2(${HINGE[0]},${HINGE[1]});p.xy=vec2(${HINGE[0]},${HINGE[1]})+vec2(h.x*c-h.y*z,h.x*z+h.y*c);gN.xy=vec2(gN.x*c-gN.y*z,gN.x*z+gN.y*c);
 float k=max(0.,-4.2-p.x);p.z+=uBend*k*k*.035+sin(uT*1.1-k*.35)*.012*k*min(k,6.);p.y+=sin(uT*.9-k*.4)*.006*k*min(k,6.)-k*k*.007;return p;}`;
const SCALES=`varying vec4 vW;varying vec3 vOP;varying float vT;uniform float uLip,uFlash,uNearF;
vec3 cell(vec3 p){vec3 i=floor(p-.5),b=vec3(9.);float id=0.;for(int k=0;k<8;k++){vec3 o=vec3(k&1,(k>>1)&1,k>>2),c=i+o;vec3 r=c+.5+.38*(vec3(h31(c),h31(c+17.),h31(c+41.))-.5)*2.;float d=length(p-r);if(d<b.x){b.y=b.x;b.x=d;id=h31(c+5.);}else if(d<b.y)b.y=d;}return vec3(b.xy,id);}
vec3 gC;float gH;`;

export function hugeDragon({moonlit,T,GN}){
 const root=new THREE.Group(),head=new THREE.Group(),jaw=new THREE.Group();root.add(head);head.add(jaw);jaw.position.set(HINGE[0],HINGE[1],0);root.visible=false;root.scale.setScalar(SIZE);
 const U={uJaw:{value:0},uLip:{value:0},uSquint:{value:0},uBite:{value:0},uStrain:{value:0},uBend:{value:0},uFlash:{value:0},uNearF:{value:0},uShut:{value:0}};
 const live=(m,o)=>{const q=moonlit(m,o),f=q.onBeforeCompile;q.onBeforeCompile=s=>{f(s);Object.assign(s.uniforms,U)};return q};
 const deform=m=>{const f=m.onBeforeCompile;m.onBeforeCompile=s=>{f(s);s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>','vW=aW;vOP=position;vec3 fP=flesh(position,normal);vec3 objectNormal=gN;').replace('#include <begin_vertex>','vec3 transformed=fP;')};const k=m.customProgramCacheKey;m.customProgramCacheKey=()=>'flesh'+k();return m};
 const wet=(c,o={})=>live(new THREE.MeshStandardMaterial({color:c,roughness:.28,metalness:0,...o}),{rim:.25,vhead:'attribute vec4 aW;varying vec4 vW;',vert:'vW=aW;',fhead:'varying vec4 vW;uniform float uFlash;',out:'outgoingLight*=vW.x*vW.x;outgoingLight+=vec3(.9,.8,1.)*uFlash*.25;'});
 const skin=deform(live(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.36,metalness:.3,side:THREE.DoubleSide}),{rim:.75,vhead:FLESH,fhead:SCALES,
  fnormal:`{vec3 q=vOP*vec3(4.2,5.6,5.6);float sm=smoothstep(-3.2,-.8,vOP.x);q=mix(q,vOP*vec3(8.,9.5,9.5),step(.5,sm));gC=cell(q);float in_=smoothstep(.25,.6,vW.w);
   float e=smoothstep(0.,.2,gC.y-gC.x);gH=e*(1.-gC.x*.55)*(1.-in_)*(1.-.75*vW.z)+fbm(vOP*14.)*.25+in_*.5*sin(vOP.x*16.)*.5;
   vec3 sp=-vViewPosition,sx=dFdx(sp),sy=dFdy(sp),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);vec3 gr=sign(det)*(dFdx(gH)*r1+dFdy(gH)*r2);float fade=1./(1.+dot(fwidth(q),vec3(1.))*2.2);normal=normalize(abs(det)*normal-gr*.055*fade);}`,
  out:`float in2=smoothstep(.25,.6,vW.w);float lit=dot(outgoingLight,vec3(.33));float belly=smoothstep(.15,-.75,vOP.y+.25*smoothstep(-3.,-6.,vOP.x))*(1.-in2);
   float ph=nv*.75+gC.z*.22+max(vOP.x,-4.)*.09+up*.2+fbm(vOP*1.3)*.5;vec3 a=vec3(.01,.10,.62),b=vec3(.0,.62,.55),c=vec3(.08,.85,.30);vec3 sk=mix(a,b,smoothstep(.55,1.05,ph));sk=mix(sk,c,smoothstep(1.05,1.45,ph)*.8);sk=mix(sk,vec3(.34,.10,.85),smoothstep(.62,.3,ph)*.55);
   sk=mix(sk,vec3(.75,.72,.42)*.8,belly*.55);sk*=.55+.6*gC.z;sk=mix(sk,vec3(.10,.03,.10),vW.z*.55);
   vec3 col=sk*(pow(lit,1.2)*1.5+.035)+vec3(.8,.95,1.)*max(0.,lit-.7)*.35;col+=sk*pow(1.-nv,2.5)*.5;
   vec3 mo=vec3(.72,.10,.16)*(lit*.75+.05);col=mix(col,mo,in2);
   float ao=vW.x;col*=mix(ao*ao,1.,.12);col*=mix(1.,.5,smoothstep(-4.8,-7.,vOP.x));col+=vec3(.35,.8,1.)*uFlash*.35*(.4+pow(1.-nv,2.));outgoingLight=col;`}));
 skin.name='huge';
 const bone=deform(live(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.42,metalness:.12}),{rim:.6,vhead:'attribute float aT;'+FLESH,vert:'vT=aT;',fhead:SCALES,out:`outgoingLight*=mix(vec3(.16,.17,.24),vec3(1.5,1.12,.66),smoothstep(.0,.8,vT))*(.75+.25*sin(vT*46.));outgoingLight+=vec3(.5,.8,1.)*uFlash*.3;`}));
 const fin=deform(live(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.45,metalness:.2,side:THREE.DoubleSide}),{rim:.5,vhead:'attribute vec3 aF;varying vec3 vF;'+FLESH,vert:`vF=aF;float fv=aF.y;transformed.z+=sign(position.z)*fv*fv*(.1*sin(uT*2.6+aF.z*5.)+.45*uSquint);transformed.x+=fv*.08*sin(uT*2.+aF.z*7.);`,fhead:'varying vec3 vF;'+SCALES,
  out:`float lit=dot(outgoingLight,vec3(.33));vec3 m=mix(vec3(.02,.22,.6),vec3(.35,.08,.75),vF.y+.25*sin(vF.z*9.));m=mix(m,vec3(.05,.75,.55),vF.x*.8);outgoingLight=m*(lit*1.5+.10)+vec3(.1,.35,.6)*pow(vF.y,3.)*.35+vec3(.5,.8,1.)*uFlash*.2;`}));
 const eyes=[],lids=[];
 const EYE=k=>new THREE.ShaderMaterial({uniforms:{uT:T,uK:{value:k},uL:{value:new THREE.Vector2()},uNearF:U.uNearF},vertexShader:'varying vec3 p,n,v;void main(){p=normalize(position);vec4 q=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-q.xyz;gl_Position=projectionMatrix*q;}',
  fragmentShader:`uniform float uT,uK,uNearF;uniform vec2 uL;varying vec3 p,n,v;${GN}void main(){vec3 ax=normalize(vec3(.42+uL.x,.06+uL.y,uK));vec3 r=normalize(cross(vec3(0.,1.,0.),ax)),u=cross(ax,r);vec2 q=vec2(dot(p,r),dot(p,u));float d=length(q),a=atan(q.y,q.x);
   float fib=n3(vec3(a*9.,d*3.,uT*.15))*.6+n3(vec3(a*22.,d*6.,3.))*.4;vec3 c=mix(vec3(1.7,.95,.10),vec3(.55,.10,.01),smoothstep(.2,.72,d))*(.45+1.1*fib);c+=vec3(1.5,1.2,.25)*exp(-pow((d-.3)/.09,2.))*.7;
   float slit=smoothstep(.0,.045,abs(q.x)-mix(.13,.05,uNearF)*sqrt(max(0.,1.-pow(q.y/.6,2.))));c*=mix(.0,1.,slit);c*=smoothstep(.86,.66,d);c=mix(vec3(.02,.008,.01),c,smoothstep(.9,.7,d));
   vec3 N=normalize(n),W=normalize(v);float s=pow(max(0.,dot(N,normalize(W+vec3(-.4,.75,.35)))),90.);c+=vec3(2.6,2.8,3.4)*s;gl_FragColor=vec4(c*(.35+.65*max(0.,dot(N,W)))*1.25,1.);}`});
 for(const k of[-1,1]){const g=new THREE.Group();g.position.set(-2.62,.62,k*.72);const e=new THREE.Mesh(new THREE.SphereGeometry(.305,32,24),EYE(k));g.add(e);eyes.push(e);
  for(const u of[1,-1]){const q=new THREE.SphereGeometry(.345,32,12,0,TAU,0,PI/2);if(u<0)q.rotateX(PI);const n=q.attributes.position.count,w=new Float32Array(n*4);for(let i=0;i<n;i++){w[i*4]=.92;w[i*4+2]=smooth(.12,.0,abs(q.attributes.position.getY(i)))*.5}q.setAttribute('aW',new THREE.BufferAttribute(w,4));const lid=new THREE.Mesh(q,lidMat());lid.rotation.order='ZXY';g.add(lid);lids.push({m:lid,u,k})}head.add(g)}
 function lidMat(){return lidMat.m??=live(new THREE.MeshStandardMaterial({color:0x0a5a62,roughness:.62,metalness:.15,side:THREE.DoubleSide}),{rim:.6,vhead:'attribute vec4 aW;varying vec4 vW;varying vec3 vOP;',vert:'vW=aW;vOP=position;',fhead:'varying vec4 vW;varying vec3 vOP;',fnormal:'normal=normalize(normal+.12*sin(vOP.yxz*70.)*vec3(1.,1.,0.));',out:'outgoingLight*=mix(vec3(1.),vec3(.35,.2,.3),vW.z);'})}
 const glowIn=new THREE.PointLight(0xff5a2a,0,4,1.4);glowIn.position.set(-2.9,-.75,0);head.add(glowIn);
 const ready=new GLTFLoader().loadAsync('./dragon.glb').then(({scene:f})=>{f.updateMatrixWorld(true);const P={};f.traverse(o=>{if(o.isMesh)P[o.name||o.parent.name]=o.geometry.clone().applyMatrix4(o.matrixWorld)});
  const W=(g,fn)=>{const c=g.attributes.color,n=c.count,w=new Float32Array(n*4);for(let i=0;i<n;i++)w.set(fn(c.getX(i),c.getY(i),c.getZ(i),c.itemSize>3?c.getW(i):1),i*4);g.deleteAttribute('color');g.setAttribute('aW',new THREE.BufferAttribute(w,4));return g};
  const extra=(g,name,n,fn)=>{const c=g.attributes.color,a=new Float32Array(c.count*n);for(let i=0;i<c.count;i++)a.set(fn(c.getX(i),c.getY(i),c.getZ(i)),i*n);g.setAttribute(name,new THREE.BufferAttribute(a,n))};
  const add=(p,g,m)=>{const o=new THREE.Mesh(g,m);o.frustumCulled=false;p.add(o);return o};
  add(head,W(P.skin,(a,b,c,d)=>[a,b,c,d]),skin);
  for(const n of['horns','whiskers']){extra(P[n],'aT',1,(a,b)=>[b]);W(P[n],(a,b,c)=>[1,c,0,0])}
  add(head,P.horns,bone);add(head,P.whiskers,bone);
  extra(P.frill,'aF',3,(a,b,c)=>[a,b,c]);add(head,W(P.frill,()=>[1,0,0,0]),fin);
  const ivory=wet(0xffe9bd,{roughness:.34,emissive:0x6b5430,emissiveIntensity:.9}),gum=wet(0xc23a58,{emissive:0x2a0510}),tong=wet(0xb52a5c,{roughness:.35,emissive:0x25040f});
  for(const[n,m]of[['teeth',ivory],['gum',gum]]){add(head,W(P[n+'_u'],a=>[a,0,0,0]),m);const o=add(jaw,W(P[n+'_l'],a=>[a,0,0,0]),m);o.position.set(-HINGE[0],-HINGE[1],0)}
  add(jaw,W(P.tongue,a=>[a,0,0,0]),tong).position.set(-HINGE[0],-HINGE[1],0);
  /* the neck goes on well past the edge of any screen */
  {const nx=90,na=36,p=[],w=[],ix=[];for(let i=0;i<=nx;i++)for(let j=0;j<=na;j++){const x=-6.1-i*.16,a=j%na/na*TAU,r=(1.265+.012*i*.5)*(1+.03*max(0,cos(a*2)));p.push(x,-.07+cos(a)*r,sin(a)*r);w.push(.95,0,0,0)}
   for(let i=0;i<nx;i++)for(let j=0;j<na;j++){const a=i*(na+1)+j,b=a+na+1;ix.push(a,a+1,b,a+1,b+1,b)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('aW',new THREE.Float32BufferAttribute(w,4));g.setIndex(ix);g.computeVertexNormals();add(head,g,skin);
   const cs=[];for(let i=0;i<20;i++){const c=new THREE.ConeGeometry(.13,.95,7,4);c.translate(0,.47,0);const t=new Float32Array(c.attributes.position.count);for(let q=0;q<t.length;q++)t[q]=c.attributes.position.getY(q)/.95;c.rotateZ(.75);c.translate(-6.6-i*.68,1.1,0);c.setAttribute('aT',new THREE.BufferAttribute(t,1));c.setAttribute('aW',new THREE.BufferAttribute(new Float32Array(t.length*4),4));c.deleteAttribute('uv');cs.push(c)}add(head,mergeGeometries(cs),bone)}
  return true});
 const f=V(1,0,0),up=V(0,1,0),side=V(0,0,1),M=new THREE.Matrix4();let roll=0,lip=0,sq=0,bite=0,last=0,bend=0,shake=0,pa=0,blink=0;
 function update(h,dt,t){root.visible=!!h;if(!h)return;const fresh=h.phase==='tell'&&h.t<.05;
  const fx=-cos(h.a),fz=-sin(h.a);f.set(fx,.45*max(0,fz)+.05,fz).normalize();
  if(fresh){roll=sign(fx)||1;pa=h.a;bend=0}roll+=(clamp(fx*8,-1,1)-roll)*min(1,dt*1.6);
  let da=h.a-pa;da=Math.atan2(sin(da),cos(da));pa=h.a;bend+=(clamp(da/max(dt,1e-3),-1.5,1.5)-bend)*min(1,dt*3);
  up.set(0,.86,-.5).applyAxisAngle(f,-roll*1.05*smooth(.15,.95,-fz)+(h.phase==='recoil'?sin(h.t*24)*.16*max(0,1-h.t):0)+sin(t*1.3)*.03);
  up.addScaledVector(f,-up.dot(f)).normalize();side.crossVectors(f,up);M.makeBasis(f,up,side);root.quaternion.setFromRotationMatrix(M);
  root.position.set(h.x,0,h.y).addScaledVector(up,.5*SIZE).addScaledVector(f,-h.flinch*.1);
  const open=h.open,vel=(open-last)/max(dt,1e-3);last=open;const gape=open*46*PI/180;
  U.uJaw.value=gape-MODELLED;jaw.rotation.z=-gape;
  const ease=(a,b,k)=>a+(b-a)*min(1,dt*k);
  lip=ease(lip,clamp(open*1.05+(h.phase==='tell'?.35:0)),9);sq=ease(sq,clamp(h.near*1.05+(h.flash>.3?.4:0)),6);bite=ease(bite,vel<-.4?1:open<.12&&h.phase==='come'?.55:.08,vel<-.4?18:5);
  U.uLip.value=lip;U.uSquint.value=sq;U.uBite.value=bite;U.uStrain.value=ease(U.uStrain.value,.25+.75*h.near,4);U.uBend.value=bend*.9;U.uFlash.value=h.flash;U.uNearF.value=h.near;
  blink=max(0,blink-dt*5);if(Math.random()<dt*.25&&h.near<.5)blink=1;
  for(const l of lids){const shut=clamp(sq*.8+.12+sin(PI*blink)*.9);l.m.rotation.set(0,0,0);l.m.rotation.z=(l.u>0?-.30:-.12)*(.4+.6*sq);l.m.rotation.x=l.u*l.k*(l.u>0?-.62+.62*shut:-.72+.42*shut)}
  for(const e of eyes)e.material.uniforms.uL.value.set(.3+.25*sin(t*.7),-.1);
  glowIn.intensity=open*5*(1+.2*sin(t*19))}
 return{root,ready,update,U,jaw,head}}

/* ---------- crystal eagle: faces +x, y up ---------- */
export function crystalEagle({T,GN}){const root=new THREE.Group();
 const mat=new THREE.ShaderMaterial({uniforms:{uT:T},side:THREE.DoubleSide,vertexShader:`attribute vec3 aB;varying vec3 vB,vP,vW,vN;void main(){vB=aB;vP=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform float uT;varying vec3 vB,vP,vW,vN;${GN}
  /* a small imagined room of lights for the crystal to bend and mirror */
  vec3 room(vec3 d){float a=pow(max(0.,dot(d,normalize(vec3(-.5,.8,-.5)))),26.),b=pow(max(0.,dot(d,normalize(vec3(.8,.35,.5)))),40.),c=pow(max(0.,dot(d,normalize(vec3(-.2,.3,.95)))),60.);float s=smoothstep(.55,.95,sin(d.x*7.+d.y*11.)*sin(d.z*9.-d.y*5.));
   return mix(vec3(.012,.001,.05),vec3(.17,.025,.50),smoothstep(-.5,1.,d.y))+vec3(2.6,2.7,3.4)*a+vec3(1.6,.6,2.8)*b+vec3(.7,1.7,2.8)*c+vec3(.38,.10,1.)*s*.5;}
  void main(){vec3 V=normalize(cameraPosition-vW),N=normalize(vN);if(dot(N,V)<0.)N=-N;
   /* facets seen inside the stone */
   vec3 c=floor(vP*7.+.7*sin(vP.yzx*5.)),k=vec3(h31(c),h31(c+7.),h31(c+19.))-.5;vec3 I=normalize(N+k*.95);
   float f=pow(1.-max(0.,dot(N,V)),3.);vec3 r=reflect(-V,N);vec3 t=vec3(room(refract(-V,I,.68)).r,room(refract(-V,I,.645)).g,room(refract(-V,I,.61)).b);vec3 u=room(reflect(-V,I));
   vec3 col=t*vec3(.85,.62,1.15)+u*.28+room(r)*(.30+.9*f);float e=min(vB.x,min(vB.y,vB.z)),w=fwidth(e);col*=.62+.75*h31(floor(vB*0.+N*23.+.5));float big=1./(1.+w*9.);col+=vec3(.7,.42,1.4)*(1.-smoothstep(w*.3,w*1.3,e))*.30*big;
   float tw=pow(max(0.,sin(uT*3.+h31(c+3.)*40.)),30.)*step(.86,h31(c+11.));col=min(col,vec3(1.15,1.05,1.5));col+=vec3(2.,1.8,2.6)*tw;gl_FragColor=vec4(col,1.);}`});
 const facet=g=>{g=g.index?g.toNonIndexed():g;for(const k of Object.keys(g.attributes))if(k!=='position')g.deleteAttribute(k);g.computeVertexNormals();const n=g.attributes.position.count,b=new Float32Array(n*3);for(let i=0;i<n;i++)b[i*3+i%3]=1;g.setAttribute('aB',new THREE.BufferAttribute(b,3));return g};
 const geo=(p,ix)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);return facet(g)};
 /* stations: [x,y,z, half height, half width]; each ring is turned half a step so faces become triangles */
 const loft=(S,n=8)=>{const p=[],ix=[];S.forEach(([x,y,z,h,w],i)=>{for(let j=0;j<n;j++){const a=(j+(i%2)*.5)/n*TAU;p.push(x,y+cos(a)*h,z+sin(a)*w)}});
  for(let i=0;i<S.length-1;i++)for(let j=0;j<n;j++){const a=i*n+j,b=i*n+(j+1)%n,c=a+n,d=b+n;i%2?ix.push(a,b,d,a,d,c):ix.push(a,b,c,b,d,c)}
  for(const[o,q]of[[0,1],[(S.length-1)*n,-1]]){const c=p.length/3,s=S[o?S.length-1:0];p.push(s[0],s[1],s[2]);for(let j=0;j<n;j++)q>0?ix.push(o+(j+1)%n,o+j,c):ix.push(o+j,o+(j+1)%n,c)}return geo(p,ix)};
 /* one feather: a long cut stone with a raised spine */
 const feather=(l,w,t=.035)=>geo([0,0,0, l*.3,0,-w*.5, l*.3,0,w*.5, l*.82,0,-w*.42, l*.82,0,w*.34, l,0,-w*.05, l*.45,t,0, l*.45,-t*.6,0],[0,6,1,0,2,6,1,6,3,2,4,6,3,6,5,6,4,5,0,1,7,0,7,2,1,3,7,2,7,4,3,5,7,7,5,4]);
 const E=new THREE.Euler(),mv=(g,x,y,z,rx=0,ry=0,rz=0,s=1)=>g.applyMatrix4(new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(E.set(rx,ry,rz,'YZX')),V(s,s,s)));
 const S=[[-.66,.03,0,.05,.08],[-.46,.02,0,.13,.15],[-.22,-.01,0,.2,.2],[.04,-.02,0,.235,.225],[.24,.02,0,.2,.2],[.38,.08,0,.15,.15],[.48,.13,0,.125,.12],[.58,.165,0,.13,.118],[.68,.165,0,.108,.092],[.75,.15,0,.07,.058]],B=[loft(S,10)];
 const at=x=>{let i=0;while(i<S.length-2&&S[i+1][0]<x)i++;const a=S[i],b=S[i+1],t=(x-a[0])/(b[0]-a[0]);return a.map((v,k)=>v+(b[k]-v)*t)};
 B.push(loft([[.73,.16,0,.062,.046],[.8,.165,0,.056,.038],[.87,.145,0,.044,.026],[.915,.1,0,.028,.016],[.93,.045,0,.004,.003]],6),loft([[.72,.105,0,.022,.036],[.8,.1,0,.018,.024],[.85,.095,0,.004,.004]],5));
 for(const k of[-1,1]){B.push(loft([[.53,.235,k*.08,.016,.02],[.63,.235,k*.1,.026,.03],[.72,.2,k*.07,.012,.016]],5)); /* the stern brow */
  /* legs tucked back, with hooked talons */
  B.push(loft([[-.02,-.17,k*.12,.1,.075],[-.16,-.25,k*.125,.085,.062],[-.3,-.27,k*.125,.035,.03],[-.47,-.25,k*.125,.024,.022]],6));
  for(let i=0;i<4;i++){const z=k*.125+(i-1.5)*.034,b=i===3?.6:1;B.push(loft([[-.46,-.25,z,.02,.013],[-.55,-.285,z*1.05,.017,.012],[-.62,-.335,z*1.06,.013,.009],[-.63,-.4*b-.0,z*1.06,.002,.002]],5))}}
 /* overlapping body feathers */
 for(let r=0;r<11;r++){const x=.44-r*.095,q=at(x-.02),n=9+(r%2);for(let i=0;i<n;i++){const a=(i+(r%2)*.5)/n*TAU,g=feather(.19+r*.004,.105,.02);mv(g,0,0,0,0,0,PI+.16);g.rotateX(PI);const m=new THREE.Matrix4().makeRotationX(a);g.translate(0,.012,0);g.applyMatrix4(new THREE.Matrix4().makeTranslation(0,q[3]*.97,0));g.applyMatrix4(m);g.applyMatrix4(new THREE.Matrix4().makeScale(1,1,q[4]/q[3]));g.translate(x,q[1],0);B.push(g)}}
 for(let i=0;i<9;i++){const u=(i-4)/4;B.push(mv(feather(.66-.09*u*u,.14,.022),-.5,.035-.012*abs(i-4)+.004*(i%2),u*.045,0,PI+u*.5,0))}for(let i=0;i<7;i++){const u=(i-3)/3;B.push(mv(feather(.3,.1,.02),-.46,.075-.012*abs(i-3),u*.05,0,PI+u*.42,0))}
 const mesh=(p,G)=>{const o=new THREE.Mesh(mergeGeometries(G),mat);p.add(o);return o};mesh(root,B);
 const eye=new THREE.MeshBasicMaterial({color:new THREE.Color(5,3.4,.7)});for(const k of[-1,1]){const e=new THREE.Mesh(new THREE.OctahedronGeometry(.024),eye);e.position.set(.665,.19,k*.092);root.add(e)}
 /* wings: shoulder, elbow and wrist, each with its own feathers */
 const wings=[-1,1].map(k=>{const a=new THREE.Group(),b=new THREE.Group(),c=new THREE.Group();a.position.set(.2,.1,k*.13);b.position.set(.1,0,k*.42);c.position.set(.08,0,k*.46);a.add(b);b.add(c);root.add(a);
  const F=(l,w,x,y,z,sweep)=>mv(feather(l,w,.022),x,y,z*k,0,-k*sweep,0),bone=P=>{const n=P.length,G=[];for(let i=0;i<n-1;i++){const[x,z,r]=P[i],[u,w,q]=P[i+1],l=Math.hypot(u-x,w-z),g=loft([[0,0,0,r*.8,r],[l*.5,0,0,(r+q)*.42,(r+q)*.5],[l,0,0,q*.8,q]],6);G.push(mv(g,x,0,z*k,0,-k*Math.atan2(w-z,u-x),0))}return G};
  const A=bone([[0,-.03,.075],[.1,.42,.06]]),Q=bone([[0,0,.06],[.08,.46,.045]]),H=bone([[0,0,.047],[.02,.24,.03],[-.05,.4,.012]]);
  for(let i=0;i<5;i++)A.push(F(.5+.02*i,.14,.0+i*.02,-.012,.02+i*.09,PI-.06-.02*i));for(let i=0;i<6;i++)A.push(F(.29,.1,.03+i*.018,.022,.01+i*.078,PI-.05));for(let i=0;i<7;i++)A.push(F(.15,.075,.055+i*.014,.045,.01+i*.066,PI));
  for(let i=0;i<7;i++)Q.push(F(.6+.012*i,.13,.0+i*.012,-.012,.02+i*.068,PI-.14-.045*i));for(let i=0;i<7;i++)Q.push(F(.33,.1,.02+i*.012,.02,.01+i*.066,PI-.12-.03*i));for(let i=0;i<8;i++)Q.push(F(.16,.07,.045+i*.01,.04,.01+i*.058,PI-.1));
  /* the long fingers at the tip */
  for(let i=0;i<9;i++){const u=i/8;H.push(F(.68+.24*sin(u*PI*.8),.105,.0-.02*u,-.008-.003*i,.03+u*.33,PI-.42-u*1.02))}for(let i=0;i<7;i++)H.push(F(.33-.012*i,.085,.01,.018,.02+i*.047,PI-.34-i*.12));for(let i=0;i<6;i++)H.push(F(.16,.06,.025,.034,.02+i*.05,PI-.3-i*.1));
  mesh(a,A);mesh(b,Q);mesh(c,H);return{k,a,b,c}});
 root.traverse(o=>o.frustumCulled=false);root.scale.setScalar(1.3);
 function update(t){/* a few strong beats, then a glide */const beat=.35+.65*smooth(-.35,.35,sin(t*1.15)),p=t*7.2;for(const w of wings){w.a.rotation.set(-w.k*(.12+.55*beat*sin(p)),w.k*.05*cos(p)*beat,0);w.b.rotation.set(-w.k*(-.08+.38*beat*sin(p-.8)),-w.k*(.10-.16*beat*cos(p)),0);w.c.rotation.set(-w.k*(-.05+.5*beat*sin(p-1.5)),-w.k*(.12-.22*beat*cos(p-.3)),0)}}
 return{root,update,wings}}
