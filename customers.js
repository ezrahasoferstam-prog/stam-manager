/* תיקי לקוחות: הזמנות תפילין וקורסים.
   עקרון החזרה לאחור: גם גרסה 2.21.3, שלא מכירה את הקובץ הזה, קוראת את הנתונים נכון ושומרת אותם.
   1. תשלום שנזקף להזמנה נשמר ב-S.cfg.cf.pays. הסכום שלו כבר כלול ב-o.paid, והתאריך שלו ב-S.income של ההזמנה, ושם
      שתי הגרסאות קוראות אותו. הוא אינו ב-S.payments, כי הגרסה הקודמת מחברת את S.payments עם o.paid.
   2. תשלום על החשבון (בלי הזמנה) נשמר ב-S.payments בלבד, ולכן נספר פעם אחת בשתי הגרסאות.
   3. תיקי הלקוחות ב-S.cfg.cf.cust. הגרסה הקודמת מעבירה את S.cfg בשלמותו בטעינה, בשמירה, בגיבוי ובשחזור.
      שדה חדש ברמה העליונה של S היה נמחק על ידה, ולכן אסור להעביר לשם נתונים.
   4. תאריך התחלה: S.cfg.cfrom. מה שלפניו לא משתנה, וחוב פתוח נכנס לתיק כ"יתרת פתיחה".
   5. קורסים: S.cfg.cf.cc מחבר קורס ללקוח, ו-S.cfg.cf.cr שומר את התעריף של חודשים שהסתיימו. החיוב הוא אותו חישוב של
      "חיוב קורסים". תשלום על קורסים נשמר ב-S.payments בסוג "שיעורים", שהגרסה הקודמת מכירה. שני החשבונות נפרדים בתיק.
   6. אין שליחה של נתוני לקוחות או כסף לשום מקום. */
var CF_START='2027-01-01',CF_METHODS=['מזומן','ביט','העברה בנקאית','אשראי','צ׳ק','אחר'];
var cfCur=0,cfQ='',cfSite=null,cfPullAt=0,cfSeq=0,cfPayCtx=null,cfShowZero=false;

function cfFrom(){var d=S.cfg&&S.cfg.cfrom;return /^\d{4}-\d{2}-\d{2}$/.test(d||'')?d:CF_START}
function cfOn(){return today()>=cfFrom()}
function cfR(n){return Math.round((Number(n)||0)*100)/100}
function cfM(n){n=cfR(n);return '₪'+n.toLocaleString('he-IL',n%1?{minimumFractionDigits:2,maximumFractionDigits:2}:{})}
function cfMS(n){return (n<0?'−':'')+cfM(Math.abs(n))}
function cfId(){cfSeq=(cfSeq+1)%1000;return Date.now()*1000+cfSeq}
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
  cfReconcile();if(cfFreeze())save(true);
  var n=cfList().length,ch=false,seen={};
  S.orders.forEach(function(o){if(o.cid&&cfGet(o.cid))return;var k=o.name+'|'+(o.phone||'');if(seen[k])return;seen[k]=1;if(!osNorm(o.name)&&!cfTel(o.phone))return;
    var c=cfResolve(o.name,o.phone);if(c){if(cfAdopt(c,o.name,o.phone))ch=true}else cfMake(o.name,o.phone)});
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
function cfLocked(){return cfPays().length>0||S.payments.some(function(p){if(!p.cid)return false;var c=cfGet(p.cid);return p.for!=='l'||!!(p.grp&&!(c&&c.cs))})}

/* אינדקס חד־פעמי לחישוב של הרבה לקוחות יחד */
function cfIx(){
  var ix={o:{},p:{},link:{},by:{}},memo={};
  function res(n,ph){var k=n+'|'+ph;if(!(k in memo))memo[k]=cfResolve(n,ph);return memo[k]}
  S.orders.forEach(function(o){ix.by[o.id]=o;var c=(o.cid&&cfGet(o.cid))||res(o.name,o.phone||'');if(c)(ix.o[c.id]=ix.o[c.id]||[]).push(o)});
  cfPays().concat(S.payments).forEach(function(p){if(p.for==='l')return;var id=p.cid;
    if(id){if(p.oid)ix.link[p.oid]=(ix.link[p.oid]||0)+(Number(p.amount)||0)}else{var c=res(p.name,'');id=c&&c.id}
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
  var c=cid&&cfGet(cid),g=cfOn();
  if(!g&&!(c?c.cs:cfAnyCs())){toast('הרישום החדש מתחיל ב-'+cfD(cfFrom()));return}
  cfEnsure();if(!g)oid='crs';
  if(!c){
    var ix=cfIx(),L=cfList().filter(function(x){return g||x.cs}).map(function(x){return {c:x,b:g?cfTot(x,ix):cfQCalc(x).bal}}).sort(function(a,b){return (b.b>0)-(a.b>0)||a.c.name.localeCompare(b.c.name,'he')});
    cfBox('<b class="cft">ממי התקבל התשלום?</b>'+(L.length?'<label for="cf_pq">חיפוש לקוח</label><input id="cf_pq" type="search" autocomplete="off" oninput="cfPickQ(this.value)"><div id="cf_pl">'+L.map(function(x){return '<button type="button" class="cfpick" data-n="'+esc(cfHay(x.c))+'" onclick="cfPay('+x.c.id+')"><span>'+esc(x.c.name)+'</span>'+cfBal(x.b)+'</button>'}).join('')+'</div>':'<div class="empty">עוד אין לקוחות. לקוח נפתח לבד עם ההזמנה הראשונה.</div>'));return}
  cfPayCtx={cid:c.id};
  var T=g?cfTargets(c):[],tot=cfTot(c),crs=cfHasC(c);if(crs&&!oid&&!T.length)oid='crs';
  cfBox('<b class="cft">קיבלתי תשלום · '+esc(c.name)+'</b><div class="mut">'+cfBalT(tot)+'</div>'+
   '<div class="grid" style="margin-top:8px">'+field('cf_a','סכום ₪','number','inputmode="decimal" min="0.01" step="0.01" oninput="cfPrev()"')+
   field('cf_d','תאריך קבלה','date','value="'+today()+'"')+
   '<div class="full"><label for="cf_m">אמצעי תשלום</label><select id="cf_m">'+CF_METHODS.map(function(m){return '<option>'+m+'</option>'}).join('')+'</select></div>'+
   '<div class="full"><label for="cf_o">עבור</label><select id="cf_o" onchange="cfPrev()">'+(crs?'<option value="crs"'+(oid==='crs'?' selected':'')+'>שיעורים · '+cfBalT(cfQCalc(c).bal)+'</option>':'')+(g?'<option value="0"'+(oid?'':' selected')+'>ההזמנות הפתוחות, מהישנה לחדשה</option>':'')+
   T.map(function(o){return '<option value="'+o.id+'"'+(o.id===oid?' selected':'')+'>'+esc(cfOName(o))+' · '+cfD(o.date)+' · נשאר '+cfM(cfLeft(o))+'</option>'}).join('')+
   (g?'<option value="free">על החשבון, בלי הזמנה</option>':'')+'</select></div>'+field('cf_n','הערה (לא חובה)','text','','full')+'</div>'+
   '<div id="cf_p" class="cfprev" aria-live="polite"></div><button type="button" class="add" onclick="cfPaySave()">שמירת התשלום</button>');
  var a=document.getElementById('cf_a');if(a)try{a.focus({preventScroll:true})}catch(e){}}
function cfPickQ(v){var q=osNorm(v);document.querySelectorAll('#cf_pl .cfpick').forEach(function(b){b.style.display=!q||b.dataset.n.indexOf(q)>-1?'':'none'})}
function cfOidVal(){var v=val('cf_o');return v==='free'||v==='crs'?v:Number(v)||0}
function cfPrev(){
  var e=document.getElementById('cf_p'),c=cfPayCtx&&cfGet(cfPayCtx.cid),a=cfR(val('cf_a'));if(!e||!c)return;
  if(!(a>0)){e.innerHTML='';return}
  if(cfOidVal()==='crs'){e.innerHTML='<div>קורסים <b>'+cfM(a)+'</b></div><div class="mut">אחרי התשלום, בקורסים: '+cfBalT(cfR(cfQCalc(c).bal-a))+'</div>';return}
  e.innerHTML=cfSplit(c,a,cfOidVal()).map(function(x){return '<div>'+(x.o?esc(cfOName(x.o))+' · '+cfD(x.o.date):'על החשבון')+' <b>'+cfM(x.a)+'</b></div>'}).join('')+'<div class="mut">אחרי התשלום'+(cfHasC(c)?', בהזמנות':'')+': '+cfBalT(cfR(cfCalc(c).bal-a))+'</div>'}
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
   field('cf_eo','יתרת פתיחה ₪ (ריק = חישוב אוטומטי, '+cfM(k.auto)+')','number','inputmode="decimal" step="0.01" value="'+(c.open===null||c.open===undefined?'':esc(c.open))+'"','full')+(cfHasC(c)?field('cf_eoc','יתרת פתיחה לקורסים ₪ (ריק = 0)','number','inputmode="decimal" step="0.01" value="'+(cfHasOC(c)?esc(c.openC):'')+'"','full'):'')+'</div>'+
   '<button type="button" class="add" onclick="cfEditSave('+id+')">שמירה</button>'+
   (o.length?'<details style="margin-top:12px"><summary>זה אותו אדם כמו לקוח אחר?</summary><div class="mut" style="margin:6px 0">ההזמנות, הקורסים והתשלומים של שני התיקים יעברו לתיק הזה. אי אפשר לבטל.</div><label for="cf_mg">לקוח לאיחוד</label><select id="cf_mg"><option value="">בחר לקוח</option>'+o.map(function(x){return '<option value="'+x.id+'">'+esc(x.name)+((x.phones||[])[0]?' · '+esc(x.phones[0]):'')+'</option>'}).join('')+'</select><button type="button" class="x" style="margin-top:8px" onclick="cfMerge('+id+')">איחוד התיקים</button></details>':''))}
