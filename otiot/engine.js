// מנוע הבדיקה: תמונה -> שורות -> אותיות -> השוואה לנוסח. ללא תלות בדפדפן.
const LET='אבגדהוזחטיכלמנסעפצקרשתךםןףץ·';
const FW=28,FH=36;
function toBin(g,w,h){ // סף מקומי: עמיד לצל ולתאורה לא אחידה
  let mn=0,n=w*h,hist=new Float64Array(256);for(let i=0;i<n;i++)hist[g[i]]++;
  let sum=0;for(let i=0;i<256;i++)sum+=i*hist[i];let sb=0,wb=0,best=-1,ot=128;
  for(let t=0;t<256;t++){wb+=hist[t];if(!wb)continue;const wf=n-wb;if(!wf)break;sb+=t*hist[t];const d=sb/wb-(sum-sb)/wf,v=wb*wf*d*d;if(v>best){best=v;ot=t}}
  let ink=0,pap=0,ni=0;for(let i=0;i<256;i++)if(i<=ot){ink+=i*hist[i];ni+=hist[i]}else pap+=i*hist[i];
  ink/=ni||1;pap/=(n-ni)||1;
  const I=new Float64Array((w+1)*(h+1));
  for(let y=0;y<h;y++){let s=0;for(let x=0;x<w;x++){s+=g[y*w+x];I[(y+1)*(w+1)+x+1]=I[y*(w+1)+x+1]+s}}
  const r=Math.max(12,Math.round(Math.min(w,h)/10)),b=new Uint8Array(n),con=(pap-ink);
  for(let y=0;y<h;y++){const y0=Math.max(0,y-r),y1=Math.min(h,y+r+1);for(let x=0;x<w;x++){const x0=Math.max(0,x-r),x1=Math.min(w,x+r+1);
    const m=(I[y1*(w+1)+x1]-I[y0*(w+1)+x1]-I[y1*(w+1)+x0]+I[y0*(w+1)+x0])/((y1-y0)*(x1-x0));
    // רקע משוער: הממוצע המקומי, שמושפע מכרבע דיו
    b[y*w+x]=g[y*w+x]<Math.min(m+con*.02,pap-con*.2)-con*.16?1:0}}
  return b}
function rot90(a,w,h,k){k=((k%4)+4)%4;if(!k)return[a,w,h];const W=k%2?h:w,H=k%2?w:h,o=new a.constructor(a.length);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=a[y*w+x];if(!v)continue;let X,Y;if(k==1){X=h-1-y;Y=x}else if(k==2){X=w-1-x;Y=h-1-y}else{X=y;Y=w-1-x}o[Y*W+X]=v}return[o,W,H]}
function skew(b,w,h){const pts=[];const st=Math.max(1,Math.floor(w*h/4e6));for(let i=0;i<b.length;i+=st)if(b[i])pts.push(i%w,(i/w)|0);
  let best=-1,ba=0;const f=a=>{const t=Math.tan(a),p=new Float64Array(2*h+w);const o=(w*Math.abs(t))|0;for(let i=0;i<pts.length;i+=2)p[(pts[i+1]+o+(pts[i]-w/2)*t)|0]++;let s=0;for(let i=1;i<p.length;i++){const d=p[i]-p[i-1];s+=d*d}return s};
  for(let a=-6;a<=6;a+=.25){const s=f(a*Math.PI/180);if(s>best){best=s;ba=a}}
  const c=ba;for(let a=c-.25;a<=c+.25;a+=.05){const s=f(a*Math.PI/180);if(s>best){best=s;ba=a}}return ba}
function shear(g,w,h,a,bg){const t=Math.tan(a*Math.PI/180);if(Math.abs(t)*w<.8)return g;const o=new Uint8Array(w*h).fill(bg);for(let x=0;x<w;x++){const d=-(x-w/2)*t;for(let y=0;y<h;y++){const s=y+d,i=Math.floor(s),q=s-i;if(i>=0&&i+1<h)o[y*w+x]=g[i*w+x]*(1-q)+g[(i+1)*w+x]*q}}return o}
function ccs(b,w,h){const lab=new Int32Array(w*h),out=[],st=[];for(let i=0;i<b.length;i++)if(b[i]&&!lab[i]){const id=out.length+1,p=[];lab[i]=id;st.push(i);let x0=w,x1=0,y0=h,y1=0;
  while(st.length){const c=st.pop();p.push(c);const x=c%w,y=(c/w)|0;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const X=x+dx,Y=y+dy;if(X>=0&&Y>=0&&X<w&&Y<h){const k=Y*w+X;if(b[k]&&!lab[k]){lab[k]=id;st.push(k)}}}}
  out.push({p,x0,x1,y0,y1})}return out}
// כמה כהה כל פיקסל ביחס לקלף שסביבו (0-255). מבדיל בין דיו ממש לטשטוש של הצילום.
function tone(g,b,w,h){const W=w+1,I=new Float64Array(W*(h+1)),N=new Float64Array(W*(h+1));let ik=[],q=0;for(let y=0;y<h;y++){let s=0,n=0;for(let x=0;x<w;x++){const i=y*w+x;if(!b[i]){s+=g[i];n++}else if(++q%7===0)ik.push(g[i]);const k=(y+1)*W+x+1;I[k]=I[k-W]+s;N[k]=N[k-W]+n}}
  ik.sort((a,c)=>a-c);const ink=ik[(ik.length*.4)|0]||0,r=Math.max(10,Math.round(Math.min(w,h)/14)),d=new Uint8Array(w*h);
  for(let y=0;y<h;y++){const y0=Math.max(0,y-r),y1=Math.min(h,y+r+1);for(let x=0;x<w;x++){const x0=Math.max(0,x-r),x1=Math.min(w,x+r+1),S=I[y1*W+x1]-I[y0*W+x1]-I[y1*W+x0]+I[y0*W+x0],M=N[y1*W+x1]-N[y0*W+x1]-N[y1*W+x0]+N[y0*W+x0],p=M?S/M:255;d[y*w+x]=Math.max(0,Math.min(255,255*(p-g[y*w+x])/Math.max(20,p-ink)))}}return d}
