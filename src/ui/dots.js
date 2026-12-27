// Trace the outside of the largest silhouette, including overlapping SVG shapes.
// At half resolution, each opaque pixel contributes only its exposed edges.
async function dotOutline(drawing){
 const img=new Image()
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="350" height="275" viewBox="0 0 700 550">'+outlined(drawing.artwork,5.5)+'</svg>'
 img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
 await img.decode()
 const canvas=document.createElement('canvas')
 canvas.width=350
 canvas.height=275
 const ctx=canvas.getContext('2d')
 ctx.drawImage(img,0,0)
 const data=ctx.getImageData(0,0,350,275).data
 const solid=(x,y)=>x>=0&&y>=0&&x<350&&y<275&&data[(y*350+x)*4+3]>100
 const edges=new Map()
 function add(a,b){
  if(!edges.has(a))edges.set(a,[])
  edges.get(a).push(b)
 }
 for(let y=0;y<275;y++)for(let x=0;x<350;x++){
  if(!solid(x,y))continue
  const a=y*351+x
  if(!solid(x,y-1))add(a,a+1)
  if(!solid(x+1,y))add(a+1,a+352)
  if(!solid(x,y+1))add(a+352,a+351)
  if(!solid(x-1,y))add(a+351,a)
 }
 let best=[],area=0
 while(edges.size){
  const start=edges.keys().next().value
  let i=start,sum=0
  const loop=[]
  do{
   const x=i%351,y=Math.floor(i/351)
   loop.push([2*x,2*y])
   const exits=edges.get(i),next=exits.pop()
   if(!exits.length)edges.delete(i)
   sum+=x*Math.floor(next/351)-y*(next%351)
   i=next
  }while(i!==start)
  if(sum>area){best=loop;area=sum}
 }
 // Start near the upper left. Keep even distant parts of a folded outline apart.
 const start=best.reduce((k,[x,y],i)=>x+y<best[k][0]+best[k][1]?i:k,0)
 const path=best.slice(start).concat(best.slice(0,start))
 const points=[]
 const step=Math.ceil(path.length/16)
 for(let i=0;i<path.length;i++){
  const [x,y]=path[i]
  if(x<30||x>670||y<30||y>520||points.some(p=>Math.hypot(p.x-x,p.y-y)<64))continue
  points.push({x,y,i})
  i+=step-1
 }
 // Smooth the raster staircase while retaining the real contour between dots.
 const segments=points.map((p,j)=>{
  const end=points[j+1]?.i??path.length+points[0].i
  let d='M'+[p.x,p.y]
  for(let k=p.i+3;k<end-2;k+=4){
   const [x,y]=path[k%path.length],[u,v]=path[(k+2)%path.length]
   d+='Q'+[x,y,(x+u)/2,(y+v)/2]
  }
  return d+'L'+path[end%path.length]
 })
 return {points,segments,count:0,redo:[]}
}

function connecting(){return dotMode&&state&&!state.connected}

async function openDots(drawing){
 const owner=state
 $('numbers').replaceChildren()
 $('sample').innerHTML='<svg viewBox="0 0 700 550">'+outlined(drawing.preview,7)+'</svg>'
 $('sample').style.background=drawing.background
 $('save').disabled=true
 $('progress').value=0
 $('score').textContent=''
 $('nextDot').textContent='…'
 if(!owner.dots){
  owner.dots=await dotOutline(drawing)
  owner.dots.count=Math.min(owner.dotCount||0,owner.dots.points.length)
  owner.dots.redo=owner.dotRedo||[]
 }
 if(state===owner&&connecting())drawDots()
}

function drawDots(animate=false){
 const {points,segments,count}=state.dots
 const done=count===points.length
 const lines=done?segments.length:Math.max(0,count-1)
 let html=''
 for(let i=0;i<lines;i++){
  const fresh=animate&&(i===count-2||i===points.length-1)
  html+='<path class="'+(fresh?'drawingLine':'')+'" pathLength="1" fill="none" stroke="#372844" stroke-width="6" stroke-linecap="round" d="'+segments[i]+'"/>'
 }
 points.forEach(({x,y},i)=>{
  if(i<count-1||done)return
  const active=i===count
  const fill=active?'#ffac27':i<count?'#80e1c1':'#ffedc5'
  html+='<g transform="translate('+x+' '+y+')" data-dot="'+(i+1)+'">'
  if(active)html+='<circle r="30" fill="#ffcd54" opacity=".45"/>'
  html+='<circle r="23" fill="'+fill+'" stroke="'+(active?'#f07816':'#eabd76')+'" stroke-width="3"/><text font-size="25">'+(i+1)+'</text></g>'
 })
 $('numbers').innerHTML=html
 $('progress').max=points.length
 $('progress').value=count
 $('score').textContent=count+' / '+points.length
 $('nextDot').textContent=done?'✓':count+1
 progressStore.changed()
 refresh()
 if(done){
  const owner=state
  setTimeout(()=>{
   if(state!==owner||!connecting()||owner.dots.count!==points.length)return
   owner.connected=true
   progressStore.changed()
   route()
  },matchMedia('(prefers-reduced-motion: reduce)').matches?0:450)
 }
}

function touchDot(ev){
 const dots=state.dots
 const target=dots?.points[dots.count]
 if(!target)return
 const p=artPoint(ev.clientX,ev.clientY)
 if(Math.hypot(target.x-p.x,target.y-p.y)>32)return
 dots.count++
 dots.redo=[]
 drawDots(true)
}

function stepDots(action){
 const d=state.dots
 if(!d)return
 if(action==='redo')d.count=d.redo.pop()??d.count
 else{
  d.redo.push(d.count)
  d.count=action==='clear'?0:Math.max(0,d.count-1)
 }
 drawDots()
}
