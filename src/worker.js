// Generated sw.js supplies version and revisions. Keep old tabs on a consistent release.
const scope=self.registration.scope
const prefix='coloring:'+scope
const cacheName=prefix+version
const keyFor=path=>new URL(path+'?revision='+revisions[path],scope)

async function installRelease(){
 const cache=await caches.open(cacheName)
 const queue=Object.keys(revisions)
 async function copyFiles(){
  while(queue.length){
   const path=queue.shift()
   const key=keyFor(path)
   const cached=await caches.match(key)
   // Audio elements can leave a 206 response in the HTTP cache. Request
   // the full file under its revision URL, separate from media range reads.
   const response=cached||await fetch(key,{cache:'reload',priority:'low'})
   if(!response.ok)throw Error('Missing offline asset: '+path)
   await cache.put(key,response)
  }
 }
 // Bound background traffic while the first gallery is rendering.
 await Promise.all(Array.from({length:6},copyFiles))
}
self.addEventListener('install',event=>event.waitUntil(installRelease()))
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
 if(req.method!=='GET'||!req.url.startsWith(scope))return
 const path=req.url.slice(scope.length).split(/[?#]/)[0]||'index.html'
 if(!Object.hasOwn(revisions,path))return
 event.respondWith(caches.match(keyFor(path),{cacheName}).then(hit=>hit||fetch(req)))
})
