const solids='ff5259 ff922f ffcd27 96d948 31bf78 36ccca 4ebaff 4874ef 9860eb ff78b2 a66e4f 39363b'.split(' ')
const labels='빨강 주황 노랑 연두 초록 청록 하늘 파랑 보라 분홍 갈색 검정'.split(' ')
const rainbow=solids.length
const tiles=[...jewels,null].map(hex=>paintTile(hex))
const smoothRainbow=paintTile(null,false)
function texture(id,src){
 return '<pattern id="'+id+'" patternUnits="userSpaceOnUse" width="80" height="80"><image width="80" height="80" href="'+src+'"/></pattern>'
}
$('textures').innerHTML=texture('rainbow',smoothRainbow)+tiles.map((src,i)=>texture('spark'+i,src)).join('')
const choices={pencil:0,bucket:0,glitter:2,sticker:0,erase:null}
for(const [id,spec] of Object.entries(extraTools))choices[id]=spec.initial
const brush=()=>!!extraTools[mode]||mode==='pencil'||mode==='glitter'||mode==='erase'
function choose(i){
 const erase=i===null
 if(!erase)choices[mode]=i
 const glitter=mode==='glitter'
 color=erase?'white':glitter?'url(#spark'+i+')':i===rainbow?'url(#rainbow)':'#'+solids[i]
 document.documentElement.style.setProperty('--paint',glitter&&!erase?'url('+tiles[i]+')':i===rainbow?'url('+smoothRainbow+')':color)
 if(extraTools[mode]&&!erase){
  const swatch=extraPaint(mode,i)
  color=swatch.paint
  document.documentElement.style.setProperty('--paint',swatch.preview)
 }
 select('colors',erase?null:$('colors').children[i])
 $('localErase').setAttribute('aria-pressed',erase)
 art.classList.toggle('peel',erase&&mode==='sticker')
}
function palette(){
 const eraser=mode==='erase'
 $('colors').hidden=$('localErase').hidden=eraser
 $('hint').hidden=!eraser
 $('paletteTitle').textContent='지우개'
 pictureButton('localErase',mode==='sticker'?'떼기':mode==='bucket'?'칸 비우기':'덧칠 지우기')
 if(eraser){choose(null);return}
 const stickers=mode==='sticker', glitter=mode==='glitter'
 $('paletteTitle').textContent=stickers?'스티커 선택':glitter?'반짝이 색상':'색깔 선택'
 $('colors').replaceChildren()
 $('colors').classList.toggle('stickers',stickers)
 const spec=extraTools[mode]
 if(spec)$('paletteTitle').textContent=spec.title||spec.name
 solids.forEach((hex,i)=>{
  const name=mode==="roller"?labels[i]+" "+["하트","물방울","꽃","체크"][i%4]:spec?.names?.[i]|| (stickers?decals[i][0]:glitter?'반짝이 '+({2:'금색',10:'은색'}[i]||labels[i]):labels[i])
  const b=button('colors',name,()=>choose(i))
  b.style.setProperty('--color',stickers?'#9261ed':'#'+(spec?.colors?.[i]||(glitter?jewels[i]:hex)))
  b.style.background=stickers?'#f6f0ff':glitter?'url('+tiles[i]+') center/cover':'#'+hex
  if(spec)b.style.background=extraPaint(mode,i).preview+' center/cover'
  if(stickers)b.innerHTML='<svg viewBox="-34 -34 68 68">'+decal(i)+'</svg>'
 })
 if(!stickers){
  const b=button('colors',glitter?'반짝이 무지개색':'무지개색',()=>choose(rainbow))
  b.className='rainbow'
  b.style.background='url('+(glitter?tiles[rainbow]:smoothRainbow)+') center/cover'
  if(spec)b.style.background=extraPaint(mode,rainbow).preview+' center/cover'
 }
 choose(choices[mode])
}
$('localErase').onclick=()=>choose(null)
