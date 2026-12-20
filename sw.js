// 公開ページとアイコンだけを保存。認証・Firestore・外部サービスは扱わない。
const cacheName='mcu-watchlist-shell-v1';
const root=self.registration.scope;
const assets=['index.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-180.png'];
const urls=assets.map(path=>new URL(path,root).href);
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(urls)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys()){
      if(key.startsWith('mcu-watchlist-shell-')&&key!==cacheName)await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  url.search=url.hash='';
  const key=url.href===root?urls[0]:url.href;
  if(!urls.includes(key))return;
  event.respondWith((async()=>{
    const cache=await caches.open(cacheName);
    try{
      const response=await fetch(request);
      if(response.ok&&!response.redirected){
        try{await cache.put(key,response.clone())}catch{}
      }
      if(response.status<500)return response;
      return await cache.match(key)||response;
    }catch{
      return await cache.match(key)||Response.error();
    }
  })());
});