const med=a=>{if(!a.length)return 0;a=[...a].sort((x,y)=>x-y);return a[a.length>>1]};
function box(p,w){let x0=1e9,x1=-1,y0=1e9,y1=-1;for(const c of p){const x=c%w,y=(c/w)|0;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}return{p,x0,x1,y0,y1}}
function layout(b,w,h,Hf){ // -> {H, lines:[{atoms}], cross}
  let C=ccs(b,w,h);const big=C.filter(c=>c.p.length>12&&c.y1-c.y0>4);
  let H;{const v=big.filter(c=>c.y1-c.y0<h*.5&&c.x1-c.x0<w*.5).map(c=>[c.y1-c.y0+1,c.p.length]).sort((a,b)=>a[0]-b[0]);let t=v.reduce((q,x)=>q+x[1],0)/2;H=10;for(const[k,p]of v){t-=p;if(t<=0){H=k;break}}} // לפי כמות הדיו, כדי שתגים מנותקים לא יטעו
  if(Hf)H=Hf;else H=med(big.filter(c=>{const k=c.y1-c.y0+1;return k>H*.6&&k<H*1.6}).map(c=>c.y1-c.y0+1))||H;
  // שורות לפי צפיפות דיו
  const pr=new Float64Array(h);for(const c of C)if(c.y1-c.y0<H*3.5&&c.p.length>H*H*.04)for(const p of c.p)pr[(p/w)|0]++;
  const sg=Math.max(1,H*.3),sm=new Float64Array(h),R=Math.ceil(sg*3);for(let y=0;y<h;y++){let s=0;for(let d=-R;d<=R;d++)if(y+d>=0&&y+d<h)s+=pr[y+d]*Math.exp(-d*d/2/sg/sg);sm[y]=s}
  let pk=[];for(let y=0;y<h;y++){const a=sm[y];if(a>(sm[y-1]??0)&&a>=(sm[y+1]??0))pk.push(y)}
  const mx=Math.max(...pk.map(y=>sm[y]),1);pk=pk.filter(y=>sm[y]>mx*.04);
  let ch=true;while(ch){ch=false;for(let i=1;i<pk.length;i++)if(pk[i]-pk[i-1]<H*1.05){pk.splice(sm[pk[i]]<sm[pk[i-1]]?i:i-1,1);ch=true;break}}
  const lines=pk.map(y=>({y,atoms:[]}));if(!lines.length)return{H,lines,cross:[]};
  // קלף מתעגל: עוקבים אחרי כל שורה מהאמצע לצדדים, ומודדים כמה היא עולה או יורדת בכל מקום
  const BS=Math.max(8,Math.round(H*3)),nb=Math.max(1,Math.ceil(w/BS)),off=pk.map(()=>new Float32Array(nb));
  if(nb>4&&pk.length>1){const pb=Array.from({length:nb},()=>new Float64Array(h)),ink=new Float64Array(nb);for(const c of C)if(c.y1-c.y0<H*3.5&&c.p.length>H*H*.04)for(const p of c.p){const q=Math.min(nb-1,(p%w)/BS|0);pb[q][(p/w)|0]++;ink[q]++}
    const G=[];for(let q=0;q<nb;q++){const o=new Float64Array(h);for(let y=0;y<h;y++){let t=0;for(let d=-R;d<=R;d++)if(y+d>=0&&y+d<h){const e=Math.exp(-d*d/2/sg/sg);for(let z=-1;z<2;z++)if(pb[q+z])t+=pb[q+z][y+d]*e*(z?.6:1)}o[y]=t}G.push(o)}
    const gm=med(ink.filter(v=>v>0));let c0=0;for(let q=0;q<nb;q++)if(Math.abs(q-nb/2)<Math.abs(c0-nb/2))c0=q;
    // נקודת המוצא: רצועת האמצע, שם מיישרים את השיאים הכלליים
    const step=(q,prev)=>{const cur=pk.map((y,k)=>{const y0=y+prev[k];let b=-1,bv=0;const r=H*.42;for(let v=Math.max(1,Math.round(y0-r));v<=Math.min(h-2,y0+r);v++)if(G[q][v]>bv&&G[q][v]>=G[q][v-1]&&G[q][v]>=G[q][v+1]){bv=G[q][v];b=v}return b>=0&&bv>H*H*.35?b-y0:null});
      return pk.map((_,k)=>{const n=[];for(let z=-2;z<=2;z++)if(cur[k+z]!=null)n.push(cur[k+z]);const m=n.length?med(n):0;return prev[k]+(cur[k]!=null&&Math.abs(cur[k]-m)<H*.25?cur[k]*.8+m*.2:m)})};
    let z0=step(c0,new Float32Array(pk.length));z0.forEach((v,k)=>off[k][c0]=v);let pv=z0;for(let q=c0+1;q<nb;q++){pv=step(q,pv);pv.forEach((v,k)=>off[k][q]=v)}pv=z0;for(let q=c0-1;q>=0;q--){pv=step(q,pv);pv.forEach((v,k)=>off[k][q]=v)}}
  const oa=(k,x)=>{const f=Math.max(0,Math.min(nb-1,x/BS-.5)),i=f|0,j=Math.min(nb-1,i+1);return off[k][i]+(off[k][j]-off[k][i])*(f-i)};
  const near=(y,x)=>{let k=0,b=1e9;for(let i=0;i<pk.length;i++){const e=Math.abs(pk[i]+oa(i,x)-y);if(e<b){b=e;k=i}}return k};
  const cross=[];let id=0;const add=(k,o,cc)=>{o.cc=cc;lines[k].atoms.push(o)};
  for(const c of C){if(c.p.length<Math.max(2,H*H*.006))continue;const cc=++id,hh=c.y1-c.y0+1;
    if(c.x1-c.x0>H*25||hh>H*8)continue;
    const by={};const nc={};for(const p of c.p){const yy=(p/w)|0,k=nc[yy]??=near(yy,(c.x0+c.x1)/2);(by[k]??=[]).push(p)}
    const ks=Object.keys(by).filter(k=>by[k].length>H*H*.22);
    if(ks.length>1&&hh>H*1.7){for(const k of ks){const o=box(by[k],w);add(+k,o,cc)}const o=box(c.p,w);cross.push({x0:o.x0,x1:o.x1,y0:o.y0,y1:o.y1});}
    else{let k=ks[0],m=-1;for(const q in by)if(by[q].length>m){m=by[q].length;k=q}add(+k,c,cc)}}
  for(const L of lines){
    // גג השורה: חציון מקומי של ראשי האותיות
    const bod=L.atoms.filter(a=>{const k=a.y1-a.y0+1;return k>H*.55&&k<H*1.45&&a.x1-a.x0<H*4});
    const li=lines.indexOf(L),of=x=>oa(li,x),yo=a=>a.y0-of((a.x0+a.x1)/2),m0=med(bod.map(yo));
    L.roof=x=>{const c=a=>(a.x0+a.x1)/2,g=bod.filter(a=>Math.abs(yo(a)-m0)<H*1.2),z=g.filter(a=>Math.abs(c(a)-x)<H*7);if(z.length>3)return med(z.map(yo))+of(x);const q=g.filter(a=>Math.abs(c(a)-x)<H*9).sort((p,q)=>Math.abs(c(p)-x)-Math.abs(c(q)-x)).slice(0,3);return(q.length>1?med(q.map(yo)):m0)+of(x)};
    // סיפוח שברים קטנים (תגים, קוצים)
    let A=L.atoms.sort((p,q)=>q.p.length-p.p.length),keep=[];
    for(const a of A){if(a.p.length<H*H*.09){let bk=null,bo=.55;for(const k of keep){const ov=(Math.min(a.x1,k.x1)-Math.max(a.x0,k.x0)+1)/(a.x1-a.x0+1);if(ov>bo){bo=ov;bk=k}}
        if(bk){const o=box(bk.p.concat(a.p),w);(bk.bits??=[]).push(a.p.length);Object.assign(bk,{p:o.p,x0:o.x0,x1:o.x1,y0:o.y0,y1:o.y1});continue}
        if(a.p.length<H*H*.025)continue}
      keep.push(a)}
    // חיתוכים אפשריים במקום שהדיו דק
    const out=[];for(const a of keep){const W=a.x1-a.x0+1;if(W<H*.75){out.push(a);continue}
      const col=new Float64Array(W);for(const p of a.p)col[p%w-a.x0]++;
      const cs=[];for(let x=Math.round(H*.18);x<W-H*.18;x++){if(col[x]>H*.55)continue;let ok=true;const r=Math.max(1,Math.round(H*.13));for(let d=-r;d<=r;d++)if(col[x+d]<col[x]||(d<0&&col[x+d]===col[x]&&x+d>=0&&cs.includes(x+d)))ok=false;if(ok&&(!cs.length||x-cs[cs.length-1]>H*.2))cs.push(x)}
      // אות משוכה: באמצע גג ארוך וישר אין מקום חיתוך
      if(W>H*2){const k=Math.round(H*.45);cs.splice(0,cs.length,...cs.filter(x=>{let m=0;for(let d=-k;d<=k;d++)m=Math.max(m,col[x+d]||0);return m>col[x]*1.45+H*.04}))}
      if(!cs.length){out.push(a);continue}
      const parts=Array.from({length:cs.length+1},()=>[]);for(const p of a.p){const x=p%w-a.x0;let k=0;while(k<cs.length&&x>cs[k])k++;parts[k].push(p)}
      parts.forEach((q,k)=>{if(q.length){const o=box(q,w);o.cc=a.cc;o.part=1;out.push(o)}})}
    L.atoms=out.sort((a,c)=>(c.x0+c.x1)-(a.x0+a.x1));}
  return{H,lines:lines.filter(L=>L.atoms.length),cross}}
function feat(ps,w,H,roof){ // תמונת אות מנורמלת לפי גובה הכתב
  let x0=1e9,x1=-1;for(const a of ps){x0=Math.min(x0,a.x0);x1=Math.max(x1,a.x1)}
  const s=16/H,W=(x1-x0+1),sx=Math.min(s,(FW-2)/W),cx=(x0+x1+1)/2,f=new Float32Array(FW*FH+2),q=Math.max(1,Math.ceil(s*1.01));
  const y0=roof-H*.6;for(const a of ps)for(const c of a.p){const u0=((c%w)-cx)*sx+FW/2,v0=(((c/w)|0)-y0)*s,u1=u0+sx,v1=v0+s;
    for(let v=Math.max(0,Math.floor(v0));v<Math.min(FH,v1);v++)for(let u=Math.max(0,Math.floor(u0));u<Math.min(FW,u1);u++)f[v*FW+u]+=Math.max(0,Math.min(u+1,u1)-Math.max(u,u0))*Math.max(0,Math.min(v+1,v1)-Math.max(v,v0))}
  for(let i=0;i<FW*FH;i++)f[i]=Math.min(1,f[i]);f[FW*FH]=Math.min(3,W/H);f[FW*FH+1]=ps.length>1?.5:0;f[FW*FH+1]=0;return f}
