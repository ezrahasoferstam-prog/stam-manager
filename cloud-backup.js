/* גיבוי אוטומטי מוצפן. ההצפנה נעשית בטלפון, והמפתח נגזר מקוד הכניסה של ספריית האותיות. השרת מקבל רק קבצים מוצפנים */
(function(){
  var API='https://stam-backup.ezrahasofer.workers.dev',KEY='stam-bk',busy=false,tm=0,GAP=3600000,RETRY=900000,lastTry=0;
  function conf(){try{return JSON.parse(localStorage.getItem(KEY))||null}catch(e){return null}}
  function put(o){localStorage.setItem(KEY,JSON.stringify(o))}
  function b64(b){return btoa(String.fromCharCode.apply(null,new Uint8Array(b)))}
  function un(s){return Uint8Array.from(atob(s),function(c){return c.charCodeAt(0)})}
  function db(m,f){return new Promise(function(res,rej){var q=indexedDB.open('stam-cloud',1);q.onupgradeneeded=function(){q.result.createObjectStore('k')};q.onerror=function(){rej(q.error)};q.onsuccess=function(){var t=q.result.transaction('k',m),r=f(t.objectStore('k'));t.oncomplete=function(){q.result.close();res(r.result)};t.onerror=function(){rej(t.error)}}})}
  function derive(code,salt){return crypto.subtle.importKey('raw',new TextEncoder().encode(code),'PBKDF2',false,['deriveKey']).then(function(k){return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:un(salt),iterations:310000},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])})}
  async function seal(k,buf){var iv=crypto.getRandomValues(new Uint8Array(12)),c=await crypto.subtle.encrypt({name:'AES-GCM',iv:iv},k,buf);return new Blob([iv,c])}
  async function unseal(k,buf){var u=new Uint8Array(buf);return crypto.subtle.decrypt({name:'AES-GCM',iv:u.slice(0,12)},k,u.slice(12))}
  async function call(p,o,raw){
    var r=await fetch(API+p,Object.assign({method:'POST'},o));
    if(!r.ok){var j={};try{j=await r.json()}catch(e){}var er=new Error(j.error||'השרת לא ענה');er.st=r.status;er.otp=!!j.otp;throw er}
    return raw?r.arrayBuffer():r.json()}
  function hd(t,i){var h={'X-Token':t};if(i)h['X-Info']=JSON.stringify(i);return h}
  function count(s){return (s.orders||[]).length+(s.lessons||[]).length+(s.courses||[]).length+(s.payments||[]).length+(s.writing||[]).length+(s.buys||[]).length}
  async function enroll(code,otp){
    var c0=conf(),r=await call('/enroll',{headers:Object.assign({'Content-Type':'application/json'},c0&&c0.token?{'X-Token':c0.token}:{}),body:JSON.stringify({code:code,otp:otp||''})}),k=await derive(code,r.salt);
    await db('readwrite',function(s){return s.put(k,'key')});
    var c=conf()||{};c.token=r.token;c.dev=c.dev||Math.random().toString(36).slice(2,10).padEnd(8,'0');c.err='';put(c);return k}
  /* שולח עותק אחד ליום לכל מכשיר. ימים קודמים נשארים. אפליקציה ריקה לא נשלחת */
  async function run(force){
    var c=conf();if(!c||!c.token||busy)return false;
    if(!count(S)){draw();return false}
    if(!force&&(c.ts===S.ts||!navigator.onLine||Date.now()-lastTry<RETRY&&c.err||c.day===today()&&Date.now()-(c.at||0)<GAP))return false;
    busy=true;lastTry=Date.now();draw();
    try{
      var k=await db('readonly',function(s){return s.get('key')});if(!k)throw new Error('צריך להפעיל את הגיבוי מחדש');
      var ts=S.ts,txt=JSON.stringify(S),n=count(S),ls=await call('/list',{headers:hd(c.token)}),have={},big=0;
      ls.imgs.forEach(function(x){have[x]=1});
      var ids=await idbKeys();
      for(var i=0;i<ids.length;i++){if(have[ids[i]]||!/^idb_/.test(ids[i]))continue;
        var bl=await idbGet(ids[i]);if(!bl)continue;if(bl.size>23*1048576){big++;continue}
        var u=new TextEncoder().encode(await blobToB64(bl)),z=await gz(u);
        await call('/put?k='+encodeURIComponent('i/'+ids[i]),{headers:hd(c.token),body:await seal(k,z)})}
      var day=today();
      await call('/put?k='+encodeURIComponent('s/'+day+'/'+c.dev),{headers:hd(c.token,{n:n}),body:await seal(k,await gz(new TextEncoder().encode(txt)))});
      c=conf()||c;c.at=Date.now();c.ts=ts;c.day=day;c.err='';c.big=big;put(c);
      localStorage.setItem('sofer_last_backup',String(c.at));
      busy=false;draw();if(tab==='home')render();return true
    }catch(e){c=conf()||c;c.err=e.st?e.message:(e.message&&/[א-ת]/.test(e.message)?e.message:'אין חיבור לשרת הגיבוי');if(e.st===401)c.token='';put(c);busy=false;draw();return false}}
  async function pipe(u,S2){return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(S2)).arrayBuffer())}
  function gz(u){return pipe(u,new CompressionStream('gzip'))}
  function ungz(u){return pipe(u,new DecompressionStream('gzip'))}
  function when(ms){var d=new Date(ms);return (fmtL(d)===today()?'היום':d.toLocaleDateString('he-IL',{day:'numeric',month:'numeric'}))+' בשעה '+d.toLocaleTimeString('he-IL',{hour:'2-digit',minute:'2-digit'})}
  function draw(){
    var e=document.getElementById('bk-auto');if(!e)return;var c=conf(),on=c&&c.token;
    e.innerHTML='<b class="h">גיבוי אוטומטי</b>'+(on?
      '<p role="status">'+(busy?'מגבה עכשיו…':c.err?'הגיבוי האחרון לא הצליח: '+esc(c.err)+'. אנסה שוב לבד.':c.at?'✓ פעיל. גובה לאחרונה '+when(c.at)+'.':'פעיל. הגיבוי הראשון עוד לא הושלם.')+(c.big?' '+c.big+' קבצים גדולים מדי לא נכנסו לגיבוי.':'')+'</p><button type="button" class="dzbtn" onclick="bkNow()"><span>גיבוי עכשיו</span></button>':
      '<p>'+(c&&c.err?esc(c.err)+'. ':'')+'הנתונים יישמרו לבד בכל יום, מוצפנים, בחשבון Cloudflare שלך. מפעילים פעם אחת עם הקוד של ספריית האותיות.</p><button type="button" class="dzbtn" onclick="bkOn()"><span>הפעלת גיבוי אוטומטי</span></button>')+
      '<button type="button" class="dzbtn" style="margin-top:10px" onclick="bkRestore()"><span>שחזור מהגיבוי האוטומטי</span></button><button type="button" class="dzbtn" style="margin-top:10px" onclick="tfOn()"><span>אימות דו־שלבי לקוד הכניסה</span></button>'}
  function ask(title,txt,btn,fn,run2){
    dzClose();cfBox('<b class="cft">'+title+'</b><p>'+txt+'</p><form id="bkf"><label for="bkc">הקוד של ספריית האותיות</label><input id="bkc" type="password" autocomplete="current-password" dir="ltr"><div id="bkod" hidden><label for="bko">קוד מאפליקציית הקודים</label><input id="bko" autocomplete="one-time-code" dir="ltr"></div><p id="bkm" class="bad" aria-live="polite" style="min-height:24px"></p><button type="submit" class="add" style="margin:0">'+btn+'</button></form>');
    var f=document.getElementById('bkf'),m=document.getElementById('bkm'),g=false;document.getElementById('bkc').focus();
    f.onsubmit=function(ev){ev.preventDefault();if(g)return;var v=document.getElementById('bkc').value.trim();if(!v){m.textContent='כתוב את הקוד';return}
      g=true;m.textContent='בודק…';(run2||enroll)(v,document.getElementById('bko').value).then(fn).catch(function(e){g=false;if(e.otp&&document.getElementById('bkod')&&document.getElementById('bkod').hidden){document.getElementById('bkod').hidden=false;document.getElementById('bko').focus()}var x=document.getElementById('bkm');if(x)x.textContent=e.st?e.message:'צריך אינטרנט כדי להפעיל. נסה שוב'})}}
  window.bkOn=function(){ask('הפעלת גיבוי אוטומטי','בלי הקוד הזה אי אפשר לפתוח את הגיבוי, אז שמור אותו במקום בטוח גם מחוץ לטלפון.','הפעלה',async function(){
    if(!count(S)){cfClose();toast('הגיבוי הופעל');return}
    var ok=await run(true);cfClose();toast(ok?'הגיבוי האוטומטי פועל ✓':'הופעל, אבל הגיבוי הראשון לא הושלם. אנסה שוב לבד')})};
  /* אימות דו-שלבי: קוד משתנה מאפליקציית קודים, נוסף על קוד הכניסה */
  var LIB='https://stam-library.ezrahasofer.workers.dev';
  async function lib(p,o){var r=await fetch(LIB+p,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(o)}),j={};try{j=await r.json()}catch(e){}if(!r.ok){var er=new Error(j.error||'השרת לא ענה');er.st=r.status;er.otp=!!j.otp;throw er}return j}
  window.tfOn=function(){var cd='';ask('אימות דו־שלבי','מתקינים בטלפון אפליקציית קודים, למשל Google Authenticator. אחרי ההפעלה, כניסה במכשיר חדש ושחזור גיבוי ידרשו גם קוד משתנה ממנה.','המשך',function(j){
    cfBox('<b class="cft">חיבור לאפליקציית הקודים</b><p><a class="add" style="display:flex;align-items:center;justify-content:center;text-decoration:none;margin:0" href="'+esc(j.url)+'">פתיחה באפליקציית הקודים</a></p><p>או הקלדה ידנית של המפתח:</p><p dir="ltr" style="font:600 16px monospace;word-break:break-all;user-select:all">'+esc(j.secret.match(/.{1,4}/g).join(' '))+'</p><form id="tff"><label for="tfc">הקוד שמופיע באפליקציה</label><input id="tfc" inputmode="numeric" autocomplete="one-time-code" dir="ltr" maxlength="7"><p id="tfm" class="bad" aria-live="polite" style="min-height:24px"></p><button type="submit" class="add" style="margin:0">הפעלה</button></form>');
    document.getElementById('tff').onsubmit=function(ev){ev.preventDefault();lib('/totp/confirm',{code:cd,otp:document.getElementById('tfc').value}).then(function(k){cd='';
      cfBox('<b class="cft">האימות הדו־שלבי פועל ✓</b><p><b>שמור את קודי החירום האלה מחוץ לטלפון.</b> אם הטלפון יאבד, כל קוד מכניס אותך פעם אחת. הם לא יוצגו שוב.</p><p dir="ltr" id="tfr" style="font:600 15px/1.9 monospace;user-select:all">'+k.recovery.map(esc).join('<br>')+'</p>','שמרתי, סגירה')
    }).catch(function(e){var m=document.getElementById('tfm');if(m)m.textContent=e.st?e.message:'צריך אינטרנט. נסה שוב'})}
  },function(v,o){cd=v;return lib('/totp/begin',{code:v,otp:o})})};
  window.bkNow=async function(){toast('מגבה…');toast(await run(true)?'הגיבוי הושלם ✓':'הגיבוי לא הצליח')};
  window.bkRestore=function(){ask('שחזור מהגיבוי האוטומטי','לפני שמשהו מוחלף תבחר תאריך ותאשר.','המשך',async function(k){
    var c=conf(),ls=await call('/list',{headers:hd(c.token)}),L=ls.snaps.sort(function(a,b){return (b.m.at||0)-(a.m.at||0)});window._bk={k:k,L:L,im:ls.imgs};
    cfBox('<b class="cft">איזה גיבוי לשחזר?</b>'+(L.length?L.map(function(x,i){return '<button type="button" class="x" style="width:100%;margin-top:8px" onclick="bkPick('+i+')">'+(x.m.at?when(x.m.at):x.k.split('/')[1])+' · '+(x.m.n||0)+' רשומות</button>'}).join(''):'<p>עוד אין גיבוי שמור</p>'))})};
  window.bkPick=async function(i){
    var b=window._bk,c=conf();if(!b)return;cfClose();toast('מוריד את הגיבוי…');
    try{
      var get=async function(k){return new TextDecoder().decode(await ungz(await unseal(b.k,await call('/get?k='+encodeURIComponent(k),{headers:hd(c.token)},true))))};
      var st=JSON.parse(await get(b.L[i].k)),im={},ids=localImageRefs(st),miss=0;
      for(var j=0;j<ids.length;j++){if(b.im.indexOf(ids[j])<0){miss++;continue}im[ids[j]]=await get('i/'+ids[j])}
      if(miss){toast('חסרים בגיבוי הזה '+miss+' קבצים, ולכן הוא לא שוחזר');return}
      importData({files:[new File([JSON.stringify({v:2,state:st,images:im})],'backup.json',{type:'application/json'})],value:''})
    }catch(e){toast('השחזור נכשל. הנתונים שלך לא השתנו')}window._bk=null};
  var sv=window.save;window.save=function(){var r=sv.apply(this,arguments);clearTimeout(tm);tm=setTimeout(run,20000);return r};
  window.addEventListener('online',function(){setTimeout(run,3000)});
  document.addEventListener('visibilitychange',function(){run()});
  setInterval(run,600000);setTimeout(run,8000);
  window.bkDraw=draw;window.bkState=conf;draw()})();
