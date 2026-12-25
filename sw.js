const V='poklad-v19',F=['./','index.html','i18n.js','match.js','qr.js','jsqr.js','share.js','opencv.js','manifest.webmanifest','icon-192.png','icon-512.png'];
// 10 MB opencv.js sa pri novej verzii neťahá znova, skopíruje sa zo starej cache; ak ho raz zmeníš, premenuj ho
const BIG='opencv.js';
async function install(){
 const old=await caches.match(BIG),c=await caches.open(V);
 if(old)await c.put(BIG,old);
 await c.addAll(F.filter(u=>!old||u!==BIG).map(u=>new Request(u,{cache:'reload'})));
 await self.skipWaiting()}
self.addEventListener('install',e=>e.waitUntil(install()));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('poklad-')&&n!==V).map(n=>caches.delete(n)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request))));