function cfEditSave(id){
  var c=cfGet(id),n=val('cf_en'),p=val('cf_ep'),ov=val('cf_eo');if(!c)return;
  if(!n){toast('חסר שם');return}
  if(p&&!cfTel(p)){toast('מספר הטלפון לא תקין');return}
  var d=p&&cfList().filter(function(x){return x.id!==id&&cfHas(x,cfTel(p))})[0];
  if(d){toast('הטלפון הזה שייך ל'+d.name+'. אם זה אותו אדם, אחד את התיקים');return}
  c.name=n;cfAdopt(c,n,'');c.note=val('cf_et');c.open=ov===''?null:cfR(ov);
  if(document.getElementById('cf_eoc')){var oc=val('cf_eoc');c.openC=oc===''?null:cfR(oc)}
  /* מספרים שמופיעים בהזמנות נשארים לזיהוי, והחדש ראשון */
  var keep=(c.phones||[]).slice(1);c.phones=(p?[telNum(p)]:[]).concat(keep.filter(function(x){return cfTel(x)!==cfTel(p)}));
  cfClose();save();toast('נשמר ✓')}
function cfMerge(id){
  var a=cfGet(id),b=cfGet(Number(val('cf_mg')));if(!a||!b||a===b){toast('בחר לקוח לאיחוד');return}
  if(!confirm('לאחד את התיק של '+b.name+' לתוך '+a.name+'?'))return;
  var kb=cfCalc(b),ka=cfCalc(a),man=function(c){return c.open!==null&&c.open!==undefined};
  if(man(a)||man(b))a.open=cfR(ka.open+kb.open);
  if(cfHasOC(a)||cfHasOC(b))a.openC=cfR((Number(a.openC)||0)+(Number(b.openC)||0));
  var cc=cfStore().cc;Object.keys(cc).forEach(function(i){if(cc[i].c===b.id)cc[i].c=a.id});
  if(b.stu)a.stu=(a.stu||[]).concat(b.stu);if(b.xp)a.xp=(a.xp||[]).concat(b.xp);
  if(b.cs)a.cs=a.cs?(a.cs<b.cs?a.cs:b.cs):b.cs;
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
  var k=cfCalc(c),q=cfQCalc(c),two=cfHasC(c)&&cfHasT(k),L=['שלום '+c.name+', מצב החשבון שלך אצל עזרא הסופר נכון ל-'+cfD(today())+':'];
  if(cfHasT(k)||!cfHasC(c)){if(two)L.push('','הזמנות');
    if(k.open)L.push('יתרה קודמת: '+cfMS(k.open));
    k.rows.forEach(function(r){L.push(cfD(r.d)+' · '+(r.k?'תשלום':cfOName(r.o))+': '+cfM(Math.abs(r.amt)))})}
  if(cfHasC(c)){if(two)L.push('','קורסים');
    if(q.open)L.push('יתרה קודמת: '+cfMS(q.open));
    q.rows.forEach(function(r){L.push(r.k?(r.m?billMonthName(r.m):cfD(r.d))+' · '+(r.m?r.tx:'תשלום')+': '+cfM(Math.abs(r.amt)):billMonthName(r.m)+' · '+r.n+': '+fh(r.h)+' שעות'+(r.rate?' × '+cfM(r.rate):'')+' = '+cfM(r.amt))})}
  var b=cfR(k.bal+q.bal);if(two)L.push('');
  L.push(b>0?'נשאר לתשלום: '+cfM(b):b<0?'יתרת זכות: '+cfM(-b):'החשבון מאוזן. תודה!');
  return L.join('\n')}

/* ---- תצוגה ---- */
function cfD(d){var p=String(d||'').split('-');return p.length===3?Number(p[2])+'.'+Number(p[1])+'.'+p[0]:''}
function cfHay(c){return osNorm([c.name].concat(c.names||[]).join(' '))+' '+(c.phones||[]).map(telNum).join(' ')}
function cfBalT(b){return b>0?'נשאר לתשלום '+cfM(b):b<0?'יתרת זכות '+cfM(-b):'מאוזן'}
function cfBal(b){return '<span class="amt '+(b>0?'bad':'ok')+'">'+(b>0?cfM(b):b<0?'זכות '+cfM(-b):'מאוזן')+'</span>'}
function cfOpenC(id){cfCur=id;if(tab!=='cust')setTab('cust');else render();window.scrollTo(0,0)}
function cfSearch(v){cfQ=v;var l=document.getElementById('cf_list');if(l)l.innerHTML=cfRows()}
function cfRows(){
  var q=osNorm(cfQ),ix=cfIx(),L=cfList().map(function(c){return {c:c,k:cfCalc(c,ix),t:cfTot(c,ix)}}).filter(function(x){return !q||cfHay(x.c).indexOf(q)>-1});
  L.sort(function(a,b){return (b.t>0)-(a.t>0)||b.t-a.t||a.c.name.localeCompare(b.c.name,'he')});
  if(!L.length)return '<div class="empty">'+(q?'לא נמצא לקוח כזה':'עוד אין לקוחות. תיק נפתח לבד עם ההזמנה הראשונה, או כשמחברים קורס.')+'</div>';
  var hid=q?[]:L.filter(function(x){return !x.t}),vis=q||cfShowZero?L:L.filter(function(x){return x.t});
  return vis.map(function(x){var n=x.k.old.length+x.k.now.length;return '<button type="button" class="cfrow" onclick="cfOpenC('+x.c.id+')"><span class="cfn"><b>'+esc(x.c.name)+'</b><span class="mut">'+cfCount(x.c,n)+((x.c.phones||[])[0]?' · <span dir="ltr">'+esc(x.c.phones[0])+'</span>':'')+'</span></span>'+cfBal(x.t)+'</button>'}).join('')+
   (hid.length?'<button type="button" class="x" style="width:100%;margin-top:10px" onclick="cfShowZero=!cfShowZero;cfSearch(cfQ)">'+(cfShowZero?'להסתיר לקוחות מאוזנים':'עוד '+(hid.length===1?'לקוח מאוזן אחד':hid.length+' לקוחות מאוזנים'))+'</button>':'')}
