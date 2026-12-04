const CACHE='marine-examiner-release-rc2';
const PREFIX='marine-examiner-';
const ASSETS=[
 './','./index.html','./oral.html','./tools.html','./src/deck.css','./src/deck.js','./src/camera.js','./src/voice.js','./manifest.webmanifest','./sw.js',
 './src/advisory.js','./src/final-tools.js','./src/centre.js','./src/practice.js','./src/issues.js','./src/definitions.js','./src/visual.js','./src/app.css','./src/platform.js','./src/db.js','./src/markdown.js',
 './src/speech.js','./src/examiner.js','./src/ai.js','./src/retrieval.js','./src/curriculum.js','./src/ingestion.js','./src/app.js','./src/setup.js',
 './icons/apple-touch-icon.png','./icons/icon-192.png','./icons/icon-512.png'
];
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 await cache.addAll(ASSETS);
 if(!self.registration.active)await self.skipWaiting();
})()));
self.addEventListener('message',event=>{if(event.data?.type==='SKIP_WAITING')self.skipWaiting();});
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const keys=await caches.keys();
 await Promise.all(keys.filter(key=>key.startsWith(PREFIX)&&key!==CACHE).map(key=>caches.delete(key)));
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const url=new URL(request.url);
 if(url.origin!==self.location.origin)return;
 if(request.mode==='navigate'){
  event.respondWith((async()=>{return (await (await caches.open(CACHE)).match(request,{ignoreSearch:true}))||fetch(request);})());
  return;
 }
 event.respondWith((async()=>{
  const cached=await (await caches.open(CACHE)).match(request);
  if(cached)return cached;
  try{const response=await fetch(request);if(response.ok){const cache=await caches.open(CACHE);await cache.put(request,response.clone());}return response;}
  catch{return new Response('This resource is not available offline.',{status:503,headers:{'Content-Type':'text/plain'}});}
 })());
});