function net(M){const{d,L}=M;return f=>{let a=f;for(let k=0;k<L.length;k++){const{W,B,n,m}=L[k],o=new Float32Array(m);for(let i=0;i<n;i++){const v=a[i];if(v)for(let j=0;j<m;j++)o[j]+=v*W[i*m+j]}for(let j=0;j<m;j++){o[j]+=B[j];if(k<L.length-1&&o[j]<0)o[j]=0}a=o}
  let mx=-1e9;for(const v of a)mx=Math.max(mx,v);let s=0;for(let j=0;j<a.length;j++)s+=a[j]=Math.exp(a[j]-mx);for(let j=0;j<a.length;j++)a[j]/=s;return a}}
const SP=6;
function spans(lay,w,cls){const S=[];lay.lines.forEach((L,li)=>{const A=L.atoms;A.forEach((a,i)=>{const o={line:li,k:[]};let x0=a.x0,x1=a.x1;for(let n=1;n<=SP&&i+n<=A.length;n++){const ps=A.slice(i,i+n);x0=Math.min(x0,A[i+n-1].x0);x1=Math.max(x1,A[i+n-1].x1);if(n>1&&x1-x0>lay.H*(ps.every(p=>p.cc===ps[0].cc)?14:3.2))break;
      if(n>1){const p=A[i+n-2],q=A[i+n-1];if(p.x0-q.x1>lay.H*.3)break}
      o.k.push({ps,x0,x1,pr:cls?cls(feat(ps,w,lay.H,L.roof((x0+x1)/2))):null})}
    o.area=a.p.length;S.push(o)})});return S}

// מחיר כל קטע מול כל אות, מחושב פעם אחת
function price(S,L){const cnt={};L.lines.forEach((l,li)=>l.atoms.forEach(a=>{const k=a.cc+'_'+li;cnt[k]=(cnt[k]||0)+1}));
  for(const s of S)for(const z of s.k){const c={};z.ps.forEach(a=>{const k=a.cc+'_'+s.line;c[k]=(c[k]||0)+1});const ks=Object.keys(c);
    z.part=ks.filter(k=>c[k]<cnt[k]).length;z.nc=ks.length;z.c=new Float32Array(27);
    for(let q=0;q<27;q++){const two=q===4||q===18;z.c[q]=Math.min(8,-Math.log(z.pr[q]+1e-5))+z.part*1.5+(two?(z.nc>2?1:0):(z.nc-1)*.8)}}}
// התאמה לנוסח: התאמה / חסר / יתיר. קצוות הנוסח חופשיים, כי צילום יכול לכסות רק חלק מהפרשייה.
function align(S,txt,H){const D=7,De=2.2,X=6,Xe=2.5,n=S.length,m=txt.length,W=m+1,INF=1e9,tq=Uint8Array.from(txt,c=>LET.indexOf(c));
  const M=[0,1,2].map(()=>new Float32Array((n+1)*W).fill(INF)),B=[0,1,2].map(()=>new Uint8Array((n+1)*W)),M0=M[0],M1=M[1],M2=M[2];
  for(let j=0;j<=m;j++){M0[j]=Math.min(6,j*2.5);B[0][j]=99}
  for(let i=0;i<=n;i++){const s=S[i-1],sm=i?Math.min(1,s.area/(H*H*.2)):0,s2=S[i];for(let j=0;j<=m;j++){const c=i*W+j;
    if(j&&i){const p=c-1,a=Math.min(M0[p],M2[p])+D,b=M1[p]+De;if(a<=b){M1[c]=a;B[1][c]=M0[p]<=M2[p]?0:2}else{M1[c]=b;B[1][c]=1}}
    if(i){const p=c-W,a=Math.min(M0[p],M1[p])+X*sm+.3,b=M2[p]+Xe*sm+.3;if(a<=b){M2[c]=a;B[2][c]=M0[p]<=M1[p]?0:1}else{M2[c]=b;B[2][c]=2}}
    if(j<m&&i<n){let k0=0,v=M0[c];if(M1[c]<v){v=M1[c];k0=1}if(M2[c]<v){v=M2[c];k0=2}if(v<INF){const q=tq[j];for(let r=0;r<s2.k.length;r++){const t=(i+r+1)*W+j+1,u=v+s2.k[r].c[q];if(u<M0[t]){M0[t]=u;B[0][t]=k0*10+r+1}}}}}}
  let j=0,k=0,bv=INF;for(let q=0;q<=m;q++)for(let r=0;r<3;r+=2)if(M[r][n*W+q]+Math.min(6,(m-q)*2.5)<bv){bv=M[r][n*W+q]+Math.min(6,(m-q)*2.5);j=q;k=r}
  let i=n;const end=j,out=[];while(i>0){const b=B[k][i*W+j];if(k===0){const q=b%10;i-=q;j--;out.push({t:'m',i,n:q,j});k=(b/10)|0}else if(k===1){j--;out.push({t:'d',i,j});k=b}else{i--;out.push({t:'x',i,j});k=b}}
  return{ops:out.reverse(),cost:bv,from:j,to:end}}
// קירוב: מרחק בין שתי קבוצות פיקסלים, אופקי או אלכסוני קטן
function gap(A,B,w,H){const L=new Map();for(const a of A)for(const c of a.p){const y=(c/w)|0,x=c%w;if(!L.has(y)||L.get(y)>x)L.set(y,x)} // קצה שמאל של הימנית
  let g=1e9,gx=0,gy=0;const R=Math.ceil(H*.12);for(const b of B)for(const c of b.p){const y=(c/w)|0,x=c%w;for(let d=-R;d<=R;d++){const v=L.get(y+d);if(v===undefined)continue;const q=Math.hypot(Math.max(0,v-x-1),Math.max(0,Math.abs(d)-1));if(q<g){g=q;gx=(v+x)/2;gy=y+d/2}}}return{g,x:gx,y:gy}}
function strong(ps,d,t){return ps.map(a=>({...a,p:a.p.filter(c=>d[c]>t)})).filter(a=>a.p.length)}
function shape(ps,w){if(!ps.length)return{x0:0,x1:0,y0:0,y1:0,parts:[],holes:[],ink:0}; // חורים ורכיבים נפרדים באות
  let x0=1e9,x1=-1,y0=1e9,y1=-1;for(const a of ps){x0=Math.min(x0,a.x0);x1=Math.max(x1,a.x1);y0=Math.min(y0,a.y0);y1=Math.max(y1,a.y1)}
  const W=x1-x0+3,Hh=y1-y0+3,b=new Uint8Array(W*Hh);let ink=0;for(const a of ps)for(const c of a.p){b[(((c/w)|0)-y0+1)*W+c%w-x0+1]=1;ink++}
  const inv=b.map(v=>1-v),seen=new Uint8Array(W*Hh),holes=[];for(let i=0;i<inv.length;i++)if(inv[i]&&!seen[i]){const st=[i];seen[i]=1;let n=0,sx=0,sy=0,out=false;const px=[];while(st.length){const c=st.pop(),x=c%W,y=(c/W)|0;n++;px.push([x+x0-1,y+y0-1]);sx+=x;sy+=y;if(!x||!y||x===W-1||y===Hh-1)out=true;
    for(const[d,e]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+d,Y=y+e;if(X>=0&&Y>=0&&X<W&&Y<Hh){const k=Y*W+X;if(inv[k]&&!seen[k]){seen[k]=1;st.push(k)}}}}if(!out)holes.push({n,x:sx/n+x0-1,y:sy/n+y0-1,px})}
  return{x0,x1,y0,y1,ink,holes,parts:ccs(b,W,Hh).map(c=>({n:c.p.length,x:(c.x0+c.x1)/2+x0-1,y:(c.y0+c.y1)/2+y0-1,pts:c.p.map(q=>[q%W+x0-1,((q/W)|0)+y0-1])}))}}
