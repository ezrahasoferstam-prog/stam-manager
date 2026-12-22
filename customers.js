/* תיקי לקוחות: הזמנות תפילין וקורסים.
   עקרון החזרה לאחור: גם גרסה 2.21.3, שלא מכירה את הקובץ הזה, קוראת את הנתונים נכון ושומרת אותם.
   1. תשלום שנזקף להזמנה נשמר ב-S.cfg.cf.pays. הסכום שלו כבר כלול ב-o.paid, והתאריך שלו ב-S.income של ההזמנה, ושם
      שתי הגרסאות קוראות אותו. הוא אינו ב-S.payments, כי הגרסה הקודמת מחברת את S.payments עם o.paid.
   2. תשלום על החשבון (בלי הזמנה) נשמר ב-S.payments בלבד, ולכן נספר פעם אחת בשתי הגרסאות.
   3. תיקי הלקוחות ב-S.cfg.cf.cust. הגרסה הקודמת מעבירה את S.cfg בשלמותו בטעינה, בשמירה, בגיבוי ובשחזור.
      שדה חדש ברמה העליונה של S היה נמחק על ידה, ולכן אסור להעביר לשם נתונים.
   4. אין תאריך התחלה. כל הזמנה ושיעור של הלקוח נספרים, פחות כל מה ששילם.
   5. קורסים: S.cfg.cf.cc מחבר קורס ללקוח, ו-S.cfg.cf.cr שומר את התעריף של חודשים שהסתיימו. החיוב הוא אותו חישוב של
      "חיוב קורסים". תשלום על קורסים נשמר ב-S.payments בסוג "שיעורים", שהגרסה הקודמת מכירה. שני החשבונות נפרדים בתיק.
   6. אין שליחה של נתוני לקוחות או כסף לשום מקום. */
var CF_START='2027-01-01',CF_METHODS=['מזומן','ביט','העברה בנקאית','אשראי','צ׳ק','אחר'];
var cfCur=0,cfQ='',cfSite=null,cfPullAt=0,cfSeq=0,cfPayCtx=null,cfShowZero=false;

/* נשארו לקריאות מהקוד הקיים: אין יותר תאריך התחלה */
function cfFrom(){return ''}
function cfOn(){return true}
function cfR(n){return Math.round((Number(n)||0)*100)/100}
function cfM(n){n=cfR(n);return '₪'+n.toLocaleString('he-IL',n%1?{minimumFractionDigits:2,maximumFractionDigits:2}:{})}
function cfMS(n){return (n<0?'−':'')+cfM(Math.abs(n))}
function cfId(){var s=cfStore(),m=0;(s.cust||[]).concat(s.pays||[]).forEach(function(x){if(x.id>m)m=x.id;if(x.grp>m)m=x.grp});S.payments.forEach(function(x){if(x.id>m)m=x.id;if(x.grp>m)m=x.grp});cfSeq=(cfSeq+1)%1000;return Math.max(Date.now()*1000+cfSeq,m+1)}
function cfTel(p){var d=String(p||'').replace(/[^0-9]/g,'');if(d.indexOf('00972')===0)d=d.slice(5);else if(d.indexOf('972')===0&&d.length>10)d=d.slice(3);d=d.replace(/^0+/,'');return d.length>=7?d:''}
function cfStore(){
  if(!S.cfg||typeof S.cfg!=='object')S.cfg={head:400,hand:400};
  var x=S.cfg.cf;if(!x||typeof x!=='object'||Array.isArray(x))x=S.cfg.cf={v:1,cust:[],pays:[]};
  if(!Array.isArray(x.cust))x.cust=[];if(!Array.isArray(x.pays))x.pays=[];if(!x.cc||typeof x.cc!=='object')x.cc={};if(!x.cr||typeof x.cr!=='object')x.cr={};return x}
function cfList(){return cfStore().cust}
function cfPays(){return cfStore().pays}
/* כל התשלומים להצגה ביומן, מהחדש לישן */
function cfAll(){return cfPays().length?cfPays().concat(S.payments).map(function(p,i){return [p,i]}).sort(function(a,b){return a[0].date<b[0].date?1:a[0].date>b[0].date?-1:a[1]-b[1]}).map(function(x){return x[0]}):S.payments}
function cfGet(id){return cfList().filter(function(c){return c.id===id})[0]}
function cfHas(c,ph){return (c.phones||[]).some(function(p){return cfTel(p)===ph})}

/* ---- זיהוי לקוח: קודם טלפון, אחר כך שם. שם זהה עם טלפון אחר הוא לקוח אחר ---- */
function cfResolve(name,phone){
  var ph=cfTel(phone),nm=osNorm(name),L=cfList(),i;
  if(ph)for(i=0;i<L.length;i++)if(cfHas(L[i],ph))return L[i];
  if(!nm)return null;
  for(i=0;i<L.length;i++){
    if(!(L[i].names||[]).some(function(n){return osNorm(n)===nm}))continue;
    if(ph&&(L[i].phones||[]).some(function(p){return cfTel(p)}))continue;
    return L[i]}
  return null}
function cfAdopt(c,name,phone){
  var ch=false,nm=osNorm(name),ph=cfTel(phone);
  c.names=c.names||[];c.phones=c.phones||[];
  if(nm&&!c.names.some(function(n){return osNorm(n)===nm})){c.names.push(String(name).trim());ch=true}
  if(ph&&!cfHas(c,ph)){c.phones.push(telNum(phone));ch=true}
  return ch}
function cfMake(name,phone){
  var c={id:cfId(),name:String(name||'').trim()||'ללא שם',names:[],phones:[],note:'',open:null};
  cfAdopt(c,c.name,phone);cfList().push(c);return c}
function cfFindOrMake(name,phone){var c=cfResolve(name,phone);if(c)cfAdopt(c,name,phone);else c=cfMake(name,phone);return c}
function cfOf(o){return (o.cid&&cfGet(o.cid))||cfResolve(o.name,o.phone)}
/* הזמנה חדשה מקבלת מזהה לקוח קבוע */
function cfAttach(o){var c=cfFindOrMake(o.name,o.phone);o.cid=c.id;return c}
/* עריכת שם או טלפון בהזמנה קיימת */
function cfReattach(o,old){
  if(!o.cid||(osNorm(o.name)===osNorm(old.name)&&cfTel(o.phone)===cfTel(old.phone)))return;
  var r=cfResolve(o.name,o.phone),c=cfGet(o.cid);
  if(r&&r.id!==o.cid)cfMove(o,r.id);else if(c)cfAdopt(c,o.name,o.phone)}
function cfMove(o,cid){o.cid=cid;cfPays().forEach(function(p){if(p.oid===o.id)p.cid=cid})}
/* לכל הזמנה קיימת יש תיק. לא משנה את ההזמנות עצמן, רק מוסיף רשומות לקוח */
function cfEnsure(){
  cfReconcile();var ch=cfMig();if(cfFreeze())ch=true;
  var n=cfList().length,seen={};
  S.orders.forEach(function(o){if(o.cid&&cfGet(o.cid))return;var k=o.name+'|'+(o.phone||'');if(seen[k])return;seen[k]=1;if(!osNorm(o.name)&&!cfTel(o.phone))return;
    var c=cfResolve(o.name,o.phone);if(c){if(cfAdopt(c,o.name,o.phone))ch=true}else cfMake(o.name,o.phone)});
  if(cfAuto())ch=true;
  if(ch||cfList().length!==n)save(true)}

/* ---- תשלומים ---- */
function cfLinked(o){return cfR(cfPays().reduce(function(a,p){return a+(p.oid===o.id?Number(p.amount)||0:0)},0))}
/* תשלום שההזמנה שלו נמחקה עובר לחשבון הלקוח, כדי שהכסף לא ייעלם. גם אם המחיקה נעשתה בגרסה הקודמת */
function cfReconcile(){
  var P=cfPays();if(!P.length)return;var by={};S.orders.forEach(function(o){by[o.id]=1});
  var lost=P.filter(function(p){return !by[p.oid]});if(!lost.length)return;
  cfStore().pays=P.filter(function(p){return by[p.oid]});
  lost.forEach(function(p){cfToAccount(p)});save(true)}
function cfToAccount(p){delete p.oid;p.for='o';S.payments.unshift(p)}
function cfFreeOrder(id){
  var P=cfPays(),L=P.filter(function(p){return p.oid===id});if(!L.length)return;
  cfStore().pays=P.filter(function(p){return p.oid!==id});L.forEach(cfToAccount)}
/* תאריך קבלת הכסף נרשם בשיוך ההכנסה של ההזמנה, במבנה שהגרסה הקודמת כבר מכירה */
function cfIncAdd(o,p,cat){
  if(!S.income)S.income={};var k='o'+o.id,m=S.income[k];
  if(!m||!Array.isArray(m.rows))m=S.income[k]={rows:[]};
  /* הזמנה שסומנה "לא לכלול": הכסף הישן נשאר מחוץ לחישוב, והתשלום החדש נספר */
  if(m.exclude){m.xrows=m.rows;m.rows=[];m.exclude=false}
  m.rows.push({date:p.date,amount:cfR(p.amount),cat:cat||'u',pid:p.id})}
function cfIncDel(o,p){
  var m=S.income&&S.income['o'+o.id];if(!m||!Array.isArray(m.rows))return;
  var i=m.rows.findIndex(function(r){return r.pid===p.id});
  if(i<0)i=m.rows.findIndex(function(r){return r.date===p.date&&cfR(r.amount)===cfR(p.amount)});
  if(i>=0)m.rows.splice(i,1);
  /* אם השיוך נערך ידנית: לא משאירים יותר ממה ששולם */
  var over=cfR(m.rows.reduce(function(a,r){return a+(Number(r.amount)||0)},0)-(o.paid||0));
  for(var j=m.rows.length-1;j>=0&&over>0;j--){var x=Math.min(over,Number(m.rows[j].amount)||0);m.rows[j].amount=cfR(m.rows[j].amount-x);over=cfR(over-x);if(!m.rows[j].amount)m.rows.splice(j,1)}}
/* זקיפת תשלום להזמנה: רשומה אחת, סכום בהזמנה, תאריך בהכנסות */
function cfLink(o,p,cat){p.oid=o.id;cfPays().unshift(p);o.paid=cfR((o.paid||0)+Number(p.amount));cfIncAdd(o,p,cat)}
/* השם ברישום על החשבון הוא השם שבהזמנות, כי הגרסה הקודמת מחברת לפי שם */
function cfPayName(c){var o=S.orders.filter(function(x){return cfOf(x)===c}).sort(function(a,b){return a.date<b.date?1:-1})[0];return (o&&o.name)||c.name}
function cfBase(o){return cfR((o.paid||0)-cfLinked(o))}
function cfLeft(o){return cfR(owed(o)-(o.paid||0))}

/* אינדקס חד־פעמי לחישוב של הרבה לקוחות יחד */
function cfIx(){
  var ix={o:{},p:{},link:{},by:{}},memo={};
  function res(n,ph){var k=n+'|'+ph;if(!(k in memo))memo[k]=cfResolve(n,ph);return memo[k]}
  S.orders.forEach(function(o){ix.by[o.id]=o;var c=(o.cid&&cfGet(o.cid))||res(o.name,o.phone||'');if(c)(ix.o[c.id]=ix.o[c.id]||[]).push(o)});
  cfPays().concat(S.payments).forEach(function(p){if(p.for==='l')return;var id=p.cid;
    if(id){if(p.oid)ix.link[p.oid]=(ix.link[p.oid]||0)+(Number(p.amount)||0)}else{var c=res(p.name,'');id=c&&(c.xp||[]).indexOf(p.id)<0?c.id:0}
    if(id)(ix.p[id]=ix.p[id]||[]).push(p)});
  return ix}
function cfCalc(c,ix){
  ix=ix||cfIx();
  function base(o){return cfR((o.paid||0)-(ix.link[o.id]||0))}
  var from=cfFrom(),t0=today(),old=[],now=[],fut=[],rows=[],free=0;
  (ix.o[c.id]||[]).forEach(function(o){if((o.date||'')<from)old.push(o);else if(o.date>t0)fut.push(o);else now.push(o)});
  var auto=cfR(old.reduce(function(a,o){return a+owed(o)-base(o)},0)),open=(c.open!==null&&c.open!==undefined&&c.open!=='')?cfR(c.open):auto;
  now.forEach(function(o){rows.push({d:o.date,k:0,o:o,amt:cfR(owed(o))});
    var b=base(o);if(b)rows.push({d:o.date,k:1,amt:-b,tx:'שולם בהזמנה'})});
  fut.forEach(function(o){var b=base(o);if(b)rows.push({d:o.date,k:1,amt:-b,tx:'שולם מראש'})});
  var G={},legacy=0;
  (ix.p[c.id]||[]).forEach(function(p){
    if(!p.cid){
      if((p.date||'')<from){legacy=cfR(legacy+(Number(p.amount)||0));return}
      rows.push({d:p.date,k:1,amt:-cfR(p.amount),tx:p.note||'תשלום',pid:p.id});return}
    if(!(p.oid&&ix.by[p.oid]))free=cfR(free+(Number(p.amount)||0));
    var g=p.grp||p.id;if(!G[g]){G[g]={d:p.date,k:1,amt:0,tx:[p.method,p.note].filter(Boolean).join(' · ')||'תשלום',pid:p.id,to:[]};rows.push(G[g])}
    G[g].amt=cfR(G[g].amt-(Number(p.amount)||0));
    var o=p.oid&&ix.by[p.oid];G[g].to.push(o?cfOName(o):'על החשבון')});
  rows.sort(function(a,b){return a.d<b.d?-1:a.d>b.d?1:a.k-b.k});
  var bal=open,paid=0,chg=0;
  rows.forEach(function(r){bal=cfR(bal+r.amt);r.bal=bal;if(r.k)paid=cfR(paid-r.amt);else chg=cfR(chg+r.amt)});
  return {old:old,now:now,fut:fut,rows:rows,open:open,auto:auto,bal:bal,paid:paid,chg:chg,legacy:legacy,free:free}}
