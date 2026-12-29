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
  var r=window.render;window.render=function(){var x=r.apply(this,arguments);try{card()}catch(e){}return x};
  var go=window.h3Go;window.h3Go=function(t){if(t==='check'){dzClose();ckOpen();return}return go(t)};
  var g=document.getElementById('dz-g-more');if(g)g.insertAdjacentHTML('beforeend','<button type="button" class="bub" onclick="h3Go(\'check\')"><span class="bi"><svg viewBox="0 0 24 24">'+IC+'</svg></span><span class="bl">בדיקה וניתוח</span></button>');
  var c=document.createElement('style');c.textContent='#ckov{position:fixed;inset:0;z-index:9999;background:var(--page);display:none;flex-direction:column}#ckov.on{display:flex}'+
    '.ckb{display:flex;gap:8px;align-items:center;justify-content:space-between;padding:calc(env(safe-area-inset-top,0px) + 8px) 12px 8px;background:var(--sheet);border-bottom:2px solid var(--gold)}.ckt{display:flex;gap:6px;min-width:0}'+
    '.ckb button,.ck2 button{font:600 15px Rubik,Heebo,Arial,sans-serif;min-height:44px;padding:6px 12px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--ink);cursor:pointer}.ckb [aria-selected=true]{background:var(--acc);color:var(--accfg);border-color:var(--acc)}'+
    '#ckov iframe{flex:1;width:100%;border:0;background:var(--page)}#ckov iframe[hidden]{display:none}.ck2{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}.ck2 button{min-height:50px;font-size:16px}';
  document.head.appendChild(c);if(typeof tab!=='undefined'&&tab==='write')card()})();
