let dotMode=false, guided=false, pixelMode=false, lastGuide=true
const numberIcon='<span aria-hidden="true"><i>1</i><i>2</i><i>3</i></span>'
$('freeMode').innerHTML=pictures.pencil+pictures.watercolor
$('numberMode').innerHTML=numberIcon

function setPlayMode(next){
 if(next)lastGuide=next
 const wasPixel=pixelMode
 pixelMode=next==='pixel'
 dotMode=next==='dots'
 guided=!!next&&!dotMode
 select('playModes',$(dotMode?'dotMode':pixelMode?'pixelMode':guided?'numberMode':'freeMode'))
 if(wasPixel!==pixelMode){
  for(const svg of document.querySelectorAll('#gallery svg[data-ready]'))renderPreview(svg)
 }
 const toggle=$('switchMode')
 toggle.innerHTML=dotMode||lastGuide==='dots'&&!guided?$('dotMode').innerHTML:guided?pictures.pencil:lastGuide==='pixel'?$('pixelMode').innerHTML:numberIcon
 toggle.title=dotMode?'점 잇기 다시 시작':!guided&&lastGuide==='dots'?'점 잇기':guided?'자유 색칠':lastGuide==='pixel'?'픽셀 색칠':'번호 색칠'
 toggle.setAttribute('aria-label',toggle.title)
 if(state)route()
}
$('dotMode').onclick=()=>setPlayMode('dots')
$('freeMode').onclick=()=>setPlayMode(false)
$('pixelMode').onclick=()=>setPlayMode('pixel')
$('numberMode').onclick=()=>setPlayMode(true)
$('switchMode').onclick=()=>{
 if(!dotMode)return setPlayMode(guided?false:lastGuide)
 if(connecting())return setPlayMode(false)
 state.connected=false
 state.dots.count=0
 state.dots.redo=[]
 route()
}
setPlayMode(false)

// Rasterize a hidden ID map. A shape's bounding-box center may be in a hole,
// behind another object, or outside a curved region.
async function labelPositions(sheet){
 const copy=sheet.cloneNode(true)
 copy.setAttribute('width',700)
 copy.setAttribute('height',550)
 copy.setAttribute('viewBox','0 0 700 550')
 const cells=copy.querySelectorAll('[data-number]')
 cells.forEach((el,i)=>el.setAttribute('fill','rgb('+(i+1)+',137,251)'))
 const image=new Image()
 image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(copy.outerHTML)
 await image.decode()
 const canvas=document.createElement('canvas')
 canvas.width=700
 canvas.height=550
 const ctx=canvas.getContext('2d')
 ctx.drawImage(image,0,0)
 const pixels=ctx.getImageData(0,0,700,550).data
 const stride=702
 const ids=new Uint16Array(stride*552)
 const dist=new Uint16Array(ids.length)
 const points=Array.from(cells,()=>({r:0}))
 for(let y=1,p=0;y<=550;y++)for(let x=1;x<=700;x++,p+=4){
  const i=y*stride+x
  if(pixels[p+1]===137&&pixels[p+2]===251)ids[i]=pixels[p]
 }
 // Two distance passes give the largest clear space for each label.
 for(const step of [1,-1]){
  const offsets=[step,step*stride,step*(stride-1),step*(stride+1)]
  for(let i=step===1?stride:ids.length-stride-1;i>=stride&&i<ids.length-stride;i+=step){
   const id=ids[i]
   if(!id)continue
   let d=step===1?700:dist[i]
   for(const offset of offsets){
    const j=i-offset
    d=Math.min(d,ids[j]===id?dist[j]+1:1)
   }
   dist[i]=d
   if(step===-1&&d>points[id-1].r)points[id-1]={x:i%stride-.5,y:Math.floor(i/stride)-.5,r:d}
  }
 }
 return points
}

function openGuide(drawing){
 $('numbers').replaceChildren()
 $('sample').innerHTML='<svg viewBox="0 0 700 550">'+outlined(drawing.preview,7)+'</svg>'
 $('sample').style.background=drawing.background
 if(!state.colors){
  const preview=$('sample').querySelectorAll('[fill]')
  const colors=[]
  const shapes=Array.from(art.querySelectorAll('[fill]:not(.paper)'))
  function assign(shape,hex){
   if(hex==='white'||hex==='#fff')hex='#ffffff'
   if(!colors.includes(hex))colors.push(hex)
   shape.dataset.number=colors.indexOf(hex)+1
   shape.setAttribute('fill','white')
  }
  assign(art.firstElementChild,drawing.background)
  shapes.forEach((shape,i)=>{
   if(paintable(shape))assign(shape,shape.dataset.color||preview[i]?.getAttribute('fill')||shape.getAttribute('fill'))
  })
  state.colors=colors
  state.selected=1
  const owner=state
  labelPositions(art).then(points=>{
   owner.points=points
   if(state===owner)showNumbers()
  })
 }
 $('paints').replaceChildren()
 state.colors.forEach((hex,i)=>{
  const b=button('paints',String(i+1),()=>{
   moveMode(false)
   state.selected=i+1
   showNumbers()
  })
  b.style.backgroundColor=hex
  b.dataset.number=i+1
  b.textContent=i+1
 })
 showNumbers()
}

