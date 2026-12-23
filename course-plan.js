/* תכנית הלימוד: קורס כללי (קבוצה, עם שיעורי ביקורת), קורס פרטי, והתכנית הקודמת לקורסים שכבר התחילו.
   השיעורים נשמרים ב-S.plans עם שדה set ('g' או 'p'). שיעור בלי set שייך לתכנית הקודמת, ולא משתנה בו דבר.
   הדפים נלקחים מהספרייה המוצפנת. כאן אין סרטונים. */
var CP_L='אבגדהוזחטיכךלמםנןסעפףצץקרשת';
var CP_G=[['הכרת הקולמוס','x'],['הכרת הקלף','k'],['אות ב','ב'],['אות ד','ד'],['אות ת','ת'],['אות ה','ה'],['אותיות ו + י','וי'],['אות נ','נ'],['אות ג','ג'],['ביקורת על האותיות',''],['אות ם','ם'],['אות מ','מ'],['אות כ','כ'],['אות ל','ל'],['אותיות ז + ן','זן'],['אות ח','ח'],['אות ס','ס'],['אות פ','פ'],['אות ק','ק'],['אות ע','ע'],['אות צ','צ'],['אות ט','ט'],['אות א','א'],['אותיות ש + ר','שר'],['אותיות ך, ף, ץ','ךףץ'],['בניית שורה, מבנה המגילה ועמוד ניסיון','m'],['תחילת המגילה',''],['אמצע המגילה',''],['ביקורת על המגילה',''],['סיום המגילה','']];
var CP_P=[['הכרת הקולמוס והקלף','xk'],['אות ב','ב'],['אות ד','ד'],['אותיות ת + ה','תה'],['אותיות ו + י','וי'],['אותיות נ + ג','נג'],['אותיות ם + מ','םמ'],['אותיות כ + ל','כל'],['אותיות ז + ן','זן'],['אותיות ח + ס','חס'],['אותיות פ + ק','פק'],['אותיות ע + צ','עצ'],['אות ט','ט'],['אות א','א'],['אותיות ש + ר','שר'],['אותיות ך, ף, ץ','ךףץ'],['בניית שורה, מבנה המגילה ועמוד ניסיון','m'],['תחילת המגילה',''],['אמצע המגילה',''],['סיום המגילה','']];
var CP_N={g:'קורס כללי',p:'קורס פרטי',old:'התכנית הקודמת'},cpView='g',cpEd=0;
function cpSeed(){
  if(!S.cfg||typeof S.cfg!=='object')S.cfg={};if(S.cfg.cplan===1)return false;
  [['g',CP_G,9001000],['p',CP_P,9002000]].forEach(function(x){x[1].forEach(function(r,i){var id=x[2]+i+1;if(!findP(id))S.plans.push({id:id,set:x[0],title:r[0],unit:'',body:'',sh:r[1]})})});
  S.cfg.cplan=1;return true}