function cfStartCard(){
  if(cfOn())return '';
  return '<div class="card" data-nofold="1"><b>מתחיל ב-'+cfD(cfFrom())+'</b><div class="mut" style="margin:4px 0 8px">עד אז הזמנות נרשמות כרגיל. שיעורים שכבר היו אפשר להכניס עכשיו, לכל לקוח בנפרד.</div><button class="x" onclick="cfStartAsk()">שינוי תאריך ההתחלה</button></div>'}
function cfStartAsk(){
  if(cfLocked()){toast('כבר נרשמו תשלומים בשיטה החדשה, ולכן התאריך קבוע');return}
  cfBox('<b class="cft">תאריך ההתחלה</b><div class="mut">מהתאריך הזה התשלומים נרשמים בתיק הלקוח, ושיעורים בקורסים מחוברים נכנסים לחשבון שלו.</div><div class="grid" style="margin-top:8px">'+field('cf_sd','מתחילים ב-','date','value="'+cfFrom()+'"','full')+'</div><button type="button" class="add" onclick="cfStartSave()">שמירה</button>')}
function cfStartSave(){var d=val('cf_sd');if(!incomeDate(d)){toast('בחר תאריך');return}S.cfg.cfrom=d;cfClose();save();toast('תאריך ההתחלה עודכן ✓')}

function viewCust(){
  cfEnsure();
  var c=cfCur&&cfGet(cfCur);if(c)return cfView(c);cfCur=0;
  var tot=0,n=0;var ix=cfIx();cfList().forEach(function(x){var b=cfTot(x,ix);if(b>0){tot=cfR(tot+b);n++}});
  var np=S.orders.filter(function(o){return o.status!=='נמסר'&&!(owed(o)>0)});
  var h=cfStartCard()+cfSiteCard();
  h+='<div class="stats"><div class="stat"><span class="mut">נשאר לגבות</span><b class="'+(tot?'bad':'ok')+'">'+cfM(tot)+'</b></div><div class="stat"><span class="mut">לקוחות עם יתרה</span><b>'+n+'</b></div></div>';
  if(cfOn()||cfAnyCs())h+='<button class="add" style="margin:0 0 14px" onclick="cfPay()">קיבלתי תשלום</button>';
  if(np.length)h+='<div class="card" data-nofold="1"><b>הזמנות בלי מחיר</b>'+np.map(function(o){return '<div class="row cfnp"><div><b>'+esc(o.name)+'</b><span class="mut">'+esc(cfOName(o))+' · '+cfD(o.date)+'</span></div><button class="x" onclick="editOrder('+o.id+')">הוספת מחיר</button></div>'}).join('')+'</div>';
  var un=cfUnlinked(),first=un.length===S.courses.length;if(un.length&&first)h+=cfUnCard(un,true);
  h+=cfDebtCard();
  h+='<div class="card" data-nofold="1"><b>לקוחות</b><div style="margin:6px 0"><label for="cf_q">חיפוש לפי שם או טלפון</label><input id="cf_q" type="search" autocomplete="off" value="'+esc(cfQ)+'" oninput="cfSearch(this.value)"></div><div id="cf_list">'+cfRows()+'</div></div>';
  if(un.length&&!first)h+=cfUnCard(un,false);
  return h}
function cfView(c){
  var k=cfCalc(c),q=cfQCalc(c),hc=cfHasC(c),ht=cfHasT(k)||!hc,tb=cfR(k.bal+q.bal),on=cfOn(),ph=(c.phones||[])[0]||'',w=waNum(ph);
  var h='<button class="x" style="margin-bottom:12px" onclick="cfOpenC(0)">לכל הלקוחות</button>'+cfStartCard();
  h+='<div class="card" data-nofold="1"><b class="cfname">'+esc(c.name)+'</b>'+(ph?'<div class="mut"><a href="tel:'+telNum(ph)+'" dir="ltr">'+esc(ph)+'</a></div>':'')+(c.note?'<div class="mut">'+esc(c.note)+'</div>':'')+
   '<div class="cfbig"><span class="mut">'+(tb<0?'יתרת זכות':'נשאר לתשלום')+'</span><b class="'+(tb>0?'bad':'ok')+'">'+cfM(Math.abs(tb))+'</b></div>'+
   (hc&&ht?'<div class="cfsum"><span>שיעורים <b>'+cfMS(q.bal)+'</b></span><span>הזמנות <b>'+cfMS(k.bal)+'</b></span></div>':'')+
   (ht&&!hc?'<div class="cfsum"><span>יתרת פתיחה <b>'+cfMS(k.open)+'</b></span><span>הזמין <b>'+cfM(k.chg)+'</b></span><span>שילם <b>'+cfM(k.paid)+'</b></span></div>':'')+
   (on||(c.cs&&hc)?'<button class="add" onclick="cfPay('+c.id+')">קיבלתי תשלום</button>':'')+
   '<div class="cfacts"><button class="x" onclick="cfNewOrder('+c.id+')">הזמנה חדשה</button>'+(w?'<a class="x" target="_blank" rel="noopener" href="https://wa.me/'+w+'?text='+encodeURIComponent(cfStmt(c))+'">מצב חשבון בוואטסאפ</a>':'')+'<button class="x" onclick="cfEdit('+c.id+')">עריכת פרטים</button>'+(!hc&&S.courses.length?'<button class="x" onclick="cfCrs('+c.id+')">חיבור קורסים</button>':'')+'</div></div>';
  if(hc)h+=cfQView(c,q);
  if(k.legacy)h+='<div class="card" data-nofold="1"><b>לבדוק: תשלומים מלפני ההתחלה</b><div class="mut">ביומן התשלומים רשומים '+cfM(k.legacy)+' על השם הזה, בלי קישור להזמנה. הם לא הורדו מיתרת הפתיחה, כי ייתכן שכבר נכללו ב"שולם" של ההזמנה. אם לא נכללו, תקן את יתרת הפתיחה בעריכת הפרטים.</div></div>';
  if(on&&k.free>0&&cfTargets(c).some(function(o){return o.date<=today()}))h+='<div class="card" data-nofold="1"><b>יש '+cfM(k.free)+' על החשבון</b><div class="mut" style="margin-bottom:8px">אפשר לזקוף אותם להזמנות הפתוחות, מהישנה לחדשה.</div><button class="x" onclick="cfApply('+c.id+')">זקיפה להזמנות</button></div>';
  if(ht){h+='<div class="card" data-nofold="1"><b>'+(hc?'הזמנות · תנועות':'תנועות בחשבון')+'</b>';
  var R=k.rows.slice().reverse();
  h+=R.map(function(r){
    return '<div class="row cfl"><div><b>'+(r.k?'תשלום':esc(cfOName(r.o)))+'</b><span class="mut">'+cfD(r.d)+(r.k?(r.tx?' · '+esc(r.tx):''):' · '+esc(r.o.status||'הוזמן')+(cfLeft(r.o)>0?' · נשאר '+cfM(cfLeft(r.o)):' · שולם'))+'</span>'+(r.to&&r.to.length?'<span class="mut">עבור: '+esc(r.to.join(', '))+'</span>':'')+
     (r.k?(r.pid?xb('cfd'+r.pid,'cfDelPay('+r.pid+')','מחיקה'):''):cfOBtns(r.o))+'</div><div class="cfam"><span class="amt '+(r.k?'ok':'')+'">'+(r.k?'−':'')+cfM(Math.abs(r.amt))+'</span><span class="mut">יתרה '+cfMS(r.bal)+'</span></div></div>'}).join('');
  h+='<div class="row cfl"><div><b>יתרת פתיחה</b><span class="mut">'+cfD(cfFrom())+(c.open!==null&&c.open!==undefined?' · נקבעה ידנית':'')+'</span></div><div class="cfam"><span class="amt">'+cfMS(k.open)+'</span></div></div></div>'}
  if(k.fut.length)h+='<div class="card" data-nofold="1"><b>הזמנות עתידיות</b><div class="mut">לא נכללות ביתרה עד שיגיע תאריכן.</div>'+k.fut.map(cfORow).join('')+'</div>';
  if(k.old.length){var ow=k.old.filter(function(o){return cfLeft(o)>0}),dn=k.old.filter(function(o){return !(cfLeft(o)>0)});
    h+='<div class="card" data-nofold="1"><b>הזמנות מלפני ההתחלה</b>'+ow.map(cfORow).join('')+(dn.length?'<details style="margin-top:8px"><summary>'+(dn.length===1?'הזמנה אחת סגורה':dn.length+' הזמנות סגורות')+'</summary>'+dn.map(cfORow).join('')+'</details>':'')+'</div>'}
  return h}
