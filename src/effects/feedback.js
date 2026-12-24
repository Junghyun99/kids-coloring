// Feedback lives outside the artwork so it never enters undo history or PNGs.
const feedback = (() => {
 const effects = {
  pencil: ['✎', '#ff677c', 2, 15, 300],
  crayon: ['▰', '#ff973c', 5, 12, 340],
  watercolor: ['●', '#68bdff', 3, 19, 570],
  marker: ['━', '#b3e537', 3, 21, 290],
  bucket: ['💧', '#5dd3dc', 7, 16, 500],
  roller: ['♥', '#ff6499', 4, 15, 460],
  glitter: ['✦', '#ffe57a', 6, 19, 540],
  stars: ['★', '#ffbd32', 3, 23, 620],
  spray: ['•', '#2bcdd5', 9, 19, 350],
  sticker: ['❀', '#ff82ba', 6, 21, 560],
  erase: ['○', '#ffffff', 4, 16, 400]
 }
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const layer=document.createElement('div')
 layer.setAttribute('aria-hidden','true')
 layer.id='flecks'
 $('editor').append(layer)
 let x,y,last=0,lastSound=0,active
 function burst(ev,id,dragging){
  if(reduced.matches || !layer.animate)return
  const [symbol,tint,count,size,duration]=effects[id]
  const paint=['pencil','crayon','watercolor','marker','roller','spray'].includes(id)
  const n=dragging?Math.ceil(count/2):count
  for(let i=0;i<n;i++){
   const angle=2*Math.PI*(i+Math.random()*.6)/n
   const radius=(dragging?18:28)+Math.random()*16
   const dx=Math.cos(angle)*radius,dy=Math.sin(angle)*radius
   const particle=document.createElement('i')
   particle.textContent=symbol
   Object.assign(particle.style,{left:ev.clientX+'px',top:ev.clientY+'px',
    fontSize:size+'px',color:paint&&color.startsWith('#')?color:tint})
   layer.append(particle)
   const rotation=id==='glitter'||id==='stars'?100:id==='crayon'?35:0
   const rise=['watercolor','erase','roller'].includes(id)?25:0
   const frame=(scale,travel,opacity)=>({
    transform:'translate(-50%,-50%) translate('+dx*travel+'px,'+(dy-rise)*travel+'px) rotate('+rotation*travel+'deg) scale('+scale+')',opacity
   })
   particle.animate([frame(.4,.2,.65),frame(1,.65,id==='watercolor'?.45:1),frame(.5,1,0)],
    {duration,easing:'ease-out'}).onfinish=()=>particle.remove()
  }
 }
 function start(ev,toolId){
  active=toolId||(color==='white'?'erase':mode)
  last=lastSound=performance.now()
  x=ev.clientX
  y=ev.clientY
  burst(ev,active,false)
  sound.play(active)
 }
 function move(ev){
  const now=performance.now()
  if(!active||now-last<95||Math.hypot(ev.clientX-x,ev.clientY-y)<9)return
  x=ev.clientX
  y=ev.clientY
  last=now
  burst(ev,active,true)
  if(now-lastSound>950){
   sound.play(active)
   lastSound=now
  }
 }
 return {start,move}
})()
