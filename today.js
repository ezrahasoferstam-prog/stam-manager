/* מסך "היום": מה לעשות עכשיו, בלי כסף. ותזכורת לשיעור שעבר ולא נרשם */
var TD_BACK=7;
function tdSched(c,d){
  var pk=plHas(c,d);if(pk!==null)return pk;
  var s=c.sched;if(!s||!s.days||s.days.indexOf(new Date(d+'T12:00:00').getDay())<0)return false;
  return (c.cancel||[]).indexOf(d)<0&&!holBreak(d)}
function tdNow(){var n=new Date();return ('0'+n.getHours()).slice(-2)+':'+('0'+n.getMinutes()).slice(-2)}
/* שיעורים מהמערכת הקבועה בשבוע האחרון, שהסתיימו ואין להם רישום */
function tdMissing(){
  var t=today(),out=[],skip=S.cfg.tdskip||[],now=tdNow();
  for(var i=TD_BACK;i>=0;i--){var d=addDaysIso(t,-i);
    S.courses.forEach(function(c){
      if(i===0&&!(c.sched&&c.sched.end&&c.sched.end>(c.sched.start||'')&&now>=c.sched.end))return;
      if(skip.indexOf(c.id+'|'+d)<0&&tdSched(c,d)&&!plRec(c.id,d))out.push({c:c,d:d,i:i})})}
  return out}
function tdWhen(x){return x.i===0?'היום':x.i===1?'אתמול':'ביום '+WD[new Date(x.d+'T12:00:00').getDay()]+' '+Number(x.d.slice(8))+'.'+Number(x.d.slice(5,7))}
function tdYes(cid,d){plLesson(cid,d)}
function tdNo(cid,d){
  var c=course(cid);if(!c)return;
  if(c.plan){cancelLesson(cid,d);return}
  c.cancel=c.cancel||[];if(c.cancel.indexOf(d)<0)c.cancel.push(d);save();toast('סומן שהשיעור לא התקיים')}
function tdSkip(cid,d){
  var lim=addDaysIso(today(),-30);S.cfg.tdskip=(S.cfg.tdskip||[]).filter(function(k){return k.split('|')[1]>=lim});
  S.cfg.tdskip.push(cid+'|'+d);save();toast('לא אשאל על השיעור הזה')}
function tdDays(due){return Math.round((new Date(today()+'T12:00:00')-new Date(due+'T12:00:00'))/864e5)}
function tdRow(t,sub,btns,cls){return '<div class="tdr'+(cls?' '+cls:'')+'"><div class="tdx"><b>'+t+'</b>'+(sub?'<span>'+sub+'</span>':'')+'</div><div class="tdb">'+btns+'</div></div>'}
function tdBtn(go,l,p){return '<button type="button"'+(p?' class="p"':'')+' onclick="'+go+'">'+l+'</button>'}
function tdHtml(){
  var t=today(),h='',ms=tdMissing(),max=3;
  ms.slice(0,2).forEach(function(x){var a=x.c.id+",'"+x.d+"'";
    h+=tdRow('היה '+tdWhen(x)+' שיעור ב'+esc(x.c.name)+'?','לא נרשם באפליקציה',tdBtn('tdYes('+a+')','כן, לרשום',1)+tdBtn('tdNo('+a+')','לא התקיים')+'<button type="button" class="q" aria-label="לא לשאול על השיעור הזה" onclick="tdSkip('+a+')">✕</button>','ask')});
  if(ms.length>2)h+='<div class="tdm">'+(ms.length===3?'ועוד שיעור אחד שלא נרשם':'ועוד '+(ms.length-2)+' שיעורים שלא נרשמו')+'</div>';
  S.courses.filter(function(c){return tdSched(c,t)&&!plRec(c.id,t)&&!ms.some(function(x){return x.i===0&&x.c===c})}).sort(function(a,b){return ((a.sched||{}).start||'')<((b.sched||{}).start||'')?-1:1}).forEach(function(c){var s=c.sched||{};
    h+=tdRow('שיעור היום: '+esc(c.name),s.start?'בשעה '+esc(s.start)+(s.end?' עד '+esc(s.end):''):'',tdBtn("tdYes("+c.id+",'"+t+"')",'רישום'))});
  /* הזמנות שכבר התחילו, לפי תאריך המסירה */
  var go=S.orders.filter(function(o){return o.status!=='נמסר'&&o.status!=='הוזמן'&&!(o.due&&o.due<t)}).sort(function(a,b){return (a.due||'9999')<(b.due||'9999')?-1:1});
  go.slice(0,max).forEach(function(o){var n=o.due?-tdDays(o.due):null;h+=tdRow(esc(o.name)+(o.item?' · '+esc(o.item):''),esc(o.status)+(n===null?'':' · '+(n===0?'למסירה היום':n===1?'למסירה מחר':'למסירה בעוד '+n+' ימים')),tdBtn('cfGoOrder('+o.id+')','פתיחה'))});
  if(go.length>max)h+='<button type="button" class="tdm" onclick="h3Go(\'orders\')">ועוד '+(go.length-max)+' בעבודה</button>';
  var late=overdueOrders();
  late.slice(0,max).forEach(function(o){var n=tdDays(o.due);h+=tdRow(esc(o.name)+(o.item?' · '+esc(o.item):''),'<i>באיחור '+(n===1?'של יום':n===2?'של יומיים':'של '+n+' ימים')+'</i>',tdBtn('cfGoOrder('+o.id+')','פתיחה'))});
  if(late.length>max)h+='<button type="button" class="tdm" onclick="h3Go(\'overdue\')">ועוד '+(late.length-max)+' באיחור</button>';
  if(!h)return '';
  return '<section class="tdc" aria-label="שיעורים והזמנות">'+h+'</section>'}