function cfOName(o){return o.item||'תפילין'}
/* הזמנות שאפשר לזקוף אליהן, מהישנה לחדשה */
function cfTargets(c){return S.orders.filter(function(o){return cfOf(o)===c&&cfLeft(o)>0}).sort(function(a,b){var t0=today(),fa=a.date>t0?1:0,fb=b.date>t0?1:0;return fa-fb||(a.date<b.date?-1:a.date>b.date?1:a.id-b.id)})}
/* חלוקה: ההזמנה שנבחרה קודם, אחר כך מהישנה לחדשה, והיתרה על החשבון. הזמנה עתידית רק אם נבחרה */
function cfSplit(c,amt,oid){
  var left=cfR(amt),out=[],T=cfTargets(c).filter(function(o){return o.date<=today()||o.id===oid});
  if(oid==='free')T=[];
  else if(oid)T.sort(function(a,b){return (a.id===oid?0:1)-(b.id===oid?0:1)});
  T.forEach(function(o){if(left<=0)return;var x=cfR(Math.min(left,cfLeft(o)));if(x>0){out.push({o:o,a:x});left=cfR(left-x)}});
  if(left>0)out.push({o:null,a:left});
  return out}
function cfRecord(c,f){
  if(f.oid==='crs'){var q={id:cfId(),date:f.date,name:c.name,amount:cfR(f.amount),for:'l',note:f.note||'',method:f.method||'',cid:c.id};q.grp=q.id;S.payments.unshift(q);return [{o:null,a:q.amount}]}
  var parts=cfSplit(c,f.amount,f.oid),grp=cfId();
  parts.forEach(function(x){
    var p={id:cfId(),grp:grp,date:f.date,name:(x.o&&x.o.name)||cfPayName(c),amount:x.a,for:'o',note:f.note||'',method:f.method||'',cid:c.id};
    if(x.o)cfLink(x.o,p);else S.payments.unshift(p)});
  return parts}
/* מחיקת תשלום: מחזירה את הסכום ליתרת ההזמנה, ומוחקת את כל חלקי אותו תשלום */
function cfDrop(id){
  var A=cfPays().concat(S.payments),p=A.filter(function(x){return x.id===id})[0];if(!p)return;
  var L=p.cid&&p.grp?A.filter(function(x){return x.cid&&x.grp===p.grp}):[p];
  L.forEach(function(x){var o=x.oid&&findO(x.oid);if(o){o.paid=cfR((o.paid||0)-(Number(x.amount)||0));cfIncDel(o,x)}});
  var out=function(x){return L.indexOf(x)<0};cfStore().pays=cfPays().filter(out);S.payments=S.payments.filter(out)}
function cfDelPay(id){arm('cfd'+id,function(){cfDrop(id)})}
/* זקיפת זכות שנשארה על החשבון להזמנות פתוחות */
function cfApply(cid){
  var c=cfGet(cid);if(!c)return;var moved=0;
  S.payments.filter(function(p){return p.cid===c.id&&p.for!=='l'}).forEach(function(p){
    var m=S.income&&S.income['p'+p.id],cat=m&&m.rows&&m.rows[0]&&m.rows[0].cat;
    cfSplit(c,p.amount,0).forEach(function(x){if(!x.o)return;
      moved=cfR(moved+x.a);if(m)delete S.income['p'+p.id];p.grp=p.grp||p.id;
      if(x.a===cfR(p.amount)){S.payments=S.payments.filter(function(y){return y!==p});cfLink(x.o,p,cat);if(m&&m.exclude)cfIncDel(x.o,p)}
      else{p.amount=cfR(p.amount-x.a);var q=Object.assign({},p,{id:cfId(),amount:x.a});cfLink(x.o,q,cat);if(m&&m.exclude)cfIncDel(x.o,q)}})});
  save();toast(moved?'נזקפו '+cfM(moved)+' להזמנות הפתוחות ✓':'אין הזמנה פתוחה לזקוף אליה')}

/* מקור אחד ליתרות: מסך הבית, הסיכום הכספי ותיקי הלקוחות מציגים אותו מספר */
function cfSumRows(){try{cfEnsure()}catch(e){}var ix=cfIx();return cfList().map(function(c){var k=cfCalc(c,ix),ch=cfR(k.open+k.chg),p=k.paid,A=k.old.concat(k.now);if(!cfHasT(k))return null;
  /* חשבון סגור מלפני ההתחלה: מציגים מה הוזמן ושולם, כדי שלא ייראה כאילו לא תומחר */
  if(!ch&&!p)ch=p=cfR(A.reduce(function(a,o){return a+owed(o)},0));
  return {n:c.name,b:k.bal,c:ch,p:p,z:A.filter(function(o){return !(owed(o)>0)}).length}}).filter(Boolean).sort(function(a,b){return b.b-a.b})}
function cfOwed(){return cfR(cfSumRows().reduce(function(a,r){return a+Math.max(0,r.b)},0))}

/* ---- חיבורים לקוד הקיים ---- */
function cfSaveNew(nw){
  if(!cfOn()){cfAttach(nw);return}
  var adv=cfR(nw.paid);nw.paid=0;var c=cfAttach(nw);
  if(adv>0)cfLink(nw,{id:cfId(),date:nw.date,name:nw.name,amount:adv,for:'o',note:'מקדמה בהזמנה',method:'',cid:c.id})}
function cfPayCell(x){
  if(!cfOn())return '<input class="paid" type="number" inputmode="decimal" placeholder="עדכן שולם" onchange="setPaid('+x.id+',this.value)">';
  return cfLeft(x)>0?'<button class="x cfb" onclick="cfPayO('+x.id+')">קיבלתי תשלום</button>':''}
function cfPaidField(){
  if(!cfOn())return field('o_paid','שולם עד כה ₪','number','inputmode="decimal"');
  if(!editId)return field('o_paid','מקדמה שהתקבלה ₪','number','inputmode="decimal"');
  var o=findO(editId);return '<div><label>שולם עד כה</label><div style="padding:9px 0"><b>'+cfM(o&&o.paid)+'</b> <span class="mut">מתעדכן בתיק הלקוח</span></div></div>'}

/* ---- חלון תחתון אחד לתשלום, עריכה והעברה ---- */
function cfBox(h,x){
  var el=document.getElementById('cfbox');
  if(!el){el=document.createElement('div');el.id='cfbox';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');document.body.appendChild(el);
    el.addEventListener('click',function(e){if(e.target===el)cfClose()})}
  el.innerHTML='<div class="invbox">'+h+'<button type="button" class="x" style="width:100%;margin-top:10px" onclick="cfClose()">'+(x||'ביטול')+'</button></div>';
  el.style.display='flex';el.querySelectorAll('input[type=date]').forEach(updHd)}
function cfClose(){var el=document.getElementById('cfbox');if(el){el.style.display='none';el.innerHTML=''}cfPayCtx=null}
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&document.getElementById('cfbox')&&document.getElementById('cfbox').style.display==='flex')cfClose()});

function cfPayO(oid){var o=findO(oid);if(!o)return;var c=cfOf(o);if(!c){cfEnsure();c=cfOf(o)}if(!c){toast('להזמנה הזו אין שם לקוח');return}cfPay(c.id,oid)}
function cfPay(cid,oid){
  cfEnsure();var c=cid&&cfGet(cid);
  if(!c){
    var ix=cfIx(),L=cfList().map(function(x){return {c:x,b:cfTot(x,ix)}}).sort(function(a,b){return (b.b>0)-(a.b>0)||a.c.name.localeCompare(b.c.name,'he')});
    cfBox('<b class="cft">ממי התקבל התשלום?</b>'+(L.length?'<label for="cf_pq">חיפוש לקוח</label><input id="cf_pq" type="search" autocomplete="off" oninput="cfPickQ(this.value)"><div id="cf_pl">'+L.map(function(x){return '<button type="button" class="cfpick" data-n="'+esc(cfHay(x.c))+'" onclick="cfPay('+x.c.id+')"><span>'+esc(x.c.name)+'</span>'+cfBal(x.b)+'</button>'}).join('')+'</div>':'<div class="empty">עוד אין לקוחות. לקוח נפתח לבד עם ההזמנה הראשונה.</div>'));return}
  cfPayCtx={cid:c.id};
  var T=cfTargets(c),tot=cfTot(c),crs=cfHasC(c),only=crs&&!T.length;if(only||(crs&&!oid&&cfQCalc(c).bal>0))oid=oid||'crs';
  cfBox('<b class="cft">קיבלתי תשלום · '+esc(c.name)+'</b><div class="mut">'+cfBalT(tot)+'</div>'+
   '<div class="grid" style="margin-top:8px">'+field('cf_a','סכום ₪','number','inputmode="decimal" min="0.01" step="0.01" oninput="cfPrev()"')+
   field('cf_d','תאריך קבלה','date','value="'+today()+'"')+
   '<div class="full"><label for="cf_m">אמצעי תשלום</label><select id="cf_m">'+CF_METHODS.map(function(m){return '<option>'+m+'</option>'}).join('')+'</select></div>'+
   '<div class="full"'+(only||(!crs&&T.length<2)?' style="display:none"':'')+'><label for="cf_o">עבור</label><select id="cf_o" onchange="cfPrev()">'+(crs?'<option value="crs"'+(oid==='crs'?' selected':'')+'>שיעורים · '+cfBalT(cfQCalc(c).bal)+'</option>':'')+'<option value="0"'+(oid?'':' selected')+'>ההזמנות הפתוחות, מהישנה לחדשה</option>'+
   T.map(function(o){return '<option value="'+o.id+'"'+(o.id===oid?' selected':'')+'>'+esc(cfOName(o))+' · '+cfD(o.date)+' · נשאר '+cfM(cfLeft(o))+'</option>'}).join('')+
   '<option value="free">על החשבון, בלי הזמנה</option></select></div>'+field('cf_n','הערה (לא חובה)','text','','full')+'</div>'+
   '<div id="cf_p" class="cfprev" aria-live="polite"></div><button type="button" class="add" onclick="cfPaySave()">שמירת התשלום</button>');
  var a=document.getElementById('cf_a');if(a)try{a.focus({preventScroll:true})}catch(e){}}
function cfPickQ(v){var q=osNorm(v);document.querySelectorAll('#cf_pl .cfpick').forEach(function(b){b.style.display=!q||b.dataset.n.indexOf(q)>-1?'':'none'})}
function cfOidVal(){var v=val('cf_o');return v==='free'||v==='crs'?v:Number(v)||0}
function cfPrev(){
  var e=document.getElementById('cf_p'),c=cfPayCtx&&cfGet(cfPayCtx.cid),a=cfR(val('cf_a'));if(!e||!c)return;
  if(!(a>0)){e.innerHTML='';return}
  if(cfOidVal()==='crs'){e.innerHTML='<div class="mut">אחרי התשלום: '+cfBalT(cfR(cfTot(c)-a))+'</div>';return}
  e.innerHTML=cfSplit(c,a,cfOidVal()).map(function(x){return '<div>'+(x.o?esc(cfOName(x.o))+' · '+cfD(x.o.date):'על החשבון')+' <b>'+cfM(x.a)+'</b></div>'}).join('')+'<div class="mut">אחרי התשלום: '+cfBalT(cfR(cfTot(c)-a))+'</div>'}
function cfPaySave(){
  var c=cfPayCtx&&cfGet(cfPayCtx.cid),a=cfR(val('cf_a')),d=val('cf_d');if(!c)return;
  if(!(a>0)){toast('כתוב את הסכום שהתקבל');return}
  if(!incomeDate(d)){toast('בחר תאריך');return}
  if(d>today()){toast('תאריך הקבלה עוד לא הגיע');return}
  var same=cfAll().filter(function(p){return p.cid===c.id&&p.date===d}),g={};same.forEach(function(p){var k=p.grp||p.id;g[k]=cfR((g[k]||0)+Number(p.amount))});
  if(Object.keys(g).some(function(k){return g[k]===a})&&!confirm('כבר רשום תשלום של '+cfM(a)+' מ'+c.name+' באותו יום. לרשום עוד אחד?'))return;
  cfRecord(c,{amount:a,date:d,method:val('cf_m'),note:val('cf_n'),oid:cfOidVal()});
  cfClose();save();toast('התשלום נרשם ✓')}

/* ---- פרטי לקוח, יתרת פתיחה, מיזוג והעברה ---- */
function cfEdit(id){
  var c=cfGet(id);if(!c)return;var k=cfCalc(c),o=cfList().filter(function(x){return x.id!==id}).sort(function(a,b){return a.name.localeCompare(b.name,'he')});
  cfBox('<b class="cft">פרטי לקוח</b><div class="grid" style="margin-top:8px">'+field('cf_en','שם','text','value="'+esc(c.name)+'"','full')+field('cf_ep','טלפון','tel','inputmode="tel" value="'+esc((c.phones||[])[0]||'')+'"','full')+field('cf_et','הערות','text','value="'+esc(c.note||'')+'"','full')+
   field('cf_eo','חוב ישן שלא רשום כאן ₪ (לא חובה)','number','inputmode="decimal" step="0.01" value="'+(c.open===null||c.open===undefined?'':esc(c.open))+'"','full')+'</div>'+
   '<button type="button" class="add" onclick="cfEditSave('+id+')">שמירה</button>'+
   (o.length?'<details style="margin-top:12px"><summary>זה אותו אדם כמו לקוח אחר?</summary><div class="mut" style="margin:6px 0">ההזמנות, הקורסים והתשלומים של שני התיקים יעברו לתיק הזה. אי אפשר לבטל.</div><label for="cf_mg">לקוח לאיחוד</label><select id="cf_mg"><option value="">בחר לקוח</option>'+o.map(function(x){return '<option value="'+x.id+'">'+esc(x.name)+((x.phones||[])[0]?' · '+esc(x.phones[0]):'')+'</option>'}).join('')+'</select><button type="button" class="x" style="margin-top:8px" onclick="cfMerge('+id+')">איחוד התיקים</button></details>':''))}
