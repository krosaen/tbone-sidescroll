/* The pop-up book: an eight-wedge page, paper figures that hinge up from it, and a painted world around it. */
import * as THREE from 'three';
import {word} from './looks.js';
export const LANES=8,RIM=1.86,LINE=.98;
const TAU=Math.PI*2,R=2.04,clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,ease=t=>t*t*(3-2*t);
export const laneAngle=l=>(l+.5)/LANES*TAU;

const canvas=document.getElementById('c'),ren=new THREE.WebGLRenderer({canvas,antialias:true});
ren.setPixelRatio(Math.min(2,devicePixelRatio||1));
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(40,1,.1,120),basic=o=>new THREE.MeshBasicMaterial(o);
let yaw=0,polar=.7,dist=7.5,lean=.4,look=null,big=1,W=1,H=1,shake=0;

/* world, book, page */
const world=new THREE.Mesh(new THREE.CylinderGeometry(20,20,63,64,1,true),basic({side:THREE.BackSide}));scene.add(world);
const flat=(geo,mat,y)=>{const m=new THREE.Mesh(geo,mat);m.rotation.x=-Math.PI/2;m.position.y=y;scene.add(m);return m};
const cover=flat(new THREE.PlaneGeometry(6.3,4.9),basic({}),-.09),leaf=flat(new THREE.PlaneGeometry(6,4.6),basic({color:'#efe6d2'}),-.05);
const fold=flat(new THREE.PlaneGeometry(.05,4.6),basic({color:'#000',transparent:true,opacity:.16}),-.045);
const wedges=[...Array(LANES)].map((_,l)=>{const a=l/LANES*TAU,b=(l+1)/LANES*TAU,g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,Math.sin(b)*R,0,Math.cos(b)*R,Math.sin(a)*R,0,Math.cos(a)*R],3));
 const m=new THREE.Mesh(g,basic({side:THREE.DoubleSide}));scene.add(m);return m});
/* the countdown: green grows out from the middle of a wedge and covers it exactly on the beat */
export const READY='#ffb000',GO='#12c94f',OFF='#2f8cff';
const fills=wedges.map(w=>{const m=new THREE.Mesh(w.geometry,basic({color:GO,side:THREE.DoubleSide}));m.position.y=.003;m.visible=false;scene.add(m);return m});
const lines=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:'#2b2118',transparent:true,opacity:.6}));
{const p=[];for(let l=0;l<LANES;l++){const a=l/LANES*TAU,b=(l+1)/LANES*TAU;p.push(0,.004,0,Math.sin(a)*R,.004,Math.cos(a)*R,Math.sin(a)*R,.004,Math.cos(a)*R,Math.sin(b)*R,.004,Math.cos(b)*R)}lines.geometry.setAttribute('position',new THREE.Float32BufferAttribute(p,3))}scene.add(lines);
const line=flat(new THREE.RingGeometry(LINE-.022,LINE+.022,72),basic({color:'#ffbf2e',transparent:true}),.008);

/* paper figures */
const upright=new THREE.PlaneGeometry(1,1);upright.translate(0,.5,0);
const shade=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),q=g.createRadialGradient(32,32,4,32,32,31);q.addColorStop(0,'#000a');q.addColorStop(1,'#0000');g.fillStyle=q;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
const tex=c=>{const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t};
class Figure{constructor(size){this.size=size;this.g=new THREE.Group();this.m=new THREE.Mesh(upright,basic({transparent:true,alphaTest:.35,side:THREE.DoubleSide}));this.g.add(this.m);
  this.s=new THREE.Mesh(new THREE.PlaneGeometry(1,1),basic({map:shade,transparent:true,depthWrite:false}));this.s.rotation.x=-Math.PI/2;scene.add(this.g,this.s)}
 /* up: 0 folded flat, 1 standing. face: the figure looks towards this screen side (+1 right) */
 set({x,z,y=0,up=1,art,face=1,squash=1,tint=1,blue=false,fade=1}){const t=art.tex||=tex(art.canvas);if(this.m.material.map!==t){this.m.material.map=t;this.m.material.needsUpdate=true}
  this.g.position.set(x,y+.012,z);this.g.rotation.y=yaw;this.m.rotation.x=-Math.PI/2+(Math.PI/2-lean)*up;
  const h=this.size*big*squash,w=this.size*big*art.ratio*(2-squash);this.m.scale.set(w*face*(art.right?1:-1),h,1);this.m.material.color.set(blue?'#8cc0ff':'#fff').multiplyScalar(tint);this.m.material.opacity=fade;
  this.s.position.set(x,.011,z);this.s.scale.set(w*.9,this.size*.32,1);this.s.rotation.z=yaw;this.s.material.opacity=.75*up*(1-clamp(y*1.6))*fade;
  this.h=h;this.p=[x,y,z];return this}
 gone(){scene.remove(this.g,this.s);this.m.material.dispose();this.s.geometry.dispose();this.s.material.dispose()}}
export const figure=s=>new Figure(s);

/* closing rings, for the other way of showing the beat */
const rings=[...Array(12)].map(()=>{const m=flat(new THREE.RingGeometry(.9,1,40),basic({transparent:true,depthWrite:false}),.014);m.visible=false;return m});let ringN=0;
export function ring(x,z,r,col,a){const m=rings[ringN++];if(!m)return;m.visible=true;m.position.x=x;m.position.z=z;m.scale.setScalar(r);m.material.color.set(col);m.material.opacity=a}

