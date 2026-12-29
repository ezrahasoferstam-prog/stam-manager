/* בדיקת מחשב וניתוח אותיות, בתוך האפליקציה. שום דבר מהם לא נטען עד שפותחים, ומשתחרר מהזיכרון כמה דקות אחרי שסוגרים.
   בדיקת המחשב היא אותה תוכנה שבכתובת studio/bdika, ולכן כל שיפור שלה מגיע לכאן לבד */
(function(){
  var T={bd:['בדיקת מחשב','../studio/bdika/index.html'],ot:['ניתוח אותיות','./otiot/index.html']},cur='bd',off=0,ret=null;
  var IC='<path d="M4 8V5a1 1 0 011-1h3M16 4h3a1 1 0 011 1v3M20 16v3a1 1 0 01-1 1h-3M8 20H5a1 1 0 01-1-1v-3"/><path d="M8 9h8M8 12h8M8 15h5"/>';
  function el(){return document.getElementById('ckov')}
  function fit(f){ /* בתוך האפליקציה אין צורך בכותרת ובכפתור ההתקנה של התוכנה הנפרדת */
    try{var d=f.contentDocument,s=d.createElement('style');s.textContent='header h1,#inst{display:none!important}header{padding-top:12px!important}';d.head.appendChild(s)}catch(e){}}
  function show(k){cur=k;var o=el();['bd','ot'].forEach(function(x){
      var f=o.querySelector('[data-f="'+x+'"]');o.querySelector('[data-t="'+x+'"]').setAttribute('aria-selected',x===k);
      if(x===k&&!f){f=document.createElement('iframe');f.dataset.f=x;f.title=T[x][0];f.setAttribute('allow','web-share; camera');if(x==='bd')f.onload=function(){fit(f)};f.src=T[x][1];o.appendChild(f)}
      if(f)f.hidden=x!==k})}
  window.ckOpen=function(k){var o=el();clearTimeout(off);ret=document.activeElement;
    if(!o){o=document.createElement('div');o.id='ckov';o.setAttribute('role','dialog');o.setAttribute('aria-label','בדיקה וניתוח');
      o.innerHTML='<div class="ckb"><div class="ckt" role="tablist"><button type="button" role="tab" data-t="bd">בדיקת מחשב</button><button type="button" role="tab" data-t="ot">ניתוח אותיות</button></div><button type="button" class="ckx">חזרה</button></div>';
      o.querySelectorAll('[data-t]').forEach(function(b){b.onclick=function(){show(b.dataset.t)}});o.querySelector('.ckx').onclick=function(){history.back()};document.body.appendChild(o)}
    if(!o.classList.contains('on')){o.classList.add('on');document.body.style.overflow='hidden';try{history.pushState({ck:1},'')}catch(e){}}
    show(k||cur);o.querySelector('[data-t="'+cur+'"]').focus()};
  function hide(){var o=el();if(!o||!o.classList.contains('on'))return;o.classList.remove('on');document.body.style.overflow='';off=setTimeout(function(){o.remove()},3e5);if(ret&&ret.isConnected)ret.focus()}
  window.addEventListener('popstate',function(e){if(!(e.state&&e.state.ck))hide()});
  document.addEventListener('keydown',function(e){var o=el();if(e.key==='Escape'&&o&&o.classList.contains('on'))history.back()});
  /* כניסות: כרטיס במסך הכתיבה, כפתור בכלים, וקיצור לבחירה בסרגל */
  function card(){if(typeof tab==='undefined'||tab!=='write'||document.getElementById('ckcard'))return;var a=document.getElementById('app');if(!a)return;
    a.insertAdjacentHTML('beforeend','<div class="card" id="ckcard" data-nofold="1"><b style="font-size:18px">בדיקה וניתוח</b><div class="ck2"><button type="button" onclick="ckOpen(\'bd\')">בדיקת מחשב</button><button type="button" onclick="ckOpen(\'ot\')">ניתוח אותיות</button></div></div>')}
  /* תוצאת בדיקת מחשב בהזמנה. עזרא קובע אותה, לא התוכנה. x.chk={זוג:{v:'ok'|'bad',d:תאריך}} */
  function parts(x){var a=PAIRS.filter(function(p){return hasPar(x,p[0])}).map(function(p){return [p[0],p[1].replace('תפילין ','')]});
    if(!a.length&&/תפילין|מזוז|מגיל|ספר תורה|פרשיות/.test(x.item||''))a=[['a','']];return a}
  function res(x,k){var c=x.chk&&typeof x.chk==='object'?x.chk[k]:null;return c&&(c.v==='ok'||c.v==='bad')?c:null}
  function tag(x){var p=parts(x),ok=0,bad=0,w='';p.forEach(function(q){var c=res(x,q[0]);if(c)c.v==='ok'?ok++:(bad++,w=q[1])});
    if(!ok&&!bad)return '';return '<span class="ckr '+(bad?'bad':'ok')+'">'+(bad?(bad<p.length?w+' ':'')+'לא עבר בדיקת מחשב':ok===p.length?'עבר בדיקת מחשב ✓':'עברו בדיקת מחשב: '+ok+' מתוך '+p.length)+'</span>'}
  function box(x){var p=parts(x);if(!p.length)return '';
    return '<div class="sub cko" data-o="'+x.id+'"><b>בדיקת מחשב</b>'+p.map(function(q){var c=res(x,q[0]),d=c&&/^\d{4}-\d\d-\d\d$/.test(c.d)?c.d.split('-').slice(1).reverse().map(Number).join('.'):'';
      function b(v,t){var on=!!c&&c.v===v;return '<button type="button" class="ck'+v+'" aria-pressed="'+on+'" onclick="ckSet('+x.id+',\''+q[0]+'\',\''+v+'\')">'+t+'</button>'}
      return '<div class="ckl"><span>'+(q[1]||'תוצאה')+(d?'<small>'+d+'</small>':'')+'</span>'+b('ok','עבר')+b('bad','לא עבר')+'</div>'}).join('')+'<button type="button" class="x" onclick="ckOpen(\'bd\')">פתיחת בדיקת המחשב</button></div>'}
  /* לחיצה שנייה על אותה תוצאה מבטלת אותה. מעדכנים רק את הכרטיס, כדי שלא ייסגר */
  window.ckSet=function(id,k,v){var x=findO(id);if(!x)return;var c=res(x,k),n=Object.assign({},x.chk);if(c&&c.v===v)delete n[k];else n[k]={v:v,d:today()};if(Object.keys(n).length)x.chk=n;else delete x.chk;save(true);
    document.querySelectorAll('.cko[data-o="'+id+'"]').forEach(function(e){var row=e.closest('.orow'),f=document.createElement('div');f.innerHTML=box(x);e.replaceWith(f.firstChild);
      var o=row&&row.querySelector('.osum');if(!o)return;var t=o.querySelector('.ckr');if(t)t.remove();o.querySelector('.oleft').insertAdjacentHTML('beforebegin',tag(x))});
    var u=document.querySelector('.cko[data-o="'+id+'"] [onclick*="\''+k+'\',\''+v+'\'"]');if(u)u.focus()};
  var or=window.ordRow;window.ordRow=function(x){var h=or.apply(this,arguments);try{var a='<span class="oleft ',i=h.indexOf(a);if(i>0)h=h.slice(0,i)+tag(x)+h.slice(i);
    a='<div style="display:flex;gap:6px;margin-top:4px;align-items:center"><select class="st"';i=h.indexOf(a);if(i>0)h=h.slice(0,i)+box(x)+h.slice(i)}catch(e){}return h};
  var r=window.render;window.render=function(){var x=r.apply(this,arguments);try{card()}catch(e){}return x};
  var go=window.h3Go;window.h3Go=function(t){if(t==='check'){dzClose();ckOpen();return}return go(t)};
  var g=document.getElementById('dz-g-more');if(g)g.insertAdjacentHTML('beforeend','<button type="button" class="bub" onclick="h3Go(\'check\')"><span class="bi"><svg viewBox="0 0 24 24">'+IC+'</svg></span><span class="bl">בדיקה וניתוח</span></button>');
  var c=document.createElement('style');c.textContent='#ckov{position:fixed;inset:0;z-index:9999;background:var(--page);display:none;flex-direction:column}#ckov.on{display:flex}'+
    '.ckb{display:flex;gap:8px;align-items:center;justify-content:space-between;padding:calc(env(safe-area-inset-top,0px) + 8px) 12px 8px;background:var(--sheet);border-bottom:2px solid var(--gold)}.ckt{display:flex;gap:6px;min-width:0}'+
    '.ckb button,.ck2 button{font:600 15px Rubik,Heebo,Arial,sans-serif;min-height:44px;padding:6px 12px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--ink);cursor:pointer}.ckb [aria-selected=true]{background:var(--acc);color:var(--accfg);border-color:var(--acc)}'+
    '#ckov iframe{flex:1;width:100%;border:0;background:var(--page)}#ckov iframe[hidden]{display:none}.ck2{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}.ck2 button{min-height:50px;font-size:16px}'+
    '.ckr{font-size:13px;font-weight:600}.ckr.ok{color:#2b6a3c}.ckr.bad{color:#a8321f}[data-theme=dark] .ckr.ok{color:#8fd3a0}[data-theme=dark] .ckr.bad{color:#ff9c88}'+
    '.ckl{display:flex;gap:6px;align-items:center;margin:6px 0}.ckl span{flex:1;min-width:0}.ckl small{display:block;color:var(--mut)}.ckl button{font:600 15px Rubik,Heebo,Arial,sans-serif;min-height:44px;padding:4px 11px;white-space:nowrap;border-radius:12px;border:1px solid var(--line);background:none;color:var(--ink);cursor:pointer}.ckl .ckok[aria-pressed=true]{background:#2b6a3c;border-color:#2b6a3c;color:#fff}.ckl .ckbad[aria-pressed=true]{background:#a8321f;border-color:#a8321f;color:#fff}';
  document.head.appendChild(c);if(typeof tab!=='undefined'&&tab==='write')card()})();