function cfEditSave(id){
  var c=cfGet(id),n=val('cf_en'),p=val('cf_ep'),ov=val('cf_eo');if(!c)return;
  if(!n){toast('חסר שם');return}
  if(p&&!cfTel(p)){toast('מספר הטלפון לא תקין');return}
  var d=p&&cfList().filter(function(x){return x.id!==id&&cfHas(x,cfTel(p))})[0];
  if(d){toast('הטלפון הזה שייך ל'+d.name+'. אם זה אותו אדם, אחד את התיקים');return}
  c.name=n;cfAdopt(c,n,'');c.note=val('cf_et');c.open=ov===''?null:cfR(ov);
  /* מספרים שמופיעים בהזמנות נשארים לזיהוי, והחדש ראשון */
  var keep=(c.phones||[]).slice(1);c.phones=(p?[telNum(p)]:[]).concat(keep.filter(function(x){return cfTel(x)!==cfTel(p)}));
  cfClose();save();toast('נשמר ✓')}
function cfMerge(id){
  var a=cfGet(id),b=cfGet(Number(val('cf_mg')));if(!a||!b||a===b){toast('בחר לקוח לאיחוד');return}
  if(!confirm('לאחד את התיק של '+b.name+' לתוך '+a.name+'?'))return;
  var kb=cfCalc(b),ka=cfCalc(a),man=function(c){return c.open!==null&&c.open!==undefined};
  if(man(a)||man(b))a.open=cfR(ka.open+kb.open);
  var cc=cfStore().cc;Object.keys(cc).forEach(function(i){if(cc[i].c===b.id)cc[i].c=a.id});
  if(b.stu)a.stu=(a.stu||[]).concat(b.stu);if(b.xp)a.xp=(a.xp||[]).concat(b.xp);
  S.orders.forEach(function(o){if(o.cid===b.id)o.cid=a.id});
  cfPays().concat(S.payments).forEach(function(p){if(p.cid===b.id)p.cid=a.id});
  (b.names||[]).forEach(function(n){cfAdopt(a,n,'')});(b.phones||[]).forEach(function(p){cfAdopt(a,'',p)});
  if(b.note)a.note=[a.note,b.note].filter(Boolean).join(' · ');
  cfStore().cust=cfList().filter(function(x){return x!==b});
  cfClose();save();toast('התיקים אוחדו ✓')}
function cfMoveAsk(oid){
  var o=findO(oid),c=o&&cfOf(o);if(!c)return;
  cfBox('<b class="cft">העברת הזמנה לתיק אחר</b><div class="mut">'+esc(o.name)+' · '+esc(cfOName(o))+' · '+cfD(o.date)+'. התשלומים שנזקפו להזמנה יעברו איתה.</div><label for="cf_mv" style="margin-top:8px">לאיזה לקוח</label><select id="cf_mv">'+cfList().filter(function(x){return x!==c}).map(function(x){return '<option value="'+x.id+'">'+esc(x.name)+((x.phones||[])[0]?' · '+esc(x.phones[0]):'')+'</option>'}).join('')+'<option value="new">לקוח חדש בשם '+esc(o.name)+'</option></select><button type="button" class="add" onclick="cfMoveGo('+oid+')">העברה</button>')}
function cfMoveGo(oid){
  var o=findO(oid),v=val('cf_mv');if(!o)return;
  var c=v==='new'?cfMake(o.name,''):cfGet(Number(v));if(!c)return;
  cfMove(o,c.id);cfClose();save();toast('ההזמנה עברה לתיק של '+c.name+' ✓')}

/* ---- מצב חשבון בוואטסאפ: נפתחת הודעה מוכנה, השליחה ידנית ---- */
function cfStmt(c){
  var L=['שלום '+c.name+', מצב החשבון שלך אצל עזרא הסופר נכון ל-'+cfD(today())+':',''],R=cfLedger(c),b=0;
  R.forEach(function(r){b=cfR(b+r.c-r.p);if(r.c)L.push(r.n+(r.s?' · '+r.s:'')+': '+cfM(r.c));if(r.p)L.push((r.c?'שולם על '+r.n:r.n+(r.s?' · '+r.s:''))+': −'+cfM(r.p))});
  L.push('',b>0?'נשאר לתשלום: '+cfM(b):b<0?'שולם מראש: '+cfM(-b):'הכול שולם. תודה!');return L.join('\n')}

/* ---- תצוגה ---- */
function cfD(d){var p=String(d||'').split('-');return p.length===3?Number(p[2])+'.'+Number(p[1])+'.'+p[0]:''}
function cfHay(c){return osNorm([c.name].concat(c.names||[]).join(' '))+' '+(c.phones||[]).map(telNum).join(' ')}
function cfBalT(b){return b>0?'נשאר לתשלום '+cfM(b):b<0?'שילם מראש '+cfM(-b):'הכול שולם'}
function cfBal(b){return '<span class="amt '+(b>0?'bad':'ok')+'">'+(b>0?cfM(b):b<0?'מראש '+cfM(-b):'שולם ✓')+'</span>'}
function cfOpenC(id){cfCur=id;if(tab!=='cust')setTab('cust');else render();window.scrollTo(0,0)}
function cfSearch(v){cfQ=v;var l=document.getElementById('cf_list');if(l)l.innerHTML=cfRows()}
/* "שולם" רק כשבאמת נרשם כסף. הזמנה בלי מחיר אינה שולמה */
function cfBal0(x){if(x.t)return cfBal(x.t);var A=x.k.old.concat(x.k.now);if(A.some(function(o){return !(owed(o)>0)}))return '<span class="amt">חסר מחיר</span>';
  var q=cfQCalc(x.c);return x.k.paid>0||q.paid>0||A.some(function(o){return (o.paid||0)>0})?cfBal(0):'<span class="amt mut">אין חוב</span>'}
function cfRows(){
  var q=osNorm(cfQ),ix=cfIx(),L=cfList().map(function(c){return {c:c,k:cfCalc(c,ix),t:cfTot(c,ix)}}).filter(function(x){return !q||cfHay(x.c).indexOf(q)>-1});
  L.sort(function(a,b){return (b.t>0)-(a.t>0)||b.t-a.t||a.c.name.localeCompare(b.c.name,'he')});
  if(!L.length)return '<div class="empty">'+(q?'לא נמצא לקוח כזה':'עוד אין לקוחות. תיק נפתח לבד עם ההזמנה הראשונה  או עם השיעור הראשון.')+'</div>';
  var hid=q?[]:L.filter(function(x){return !x.t}),vis=q||cfShowZero?L:L.filter(function(x){return x.t});
  return vis.map(function(x){var n=x.k.old.length+x.k.now.length;return '<button type="button" class="cfrow" onclick="cfOpenC('+x.c.id+')"><span class="cfn"><b>'+esc(x.c.name)+'</b><span class="mut">'+cfCount(x.c,n)+((x.c.phones||[])[0]?' · <span dir="ltr">'+esc(x.c.phones[0])+'</span>':'')+'</span></span>'+cfBal0(x)+'</button>'}).join('')+
   (hid.length?'<button type="button" class="x" style="width:100%;margin-top:10px" onclick="cfShowZero=!cfShowZero;cfSearch(cfQ)">'+(cfShowZero?'להסתיר מי שאין לו חוב':'עוד '+(hid.length===1?'לקוח אחד בלי חוב פתוח':hid.length+' לקוחות בלי חוב פתוח'))+'</button>':'')}
/* ---- הנהלת חשבונות: לשוניות, רשימת לקוחות וכרטיס חשבון ---- */
var CF_TABS=[['cust','לקוחות'],['pay','תשלומים'],['cash','הכנסות'],['buys','הוצאות'],['bill','חיוב מוסד']];
function cfTabs(tb){
  if(tb==='income'||tb==='sum')tb='cash';if(!CF_TABS.some(function(x){return x[0]===tb}))return '';
  return '<div class="cftabs" role="navigation" aria-label="הנהלת חשבונות">'+CF_TABS.map(function(x){return '<button type="button"'+(x[0]===tb?' aria-current="page"':'')+' onclick="h3Go(\''+x[0]+'\')">'+x[1]+'</button>'}).join('')+'</div>'}
function viewCust(){
  cfEnsure();
  var c=cfCur&&cfGet(cfCur);if(c)return cfView(c);cfCur=0;
  var tot=0,n=0,ix=cfIx();cfList().forEach(function(x){var b=cfTot(x,ix);if(b>0){tot=cfR(tot+b);n++}});
  var m=today().slice(0,7),got=cfR(incomeData().rows.filter(function(r){return r.date.slice(0,7)===m}).reduce(function(a,r){return a+Number(r.amount||0)},0));
  var h='<div class="stats"><div class="stat"><span class="mut">חייבים לי</span><b class="'+(tot?'bad':'ok')+'">'+cfM(tot)+'</b></div><div class="stat"><span class="mut">התקבל החודש</span><b>'+cfM(got)+'</b></div></div>';
  h+='<button class="add" style="margin:0 0 14px" onclick="cfPay()">קיבלתי תשלום</button>';
  var np=S.orders.filter(function(o){return o.status!=='נמסר'&&!(owed(o)>0)});
  h+='<div class="card" data-nofold="1"><b>לקוחות</b>'+(cfList().length>5?'<div style="margin:6px 0"><label for="cf_q">חיפוש לפי שם או טלפון</label><input id="cf_q" type="search" autocomplete="off" value="'+esc(cfQ)+'" oninput="cfSearch(this.value)"></div>':'')+'<div id="cf_list">'+cfRows()+'</div></div>';
  if(np.length)h+='<details class="cftodo"><summary>הזמנות בלי מחיר ('+np.length+')</summary><div class="card" data-nofold="1">'+np.map(function(o){return '<div class="row cfnp"><div><b>'+esc(o.name)+'</b><span class="mut">'+esc(cfOName(o))+' · '+cfD(o.date)+'</span></div><button class="x" onclick="editOrder('+o.id+')">הוספת מחיר</button></div>'}).join('')+'</div></details>';
  return h}
function cfNum(v){return (v<0?'−':'')+Math.abs(Number(v)||0).toLocaleString('en-US')}
var cfLed=[];
/* כרטיס חשבון: מה צריך לשלם (c) ומה שולם (p). בלי חודשים ובלי תאריך התחלה */
function cfLedger(c,k,q){
  k=k||cfCalc(c);q=q||cfQCalc(c);var L=[],P=[];
  if(k.open)L.push({t:'open',n:'חוב ישן',s:'',c:k.open>0?k.open:0,p:k.open<0?-k.open:0});
  q.groups.forEach(function(g){L.push({t:'les',key:g.key,n:g.n,s:(g.k===1?'שיעור אחד':g.k+' שיעורים')+(g.zero?' · '+g.zero+' בלי מחיר':''),c:g.a,p:g.pa})});
  k.now.slice().sort(function(a,b){return a.date<b.date?-1:1}).forEach(function(o){L.push({t:'ord',o:o,n:cfOName(o),s:cfD(o.date)+(owed(o)>0?'':' · בלי מחיר'),c:cfR(owed(o)),p:cfBase(o)})});
  k.fut.forEach(function(o){var b=cfBase(o);if(b)L.push({t:'ord',o:o,n:cfOName(o),s:'הזמנה עתידית',c:0,p:b})});
  k.rows.filter(function(r){return r.k&&r.pid}).concat(q.rows).forEach(function(r){P.push({t:r.pid?'pay':'adv',d:r.d,pid:r.pid,ol:r.ol,tx:r.tx,to:r.to,n:r.pid?'תשלום':'מקדמה',s:[cfD(r.d),r.tx&&r.tx!=='תשלום'?r.tx:''].filter(Boolean).join(' · '),c:0,p:cfR(-r.amt)})});
  return L.concat(P.sort(function(a,b){return a.d<b.d?-1:a.d>b.d?1:0}))}
/* שיעורים פרטיים שסומנו "שולם" ובנוסף נרשם עליהם תשלום: הכסף נספר פעמיים */
function cfPL(c){var m=cfCC();return cfScope(c).filter(function(l){return !(cfIsI(l.course)&&m[l.course])&&lc(l)>0})}
function cfDbl(c,q,tb){var pay=cfR(q.rows.filter(function(r){return r.pid}).reduce(function(a,r){return a-r.amt},0)),L=cfPL(c),M=L.filter(function(l){return st(l)==='paid'}),h='';
  if(tb<0&&L.length){var p=lc(L.sort(function(a,b){return a.date<b.date?1:-1})[0]),n=p>0?Math.floor(cfR(-tb/p)):0;if(n)h+='<div class="mut" style="margin:-4px 0 10px">מספיק לעוד '+(n===1?'שיעור אחד':n+' שיעורים')+' של '+cfM(p)+'</div>'}
  if(pay>0&&M.length)h+='<div class="cfwarn"><b>אולי נספר פעמיים</b><div>'+(M.length===1?'שיעור אחד מסומן':M.length+' שיעורים מסומנים')+' "שולם" ('+cfM(M.reduce(function(a,l){return a+lc(l)},0))+'), ובנוסף נרשמו תשלומים של '+cfM(pay)+'. אם התשלומים כוללים את '+(M.length===1?'השיעור הזה':'השיעורים האלה')+':</div><button type="button" class="x" onclick="cfDblFix('+c.id+')">התשלום כולל אותם, לתקן</button></div>';
  return h}
