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

function placeSticker(ev){
 const t=ev.target
  if(color==='white'){
   const stamp=t.closest('.stamp')
   if(stamp){remember();stamp.remove();return true}
   return
  }
  const {x,y}=new DOMPoint(ev.clientX,ev.clientY).matrixTransform(art.getScreenCTM().inverse())
  remember()
  const clamp=(n,max)=>Math.min(max-32,Math.max(32,n))
  art.insertAdjacentHTML('beforeend','<g class="stamp" pointer-events="none" transform="translate('+clamp(x,700)+' '+clamp(y,550)+')">'+decal(choices.sticker)+'</g>')
  return true
}