function cfOBtns(o){return '<span class="cfob"><button class="x" onclick="cfGoOrder('+o.id+')">פתיחה</button><button class="x" onclick="cfMoveAsk('+o.id+')">לתיק אחר</button></span>'}
function cfORow(o){var l=cfLeft(o);return '<div class="row cfl"><div><b>'+esc(cfOName(o))+'</b><span class="mut">'+cfD(o.date)+' · '+esc(o.status||'הוזמן')+'</span>'+cfOBtns(o)+'</div><div class="cfam"><span class="amt">'+cfM(owed(o))+'</span><span class="mut">'+(l>0?'נשאר '+cfM(l):'שולם')+'</span></div></div>'}
function cfGoOrder(id){setTab('orders');osOpen(id)}
function cfNewOrder(id){var c=cfGet(id);if(!c)return;pvNewOrder();var n=document.getElementById('o_name'),p=document.getElementById('o_phone');if(n)n.value=c.name;if(p)p.value=(c.phones||[])[0]||''}

/* ---- קורסים: כמה קורסים יכולים להיות של לקוח אחד ---- */
function cfCC(){return cfStore().cc}
function cfCrsOf(c){var m=cfCC();return Object.keys(m).filter(function(i){return m[i].c===c.id}).map(function(i){var x=course(Number(i));return {id:Number(i),name:x?x.name:(m[i].n||'קורס')+' (נמחק)',live:!!x}})}
function cfHasC(c){var m=cfCC();return !!(c.stu&&c.stu.length)||Object.keys(m).some(function(i){return m[i].c===c.id})||cfHasOC(c)||S.payments.some(function(p){return p.for==='l'&&p.cid===c.id})}
function cfHasOC(c){return c.openC!==null&&c.openC!==undefined&&c.openC!==''}
function cfHasT(k){return !!(k.rows.length||k.old.length||k.fut.length||k.open||k.legacy)}
function cfCustOf(id){var l=cfCC()[id];return l&&cfGet(l.c)}
function cfUnlinked(){return S.courses.filter(function(x){return !cfCustOf(x.id)})}
/* שעות לפי חודש, באותם כללים של billHours: פעם אחת ליום, ושיעור משותף נספר פי 1.5 בקורס אחד */
function cfHours(id,from,to){
  var D={};
  S.lessons.forEach(function(l){var d=l.date||'';if((l.course||0)!==id||d<from||d>to)return;
    if(l.joint&&jointPrimary(l)!==id)return;
    var x=D[d]||(D[d]={n:0,j:0,paid:true}),h=Number(l.hours)||1;
    if(l.joint)x.j=Math.max(x.j,h*1.5);else x.n=Math.max(x.n,h);
    if(st(l)!=='paid')x.paid=false});
  var M={};Object.keys(D).forEach(function(d){var m=d.slice(0,7),x=D[d],o=M[m]||(M[m]={h:0,ph:0});o.h+=x.n+x.j;if(x.paid)o.ph+=x.n+x.j});
  return M}
/* תעריף של חודש שהסתיים נשאר קבוע. שינוי תעריף משנה רק מהחודש הנוכחי והלאה */
function cfRateM(id,m){if(cfTry&&cfTry.rate[id]!==undefined)return cfTry.rate[id];var r=cfStore().cr[id];if(r&&r[m]!==undefined)return Number(r[m]);return rateOf({id:id})}
function cfFreeze(){
  var ch=false,now=today().slice(0,7),cr=cfStore().cr,cc=cfCC();
  Object.keys(cc).forEach(function(i){var c=cfGet(cc[i].c);if(!c||!cfCOn(c))return;var M=cfHours(Number(i),cfCFrom(c),today());
    Object.keys(M).forEach(function(m){if(m>=now||(cr[i]&&cr[i][m]!==undefined))return;(cr[i]=cr[i]||{})[m]=rateOf({id:Number(i)});ch=true})});
  return ch}
function cfSetRate(id,v){
  cfFreeze();var m=curMonth(),r=cfStore().cr[id];
  if(!r||r[m]===undefined)return false;
  r[m]=Number(v)>=0&&v!==''?Number(v):300;save();toast('התעריף עודכן ל'+billMonthName(m)+' בלבד');return true}
/* מקדמות ממסך חיוב קורסים נכנסות לתיק רק אם כל הקורסים המחוברים של אותו מוסד שייכים ללקוח הזה */
function cfInsts(c){var by={};S.courses.forEach(function(x){var k=instOf(x),o=cfCustOf(x.id);if(k&&o)(by[k]=by[k]||{})[o.id]=1});return Object.keys(by).filter(function(k){var o=Object.keys(by[k]);return o.length===1&&Number(o[0])===c.id})}
/* תאריך התחלה לשיעורים של לקוח אחד (c.cs). בלעדיו: תאריך ההתחלה הכללי */
var cfTry=null;
function cfAnyCs(){return cfList().some(function(c){return !!c.cs})}
function cfCFrom(c){return c.cs||cfFrom()}
function cfCOn(c){return !!c.cs||cfOn()}
/* שיעורים פרטיים לפי שם תלמיד (c.stu), כשהקורס עצמו לא שייך ללקוח */
function cfStuHas(c,n){var k=osNorm(n);return !!k&&(c.stu||[]).some(function(x){return osNorm(x)===k})}
function cfScope(c){var m=cfCC(),by={};Object.keys(m).forEach(function(i){by[i]=m[i].c});
  return S.lessons.filter(function(l){var o=by[l.course||0];if(o!==undefined)return o===c.id;return !l.all&&cfStuHas(c,l.name)})}
