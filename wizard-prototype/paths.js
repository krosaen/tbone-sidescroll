/* Swarm flight patterns. The wizard is at 0,0, x runs right, y runs down the screen, and 1 is about half the width of the fight.
   Each pattern gives one or two lines. Dragons can fly a line from either end. */
const {PI,sin,cos,abs,hypot,atan2,min,max}=Math,TAU=PI*2;
const clamp=(v,a,b)=>max(a,min(b,v)),smooth=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)};
const curve=(a,b,f,n=240)=>Array.from({length:n+1},(_,i)=>f(a+(b-a)*i/n));
const mirror=l=>l.map(([x,y])=>[-x,y]);
const both=half=>[...half,...mirror(half).reverse().slice(1)]; /* half ends on the middle line */
const bend=(a,c,b,n=40)=>curve(0,1,t=>[(1-t)*(1-t)*a[0]+2*t*(1-t)*c[0]+t*t*b[0],(1-t)*(1-t)*a[1]+2*t*(1-t)*c[1]+t*t*b[1]],n);
/* a natural cubic spline: the smoothest line through a few points */
function spline(P){const n=P.length-1,T=[0];for(let i=0;i<n;i++)T.push(T[i]+Math.sqrt(hypot(P[i+1][0]-P[i][0],P[i+1][1]-P[i][1])));
 const solve=k=>{const y=P.map(p=>p[k]),h=T.slice(1).map((t,i)=>t-T[i]),c=Array(n+1).fill(0),d=Array(n+1).fill(0),m=Array(n+1).fill(0);
  for(let i=1;i<n;i++){const w=2*(h[i-1]+h[i])-h[i-1]*c[i-1];c[i]=h[i]/w;d[i]=(6*((y[i+1]-y[i])/h[i]-(y[i]-y[i-1])/h[i-1])-h[i-1]*d[i-1])/w}
  for(let i=n-1;i>0;i--)m[i]=d[i]-c[i]*m[i+1];
  return(t,i)=>{const a=T[i+1]-t,b=t-T[i],q=h[i];return m[i]*a*a*a/6/q+m[i+1]*b*b*b/6/q+(y[i]/q-m[i]*q/6)*a+(y[i+1]/q-m[i+1]*q/6)*b}};
 const X=solve(0),Y=solve(1),o=[];for(let i=0;i<n;i++)for(let k=0;k<24;k++){const t=T[i]+(T[i+1]-T[i])*k/24;o.push([X(t,i),Y(t,i)])}o.push(P[n]);return o}
const wheel=(A,B,m,from,to)=>curve(from,to,t=>[A*sin(t)+B*sin(m*t),A*cos(t)+B*cos(m*t)],420);

export const PATTERNS=[
 /* teardrop: in at the top, once around, crossing its own trail */
 ()=>[curve(-2,2,t=>[.33*t*(3-t*t),.93-.61*t*t])],
 /* a loop inside a loop, touching at the bottom */
 ()=>[curve(-1.88*PI,1.88*PI,t=>{const k=smooth(.55*PI,1.5*PI,abs(t)),rx=.44+.32*k,ry=.78+.55*k;return[rx*sin(t),.95-ry-ry*cos(t)]},420)],
 /* three waves over the wizard */
 ()=>[spline(both([[-.93,.95],[-.9,.3],[-.84,-.32],[-.65,-.6],[-.5,-.32],[-.42,-.06],[-.29,-.24],[-.38,-.62],[-.26,-.95],[0,-1.1]]))],
 /* bow tie */
 ()=>[[[-.98,.12],[.5,-.86],[-.5,-.86],[.98,.12]]],
 /* a deep bowl with three small loops inside it */
 ()=>[wheel(.64,-.33,4.5,-2.5,2.5)],
 /* lightning down one side, a long arc down the other */
 ()=>{const l=[[-1,.62],[-.42,.46],[-.88,.12],[-.42,-.08],[-.86,-.92],[.36,-.44],...curve(-.95,.5*PI,t=>[.32+.52*sin(t),-.66-.56*cos(t)],60),...bend([.84,-.66],[.86,.35],[.4,1.25])];return[l]},
 /* two curly brackets, one on each side */
 ()=>{const l=[...bend([-.84,-1.3],[-.84,-.86],[-.45,-.72]),...curve(0,PI,t=>[-.45-.4*sin(t),-.27-.45*cos(t)],60),[-.84,.92]];return[l,mirror(l)]},
 /* tall horns with a V between them */
 ()=>[both([...bend([-.95,1.35],[-.22,.1],[-.8,-1.05]),[0,-.42]])],
 /* ---- four more in the same spirit ---- */
 /* heart */
 ()=>[curve(-PI+.62,PI-.62,t=>[.84*sin(t)**3,-.052*(13*cos(t)-5*cos(2*t)-2*cos(3*t)-cos(4*t))-.17],320)],
 /* three long petals that cross each other */
 ()=>[wheel(.68,.27,-1.5,-1.42*PI,1.42*PI)],
 /* a knot with three loops on the outside */
 ()=>[wheel(.66,.3,-4,-.68*PI,.68*PI)],
 /* two strands braided over the wizard's head */
 ()=>{const f=s=>curve(-2.35,2.35,t=>{const r=.8+s*.2*sin(3.35*t+PI/2);return[r*sin(t),-r*cos(t)]});return[f(1),f(-1)]}
];

const DS=.06; /* points along a finished path are this far apart */
function even(l){const o=[l[0]];let left=DS,[x,y]=l[0];for(let i=1;i<l.length;){const[a,b]=l[i],d=hypot(a-x,b-y);if(d<left){left-=d;x=a;y=b;i++;continue}x+=(a-x)/d*left;y+=(b-y)/d*left;left=DS;o.push([x,y])}return o}
function soften(l,w){for(let k=0;k<3;k++){const n=l.length,sx=[0],sy=[0];for(let i=0;i<n;i++){sx.push(sx[i]+l[i][0]);sy.push(sy[i]+l[i][1])}
  l=l.map((_,i)=>{const r=min(w,i,n-1-i),a=i-r,b=i+r+1;return[(sx[b]-sx[a])/(b-a),(sy[b]-sy[a])/(b-a)]})}return l}
/* carry the end of a line off the screen, easing towards straight out */
function leave(l,rim,far){let[x,y]=l[l.length-1],[u,v]=l[l.length-4],h=atan2(y-v,x-u);
 for(let i=0,out=0;i<900&&out<far;i++){let e=atan2(y,x)-h;e=atan2(sin(e),cos(e));h+=clamp(e*.5*DS,-.2*DS,.2*DS);x+=cos(h)*DS;y+=sin(h)*DS;l.push([x,y]);if(hypot(x,y)>rim(atan2(y,x)))out+=DS}return l}

/* Finished paths for this screen size: [{fwd,back}], each {p:[x,y,...], out: distance along at which it leaves the screen} */
export function layPattern(no,rim,flip=false){
 const sx=4.55*clamp(rim(0)/5.3,1,1.4),sy=4.55*clamp((rim(PI/2)+rim(-PI/2))/10.6,1,1.3);
 return PATTERNS[no]().map(l=>{l=even(l.map(([x,y])=>[x*(flip?-sx:sx),y*sy]));l=leave(l,rim,3.6);l=leave(l.reverse(),rim,3.6);l=even(soften(l,10));
  const mk=q=>{let i=q.length-1;while(i>0&&hypot(...q[i])>rim(atan2(q[i][1],q[i][0]))-.15)i--;return{p:q.flat(),out:i*DS}};
  return{fwd:mk([...l].reverse()),back:mk(l)}})}
export {DS};
