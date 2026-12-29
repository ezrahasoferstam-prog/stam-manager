// ניתוח אותיות: כל אות מהצילום מול אות הדוגמה. רץ ב־Worker, כדי שהמסך לא ייתקע
const BODY='בדהרםתחכסט',N=48,GW=150,GH=190,TOP=62; // N = גובה גוף האות ברשת ההשוואה
const mid=a=>{const v=[...a].sort((x,y)=>x-y);return v.length?v[v.length>>1]:0};
// גג האות: השורה הראשונה שרוחבה כמו קולמוס, מתחת לתגים ולצוואר
function rows(m,W,H){const r=[];for(let y=0;y<H;y++){let a=-1,b=-1,n=0;for(let x=0;x<W;x++)if(m[y*W+x]){if(a<0)a=x;b=x;n++}r.push({a,b,n})}return r}
function qOf(r,B,c){let w=0;for(const v of r)w=Math.max(w,v.n);return c==='ל'?w*.55:Math.min(B*.3,w*.7)}
function topOf(r,q){let t=0;while(t<r.length-1&&r[t].n<q)t++;return t}
function maskOf(z,w){let x0=1e9,x1=-1,y0=1e9,y1=-1;for(const a of z.ps){x0=Math.min(x0,a.x0);x1=Math.max(x1,a.x1);y0=Math.min(y0,a.y0);y1=Math.max(y1,a.y1)}const W=x1-x0+1,H=y1-y0+1,m=new Uint8Array(W*H);for(const a of z.ps)for(const c of a.p)m[(((c/w)|0)-y0)*W+c%w-x0]=1;return{m,W,H,x0,y0}}
// מביא אות לרשת אחידה: הגג באותו קו, וגובה הגוף תמיד N
function norm(o,B,c){const r=rows(o.m,o.W,o.H),t=topOf(r,qOf(r,B,c)),s=N/B;let a=1e9,b=-1;for(let y=t;y<Math.min(o.H,t+B*1.15);y++)if(r[y].n){a=Math.min(a,r[y].a);b=Math.max(b,r[y].b)}if(b<0){a=0;b=o.W-1}
  const cx=(a+b+1)/2,g=new Float32Array(GW*GH);for(let v=0;v<GH;v++)for(let u=0;u<GW;u++){let q=0;for(let k=0;k<4;k++){const X=Math.floor(((u+.25+(k&1)*.5)-GW/2)/s+cx),Y=Math.floor(((v+.25+(k>>1)*.5)-TOP)/s+t);if(X>=0&&Y>=0&&X<o.W&&Y<o.H&&o.m[Y*o.W+X])q+=.25}g[v*GW+u]=q}
  return meas(g)}
function meas(g){const m=g.map(v=>v>=.5?1:0),r=rows(m,GW,GH),t=TOP;let a=1e9,b=-1,bot=0,up=t,ink=0;for(let y=0;y<GH;y++)if(r[y].n){ink+=r[y].n;if(y<up)up=y;bot=y;if(y>=t&&y<t+N*1.1){a=Math.min(a,r[y].a);b=Math.max(b,r[y].b)}}
  // נטייה: הזזת מרכז הדיו לאורך טווח שורות
  const lean=(y0,y1)=>{let n=0,sx=0,sy=0,xy=0,yy=0;for(let y=Math.max(0,Math.round(y0));y<Math.min(GH,y1);y++)if(r[y].n){const c=(r[y].a+r[y].b)/2;n++;sx+=c;sy+=y;xy+=c*y;yy+=y*y}const d=n*yy-sy*sy;return n>4&&d?Math.atan((n*xy-sx*sy)/d)*180/Math.PI:null};
  return{g,m,wd:(b-a+1)/N,len:(bot+1-t)/N,up:(t-up)/N,ink:ink/N/N,neck:lean(up+N*.12,t-N*.06),leg:lean(t+N*.42,bot-N*.06)}}