/* ---- העברה חד-פעמית לרשימות החדשות: חח״ל, איתי וחיים רובינסקי. מסמן רק מה שזוהה לפי שם השיעור, והרישומים עצמם לא משתנים ---- */
var CP_NM={'אלף':'א','בית':'ב','בת':'ב','גימל':'ג','דלת':'ד','הא':'ה','הי':'ה','וו':'ו','ואו':'ו','זין':'ז','חית':'ח','חת':'ח','טית':'ט','טת':'ט','תת':'ט','יוד':'י','כף':'כ','חף':'כ','למד':'ל','מם':'מ','נון':'נ','סמך':'ס','עין':'ע','פא':'פ','פי':'פ','פה':'פ','צדי':'צ','צדיק':'צ','קוף':'ק','ריש':'ר','רש':'ר','שין':'ש','תו':'ת','תיו':'ת','תף':'ת'},CP_FN={'כ':'ך','מ':'ם','נ':'ן','פ':'ף','צ':'ץ'};
function cpRead(t){
  t=String(t||'').replace(/["'׳״]/g,'');var o={},w=t.split(/[^א-ת]+/).filter(Boolean),inL=false,last='';
  if(/קולמוס/.test(t))o.x=1;if(/קלף|הכרת הדף/.test(t))o.k=1;
  function one(x){if(x.length===1)return x;if(CP_NM[x])return CP_NM[x];if(x[0]==='ו'){x=x.slice(1);if(x.length===1)return x;if(CP_NM[x])return CP_NM[x]}return ''}
  var pure=w.length&&w.every(function(x){return one(x)||/^סופיו?ת$/.test(x)});
  w.forEach(function(x){
    if(/^ו?ה?אות(יות)?$/.test(x)){inL=true;last='';return}
    if(!inL&&!pure)return;
    if(/^סופית$/.test(x)){if(last&&CP_FN[last]){if(o[last]===1)delete o[last];o[CP_FN[last]]=1}last='';return}
    var c=one(x);if(c){o[c]=(o[c]||0)+1;last=c}else inL=false});
  return o}
function cpMove(){
  if(S.cfg.cpmove===1||!S.courses.length)return false;S.cfg.cpmove=1;
  S.courses.forEach(function(c){
    var n=String(c.name||'').replace(/[^א-ת]/g,''),st=(c.students||[]).length===1?String(c.students[0]).replace(/[^א-ת]/g,''):'';
    var h=n.indexOf('חחל')>=0,pr=/^איתי|רובינסקי/.test(n)||/^איתי|רובינסקי/.test(st);if(!h&&!pr)return;
    var got={},rev=false;
    function take(t){var r=cpRead(t);Object.keys(r).forEach(function(k){got[k]=1});if(/ביקורת/.test(t)&&!/מגילה/.test(t))rev=true}
    cpList('old').forEach(function(p){if(planTaught(p.id,c.id))take(p.title)});
    S.lessons.forEach(function(l){if(l.course===c.id&&(!l.date||l.date<=today()))take(l.topic)});
    /* מי שכבר לומד אותיות עבר את הקולמוס והקלף */
    if(Object.keys(got).some(function(k){return CP_L.indexOf(k)>=0}))got.x=got.k=1;
    c.pset=h||(c.students||[]).length>1?'g':'p';
    S.cprog=S.cprog||{};var m=S.cprog[c.id]=S.cprog[c.id]||{};
    cpList(c.pset).forEach(function(p){var sh=String(p.sh||'');if(sh?sh.split('').every(function(k){return got[k]}):(rev&&p.id===9001010))m[p.id]=true})});
  return true}
ensurePlans=(function(old){return function(persist){var a=cpSeed(),m=cpMove(),b=old(persist);if((a||m)&&persist)save(true);return a||m||b}})(ensurePlans);
/* "הגענו עד שיעור": מסמן הכול עד אליו, ומנקה סימונים ידניים שאחריו */
function cpUpTo(cid,n){n=Number(n);S.cprog=S.cprog||{};var m=S.cprog[cid]=S.cprog[cid]||{};cpFor(cid).forEach(function(p,i){if(i<n){if(!planStat(p.id,cid).n)m[p.id]=true}else delete m[p.id]});save();toast(n?'סומן עד שיעור '+n+' ✓':'הסימונים נוקו ✓')}
function cpSet(p){return p.set||'old'}
function cpList(s){return S.plans.filter(function(p){return cpSet(p)===s})}
function cpAuto(c){
  if(cpList('old').length){
    var pr=(S.cprog||{})[c.id]||{};
    if(cpList('old').some(function(p){return pr[p.id]})||S.lessons.some(function(l){return l.course===c.id})||(c.plan&&c.plan.base>0))return 'old'}
  return !instOf(c)&&c.students.length===1?'p':'g'}
function cpOf(c){return CP_N[c.pset]&&cpList(c.pset).length?c.pset:cpAuto(c)}
function cpFor(cid){var c=course(cid);return c?cpList(cpOf(c)):[]}
function cpPick(cid,v){var c=course(cid);if(!c)return;c.pset=v;save();toast('הקורס עובד לפי: '+CP_N[v]+' ✓')}
function cpOpts(cid,cur){
  function o(p,i){return '<option value="'+Number(p.id)+'">'+(i+1)+'. '+esc(p.title)+'</option>'}
  var c=course(cid),first=c?cpOf(c):'g',p=cur&&findP(cur),out=cpList(first).map(o).join('');
  if(p&&cpSet(p)!==first)out+='<optgroup label="'+CP_N[cpSet(p)]+'">'+cpList(cpSet(p)).map(o).join('')+'</optgroup>';
  return out}
function nextPlanFor(cid){var n=cpFor(cid).filter(function(p){return !planTaught(p.id,cid)})[0];return n?n.id:0}

/* ---- עריכת הרשימה שמוצגת ---- */
function movePlan(id,d){var p=findP(id);if(!p)return;var L=cpList(cpSet(p)),q=L[L.indexOf(p)+d];if(!q)return;var a=S.plans.indexOf(p),b=S.plans.indexOf(q);S.plans[a]=q;S.plans[b]=p;save()}
function cpNew(id,t,u,b){var p={id:id,title:t,unit:u||'',body:b||''};if(cpView!=='old')p.set=cpView;S.plans.push(p)}
function addPlan(){var t=val('mp_t');if(!t){toast('כתוב כותרת לשיעור');return}cpNew(Date.now(),t,'',val('mp_b'));['mp_t','mp_b'].forEach(function(i){var e=document.getElementById(i);if(e)e.value=''});save();toast('השיעור נוסף לתכנית ✓')}
function cpEdit(){cpEd=cpEd?0:1;render()}
function cpTab(s){cpView=s;cpEd=0;render()}

/* ---- כפתורי הדפים של שיעור ---- */
function cpItems(p){var o=[];String(p.sh||'').split('').forEach(function(ch){
    if(ch==='x')o.push(['דף תרגול 1',[['פתיחה','x1','']]],['דף תרגול 2',[['פתיחה','x2','']]]);
    else if(ch==='k')o.push(['דף הכרת הקלף',[['פתיחה','k','']]]);
    else if(ch==='m')o.push(['דף בניית המגילה',[['פתיחה','m','']]]);
    else if(CP_L.indexOf(ch)>=0)o.push(['האות '+ch,[['ימניים',ch,'r'],['שמאליים',ch,'l']]])});
  return o}
function cpSheets(p){var L=cpItems(p);if(!L.length)return '';
  return '<div class="cpsh">'+L.map(function(x){return '<div><span>'+x[0]+'</span>'+x[1].map(function(b){return '<button type="button" class="x" aria-label="'+x[0]+' '+b[0]+'" onclick="cpOpen(\''+b[1]+'\',\''+b[2]+'\')">'+b[0]+'</button>'}).join('')+'</div>'}).join('')+'</div>'}
function cpFile(p){return p.file?'<div><a class="fchip"'+(isLocalImg(p.file.id)?' data-iid="'+p.file.id+'" href=""':' href="/_blob/'+p.file.id+'"')+' target="_blank" rel="noopener">📎 '+esc(p.file.name)+'</a></div>':''}
function masterBlock(){
  var op=!!ocs.plan,old=cpList('old').length;if(cpView==='old'&&!old)cpView='g';
  var h='<div class="card" data-nofold="1"><div class="row chd" onclick="tog(\'plan\')" style="border:0;padding:0"><div><b>תכנית הלימוד</b><span class="mut">כללי '+cpList('g').length+' שיעורים · פרטי '+cpList('p').length+' שיעורים</span></div><span class="arr">'+(op?'▴':'▾')+'</span></div>';
  if(!op)return h+'</div>';
  h+='<div class="cptabs">'+['g','p'].concat(old?['old']:[]).map(function(s){return '<button type="button"'+(s===cpView?' aria-current="true"':'')+' onclick="cpTab(\''+s+'\')">'+(s==='old'?'הקודמת':CP_N[s])+'</button>'}).join('')+'</div>';
  if(cpView==='old')h+='<div class="mut">נשארת כמו שהייתה, לקורסים שכבר התחילו.</div>';
  h+=cpList(cpView).map(function(p,i){
    return '<div class="cprow"><b class="cpn">'+(i+1)+'</b><div><b>'+esc(p.title)+'</b>'+(p.body?'<div class="mut" style="white-space:pre-wrap">'+esc(p.body)+'</div>':'')+cpSheets(p)+cpFile(p)+(busy==='f'+p.id?'<div class="mut">מעלה קובץ…</div>':'')+
      (cpEd?'<div class="cped"><button class="x" aria-label="למעלה" onclick="movePlan('+p.id+',-1)">▲</button><button class="x" aria-label="למטה" onclick="movePlan('+p.id+',1)">▼</button><button class="x" onclick="editPlan('+p.id+')">עריכה</button><button class="x" onclick="pickFile('+p.id+')">'+(p.file?'החלפת קובץ':'צירוף קובץ')+'</button>'+(p.file?xb('pf'+p.id,'delPlanFile('+p.id+')','הסרת קובץ'):'')+xb('pl'+p.id,'delPlan('+p.id+')','מחיקה')+'</div>':'')+'</div></div>'}).join('');
  if(cpEd)h+='<div class="sub"><b>הוספת שיעור</b><div class="grid" style="margin-top:6px"><input id="mp_t" type="text" placeholder="כותרת השיעור" style="grid-column:1/-1"><textarea id="mp_b" placeholder="הערות לשיעור (לא חובה)" style="grid-column:1/-1;height:80px"></textarea></div><button class="add" onclick="addPlan()">הוספה לתכנית</button></div>';
  return h+'<button type="button" class="x" style="width:100%;margin-top:12px" onclick="cpEdit()">'+(cpEd?'סיום עריכה':'עריכת התכנית')+'</button></div>'}
function plansBlock(c){
  var id=c.id,ct=c.contact||{},set=cpOf(c),L=cpList(set),n=L.length,done=L.filter(function(p){return planTaught(p.id,id)}).length,nx=L.filter(function(p){return !planTaught(p.id,id)})[0],ni=L.indexOf(nx);
  var h='<div class="sub"><label for="cps'+id+'">לפי איזו תכנית</label><select id="cps'+id+'" onchange="cpPick('+id+',this.value)">'+['g','p','old'].filter(function(s){return cpList(s).length}).map(function(s){return '<option value="'+s+'"'+(s===set?' selected':'')+'>'+CP_N[s]+' ('+cpList(s).length+' שיעורים)</option>'}).join('')+'</select><div style="margin-top:10px"><b>התקדמות בתכנית</b> <span class="mut">נלמדו '+done+' מתוך '+n+'</span></div>';
  if(nx){var sent=nx.sentBy&&nx.sentBy[id];h+='<div style="margin-top:6px"><span class="mut">הבא: </span><b>'+(ni+1)+'. '+esc(nx.title)+'</b>'+cpSheets(nx)+'<button class="x" onclick="mailPlan('+nx.id+','+id+')">✉️ שלח לאחראי</button>'+(nx.file?'<button class="x" onclick="shareFile('+nx.id+','+id+')">📤 שתף קובץ להדפסה</button>'+cpFile(nx):'')+(sent?'<span class="mut"> נשלח '+fdate(sent)+'</span>':'')+'</div>'}
  else if(n)h+='<div class="ok" style="margin-top:6px">✓ הקורס סיים את כל התכנית</div>';
  h+='<label for="cpu'+id+'" style="margin-top:10px">הגענו עד שיעור</label><select id="cpu'+id+'" onchange="cpUpTo('+id+',this.value)"><option value="">בחירה…</option><option value="0">עוד לא התחלנו</option>'+L.map(function(p,i){return '<option value="'+(i+1)+'">'+(i+1)+'. '+esc(p.title)+'</option>'}).join('')+'</select>';
  h+='<div style="margin-top:8px">'+L.map(function(p,i){return '<button class="pc'+(planTaught(p.id,id)?' on':'')+(i===ni?' nx':'')+'" title="'+esc(p.title)+'" onclick="togProg('+id+','+p.id+')">'+(i+1)+'</button>'}).join('')+'</div><div class="mut" style="margin-top:2px">לחיצה על מספר מסמנת שיעור כנלמד. ירוק = נלמד, מסגרת זהובה = הבא.</div>';
  return h+'<div class="sub" style="margin-top:10px"><b>אחראי על השיעור</b><div class="grid" style="margin-top:6px"><div><label for="ct_n'+id+'">שם</label><input id="ct_n'+id+'" type="text" value="'+esc(ct.name)+'" onchange="setContact('+id+')"></div><div><label for="ct_e'+id+'">מייל</label><input id="ct_e'+id+'" type="email" inputmode="email" value="'+esc(ct.email)+'" onchange="setContact('+id+')"></div></div></div></div>'}

/* ---- פתיחת דף: פענוח במכשיר, במפתח שנשמר אחרי קוד הכניסה לספרייה ---- */
var cpCur=null,cpURL='',CP_API='https://stam-library.ezrahasofer.workers.dev';
function cpK(n){try{return localStorage.getItem('lib-key-v'+n)}catch(e){return null}}
function cpRef(code,hand){
  if(code[0]==='x')return {k:1,img:'d/x2/t'+code[1]+'.jpg.bin',pdf:'d/x2/p'+code[1]+'.pdf.bin',t:'הכרת הקולמוס - דף תרגול '+code[1]};
  if(code==='k'||code==='m')return {k:3,img:'d3/'+code+'.jpg.bin',pdf:'d3/'+code+'.pdf.bin',t:code==='k'?'הכרת הקלף':'בניית המגילה'};
  var n='he-'+hand+'-'+String(CP_L.indexOf(code)+1).padStart(2,'0');
  return {k:2,img:'d2/s/'+n+'.jpg.bin?v=2',pdf:'d2/p/'+n+'.pdf.bin?v=2',t:'האות '+code+' - '+(hand==='r'?'ימניים':'שמאליים')}}
async function cpGet(r,pdf){
  var res=await fetch('./lib/'+(pdf?r.pdf:r.img));if(!res.ok)throw new Error('net');
  var b=await res.arrayBuffer(),key=await crypto.subtle.importKey('raw',Uint8Array.from(atob(cpK(r.k)),function(c){return c.charCodeAt(0)}),'AES-GCM',false,['decrypt']);
  return new Blob([await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(b,0,12)},key,new Uint8Array(b,12))],{type:pdf?'application/pdf':'image/jpeg'})}