const HEAD='שעטנזגץצ';
// מדידות צורה לכל אות, ביחס לגובה הכתב H
function geo(e,P,rf){const{d,w,h}=P,H=P.L.H,Q=H/3,W=e.x1-e.x0+1,K=e.y1-e.y0+1,m=new Uint8Array(W*K),g={};for(const a of e.z.ps)for(const c of a.p){const y=((c/w)|0)-e.y0,x=c%w-e.x0;if(y>=0&&y<K&&x>=0&&x<W)m[y*W+x]=1}
  const row=y=>{y-=e.y0;let a=-1,b=-1,n=0;if(y>=0&&y<K)for(let x=0;x<W;x++)if(m[y*W+x]){if(a<0)a=x;b=x;n++}return{a,b,n}};
  const lvl=q=>{const v=q.filter(v=>v>=0).sort((a,b)=>a-b);return v.length?v[Math.floor(v.length*.5)]:-1};
  // גג: השורה הראשונה שרוחבה כרוחב קולמוס לפחות, סמוך לקו הגג
  let t=Math.round(rf-Q),mx=0;for(let y=t;y<rf+Q*1.2;y++)mx=Math.max(mx,row(y).n);mx=Math.min(Q*.8,mx*.7);while(t<e.y1&&row(t).n<mx)t++;g.t=t;
  g.len=(e.y1+1-t)/H;const bd=[];for(let y=Math.round(t+Q*.3);y<t+Q*.9;y++)bd.push(row(y));g.wd=bd.length?Math.max(...bd.map(r=>r.b-r.a+1))/H:0;
  // עיגול פינה: כמה חסר בריבוע הפינה הימנית
  const corner=(y0,y1,dir)=>{const s=Math.max(3,Math.round(H*.3));let R=-1;const near=[];for(let q=0;q<s;q++){const r=row(dir>0?y0+q:y1-q);near.push(r.b)}const o=[...near].sort((a,b)=>b-a);R=o[Math.floor(s*.25)];let mis=0;near.forEach((b,q)=>mis+=Math.max(0,R-Math.max(b,R-s)));return mis/s/s};
  g.tr=corner(t,0,1);let bt=e.y1;while(bt>t&&row(bt).n<Math.min(Q*.9,mx*1.1))bt--;g.b=bt;g.bt=(bt+1-t)/H;g.br=corner(0,bt,-1);
  // רגל ימין מול רגל שמאל
  {let R=t,L=t;const mid=e.x0+W*.55;for(const a of e.z.ps)for(const c of a.p){const y=(c/w)|0,x=c%w;if(x>mid){if(y>R)R=y}else if(y>L)L=y}g.dl=(R-L)/H}
  // צוואר הקישור: הכהות הגבוהה ביותר שבה שני החלקים עדיין מחוברים
  const X0=Math.max(0,e.x0-1),Y0=Math.max(0,e.y0-1),BW=Math.min(w-1,e.x1+1)-X0+1,BH=Math.min(h-1,e.y1+1)-Y0+1;const own=new Set();for(const a of e.z.ps)for(const c of a.p)own.add(c);
  const comps=T=>{const v=new Uint8Array(BW*BH),out=[];for(let i=0;i<BW*BH;i++){if(v[i])continue;const c=(Y0+(i/BW|0))*w+X0+i%BW;if(d[c]<T)continue;let n=0,o=0;const st=[i],px=[];v[i]=1;while(st.length){const k=st.pop(),x=k%BW,y=k/BW|0;px.push(k);n++;if(own.has((Y0+y)*w+X0+x))o++;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const X=x+a,Y=y+b;if(X>=0&&Y>=0&&X<BW&&Y<BH&&!v[Y*BW+X]&&d[(Y0+Y)*w+X0+X]>=T){v[Y*BW+X]=1;st.push(Y*BW+X)}}}out.push({n,o,px})}return out};
  g.lk=0;const two='הק'.includes(e.c);for(const T of[25,40,60,80,100,120,140,160,180,200,220]){const all=comps(T);
    if(two){const m=all.reduce((p,q)=>!p||q.o>p.o?q:p,null),lx=e.x0+W*.55-X0,ly=t+Q*1.25-Y0;if(all.some(q=>q!==m&&q.px.filter(k=>k%BW<lx&&(k/BW|0)>ly).length>Q*Q*.05)){break}}
    else if(all.filter(q=>q.o>Q*Q*.3).length>1)break;g.lk=T}
  // חללים סגורים וכתמים זרים בתוך האות
  g.sp=0;const all=comps(120).sort((a,b)=>b.n-a.n);for(const q of all.slice(1)){if(q.n<Math.max(4,Q*Q*.012))continue;let x=0,y=0;for(const k of q.px){x+=k%BW;y+=k/BW|0}x=X0+x/q.n;y=Y0+y/q.n;const edge=q.px.some(k=>k%BW===0||k%BW===BW-1||(k/BW|0)===BH-1);if(edge||y<t+Q*1.1)continue;if(q.n>g.sp){g.sp=q.n;g.sx=x;g.sy=y}}g.sp/=Q*Q;
  // סגירות: האם אור מבפנים יוצא החוצה
  g.op=T=>{const v=new Uint8Array(BW*BH),st=[];const pu=(x,y)=>{if(x>=0&&y>=0&&x<BW&&y<BH&&!v[y*BW+x]&&d[(Y0+y)*w+X0+x]<T){v[y*BW+x]=1;st.push(y*BW+x)}};for(let x=0;x<BW;x++){pu(x,0);pu(x,BH-1)}for(let y=0;y<BH;y++){pu(0,y);pu(BW-1,y)}while(st.length){const k=st.pop(),x=k%BW,y=k/BW|0;pu(x+1,y);pu(x-1,y);pu(x,y+1);pu(x,y-1)}let n=0;for(let i=0;i<BW*BH;i++)if(!v[i]&&d[(Y0+(i/BW|0))*w+X0+i%BW]<T)n++;return n/Q/Q};
  g.h0=g.op(35);g.h1=g.op(60);g.h2=g.op(110);g.h3=g.op(160);delete g.op;{let n=0,k=0;for(let y=Math.round(t+Q*1.15);y<bt-Q*1.05;y++)for(let x=Math.round(e.x0+W*.35);x<e.x0+W*.62;x++){k++;if(d[y*w+x]<60)n++}g.li=k?n/k:0}return g}
// כמה דיו יש במעבר הצר בין שתי אותיות: 0 = קלף נקי, 255 = דיו מלא. אף פעם לא מוותרים על מקום גבולי, רק מדרגים
function bridge(a,b,P){const{d,w,h}=P,H=P.L.H,x0=Math.max(0,Math.min(a.x0,b.x0)-1),x1=Math.min(w-1,Math.max(a.x1,b.x1)+1),y0=Math.max(0,Math.min(a.y0,b.y0)-1),y1=Math.min(h-1,Math.max(a.y1,b.y1)+1),W=x1-x0+1,K=y1-y0+1,own=new Uint8Array(W*K);
  for(const[e,v]of[[a,1],[b,2]])for(const p of e.z.ps)for(const c of p.p){const X=c%w-x0,Y=((c/w)|0)-y0;if(X>=0&&Y>=0&&X<W&&Y<K)own[Y*W+X]=v}
  const bk=Array.from({length:256},()=>[]),lev=new Int16Array(W*K).fill(-1),from=new Int32Array(W*K).fill(-1);for(let i=0;i<W*K;i++)if(own[i]===1){lev[i]=255;bk[255].push(i)}
  for(let T=255;T>0;T--){const q=bk[T];while(q.length){const i=q.pop();if(lev[i]!==T)continue;if(own[i]===2){let k=i,m=i,mv=256;while(k>=0&&own[k]!==1){const v=d[(y0+(k/W|0))*w+x0+k%W];if(own[k]===0&&v<mv){mv=v;m=k}k=from[k]}return{v:mv>255?255:T,x:x0+m%W,y:y0+(m/W|0)}}
    const x=i%W,y=i/W|0;for(let p=-1;p<2;p++)for(let r=-1;r<2;r++){const X=x+p,Y=y+r;if(X<0||Y<0||X>=W||Y>=K)continue;const j=Y*W+X,n=own[j]?T:Math.min(T,d[(y0+Y)*w+x0+X]);if(n>lev[j]){lev[j]=n;from[j]=i;bk[n].push(j)}}}}return{v:0,x:0,y:0}}
