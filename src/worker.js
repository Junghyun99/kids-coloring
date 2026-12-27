// Generated sw.js supplies version and files. Keep old tabs on a consistent release.
const prefix='coloring:'+self.registration.scope
const cacheName=prefix+version
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(cacheName).then(cache=>
  cache.addAll(files.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})))
 ))
})
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  for(const name of await caches.keys()){
   if(name.startsWith(prefix)&&name!==cacheName)await caches.delete(name)
  }
  await self.clients.claim()
 })())
})
self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return
 const path=req.url.slice(self.registration.scope.length).split(/[?#]/)[0]||'index.html'
 if(!files.includes(path))return
 event.respondWith(caches.open(cacheName).then(async cache=>
  await cache.match(new URL(path,self.registration.scope))||fetch(req)
 ))
})