/* blue spot under anyone who will land between the beats */
const discs=[...Array(14)].map(()=>{const m=flat(new THREE.CircleGeometry(1,32),basic({color:OFF,transparent:true,opacity:.8,depthWrite:false}),.01);m.visible=false;return m});let discN=0;
export function disc(x,z,r){const m=discs[discN++];if(!m)return;m.visible=true;m.position.x=x;m.position.z=z;m.scale.setScalar(Math.max(.01,r))}

/* confetti and comic words */
const bits=[...Array(70)].map(()=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(.06,.045),basic({side:THREE.DoubleSide}));m.visible=false;scene.add(m);return{m,l:0,v:new THREE.Vector3}});let bitN=0;
export function confetti(x,z,n,cols){while(n--){const b=bits[bitN++%bits.length];b.l=.7;b.m.visible=true;b.m.position.set(x,.35,z);b.v.set((Math.random()-.5)*2.4+x*.8,1+Math.random()*1.8,(Math.random()-.5)*2.4+z*.8);b.m.material.color.set(cols[n%cols.length]);b.m.rotation.set(Math.random()*6,Math.random()*6,0)}}
const words=[...Array(4)].map(()=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(.95,.53),basic({transparent:true,depthTest:false}));m.visible=false;m.renderOrder=9;scene.add(m);return{m,l:0}});let wordN=0;const wt={};
export function shout(text,x,z,col){const w=words[wordN++%words.length];w.l=.5;w.m.material.map=wt[text]||=tex(word(text,col));w.m.material.needsUpdate=true;w.m.position.set(x*1.12,.75,z*1.12)}
export const bump=v=>{shake=Math.max(shake,v)};

export function setLook(L){for(const a of look?[...look.hero,...look.foe]:[])a.tex?.dispose();look=L;world.material.map?.dispose();const t=tex(L.world);t.wrapS=THREE.RepeatWrapping;world.material.map=t;world.material.needsUpdate=true;scene.background=new THREE.Color(L.ground);cover.material.color.set(L.book);line.material.color.set(L.glow);size()}
export function size(){W=innerWidth;H=innerHeight;const a=W/H,tall=a<1;ren.setSize(W,H,false);polar=tall?.58:.72;lean=tall?.52:.42;big=tall?1.18:1;
 const v=Math.max(Math.atan((tall?1.98:2.4)/dist/a),.285);cam.aspect=a;cam.fov=v*2*180/Math.PI;cam.updateProjectionMatrix();
 const down=Math.PI/2-polar-v*.62;world.position.y=Math.cos(polar)*dist-Math.tan(down)*(20+Math.sin(polar)*dist)}
addEventListener('resize',size);

const A=new THREE.Color,B=new THREE.Color,V=new THREE.Vector3;
/* glow[l]: 0..1 gold; hurt[l]: 0..1 red */
/* ready[l]: 0..1 amber; fill[l]: how far the green has grown; go[l]: 0..1 all green */
export function draw(dt,drift,glow,hurt,pulse,ready,fill,go,off){yaw=(yaw+drift*dt)%TAU;shake*=Math.exp(-dt*9);
 const j=shake*.09;cam.position.set(Math.sin(yaw)*Math.sin(polar)*dist+(Math.random()-.5)*j,Math.cos(polar)*dist+.1+(Math.random()-.5)*j,Math.cos(yaw)*Math.sin(polar)*dist);cam.lookAt(0,.12,0);cam.updateMatrixWorld();
 if(look)wedges.forEach((w,l)=>{A.set(look.page[l%2]).lerp(B.set(look.glow),glow[l]);A.lerp(B.set(off[l]?OFF:READY),ready[l]);A.lerp(B.set(GO),go[l]);A.lerp(B.set('#e2323c'),hurt[l]);const f=fills[l],n=fill[l];f.visible=n>.01&&n<1;if(f.visible)f.scale.set(n,1,n);w.material.color.copy(A)});
 line.material.opacity=.65+.35*pulse;line.scale.setScalar(1+.02*pulse);
 for(;ringN<rings.length;ringN++)rings[ringN].visible=false;ringN=0;for(;discN<discs.length;discN++)discs[discN].visible=false;discN=0;
 for(const b of bits)if(b.l>0){b.l-=dt;b.v.y-=6*dt;b.m.position.addScaledVector(b.v,dt);b.m.rotation.x+=dt*9;b.m.visible=b.l>0}
 for(const w of words)if(w.l>0){w.l-=dt;w.m.visible=w.l>0;w.m.quaternion.copy(cam.quaternion);w.m.scale.setScalar(ease(clamp((.5-w.l)/.08))*(1+.1*w.l));w.m.material.opacity=clamp(w.l/.15)}
 ren.render(scene,cam)}
/* where a figure is on screen: its feet and its head, in page pixels */
const px=(x,y,z)=>{V.set(x,y,z).project(cam);return[(V.x+1)/2*W,(1-V.y)/2*H]};
export function onScreen(f){const[x,y,z]=f.p,s=Math.sin(lean)*f.h;return[px(x,y,z),px(x-Math.sin(yaw)*s,y+Math.cos(lean)*f.h,z-Math.cos(yaw)*s)]}
export const side=(x,z)=>x*Math.cos(yaw)-z*Math.sin(yaw);