function cpOpen(code,hand){
  var r=cpRef(code,hand);if(!cpK(r.k)){cpAsk(code,hand);return}
  var o=document.getElementById('cpov');
  if(!o){o=document.createElement('div');o.id='cpov';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.innerHTML='<div class="cpbar"><b id="cpt"></b><button type="button" class="x" id="cpx" onclick="cpClose()">סגירה</button></div><div id="cpc"></div><div class="cpact"><button type="button" class="add" onclick="cpOut(1)">שליחה לתלמיד</button><button type="button" class="x" onclick="cpOut(0)">הורדת PDF</button></div>';document.body.appendChild(o)}
  cpCur=r;document.getElementById('cpt').textContent=r.t;var c=document.getElementById('cpc');c.textContent='טוען…';o.classList.add('on');document.body.style.overflow='hidden';document.getElementById('cpx').focus();
  try{history.pushState({cp:1},'')}catch(e){}
  r.pr=cpGet(r,1);r.pr.catch(function(){});
  cpGet(r,0).then(function(b){if(cpCur!==r)return;if(cpURL)URL.revokeObjectURL(cpURL);cpURL=URL.createObjectURL(b);var i=new Image();i.alt=r.t;i.src=cpURL;i.onclick=function(){i.classList.toggle('z')};c.textContent='';c.appendChild(i)}).catch(function(e){if(cpCur===r)c.textContent=e&&e.name==='OperationError'?'הדף לא נפתח עם הקוד השמור במכשיר. פתח את ספריית האותיות והקש שוב את הקוד.':'הדף לא נטען. בדוק חיבור לאינטרנט ונסה שוב.'})}