function cfLPrice(l){return cfTry&&cfTry.zero&&!Number(l.price)?cfTry.zero*(Number(l.hours)||1)*(l.joint?1.5:1):lc(l)}
/* תשלומים ומקדמות: אם נכנסו כל השיעורים מהראשון, נכנס גם מה ששולם לפניהם */
function cfPFrom(c){if(!c.cs)return cfFrom();return cfScope(c).some(function(l){return (l.date||'')<c.cs})?c.cs:''}
function cfNames(c){var N={};(c.names||[]).concat(c.stu||[]).forEach(function(n){N[osNorm(n)]=1});cfCrsOf(c).forEach(function(x){N[osNorm(x.name)]=1;N[osNorm(x.name+' (כולם)')]=1});delete N[''];return N}
function cfPMine(c,p,from,N){
  if(cfTry&&cfTry.pay&&cfTry.pay[p.id]!==undefined)return cfTry.pay[p.id];
  if(p.cid)return p.cid===c.id;
  if((c.xp||[]).indexOf(p.id)>-1||(p.date||'')<from)return false;
  return c.cs?!!N[osNorm(p.name)]:cfResolve(p.name,'')===c}
function cfQCalc(c){
  if(!cfHasC(c))return {open:0,rows:[],bal:0,chg:0,paid:0};
  var from=cfCFrom(c),pf=cfPFrom(c),t0=today(),open=cfR(c.openC),rows=[],N=cfNames(c);
  if(cfCOn(c)){cfCrsOf(c).forEach(function(x){var M=cfHours(x.id,from,t0);Object.keys(M).forEach(function(m){
    var r=cfRateM(x.id,m);rows.push({d:m+'-99',k:0,m:m,n:x.name,id:x.id,h:M[m].h,rate:r,amt:cfR(M[m].h*r)});
    if(M[m].ph)rows.push({d:m+'-99',k:1,m:m,n:x.name,amt:-cfR(M[m].ph*r),tx:'שיעורים שסומנו "שולם" · '+x.name})})});
    if(c.stu&&c.stu.length){var G={};cfScope(c).forEach(function(l){if(cfCC()[l.course||0]||(l.date||'')<from||l.date>t0)return;
      var m=l.date.slice(0,7),k=m+'|'+osNorm(l.name),g=G[k]||(G[k]={m:m,n:l.name,h:0,a:0,pa:0,r:null}),a=cfLPrice(l),h=(Number(l.hours)||1)*(l.joint?1.5:1);
      g.h+=h;g.a+=a;if(st(l)==='paid')g.pa+=a;var p=a/h;g.r=g.r===null||g.r===p?p:0});
      Object.keys(G).forEach(function(k){var g=G[k];rows.push({d:g.m+'-99',k:0,m:g.m,n:g.n,h:g.h,rate:g.r,amt:cfR(g.a)});
        if(g.pa)rows.push({d:g.m+'-99',k:1,m:g.m,n:g.n,amt:-cfR(g.pa),tx:'שיעורים שסומנו "שולם" · '+g.n})})}}
  S.payments.forEach(function(p){if(p.for!=='l'||!cfPMine(c,p,pf,N))return;
    rows.push({d:p.date,k:1,amt:-cfR(p.amount),tx:[p.method,p.note].filter(Boolean).join(' · '),pid:p.id,ol:!p.grp})});
  var I=cfInsts(c);(bill().adv||[]).forEach(function(a){if(a.rec&&a.rdate>=pf&&a.rdate<=t0&&I.indexOf(a.inst)>=0)rows.push({d:a.rdate,k:1,amt:-cfR(a.amount),tx:['מקדמה',a.method,a.note].filter(Boolean).join(' · ')})});
  rows.sort(function(a,b){return a.d<b.d?-1:a.d>b.d?1:a.k-b.k});
  var bal=open,paid=0,chg=0;rows.forEach(function(r){bal=cfR(bal+r.amt);r.bal=bal;if(r.k)paid=cfR(paid-r.amt);else chg=cfR(chg+r.amt)});
  return {open:open,rows:rows,bal:bal,chg:chg,paid:paid}}
function cfTot(c,ix){return cfR(cfCalc(c,ix).bal+cfQCalc(c).bal)}
function cfOwedAll(){try{cfEnsure()}catch(e){}var ix=cfIx();return cfR(cfList().reduce(function(a,c){return a+Math.max(0,cfTot(c,ix))},0))}
function cfCount(c,n){var q=cfCrsOf(c).length,A=[];var s=(c.stu||[]).length;if(n||(!q&&!s))A.push(n===1?'הזמנה אחת':n+' הזמנות');if(q)A.push(q===1?'קורס אחד':q+' קורסים');if(s)A.push('שיעורים פרטיים');return A.join(' · ')}
function cfQView(c,q){
  var L=cfCrsOf(c),m=today().slice(0,7),early=!c.cs&&cfScope(c).some(function(l){return l.date&&l.date<cfFrom()&&l.date<=today()});
  var h='<div class="card" data-nofold="1"><b>'+(L.length===1?'קורס אחד':L.length?L.length+' קורסים':'שיעורים פרטיים')+'</b>';
  h+=L.map(function(x){var b=cfHours(x.id,m+'-01',today())[m],H=b?b.h:0,r=cfRateM(x.id,m);
    return '<div class="row cfl"><div><b>'+esc(x.name)+'</b><span class="mut">החודש: '+(H?fh(H)+' שעות × '+cfM(r):'עוד אין שיעורים')+'</span></div><div class="cfam"><span class="amt">'+cfM(H*r)+'</span></div></div>'}).join('');
  h+=(c.stu||[]).map(function(n){return '<div class="row"><b>'+esc(n)+'</b><span class="mut">לפי שם התלמיד</span></div>'}).join('');
  if(early)h+='<button class="add" onclick="cfIn('+c.id+')">הכנסת שיעורים שכבר היו</button>';
  h+='<div class="cfacts">'+(c.cs?'<button class="x" onclick="cfIn('+c.id+')">החשבון מ-'+cfD(c.cs)+' · שינוי</button>':'')+(S.courses.length?'<button class="x" onclick="cfCrs('+c.id+')">הוספה או הסרה של קורס</button>':'')+'</div></div>';
  if(!cfCOn(c))return h+'<div class="card" data-nofold="1"><b>חשבון השיעורים</b><div class="mut">מתחיל ב-'+cfD(cfFrom())+'. שיעורים מהתאריך הזה ייכנסו לחשבון לבד.</div></div>';
  h+='<div class="card" data-nofold="1"><b>שיעורים · תנועות</b><div class="cfsum" style="margin-top:6px"><span>חויב <b>'+cfM(q.chg)+'</b></span><span>שילם <b>'+cfM(q.paid)+'</b></span><span>יתרה <b>'+cfMS(q.bal)+'</b></span></div>';
  h+=q.rows.slice().reverse().map(function(r){
    return '<div class="row cfl"><div><b>'+(r.k?(r.m?'סומן כשולם':'תשלום'):esc(r.n))+'</b><span class="mut">'+(r.m?esc(billMonthName(r.m)):cfD(r.d))+(r.k?(r.m?' · '+esc(r.n):r.tx?' · '+esc(r.tx):''):' · '+fh(r.h)+' שעות'+(r.rate?' × '+cfM(r.rate):''))+'</span>'+
     (r.k?(r.pid?(r.ol?'<button class="x" onclick="cfUnp('+c.id+','+r.pid+')">לא שייך לתיק</button>':xb('cfd'+r.pid,'cfDelPay('+r.pid+')','מחיקה')):''):'<span class="cfob"><button class="x" onclick="cfLes('+c.id+',\''+r.m+'\')">השיעורים</button>'+(r.id?'<button class="x" onclick="cfBill(\''+r.m+'\')">תעריף</button>':'')+'</span>')+
     '</div><div class="cfam"><span class="amt '+(r.k?'ok':'')+'">'+(r.k?'−':'')+cfM(Math.abs(r.amt))+'</span><span class="mut">יתרה '+cfMS(r.bal)+'</span></div></div>'}).join('');
  return h+'<div class="row cfl"><div><b>יתרת פתיחה</b><span class="mut">'+cfD(cfCFrom(c))+(cfHasOC(c)?' · נקבעה ידנית':' · חוב או זכות מלפני כן כותבים בעריכת פרטים')+'</span></div><div class="cfam"><span class="amt">'+cfMS(q.open)+'</span></div></div></div>'}