/* הכסף נמצא רק בהנהלת חשבונות */
cfHome=function(){return ''};
(function(){
  var old=window.h3Html;
  window.h3Html=function(){var h=old(),i=h.indexOf('<div class="wells">'),t='';try{t=tdHtml()}catch(e){}
    return i<0?h:h.slice(0,i)+t+h.slice(i)};
  /* "תשלומים" ו"הכנסות" הם מסך אחד */
  var go=setTab;setTab=function(t){return go(t==='pay'?'cash':t)};})();
function viewCash(){
  cashMonth=cashMonth||today().slice(0,7);
  var d=incomeData(),rs=d.rows.filter(function(r){return r.date.slice(0,7)===cashMonth}).sort(function(a,b){return b.date.localeCompare(a.date)}),tt={w:0,s:0,c:0,u:0},sum=0,auto=false;
  rs.forEach(function(r){var g=cashGuess(r);if(g.auto)auto=true;tt[g.c]+=incomeCents(r.amount);sum+=incomeCents(r.amount)});
  function ln(l,v,c){return v?'<div class="row"><span'+(c?' class="bad"':'')+'>'+l+'</span><span class="amt">'+money(v/100)+'</span></div>':''}
  var h='<button class="add" style="margin:0 0 14px" onclick="cfPay()">קיבלתי תשלום</button><div class="card"><div class="row" style="align-items:center"><button class="x" aria-label="חודש קודם" onclick="shiftCashMonth(-1)">→</button><b style="flex:1;text-align:center">'+esc(billMonthName(cashMonth))+'</b><button class="x" aria-label="חודש הבא" onclick="shiftCashMonth(1)">←</button></div>'+
   '<div class="row"><b>נכנס בחודש הזה</b><b class="amt ok" style="font-size:22px">'+money(sum/100)+'</b></div>'+ln('כתיבה',tt.w)+ln('מכירות',tt.s)+ln('קורסים',tt.c)+ln('ללא סיווג',tt.u,1);
  if(d.missing.length)h+='<div class="bad" style="margin-top:8px">'+(d.missing.length===1?'תשלום אחד נרשם':d.missing.length+' תשלומים נרשמו')+' בלי תאריך, בסך '+money(d.missing.reduce(function(t,x){return t+x.amount},0))+', ולא נספרים כאן</div>';
  h+='</div><div class="card"><b>התשלומים בחודש הזה</b>'+(rs.length?rs.map(function(r){var g=cashGuess(r),n=INCOME_CATS.filter(function(c){return c[0]===g.c})[0][1];return '<div class="row"><div><b>'+esc(r.name)+'</b><span class="mut">'+fdate(r.date)+' · '+esc(r.kind)+'</span></div><div style="text-align:left"><span class="amt">'+money(r.amount)+'</span><br><span class="mut">'+n+(g.auto?' (אוטומטי)':'')+'</span></div></div>'}).join(''):'<div class="empty">לא נרשמו תשלומים בחודש הזה</div>')+'</div>';
  var all=cfAll();
  h+='<details class="card tdall"'+(viewCash.o?' open':'')+' ontoggle="viewCash.o=this.open"><summary>כל התשלומים שרשמת ('+all.length+') · מחיקה</summary>'+(all.length?all.map(function(x){return '<div class="row"><div><b>'+esc(x.name)+'</b><span class="mut">'+fdate(x.date)+' · '+(x.for==='l'?'שיעורים':'תפילין')+(x.note?' · '+esc(x.note):'')+'</span></div><div style="text-align:left"><span class="amt ok">'+money(x.amount)+'</span><br>'+delBtn('payments',x.id)+'</div></div>'}).join(''):'<div class="empty">עוד לא נרשמו תשלומים</div>')+'</details>';
  return h+'<button class="x" style="width:100%" onclick="openIncome()">חישוב חודשי ובדיקת כפילויות</button>'}