function cfDblFix(id){var c=cfGet(id);if(!c)return;var M=cfPL(c).filter(function(l){return st(l)==='paid'});if(!M.length)return;
  if(!confirm('להוריד את הסימון "שולם" מ-'+M.length+' שיעורים? התשלומים שרשמת יכסו אותם, וההפרש יישאר כתשלום מראש.'))return;
  M.forEach(function(l){l.status='open'});save();toast('תוקן ✓')}
function cfView(c){
  var k=cfCalc(c),q=cfQCalc(c),ph=(c.phones||[])[0]||'',w=waNum(ph),L=cfLed=cfLedger(c,k,q),C=0,P=0;
  L.forEach(function(r){C=cfR(C+r.c);P=cfR(P+r.p)});var tb=cfR(C-P);
  var h='<button class="x" style="margin-bottom:12px" onclick="cfOpenC(0)">לכל הלקוחות</button>';
  h+='<div class="card" data-nofold="1"><b class="cfname">'+esc(c.name)+'</b>'+(ph?'<div class="mut"><a href="tel:'+telNum(ph)+'" dir="ltr">'+esc(ph)+'</a></div>':'')+(c.note?'<div class="mut">'+esc(c.note)+'</div>':'')+
   '<div class="cfbig"><span class="mut">'+(tb<0?'שילם מראש, לחיובים הבאים':'נשאר לתשלום')+'</span><b class="'+(tb>0?'bad':'ok')+'">'+cfM(Math.abs(tb))+'</b></div>'+
   cfDbl(c,q,tb)+'<button class="add" onclick="cfPay('+c.id+')">הזנת תשלום</button>'+
   '<div class="cfacts">'+(w?'<a class="x" target="_blank" rel="noopener" href="https://wa.me/'+w+'?text='+encodeURIComponent(cfStmt(c))+'">שליחת מצב חשבון</a>':'')+'<button class="x" onclick="cfMore('+c.id+')">פעולות ופרטים</button></div></div>';
  if(k.free>0&&cfTargets(c).some(function(o){return o.date<=today()}))h+='<button class="cfnew" onclick="cfApply('+c.id+')"><b>יש '+cfM(k.free)+' על החשבון</b><span>זקיפה להזמנות</span></button>';
  h+='<div class="card" data-nofold="1"><b>כרטיס חשבון</b>'+(L.length?'<table class="cfT"><thead><tr><th>פירוט</th><th>לתשלום</th><th>שולם</th></tr></thead><tbody>'+
   L.map(function(r,i){return '<tr onclick="cfTap('+i+','+c.id+')"><td><button type="button">'+esc(r.n)+'</button>'+(r.s?'<small>'+esc(r.s)+'</small>':'')+'</td><td>'+(r.c?cfNum(r.c):'')+'</td><td class="ok">'+(r.p?cfNum(r.p):'')+'</td></tr>'}).join('')+
   '</tbody><tfoot><tr><td>סך הכול</td><td>'+cfNum(C)+'</td><td class="ok">'+cfNum(P)+'</td></tr></tfoot></table><div class="mut" style="margin-top:8px">לחיצה על שורה פותחת אותה לתיקון.</div>':'<div class="empty">אין הזמנות, שיעורים או תשלומים</div>')+'</div>';
  if(k.fut.length)h+='<div class="card" data-nofold="1"><b>הזמנות עתידיות</b><div class="mut">לא נכללות עד שיגיע תאריכן.</div>'+k.fut.map(cfORow).join('')+'</div>';
  return h}
function cfMore(id){
  var c=cfGet(id);if(!c)return;var b=function(f,n,s){return '<button type="button" class="cfpick" onclick="cfClose();'+f+'"><span class="cfn"><b>'+n+'</b>'+(s?'<span class="mut">'+s+'</span>':'')+'</span></button>'},L=cfCrsOf(c);
  cfBox('<b class="cft">'+esc(c.name)+'</b>'+b('cfNewOrder('+id+')','הזמנה חדשה')+b('plLesson('+((L[0]&&L[0].live&&L[0].id)||0)+')','הזנת שיעור')+b('cfEdit('+id+')','עריכת פרטים','שם, טלפון, חוב ישן ואיחוד עם לקוח אחר')+
   (S.courses.length?b('cfCrs('+id+')','קורסים של הלקוח',L.map(function(x){return esc(x.name)}).join(' · ')):''),'סגירה')}
/* לחיצה על שורה בכרטיס */
function cfTap(i,id){
  var r=cfLed[i],c=cfGet(id);if(!r||!c)return;
  if(r.t==='les'){cfLes(id,r.key);return}
  if(r.t==='ord'){var o=r.o,l=cfLeft(o),b=cfBase(o);cfBox('<b class="cft">'+esc(cfOName(o))+'</b><div class="mut">'+cfD(o.date)+' · '+esc(o.status||'הוזמן')+'</div><div class="cfprev">מחיר <b>'+cfM(owed(o))+'</b><br>'+(l>0?'נשאר <b>'+cfM(l)+'</b>':owed(o)>0?'שולם ✓':'עוד אין מחיר')+'</div>'+(l>0?'<button type="button" class="add" onclick="cfPay('+id+','+o.id+')">תשלום על ההזמנה</button>':'')+
    (b?'<div class="grid" style="margin-top:10px">'+field('cf_bs','שולם בהזמנה, לתיקון ₪','number','inputmode="decimal" min="0" value="'+b+'"')+'<button type="button" class="x" onclick="cfBaseSave('+o.id+')">עדכון</button></div>':'')+
    '<div class="cfacts"><button class="x" onclick="cfClose();cfGoOrder('+o.id+')">פתיחת ההזמנה</button><button class="x" onclick="cfMoveAsk('+o.id+')">לתיק אחר</button></div>','סגירה');return}
  if(r.t==='pay'){cfBox('<b class="cft">תשלום '+cfM(r.p)+'</b><div class="mut">'+esc(r.s)+'</div>'+(r.to&&r.to.length?'<div class="cfprev">עבור: '+esc(r.to.join(', '))+'</div>':'')+(r.ol?'<button type="button" class="add" onclick="cfClose();cfUnp('+id+','+r.pid+')">לא של הלקוח הזה</button>':'')+'<button type="button" class="'+(r.ol?'x" style="width:100%;margin-top:10px':'add')+'" onclick="cfDelAsk('+r.pid+')">מחיקת התשלום</button>','סגירה');return}
  if(r.t==='adv'){cfBox('<b class="cft">מקדמה '+cfM(r.p)+'</b><div class="mut">'+esc(r.s)+'</div><button type="button" class="add" onclick="cfClose();h3Go(\'bill\')">למסך החיוב, לעריכה</button>','סגירה');return}
  cfEdit(id)}
function cfBaseSave(oid){var o=findO(oid),v=cfR(val('cf_bs'));if(!o||v<0)return;o.paid=cfR(v+cfLinked(o));cfIncDel(o,{id:-1,amount:-1});cfClose();save();toast('עודכן ✓')}
function cfDelAsk(pid){if(!confirm('למחוק את התשלום?'))return;cfDrop(pid);cfClose();save();toast('התשלום נמחק')}
function cfOBtns(o){return '<span class="cfob"><button class="x" onclick="cfClose();cfGoOrder('+o.id+')">פתיחה</button><button class="x" onclick="cfMoveAsk('+o.id+')">לתיק אחר</button></span>'}
function cfORow(o){var l=cfLeft(o);return '<div class="row cfl"><div><b>'+esc(cfOName(o))+'</b><span class="mut">'+cfD(o.date)+' · '+esc(o.status||'הוזמן')+'</span>'+cfOBtns(o)+'</div><div class="cfam"><span class="amt">'+cfM(owed(o))+'</span><span class="mut">'+(l>0?'נשאר '+cfM(l):owed(o)>0?'שולם':'אין מחיר')+'</span></div></div>'}
function cfGoOrder(id){setTab('orders');osOpen(id)}
function cfNewOrder(id){var c=cfGet(id);if(!c)return;pvNewOrder();var n=document.getElementById('o_name'),p=document.getElementById('o_phone');if(n)n.value=c.name;if(p)p.value=(c.phones||[])[0]||''}

/* ---- שיעורים ----
   קורס של מוסד: שעות × תעריף, פעם אחת ליום, כמו במסך חיוב מוסד. כל שיעור אחר: המחיר שנרשם בשיעור עצמו */