/* ---- שיעורים של חודש: תיקון ממה שכבר רשום ---- */
function cfLesL(c,m){return cfScope(c).filter(function(l){return (l.date||'').slice(0,7)===m&&l.date>=cfCFrom(c)&&l.date<=today()}).sort(function(a,b){return a.date<b.date?-1:a.date>b.date?1:(a.course||0)-(b.course||0)})}
function cfLes(cid,m){
  var c=cfGet(cid);if(!c)return;var L=cfLesL(c,m),op=L.filter(function(l){return st(l)!=='paid'});
  cfBox('<b class="cft">שיעורי '+esc(billMonthName(m))+'</b><div class="mut">'+esc(c.name)+'</div>'+
   (L.map(function(l){var x=course(l.course),p=st(l)==='paid';return '<div class="row cfl"><div><b>'+plDN(l.date)+'</b><span class="mut">'+esc([x?x.name:'',l.all?'':l.name].filter(Boolean).join(' · '))+' · '+fh(Number(l.hours)||1)+' שעות'+(l.joint?' · משותף':'')+(l.topic?' · '+esc(l.topic):'')+'</span><span class="cfob"><button class="x" onclick="cfClose();editLesson('+l.id+')">עריכה</button><button class="x" onclick="cfLesP('+cid+',\''+m+'\','+l.id+')">'+(p?'ביטול "שולם"':'סימון כשולם')+'</button></span></div><div class="cfam"><span class="amt '+(p?'ok':'bad')+'">'+(p?'שולם ✓':'לא שולם')+'</span></div></div>'}).join('')||'<div class="empty">אין שיעורים</div>')+
   (op.length>1?'<button type="button" class="add" onclick="cfLesP('+cid+',\''+m+'\',0)">כל החודש שולם</button>':'')+
   '<div class="mut" style="margin-top:8px">אם רושמים תשלום בתיק, לא צריך לסמן גם כאן.</div>','סגירה')}
function cfLesP(cid,m,id){
  var c=cfGet(cid),L=c?cfLesL(c,m):[];if(!L.length)return;
  if(!id){if(!confirm('לסמן את כל השיעורים של '+billMonthName(m)+' כשולמו?'))return;L.forEach(function(l){l.status='paid'})}
  else{var l=findL(id);if(!l)return;var v=st(l)==='paid'?'open':'paid',cr=!!cfCC()[l.course||0];
    /* בקורס החיוב הוא פעם אחת ליום, לכן כל הרישומים של אותו יום משתנים יחד */
    L.forEach(function(y){if(y===l||(cr&&y.course===l.course&&y.date===l.date))y.status=v})}
  save();cfLes(cid,m)}
function cfUnp(cid,pid){var c=cfGet(cid);if(!c)return;S.payments.forEach(function(p){if(p.id===pid&&!p.grp&&p.cid===cid)delete p.cid});c.xp=(c.xp||[]).concat(pid);save();toast('התשלום הוצא מהתיק, ונשאר ביומן')}

/* ---- הכנסת שיעורים שכבר היו, ללקוח אחד ---- */
var cfInC=null;
function cfInT(){var x=cfInC;if(!x)return null;var c=x.cid&&cfGet(x.cid);return Object.assign({},c||{id:-1,name:x.n,names:[x.n],open:null},{cs:val('ci_d')||x.d,stu:((c&&c.stu)||[]).concat(x.n?[x.n]:[])})}
function cfIn(cid,n){
  cfEnsure();var c=cid&&cfGet(cid);if(!c&&n)c=cfResolve(n,'');
  cfInC={cid:c?c.id:0,n:n&&!(c&&cfStuHas(c,n))?n:'',d:''};
  var T=cfInT(),L=cfScope(T).filter(function(l){return l.date&&l.date<=today()});if(!L.length){toast('אין שיעורים שכבר היו');return}
  var first=L.reduce(function(a,l){return l.date<a?l.date:a},'9999'),d=(c&&c.cs)||first;cfInC.d=d;T.cs=d;
  var N=cfNames(T),pf=cfPFrom(T),P=S.payments.filter(function(p){return p.for==='l'&&!p.grp&&(!p.cid||p.cid===T.id)&&!cfList().some(function(o){return o.id!==T.id&&o.cs&&cfNames(o)[osNorm(p.name)]&&(o.xp||[]).indexOf(p.id)<0})});
  var row=function(p,on){return '<label class="cfck"><input type="checkbox" data-ip="'+p.id+'"'+(on?' checked':'')+' onchange="cfInP()"><span><b>'+cfM(p.amount)+' · '+esc(p.name)+'</b><span class="mut">'+cfD(p.date)+(p.note?' · '+esc(p.note):'')+'</span></span></label>'};
  var A=P.filter(function(p){return cfPMine(T,p,pf,N)}),B=P.filter(function(p){return A.indexOf(p)<0}),C=c?cfCrsOf(c).filter(function(x){return x.live}):[],z=(T.stu||[]).length&&L.some(function(l){return !cfCC()[l.course||0]&&!Number(l.price)});
  cfBox('<b class="cft">שיעורים שכבר היו · '+esc(T.name)+'</b><div class="mut">השיעור הראשון שרשום: '+cfD(first)+'. אם עד תאריך מסוים הכול כבר שולם, בחר את היום שאחריו.</div>'+
   '<div class="grid" style="margin-top:8px">'+field('ci_d','לחשב מתאריך','date','value="'+d+'" onchange="cfInP()"','full')+
   C.map(function(x){return field('ci_r'+x.id,'מחיר לשעה · '+esc(x.name),'number','inputmode="decimal" min="0" data-ir="'+x.id+'" data-o="'+rateOf({id:x.id})+'" value="'+rateOf({id:x.id})+'" oninput="cfInP()"')}).join('')+
   (z?field('ci_z','מחיר לשעה לשיעורים בלי מחיר','number','inputmode="decimal" min="0" oninput="cfInP()"','full'):'')+'</div>'+
   (A.length?'<div style="margin-top:12px"><b>תשלומים שכבר התקבלו ממנו</b>'+A.map(function(p){return row(p,true)}).join('')+'</div>':'')+
   (B.length?'<details style="margin-top:10px"><summary>תשלומים אחרים על שיעורים ('+B.length+')</summary>'+B.map(function(p){return row(p,false)}).join('')+'</details>':'')+
   '<div id="ci_p" class="cfprev" aria-live="polite"></div><button type="button" class="add" onclick="cfInSave()">הכנסה לתיק</button>');
  cfInP()}
function cfInRead(){
  var R={rate:{},pay:{},zero:0};
  document.querySelectorAll('#cfbox [data-ir]').forEach(function(e){if(e.value!==''&&Number(e.value)>=0&&Number(e.value)!==Number(e.dataset.o))R.rate[e.dataset.ir]=Number(e.value)});
  document.querySelectorAll('#cfbox [data-ip]').forEach(function(e){R.pay[e.dataset.ip]=e.checked});
  var z=document.getElementById('ci_z');if(z&&Number(z.value)>0)R.zero=Number(z.value);return R}
