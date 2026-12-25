function refresh(){
 if(connecting()){
  $('undo').disabled=$('clearAll').disabled=!state.dots?.count
  $('redo').disabled=!state.dots?.redo.length
  return
 }
 $('clearAll').disabled=false
 $('undo').disabled=!state.past.length
 $('redo').disabled=!state.future.length
}
function snapshot(){
 return pixelMode?state.marks.slice():art.innerHTML
}
function change(from,to){
 if(!from.length)return
 to.push(snapshot())
 if(pixelMode){
  state.marks=from.pop()
  pixelArt.draw()
  return
 }
 art.innerHTML=from.pop()
 refresh()
 if(guided)showNumbers()
}
$('undo').onclick=()=>connecting()?stepDots('undo'):change(state.past,state.future)
$('redo').onclick=()=>connecting()?stepDots('redo'):change(state.future,state.past)
function remember(){
 if(state.past.length>=60)state.past.shift()
 state.past.push(snapshot())
 state.future=[]
 refresh()
}
$('clearAll').onclick=()=>{
 if(connecting())return stepDots('clear')
 if(pixelMode){
  if(!state.marks?.some(Boolean))return
  remember()
  state.marks.fill(0)
  pixelArt.draw()
  return
 }
 remember()
 art.querySelectorAll('.region,.stamp').forEach(r=>r.remove())
 art.querySelectorAll('[fill]').forEach(a=>{if(paintable(a))a.setAttribute('fill','white')})
 if(guided)showNumbers()
}