function cfCC(){return cfStore().cc}
function cfIsI(id){var x=course(Number(id)),l=cfCC()[id];return x?!!instOf(x):!!(l&&l.i)}
function cfCrsOf(c){var m=cfCC();return Object.keys(m).filter(function(i){return m[i].c===c.id}).map(function(i){var x=course(Number(i));return {id:Number(i),name:x?x.name:(m[i].n||'קורס')+' (נמחק)',live:!!x}})}
function cfHasC(c){var m=cfCC();return !!(c.stu&&c.stu.length)||Object.keys(m).some(function(i){return m[i].c===c.id})||S.payments.some(function(p){return p.for==='l'&&p.cid===c.id})}
function cfCustOf(id){var l=cfCC()[id];return l&&cfGet(l.c)}
function cfStrip(n){return String(n||'').replace(/\s*\(כולם\)\s*$/,'').trim()}
/* על שם מי השיעור: התלמיד, ובשיעור לכל הקורס התלמיד היחיד בו או שם הקורס */
function cfLN(l){var x=course(l.course),n=cfStrip(l.name);if(x&&(l.all||!n||osNorm(n)===osNorm('קבוצה'))){var s=x.students||[];return s.length===1?String(s[0]):x.name}return n||'ללא שם'}
function cfStuHas(c,n){var k=osNorm(n);return !!k&&(c.stu||[]).some(function(x){return osNorm(x)===k})}
function cfScope(c){var m=cfCC(),t0=today();return S.lessons.filter(function(l){if(!l.date||l.date>t0)return false;var o=m[l.course||0];if(o&&o.c)return o.c===c.id;if(o&&cfIsI(l.course))return false;return cfStuHas(c,cfLN(l))})}
/* כל מי שיש לו שיעורים או תשלומים מקבל תיק לבד. קורסים של אותו מוסד נכנסים לתיק אחד */
function cfAuto(){
  var m=cfCC(),t0=today(),ch=false,I={},taken={},has={};
  S.lessons.forEach(function(l){if(l.date&&l.date<=t0)has[l.course||0]=1});
  S.courses.forEach(function(x){var k=instOf(x);if(m[x.id]&&m[x.id].c&&k)I[k]=m[x.id].c;if(m[x.id]&&m[x.id].i!==!!k){m[x.id].i=!!k;ch=true}});
  S.courses.forEach(function(x){var k=instOf(x);if(!k||m[x.id]||!has[x.id])return;
    if(!I[k]){var G=S.courses.filter(function(y){return instOf(y)===k}).map(function(y){return y.name.replace(/\s*(שיעור|קבוצה)?\s*[א-ת]['׳]?\s*$/,'').trim()}),same=G[0]&&G.every(function(n){return osNorm(n)===osNorm(G[0])});
      I[k]=cfFindOrMake(imeta(k).name||(same?G[0]:x.name),'').id}
    m[x.id]={c:I[k],n:x.name,i:true};ch=true});
  cfList().forEach(function(c){(c.stu||[]).forEach(function(n){taken[osNorm(n)]=1})});
  S.lessons.forEach(function(l){if(!l.date||l.date>t0)return;var o=m[l.course||0];if(o&&(o.c||cfIsI(l.course)))return;var n=cfLN(l),k=osNorm(n);if(!k||taken[k])return;
    taken[k]=1;var c=cfFindOrMake(n,'');c.stu=(c.stu||[]).concat(n);ch=true});
  var seen={};S.payments.forEach(function(p){if(p.cid)return;var n=cfStrip(p.name),k=osNorm(n);if(!k||seen[k])return;seen[k]=1;
    if(cfResolve(n,'')||(p.for==='l'&&cfList().some(function(c){return cfNames(c)[k]})))return;cfMake(n,'');ch=true});
  return ch}
/* מעבר חד־פעמי מהשיטה עם תאריך ההתחלה: היתרה נשארת, בלי לספור פעמיים */
function cfMig(){
  if(!S.orders.length&&!S.lessons.length&&!S.payments.length)return false;
  var s=cfStore();if(s.v>=2)return false;var F=(S.cfg.cfrom||CF_START),ix=cfIx();
  cfList().forEach(function(c){
    if(c.open!==null&&c.open!==undefined&&c.open!==''){
      var a=0;(ix.o[c.id]||[]).forEach(function(o){if((o.date||'')<F)a+=owed(o)-cfBase(o)});(ix.p[c.id]||[]).forEach(function(p){if(!p.cid&&(p.date||'')<F)a-=Number(p.amount)||0});c.open=cfR(c.open-a)||null}
    if(c.openC&&!c.cs)c.open=cfR((c.open||0)+Number(c.openC))||null;
    delete c.openC;delete c.cs});
  Object.keys(s.cr).forEach(function(i){if(bill().rates[i]===undefined||bill().rates[i]==='')delete s.cr[i]});
  delete S.cfg.cfrom;s.v=2;return true}
/* שעות לפי חודש, באותם כללים של billHours: פעם אחת ליום, ושיעור משותף נספר פי 1.5 בקורס אחד */
function cfHours(id,from,to){
  var D={};
  S.lessons.forEach(function(l){var d=l.date||'';if((l.course||0)!==id||!d||d<from||d>to)return;
    if(l.joint&&jointPrimary(l)!==id)return;
    var x=D[d]||(D[d]={n:0,j:0,paid:true}),h=Number(l.hours)||1;
    if(l.joint)x.j=Math.max(x.j,h*1.5);else x.n=Math.max(x.n,h);
    if(st(l)!=='paid')x.paid=false});
  var M={};Object.keys(D).forEach(function(d){var m=d.slice(0,7),x=D[d],o=M[m]||(M[m]={h:0,ph:0,k:0});o.k++;o.h+=x.n+x.j;if(x.paid)o.ph+=x.n+x.j});
  return M}
/* אחרי שנקבע תעריף למוסד, חודש שהסתיים שומר אותו */
function cfRateM(id,m){var r=cfStore().cr[id];if(r&&r[m]!==undefined)return Number(r[m]);return rateOf({id:id})}
function cfFreeze(){
  var ch=false,now=today().slice(0,7),cr=cfStore().cr,cc=cfCC();
  Object.keys(cc).forEach(function(i){var v=bill().rates[i];if(!cc[i].c||v===undefined||v===''||!cfIsI(i))return;var M=cfHours(Number(i),'',today());
    Object.keys(M).forEach(function(m){if(m>=now||(cr[i]&&cr[i][m]!==undefined))return;(cr[i]=cr[i]||{})[m]=Number(v);ch=true})});
  return ch}
function cfSetRate(id,v){
  cfFreeze();var m=curMonth(),r=cfStore().cr[id];
  if(!r||r[m]===undefined)return false;
  r[m]=Number(v)>=0&&v!==''?Number(v):300;save();toast('התעריף עודכן ל'+billMonthName(m)+' בלבד');return true}
/* מקדמות ממסך חיוב מוסד נכנסות לתיק רק אם כל הקורסים המחוברים של אותו מוסד שייכים ללקוח הזה */
function cfInsts(c){var by={};S.courses.forEach(function(x){var k=instOf(x),o=cfCustOf(x.id);if(k&&o)(by[k]=by[k]||{})[o.id]=1});return Object.keys(by).filter(function(k){var o=Object.keys(by[k]);return o.length===1&&Number(o[0])===c.id})}
function cfNames(c){var N={};(c.names||[]).concat(c.stu||[]).forEach(function(n){N[osNorm(n)]=1});cfCrsOf(c).forEach(function(x){N[osNorm(x.name)]=1});delete N[''];return N}
function cfPMine(c,p,N){
  if(p.cid)return p.cid===c.id;
  if((c.xp||[]).indexOf(p.id)>-1)return false;
  var n=cfStrip(p.name),o=cfResolve(n,'');return o?o===c:!!N[osNorm(n)]}
function cfGroups(c){
  var G=[],m=cfCC(),by={};
  cfCrsOf(c).forEach(function(x){if(!cfIsI(x.id))return;var M=cfHours(x.id,'',today()),g={key:'c'+x.id,id:x.id,i:true,n:x.name,k:0,h:0,a:0,pa:0,zero:0};
    Object.keys(M).forEach(function(q){var r=cfRateM(x.id,q);g.k+=M[q].k;g.h+=M[q].h;g.a+=M[q].h*r;g.pa+=M[q].ph*r});if(g.k)G.push(g)});
  cfScope(c).forEach(function(l){if(cfIsI(l.course)&&m[l.course])return;var o=m[l.course||0],x=o&&o.c,n=x?((course(l.course)||{}).name||o.n+' (נמחק)'):cfLN(l),key=x?'c'+l.course:'s'+osNorm(n);
    var g=by[key];if(!g){g=by[key]={key:key,n:n===c.name?'שיעורים':n,k:0,h:0,a:0,pa:0,zero:0};G.push(g)}
    var a=lc(l);g.k++;g.h+=(Number(l.hours)||1)*(l.joint?1.5:1);g.a+=a;if(!a)g.zero++;if(st(l)==='paid')g.pa+=a});
  G.forEach(function(g){g.a=cfR(g.a);g.pa=cfR(g.pa)});return G}
function cfQCalc(c){
  var rows=[],chg=0,paid=0;if(!cfHasC(c)&&!S.payments.some(function(p){return p.for==='l'&&!p.cid}))return {groups:[],rows:[],bal:0,chg:0,paid:0};
  var G=cfGroups(c),N=cfNames(c),I=cfInsts(c);
  S.payments.forEach(function(p){if(p.for==='l'&&cfPMine(c,p,N))rows.push({d:p.date||'',k:1,amt:-cfR(p.amount),tx:[p.method,p.note].filter(Boolean).join(' · '),pid:p.id,ol:!p.grp})});
  (bill().adv||[]).forEach(function(a){if(a.rec&&a.rdate<=today()&&I.indexOf(a.inst)>=0)rows.push({d:a.rdate,k:1,amt:-cfR(a.amount),tx:[a.method,a.note].filter(Boolean).join(' · ')})});
  G.forEach(function(g){chg=cfR(chg+g.a);paid=cfR(paid+g.pa)});rows.forEach(function(r){paid=cfR(paid-r.amt)});
  return {groups:G,rows:rows,bal:cfR(chg-paid),chg:chg,paid:paid}}
function cfTot(c,ix){return cfR(cfCalc(c,ix).bal+cfQCalc(c).bal)}
function cfOwedAll(){try{cfEnsure()}catch(e){}var ix=cfIx();return cfR(cfList().reduce(function(a,c){return a+Math.max(0,cfTot(c,ix))},0))}
function cfCount(c,n){var k=cfGroups(c).reduce(function(a,g){return a+g.k},0),A=[];if(n)A.push(n===1?'הזמנה אחת':n+' הזמנות');if(k)A.push(k===1?'שיעור אחד':k+' שיעורים');return A.join(' · ')||'אין פעילות'}
function cfHasT(k){return !!(k.rows.length||k.old.length||k.now.length||k.fut.length||k.open)}
function cfBill(m){billMonth=m;setTab('bill');window.scrollTo(0,0)}

/* ---- השיעורים של שורה אחת בכרטיס: תיקון, מחיקה, מחיר וסימון ---- */
function cfLesL(c,key){var m=cfCC();return cfScope(c).filter(function(l){var o=m[l.course||0];return (o&&o.c?'c'+l.course:'s'+osNorm(cfLN(l)))===key}).sort(function(a,b){return a.date<b.date?1:a.date>b.date?-1:b.id-a.id})}
function cfLes(cid,key){
  var c=cfGet(cid),g=c&&cfGroups(c).filter(function(x){return x.key===key})[0];if(!g){cfClose();return}
  var L=cfLesL(c,key),q="'"+key.replace(/['"\\<>&]/g,'')+"'",op=L.filter(function(l){return st(l)!=='paid'}),pr={};cfLesK=key;L.forEach(function(l){pr[Number(l.price)||0]=1});
  var one=g.i?rateOf({id:g.id}):Object.keys(pr).length===1?Number(Object.keys(pr)[0]):'';
  cfBox('<b class="cft">'+esc(g.n)+'</b><div class="mut">'+(g.k===1?'שיעור אחד':g.k+' שיעורים')+' · '+cfH(g.h)+' · '+cfM(g.a)+'</div>'+
   '<div class="grid" style="margin-top:8px">'+field('cf_lr','מחיר לשעה לכל השיעורים ₪','number','inputmode="decimal" min="0" value="'+one+'"')+'<button type="button" class="x" onclick="cfLesR('+cid+')">עדכון מחיר</button></div>'+
   L.map(function(l){var x=course(l.course),p=st(l)==='paid';return '<div class="row cfl"><div><b>'+plDN(l.date)+'</b><span class="mut">'+cfH(Number(l.hours)||1)+(l.joint?' · משותף':'')+(g.i&&!l.all&&cfStrip(l.name)?' · '+esc(l.name):'')+(l.topic?' · '+esc(l.topic):'')+'</span><span class="cfob"><button class="x" onclick="cfClose();editLesson('+l.id+')">עריכה</button><button class="x" onclick="cfLesP('+cid+','+l.id+')">'+(p?'לא שולם':'שולם')+'</button><button class="x" onclick="cfLesD('+cid+','+l.id+')">מחיקה</button></span></div><div class="cfam"><span class="amt '+(p?'ok':'')+'">'+(g.i?'':lc(l)?cfM(lc(l)):'בלי מחיר')+'</span><span class="mut">'+(p?'שולם ✓':'')+'</span></div></div>'}).join('')+
   (op.length>1?'<button type="button" class="x" style="width:100%;margin-top:12px" onclick="cfLesP('+cid+',0)">כל השיעורים האלה כבר שולמו</button>':'')+
   '<div class="mut" style="margin-top:8px">אם רשמת את התשלום בכרטיס, לא צריך לסמן גם כאן.</div>','סגירה')}
var cfLesK='';
function cfH(h){return h===1?'שעה':fh(h)+' שעות'}
function cfLesP(cid,id){
  var c=cfGet(cid),key=cfLesK,L=c?cfLesL(c,key):[];if(!L.length)return;
  if(!id){if(!confirm('לסמן את כל '+L.length+' השיעורים כשולמו?'))return;L.forEach(function(l){l.status='paid'})}
  else{var l=findL(id);if(!l)return;var v=st(l)==='paid'?'open':'paid',g=cfIsI(l.course);
    /* במוסד החיוב הוא פעם אחת ליום, לכן כל הרישומים של אותו יום משתנים יחד */
    L.forEach(function(y){if(y===l||(g&&y.date===l.date))y.status=v})}
  save();cfLes(cid,key)}
function cfLesD(cid,id){var l=findL(id);if(!l||!confirm('למחוק את השיעור מ-'+cfD(l.date)+'?'))return;S.lessons=S.lessons.filter(function(x){return x!==l});save();cfLes(cid,cfLesK)}
function cfLesR(cid){
  var c=cfGet(cid),key=cfLesK,v=val('cf_lr'),g=c&&cfGroups(c).filter(function(x){return x.key===key})[0];if(!g)return;if(v===''||!(Number(v)>=0)){toast('כתוב מחיר לשעה');return}
  if(g.i){bill().rates[g.id]=Number(v);delete cfStore().cr[g.id];cfFreeze()}else cfLesL(c,key).forEach(function(l){if(st(l)!=='paid'||!Number(l.price))l.price=Number(v)});
  save();cfLes(cid,key);toast('המחיר עודכן ✓')}
function cfUnp(cid,pid){var c=cfGet(cid);if(!c)return;S.payments.forEach(function(p){if(p.id===pid&&!p.grp&&p.cid===cid)delete p.cid});c.xp=(c.xp||[]).concat(pid);save();toast('התשלום הוצא מהתיק, ונשאר ברשימת התשלומים')}
function cfCrs(cid,k){
  cfEnsure();var c=cid&&cfGet(cid),C=cfList().slice().sort(function(a,b){return a.name.localeCompare(b.name,'he')});
  if(!S.courses.length){toast('עוד אין קורסים. מוסיפים במסך שיעורים');return}
  var nm=k?imeta(k).name:'',hit=nm&&cfResolve(nm,'');
  cfBox('<b class="cft">'+(c?'הקורסים של '+esc(c.name):'חיבור קורסים ללקוח')+'</b>'+
   (c?'':'<label for="cf_cc">לקוח</label><select id="cf_cc" onchange="document.getElementById(\'cf_cnb\').style.display=this.value?\'none\':\'\'"><option value="">לקוח חדש</option>'+C.map(function(x){return '<option value="'+x.id+'"'+(hit===x?' selected':'')+'>'+esc(x.name)+((x.phones||[])[0]?' · '+esc(x.phones[0]):'')+'</option>'}).join('')+'</select><div id="cf_cnb" class="grid" style="margin-top:8px'+(hit?';display:none':'')+'">'+field('cf_cn','שם הלקוח','text','value="'+esc(nm||'')+'"','full')+field('cf_cp','טלפון (לא חובה)','tel','inputmode="tel"','full')+'</div>')+
   '<div style="margin-top:12px">'+S.courses.map(function(x){var o=cfCustOf(x.id),on=c?o===c:!!(k&&!o&&instOf(x)===k);return '<label class="cfck"><input type="checkbox" data-crs="'+x.id+'"'+(on?' checked':'')+'><span><b>'+esc(x.name)+'</b>'+(o&&o!==c?'<span class="mut">עכשיו אצל '+esc(o.name)+'</span>':'')+'</span></label>'}).join('')+'</div>'+
   '<div class="mut" style="margin-top:8px">קורס שבו כל תלמיד משלם לעצמו: להשאיר בלי סימון.</div><button type="button" class="add" onclick="cfCrsSave('+(c?c.id:0)+')">שמירה</button>')}
function cfCrsSave(cid){
  var B=[].slice.call(document.querySelectorAll('#cfbox [data-crs]')),on=B.filter(function(b){return b.checked}),c=cid&&cfGet(cid);
  if(!c){
    if(!on.length){toast('סמן לפחות קורס אחד');return}
    var v=val('cf_cc');
    if(v)c=cfGet(Number(v));else{var n=val('cf_cn'),p=val('cf_cp');if(!n){toast('חסר שם הלקוח');return}if(p&&!cfTel(p)){toast('מספר הטלפון לא תקין');return}c=cfFindOrMake(n,p)}
    if(!c)return}
  var cc=cfCC();
  B.forEach(function(b){var id=b.dataset.crs,x=course(Number(id));if(b.checked)cc[id]={c:c.id,n:x?x.name:''};else if(cid&&cc[id]&&cc[id].c===c.id)cc[id]={c:0,n:x?x.name:'',i:!!(x&&instOf(x))}});
  cfFreeze();cfClose();save();cfOpenC(c.id);toast('הקורסים נשמרו בתיק של '+c.name+' ✓')}
/* שורה בתוך הקורס, במסך שיעורים */
function cfCrsLine(id){var c=cfCustOf(id);return '<div class="cfacts" style="margin:0 0 10px">'+(c?'<button class="x" onclick="cfOpenC('+c.id+')">תיק לקוח: '+esc(c.name)+'</button>':'<button class="x" onclick="cfCrs(0)">חיבור ללקוח</button>')+'</div>'}

/* ---- תאריכי השיעורים בקורס עם תכנית (חח״ל, צעירי השלוחים): שינוי, ביטול והוספה, גם בעבר וגם בעתיד ----
   נשמר בתוך c.plan: mv (תאריך מקורי לתאריך חדש), add (שיעורים שנוספו), seg (ימי שיעור החל מתאריך).
   הגרסה הקודמת שומרת את השדות האלה ומתעלמת מהם. */
function plOther(c){var ab=planPair();return ab?(ab[0]===c?[0,3]:[2,4]):null}
function plDays(c){var s=c.plan.seg;if(s&&s.length)return s[s.length-1].days;return c.plan.lock?(plOther(c)||[]):((c.sched&&c.sched.days)||[1])}
function plCx(c){return planAllCancels(c)}
function planEdited(c,cal){
  var p=c.plan;if(!p||!((p.seg&&p.seg.length)||(p.add&&p.add.length)||(p.mv&&Object.keys(p.mv).length)))return cal;
  var L=(cal||[]).map(function(x){return Object.assign({},x)}),base=p.base||0,need=Math.max(0,p.target-base),cx=plCx(c);
  if(p.seg&&p.seg.length){
    var F=p.seg[0].from;L=L.filter(function(x){return x.d<F});
    for(var i=0;i<600&&L.length<need;i++){
      var d=addDaysIso(F,i),sg=null;p.seg.forEach(function(s){if(s.from<=d)sg=s});
      if(sg.days.indexOf(new Date(d+'T12:00:00').getDay())<0||cx.indexOf(d)>-1||(p.lock?ybOff(d):holBreak(d)))continue;
      L.push({d:d})}}
  var mv=p.mv||{},seen={};
  L.forEach(function(x){if(mv[x.d]){x.o=x.d;x.d=mv[x.d]}});
  (p.add||[]).forEach(function(d){L.push({d:d,ad:1})});
  L=L.filter(function(x){if(seen[x.d])return false;return seen[x.d]=true}).sort(function(a,b){return a.d<b.d?-1:1}).slice(0,need);
  L.forEach(function(x,j){x.n=base+j+1});return L}
function plFind(c,d){return (planCal(c)||[]).filter(function(x){return x.d===d})[0]}
function plHas(c,d){if(!c.plan)return null;var k=planCal(c);return k?k.some(function(x){return x.d===d}):null}
/* ביטול: שיעור שהוזז מתבטל לפי התאריך המקורי, ושיעור שנוסף פשוט מוסר */
function plCancel(c,d){
  var x=plFind(c,d),p=c.plan;if(!x||!(x.o||x.ad))return false;
  if(x.ad)p.add=p.add.filter(function(y){return y!==d});
  else{delete p.mv[x.o];c.cancel=c.cancel||[];if(c.cancel.indexOf(x.o)<0)c.cancel.push(x.o)}
  save();toast('השיעור בוטל');return true}
/* שינוי ימי השיעור: החל מהתאריך שנבחר, ומה שלפניו נשאר */
function plSeg(c,days,from){
  var p=c.plan;if(!p)return;var cur=plDays(c).slice().sort().join();
  if(!incomeDate(from))from=today();
  if(days.slice().sort().join()===cur)return;
  var s=(p.seg||[]).filter(function(x){return x.from<from});
  if(!p.lock&&!s.length)s=[{from:p.from&&p.from<from?p.from:(PLAN_START<from?PLAN_START:from),days:((c.sched&&c.sched.days)||[1]).slice()}].filter(function(x){return x.from<from});
  s.push({from:from,days:days.slice()});p.seg=s}
function plBtn(cid){return '<button class="add" style="width:100%;margin:8px 0" onclick="plOpen('+cid+')">עדכון שיעורים, גם שהיו</button>'}
var WDS=['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת'];
function plDN(d){return WDS[new Date(d+'T12:00:00').getDay()]+' · '+cfD(d)}
function plRec(cid,d){return S.lessons.filter(function(l){return l.course===cid&&l.date===d})[0]}
function plOpen(cid){
  var c=course(cid);if(!c||!c.plan)return;var t0=today(),L=planCal(c)||[],P=L.filter(function(x){return x.d<t0}).reverse(),F=L.filter(function(x){return x.d>=t0}),X=plCx(c).filter(function(d){return !L.some(function(x){return x.d===d})}).sort();
  var row=function(x){var r=plRec(cid,x.d);return '<button type="button" class="cfpick" onclick="plEdit('+cid+',\''+x.d+'\')"><span class="cfn"><b>שיעור '+x.n+' · '+plDN(x.d)+'</b><span class="mut">'+(x.o?'הוזז מ-'+cfD(x.o):x.ad?'נוסף':'')+(r?(x.o||x.ad?' · ':'')+'נרשם '+fh(Number(r.hours)||1)+' שעות':'')+'</span></span><span class="amt">שינוי</span></button>'};
  cfBox('<b class="cft">שיעורי '+esc(c.name)+'</b>'+
   '<div class="grid" style="margin-top:8px">'+field('pl_nd','הוספת שיעור בתאריך','date','value="'+t0+'"')+'<button type="button" class="add" style="margin:0" onclick="plAdd('+cid+')">הוספה</button></div>'+
   '<details style="margin-top:10px" open><summary>שיעורים שהיו ('+P.length+')</summary>'+(P.map(row).join('')||'<div class="empty">אין</div>')+'</details>'+
   '<details><summary>השיעורים הבאים ('+F.length+')</summary>'+F.map(row).join('')+'</details>'+
   (X.length?'<details><summary>שיעורים שבוטלו ('+X.length+')</summary>'+X.map(function(d){return '<div class="row"><b>'+plDN(d)+'</b><button class="x" onclick="plBack('+cid+',\''+d+'\')">שחזור</button></div>'}).join('')+'</details>':''),'סגירה')}
function plEdit(cid,d){
  var c=course(cid),x=c&&plFind(c,d);if(!x)return;var r=plRec(cid,d);
  cfBox('<b class="cft">שיעור '+x.n+' · '+plDN(d)+'</b><div class="mut">'+esc(c.name)+'</div><div class="grid" style="margin-top:8px">'+field('pl_d','התאריך הנכון','date','value="'+d+'"','full')+'</div><button type="button" class="add" onclick="plMove('+cid+',\''+d+'\')">שמירת התאריך</button>'+
   (r?'<button type="button" class="x" style="width:100%;margin-top:10px" onclick="cfClose();editLesson('+r.id+')">עריכת השעות והפרטים שנרשמו</button>':d<=today()?'<button type="button" class="x" style="width:100%;margin-top:10px" onclick="plLesson('+cid+',\''+d+'\')">הזנת שיעור לתאריך הזה</button>':'')+
   '<button type="button" class="x" style="width:100%;margin-top:10px" onclick="plOff('+cid+',\''+d+'\')">'+(d<today()?'השיעור לא התקיים':'ביטול השיעור')+'</button>','סגירה')}
function plMove(cid,d){
  var c=course(cid),x=c&&plFind(c,d),n=val('pl_d'),p=c&&c.plan;if(!x)return;
  if(!incomeDate(n)){toast('בחר תאריך');return}if(n===d){plOpen(cid);return}
  if(plFind(c,n)){toast('כבר יש שיעור בתאריך הזה');return}
  if(x.ad)p.add=p.add.map(function(y){return y===d?n:y});
  else{var o=x.o||d;p.mv=p.mv||{};if(n===o)delete p.mv[o];else p.mv[o]=n}
  /* רישום שכבר קיים לאותו שיעור עובר איתו, כדי שהחיוב יהיה בחודש הנכון */
  var R=S.lessons.filter(function(l){return l.course===cid&&l.date===d});R.forEach(function(l){l.date=n});
  save();plOpen(cid);toast(R.length?'התאריך עודכן, גם ברישום השיעור ✓':'התאריך עודכן ✓')}
function plOff(cid,d){
  var c=course(cid);if(!c)return;
  if(plRec(cid,d)&&!confirm('לשיעור הזה יש רישום שעות, והוא נשאר בחיוב. לבטל רק את התאריך?'))return;
  if(!plCancel(c,d)){c.cancel=c.cancel||[];if(c.cancel.indexOf(d)<0)c.cancel.push(d);save();toast('השיעור בוטל')}
  plOpen(cid)}
function plBack(cid,d){restoreLesson(cid,d);plOpen(cid)}
function plAdd(cid){
  var c=course(cid),d=val('pl_nd');if(!c)return;if(!incomeDate(d)){toast('בחר תאריך');return}
  if(plFind(c,d)){toast('כבר יש שיעור בתאריך הזה');return}
  c.cancel=c.cancel||[];
  if(c.cancel.indexOf(d)>-1)c.cancel=c.cancel.filter(function(y){return y!==d});
  if(!plFind(c,d)){c.plan.add=(c.plan.add||[]).concat(d)}
  save();plOpen(cid);toast('השיעור נוסף ✓')}

/* ---- הזנת שיעור ממסך הבית ---- */
function plLesson(cid,d){
  if(!S.courses.length){toast('עוד אין קורסים. מוסיפים במסך שיעורים');return}
  d=d||today();if(!cid){var td=S.courses.filter(function(c){return plHas(c,d)})[0],last=S.lessons.filter(function(l){return course(l.course)})[0];cid=td?td.id:last?last.course:S.courses[0].id}
  cfBox('<b class="cft">הזנת שיעור</b><div class="grid" style="margin-top:8px"><div class="full"><label for="pl_c">קורס</label><select id="pl_c" onchange="document.getElementById(\'pl_p\').value=plPrice(Number(this.value))">'+S.courses.map(function(c){return '<option value="'+c.id+'"'+(c.id===cid?' selected':'')+'>'+esc(c.name)+'</option>'}).join('')+'</select></div>'+
   field('pl_ld','תאריך','date','value="'+d+'"')+field('pl_h','שעות','number','inputmode="decimal" min="0.5" step="0.5" value="1"')+field('pl_p','מחיר לשעה ₪','number','inputmode="decimal" min="0" value="'+plPrice(cid)+'"','full')+field('pl_t','מה לימדתי (לא חובה)','text','','full')+
   '<div class="full"><label class="cfck" style="border:0"><input type="checkbox" id="pl_j"><span>שיעור משותף לשני קורסים (×1.5)</span></label></div></div>'+
   '<button type="button" class="add" onclick="plLessonSave()">שמירת השיעור</button><button type="button" class="x" style="width:100%;margin-top:10px" onclick="cfClose();h3Go(\'quick\')">צילום עבודות של תלמידים</button>')}
function plPrice(id){var v=bill().rates[id];if(v!==undefined&&v!=='')return Number(v);var L=S.lessons.filter(function(l){return l.course===id&&Number(l.price)>0}).sort(function(a,b){return a.date<b.date?1:-1});return L[0]?Number(L[0].price):''}
function plLessonSave(){
  var c=course(Number(val('pl_c'))),d=val('pl_ld'),h=Number(val('pl_h'));if(!c)return;
  if(!incomeDate(d)){toast('בחר תאריך');return}if(!(h>0&&h<=24)){toast('כתוב כמה שעות');return}
  if(plRec(c.id,d)&&!confirm('כבר רשום שיעור ל'+c.name+' בתאריך הזה. לרשום עוד אחד?'))return;
  S.lessons.unshift({id:Date.now(),date:d,course:c.id,name:c.name+' (כולם)',all:true,plan:0,topic:val('pl_t'),price:Number(val('pl_p'))||0,hours:h,wrote:'',status:'open',imgs:[],joint:!!document.getElementById('pl_j').checked});
  cfClose();save();toast('השיעור נשמר ✓')}

/* ---- עריכת מקדמה שכבר נרשמה ---- */
function advEdit(id){
  var a=(bill().adv||[]).filter(function(x){return x.id===id})[0];if(!a)return;
  cfBox('<b class="cft">עריכת מקדמה · '+esc(instName(a.inst))+'</b><div class="grid" style="margin-top:8px">'+field('ae_d','תאריך חשבונית','date','value="'+esc(a.date||'')+'"')+field('ae_a','סכום ₪','number','inputmode="decimal" value="'+esc(a.amount)+'"')+
   '<div class="full"><label class="cfck" style="border:0"><input type="checkbox" id="ae_r"'+(a.rec?' checked':'')+'><span>הכסף התקבל</span></label></div>'+
   field('ae_rd','תאריך קבלת הכסף, או הצפי','date','value="'+esc(a.rdate||'')+'"')+field('ae_m','אמצעי תשלום','text','value="'+esc(a.method||'')+'"')+field('ae_n','הערה','text','value="'+esc(a.note||'')+'"','full')+'</div><button type="button" class="add" onclick="advEditSave('+id+')">שמירה</button>')}
function advEditSave(id){
  var a=(bill().adv||[]).filter(function(x){return x.id===id})[0],d=val('ae_d'),n=cfR(val('ae_a')),r=document.getElementById('ae_r').checked,rd=val('ae_rd');if(!a)return;
  if(!incomeDate(d)){toast('בחר תאריך חשבונית');return}if(!(n>0)){toast('סכום חסר');return}if(r&&!incomeDate(rd)){toast('חסר תאריך קבלת הכסף');return}
  /* שיוך הכנסות ידני של הסכום או התאריך הישן כבר לא נכון */
  if(S.income&&S.income['adv'+id]&&!S.income['adv'+id].exclude&&(cfR(a.amount)!==n||a.rdate!==rd))delete S.income['adv'+id];
  a.date=d;a.amount=n;a.rec=r;a.rdate=rd;a.method=r?val('ae_m'):'';a.note=val('ae_n');cfClose();save();toast('המקדמה עודכנה ✓')}
(function(){var go=window.h3Go;window.h3Go=function(t){if(t==='newles'){plLesson();return}if(t==='cust')cfCur=0;return go(t)}})();

/* ---- הזמנות חדשות מדף ההזמנות: נבדק לבד בפתיחה ובחזרה לאפליקציה ---- */
function cfPull(force){
  if(!adminKey()||!siteEndpoint())return;
  if(!force&&Date.now()-cfPullAt<120000)return;cfPullAt=Date.now();
  loadPending(function(d){
    if(!d||!d.ok)return;
    var n=(d.orders||[]).length,s=(d.signups||[]).length,ch=!cfSite||cfSite.n!==n||cfSite.s!==s;
    cfSite={n:n,s:s};if(ch&&cfIdle())render()},function(){})}
/* לא מרעננים מסך באמצע הקלדה */
function cfIdle(){var a=document.activeElement;return (tab==='home'||tab==='cust')&&!(a&&/^(INPUT|SELECT|TEXTAREA)$/.test(a.nodeName))}
document.addEventListener('visibilitychange',function(){if(!document.hidden)cfPull()});
window.addEventListener('online',function(){cfPull(true)});
function cfSiteText(){if(!cfSite||!(cfSite.n+cfSite.s))return '';return [cfSite.n?(cfSite.n===1?'הזמנה חדשה אחת':cfSite.n+' הזמנות חדשות'):'',cfSite.s?(cfSite.s===1?'נרשם אחד לקורס':cfSite.s+' נרשמים לקורס'):''].filter(Boolean).join(' · ')}
/* שורה במסך הבית */
function cfHome(){
  /* פניות חדשות מוצגות במסך הבית על ידי האפליקציה עצמה */
  var tot=cfOwedAll();
  return '<button type="button" class="cfhome" onclick="h3Go(\'cust\')"><b>חייבים לי</b><span>'+(tot>0?cfM(cfR(tot)):'אין יתרות פתוחות')+'</span></button>'}
/* בחלון "מהאתר": האם זה לקוח מוכר */
function cfSiteKnown(o){
  var c=cfResolve(o.name,o.phone);if(!c)return '<div class="mut">לקוח חדש. ייפתח לו תיק</div>';
  return '<div class="mut">לקוח קיים: '+esc(c.name)+' · '+cfBalT(cfCalc(c).bal)+'</div>'}
(function(){
  var s=document.createElement('style');s.textContent=
  '#cfbox{position:fixed;inset:0;z-index:57;display:none;align-items:flex-end;justify-content:center;background:var(--d-scrim);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}'+
  '#cfbox label{margin-top:4px}#cfbox .add{width:100%;margin-top:14px}#cfbox summary{cursor:pointer;min-height:44px;display:flex;align-items:center}.cft{font-size:19px;display:block}'+
  '.cfck{display:flex!important;align-items:center;gap:12px;min-height:52px;margin:0!important;border-bottom:1px solid var(--line);font-size:16px;color:inherit;cursor:pointer}.cfck input{width:22px;height:22px;flex:none}.cfck .mut{display:block}'+
  '.cftabs{display:flex;gap:4px;margin:0 0 14px;padding:4px;border:1px solid var(--d-bd);border-radius:16px;background:var(--d-fbc)}.cftabs button{flex:1 1 auto;min-width:0;min-height:44px;padding:0 4px;border:0;border-radius:12px;background:none;color:var(--d-mu);font:inherit;font-size:13px;cursor:pointer}.cftabs button[aria-current]{background:var(--d-fab);color:var(--d-fabtx);font-weight:700}@media(max-width:350px){.cftabs{gap:1px;padding:2px}.cftabs button{font-size:11.5px;padding:0 2px}}'+
  '.cfT{width:100%;border-collapse:collapse;margin-top:8px;font-size:14px;font-variant-numeric:tabular-nums}.cfT th{font-size:12.5px;font-weight:500;color:var(--d-mu);text-align:left;padding:6px 0 6px 4px;border-bottom:1px solid var(--line)}.cfT th:first-child{text-align:right}.cfT td{padding:10px 0 10px 4px;text-align:left;vertical-align:top;border-bottom:1px solid var(--line);white-space:nowrap}.cfT td:first-child{text-align:right;white-space:normal;overflow-wrap:anywhere;padding-left:8px}.cfT tbody tr{cursor:pointer}.cfT td button{display:block;padding:0;border:0;background:none;color:inherit;font:inherit;font-weight:700;text-align:right;cursor:pointer}.cfT small{display:block;font-size:12.5px;color:var(--d-mu);margin-top:2px}.cfT tfoot td{font-weight:700;border-bottom:0}'+
  '.cftodo{margin:0 0 14px}.cftodo>summary{cursor:pointer;min-height:48px;display:flex;align-items:center;padding:0 18px;font-weight:700}'+
  '.dzsep{grid-column:1/-1;justify-self:stretch;border-top:1px solid rgba(255,255,255,.35);padding-top:12px;text-align:center;color:#fff;font-size:15px}'+
  'html #h3n .nav .item{flex-direction:column;gap:3px;width:66px;height:56px}#h3n .nav .item small{font-size:11px;font-weight:500;line-height:1.1;white-space:nowrap}'+
  '.cfprev{margin-top:10px;font-size:15px;line-height:1.7}'+
  '.cfrow,.cfpick{display:flex;width:100%;justify-content:space-between;align-items:center;gap:12px;min-height:56px;padding:10px 0;border:0;border-bottom:1px solid var(--line);background:none;color:inherit;font:inherit;text-align:right;cursor:pointer}.cfrow:last-of-type{border-bottom:0}'+
  '.cfn{min-width:0;overflow-wrap:anywhere}.cfn b,.cfn .mut{display:block}'+
  '.cfname{font-size:22px;overflow-wrap:anywhere}.cfbig{margin:12px 0 4px}.cfbig span{display:block}.cfbig b{font-size:34px;line-height:1.15}'+
  '.cfwarn{border:1px solid var(--gold);border-radius:14px;padding:10px 12px;margin:0 0 12px;font-size:14px}.cfwarn .x{margin-top:8px}.cfsum{display:flex;flex-wrap:wrap;gap:4px 16px;font-size:14px;margin-bottom:6px}.cfacts{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}.cfacts a.x{text-decoration:none}'+
  '#app .cfl{align-items:flex-start}.cfl>div:first-child{min-width:0;overflow-wrap:anywhere}.cfl .mut{display:block}.cfam{text-align:left;white-space:nowrap}.cfob{display:flex;gap:6px;margin-top:6px}.cfob .x,.cfl .x{font-size:13px;padding:0 12px}'+
  '.cfb,.cfob .x,.cfl .x,.cfnp .x{white-space:nowrap;flex:none}'+
  '.cfnew,.cfhome{display:flex;width:100%;justify-content:space-between;align-items:center;gap:10px;min-height:54px;padding:10px 18px;margin:0 0 14px;border-radius:22px;font:inherit;font-size:15px;cursor:pointer;text-align:right}'+
  '#h3 .cfnew,#h3 .cfhome{padding:10px 18px;margin:0 0 14px}.cfnew{border:0;background:var(--d-fab);color:var(--d-fabtx)}.cfhome{border:1px solid var(--d-bd);background:var(--d-fbc);color:var(--d-tx)}.cfhome span{color:var(--d-mu)}';
  document.head.appendChild(s);
  render();setTimeout(function(){cfPull(true)},1500)})();

/* ---- מסך שיעורים מסודר: רשימת קורסים לפי מוסד/קבוצה/פרטי, ודף לכל קורס ---- */
var lsC=0,lsAll=false;
function lsN(n){return n===1?'תלמיד אחד':n?n+' תלמידים':'אין תלמידים עדיין'}
function lsD(d){try{var x=new Date(d+'T12:00:00');return WD[x.getDay()]+' '+x.getDate()+'.'+(x.getMonth()+1)}catch(e){return d}}
function lsSched(c){var s=c.sched;if(!s||!s.days||!s.days.length)return '';return s.days.slice().sort().map(function(d){return WD[d]}).join(' ו')+(s.start?' · '+s.start:'')}
function lsDates(cid){var c=course(cid);if(c&&!instOf(c))return S.lessons.filter(function(l){return (l.course||0)===cid&&l.date&&l.date<=today()}).length;var D={};S.lessons.forEach(function(l){if((l.course||0)===cid&&l.date&&l.date<=today())D[l.date]=1});return Object.keys(D).length}
function lsHeld(c){var cal=null;try{cal=c.plan&&c.plan.target&&typeof planCal==='function'?planCal(c):null}catch(e){}
  if(cal)return 'שיעור '+((c.plan.base||0)+cal.filter(function(x){return x.d<today()}).length)+' מתוך '+c.plan.target;
  var n=lsDates(c.id);return n?(n===1?'שיעור אחד':n+' שיעורים'):'עוד אין שיעורים'}
function lsNext(c){var n=[];try{n=courseNext(c,1)}catch(e){}return n&&n[0]?lsD(n[0]):''}
function lsRow(c){var sc=lsSched(c),nx=lsNext(c);
  return '<div class="row lsr" onclick="lsGo('+c.id+')"><div><b>'+esc(c.name)+'</b><span class="mut">'+[lsN(c.students.length),sc].filter(Boolean).join(' · ')+'</span><span class="mut">'+lsHeld(c)+(nx?' · הבא: '+esc(nx):'')+'</span></div><span class="lsa">‹</span></div>'}
function lsGo(id){lsC=id;lsAll=false;render();try{window.scrollTo(0,0)}catch(e){}}
function lsNew(){cfBox('<b class="cft">קורס חדש</b><div class="grid" style="margin-top:8px">'+field('c_new','שם הקורס','text','placeholder="למשל צעירי השלוחים"','full')+'</div><button type="button" class="add" onclick="lsNewSave()">הוספת הקורס</button>','ביטול')}
function lsNewSave(){var n=val('c_new').trim();if(!n)return;var id=Date.now();S.courses.push({id:id,name:n,students:[]});cfClose();lsC=id;save();toast('הקורס נוסף ✓')}
function lsDetails(c){var cid=c.id,ex=expTot(cid),h='';
    h+='<details class="csfold"><summary>תלמידים ('+c.students.length+')</summary>'+
    '<div style="margin-top:6px">'+c.students.map(function(n,i){return '<span class="chip"><span onclick="openStuC('+cid+','+i+')" style="cursor:pointer;text-decoration:underline dotted">'+esc(n)+'</span> '+xb('s'+cid+'_'+i,'delStu('+cid+','+i+')','×')+'</span>'}).join('')+'</div>'+
    '<div class="grid" style="margin-top:6px"><input id="cs_'+cid+'" placeholder="שם תלמיד" type="text"><button class="add" style="margin:0" onclick="addStu('+cid+')">הוסף תלמיד</button></div>'+
    '<div style="margin-top:4px"><button class="x" onclick="impOpen()">📥 ייבוא מספרים מרשימה</button></div></details>';
    h+='<details class="csfold"><summary>קניות לקורס'+(ex?' · '+money(ex):'')+psCourseTag(cid)+'</summary><div class="sub">'+
    S.expenses.filter(function(e){return e.course===cid}).map(function(e){return '<div class="row"><div><b>'+esc(e.note||'קנייה')+'</b><span class="mut">'+fdate(e.date)+'</span>'+psRow('e',e)+'</div><div style="text-align:left"><span class="amt">'+money(e.amount)+'</span><br>'+xb('e'+e.id,'delExp('+e.id+')','מחק')+'</div></div>'}).join('')+
    S.buys.filter(function(b){return b.course===cid}).map(function(b){return '<div class="row"><div><b>'+esc(b.note||bcatName(b.cat||'p'))+'</b><span class="mut">'+fdate(b.date)+' · מקושר מיומן הקניות</span>'+buySaleInfo(b)+psRow('b',b)+'</div><div><span class="amt">'+money(b.amount)+'</span><br><button class="x" onclick="setTab(&quot;buys&quot;)">לניהול בקניות</button></div></div>'}).join('')+
    '<div class="grid" style="margin-top:6px"><input id="ex_a'+cid+'" type="number" inputmode="decimal" placeholder="סכום ₪"><input id="ex_n'+cid+'" type="text" placeholder="מה קניתי"></div>'+psFields('xp'+cid)+'<button class="add" onclick="addExp('+cid+')">הוסף קנייה</button></div></details>';
    h+='<details class="csfold"><summary>תרגול ותכנית</summary>'+plansBlock(c)+'</details>';
    var nxL=courseNextLabel(c);
    h+='<details class="csfold"><summary>מערכת ושיעור הבא'+(nxL?' · '+nxL:'')+'</summary><div class="sub">'+(nxL?'<div class="row"><span>השיעור הבא</span><span class="amt">'+nxL+'</span></div>':'<div class="mut">לא נקבעה מערכת קבועה לקורס הזה</div>')+schedEditor(c)+upcomingLessons(c)+'</div></details>';
  return h}
function lsCov(){var cov={},m=cfCC();try{cfEnsure()}catch(e){}
  cfList().forEach(function(c){var q=cfQCalc(c),av=q.rows.reduce(function(a,r){return a-r.amt},0);if(!(av>0))return;
    cfScope(c).filter(function(l){return !(cfIsI(l.course)&&m[l.course])&&st(l)!=='paid'&&lc(l)>0}).sort(function(a,b){return a.date<b.date?-1:a.date>b.date?1:a.id-b.id}).some(function(l){var a=lc(l);if(av+0.001<a)return true;cov[l.id]=1;av=cfR(av-a)})});
  return cov}
function lsCourse(c){var cov=lsCov();
  var cid=c.id,real=cid!==0,all=S.lessons.filter(function(l){return inCourse(l,cid)}).sort(function(a,b){return a.date<b.date?1:a.date>b.date?-1:b.id-a.id});
  var sc=real?lsSched(c):'',nx=real?lsNext(c):'';
  var h='<button type="button" class="x lsback" onclick="lsGo(0)">→ כל הקורסים</button>';
  h+='<div class="card" data-nofold="1"><b class="lst">'+esc(c.name)+'</b>'+(real?'<div class="mut">'+[lsN(c.students.length),sc].filter(Boolean).join(' · ')+'</div><div class="lsp"><span>'+lsHeld(c)+'</span>'+(nx?'<span>הבא: '+esc(nx)+'</span>':'')+'</div>':'')+
    '<div class="lstop" style="margin:12px 0 0"><button type="button" class="add" onclick="plLesson('+cid+')">הזנת שיעור</button>'+(real?'<button type="button" class="x" onclick="atOpen('+cid+')">נוכחות</button>':'')+'</div></div>'+(real?atCard(c):'');
  h+=fxCard(c,all);
  var vis=lsAll?all:all.slice(0,8);
  h+='<div class="card" data-nofold="1"><b>שיעורים'+(all.length?' ('+all.length+')':'')+'</b>'+(vis.length?vis.map(function(l){var s=st(l),t=l.topic||l.wrote||'';
    return '<details class="csfold lsl"><summary><span>'+lsD(l.date)+(l.all||!real||c.students.length<2?'':' · '+esc(l.name))+(l.hours&&Number(l.hours)!==1?' · '+fh(Number(l.hours))+' שעות':'')+(t?'<i class="mut"> · '+esc(String(t).slice(0,40))+'</i>':'')+'</span><span class="lss s-'+(cov[l.id]?'paid':s)+'">'+(s==='paid'?'שולם':cov[l.id]?'שולם מראש':s==='invoiced'?'חשבונית':'פתוח')+'</span></summary>'+lessonRow(l)+'</details>'}).join(''):'<div class="empty">עוד אין שיעורים</div>')+
    (all.length>vis.length?'<button type="button" class="x" style="width:100%;margin-top:8px" onclick="lsAll=true;render()">כל '+all.length+' השיעורים</button>':'')+'</div>';
  if(real){h+='<div class="card" data-nofold="1"><b>פרטי הקורס</b>'+lsDetails(c)+'</div>';}
  var un=all.filter(function(l){return st(l)!=='paid'});
  h+='<div class="card" data-nofold="1"><b>כסף</b><div class="mut" style="margin:2px 0 8px">החשבון עצמו נמצא בהנהלת חשבונות.</div>'+(real?cfCrsLine(cid):'')+
    (un.length?'<div class="cfacts"><button class="x" onclick="invCourse('+cid+')">פרטי חשבונית</button>'+xb('g'+cid+'invoiced',"bulkCourse("+cid+",'invoiced')",'חשבונית לכל הפתוחים')+xb('g'+cid+'paid',"bulkCourse("+cid+",'paid')",'סמן הכל כשולם')+'</div>':'')+'</div>';
  if(real)h+='<div class="lsdel">'+xb('c'+cid,'delCourse('+cid+');lsC=0','מחיקת הקורס')+'</div>';
  return h}
viewLessons=(function(old){return function(){
  if(lsC){var c=lsC===-1?{id:0,name:'שיעורים בלי קורס',students:[]}:course(lsC);if(c)return lsCourse(c);lsC=0}
  var h='<div class="lstop"><button type="button" class="add" onclick="plLesson(0)">הזנת שיעור</button><button type="button" class="x" onclick="atOpen(0)">נוכחות</button><button type="button" class="x" onclick="lsNew()">קורס חדש</button></div>';
  if(typeof libCard==='function')h+=libCard();
  var I={},io=[],G=[],P=[];
  S.courses.forEach(function(c){var k=instOf(c);if(k){if(!I[k]){I[k]=[];io.push(k)}I[k].push(c)}else if(c.students.length===1)P.push(c);else G.push(c)});
  function card(t,L){return L.length?'<div class="card" data-nofold="1"><b class="lsh">'+esc(t)+'</b>'+L.map(lsRow).join('')+'</div>':''}
  io.forEach(function(k){h+=card(imeta(k).name||k,I[k])});h+=card('קבוצות',G);h+=card('פרטיים',P);
  if(!S.courses.length)h+='<div class="card" data-nofold="1"><div class="empty">עוד אין קורסים. מוסיפים ב"קורס חדש"</div></div>';
  var orph=S.lessons.filter(function(l){return inCourse(l,0)}).length;
  if(orph)h+='<div class="card" data-nofold="1"><div class="row lsr" onclick="lsGo(-1)"><div><b>שיעורים בלי קורס</b><span class="mut">'+orph+' רישומים</span></div><span class="lsa">‹</span></div></div>';
  h+='<div class="lsk">כלים</div>'+ntcCard()+stuCard()+masterBlock();
  return h}})(viewLessons);
(function(){var s=document.createElement('style');s.textContent=
  '.lstop{display:flex;gap:10px;margin:0 0 14px}.lstop .add{flex:1;margin:0}.lstop .x{margin:0;padding:0 18px}'+
  '#app .lsr{cursor:pointer;align-items:center}.lsr .mut{display:block}.lsa{color:var(--gold);font-size:24px;line-height:1;padding:0 4px}'+
  '.lsh{display:block;color:var(--gold);margin-bottom:2px}.lst{font-size:22px;display:block}.lsp{display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:8px;font-weight:600}'+
  '.lsback{margin:0 0 12px}.lsk{margin:18px 4px 8px;color:var(--mut,#8a7a66);font-size:14px}.lsdel{text-align:center;margin:6px 0 18px}'+
  '.lsl>summary{display:flex;justify-content:space-between;gap:8px;align-items:center}.lsl>summary>span:first-child{min-width:0;overflow-wrap:anywhere}.lsl i{font-style:normal}'+
  '.lss{font-size:13px;border-radius:10px;padding:1px 8px;white-space:nowrap;border:1px solid var(--line)}.lss.s-paid{color:var(--ok,#2e7d32)}.lss.s-open{color:var(--gold)}';
  document.head.appendChild(s)})();

/* ---- נוכחות בכיתה ---- */
function atS(){if(!S.cfg||typeof S.cfg!=='object')S.cfg={};var a=S.cfg.att;if(!a||typeof a!=='object'||Array.isArray(a))a=S.cfg.att={};return a}
function atOpen(cid,d){
  if(!S.courses.length){toast('עוד אין קורסים');return}d=d||today();
  if(!cid){var td=S.courses.filter(function(c){try{return plHas(c,d)}catch(e){return false}})[0];cid=td?td.id:(lsC>0?lsC:S.courses[0].id)}
  var c=course(cid);if(!c)return;var rec=(atS()[cid]||{})[d],has=Array.isArray(rec);
  cfBox('<b class="cft">נוכחות</b><div class="grid" style="margin-top:8px"><div class="full"><label for="at_c">קורס</label><select id="at_c" onchange="atOpen(Number(this.value),val(\'at_d\'))">'+S.courses.map(function(x){return '<option value="'+x.id+'"'+(x.id===cid?' selected':'')+'>'+esc(x.name)+'</option>'}).join('')+'</select></div>'+
    field('at_d','תאריך','date','value="'+d+'" onchange="atOpen('+cid+',this.value)"','full')+'</div>'+
    (c.students.length?'<div class="mut" style="margin:8px 0 4px">מי נמצא בכיתה</div><div id="at_l">'+c.students.map(function(n,i){var on=has?rec.indexOf(n)>=0:true;return '<label class="cfck"><input type="checkbox" data-n="'+esc(n)+'"'+(on?' checked':'')+'><span>'+esc(n)+'</span></label>'}).join('')+'</div>':'<div class="empty">אין עדיין תלמידים בקורס</div>')+
    '<div class="grid" style="margin-top:8px">'+field('at_new','תלמיד חדש בכיתה (לא חובה)','text','','full')+'</div>'+
    '<button type="button" class="add" onclick="atSave('+cid+')">שמירת הנוכחות</button>'+(has?'<button type="button" class="x" style="width:100%;margin-top:10px" onclick="atDel('+cid+',\''+d+'\')">מחיקת הנוכחות של היום הזה</button>':''))}
function atSave(cid){var c=course(cid),d=val('at_d');if(!c)return;if(!incomeDate(d)){toast('בחר תאריך');return}
  var L=[].slice.call(document.querySelectorAll('#at_l input:checked')).map(function(x){return x.dataset.n}),nw=val('at_new').trim();
  if(nw){if(c.students.indexOf(nw)<0)c.students.push(nw);L.push(nw)}
  var a=atS();(a[cid]=a[cid]||{})[d]=L;cfClose();save();toast('הנוכחות נשמרה ✓ · '+L.length+' בכיתה')}
function atDel(cid,d){var a=atS();if(a[cid])delete a[cid][d];cfClose();save();toast('נמחק')}
function atCard(c){var R=atS()[c.id]||{},K=Object.keys(R).sort().reverse();if(!K.length)return '';
  return '<div class="card" data-nofold="1"><b>נוכחות</b>'+K.slice(0,6).map(function(d){var L=R[d],miss=c.students.filter(function(n){return L.indexOf(n)<0});
    return '<div class="row lsr" onclick="atOpen('+c.id+',\''+d+'\')"><div><b>'+lsD(d)+' · '+L.length+(c.students.length?' מתוך '+c.students.length:'')+'</b>'+(miss.length?'<span class="mut">חסרו: '+esc(miss.join(', '))+'</span>':'<span class="mut">כולם היו</span>')+'</div><span class="lsa">‹</span></div>'}).join('')+'</div>'}

/* ---- בדיקת כפילויות ותיקון שיעור ---- */
function fxCard(c,all){var real=c.id!==0,inst=real&&!!instOf(c),by={},L=[];
  if(!real)L=all;else if(!inst){all.forEach(function(l){(by[l.date]=by[l.date]||[]).push(l)});Object.keys(by).sort().forEach(function(d){if(by[d].length>1)L=L.concat(by[d])})}
  if(!L.length)return '';
  return '<div class="cfwarn"><b>'+(real?'כמה שיעורים באותו יום':'שיעורים בלי קורס ובלי שם')+'</b><div>'+(real?'אולי נרשמו פעמיים, או שהתאריך לא נכון. בדוק כל אחד:':'לשייך כל אחד לקורס, או למחוק אם הוא כפול:')+'</div>'+
    L.map(function(l){return '<div class="row" style="align-items:center"><div><b>'+lsD(l.date)+'</b><span class="mut">'+[l.hours&&Number(l.hours)!==1?fh(Number(l.hours))+' שעות':'',lc(l)?cfM(lc(l)):'',cfStrip(l.name)&&!l.all?esc(l.name):'',l.topic?esc(l.topic):''].filter(Boolean).join(' · ')+'</span></div><button type="button" class="x" onclick="fxOpen('+l.id+')">תיקון</button></div>'}).join('')+'</div>'}
function fxOpen(id){var l=findL(id);if(!l)return;
  cfBox('<b class="cft">תיקון שיעור</b><div class="grid" style="margin-top:8px"><div class="full"><label for="fx_c">קורס</label><select id="fx_c"><option value="0">בלי קורס</option>'+S.courses.map(function(c){return '<option value="'+c.id+'"'+(c.id===l.course?' selected':'')+'>'+esc(c.name)+'</option>'}).join('')+'</select></div>'+
    field('fx_d','תאריך','date','value="'+esc(l.date||'')+'"')+field('fx_p','מחיר ₪','number','inputmode="decimal" min="0" value="'+(Number(l.price)||0)+'"')+'</div>'+
    '<button type="button" class="add" onclick="fxSave('+id+')">שמירה</button><button type="button" class="x" style="width:100%;margin-top:10px" onclick="fxDel('+id+')">מחיקת השיעור (כפול)</button>')}
function fxSave(id){var l=findL(id),d=val('fx_d'),cid=Number(val('fx_c'))||0;if(!l)return;if(!incomeDate(d)){toast('בחר תאריך');return}
  l.date=d;l.price=Number(val('fx_p'))||0;if(cid!==(l.course||0)){var c=course(cid);l.course=cid;if(c&&(l.all||!cfStrip(l.name))){l.all=true;l.name=c.name+' (כולם)'}}
  cfClose();save();toast('עודכן ✓')}
function fxDel(id){var l=findL(id);if(!l||!confirm('למחוק את השיעור מ-'+cfD(l.date)+'?'))return;S.lessons=S.lessons.filter(function(x){return x!==l});cfClose();save();toast('נמחק')}