function cfInP(){
  var e=document.getElementById('ci_p'),T=cfInT();if(!e||!T)return;
  if(!incomeDate(T.cs)||T.cs>today()){e.innerHTML='<div>בחר תאריך שכבר עבר</div>';return}
  var q;cfTry=cfInRead();try{q=cfQCalc(T)}finally{cfTry=null}
  e.innerHTML='<div>שיעורים <b>'+cfM(q.chg)+'</b></div><div>שולם <b>'+cfM(q.paid)+'</b></div>'+(q.open?'<div>יתרת פתיחה <b>'+cfMS(q.open)+'</b></div>':'')+'<div style="font-size:18px">'+cfBalT(q.bal)+'</div>'}
function cfInSave(){
  var x=cfInC,d=val('ci_d');if(!x)return;if(!incomeDate(d)||d>today()){toast('בחר תאריך שכבר עבר');return}
  var R=cfInRead(),c=x.cid?cfGet(x.cid):cfFindOrMake(x.n,'');if(!c)return;
  if(x.n&&!cfStuHas(c,x.n))c.stu=(c.stu||[]).concat(x.n);
  c.cs=d;
  Object.keys(R.rate).forEach(function(i){bill().rates[i]=R.rate[i];var r=cfStore().cr[i];if(r)Object.keys(r).forEach(function(m){if(m>=d.slice(0,7))delete r[m]})});
  if(R.zero)cfScope(c).forEach(function(l){if(!cfCC()[l.course||0]&&!Number(l.price)&&l.date>=d&&l.date<=today())l.price=R.zero});
  c.xp=(c.xp||[]).filter(function(i){return !R.pay[i]});
  S.payments.forEach(function(p){var v=R.pay[p.id];if(v===undefined)return;if(v)p.cid=c.id;else{if(p.cid===c.id)delete p.cid;if(c.xp.indexOf(p.id)<0)c.xp.push(p.id)}});
  cfInC=null;cfFreeze();cfClose();save();cfOpenC(c.id);toast('השיעורים נכנסו לתיק של '+c.name+' ✓')}
/* מי עוד חייב על שיעורים ולא נכנס לתיק */
function cfDebts(){
  var t0=today(),cc=cfCC(),N={},O=[],taken={};
  cfList().forEach(function(c){(c.stu||[]).forEach(function(n){taken[osNorm(n)]=1});
    if(c.cs)return;var L=cfScope(c).filter(function(l){return l.date&&l.date<=t0&&l.date<cfFrom()&&st(l)!=='paid'});
    if(L.length)O.push({cid:c.id,n:c.name,k:L.length,a:0})});
  S.lessons.forEach(function(l){var k=osNorm(l.name);if(!k||l.all||cc[l.course||0]||st(l)==='paid'||!l.date||l.date>t0||taken[k]||(k===osNorm('קבוצה')&&course(l.course)))return;
    var g=N[k]||(N[k]={n:l.name,k:0,a:0,z:0});g.k++;g.a+=lc(l);if(!lc(l))g.z++});
  S.payments.forEach(function(p){var g=p.for==='l'&&!p.cid&&N[osNorm(p.name)];if(g)g.a-=Number(p.amount)||0});
  return O.concat(Object.keys(N).map(function(k){return N[k]}).filter(function(g){return cfR(g.a)>0||g.z}).sort(function(a,b){return b.a-a.a}))}
function cfDebtCard(){
  var D=cfDebts();if(!D.length)return '';cfDebtL=D;
  var b=D.map(function(g,i){return '<button type="button" class="cfpick" onclick="cfDebtGo('+i+')"><span class="cfn"><b>'+esc(g.n)+'</b><span class="mut">'+(g.k===1?'שיעור אחד לא שולם':g.k+' שיעורים לא שולמו')+(g.a>0?' · '+cfM(g.a):'')+'</span></span><span class="amt">הכנסה</span></button>'});
  return '<div class="card" data-nofold="1"><b>חייבים על שיעורים ועוד לא בחשבון</b><div class="mut" style="margin:4px 0 6px">בוחרים מי ייכנס. מי שלא בוחרים נשאר כמו שהוא.</div>'+b.slice(0,5).join('')+(b.length>5?'<details style="margin-top:8px"><summary>עוד '+(b.length-5)+'</summary>'+b.slice(5).join('')+'</details>':'')+'</div>'}
var cfDebtL=[];
function cfDebtGo(i){var g=cfDebtL[i];if(g)g.cid?cfIn(g.cid):cfIn(0,g.n)}
function cfBill(m){billMonth=m;setTab('bill');window.scrollTo(0,0)}
/* קורסים שעוד לא חוברו: הצעה לחבר יחד את הקורסים של אותו מוסד */
function cfUnCard(L,open){
  var G={},k;L.forEach(function(x){k=instOf(x);if(k)(G[k]=G[k]||[]).push(x)});
  var b=Object.keys(G).map(function(k){var n=imeta(k).name;return '<button type="button" class="cfpick" onclick="cfCrs(0,\''+esc(k)+'\')"><span class="cfn"><b>'+(n?'הקורסים של '+esc(n):'קורסים של אותו מוסד')+'</b><span class="mut">'+G[k].map(function(x){return esc(x.name)}).join(' · ')+'</span></span><span class="amt">חיבור</span></button>'}).join('')+
   '<button type="button" class="x" style="margin-top:10px" onclick="cfCrs(0)">בחירת קורסים ולקוח</button>';
  return open?'<div class="card" data-nofold="1"><b>חיבור קורסים ללקוחות</b><div class="mut" style="margin:4px 0 6px">כמה קורסים של אותו לקוח נכנסים לתיק אחד, עם חשבון אחד.</div>'+b+'</div>'
   :'<div class="card" data-nofold="1"><details><summary>קורסים בלי לקוח ('+L.length+')</summary>'+b+'</details></div>'}
function cfCrs(cid,k){
  cfEnsure();var c=cid&&cfGet(cid),C=cfList().slice().sort(function(a,b){return a.name.localeCompare(b.name,'he')});
  if(!S.courses.length){toast('עוד אין קורסים. מוסיפים במסך שיעורים');return}
  var nm=k?imeta(k).name:'',hit=nm&&cfResolve(nm,'');
  cfBox('<b class="cft">'+(c?'הקורסים של '+esc(c.name):'חיבור קורסים ללקוח')+'</b>'+
   (c?'':'<label for="cf_cc">לקוח</label><select id="cf_cc" onchange="document.getElementById(\'cf_cnb\').style.display=this.value?\'none\':\'\'"><option value="">לקוח חדש</option>'+C.map(function(x){return '<option value="'+x.id+'"'+(hit===x?' selected':'')+'>'+esc(x.name)+((x.phones||[])[0]?' · '+esc(x.phones[0]):'')+'</option>'}).join('')+'</select><div id="cf_cnb" class="grid" style="margin-top:8px'+(hit?';display:none':'')+'">'+field('cf_cn','שם הלקוח','text','value="'+esc(nm||'')+'"','full')+field('cf_cp','טלפון (לא חובה)','tel','inputmode="tel"','full')+'</div>')+
   '<div style="margin-top:12px">'+S.courses.map(function(x){var o=cfCustOf(x.id),on=c?o===c:!!(k&&!o&&instOf(x)===k);return '<label class="cfck"><input type="checkbox" data-crs="'+x.id+'"'+(on?' checked':'')+'><span><b>'+esc(x.name)+'</b>'+(o&&o!==c?'<span class="mut">עכשיו אצל '+esc(o.name)+'</span>':'')+'</span></label>'}).join('')+'</div>'+
   '<div class="mut" style="margin-top:8px">קורס שבו כל תלמיד משלם לעצמו עדיף להשאיר בלי לקוח.</div><button type="button" class="add" onclick="cfCrsSave('+(c?c.id:0)+')">שמירה</button>')}
