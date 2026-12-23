let state,color,mode='pencil',width=24,stroke,activeId
const solids='ff5259 ff922f ffcd27 96d948 31bf78 36ccca 4ebaff 4874ef 9860eb ff78b2 a66e4f 39363b'.split(' ')
const jewels='ec1851 ff6e06 ffa000 89bd00 00ad68 00c6c4 1392ee 354bdd 9228dc f526aa b4bfd3 343450'.split(' ')
const labels='빨강 주황 노랑 연두 초록 청록 하늘 파랑 보라 분홍 갈색 검정'.split(' ')
const decals=[
 ['하트','#ff4778','M0 24C-56-14-12-37 0-14C12-37 56-14 0 24Z'],
 ['별','#ffbd10','M0-26 8-9 27-7 13 6 17 25 0 16-17 25-13 6-27-7-8-9Z'],
 ['꽃','#ff85b8','M-9-13C-10-32 10-32 9-13C27-23 33 0 15 4C34 17 11 31 0 15C-11 31-34 17-15 4C-33 0-27-23-9-13Z',e(0,0,8,8,'#ffde44')],
 ['달','#ffc338','M8-24A25 25 0 1 0 24 10Q-9 15 8-24Z'],
 ['나비','#af83ff','M0-4C-35-45-32 5-16 3C-31 21-11 30 0 9C11 30 31 21 16 3C32 5 35-45 0-4Z',e(0,1,4,13,'#613798')],
 ['웃는 얼굴','#ffdc39','M0-25a25 25 0 1 0 .1 0Z','<path d="M-9-8v5M9-8v5M-12 6Q0 21 12 6" stroke="#643d23" fill="none" stroke-width="4"/>'],
 ['리본','#fc4978','M0-3Q-32-36-24 12Q-22 19-7 10L-15 25L0 19L15 25L7 10Q22 19 24 12Q32-36 0-3Z',e(0,0,7,7,'#ffabbd')],
 ['네잎클로버','#20be7b','M0-15C-15-38-37-14-15 0C-37 14-15 38 0 15C15 38 37 14 15 0C37-14 15-38 0-15Z'],
 ['반짝이','#ffad17','M0-26Q3-3 24 0Q3 3 0 26Q-3 3-24 0Q-3-3 0-26Z'],
 ['보석','#44beff','M-25-7-14-21H14L25-7 0 23Z','<path d="M-25-7H25M-14-21-7-7 0 23 7-7 14-21" fill="none" stroke="white" stroke-width="2"/>'],
 ['구름','#82caff','M-18 15C-34 14-29-9-16-7C-13-26 11-26 14-9C32-11 32 15 18 15Z'],
 ['왕관','#ff9b21','M-20 18-26-16-10-5 0-22 10-5 26-16 20 18Z',e(0,4,5,5,'#fc4081')]
]
function decal(i){
 const [,fill,d,detail='']=decals[i]
 return '<g stroke-linejoin="round" stroke-linecap="round"><path d="'+d+'" fill="'+fill+'" stroke="white" stroke-width="6" paint-order="stroke"/>'+detail+'</g>'
}
// Two diagonal cycles keep the edges seamless when the SVG pattern repeats.
function paintTile(hex,glitter=true){
 const c=document.createElement('canvas')
 c.width=c.height=160
 const ctx=c.getContext('2d')
 ctx.scale(2,2)
 function bands(colors){
  const gradient=ctx.createLinearGradient(0,0,80,80)
  for(let cycle=0;cycle<2;cycle++)
   colors.forEach((color,i)=>gradient.addColorStop((cycle+i/colors.length)/2,color))
  gradient.addColorStop(1,colors[0])
  return gradient
 }
 ctx.fillStyle=hex?'#'+hex:bands(['#ff347a','#ff8123','#ffe02a','#35df72','#10dafa','#4563ff','#b743fa'])
 ctx.fillRect(0,0,80,80)
 if(!glitter)return c.toDataURL()
 ctx.fillStyle=bands(['#28004355','#ffffff00','#ffffff38','#ffffffaa','#ffffff18','#ffffff00','#38004238','#ffffff28'])
 ctx.fillRect(0,0,80,80)
 for(let i=0;i<1750;i++){
  const size=.4+Math.random()**2*1.9
  ctx.fillStyle=Math.random()<.7?'white':'#180734'
  ctx.globalAlpha=Math.random()**2
  ctx.fillRect(Math.random()*80,Math.random()*80,size,size)
 }
 ctx.globalAlpha=1
 for(const [x,y,r] of [[12,15,7],[59,32,8],[29,63,6],[36,36,4],[70,68,5],[43,9,4],[8,49,4],[49,55,3]]){
  const glow=ctx.createRadialGradient(x,y,0,x,y,r)
  glow.addColorStop(0,'white')
  glow.addColorStop(1,'#ffffff00')
  ctx.fillStyle=glow
  ctx.fillRect(x-r,y-r,r*2,r*2)
  ctx.fillStyle='white'
  ctx.beginPath()
  ctx.moveTo(x,y-r)
  for(const [a,b] of [[.18,-.18],[.8,0],[.18,.18],[0,1],[-.18,.18],[-.8,0],[-.18,-.18]])ctx.lineTo(x+r*a,y+r*b)
  ctx.fill()
 }
 return c.toDataURL()
}
const rainbow=solids.length
const tiles=[...jewels,null].map(hex=>paintTile(hex))
const smoothRainbow=paintTile(null,false)
function texture(id,src){
 return '<pattern id="'+id+'" patternUnits="userSpaceOnUse" width="80" height="80"><image width="80" height="80" href="'+src+'"/></pattern>'
}
$('textures').innerHTML=texture('rainbow',smoothRainbow)+tiles.map((src,i)=>texture('spark'+i,src)).join('')
const choices={pencil:0,bucket:0,glitter:2,sticker:0,erase:null}
const brush=()=>mode==='pencil'||mode==='glitter'||mode==='erase'
function choose(i){
 const erase=i===null
 if(!erase)choices[mode]=i
 const glitter=mode==='glitter'
 color=erase?'white':glitter?'url(#spark'+i+')':i===rainbow?'url(#rainbow)':'#'+solids[i]
 document.documentElement.style.setProperty('--paint',glitter&&!erase?'url('+tiles[i]+')':i===rainbow?'url('+smoothRainbow+')':color)
 select('colors',erase?null:$('colors').children[i])
 $('localErase').setAttribute('aria-pressed',erase)
 art.classList.toggle('peel',erase&&mode==='sticker')
}
function palette(){
 const eraser=mode==='erase'
 $('colors').hidden=$('localErase').hidden=eraser
 $('hint').hidden=!eraser
 $('paletteTitle').textContent='지우개'
 $('localErase').textContent=mode==='sticker'?'떼기':mode==='bucket'?'칸 비우기':'덧칠 지우기'
 if(eraser){choose(null);return}
 const stickers=mode==='sticker', glitter=mode==='glitter'
 $('paletteTitle').textContent=stickers?'스티커 선택':glitter?'반짝이 색상':'색깔 선택'
 $('colors').replaceChildren()
 $('colors').classList.toggle('stickers',stickers)
 solids.forEach((hex,i)=>{
  const name=stickers?decals[i][0]:glitter?'반짝이 '+({2:'금색',10:'은색'}[i]||labels[i]):labels[i]
  const b=button('colors',name,()=>choose(i))
  b.style.setProperty('--color',stickers?'#9261ed':'#'+(glitter?jewels[i]:hex))
  b.style.background=stickers?'#f6f0ff':glitter?'url('+tiles[i]+') center/cover':'#'+hex
  if(stickers)b.innerHTML='<svg viewBox="-34 -34 68 68">'+decal(i)+'</svg>'
 })
 if(!stickers){
  const b=button('colors',glitter?'반짝이 무지개색':'무지개색',()=>choose(rainbow))
  b.className='rainbow'
  b.style.background='url('+(glitter?tiles[rainbow]:smoothRainbow)+') center/cover'
 }
 choose(choices[mode])
}
$('localErase').onclick=()=>choose(null)