(function(){var s=document.createElement('style');s.textContent=
 '#h3 .tdc{position:relative;z-index:2;margin:4px 0 26px !important;padding:6px 16px !important;border-radius:26px;background:var(--d-fbc);border:1px solid var(--d-bd);color:var(--d-tx);text-align:right}'+
 '#h3 .tdc h3{margin:0 0 4px;font-size:20px;font-weight:700;color:var(--d-tx)}'+
 '#h3 .tdr{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;padding:12px 0 !important;border-top:1px solid var(--d-bd)}#h3 .tdc>:first-child{border-top:0}'+
 '#h3 .tdx{flex:1 1 150px;min-width:0}#h3 .tdx b{display:block;font-size:16px;line-height:1.35;font-weight:600}#h3 .tdx span{display:block;font-size:14px;color:var(--d-mu);line-height:1.4}#h3 .tdx i{font-style:normal;font-weight:700;color:#B3402A}html[data-theme="dark"] #h3 .tdx i{color:#F2957C}'+
 '#h3 .tdb{display:flex;gap:8px;align-items:center}#h3 .tdr.ask .tdx,#h3 .tdr.ask .tdb{flex:1 1 100%}'+
 '#h3 .tdb button{min-height:44px;padding:0 16px !important;border-radius:22px;border:1px solid var(--d-bd);background:none;color:var(--d-tx);font:600 15px Rubik,Heebo,Arial,sans-serif;cursor:pointer}#h3 .tdb .p{background:var(--d-fab);color:var(--d-fabtx);border-color:transparent}#h3 .tdb .q{margin-inline-start:auto;border:0;padding:0 !important;width:44px;color:var(--d-mu)}'+
 '#h3 .tdm{display:block;width:100%;padding:10px 0 !important;border:0;border-top:1px solid var(--d-bd);background:none;color:var(--d-mu);font:14px Rubik,Heebo,Arial,sans-serif;text-align:right}'+
 '.tdall summary{min-height:32px;cursor:pointer;font-weight:700}.verl{font-size:12px;text-align:center;margin:24px 16px 0}.verl summary{cursor:pointer;padding:12px}'+
 '.dzset{grid-column:1/-1;min-height:52px;width:100%;border-radius:26px;border:1px solid rgba(255,255,255,.55);background:none;color:#fff;font:700 16px Rubik,Heebo,Arial,sans-serif}';
 s.textContent+='#wc-w{margin:0 0 14px}#h3 .hero-title{font-size:21px}#h3 .hero-title b{font-weight:700}#h3 .hero{margin-bottom:16px !important}';document.head.appendChild(s);try{render()}catch(e){}})();
/* בודק מחדש כשחוזרים לאפליקציה, כדי ששיעור שהסתיים יופיע */
document.addEventListener('visibilitychange',function(){if(!document.hidden&&tab==='home')try{render()}catch(e){}});
