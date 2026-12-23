/* הזמנת תפילין קצרה: רש״י ור״ת מסומנים מראש, והידור הבתים, הרצועות והיד משותפים לשניהם. רק צבע הרצועות נבחר לכל זוג.
   הטופס המלא נשאר תחת "שינויים", והבחירות כאן רק ממלאות אותו */
var QK={p:4050,b:[1400,1600],i:150,r:[200,350]}; /* עם הגהה וסגירה (400) יוצא 6,200 לזוג */
function qkE(i){return document.getElementById(i)}
function qkOn(k){return PARTS.some(function(p){var c=qkE('pt_'+k+p[0]);return c&&c.checked})}
function qkPairs(){return PAIRS.filter(function(p){return qkOn(p[0])}).map(function(p){return p[0]})}
function qkSet(w){
  var was=qkPairs();
  PAIRS.forEach(function(pr){var k=pr[0],y=w==='rt'||w===k;
    PARTS.forEach(function(p){var c=qkE('pt_'+k+p[0]);if(c&&(!y||was.indexOf(k)<0))c.checked=y});
    var s=qkE('ps_'+k+'p');if(s&&(!y||was.indexOf(k)<0))s.checked=y});
  var l=qkE('ex_l0'),a=qkE('ex_a0');
  if(w!=='x'&&l&&l.value==='מחיר ההזמנה'){l.value='';a.value='';qkE('q_price').value='';qkE('q_item').value='';qkE('o_item').value=''}
  qkE('order-q').dataset.x=w==='x'?1:'';calcTotal()}
function qkHand(v){PAIRS.forEach(function(p){var e=qkE('oh_'+p[0]);if(e)e.value=v});calcTotal()}
function qkBatim(i){PAIRS.forEach(function(p){qkE('bt_'+p[0]+'b').value=i;qkE('pp_'+p[0]+'b').value=QK.b[i]});calcTotal()}
function qkStrap(i){PAIRS.forEach(function(p){qkE('pq_'+p[0]+'r').checked=!!i;qkE('pp_'+p[0]+'r').value=QK.r[i]});calcTotal()}
function qkColor(k,v){qkE('oc_'+k).value=v;calcTotal()}
function qkOther(){var l=qkE('ex_l0'),a=qkE('ex_a0');qkE('o_item').value=val('q_item');l.value='מחיר ההזמנה';a.value=val('q_price');calcTotal()}
/* לקוח קיים: הטלפון והמייל מתמלאים לבד, רק אם הם ריקים */
function qkName(){
  var n=osNorm(val('o_name')),p=qkE('o_phone'),m=qkE('o_email');if(!n)return;
  if(p&&!p.value){var f={},L=[];
    function ad(x){var k=cfTel(x);if(k&&!f[k]){f[k]=1;L.push(x)}}
    cfList().forEach(function(c){if((c.names||[]).concat(c.name||[]).some(function(y){return osNorm(y)===n}))(c.phones||[]).slice(0,1).forEach(ad)});
    if(!L.length)S.orders.forEach(function(o){if(osNorm(o.name)===n)ad(o.phone)});
    /* שני אנשים באותו שם: לא מנחשים */
    if(L.length===1)p.value=L[0]}
  if(m&&!m.value)m.value=(S.contacts||{})[val('o_name')]||''}
/* ערכי ברירת המחדל של הזמנה חדשה, לפי המחירון */
function qkInit(){
  if(editId||!qkE('order-q'))return;
  PAIRS.forEach(function(pr){var k=pr[0];PARTS.forEach(function(p){qkE('pt_'+k+p[0]).checked=true;qkE('pp_'+k+p[0]).value=p[0]==='p'?QK.p:p[0]==='i'?QK.i:QK[p[0]][0]});
    qkE('ps_'+k+'p').checked=true;qkE('pq_'+k+'r').checked=false;qkE('bt_'+k+'b').value=0;qkE('oh_'+k).value='ימני';qkE('oc_'+k).value='שחור שחור'});
  qkE('o_svc').value='0';qkE('q_price').value='';qkE('q_item').value='';qkE('order-q').dataset.x='';calcTotal()}
function qkSeg(l,a){return '<div class="qkr"><span class="qkl">'+l+'</span><div class="qks" role="group" aria-label="'+l+'">'+a.map(function(x){return '<button type="button" data-q="'+x[0]+'" onclick="'+x[2]+'">'+x[1]+'</button>'}).join('')+'</div></div>'}
function qkHtml(){
  function col(k,n){return '<div data-pair="'+k+'">'+qkSeg('צבע רצועות '+n,[['c'+k+'0','שחור שחור',"qkColor('"+k+"','שחור שחור')"],['c'+k+'1','לבן שחור',"qkColor('"+k+"','שחור לבן')"]])+'</div>'}
  return '<div id="order-q" class="full">'+qkSeg('מה מזמינים',[['rt','רש״י ור״ת',"qkSet('rt')"],['r','רש״י',"qkSet('r')"],['t','ר״ת',"qkSet('t')"],['x','אחר',"qkSet('x')"]])+
   '<div id="qk-t">'+qkSeg('יד',[['h0','ימני',"qkHand('ימני')"],['h1','שמאלי',"qkHand('שמאלי')"]])+
   qkSeg('בתים',[['b0','פרודות',"qkBatim(0)"],['b1','ריבוע רגל · 200+',"qkBatim(1)"]])+
   qkSeg('רצועות',[['s0','מהודרות',"qkStrap(0)"],['s1','לנדא · 150+',"qkStrap(1)"]])+col('r','רש״י')+col('t','ר״ת')+'</div>'+
   '<div id="qk-x" class="grid">'+field('q_item','מה מזמינים','text','placeholder="למשל מזוזה או מגילה" oninput="qkOther()"','full')+field('q_price','מחיר ₪','number','inputmode="decimal" oninput="qkOther()"','full')+'</div></div>'}
