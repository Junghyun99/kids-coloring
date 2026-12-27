// All pixel boards use the same 56 × 44 grid.
const pixelArt=(()=>{

 const symbols=[
  ['네모','M4 4H20V20H4Z'],
  ['세모','M12 3L22 20H2Z'],
  ['동그라미','M12 3a9 9 0 1 0 .01 0Z'],
  ['별','M12 2L15 9 22 10 17 15 18 22 12 18 6 22 7 15 2 10 9 9Z'],
  ['더하기','M9 2H15V9H22V15H15V22H9V15H2V9H9Z'],
  ['마름모','M12 1L22 12 12 23 2 12Z'],
  ['달','M18 3A10 10 0 1 0 21 18Q6 19 18 3Z'],
  ['번개','M13 1L3 14H11L9 23 21 9H13L16 1Z'],
  ['육각형','M7 3H17L23 12 17 21H7L1 12Z'],
  ['가위표','M3 7L7 3 12 8 17 3 21 7 16 12 21 17 17 21 12 16 7 21 3 17 8 12Z'],
  ['집','M2 11L12 2 22 11H19V22H5V11Z'],
  ['하트','M12 21C-9 8 7-2 12 7C17-2 33 8 12 21Z']
 ]
 const cache=new Map()
 const rgb=hex=>hex.slice(1).match(/../g).map(v=>parseInt(v,16))
 const distance=(a,b)=>a.reduce((sum,v,i)=>sum+(v-b[i])**2,0)
 const cols=56,rows=44,side=700/cols
 // Coalesce horizontal runs by fill to keep the SVG small, even in the gallery.
 function tileImage(board,marks){
  const paths=new Map()
  for(let i=0;i<board.tiles.length;){
   const fill=marks&&board.tiles[i]>=0&&!marks[i]?'#ffffff':board.paint[i]
   const start=i++
   while(i%cols && board.paint[i]===fill && (!marks||board.tiles[i]<0||marks[i]))i++
   const width=(i-start)*side
   paths.set(fill,(paths.get(fill)||'')+`M${start%cols*side} ${Math.floor(start/cols)*side}h${width}v${side}h-${width}Z`)
  }
  return '<g shape-rendering="crispEdges">'+[...paths].map(([c,d])=>`<path fill="${c}" d="${d}"/>`).join('')+'</g>'
 }
 function boardFrom(paint,editable){
  const counts=new Map()
  paint.forEach((c,i)=>{if(editable[i])counts.set(c,(counts.get(c)||0)+1)})
  const colors=[]
  for(const [hex] of [...counts].sort((a,b)=>b[1]-a[1])){
   if(colors.every(c=>distance(rgb(hex),rgb(c))>1250))colors.push(hex)
   if(colors.length===symbols.length)break
  }
  const nearest=new Map()
  for(const c of counts.keys()){
   const ds=colors.map(v=>distance(rgb(c),rgb(v)))
   nearest.set(c,ds.indexOf(Math.min(...ds)))
  }
  const tiles=paint.map((c,i)=>editable[i]?nearest.get(c):-1)
  return {cols,rows,side,tiles,paint,colors,total:tiles.filter(v=>v>=0).length}
 }
 async function convert(drawing){
  if(drawing.id==='dino'){
   const pixels=[...dino56.rows.join('')]
   return boardFrom(pixels.map(c=>dino56.palette[c.toLowerCase().charCodeAt(0)-97]),
                    pixels.map(c=>c===c.toLowerCase()))
  }
  // Sample a whole number of source pixels per square, preserving dark linework.
  const n=12,w=cols*n,h=rows*n
  const img=new Image()
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 700 550">'+outlined(drawing.preview,7)+'</svg>'
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
  await img.decode()
  const canvas=document.createElement('canvas')
  canvas.width=w
  canvas.height=h
  const ctx=canvas.getContext('2d')
  ctx.drawImage(img,0,0)
  const data=ctx.getImageData(0,0,w,h).data
  const editable=[]
  const paint=Array.from({length:cols*rows},(_,i)=>{
   let dark=0,visible=0,best=0,main=0
   const bins=new Map()
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const p=4*((Math.floor(i/cols)*n+y)*w+i%cols*n+x)
    if(data[p+3]<140)continue
    visible++
    const r=data[p],g=data[p+1],b=data[p+2]
    if(Math.max(r,g,b)<87){dark++;continue}
    const value=r*65536+g*256+b
    const count=(bins.get(value)||0)+1
    bins.set(value,count)
    if(count>best){best=count;main=value}
   }
   if(visible<n*n*.25)return drawing.background
   if(dark>n*n*.31||!best)return '#312b41'
   const hex='#'+main.toString(16).padStart(6,'0')
   editable[i]=Math.min(...rgb(hex))<248
   return hex
  })
  return boardFrom(paint,editable)
 }
 function get(drawing){
  if(!cache.has(drawing.id))cache.set(drawing.id,convert(drawing))
  return cache.get(drawing.id)
 }
 async function preview(svg,drawing,marks){
  const board=await get(drawing)
  if(pixelMode)svg.innerHTML=tileImage(board,marks)
 }
 function icon(v){
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${symbols[v][1]}" fill="white" stroke="#39244b" stroke-linejoin="round" stroke-width="1.4"/></svg>`
 }
 async function open(drawing){
  const owner=state
  art.replaceChildren()
  $('numbers').replaceChildren()
  $('paints').replaceChildren()
  $('sample').replaceChildren()
  $('score').textContent=''
  $('progress').value=0
  $('save').disabled=true
  const board=await get(drawing)
  if(owner!==state)return
  $('save').disabled=false
  owner.board=board
  owner.marks??=new Uint8Array(board.tiles.length)
  $('sample').style.background='white'
  $('sample').innerHTML='<svg viewBox="0 0 700 550">'+tileImage(board)+'</svg>'
  board.colors.forEach((hex,v)=>{
   const b=button('paints',symbols[v][0],()=>{
    moveMode(false)
    owner.selected=v
    highlight()
   })
   b.style.background=hex
   b.innerHTML=icon(v)
  })
  draw()
 }
 // Derive the next section from saved marks so undo, redo and reopening
 // a drawing automatically restore the correct viewport. Skip empty sections.
 function quarterOf(i){
  return (i%cols>=cols/2?1:0)+(i>=cols*rows/2?2:0)
 }
 // The colored picture stays in place under white covers. A stroke can
 // only uncover one color in one quadrant. Rebuild covers on undo/reopen.
 let layers=[]
 function highlight(){
  for(const [v,b] of [...$('paints').children].entries()){
   const active=state.selected===v
   b.setAttribute('aria-pressed',active)
   const layer=layers[v]
   if(!layer)continue
   const {pattern,tint,edge}=layer
   pattern.firstElementChild.setAttribute('fill',active?'#dfd2ff':'none')
   const symbol=pattern.lastElementChild
   symbol.setAttribute('fill',active?tint:'none')
   symbol.setAttribute('stroke',active?'#382051':edge)
   symbol.setAttribute('stroke-width',active?2.5:1.7)
  }
 }
 function draw(updated){
  const {board,marks}=state
  const {cols,side}=board
  const groups=Array.from({length:4},()=>new Set())
  let done=0
  board.tiles.forEach((v,i)=>{
   if(v<0)return
   if(marks[i])done++
   else groups[quarterOf(i)].add(v)
  })
  const q=groups.findIndex(group=>group.size)
  const left=groups[q]||new Set()
  const localColors=new Set()
  let sectionTotal=0,sectionDone=0
  board.tiles.forEach((v,i)=>{
   if(v<0||quarterOf(i)!==q)return
   localColors.add(v)
   sectionTotal++
   sectionDone+=marks[i]
  })
  const changed=state.quarter!==q
  state.quarter=q
  if(changed||viewQuarter!==(q<0?null:q)){
   moveMode(false)
   setView(q<0?1:2,q<0?null:q)
  }
  const sample=$('sample')
  sample.classList.toggle('focused',q>=0)
  sample.style.setProperty('--qx',q%2*50+'%')
  sample.style.setProperty('--qy',Math.floor(q/2)*50+'%')
  sample.setAttribute('aria-label',q<0?'완성':('전체 4구역 중 '+(q+1)+'번째'))
  if(changed&&q>=0&&sample.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   sample.animate([{transform:'scale(1)'},{transform:'scale(1.12)'},{transform:'scale(1)'}],420)
  }
  if(!left.has(state.selected))state.selected=board.colors.findIndex((_,i)=>left.has(i))
  const reset=updated===undefined||changed
  if(reset){
   art.innerHTML=$('sample').firstElementChild.innerHTML
   $('numbers').replaceChildren()
   layers=[]
   const later=[]
   const svg=(tag,parent,attrs)=>{
    const node=document.createElementNS('http://www.w3.org/2000/svg',tag)
    for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value)
    parent.append(node)
    return node
   }
   const cover=d=>svg('path',art,{d,fill:'white','shape-rendering':'crispEdges'})
   const defs=left.size?svg('defs',$('numbers'),{}):null
   for(const [v,tint] of board.colors.entries()){
    const b=$('paints').children[v]
    b.hidden=q>=0&&!localColors.has(v)
    if(!left.has(v))continue
    const pattern=svg('pattern',defs,{id:'hint'+v,width:side,height:side,patternUnits:'userSpaceOnUse',viewBox:'0 0 30 30'})
    svg('rect',pattern,{width:30,height:30})
    svg('path',pattern,{transform:'translate(3 3)',d:symbols[v][1],'stroke-linejoin':'round'})
    const hint=svg('path',$('numbers'),{fill:'url(#hint'+v+')',stroke:'#98abc7','stroke-width':.95})
    const edge=rgb(tint).reduce((s,c)=>s+c,0)>550?'#664e86':tint
    layers[v]={pattern,hint,tint,edge,cover:cover(''),indices:[]}
   }
   board.cells??=board.tiles.map((v,i)=>v<0?'':'M'+i%cols*side+' '+Math.floor(i/cols)*side+'h'+side+'v'+side+'h-'+side+'Z')
   board.tiles.forEach((v,i)=>{
    if(v<0||marks[i])return
    if(quarterOf(i)===q)layers[v].indices.push(i)
    else later.push(board.cells[i])
   })
   if(later.length)cover(later.join(''))
  }
  for(const [v,b] of [...$('paints').children].entries()){
   b.disabled=!left.has(v)
   if(!layers[v]||(!reset&&v!==updated))continue
   const layer=layers[v]
   const d=layer.indices.map(i=>marks[i]?'':board.cells[i]).join('')
   layer.hint.setAttribute('d',d)
   layer.cover.setAttribute('d',d)
  }
  highlight()
  $('progress').max=board.total
  $('progress').value=done
  $('score').textContent=left.size?sectionDone+' / '+sectionTotal:'🏆'
  refresh()
 }
 // A tap fills one four-connected patch. Diagonal neighbors stay separate.
 function fillPatch(start,v){
  const {marks,board}=state
  const queue=[start]
  marks[start]=1
  function visit(i){
   if(board.tiles[i]===v&&!marks[i]&&quarterOf(i)===state.quarter){
    marks[i]=1
    queue.push(i)
   }
  }
  for(const i of queue){
   if(i%cols)visit(i-1)
   if(i%cols<cols-1)visit(i+1)
   visit(i-cols)
   visit(i+cols)
  }
 }
 let drag=null
 function start(ev){
  if(!state.board||drag||ev.button!==0||state.selected<0)return
  if(ev.isTrusted)art.setPointerCapture(ev.pointerId)
  drag={id:ev.pointerId,owner:state,quarter:state.quarter,choice:state.selected,changed:false}
  move(ev)
 }
 function move(ev){
  if(!drag||drag.owner!==state||drag.quarter!==state.quarter||drag.id!==ev.pointerId)return
  const pos=new DOMPoint(ev.clientX,ev.clientY).matrixTransform(art.getScreenCTM().inverse())
  const {cols,rows,side}=state.board
  const from=drag.pos||pos
  drag.pos=pos
  const steps=Math.max(1,Math.ceil(Math.hypot(pos.x-from.x,pos.y-from.y)/10))
  let changed=false
  for(let j=1;j<=steps;j++){
   const x=Math.floor((from.x+(pos.x-from.x)*j/steps)/side)
   const y=Math.floor((from.y+(pos.y-from.y)*j/steps)/side)
   const i=y*cols+x
   if(x<0||x>=cols||y<0||y>=rows||quarterOf(i)!==state.quarter||state.marks[i]||state.board.tiles[i]!==drag.choice)continue
   if(!drag.changed&&!changed)remember()
   fillPatch(i,drag.choice)
   changed=true
  }
  if(!changed)return
  draw(drag.choice)
  if(state.quarter!==drag.quarter)feedback.start(ev,'stars')
  else if(!drag.changed)feedback.start(ev,'bucket')
  else feedback.move(ev)
  drag.changed=true
 }
 function end(ev){
  if(!ev||drag?.id===ev.pointerId)drag=null
 }
 return {preview,open,draw,start,move,end}
})()
