const jewels='ec1851 ff6e06 ffa000 89bd00 00ad68 00c6c4 1392ee 354bdd 9228dc f526aa b4bfd3 343450'.split(' ')
// Two diagonal cycles keep the edges seamless when the SVG pattern repeats.
function paintTile(hex,glitter=true,decorate){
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
 if(decorate)decorate(ctx)
 if(!glitter)return c.toDataURL()
 ctx.fillStyle=bands(['#28004355','#ffffff00','#ffffff38','#ffffffaa','#ffffff18','#ffffff00','#38004238','#ffffff28'])
 ctx.fillRect(0,0,80,80)
 for(let i=0;i<1150;i++){
  const size=.4+Math.random()**2*1.9
  ctx.fillStyle=Math.random()<.7?'white':'#180734'
  ctx.globalAlpha=Math.random()**2
  ctx.fillRect(Math.random()*80,Math.random()*80,size,size)
 }
 ctx.globalAlpha=1
 for(const [x,y,r] of [[12,15,10],[59,32,11],[29,63,9],[36,36,4],[70,68,5],[43,9,4],[8,49,4],[49,55,3]]){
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