const W0=e=>e.x1-e.x0;
function analyse(P,txtSp,opt={}){ // P={S,L,w}; txtSp עם רווחים
  const{S,L,w,h,d}=P,H=L.H,DK=175,lowres=H<28,txt=txtSp.replace(/ /g,''),brk=new Set();{let n=0;for(const c of txtSp)if(c===' ')brk.add(n);else n++}
  const A=align(S,txt,H),lets=[],F=[],used=new Set();const add=(o)=>F.push(o);
  A.ops.forEach((o,oi)=>{if(o.t==='m'){const s=S[o.i],z=s.k[o.n-1],q=LET.indexOf(txt[o.j]),g=shape(z.ps,w);let alt=0;for(let k=0;k<27;k++)if(k!==q&&z.pr[k]>(z.pr[alt===q?-1:alt]??0))alt=k;if(alt===q)alt=q?0:1;
      const e={j:o.j,c:txt[o.j],line:s.line,z,...g,p:z.pr[q],alt:LET[alt],pa:z.pr[alt],notes:[]};lets.push(e)}});
  const by={};lets.forEach(e=>(by[e.c]??=[]).push(e));const yud=med((by['י']||[]).map(e=>e.x1-e.x0+1))||H*.45,at={};lets.forEach(e=>at[e.j]=e);
  const note=(e,k,t,sev,x,y)=>{e.notes.push({k,t,sev,x,y})};
  // חסר ויתיר
  let run=null;for(const o of A.ops){if(o.t==='d'){if(run&&run.to===o.j)run.to++;else{run={k:'d',from:o.j,to:o.j+1};add(run)}}else if(o.t==='x'){const s=S[o.i];const a=s.k[0].ps[0];if(run&&run.k==='x'&&run.li===s.line&&run.last===o.i){run.last++;run.ccs.push(a.cc);run.area+=s.area;run.x0=Math.min(run.x0,a.x0);run.x1=Math.max(run.x1,a.x1);run.y0=Math.min(run.y0,a.y0);run.y1=Math.max(run.y1,a.y1)}else{run={k:'x',pl:1-s.k[0].pr[27],ccs:[a.cc],at:o.j,li:s.line,last:o.i+1,area:s.area,x0:a.x0,x1:a.x1,y0:a.y0,y1:a.y1};F.push(run)}}else run=null}
  // דיו שלא נקרא לפני האות הראשונה או אחרי האחרונה, באותה שורה: סימן שהאות שם אבל מטושטשת
  const xa=(ops,li)=>ops.reduce((a,o)=>a+(o.t==='x'&&S[o.i].line===li?S[o.i].area:0),0),fi=A.ops.findIndex(o=>o.t==='m'),la=A.ops.findLastIndex(o=>o.t==='m'),inkBefore=fi>=0&&xa(A.ops.slice(0,fi),S[A.ops[fi].i].line)>H*H*.25,inkAfter=la>=0&&xa(A.ops.slice(la+1),S[A.ops[la].i].line)>H*H*.25;
  let miss=F.filter(f=>f.k==='d').map(f=>{const a=at[f.from-1],b=at[f.to];return{...f,word:brk.has(f.from)&&brk.has(f.to),near:a||b,prev:a,next:b}});
  // דיו מחוץ לפרשייה עצמה (פרשייה שכנה, השולחן) אינו יתיר
  const reg={};lets.forEach(e=>{const q=reg[e.line]??={a:1e9,b:-1,n:0};q.a=Math.min(q.a,e.x0);q.b=Math.max(q.b,e.x1);q.n++});const tr=Object.keys(reg).filter(k=>reg[k].n>2).map(Number),X0=Math.min(...tr.map(k=>reg[k].a)),X1=Math.max(...tr.map(k=>reg[k].b));
  const inside=f=>{const q=reg[f.li];if(f.x0>X1+H*.8||f.x1<X0-H*.8)return false;return q&&q.n>2?true:f.li>Math.min(...tr)&&f.li<Math.max(...tr)};
  const extra=F.filter(f=>f.k==='x'&&(f.area>H*H*.1||f.area>H*H*.045&&f.pl>.6&&f.y1-f.y0>H*.3)&&inside(f)&&!(A.from>0&&f.at<=A.from&&inkBefore)&&!(A.to<txt.length&&f.at>=A.to&&inkAfter)).map(f=>{const prev=at[f.at-1],next=at[f.at],cs=new Set([prev,next].filter(Boolean).flatMap(q=>q.z.ps.map(p=>p.cc)));return{...f,prev,next,weak:f.area<=H*H*.1||f.area<H*H*.35&&f.ccs.every(c=>cs.has(c))}});
  // האם שני חלקים מתחברים בדיו בהיר יותר (קו דק שהצילום טשטש)
  const joined=e=>{const W=e.x1-e.x0+3,K=e.y1-e.y0+3,m=new Uint8Array(W*K);for(let y=e.y0-1;y<=e.y1+1;y++)for(let x=e.x0-1;x<=e.x1+1;x++)if(x>=0&&y>=0&&x<w&&y<h&&d[y*w+x]>60)m[(y-e.y0+1)*W+x-e.x0+1]=1;const C=ccs(m,W,K);const big=e.parts.filter(p=>p.n>Math.max(3,H*H*.008));const idx=p=>{const c=(p[1]-e.y0+1)*W+p[0]-e.x0+1;return C.findIndex(q=>q.p.includes(c))};const k=idx(big[0].pts[0]);return big.every(p=>idx(p.pts[p.pts.length>>1])===k)};
  // בדיקות לכל אות
  for(const e of lets){const two='הק'.includes(e.c),big=e.parts.filter(p=>p.n>Math.max(3,H*H*.035));
    if(e.p<.12){note(e,'swap',e.pa>.6?`נראית כמו ${e.alt} ולא כמו ${e.c}`:'האות לא זוהתה בוודאות',e.pa>.6?3:2)}
    else if(e.pa>e.p)note(e,'swap',`נראית יותר כמו ${e.alt} מאשר ${e.c}`,3)
    else if(e.pa>.3)note(e,'shape',`דומה קצת ל־${e.alt}`,1);
    if(two){if(big.length<2){const st=strong(e.z.ps,d,DK),q=st.length?shape(st,w).parts.filter(p=>p.n>Math.max(2,H*H*.02)).length:0;if(q>1){if(!lowres)note(e,'in','הרגל השמאלית כמעט נוגעת בגג',2,e.x0+(e.x1-e.x0)*.2,e.y0+(e.y1-e.y0)*.45)}else note(e,'in','הרגל השמאלית נראית מחוברת לגג',3,e.x0+(e.x1-e.x0)*.2,e.y0+(e.y1-e.y0)*.45)}
      else{const b=[...big].sort((p,q)=>q.n-p.n);let g=1e9,gx,gy;for(const[x,y]of b[1].pts)for(const[X,Y]of b[0].pts){const d=Math.hypot(Math.max(0,Math.abs(x-X)-1),Math.max(0,Math.abs(y-Y)-1));if(d<g){g=d;gx=(x+X)/2;gy=(y+Y)/2}}if(!lowres&&g<H*.07)note(e,'in','הרגל השמאלית קרובה מאוד לגג, לבדוק על הקלף',2,gx,gy)}}
    else if(big.length>1&&!e.z.part&&!joined(e)){const b=[...big].sort((p,q)=>q.n-p.n)[1];if(!lowres||b.n>H*H*.1)note(e,'cut','חשש הפסק: חלק מהאות נראה מנותק',lowres?2:3,b.x,b.y)}
    if(e.c==='ל'){let f=e.z.ps.flatMap(a=>[...a.p]).reduce((m,c)=>{const y=(c/w)|0;m[y]=(m[y]||0)+1;return m},{}),top=e.y0;while(top<e.y1&&(f[top]||0)<H*.42)top++;e.neck=(top-e.y0)/H;
      if(e.neck<.4){const xa=Math.max(0,Math.round(e.x0-H*.7)),xb=Math.min(w-1,Math.round(e.x0+H*.6)),ya=Math.max(0,Math.round(top-H*1.3)),W=xb-xa+1,vis=new Uint8Array(W*(top-ya+2)),st=[];for(let x=xa;x<=xb;x++)if(d[top*w+x]>60)st.push([x,top]);let my=top;
        while(st.length){const[x,y]=st.pop();if(x<xa||x>xb||y<ya||y>top)continue;const k=(y-ya)*W+x-xa;if(vis[k]||d[y*w+x]<=60)continue;vis[k]=1;if(y<my)my=y;for(let q=-1;q<2;q++)for(let p=-1;p<2;p++)st.push([x+p,y+q])}
        e.neck=Math.max(e.neck,(top-my)/H)}}
    const hl=e.holes.filter(h=>h.n>=Math.max(1,H*H*(lowres?.002:.007))&&(lowres||h.px.some(([x,y])=>d[y*w+x]<70))),main=hl.reduce((a,h)=>h.n>(a?.n||0)?h:a,null);
    if(e.c==='ם'||e.c==='ס'){if(!hl.length&&!e.z.part&&!lowres)note(e,'in','האות לא נראית סתומה, או שהחלל התמלא',2)}
    else{const sh=hl.length?shape(strong(e.z.ps,d,DK),w).holes:[];for(const h of hl){const firm=h.n>=Math.max(2,H*H*.012)&&sh.some(q=>Math.hypot(q.x-h.x,q.y-h.y)<H*.2&&q.n<H*H*.3);if(!firm&&lowres)continue;const t={א:'יו״ד האל״ף נוגעת בגוף גם מחוץ למקום הדיבוק',ש:'ראשי השי״ן נוגעים זה בזה',ע:'ראשי העי״ן נוגעים זה בזה',ט:'ראשי הטי״ת נוגעים זה בזה',צ:'ראשי הצד״י נוגעים זה בזה',ץ:'ראשי הצד״י נוגעים זה בזה',פ:'הנקודה שבתוך הפ״א נוגעת בגוף',ף:'הנקודה שבתוך הפ״א נוגעת בגוף',מ:'החרטום של המ״ם נוגע למטה'}[e.c]||'נגיעה בתוך האות';
      const tag=h.y<L.lines[e.line].roof((e.x0+e.x1)/2)+H*.02;if(tag&&!'לא'.includes(e.c)){if(h.n>2)note(e,'tag','תגים נוגעים זה בזה',1,h.x,h.y)}else note(e,'in',t,firm?3:2,h.x,h.y);break}}
    // תגים, הערה קלה
    const rf=L.lines[e.line].roof((e.x0+e.x1)/2);let up=0;for(const a of e.z.ps)for(const c of a.p)if(((c/w)|0)<rf-H*.06)up++;{const K=e.y1-e.y0+1,rw=new Uint16Array(K);for(const a of e.z.ps)for(const c of a.p)rw[((c/w)|0)-e.y0]++;let t=0;while(t<K&&rw[t]<H*.42)t++;up=0;for(let y=0;y<t;y++)up+=rw[y]}e.up=up/H/H}
  for(const c of HEAD){const v=by[c]||[];if(v.length<3)continue;const m=med(v.map(e=>e.up));if(m>.02)for(const e of v)if(e.up<m*.15)note(e,'tag','ייתכן שחסרים תגים',1)}
  {const v=by['ל']||[];for(const e of v)if(e.neck<.3){e.notes=e.notes.filter(n=>n.k!=='swap');e.notes.unshift({k:'swap',sev:3,t:'לא נראה צוואר ללמ״ד'})}}
  if(P.mask)for(const e of lets){let n=0;for(let y=e.y0;y<=Math.min(h-1,Math.round(Math.max(e.y1,e.y0+H)));y++)for(let x=Math.max(0,Math.round(e.x0-H*.25));x<=e.x1&&x<w;x++)n+=P.mask[y*w+x];if(n>H*H*.06)e.notes=[{k:'swap',cov:1,t:'האות מכוסה בסימון צבע, אי אפשר לבדוק אותה',sev:2}]}
  // חריגה מהצורה הרגילה של אותה אות באותו כתב
  for(const c in by){const v=by[c];if(v.length<5)continue;for(const e of v)e.f=feat(e.z.ps,w,H,L.lines[e.line].roof((e.x0+e.x1)/2));const n=FW*FH,mu=new Float32Array(n);for(let i=0;i<n;i++)mu[i]=med(v.slice(0,41).map(e=>e.f[i]));
    v.forEach(e=>{let d=0;for(let i=0;i<n;i++)d+=Math.abs(e.f[i]-mu[i]);e.dist=d});const m=med(v.map(e=>e.dist)),mad=med(v.map(e=>Math.abs(e.dist-m)))||1;v.forEach(e=>{e.odd=(e.dist-m)/mad;if(e.odd>9&&!e.notes.length&&!'דרהתלאבכםח'.includes(e.c))note(e,'shape',`שונה מרוב האותיות ${c} בכתב הזה`,1);delete e.f})}
  // צורת האות: אורך רגל, פינות, חיבורים דקים. ההשוואה היא לאותה אות באותו כתב
  if(!lowres){const ok=e=>e.g&&!e.z.part;for(const e of lets)e.g=geo(e,P,L.lines[e.line].roof((e.x0+e.x1)/2));
    const mm=(c,k,def)=>{const v=(by[c]||[]).filter(ok).map(e=>e.g[k]);return v.length>=4?med(v):def},vav=mm('ו','len',.8),say=(e,t,sev,x,y,k='in')=>{e.notes=e.notes.filter(n=>n.k!=='shape');note(e,k,t,sev,x,y)};
    const cap={י:.5,ז:vav*1.04,ן:vav*1.65,ך:vav*1.65,ר:vav,ו:.8},rat=(c,k,def)=>{const m=mm(c,k,def);return e=>e.g[k]/m};
    const R={};for(const c of'יוזןךר')R[c]=rat(c,'len',cap[c]);const rw=rat('ר','wd',mm('ד','wd',.85)),nk=(()=>{const v=(by['ל']||[]).map(e=>e.neck);const m=v.length>=4?med(v):.62;return e=>e.neck/m})(),mt={};for(const c of'בכדרםס')mt[c]=[mm(c,'tr',c==='כ'||c==='ר'||c==='ס'?.15:.03),mm(c,'br',c==='כ'||c==='ס'?.15:.03)];const tv=mm('ת','dl',-.03);
    for(const e of lets){if(!ok(e))continue;const g=e.g,c=e.c,xm=(e.x0+e.x1)/2,hi=(e.y0+e.y1)/2,xr=e.x1-H*.1,lg=e.y1-H*.1,r=R[c]?.(e),B=(e.y1-e.y0)<H*3;if(!B)continue;
      if(c==='י'&&r>1.3)say(e,r>1.55?'הרגל ארוכה מדי, נראית כמו ו':'הרגל קצת ארוכה, חשש דומה ל־ו',r>1.55?3:2,xr,lg);
      if(c==='ו'&&r<.77)say(e,r<.6?'הרגל קצרה מדי, נראית כמו י':'הרגל קצת קצרה, חשש דומה ל־י',r<.6?3:2,xr,lg);
      if(c==='ז'&&r>1.22)say(e,r>1.42?'הרגל ארוכה מדי, נראית כמו ן':'הרגל קצת ארוכה, חשש דומה ל־ן',r>1.42?3:2,xm,lg);
      if(c==='ן'&&r<.82)say(e,r<.74?'הרגל קצרה מדי, נראית כמו ז':'הרגל קצת קצרה, חשש דומה ל־ז',r<.74?3:2,xm,lg);
      if(c==='ך'&&r<.8)say(e,r<.72?'הרגל קצרה מדי, נראית כמו ר':'הרגל קצת קצרה, חשש דומה ל־ר',r<.72?3:2,xr,lg);
      if(c==='ר'){if(r<.78)say(e,'הרגל קצרה',r<.5?3:2,xr,lg);const q=rw(e);if(q<.7)say(e,q<.58?'הגג קצר מדי, נראית כמו ו':'הגג קצר, חשש דומה ל־ו',q<.58?3:2,xm,g.t+H*.15)}
      if(c==='ל'){const q=nk(e);if(q<.72&&!e.notes.some(n=>n.t.includes('צוואר')))say(e,q<.55?'הצוואר קצר מדי':'הצוואר קצת קצר',q<.55?3:2,e.x0+H*.1,g.t-H*.15)}
      if(c==='ת'){const q=g.dl-tv;if(q>.09)say(e,q>.22?'רגל ימין ארוכה מדי מרגל שמאל':'רגל ימין קצת ארוכה מרגל שמאל',q>.22?3:2,xr,lg)}
      const lo=k=>Math.log((e.z.pr[LET.indexOf(k)]+1e-6)/(e.z.pr[LET.indexOf(c)]+1e-6));
      if(c==='ב'||c==='ם'){const q=g.tr+g.br-mt[c][0]-mt[c][1],a=c==='ב'?'כ':'ס',l=lo(a);e.q=q;e.l=l;if(q>.15||l>-1.5&&q>.05)say(e,q>.3||l>0?`הפינות עגולות, נראית כמו ${a}`:`פינה קצת עגולה, חשש דומה ל־${a}`,q>.3||l>0?3:2,xr,g.br>g.tr?g.b-H*.1:g.t+H*.1)}
      if(c==='כ'){const q=g.br/(mt[c][1]||.1),u=g.tr/(mt[c][0]||.1),l=lo('ב');e.q=q;e.l=l;if(q<.36)say(e,u<.5||l>0?'הפינות מרובעות, נראית כמו ב':'יש זווית למטה, חשש דומה ל־ב',u<.5&&(q<.25||l>0)?3:2,xr,g.b-H*.1)}
      if(c==='ד'){const q=g.tr-mt[c][0],l=lo('ר');e.q=q;e.l=l;if(q>.09&&l>-8||l>-1.5)say(e,q>.13||q>.09&&l>-1?'הפינה עגולה, נראית כמו ר':'הפינה קצת עגולה, חשש דומה ל־ר',q>.13||q>.09&&l>-1?3:2,xr,g.t+H*.1)}
      if(c==='ר'){const q=g.tr/(mt[c][0]||.1),l=lo('ד');e.q=q;e.l=l;if(q<.45&&l>-8||l>-3)say(e,q<.2&&l>-3.5||q<.45&&l>-1||l>0?'הפינה מרובעת, נראית כמו ד':'הפינה קצת מרובעת, חשש דומה ל־ד',q<.2&&l>-3.5||q<.45&&l>-1||l>0?3:2,xr,g.t+H*.1)}
      if('דרבכךוזיגנח'.includes(c)&&g.sp>0){const dr='דר'.includes(c);if(g.sx>e.x0&&g.sx<e.x1-H*.1)say(e,dr&&g.sp>.06?'יש דיו בתוך האות, נראית כמו ה':'נקודת דיו בתוך האות',dr&&g.sp>.06?3:2,g.sx,g.sy)}
      if(c==='ג'&&g.h2>.022&&!e.notes.some(n=>n.k==='in'))say(e,'רגלי הגימ״ל נוגעות זו בזו',g.h2>.035?3:2,xm,g.t+H*.85);
      if((c==='ם'||c==='ס')&&g.li>.25&&g.h1<.05)say(e,g.h0<.05&&g.li>.5?'האות פתוחה, יש הפסק בדופן':'חשש הפסק בדופן האות',g.h0<.05&&g.li>.5?3:2,xm,hi);
      if('הק'.includes(c)){const had=e.notes.find(n=>n.k==='in');if(g.lk<60&&had&&!had.t.includes('על הקלף'))e.notes=e.notes.filter(n=>n!==had);if(g.lk>=60){const s=g.lk>=140?3:2;e.notes=e.notes.filter(n=>n.k!=='in');note(e,'in',s===3?'הרגל השמאלית נוגעת בגג':'הרגל השמאלית כמעט נוגעת בגג, חשש נגיעה',s,had?.x??e.x0+W0(e)*.2,had?.y??g.t+H*.42)}}
      else{const had=e.notes.find(n=>n.k==='cut');if(had&&g.lk>=25){had.sev=2;had.t='חיבור דק מאוד, חשש הפסק'}else if(!had&&e.parts.length>1&&!joined(e)&&e.parts.some(p=>p!==e.parts.reduce((a,b)=>b.n>a.n?b:a)&&p.n>H*H*.008&&p.y>g.t+H*.1))note(e,'cut','חשש הפסק: חלק קטן מהאות נראה מנותק',2,xm,hi);else if(!had&&g.lk===0&&e.parts.length>1&&g.sp===0)note(e,'cut','חשש הפסק: חלק מהאות נראה מנותק',2,xm,hi)}}}
  // אזור לא חד: אות שרוב דיו שלה דהוי בשוליים. שם ממתנים את ההערות.
  if(!lowres){for(const e of lets){let m=0,k=0;for(let y=Math.max(0,e.y0-2);y<=Math.min(h-1,e.y1+2);y++)for(let x=Math.max(0,e.x0-2);x<=Math.min(w-1,e.x1+2);x++){const v=d[y*w+x];if(v>=170)k++;else if(v>45)m++}e.blur=m/(k+1)}const mb=med(lets.map(e=>e.blur));for(const e of lets){e.soft=e.blur>Math.max(.75,mb*1.45);if(e.soft)for(const n of e.notes)if(n.k!=='swap'&&n.sev===3){n.sev=2;n.t+=' (הצילום לא חד כאן)'}}}
  // בין אות לאות
  // הרווח נמדד בגובה גוף האותיות, כדי שצוואר הלמ״ד או רגל ארוכה לא יטעו
  const body=(a,b)=>{const rf=L.lines[a.line].roof((a.x0+b.x1)/2),lo=rf+H*.05,hi=rf+H*.95;let l=1e9,r=-1e9;for(const q of a.z.ps)for(const c of q.p){const y=(c/w)|0;if(y>=lo&&y<=hi&&c%w<l)l=c%w}for(const q of b.z.ps)for(const c of q.p){const y=(c/w)|0;if(y>=lo&&y<=hi&&c%w>r)r=c%w}return l-r-1};
  const grey=g=>{let m=255;for(let y=Math.round(g.y)-1;y<=g.y+1;y++)for(let x=Math.round(g.x)-1;x<=g.x+1;x++)if(x>=0&&y>=0&&x<w&&y<h)m=Math.min(m,d[y*w+x]);return m>75};
  const pairs=[],allp=[];for(let i=1;i<lets.length;i++){const a=lets[i-1],b=lets[i];if(b.j!==a.j+1||a.line!==b.line)continue;const wb=brk.has(b.j),cA=new Set(a.z.ps.map(p=>p.cc)),share=b.z.ps.some(p=>cA.has(p.cc)),g=gap(a.z.ps,b.z.ps,w,H),bg=g.g>1e8?a.x0-b.x1:Math.min(g.g,Math.max(g.g,a.x0-b.x1)),hz=body(a,b);
    const br=g.g<H*.3?bridge(a,b,P):{v:0};const o={a,b,wb,g:g.g,hz,x:g.x,y:g.y,br:br.v,bx:br.x,by:br.y};
    let firm=false;if(share||g.g<1){const A1=strong(a.z.ps,d,DK),B1=strong(b.z.ps,d,DK);if(A1.length&&B1.length){const sa=new Set(A1.flatMap(q=>[...q.p])),q=shape([...A1,...B1],w);firm=q.parts.some(p=>{let n=0;for(const[x,y]of p.pts)if(sa.has(y*w+x))n++;return n>H*H*.05&&p.n-n>H*H*.05})}}
    if(firm)o.k='touch',o.sev=3,o.t=`${a.c} ו־${b.c} נראות נוגעות`;
    else if((share||g.g<1)&&(lowres||grey(g)))o.k='near',o.sev=2,o.t=`${a.c} ו־${b.c} קרובות מאוד, חשש נגיעה`;
    else if(!lowres&&(g.g<H*.055&&grey(g)))o.k='near',o.sev=2,o.t=`${a.c} ו־${b.c} קרובות מאוד, חשש נגיעה`;
    else if(!lowres&&(o.br>=70||g.g<H*.03))o.k='near',o.sev=2,o.t=`${a.c} ו־${b.c} קרובות מאוד מאוד, אולי נוגעות`,o.x=o.bx||o.x,o.y=o.by||o.y;
    else if(!lowres&&(g.g<H*.045||o.br>=42&&g.g<H*.08))o.k='near',o.sev=1,o.t=`${a.c} ו־${b.c} צמודות, רווח דק ביניהן`,o.x=o.bx||o.x,o.y=o.by||o.y;
    else if(wb&&hz>yud*3&&!(opt.parsha&&hz>yud*5))o.k='far',o.sev=2,o.t=`רווח של ${(hz/yud).toFixed(1)} יודי״ן בין המילים`;
    else if(wb&&hz<yud*(opt.minWord??.35))o.k='close',o.sev=2,o.t='שתי מילים קרובות מדי';
    else if(!wb&&hz>yud*(opt.maxIn??1))o.k='split',o.sev=2,o.t='רווח גדול בתוך מילה';
    if((o.k==='touch'||o.k==='near')&&a.c==='כ'&&b.c==='ו'&&!wb)o.t+=o.k==='touch'?'. ביחד זה נראה כמו מ':'. ביחד זה עלול להיראות כמו מ';
    if(opt.all)allp.push(o);if(o.k)pairs.push(o)}
  // בין שורה לשורה
  for(const c of L.cross)if(c.x0<X1&&c.x1>X0&&lets.some(e=>e.y0<c.y1&&e.y1>c.y0&&e.x0<c.x1&&e.x1>c.x0))pairs.push({k:'touch',sev:3,t:'נגיעה בין שורה לשורה',x:(c.x0+c.x1)/2,y:(c.y0+c.y1)/2,box:c});
  return{...A,lets,by,miss,extra,pairs,allp,yud,H,txt,brk,lowres,blurry:lets.filter(e=>e.soft).length,sp:txtSp,inkBefore:inkBefore||(lets[0]?.p<.12&&lets[0].x1-lets[0].x0>H*1.2),inkAfter:inkAfter||(lets.at(-1)?.p<.12&&lets.at(-1).x1-lets.at(-1).x0>H*1.2)}}
