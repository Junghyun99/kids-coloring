for(let [id,d] of Object.entries({glitter:'M10 3Q11 11 19 12Q11 13 10 21Q9 13 1 12Q9 11 10 3ZM19 2v5m-2.5-2.5h5M20 17v4m-2-2h4',sticker:'M21 13V8Q21 3 16 3H8Q3 3 3 8V16Q3 21 8 21H13L21 13H16Q13 13 13 16V21M8 8v1m7-1v1M7 13q2 2 4 1',pencil:'M3 21l5-1L21 7l-4-4L4 16zM14 6l4 4M4 16l4 4',
bucket:'M2 12l9-9 9 9-9 9zM3 12h16M5 2l6 7M21 16q-4 6 0 6t0-6',
save:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',undo:'M9 4 3 10l6 6M3 10h11q8 0 6 10',redo:'M15 4l6 6-6 6m6-6H10q-8 0-6 10',clearAll:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',erase:'M3 14 14 3q1-1 2 0l5 5q1 1 0 2L10 21H8l-5-5q-1-1 0-2M8 9l7 7M9 21h12'}))$(id).insertAdjacentHTML('afterbegin','<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><path d="'+d+'"/></svg>')
function refresh(){$('undo').disabled=!state.past.length;$('redo').disabled=!state.future.length}
function change(from,to){if(!from.length)return;to.push(art.innerHTML);art.innerHTML=from.pop();refresh()}
$('undo').onclick=()=>change(state.past,state.future)
$('redo').onclick=()=>change(state.future,state.past)
function remember(){if(state.past.length>=60)state.past.shift();state.past.push(art.innerHTML);state.future=[];refresh()}
function paintable(shape){
 return shape.hasAttribute('fill') && !shape.closest('[pointer-events]') &&
   !['none',ink].includes(shape.getAttribute('fill'))
}
// Keep artwork numbering independent of the shared background.
function areas(){
 return [...art.querySelectorAll('[fill]:not(.paper)')].filter(paintable)
}
const tip=$('tip')
// Change only the viewport. All marks remain in the original 700 × 550 coordinates.
const scales = [1, 1.5, 2, 3]
let level = 0, centerX = 350, centerY = 275, moving = false, drag = null
function moveMode(on) {
 moving = on && level > 0
 drag = null
 tip.hidden = true
 $('pan').setAttribute('aria-pressed', moving)
 art.style.touchAction = moving || brush() ? 'none' : 'manipulation'
 art.style.cursor = moving ? 'grab' : brush() ? 'none' : 'crosshair'
}
function setView(next) {
 level = next
 const w = 700/scales[level], h = 550/scales[level]
 centerX = Math.max(w/2, Math.min(700-w/2, centerX))
 centerY = Math.max(h/2, Math.min(550-h/2, centerY))
 art.setAttribute('viewBox', [centerX-w/2, centerY-h/2, w, h].join(' '))
 $('smaller').disabled = $('pan').disabled = !level
 $('larger').disabled = level === scales.length-1
 if(!level) moveMode(false)
}
$('larger').onclick=()=>setView(level+1)
$('smaller').onclick=()=>setView(level-1)
$('pan').onclick=()=>moveMode(!moving)
function tool(next){
 mode=next
 tip.hidden=true
 for(const id of Object.keys(choices))$(id).setAttribute('aria-pressed',mode===id)
 palette()
 $('sizes').hidden=!brush()
 moveMode(false)
}
for(const id of Object.keys(choices))$(id).onclick=()=>tool(id)
for(const [i,d] of [10,24,48].entries()){
 const b=button('sizes',['가는 선','보통 선','굵은 선'][i],()=>{
  width=d
  select('sizes',b)
  if(!color)tool('pencil')
 })
 b.innerHTML='<i style="--d:'+ [7,15,25][i]+'px"></i>'
 if(d===width)b.click()
}
function point(ev){
 const matrix=art.getScreenCTM()
 const {x,y}=new DOMPoint(ev.clientX,ev.clientY).matrixTransform(matrix.inverse())
 if(ev.pointerType!=='touch'){
  tip.hidden=false
  tip.style.left=ev.clientX+'px'
  tip.style.top=ev.clientY+'px'
  tip.style.width=tip.style.height=width*matrix.a+'px'
 }
 return x.toFixed(1)+' '+y.toFixed(1)
}
// Keep strokes directly above their fill and below the outline and details.
let nextId=0
function createRegion(shape){
 const id='region'+(++nextId)
 const outline=shape.cloneNode(false)
 outline.setAttribute('fill','none')
 // Store strokes in page coordinates even inside scaled or mirrored groups.
 const inverse=shape.parentNode.getScreenCTM().inverse().multiply(art.getScreenCTM())
 shape.insertAdjacentHTML('afterend',
  '<g class="region" pointer-events="none">'+
  '<clipPath id="'+id+'">'+shape.outerHTML+'</clipPath>'+
  '<g clip-path="url(#'+id+')"><g class="drawing" transform="'+DOMMatrix.fromMatrix(inverse)+'"></g></g>'+
  outline.outerHTML+'</g>')
 return shape.nextElementSibling
}
art.onpointerdown=ev=>{
 if(moving){
  if(drag || ev.button!==0)return
  art.setPointerCapture(ev.pointerId)
  drag={id:ev.pointerId,x:ev.clientX,y:ev.clientY}
  art.style.cursor='grabbing'
  return
 }
 if(!brush()||ev.button!==0||activeId!=null)return
 const shape=ev.target
 if(!paintable(shape))return
 const erasing=color==='white'
 let region=shape.nextElementSibling
 if(!region?.classList.contains('region'))region=null
 const deepErase=mode==='erase'
 if(erasing&&!region&&(!deepErase||shape.getAttribute('fill')==='white'))return
 art.setPointerCapture(ev.pointerId)
 activeId=ev.pointerId
 const start=point(ev)
 remember()
 const marks=(region||createRegion(shape)).querySelector('.drawing')
 let layer=marks
 if(erasing){
  // Mask earlier marks only, revealing the original picture and bucket fills.
  const id='mask'+(++nextId)
  layer.innerHTML='<mask maskUnits="userSpaceOnUse" x="0" y="0" width="700" height="550" id="'+id+'"><rect width="700" height="550" fill="white"/></mask><g mask="url(#'+id+')">'+layer.innerHTML+'</g>'
  layer=layer.firstElementChild
 }
 layer.insertAdjacentHTML('beforeend','<path fill="none" stroke="'+(erasing?'black':color)+'" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round" d="M'+start+'l0 0"/>')
 stroke=layer.lastElementChild
 // Mask earlier pencil marks and cover the bucket color until the next refill.
 if(deepErase){
  const gap=stroke.cloneNode(false)
  gap.setAttribute('stroke','white')
  gap.classList.add('gap')
  marks.append(gap)
  stroke.gap=gap
 }
}
art.onpointermove=ev=>{
 if(moving){
  if(drag?.id!==ev.pointerId)return
  const scale=art.getScreenCTM().a
  centerX+=(drag.x-ev.clientX)/scale
  centerY+=(drag.y-ev.clientY)/scale
  drag.x=ev.clientX
  drag.y=ev.clientY
  setView(level)
  return
 }
 if(!brush()||(activeId!=null&&ev.pointerId!==activeId))return
 const pos=point(ev)
 if(stroke){
  const path=stroke.getAttribute('d')+'L'+pos
  stroke.setAttribute('d',path)
  stroke.gap?.setAttribute('d',path)
 }
}
art.onpointerleave=()=>tip.hidden=true
art.onlostpointercapture=ev=>{
 if(drag?.id===ev.pointerId)moveMode(true)
 if(ev.pointerId===activeId){stroke=null;activeId=null;tip.hidden=true}
}
art.onclick=ev=>{
 if(moving)return
 const t=ev.target
 if(mode==='sticker'){
  if(color==='white'){
   const stamp=t.closest('.stamp')
   if(stamp){remember();stamp.remove()}
   return
  }
  const {x,y}=new DOMPoint(ev.clientX,ev.clientY).matrixTransform(art.getScreenCTM().inverse())
  remember()
  const clamp=(n,max)=>Math.min(max-32,Math.max(32,n))
  art.insertAdjacentHTML('beforeend','<g class="stamp" pointer-events="none" transform="translate('+clamp(x,700)+' '+clamp(y,550)+')">'+decal(choices.sticker)+'</g>')
 }
 if(mode==='bucket'&&paintable(t)){
  const region=t.nextElementSibling
  const gaps=region?.matches('.region')?region.querySelectorAll('.gap'):[]
  if(!gaps.length&&t.getAttribute('fill')===color)return
  remember()
  gaps.forEach(gap=>gap.remove())
  t.setAttribute('fill',color)
 }
}
$('clearAll').onclick=()=>{remember();art.querySelectorAll('.region,.stamp').forEach(r=>r.remove());art.querySelectorAll('[fill]').forEach(a=>{if(paintable(a))a.setAttribute('fill','white')})}
$('save').onclick=()=>{let img=new Image(),c=document.createElement('canvas'),ctx=c.getContext('2d');c.width=2100;c.height=1650;img.onload=()=>{ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);let a=document.createElement('a');a.download='나의 색칠놀이.png';a.href=c.toDataURL();a.click()};const copy=art.cloneNode(true)
 copy.setAttribute('viewBox','0 0 700 550')
 const defs=$('textures').cloneNode(true)
 for(const node of [...defs.children])if(!copy.innerHTML.includes('#'+node.id+')'))node.remove()
 copy.prepend(defs)
 img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(copy.outerHTML)}
