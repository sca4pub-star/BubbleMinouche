const CACHE="bubbleminouche-eaa38618";
const FILES=["./","./app.css","./app.js","./assets/cavern.jpg","./assets/gameover.jpg","./assets/marquee.jpg","./icons/apple-touch-icon.png","./icons/icon-192.png","./icons/icon-512.png","./icons/maskable-512.png","./index.html","./manifest.webmanifest"];
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith("bubbleminouche-")&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET")return;
e.respondWith(caches.match(r,{ignoreSearch:r.mode==="navigate"}).then(hit=>hit||fetch(r).then(res=>{
if(/fonts\.(googleapis|gstatic)\.com$/.test(new URL(r.url).hostname)){const copy=res.clone();caches.open(CACHE).then(c=>c.put(r,copy));}
return res;})));});