// הכנת תמונה: כיוון, יישור, הפרדה לאותיות
function prepare(g,w,h,cls,fixed){let best=null;const b0=toBin(g,w,h);for(const mul of[1]){if(best&&best.sc>.72)break;for(const k of fixed?[0]:[0,1,3,2]){const[b,W,Hh]=rot90(b0,w,h,k);let L=layout(b,W,Hh);if(mul>1)L=layout(b,W,Hh,Math.round(L.H*mul));let s=0,n=0;for(const l of L.lines){for(const a of l.atoms){if(a.part||a.p.length<L.H*L.H*.15||n>160)continue;const p=cls(feat([a],W,L.H,l.roof((a.x0+a.x1)/2)));let m=0;for(let q=0;q<27;q++)m=Math.max(m,p[q]);s+=m*(p[27]<.5?1:0);n++}}
    const sc=n>4?s/n:0;if(!best||sc>best.sc+(mul>1?.12:0))best={sc,k,W,Hh,mul,Hf:mul>1?L.H:0};if(sc>.9)break}}
  const lay=(B,W,K)=>layout(B,W,K,best.Hf||undefined);
  let[G,W,Hh]=rot90(g.map(v=>v||1),w,h,best.k);let b=toBin(G,W,Hh);const a=skew(b,W,Hh);if(Math.abs(a)>.12){const t=shear(G,W,Hh,a,235),b2=toBin(t,W,Hh);const q=(B)=>lay(B,W,Hh);const L1=q(b),L2=q(b2);const sc=L=>{let s=0,n=0;for(const l of L.lines)for(const c of l.atoms){s+=c.p.length;n+=c.p.length*Math.abs(c.y0-l.roof((c.x0+c.x1)/2))/L.H}return n/s};if(sc(L2)<sc(L1)){G=t;b=b2}}
  let L=lay(b,W,Hh);const d=tone(G,b,W,Hh);
  // בתמונה גדולה הטשטוש בשולי האות אינו דיו: מפרידים שוב לפי כהות אמיתית
  if(L.H>=28){b=d.map(v=>v>110?1:0);L=lay(b,W,Hh)}
  const S=spans(L,W,cls);price(S,L);return{g:G,d,b,w:W,h:Hh,L,S,rot:best.k,conf:best.sc}}
