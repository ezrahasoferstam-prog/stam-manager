importScripts('engine.js','core.js');
let cls=null;
onmessage=async e=>{const{imgs,refs}=e.data;try{if(!cls){const r=await fetch('model.json');if(!r.ok)throw 0;cls=loadNet(await r.json())}
  const ref=buildRef(refs),L=[];for(let i=0;i<imgs.length;i++){postMessage({step:i});const{g,w,h}=imgs[i];try{const q=look(g,w,h,cls,ref);if(q.conf>.5&&q.n>=3)L.push(q)}catch(x){}}
  if(!L.length)return postMessage({err:'read'});postMessage({ok:merge(L,ref),bad:imgs.length-L.length})}catch(x){postMessage({err:'load'})}};