function dice(p,q){let bs=0,bx=0,by=0,sa=0,sb=0;for(let i=0;i<p.length;i++){sa+=p[i];sb+=q[i]}const one=(dx,dy)=>{let c=0;for(let y=Math.max(0,-dy);y<Math.min(GH,GH-dy);y++){const o=y*GW,k=(y+dy)*GW+dx;for(let x=Math.max(0,-dx);x<Math.min(GW,GW-dx);x++)if(q[o+x])c+=Math.min(q[o+x],p[k+x])}return 2*c/(sa+sb)};
  for(let dy=-6;dy<=6;dy+=3)for(let dx=-15;dx<=15;dx+=3){const v=one(dx,dy);if(v>bs){bs=v;bx=dx;by=dy}}for(const dy of[by-1,by,by+1])for(const dx of[bx-1,bx,bx+1]){const v=one(dx,dy);if(v>bs){bs=v;bx=dx;by=dy}}return{v:bs,dx:bx,dy:by}}
function buildRef(R){const o={},hs=[];for(const c in R){const{m,W,H}=R[c],r=rows(m,W,H);let w=0;for(const q of r)w=Math.max(w,q.n);R[c].w=w;if(BODY.includes(c)){const t=topOf(r,w*.6);let b=H-1;while(b>t&&!r[b].n)b--;hs.push(b+1-t)}}const B=mid(hs);for(const c in R){o[c]=norm(R[c],B,c);const q=rows(R[c].m,R[c].W,R[c].H);o[c].tall=(high(q))/B}return o}
// גובה מהגג ועד סוף האות, ביחס לרוחב שלה עצמה. ככה מודדים את גובה הכתב באותה דרך בצילום ובדוגמה
function high(r){let w=0;for(const v of r)w=Math.max(w,v.n);const t=topOf(r,w*.6);let b=r.length-1;while(b>t&&!r[b].n)b--;return b+1-t}
// קריאה חופשית, בלי נוסח: טוב גם לפרשייה וגם לדף אימון
function letters(P){const by={},out=[];P.S.forEach(s=>(by[s.line]??=[]).push(s));for(const k in by){const A=by[k],n=A.length,C=new Float32Array(n+1).fill(1e9),B=[];C[0]=0;for(let i=0;i<n;i++)A[i].k.forEach((z,q)=>{let t=0;for(let u=1;u<27;u++)if(z.c[u]<z.c[t])t=u;const j=i+q+1,c=C[i]+z.c[t]+.4;if(c<C[j]){C[j]=c;B[j]=[i,t,z]}});let j=n;while(j&&B[j]){const[i,t,z]=B[j];out.push({c:LET[t],z,p:z.pr[t]});j=i}}return out}
function look(g,w,h,cls,ref){{const H0=layout(toBin(g,w,h),w,h).H;if(H0>76&&H0<h*.45)[g,w,h]=shrink(g,w,h,66/H0);else if(H0<30&&H0>=12&&w*h<5e6)[g,w,h]=up2(g,w,h)}
  let P=prepare(g,w,h,cls);const cs=columns(P);if(cs.length>1){const c=cs.sort((a,b)=>b.n-a.n)[0],q=P.L.H,x0=Math.max(0,c.x0-q|0),x1=Math.min(P.w,c.x1+q|0),y0=Math.max(0,c.y0-q|0),y1=Math.min(P.h,c.y1+q|0),W=x1-x0,K=y1-y0,o=new Uint8Array(W*K);for(let y=0;y<K;y++)o.set(P.g.subarray((y+y0)*P.w+x0,(y+y0)*P.w+x1),y*W);P=prepare(o,W,K,cls,1)}
  const L=letters(P),ok=L.filter(e=>e.p>.6&&!e.z.part&&e.c!=='·'&&ref[e.c]),hs=[];
  for(const e of ok){e.o=maskOf(e.z,P.w);if(BODY.includes(e.c)){hs.push(high(rows(e.o.m,e.o.W,e.o.H))/ref[e.c].tall)}}
  // גובה הכתב נמדד מהאותיות המלאות. בלעדיהן אי אפשר להשוות
  const B=hs.length>2?mid(hs):P.L.H;const by={};for(const e of ok){const n=norm(e.o,B,e.c),d=dice(n.g,ref[e.c].g);(by[e.c]??=[]).push({n,d})}
  return{by,n:ok.length,all:L.length,B,conf:P.conf}}