// קריאה חופשית, בלי נוסח: לזיהוי מספר העמוד בספר תורה
function decode(P){const by={};P.S.forEach(s=>(by[s.line]??=[]).push(s));let out='';for(const k in by){const A=by[k],N=A.length,C=new Float32Array(N+1).fill(1e9),B=[];C[0]=0;for(let i=0;i<N;i++)A[i].k.forEach((z,q)=>{let m=0;for(let t=1;t<27;t++)if(z.c[t]<z.c[m])m=t;const j=i+q+1,c=C[i]+z.c[m]+.4;if(c<C[j]){C[j]=c;B[j]=[i,m]}});let j=N,o='';while(j){o=LET[B[j][1]]+o;j=B[j][0]}out+=o}return out}
function findPage(str,pages,n=6){const want=new Map();for(let i=0;i+n<=str.length;i++){const g=str.slice(i,i+n);want.set(g,(want.get(g)||0)+1)}const sc=pages.map((t,i)=>{let c=0;const u=t.replace(/ /g,''),seen=new Set();for(let k=0;k+n<=u.length;k++){const g=u.slice(k,k+n);if(want.has(g)&&!seen.has(g)){seen.add(g);c++}}return[c,i]}).sort((a,b)=>b[0]-a[0]);return{page:sc[0][1],score:sc[0][0],next:sc[1]?.[0]||0}}
// קריאת צילום: מפרידים בין פרשיות שכנות, חותכים את השולחן, וקוראים כל פרשייה לבד
function columns(P){const{L,w}=P,H=L.H,ok=a=>{const k=a.y1-a.y0+1;return k>H*.45&&k<H*2.2&&a.x1-a.x0<H*4},R0=L.lines.filter(l=>l.atoms.filter(ok).length>=8);if(R0.length<2)return[];
  // רק שורות רצופות ובעלות גובה כתב אחיד: שריטות ולכלוך בשולחן אינם שורות
  const reg=l=>{const v=l.atoms.filter(ok),m=med(v.map(q=>q.y1-q.y0+1));return v.filter(q=>Math.abs(q.y1-q.y0+1-m)<H*.35).length/l.atoms.length};
  const sp=med(R0.slice(1).map((l,i)=>l.y-R0[i].y)),gr=[[R0[0]]];for(let i=1;i<R0.length;i++)R0[i].y-R0[i-1].y>sp*1.45?gr.push([R0[i]]):gr.at(-1).push(R0[i]);
  const rows=gr.sort((a,b)=>b.reduce((s,l)=>s+l.atoms.length*reg(l),0)-a.reduce((s,l)=>s+l.atoms.length*reg(l),0))[0];
  const occ=new Uint16Array(w);for(const l of rows)for(const a of l.atoms)if(ok(a))for(let x=a.x0;x<=a.x1;x++)occ[x]++;
  const out=[];let st=-1,last=-1;for(let x=0;x<=w;x++){if(x<w&&occ[x]){if(st<0)st=x;last=x}else if(st>=0&&(x===w||x-last>H*1.25)){out.push([st,last]);st=-1}}
  return out.map(([a,b])=>{const n=rows.map(l=>l.atoms.filter(q=>ok(q)&&q.x0>=a&&q.x1<=b)).filter(q=>q.length>3).flat();return n.length>15?{x0:a,x1:b,y0:Math.min(...n.map(q=>q.y0)),y1:Math.max(...n.map(q=>q.y1)),n:n.length}:null}).filter(Boolean)}
