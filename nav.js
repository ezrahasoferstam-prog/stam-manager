/* סרגל תחתון: "בית" קבוע באמצע, ארבעה קיצורים לבחירה, ו־+ נפרד מעל הסרגל.
   הבחירה נשמרת במכשיר הזה בלבד, במפתח נפרד, ולא נכנסת לנתוני העסק */
(function(){
  var KEY='stam-nav-v1',DEF=['orders','acc','write','lessons'];
  var OPT={
    orders:['הזמנות','orders','<rect x="3" y="7" width="18" height="13" rx="3"/><path d="M8 7V5a2 2 0 012-2h4a2 2 0 012 2v2"/>'],
    acc:['חשבונות','cust','<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>'],
    write:['כתיבה','write','<path d="M20 4c-6 0-12 5-14 14M20 4c1 6-3 13-12 15"/>'],
    lessons:['שיעורים','lessons','<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'],
    cash:['תשלומים','cash','<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v9M8.5 13l3.5 3.5 3.5-3.5"/>'],
    buys:['הוצאות','buys','<path d="M4 5h2l2 10h9l2-7H7"/><circle cx="10" cy="19" r="1.3"/><circle cx="17" cy="19" r="1.3"/>'],
    overdue:['באיחור','overdue','<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'],
    check:['בדיקה','check','<path d="M4 8V5a1 1 0 011-1h3M16 4h3a1 1 0 011 1v3M20 16v3a1 1 0 01-1 1h-3M8 20H5a1 1 0 01-1-1v-3"/><path d="M8 9h8M8 12h8M8 15h5"/>']};
  var HOME='<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-6h4v6"/>',SLOT=['ימין, ראשון','ימין, שני','שמאל, ראשון','שמאל, שני'];
  function ok(a){return Array.isArray(a)&&a.length===4&&a.every(function(x,i){return Object.prototype.hasOwnProperty.call(OPT,x)&&a.indexOf(x)===i})}
  function get(){try{var a=JSON.parse(localStorage.getItem(KEY));if(ok(a))return a}catch(e){}return DEF.slice()}
  function svg(p){return '<svg viewBox="0 0 24 24" aria-hidden="true">'+p+'</svg>'}
  /* הקיצור שמסומן כפעיל: קודם התאמה מדויקת, ואז המסך שאליו הוא שייך */
  function act(a,t){
    if(t==='home')return 'home';
    var x=a.filter(function(k){return k!=='acc'&&OPT[k][1]===t})[0];if(x)return x;
    var g={overdue:'orders',quick:'lessons',cust:'acc',cash:'acc',pay:'acc',buys:'acc',bill:'acc',income:'acc',sum:'acc'}[t];
    return a.indexOf(g)>=0?g:''}
  var last='';
  window.h3Nav=function(){
    var a=get(),t=typeof tab==='undefined'?'home':tab,on=act(a,t),k=a.join()+'|'+on,el=document.getElementById('nb');
    if(el&&k===last)return;last=k;
    if(!el){el=document.createElement('div');el.id='nb';document.body.appendChild(el)}
    function b(id,l,go,p){return '<button type="button" class="nbi'+(on===id?' on':'')+'"'+(on===id?' aria-current="page"':'')+' onclick="h3Go(\''+go+'\')"><span class="nbc">'+svg(p)+'</span><span>'+l+'</span></button>'}
    function s(i){return b(a[i],OPT[a[i]][0],OPT[a[i]][1],OPT[a[i]][2])}
    el.innerHTML='<nav class="nbb" aria-label="ניווט ראשי">'+s(0)+s(1)+b('home','בית','home',HOME)+s(2)+s(3)+'</nav><button type="button" class="nbp" aria-label="פעולות מהירות" onclick="h3Go(\'add\')">'+svg('<path d="M12 5v14M5 12h14"/>')+'</button>'};
  /* עריכת קיצורים. שום דבר לא נשמר עד "שמירה" */
  var dr=null,cur=0,back=null;
  function draw(f){
    cfBox('<b class="cft">עריכת קיצורים</b><p class="mut" style="margin:4px 0 12px">לחץ על מקום בסרגל, ואז בחר מה יהיה בו. "בית" נשאר תמיד באמצע.</p><div class="nbe" role="group" aria-label="מקומות בסרגל">'+
      [0,1,-1,2,3].map(function(i){return i<0?'<span class="nbs fix">'+svg(HOME)+'<span>בית</span></span>':'<button type="button" class="nbs'+(i===cur?' on':'')+'" aria-pressed="'+(i===cur)+'" aria-label="'+SLOT[i]+': '+OPT[dr[i]][0]+'" data-s="'+i+'" onclick="nbSlot('+i+')">'+svg(OPT[dr[i]][2])+'<span>'+OPT[dr[i]][0]+'</span></button>'}).join('')+
      '</div><div class="nbo" role="group" aria-label="מה יהיה במקום הזה">'+Object.keys(OPT).map(function(k){var y=dr[cur]===k;return '<button type="button" class="'+(y?'on':'')+'" aria-pressed="'+y+'" data-o="'+k+'" onclick="nbPick(\''+k+'\')">'+OPT[k][0]+'</button>'}).join('')+
      '</div><button type="button" class="add" style="margin:0" onclick="nbSave()">שמירה</button><button type="button" class="x" style="width:100%;margin-top:10px" onclick="nbReset()">חזרה לברירת המחדל</button>');
    var e=document.querySelector('#cfbox '+(f||'[data-s="'+cur+'"]'));if(e)e.focus()}
  window.nbEdit=function(){dzClose();dr=get();cur=0;back=document.querySelector('#nb .nbp');draw()};
  window.nbSlot=function(i){cur=i;draw()};
  /* בחירה שכבר נמצאת במקום אחר מחליפה בין שני המקומות */
  window.nbPick=function(k){var j=dr.indexOf(k);if(j>=0)dr[j]=dr[cur];dr[cur]=k;draw('[data-o="'+k+'"]')};
  window.nbReset=function(){dr=DEF.slice();cur=0;draw()};
  window.nbSave=function(){if(!ok(dr))return;var y=true;try{localStorage.setItem(KEY,JSON.stringify(dr))}catch(e){y=false}
    cfClose();h3Nav();if(back)back=document.querySelector('#nb .nbp'),back.focus();toast(y?'הקיצורים נשמרו ✓':'השמירה בטלפון נכשלה')};
  /* בזמן הקלדה ה־+ לא מסתיר את הטופס */
  function typ(e){var t=e.target;return t&&(t.nodeName==='TEXTAREA'||t.nodeName==='INPUT'&&!/^(checkbox|radio|button|file)$/.test(t.type))}
  document.addEventListener('focusin',function(e){document.body.classList.toggle('nb-typ',!!typ(e))});
  document.addEventListener('focusout',function(){document.body.classList.remove('nb-typ')});
  /* במסכים הפנימיים: גלילה למטה מסתירה את ה־+, גלילה למעלה או סוף המסך מחזירים אותו */
  var sy=0;addEventListener('scroll',function(){var y=Math.max(0,scrollY),end=y+innerHeight>=document.documentElement.scrollHeight-4;if(Math.abs(y-sy)<8&&!end)return;document.body.classList.toggle('nb-dn',tab!=='home'&&y>sy&&y>40&&!end);sy=y},{passive:true});
  var c=document.createElement('style');c.textContent=
   '#h3n,.dz-fixed{display:none!important}:root{--nb-w:min(calc(100vw - 24px),440px)}'+
   '#nb{direction:rtl;font-family:Rubik,Heebo,Arial,sans-serif;--a:#F7EBE3;--b:#EBDACE;--t:#6E5C4E;--o:#8A4B17;--e:rgba(192,115,52,.18);--s:0 10px 26px rgba(150,115,90,.38),inset 0 1px 0 #FFFCF9}html[data-theme="dark"] #nb{--a:#2D2425;--b:#1F191A;--t:#C3B1A5;--o:#F5B271;--e:rgba(240,163,92,.18);--s:0 10px 26px #050304,inset 0 1px 0 #453838}'+
   '#nb .nbb{position:fixed;z-index:19;left:50%;transform:translateX(-50%);bottom:calc(12px + env(safe-area-inset-bottom,0px));width:var(--nb-w);height:72px;box-sizing:border-box;padding:6px;display:flex;border-radius:36px;background:linear-gradient(145deg,var(--a),var(--b));box-shadow:var(--s)}'+
   '#nb .nbi{flex:1 1 0;min-width:0;height:60px;padding:0;border:0;background:none;color:var(--t);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font:500 12px/1.2 inherit;font-family:inherit;border-radius:28px;cursor:pointer;white-space:nowrap}#nb .nbi.on{color:var(--o);font-weight:700}'+
   '#nb .nbc{display:grid;place-items:center;width:48px;height:32px;border-radius:16px}#nb .on .nbc{background:var(--e)}'+
   '#nb svg,.nbs svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}#nb .on svg{stroke-width:2.1}'+
   '#nb .nbp{position:fixed;z-index:19;left:calc(50% - var(--nb-w)/2 + 6px);bottom:calc(96px + env(safe-area-inset-bottom,0px));width:58px;height:58px;padding:0;border:0;border-radius:50%;display:grid;place-items:center;color:#5A3416;background:linear-gradient(145deg,#F5B87A,#E2934F);box-shadow:0 8px 20px rgba(150,90,40,.4),inset 0 2px 3px #FAD4AC;cursor:pointer}#nb .nbp svg{width:27px;height:27px;stroke-width:2.6}'+
   '#nb .nbp{transition:transform .18s,opacity .18s}body.nb-dn #nb .nbp{transform:scale(.6);opacity:0;pointer-events:none}@media(prefers-reduced-motion:reduce){#nb .nbp{transition:none}}body.nb-typ #nb .nbp{visibility:hidden}#nb button:focus-visible{outline:3px solid var(--o);outline-offset:2px}'+
   'body.dz-in main,body.dz-in #app{scroll-padding-bottom:170px}body.dz-in{padding-bottom:calc(168px + env(safe-area-inset-bottom,0px))!important}#dz-home #h3{padding-bottom:calc(168px + env(safe-area-inset-bottom,0px))!important;box-sizing:border-box}'+
   '.nbe{display:flex;gap:4px;margin-bottom:16px}.nbs{flex:1 1 0;min-width:0;min-height:64px;padding:6px 0;border-radius:16px;border:1.5px solid var(--line);background:none;color:var(--ink);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font:500 12px Rubik,Heebo,Arial,sans-serif;cursor:pointer}.nbs.fix{border-style:dashed;color:var(--mut);cursor:default;box-sizing:border-box}.nbs.on{border-color:var(--acc);box-shadow:inset 0 0 0 1.5px var(--acc)}'+
   '.nbo{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:8px;margin-bottom:16px}.nbo button{min-height:46px;border-radius:14px;border:1px solid var(--line);background:none;color:var(--ink);font:600 15px Rubik,Heebo,Arial,sans-serif;cursor:pointer}.nbo button.on{background:var(--acc);color:var(--accfg);border-color:var(--acc)}';
  document.head.appendChild(c);
  var o=document.getElementById('h3n');if(o)o.remove();h3Nav()})();