function cfCrsSave(cid){
  var B=[].slice.call(document.querySelectorAll('#cfbox [data-crs]')),on=B.filter(function(b){return b.checked}),c=cid&&cfGet(cid);
  if(!c){
    if(!on.length){toast('סמן לפחות קורס אחד');return}
    var v=val('cf_cc');
    if(v)c=cfGet(Number(v));else{var n=val('cf_cn'),p=val('cf_cp');if(!n){toast('חסר שם הלקוח');return}if(p&&!cfTel(p)){toast('מספר הטלפון לא תקין');return}c=cfFindOrMake(n,p)}
    if(!c)return}
  var cc=cfCC();
  B.forEach(function(b){var id=b.dataset.crs,x=course(Number(id));if(b.checked)cc[id]={c:c.id,n:x?x.name:''};else if(cid&&cc[id]&&cc[id].c===c.id)delete cc[id]});
  cfFreeze();cfClose();save();cfOpenC(c.id);toast('הקורסים נשמרו בתיק של '+c.name+' ✓');
  if(!c.cs&&cfScope(c).some(function(l){return l.date&&l.date<cfFrom()&&l.date<=today()&&st(l)!=='paid'}))cfIn(c.id)}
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
  cfBox('<b class="cft">הזנת שיעור</b><div class="grid" style="margin-top:8px"><div class="full"><label for="pl_c">קורס</label><select id="pl_c">'+S.courses.map(function(c){return '<option value="'+c.id+'"'+(c.id===cid?' selected':'')+'>'+esc(c.name)+'</option>'}).join('')+'</select></div>'+
   field('pl_ld','תאריך','date','value="'+d+'"')+field('pl_h','שעות','number','inputmode="decimal" min="0.5" step="0.5" value="1"')+field('pl_t','מה לימדתי (לא חובה)','text','','full')+
   '<div class="full"><label class="cfck" style="border:0"><input type="checkbox" id="pl_j"><span>שיעור משותף לשני קורסים (×1.5)</span></label></div></div>'+
   '<button type="button" class="add" onclick="plLessonSave()">שמירת השיעור</button><button type="button" class="x" style="width:100%;margin-top:10px" onclick="cfClose();h3Go(\'quick\')">צילום עבודות של תלמידים</button>')}
function plLessonSave(){
  var c=course(Number(val('pl_c'))),d=val('pl_ld'),h=Number(val('pl_h'));if(!c)return;
  if(!incomeDate(d)){toast('בחר תאריך');return}if(!(h>0&&h<=24)){toast('כתוב כמה שעות');return}
  if(plRec(c.id,d)&&!confirm('כבר רשום שיעור ל'+c.name+' בתאריך הזה. לרשום עוד אחד?'))return;
  S.lessons.unshift({id:Date.now(),date:d,course:c.id,name:c.name+' (כולם)',all:true,plan:0,topic:val('pl_t'),price:(bill().rates[c.id]!==undefined&&bill().rates[c.id]!==''?rateOf(c):0),hours:h,wrote:'',status:'open',imgs:[],joint:!!document.getElementById('pl_j').checked});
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
(function(){var go=window.h3Go;window.h3Go=function(t){if(t==='newles'){plLesson();return}return go(t)}})();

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
function cfSiteCard(){
  if(!adminKey()||!siteEndpoint())return '<div class="card" data-nofold="1"><b>דף ההזמנות לא מחובר</b><div class="mut" style="margin:4px 0 8px">אחרי חיבור חד־פעמי, הזמנות מהאתר יופיעו כאן לבד.</div><button class="x" onclick="siteConnect()">חיבור דף ההזמנות</button></div>';
  var t=cfSiteText();return t?'<button type="button" class="cfnew" onclick="siteOrders()"><b>'+t+'</b><span>לבדיקה ואישור</span></button>':''}
/* שורה במסך הבית */
function cfHome(){
  /* פניות חדשות מוצגות במסך הבית על ידי האפליקציה עצמה */
  var tot=cfOwedAll();
  return '<button type="button" class="cfhome" onclick="cfCur=0;h3Go(\'cust\')"><b>לקוחות</b><span>'+(tot>0?'נשאר לגבות '+cfM(cfR(tot)):'אין יתרות פתוחות')+'</span></button>'}
/* בחלון "מהאתר": האם זה לקוח מוכר */
function cfSiteKnown(o){
  var c=cfResolve(o.name,o.phone);if(!c)return '<div class="mut">לקוח חדש. ייפתח לו תיק</div>';
  return '<div class="mut">לקוח קיים: '+esc(c.name)+' · '+cfBalT(cfCalc(c).bal)+'</div>'}
(function(){
  var s=document.createElement('style');s.textContent=
  '#cfbox{position:fixed;inset:0;z-index:57;display:none;align-items:flex-end;justify-content:center;background:var(--d-scrim);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}'+
  '#cfbox label{margin-top:4px}#cfbox .add{width:100%;margin-top:14px}#cfbox summary{cursor:pointer;min-height:44px;display:flex;align-items:center}.cft{font-size:19px;display:block}'+
  '.cfck{display:flex!important;align-items:center;gap:12px;min-height:52px;margin:0!important;border-bottom:1px solid var(--line);font-size:16px;color:inherit;cursor:pointer}.cfck input{width:22px;height:22px;flex:none}.cfck .mut{display:block}'+
  '.cfprev{margin-top:10px;font-size:15px;line-height:1.7}'+
  '.cfrow,.cfpick{display:flex;width:100%;justify-content:space-between;align-items:center;gap:12px;min-height:56px;padding:10px 0;border:0;border-bottom:1px solid var(--line);background:none;color:inherit;font:inherit;text-align:right;cursor:pointer}.cfrow:last-of-type{border-bottom:0}'+
  '.cfn{min-width:0;overflow-wrap:anywhere}.cfn b,.cfn .mut{display:block}'+
  '.cfname{font-size:22px;overflow-wrap:anywhere}.cfbig{margin:12px 0 4px}.cfbig span{display:block}.cfbig b{font-size:34px;line-height:1.15}'+
  '.cfsum{display:flex;flex-wrap:wrap;gap:4px 16px;font-size:14px;margin-bottom:6px}.cfacts{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}.cfacts a.x{text-decoration:none}'+
  '#app .cfl{align-items:flex-start}.cfl>div:first-child{min-width:0;overflow-wrap:anywhere}.cfl .mut{display:block}.cfam{text-align:left;white-space:nowrap}.cfob{display:flex;gap:6px;margin-top:6px}.cfob .x,.cfl .x{font-size:13px;padding:0 12px}'+
  '.cfb,.cfob .x,.cfl .x,.cfnp .x{white-space:nowrap;flex:none}'+
  '.cfnew,.cfhome{display:flex;width:100%;justify-content:space-between;align-items:center;gap:10px;min-height:54px;padding:10px 18px;margin:0 0 14px;border-radius:22px;font:inherit;font-size:15px;cursor:pointer;text-align:right}'+
  '#h3 .cfnew,#h3 .cfhome{padding:10px 18px;margin:0 0 14px}.cfnew{border:0;background:var(--d-fab);color:var(--d-fabtx)}.cfhome{border:1px solid var(--d-bd);background:var(--d-fbc);color:var(--d-tx)}.cfhome span{color:var(--d-mu)}';
  document.head.appendChild(s);
  render();setTimeout(function(){cfPull(true)},1500)})();