function qkDraw(){
  var q=qkE('order-q');if(!q)return;
  var ps=qkPairs(),x=!ps.length,k=ps[0]||'r',on={},cu=false;
  on[x?'x':ps.join('')]=1;on['h'+(val('oh_'+k)==='שמאלי'?1:0)]=1;on['b'+(val('bt_'+k+'b')||0)]=1;on['s'+(qkE('pq_'+k+'r').checked?1:0)]=1;
  PAIRS.forEach(function(p){on['c'+p[0]+(val('oc_'+p[0])==='שחור לבן'?1:0)]=1});
  q.querySelectorAll('button[data-q]').forEach(function(b){var y=!!on[b.dataset.q];b.classList.toggle('on',y);b.setAttribute('aria-pressed',y)});
  qkE('qk-t').hidden=x;qkE('qk-x').hidden=!x;
  q.querySelectorAll('[data-pair]').forEach(function(d){d.hidden=ps.indexOf(d.dataset.pair)<0});
  var s=qkE('qk-sum');if(s)s.innerHTML='<div class="row"><b>הלקוח משלם</b><b class="amt" style="font-size:22px">'+esc(qkE('o_net').textContent)+'</b></div>'+(qkE('o_brk').checked?'<div class="row"><span>למתווך '+money(Number(val('o_brka'))||0)+'</span><span class="amt">נשאר לי '+esc(qkE('o_brkamt').textContent)+'</span></div>':'')+'<div class="mut">'+esc(qkE('o_eta').textContent)+'</div>'}
calcTotal=(function(old){return function(){var r=old();try{qkDraw()}catch(e){}return r}})(calcTotal);
clearForm=(function(old){return function(k){old(k);if(k==='orders'){var e=editId;editId=null;qkInit();editId=e}}})(clearForm);
add=(function(old){return function(k){
  if(k==='orders'&&!editId&&qkE('order-q')){var i=qkE('o_item'),p=qkPairs();
    if(!p.length&&val('o_name')&&!i.value.trim()){toast('כתוב מה מזמינים');qkE('q_item').focus();return}
    if(i&&!i.value.trim()&&p.length)i.value=p.length>1?'תפילין רש״י ור״ת':p[0]==='r'?'תפילין רש״י':'תפילין ר״ת'}
  return old(k)}})(add);
function qkForm(){
  return '<div class="grid qkf">'+field('o_name','שם המזמין','text','list="ol" autocomplete="off" onchange="qkName()"','full')+field('o_phone','טלפון','tel','inputmode="tel"','full')+qkHtml()+field('o_due','תאריך יעד','date')+cfPaidField()+
   '<div class="full" id="qk-sum"></div></div><button class="add" onclick="add(\'orders\')">הוסף הזמנה</button>'+
   '<details class="qkd"><summary>שינויים: מחירים, הנחה, מתווך ופירוט</summary><div class="grid">'+field('o_item','תיאור ההזמנה','text','','full')+field('o_email','מייל הלקוח (לחשבונית)','email','inputmode="email"','full')+partsForm()+field('o_date','תאריך הזמנה','date','value="'+today()+'"')+'<div><label for="o_status">סטטוס</label><select id="o_status">'+STAT.map(function(s){return '<option>'+s+'</option>'}).join('')+'</select></div></div></details>'}
/* מסך ההזמנות מצייר את הטופס מחדש. ערכים שכבר מולאו נשמרים, וטופס חדש מקבל את ברירות המחדל */
render=(function(old){return function(){var had=!!qkE('order-q');var r=old.apply(this,arguments);if(!had&&qkE('order-q')&&!editId)qkInit();return r}})(render);
pvOrderBuild=(function(old){return function(){old();qkInit()}})(pvOrderBuild);
(function(){var s=document.createElement('style');s.textContent=
 '.qkr{margin:0 0 12px}.qkl{display:block;font-size:14px;color:var(--mut);margin-bottom:5px}.qks{display:flex;gap:6px}.qks button{flex:1 1 0;min-width:0;min-height:46px;padding:4px 6px;border-radius:14px;border:1px solid var(--line);background:none;color:var(--ink);font:600 15px Rubik,Heebo,Arial,sans-serif;cursor:pointer}.qks button.on{background:var(--acc);color:var(--accfg);border-color:var(--acc)}#order-q [hidden]{display:none!important}.qkd{margin-top:14px;border-top:1px solid var(--line)}.qkd summary{padding:14px 0;cursor:pointer;font-weight:600;color:var(--ink)}#qk-sum .row{border:0}';document.head.appendChild(s)})();