function cpHide(){var o=document.getElementById('cpov');if(o)o.classList.remove('on');document.body.style.overflow='';cpCur=null}
function cpClose(){if(history.state&&history.state.cp)history.back();else cpHide()}
window.addEventListener('popstate',function(){if(cpCur)cpHide()});
async function cpOut(share){
  var r=cpCur;if(!r)return;
  try{var b=await (r.pr||cpGet(r,1)),name=r.t+'.pdf',f=new File([b],name,{type:'application/pdf'});
    if(share&&navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:r.t});return}
    var a=document.createElement('a'),u=URL.createObjectURL(b);a.href=u;a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(u);a.remove()},2000);
    if(share)toast('הקובץ ירד לטלפון. שלח אותו משם')
  }catch(e){if(e&&e.name==='AbortError')return;r.pr=null;toast('לא הצלחתי. בדוק חיבור לאינטרנט ונסה שוב')}}
function cpAsk(code,hand){
  cfBox('<b class="cft">קוד הכניסה לספרייה</b><div class="mut" style="margin:4px 0 8px">אותו קוד של ספריית האותיות. מקישים פעם אחת במכשיר הזה.</div><form id="cpf"><label for="cpcode">קוד כניסה</label><input id="cpcode" type="password" autocomplete="current-password" dir="ltr"><div id="cpmsg" class="mut" aria-live="polite"></div><button type="submit" class="add">פתיחה</button></form>','ביטול');
  document.getElementById('cpf').onsubmit=async function(e){e.preventDefault();var m=document.getElementById('cpmsg'),v=val('cpcode').trim();if(!v)return;m.textContent='בודק…';
    try{var q=await fetch(CP_API+'/unlock',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:v})}),j=await q.json();
      if(!q.ok||!j.key){m.textContent=j.error||'לא הצלחתי. נסה שוב';return}
      [['1','key'],['2','key2'],['3','key3']].forEach(function(x){if(j[x[1]])localStorage.setItem('lib-key-v'+x[0],j[x[1]])});
      if(!cpK(cpRef(code,hand).k)){m.textContent='הדף הזה עוד לא זמין. נסה שוב מאוחר יותר';return}
      cfClose();cpOpen(code,hand)
    }catch(err){m.textContent='אין חיבור לאינטרנט. נסה שוב'}}}
