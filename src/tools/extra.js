// Extra brushes share the editor's clip, history and erase layers.
const extraTools = {
 crayon: {name:'크레파스', initial:1, texture:crayonGrain,style:path=>path.setAttribute("stroke-linecap","square")},
 watercolor:{name:"수채화 붓",short:"수채화",initial:7,texture:wash,style:watercolor},
 marker:{name:"형광펜",initial:2,style:highlight,title:"형광 색상",
  colors:"ff2544 ff7900 fff000 b5ff00 21ff56 00ffd0 00ceff 345eff ab40ff ff39bb ffab47 e800ff".split(" "),
  names:"빨강 주황 노랑 연두 초록 민트 하늘 파랑 보라 분홍 살구 자홍".split(" ")},
 roller:{name:"무늬 롤러",short:"롤러",initial:0,title:"무늬 선택",texture:rollPattern,
  style:path=>path.setAttribute("stroke-linecap","square")},
 stars:{name:"별빛 브러시",short:"별빛",initial:2,stamp:star,spacing:1.08},
 spray:{name:"스프레이",initial:5,stamp:spray,spacing:.18,dots:true},
}

function crayonGrain(ctx) {
 // Dry wax leaves long broken streaks with a consistent grain direction.
 ctx.globalCompositeOperation='destination-out'
 ctx.lineCap='round'
 for(let n=0;n<390;n++){
  const x=Math.random()*80,y=Math.random()*80
  const length=2+Math.random()**2*17
  const rise=length*(.45+Math.random()*.13)
  ctx.globalAlpha=.18+Math.random()*.65
  ctx.lineWidth=.6+Math.random()*.95
  for(const dx of [0,-80])for(const dy of [0,80]){
   ctx.beginPath()
   ctx.moveTo(x+dx,y+dy)
   ctx.lineTo(x+dx+length,y+dy-rise)
   ctx.stroke()
  }
 }
}

const swatches = new Map()
function extraPaint(id,i) {
 const key=id+'-'+i
 if(swatches.has(key))return swatches.get(key)
 const spec=extraTools[id]
 const hex=(spec.colors||solids)[i]
 let paint=hex?'#'+hex:'url(#rainbow)'
 let preview=hex?paint:'url('+smoothRainbow+')'
 if(spec.texture){
  const tile=paintTile(hex,false,ctx=>spec.texture(ctx,i))
  $('textures').insertAdjacentHTML('beforeend',texture(key,tile))
  paint='url(#'+key+')'
  preview='url('+tile+')'
 }
 const result={paint,preview}
 swatches.set(key,result)
 return result
}

function wash(ctx) {
 ctx.globalCompositeOperation='destination-out'
 for(let n=0;n<45;n++){
  const x=Math.random()*80,y=Math.random()*80
  const bloom=ctx.createRadialGradient(x,y,0,x,y,12)
  bloom.addColorStop(0,'#0005')
  bloom.addColorStop(1,'#0000')
  ctx.fillStyle=bloom
  ctx.fillRect(x-12,y-12,24,24)
 }
}

function watercolor(path,size) {
 // Concentric translucent strokes soften the edge without raster filters.
 path.setAttribute('stroke-opacity',.16)
 path.washes=[.92,.84,.72,.56,.38].map(scale=>{
  const veil=path.cloneNode(false)
  veil.setAttribute('stroke-width',size*scale)
  veil.setAttribute('stroke-opacity',.12)
  path.after(veil)
  return veil
 })
}

function highlight(path) {
 path.setAttribute('stroke-linecap','square')
 path.setAttribute('stroke-opacity',.52)
}

function rollPattern(ctx,i) {
 ctx.fillStyle='#ffffffda'
 for(let y=10;y<80;y+=20){
  for(let x=10;x<80;x+=20){
   ctx.save()
   ctx.translate(x,y)
   ctx.beginPath()
   switch(i%4){
    case 0:
     ctx.moveTo(0,6)
     ctx.bezierCurveTo(-14,-3,-4,-10,0,-4)
     ctx.bezierCurveTo(4,-10,14,-3,0,6)
     break
    case 1:
     ctx.arc(0,0,4.5,0,Math.PI*2)
     break
    case 2:
     for(let n=0;n<5;n++){
      ctx.rotate(Math.PI*2/5)
      ctx.moveTo(3,4)
      ctx.arc(0,4,3,0,Math.PI*2)
     }
     break
    default:
     ctx.rect(-10,-10,10,10)
     ctx.rect(0,0,10,10)
   }
   ctx.fill()
   ctx.restore()
  }
 }
}

// Stamp spacing is measured in artwork units so fast swipes leave no gaps.
function startStamps(path,start,size,spec) {
 if(spec.dots){
  path.setAttribute('stroke-width',Math.max(1.2,size*.055))
  path.setAttribute('stroke-opacity',.84)
 }else{
  path.setAttribute('fill',path.getAttribute('stroke'))
  path.setAttribute('stroke','none')
 }
 path.setAttribute('d','')
 let [x,y]=start.split(' ').map(Number)
 let remaining=0
 const step=size*spec.spacing
 function dab(a,b) {
  return spec.stamp(a,b,size)
 }
 function append(data){
  if(path===stroke)queuePath(data)
  else if(data)path.setAttribute('d',path.getAttribute('d')+data)
 }
 append(dab(x,y))
 if(spec.dots){
  // Cap stationary buildup and stop when pointer capture ends.
  let layers=0
  const timer=setInterval(()=>{
   if(!path.isConnected||path!==stroke)return clearInterval(timer)
   if(layers++<18)append(dab(x,y))
  },65)
  path.stop=()=>clearInterval(timer)
  path.resetSpray=()=>{layers=0}
 }
 remaining=step
 path.extend=pos=>{
  const [a,b]=pos.split(' ').map(Number)
  const length=Math.hypot(a-x,b-y)
  let data=''
  while(remaining<=length){
   data+=dab(x+(a-x)*remaining/length,y+(b-y)*remaining/length)
   remaining+=step
  }
  remaining-=length
  if(data)path.resetSpray?.()
  x=a
  y=b
  append(data)
 }
}

function star(x,y,size) {
 let data=''
 for(let i=0;i<10;i++){
  const angle=Math.PI*(i/5-.5)
  const radius=size*(i%2?.2:.5)
  data+=(i?'L':'M')+(x+radius*Math.cos(angle)).toFixed(1)+' '+(y+radius*Math.sin(angle)).toFixed(1)
 }
 return data+'Z'
}

function spray(x,y,size) {
 let data=''
 for(let i=0;i<20;i++){
  const angle=Math.random()*2*Math.PI
  const r=size*.49*Math.sqrt(Math.random())
  data+='M'+(x+r*Math.cos(angle)).toFixed(1)+' '+(y+r*Math.sin(angle)).toFixed(1)+'h0'
 }
 return data
}
