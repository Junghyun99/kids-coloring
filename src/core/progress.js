// Keep one record per mode and drawing. Only changed cells, clipped strokes
// and stickers go into IndexedDB. The catalog supplies the base artwork.
const progressStore=(()=>{
 const records=new Map()
 let db,dirty=false,ready=false
 const modeKey='coloring-mode:'+location.pathname.replace(/index\.html$/,'')
 const modeName=()=>dotMode?'dots':pixelMode?'pixel':guided?'numbers':'free'
 const keyFor=id=>modeName()==='free'?id:modeName()+':'+id
 const sheet=()=>document.createElementNS('http://www.w3.org/2000/svg','svg')
 const cells=root=>[...root.querySelectorAll('[fill]')].filter(el=>!el.closest('.stamp,.region')&&paintable(el))
 const blank=d=>'<rect class="paper" width="700" height="550" fill="white"/>'+outlined(d.artwork,5.5)
 function pack(root){
  const edits=[]
  const shapes=cells(root)
  shapes.forEach((el,i)=>{
   const fill=el.getAttribute('fill')
   const layer=el.nextElementSibling
   const marks=layer?.matches('.region')?layer.outerHTML:''
   if(fill!=='white'||marks)edits.push([i,fill,marks])
  })
  const stamps=Array.from(root.querySelectorAll('.stamp'),el=>el.outerHTML)
  return {edits,stamps,total:shapes.length}
 }
 // Only import the SVG primitives emitted by the drawing tools.
 function safeFragment(markup){
  const template=document.createElement('template')
  template.innerHTML='<svg>'+markup+'</svg>'
  for(const el of template.content.querySelectorAll('*')){
   if(!/^(svg|g|clipPath|mask|path|ellipse|circle|rect|text|polygon|polyline|line)$/.test(el.localName)
      ||el.namespaceURI!=='http://www.w3.org/2000/svg')throw Error('Invalid drawing')
   for(const attr of el.attributes){
    if(/^(on|style|href|xlink|src)/i.test(attr.name))throw Error('Invalid attribute')
   }
  }
  return template.content.firstElementChild.innerHTML
 }
 function apply(root,data){
  const shapes=cells(root)
  if(shapes.length!==data.total)throw Error('Drawing changed')
  for(const [i,fill,marks] of data.edits){
   shapes[i].setAttribute('fill',fill)
   if(marks)shapes[i].insertAdjacentHTML('afterend',safeFragment(marks))
  }
  for(const stamp of data.stamps)root.insertAdjacentHTML('beforeend',safeFragment(stamp))
 }
 function unpack(base,data){
  const svg=sheet()
  svg.innerHTML=base
  apply(svg,data)
  return svg.innerHTML
 }
 function warn(){
  $('storageWarning').hidden=false
 }
 function write(key,value){
  records.set(key,value)
  if(!db)return
  try{
   const tx=db.transaction('works','readwrite')
   tx.onabort=warn
   tx.objectStore('works').put(value,key)
   tx.commit?.()
  }catch{warn()}
 }
 function flush(){
  if(!dirty||!state)return
  dirty=false
  const s=state
  const data={selected:s.selected,connected:s.connected,nextId}
  const pixels=!!s.marks
  if(pixels){
   data.marks=s.marks
   data.started=s.marks.some(Boolean)
   data.done=s.quarter===-1
  }else{
   data.page=pack(art)
   const {edits,total,stamps}=data.page
   data.started=!!(edits.length||stamps.length)
   data.done=s.colors?edits.length===total:total>1&&edits.filter(([i])=>i!==0).length===total-1
   if(s.dots){
    data.count=s.dots.count
    data.redo=s.dots.redo.slice(-5)
    data.started||=!!(data.count||s.connected)
    if(!s.connected){
     data.overlay=$('numbers').innerHTML
     data.done=false
    }
   }
  }
  const cache=new Map()
  function encode(entry){
   if(pixels)return entry
   let delta=s.deltas?.get(entry)
   if(!delta){
    const svg=sheet()
    svg.innerHTML=entry
    delta=pack(svg)
   }
   cache.set(entry,delta)
   return delta
  }
  data.past=s.past.slice(-5).map(encode)
  data.future=s.future.slice(-5).map(encode)
  s.deltas=cache
  write(s.key,data)
 }
 function changed(){
  dirty=true
  queueMicrotask(()=>{if(activeId==null&&!touches.size)flush()})
 }
 function restore(key,s){
  const data=records.get(key)
  if(s.key)return
  s.key=key
  if(!data)return
  s.selected=data.selected
  s.connected=data.connected
  if(data.marks){
   s.marks=data.marks.slice()
   s.past=data.past
   s.future=data.future
  }else{
   s.saved=data
   s.dotCount=data.count
   s.dotRedo=data.redo
  }
 }
 function restorePage(){
  const data=state.saved
  if(!data)return
  delete state.saved
  const base=art.innerHTML
  try{
   state.past=data.past.map(item=>unpack(base,item))
   state.future=data.future.map(item=>unpack(base,item))
   apply(art,data.page)
  }catch{warn()}
 }
 function preview(svg,drawing){
  const data=records.get(keyFor(drawing.id))
  const card=svg.parentNode
  delete card.dataset.work
  card.setAttribute('aria-label',drawing.name)
  if(!data?.started)return false
  card.dataset.work=data.done?'done':'started'
  card.setAttribute('aria-label',drawing.name+(data.done?' · 완성':' · 이어하기'))
  if(data.marks){
   pixelArt.preview(svg,drawing,data.marks)
  }else if(data.overlay){
   svg.innerHTML='<rect width="700" height="550" fill="white"/>'+safeFragment(data.overlay)
  }else{
   try{
    // Keep clip and mask references distinct from the live editor.
    svg.innerHTML=unpack(blank(drawing),data.page).replace(/(id="|url\(#)(region|mask)(\d+)/g,'$1thumb-'+drawing.id+'-$2$3')
   }catch{return false}
  }
  return true
 }
 function refreshCards(key){
  for(const svg of document.querySelectorAll('#gallery svg[data-ready]')){
   if(!key||key===keyFor(svg.dataset.id))renderPreview(svg)
  }
 }
 function start(){
  if(ready)return
  ready=true
  $('home').inert=false
  window.addEventListener('hashchange', route)
  const mode=sessionStorageMode()
  if(mode)setPlayMode(mode==='numbers'?true:mode)
  else refreshCards()
  route()
 }
 function sessionStorageMode(){
  try{
   const name=localStorage.getItem(modeKey)
   if(['numbers','dots','pixel'].includes(name))return name
  }catch{}
  return false
 }
 function saveMode(){
  if(!ready)return
  try{localStorage.setItem(modeKey,modeName())}catch{}
  refreshCards()
 }
 function init(){
  if(location.protocol==='about:')return start()
  try{
   const request=indexedDB.open('kids-coloring-'+location.pathname.replace(/index\.html$/,''),1)
   request.onupgradeneeded=()=>request.result.createObjectStore('works')
   request.onblocked=()=>{warn();start()}
   request.onerror=()=>{warn();start()}
   request.onsuccess=()=>{
    if(ready){request.result.close();return}
    db=request.result
    db.onversionchange=()=>{db.close();db=null;warn()}
    const tx=db.transaction('works')
    const cursor=tx.objectStore('works').openCursor()
    cursor.onsuccess=()=>{
     const row=cursor.result
     if(!row)return
     records.set(row.key,row.value)
     nextId=Math.max(nextId,row.value.nextId||0)
     row.continue()
    }
    tx.oncomplete=()=>{
     if(records.size)for(const id of Object.keys(extraTools)){
      if(extraTools[id].texture)for(let i=0;i<=rainbow;i++)extraPaint(id,i)
     }
     start()
    }
    tx.onabort=()=>{warn();start()}
   }
  }catch{warn();start()}
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture']){
  window.addEventListener(type,()=>queueMicrotask(flush))
 }
 window.addEventListener('pagehide',flush)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()})
 return {init,changed,flush,preview,restore,restorePage,refreshCards,saveMode,keyFor,blank}
})()