(function(){var s=document.createElement('style');s.textContent=
  '.cptabs{display:flex;gap:6px;margin:12px 0 6px}.cptabs button{flex:1;min-height:46px;border:1px solid var(--line);border-radius:14px;background:none;color:inherit;font:inherit;font-size:15px;cursor:pointer}.cptabs button[aria-current]{background:var(--d-fab);color:var(--d-fabtx);font-weight:700;border-color:transparent}'+
  '.cprow{display:flex;gap:12px;padding:12px 0;border-bottom:1px solid var(--line)}.cprow>div{flex:1;min-width:0}.cpn{flex:none;width:28px;color:var(--gold);font-variant-numeric:tabular-nums}'+
  '.cpsh{margin-top:4px}.cpsh>div{display:flex;align-items:center;gap:8px;margin-top:6px}.cpsh span{flex:1;min-width:0;color:var(--mut)}#app .cpsh .x{padding:0 13px;font-size:14px;white-space:nowrap}.cped{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}#app .cped .x{font-size:13px;padding:0 12px}'+
  '#cpov{position:fixed;inset:0;z-index:9998;display:none;flex-direction:column;background:var(--page);color:var(--ink)}#cpov.on{display:flex}.cpbar{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:calc(env(safe-area-inset-top,0px) + 8px) 14px 8px;border-bottom:1px solid var(--line)}.cpbar b{font-size:18px}#cpc{flex:1;overflow:auto;padding:10px;text-align:center}#cpc img{width:100%;background:#fff;border-radius:6px}#cpc img.z{width:250%;max-width:none}.cpact{display:flex;gap:10px;padding:10px 14px calc(env(safe-area-inset-bottom,0px) + 12px)}.cpact .add,.cpact .x{flex:1;margin:0}';
  document.head.appendChild(s);try{render()}catch(e){}})();
