/* שירות offline של האפליקציה. שחרור: release-20261229-check2
   עקרונות:
   1. גרסה היא חבילה שלמה. כל הקבצים מורדים ומאומתים מול רשימת הגיבובים של השחרור הזה לפני שנכתב אחד מהם למטמון.
      כשל (קובץ חסר או גיבוב שגוי) מבטל את ההתקנה, והגרסה התקינה הקודמת ממשיכה לעבוד, גם בלי אינטרנט.
   2. קבצי אפליקציה מוגשים רק מהמטמון המאומת של השחרור הפעיל. תגובות רשת של קבצי אפליקציה לעולם לא נכנסות למטמון ולא משמשות.
   3. שמות המטמונים נושאים את נתיב ההתקנה ואת השחרור. חיפוש, שמירה וניקוי נוגעים רק במטמונים של אותה התקנה.
   4. אינו שולח נתונים, אינו מסנכרן, ואינו נוגע בנתוני המשתמש או בשום אחסון אחר. */
var REL='release-20261229-check2';
var CORE=["./", "./index.html", "./7-stk2-manifest.webmanifest", "./1-practice-feature.js", "./1-2-lesson-mail.js?v=20261223", "./customers.js", "./course-plan.js", "./today.js", "./cloud-backup.js", "./order-quick.js", "./nav.js", "./check.js", "./offline-support.js", "./1-stk6-32.png", "./3-stk6-180.png", "./4-stk6-192.png", "./5-stk6-512.png", "./6-stk6-maskable-512.png", "./1-7-hero-megillah.jpg", "./2-stk6-48.png"];
var DIGESTS={
 "index.html": "4dc1e76e166a22e88cec55e175d945de220b0652b751e6a9e983b48905a05fbd",
 "7-stk2-manifest.webmanifest": "1d3a62d0908bf39514ff82c4184488a41c7e41b46c76dbdd7b21e3b6e22d2c90",
 "1-practice-feature.js": "3dafe5a3dcfb7602e507f5901c61a1b6fc6858bd93f3271ec28176fdafcb7985",
 "1-2-lesson-mail.js": "86e4bacb80e82682fc446c8e20000ca3e97e3b4ed289d7ef5b36f9594f6db6c3",
 "customers.js": "11688eefd8e21c16cc582ba7b7b02760f4b3c9929a9a368e0125a0933d71f3fc",
 "course-plan.js": "68192378f6dd54f7e3d6c76e1247a7701f848c651231ad5e81ed298c4b23af33",
 "today.js": "f49b6f020894604f0a897777a05ab3c486314d86b04c2507a93c866320410e3a",
 "cloud-backup.js": "08e93896a1a3dc541c067dc38640fbcd2ae0475cb0ec63a4ab18eb0de917d56a",
 "order-quick.js": "4616870e85a4e01ebd32c4a93e2021ce7eb352f1a269259a5c77db2ae03c377b",
 "nav.js": "7c506d1dea84861856d94576aaca165cd0975e800f6b0f5d3c1606e33ad29289",
 "check.js": "4b9c2f744f1d70905b491fcba842f4c7113a425a72c92bfd68cb011b76bfae27",
 "offline-support.js": "c70178a9c6e3416eb27073a152e6e1be8d4b74f7ee31b086e58851837677717a",
 "1-stk6-32.png": "24a1befea43a6d8e0956df04406462c17e8b2660adf129499beacc87f65743e8",
 "3-stk6-180.png": "adce695b4bc028e07513b49baad043048e82476c90b407ba7fc199982bfeed90",
 "4-stk6-192.png": "cacf7dd04e809b19c9634a9ca7680e0129cbff72a2fad8d5aac0dbb53de11662",
 "5-stk6-512.png": "fe47e2bb6eedf82e5fc7d85786ee22f8f4e194556fd6edbd600df4b179a425a4",
 "6-stk6-maskable-512.png": "e4809a77134d0f6f403a9133ca200a641d5568b8da8d8c2387eaed48fdea3952",
 "1-7-hero-megillah.jpg": "4927a609cfd4c053f1d8f4d6d4a2133abff5f51f7c38a60921eb74bb967530eb",
 "2-stk6-48.png": "b33d57cd0227ec4a8cdf0281d048fee31266e276885178b0d3f4d004759a8db6"
};
var SCOPE_URL=new URL('./',self.location.href),SCOPE=SCOPE_URL.pathname;
function slug(p){return p.replace(/[^A-Za-z0-9]/g,function(c){return '_'+c.charCodeAt(0).toString(16)})}
var SL=slug(SCOPE),APP_PREFIX='stam-shell-'+SL+'-app-',V=APP_PREFIX+REL,FONTS='stam-shell-'+SL+'-fonts',MARK='./__release__';
function hex(buf){return Array.prototype.map.call(new Uint8Array(buf),function(b){return ('0'+b.toString(16)).slice(-2)}).join('')}
function keyOf(u){var k=new URL(u,self.location.href).pathname.slice(SCOPE.length);return k||'index.html'}
function absOf(u){return new URL(u,self.location.href).href}
function digestOf(res){return res.clone().arrayBuffer().then(function(b){return crypto.subtle.digest('SHA-256',b)}).then(hex)}
/* מוריד קובץ מהרשת ומאמת מול רשימת השחרור. לא כותב כלום */
function fetchVerified(u){
  return fetch(u+(u.indexOf('?')<0?'?':'&')+'r='+REL,{cache:'reload'}).then(function(r){
    if(!r.ok)throw new Error('missing '+u);
    return digestOf(r).then(function(d){var k=keyOf(u);if(!DIGESTS[k]||d!==DIGESTS[k])throw new Error('digest mismatch '+k);return r})});
}
self.addEventListener('install',function(e){
  e.waitUntil((function(){
    return caches.has(V).then(function(existed){
      if(existed)return caches.open(V).then(function(c){return validate(c,{rel:REL,urls:CORE,files:DIGESTS})}).then(function(ok){if(ok)return;return caches.delete(V).then(build)});
      return build();
    }).then(function(){return self.skipWaiting()});
    function build(){
      /* שלב 1: מורידים ומאמתים הכול. עדיין לא נכתב דבר */
      return Promise.all(CORE.map(fetchVerified)).then(function(resps){
        /* שלב 2: כותבים את הכול, ובסוף חותמת שחרור. אם משהו נכשל, מוחקים את המטמון החלקי */
        return caches.open(V).then(function(c){
          return Promise.all(CORE.map(function(u,i){return c.put(u,resps[i])})).then(function(){
            return c.put(MARK,new Response(JSON.stringify({rel:REL,ts:Date.now(),urls:CORE,files:DIGESTS}),{headers:{'Content-Type':'application/json'}}));
          });
        }).catch(function(err){return caches.delete(V).then(function(){throw err})});
      });
    }
  })());
});
/* בודק שמטמון הוא שחרור שלם: חותמת קיימת, כל הקבצים ברשימה קיימים והגיבוב של כל אחד תואם */
function validate(c,meta){
  return Promise.all(meta.urls.map(function(u){
    return c.match(u).then(function(r){if(!r)return false;return digestOf(r).then(function(d){return d===meta.files[keyOf(u)]})}).catch(function(){return false});
  })).then(function(a){return a.every(Boolean)});
}
function metaOf(c){return c.match(MARK).then(function(m){return m?m.json():null}).catch(function(){return null})}
/* בוחר את השחרור שמשרת את כל הבקשות: הנוכחי אם הוא שלם ומאומת, אחרת שחרור קודם שלם ומאומת של אותה התקנה */
var chosen=null;
function choose(){
  if(chosen)return chosen;
  chosen=caches.keys().then(function(ks){
    var mine=ks.filter(function(n){return n.indexOf(APP_PREFIX)===0});
    return Promise.all(mine.map(function(n){return caches.open(n).then(function(c){return metaOf(c).then(function(m){return {n:n,c:c,m:m}})})})).then(function(list){
      list=list.filter(function(x){return x.m&&x.m.urls&&x.m.files});
      list.sort(function(a,b){return (a.n===V?-1:b.n===V?1:0)||(b.m.ts-a.m.ts)});
      var i=0;
      function next(){
        if(i>=list.length)return null;
        var x=list[i++];
        return validate(x.c,x.m).then(function(ok){return ok?x:next()});
      }
      return next();
    });
  }).then(function(x){return x?{name:x.n,cache:x.c,meta:x.m}:null});
  return chosen;
}
self.addEventListener('message',function(e){
  if(e.data==='SKIP_WAITING'){
    /* דף מגרסה ישנה שלוחץ רענון אחרי שהגרסה כבר הופעלה: טוענים אותו מחדש */
    if(self.registration.active&&self.serviceWorker&&self.serviceWorker.state==='activated'){if(e.source&&e.source.navigate)e.waitUntil(e.source.navigate(e.source.url).catch(function(){}));return}
    self.skipWaiting();return}
  /* דוח מוכנות offline: שלם רק אם יש שחרור מאומת במטמון (כל הקבצים קיימים והגיבוב תואם) */
  if(e.data&&e.data.type==='STAM_OFFLINE_STATUS'&&e.ports&&e.ports[0]){
    var port=e.ports[0];
    e.waitUntil(choose().then(function(sel){port.postMessage({complete:!!sel,release:sel?sel.meta.rel:null})}).catch(function(){port.postMessage({complete:false})}));
  }
});
self.addEventListener('activate',function(e){
  e.waitUntil(choose().then(function(sel){
    return caches.keys().then(function(ks){
      var rels=[];
      return Promise.all(ks.map(function(n){
        if(n.indexOf(APP_PREFIX)===0){return caches.open(n).then(metaOf).then(function(m){rels.push({n:n,ts:m?m.ts:0})})}
        /* מטמוני גרסאות קודמות (בלי נתיב בשם): נמחקים רק אם כל הרשומות בהם שייכות לנתיב הזה. אחרת לא נוגעים */
        if(n.indexOf('stam-shell-'+SCOPE+'-')===0){
          return caches.open(n).then(function(c){return c.keys().then(function(rq){
            if(sel&&rq.every(function(r){return r.url.indexOf(SCOPE_URL.href)===0}))return caches.delete(n);
          })});
        }
      })).then(function(){
        /* שומרים את השחרור הפעיל ועוד שחרור אחד קודם של אותה התקנה. שחרורים ישנים יותר נמחקים */
        rels.sort(function(a,b){return b.ts-a.ts});
        var keep={};keep[V]=1;if(sel)keep[sel.name]=1;
        rels.forEach(function(r){if(Object.keys(keep).length<2)keep[r.n]=1});
        return Promise.all(rels.filter(function(r){return !keep[r.n]}).map(function(r){return caches.delete(r.n)}));
      });
    });
  }).then(function(){return self.clients.claim()}));
});
function swrFont(req){
  return caches.open(FONTS).then(function(c){return c.match(req).then(function(hit){
    var net=fetch(req).then(function(r){if(r&&(r.ok||r.type==='opaque'))c.put(req,r.clone());return r}).catch(function(){return hit});
    return hit||net})});
}
/* ספריית השיעורים: הדף עצמו מהרשת קודם (ובלי רשת מהמטמון), והקבצים המוצפנים מהמטמון קודם */
var LIBC='stam-lib-'+SL+'-v1';
function libFetch(req,k){
  return caches.open(LIBC).then(function(c){
    var kp=k.split('?')[0],page=(kp==='lib/'||kp==='lib/index.html');
    var key=page?new URL('./lib/index.html',SCOPE_URL).href:req.url.split('#')[0];
    function net(){return fetch(req).then(function(r){if(r&&r.ok)c.put(key,r.clone());return r})}
    function off(){return new Response('אין חיבור לאינטרנט, והקובץ הזה עוד לא נשמר במכשיר.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})}
    if(page)return net().catch(function(){return c.match(key).then(function(h){return h||off()})});
    return c.match(key).then(function(h){return h||net().catch(off)});
  });
}
/* ניתוח אותיות: הרשת קודם, ובלי רשת העותק השמור. נשמר רק אחרי שפתחו אותו פעם אחת */
function otFetch(req,k){
  return caches.open(LIBC).then(function(c){
    var p=k.split('?')[0],key=new URL('./'+(p==='otiot/'?'otiot/index.html':p),SCOPE_URL).href;
    return fetch(req).then(function(r){if(r&&r.ok)c.put(key,r.clone());return r}).catch(function(){return c.match(key).then(function(h){return h||new Response('אין חיבור לאינטרנט, והמסך הזה עוד לא נשמר במכשיר.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})})});
  });
}
self.addEventListener('fetch',function(e){
  var req=e.request;if(req.method!=='GET')return;
  var u=new URL(req.url);
  if(u.origin===location.origin){
    if(u.pathname.indexOf(SCOPE)!==0)return;
    var k0=keyOf(req.url);if(k0.indexOf('lib/')===0){e.respondWith(libFetch(req,k0));return} /* ספריית השיעורים: מטמון משלה, כדי שתיפתח גם בלי אינטרנט */
    if(k0.indexOf('otiot/')===0){e.respondWith(otFetch(req,k0));return}
    var nav=req.mode==='navigate',k=nav?'index.html':k0;
    var inRel=nav||Object.prototype.hasOwnProperty.call(DIGESTS,k);
    if(!inRel)return; /* קובץ שאינו ברשימת השחרור: עובר לרשת כמו שהוא, לא נכנס למטמון */
    e.respondWith(choose().then(function(sel){
      if(!sel)return new Response('גרסת האפליקציה במטמון אינה שלמה. יש להתחבר לרשת ולרענן.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
      var key=CORE.filter(function(x){return keyOf(x)===k})[0]||'./index.html';
      var target=(sel.meta.urls||CORE).filter(function(x){return keyOf(x)===k})[0]||key;
      return sel.cache.match(target).then(function(r){return r||new Response('חסר קובץ בגרסה המאומתת',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})});
    }));
    return}
  if(u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com'){e.respondWith(swrFont(req));return}
});