function showNumbers(){
 const cells=[...art.querySelectorAll('[data-number]')]
 const remaining=new Set()
 let done=0
 for(const cell of cells){
  if(cell.getAttribute('fill')==='white')remaining.add(+cell.dataset.number)
  else done++
 }
 if(!remaining.has(state.selected)){
  state.selected=remaining.values().next().value
 }
 // Mix pale swatches with violet so even a white target stands out.
 if(state.selected){
  const hex=state.colors[state.selected-1]
  const rgb=hex.slice(1).match(/../g).map(c=>parseInt(c,16))
  const light=(rgb[0]*.299+rgb[1]*.587+rgb[2]*.114)/255
  const amount=Math.max(0,(light-.57)*1.65)
  const tint=rgb.map((v,i)=>Math.round(v*(1-amount)+[101,63,243][i]*amount))
  $('checkColor').setAttribute('fill','rgb('+tint.join(',')+')')
 }
 const labels=[], badges=[]
 cells.forEach((cell,i)=>{
  const n=+cell.dataset.number
  const empty=cell.getAttribute('fill')==='white'
  const active=empty&&state.selected===n
  cell.classList.toggle('target',active)
  const point=state.points?.[i]
  if(!empty||!point?.r)return
  const {x,y,r}=point
  if(active){
   const radius=Math.max(14,Math.min(25,r*.85))
   const size=radius*(n>9?1.03:1.32)
   badges.push(`<g transform="translate(${x} ${y})"><g class="badge" data-index="${i}">
    <circle r="${radius+2}" fill="#ffdb45" stroke="#442276" stroke-width="2"/>
    <circle r="${radius-1}" fill="#5326bd"/>
    <text y="0" font-size="${size}">${n}</text>
   </g></g>`)
  }else{
   const size=Math.max(9,Math.min(25,r*(n>9?1.25:1.75)))
   labels.push(`<text x="${x}" y="${y}" font-size="${size}">${n}</text>`)
  }
 })
 $('numbers').innerHTML=labels.join('')+badges.join('')
 for(const b of $('paints').children){
  b.disabled=!remaining.has(+b.dataset.number)
  b.setAttribute('aria-pressed',+b.dataset.number===state.selected)
 }
 // Scroll only the swatches, keeping the drawing under the child's finger.
 const palette=$('paints')
 const selected=palette.children[state.selected-1]
 if(selected&&palette.scrollHeight>palette.clientHeight){
  const bounds=palette.getBoundingClientRect()
  const box=selected.getBoundingClientRect()
  if(box.top<bounds.top+4)palette.scrollTop+=box.top-bounds.top-5
  else if(box.bottom>bounds.bottom-4)palette.scrollTop+=box.bottom-bounds.bottom+5
 }
 $('progress').max=cells.length
 $('progress').value=done
 $('score').textContent=remaining.size?done+' / '+cells.length:'🏆'
}

function paintNumber(ev){
 if(!state.selected)return
 let cell=ev.target
 // A badge can extend beyond a tiny region. Its visible rim is tappable too.
 if(!cell.classList.contains('target')&&ev.clientX!=null){
  const pos=new DOMPoint(ev.clientX,ev.clientY).matrixTransform(art.getScreenCTM().inverse())
  for(const badge of [...$('numbers').querySelectorAll('.badge')].reverse()){
   const index=+badge.dataset.index
   const point=state.points[index]
   if(Math.hypot(pos.x-point.x,pos.y-point.y)<=badge.firstElementChild.r.baseVal.value){
    cell=art.querySelectorAll('[data-number]')[index]
    break
   }
  }
 }
 if(+cell.dataset.number!==state.selected||cell.getAttribute('fill')!=='white'){
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   $('paints').children[state.selected-1].animate([{transform:'scale(1)'},{transform:'scale(1.2)'},{transform:'scale(1)'}],350)
  }
  return
 }
 remember()
 cell.setAttribute('fill',state.colors[state.selected-1])
 showNumbers()
 feedback.start(ev,state.selected?'bucket':'stars')
}