function shrink(a,w,h,f){const W=Math.round(w*f),H=Math.round(h*f),o=new Uint8Array(W*H),q=1/f;for(let y=0;y<H;y++){const y0=y*q|0,y1=Math.min(h,Math.max(y0+1,(y+1)*q|0));for(let x=0;x<W;x++){const x0=x*q|0,x1=Math.min(w,Math.max(x0+1,(x+1)*q|0));let t=0;for(let v=y0;v<y1;v++)for(let u=x0;u<x1;u++)t+=a[v*w+u];o[y*W+x]=t/((y1-y0)*(x1-x0))}}return[o,W,H]}
function up2(a,w,h){const W=w*2,H=h*2,o=new Uint8Array(W*H);for(let y=0;y<H;y++){const Y=Math.max(0,Math.min(h-1.001,(y-.5)/2)),j=Y|0,b=Y-j;for(let x=0;x<W;x++){const X=Math.max(0,Math.min(w-1.001,(x-.5)/2)),i=X|0,p=X-i;o[y*W+x]=(a[j*w+i]*(1-p)+a[j*w+i+1]*p)*(1-b)+(a[(j+1)*w+i]*(1-p)+a[(j+1)*w+i+1]*p)*b}}return[o,W,H]}
function read(g,w,h,cls,texts,mask,_u){{const H0=layout(toBin(g,w,h),w,h).H;if(H0>70&&H0<h*.3){const f=60/H0;if(mask)mask=shrink(mask.map(v=>v*200),w,h,f)[0].map(v=>v>80?1:0);[g,w,h]=shrink(g,w,h,f)}}
  const best=P=>{let q=null;const fp=typeof texts==='function'?texts(P):texts;for(const t of fp){const a=align(P.S,t.t.replace(/ /g,''),P.L.H);if(!q||a.cost<q.cost)q={cost:a.cost,cov:(a.to-a.from)/t.t.replace(/ /g,'').length,...t}}return q};
  const P=prepare(g,w,h,cls),H=P.L.H;if(!_u&&H>=22&&H<36&&w*h<9e6){const m2=mask?up2(mask.map(v=>v*200),w,h)[0].map(v=>v>80?1:0):null,[a,b,c]=up2(g,w,h);return read(a,b,c,cls,texts,m2,1)}const m=mask?rot90(mask,w,h,P.rot)[0]:null;P.mask=m;const cs=columns(P);let res=[];
  for(const c of cs){const x0=Math.max(0,c.x0-H|0),x1=Math.min(P.w,c.x1+H|0),y0=Math.max(0,c.y0-H|0),y1=Math.min(P.h,c.y1+H|0),W=x1-x0,K=y1-y0;if(cs.length===1&&W*K>P.w*P.h*.8)continue;
    const cut=a=>{const o=new Uint8Array(W*K);for(let y=0;y<K;y++)o.set(a.subarray((y+y0)*P.w+x0,(y+y0)*P.w+x1),y*W);return o};const Q=prepare(cut(P.g),W,K,cls,1);if(m)Q.mask=cut(m);res.push({P:Q,B:best(Q),n:c.n})}
  if(!res.length)return[{P,B:best(P)}];res.sort((a,b)=>b.n-a.n);
  // שירה: שורות עם רווחים גדולים אינן עמודות נפרדות. אם החיתוך השאיר טקסט בחוץ, קוראים את הדף כולו
  if(res[0].B.cov<.93){const W=best(P);if(W.cov>res[0].B.cov+.03)return[{P,B:W,n:res[0].n}]}return res.filter((q,i)=>!i||q.B.cov>.6&&q.n>60)}
if(typeof module!=='undefined')module.exports={bridge,LET,FW,FH,toBin,rot90,skew,shear,layout,feat,net,spans,tone,align,price,analyse,decode,findPage,prepare,read,columns,shape,gap,med};