function merge(L,ref){const by={};let n=0,all=0;for(const q of L){n+=q.n;all+=q.all;for(const c in q.by)(by[c]??=[]).push(...q.by[c])}return{res:Object.keys(by).map(c=>sum(c,by[c],ref[c])),n,all,small:L.length>0&&Math.min(...L.map(q=>q.B))<34}}
function sum(c,A,R){const mw=mid(A.map(a=>a.n.wd)),ms=mid(A.map(a=>a.d.v)),v=A.filter(a=>a.n.wd<Math.max(mw*1.45,R.wd*1.3)&&a.d.v>ms*.6); // שתי אותיות דבוקות שנקראו כאחת לא נכנסות
  const S=v.length?v:A;S.sort((a,b)=>b.d.v-a.d.v);const med=k=>mid(S.map(a=>a.n[k]).filter(x=>x!=null)),sc=mid(S.map(a=>a.d.v)),nt=[],q=3; // q קולמוסים בגובה האות
  const w=med('wd')/R.wd-1,l=med('len')-R.len,u=med('up')-R.up,k=med('ink')/R.ink-1;
  const wk=w*R.wd*q;if(wk>.25)nt.push([wk/q,`רחבה בכ־${kul(wk)} מהדוגמה. להצר.`]);else if(wk<-.25)nt.push([-wk/q,`צרה בכ־${kul(wk)} מהדוגמה. להרחיב.`]);
  if(Math.abs(l)*q>.4)nt.push([Math.abs(l),`${'קךןףץ'.includes(c)?'הרגל יורדת':'האות'} ${'קךןףץ'.includes(c)?(l>0?'יותר מדי, ב':'פחות מדי, ב'):(l>0?'גבוהה ב':'נמוכה ב')}כ־${kul(l*q)} מהדוגמה.`]);
  if(c==='ל'){if(Math.abs(u)*q>.35)nt.push([Math.abs(u)*.8,`הצוואר ${u>0?'גבוה':'נמוך'} בכ־${kul(u*q)} מהדוגמה.`]);const t=med('neck')-R.neck;if(R.neck!=null&&Math.abs(t)>6)nt.push([Math.abs(t)/60,`הצוואר נוטה ${t>0?'שמאלה':'ימינה'} יותר מהדוגמה, בכ־${Math.round(Math.abs(t))} מעלות.`])}
  else if('שעטנזגץצ'.includes(c)&&Math.abs(u)*q>.4)nt.push([Math.abs(u)*.5,`התגים ${u>0?'גבוהים':'נמוכים'} בכ־${kul(u*q)} מהדוגמה.`]);
  if('וזןךר'.includes(c)){const t=med('leg')-R.leg;if(Math.abs(t)>6)nt.push([Math.abs(t)/60,`הרגל נוטה ${t>0?'ימינה':'שמאלה'} יותר מהדוגמה, בכ־${Math.round(Math.abs(t))} מעלות.`])}
  const kw=k-w*.8;if(kw>.3)nt.push([kw*.5,'הקווים עבים מהדוגמה.']);else if(kw<-.25)nt.push([-kw*.5,'הקווים דקים מהדוגמה.']);
  // אחידות: כמה המופעים דומים זה לזה
  const m=S[S.length>>1];let eq=null;if(S.length>3){const t=S.filter(a=>a!==m).slice(0,12);eq=mid(t.map(a=>dice(a.n.g,m.n.g).v));if(eq<.72)nt.push([.72-eq,'האות משתנה הרבה ממופע למופע.'])}
  nt.sort((a,b)=>b[0]-a[0]);const pk=a=>({v:a.d.v,m:a.n.m,dx:a.d.dx,dy:a.d.dy});return{c,ref:R.m,n:S.length,sc,eq,w,notes:nt.slice(0,3).map(a=>a[1]),best:pk(S[0]),mid:pk(m),low:pk(S[S.length-1])}}
function kul(x){x=Math.abs(x);return x<.38?'שליש קולמוס':x<.6?'חצי קולמוס':x<.88?'שלושת רבעי קולמוס':x<1.25?'קולמוס':x<1.75?'קולמוס וחצי':Math.round(x)+' קולמוסים'}
function loadNet(m){return net({d:1,L:m.map(l=>{const b=atob(l.W),W=new Float32Array(b.length);for(let i=0;i<b.length;i++)W[i]=((b.charCodeAt(i)<<24)>>24)*l.s;return{...l,W}})})}
