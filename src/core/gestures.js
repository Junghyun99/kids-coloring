// A second finger turns the entire contact sequence into navigation.
const touches=new Map()
let pinch=null, pendingTouch=null, ignoreTap=false, lastPair=null

let pinchFrame=0,pendingView=null
function commitPinch(){
 cancelAnimationFrame(pinchFrame)
 pinchFrame=0
 if(pendingView)focusAt(...pendingView)
 pendingView=null
}
function resetTouches(){
 cancelAnimationFrame(pinchFrame)
 pinchFrame=0
 pendingView=null
 touches.clear()
 pinch=pendingTouch=lastPair=null
 ignoreTap=false
}
function cancelTouchPaint(){
 discardStrokeFrame()
 pixelArt.end()
 stroke?.stop?.()
 stroke=null
 activeId=null
 moveMode(false)
 const saved=pendingTouch
 pendingTouch=null
 // remember() replaces future and keeps the pre-stroke image on the undo stack.
 if(!saved||saved.owner!==state||state.future===saved.future)return
 const before=state.past.at(-1)
 state.past=saved.past
 state.future=saved.future
 if(pixelMode){
  state.marks=before
  state.selected=saved.selected
  pixelArt.draw()
 }else progressStore.restoreSnapshot(before)
 centerX=saved.x
 centerY=saved.y
 setView(saved.scale,saved.quarter)
 refresh()
}
function pairPosition(){
 const [a,b]=touches.values()
 return {x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2,
  distance:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))}
}
art.addEventListener('pointerdown',ev=>{
 if(ev.pointerType!=='touch'){
  ignoreTap=false
  return
 }
 touches.set(ev.pointerId,ev)
 if(touches.size===1&&!ignoreTap){
  pendingTouch={owner:state,past:state.past.slice(),future:state.future,selected:state.selected,
   x:centerX,y:centerY,scale:zoomScale,quarter:viewQuarter}
  return
 }
 ev.stopImmediatePropagation()
 if(!ignoreTap)cancelTouchPaint()
 ignoreTap=true
 for(const id of touches.keys())art.setPointerCapture(id)
 if(touches.size!==2){pinch=null;lastPair=null;return}
 const pair=pairPosition()
 pinch={...pair,anchor:artPoint(pair.x,pair.y),scale:zoomScale,time:ev.timeStamp,tap:true}
},true)
art.addEventListener('pointermove',ev=>{
 if(!touches.has(ev.pointerId))return
 touches.set(ev.pointerId,ev)
 if(!ignoreTap)return
 ev.stopImmediatePropagation()
 if(!pinch||touches.size!==2)return
 const p=pairPosition()
 if(pinch.tap&&Math.hypot(p.x-pinch.x,p.y-pinch.y)<4&&Math.abs(p.distance-pinch.distance)<5)return
 pinch.tap=false
 lastPair=null
 pendingView=[pinch.anchor,p.x,p.y,pinch.scale*p.distance/pinch.distance]
 if(!pinchFrame)pinchFrame=requestAnimationFrame(commitPinch)
},true)
function releaseTouch(ev){
 if(!touches.delete(ev.pointerId))return
 commitPinch()
 if(pinch?.tap&&ev.type==='pointerup'&&ev.timeStamp-pinch.time<300){
  if(lastPair&&ev.timeStamp-lastPair.time<450&&Math.hypot(lastPair.x-pinch.x,lastPair.y-pinch.y)<65){
   fitView()
   lastPair=null
  }else lastPair={x:pinch.x,y:pinch.y,time:ev.timeStamp}
 }
 pinch=null
 if(!touches.size)pendingTouch=null
}
// Keep ignoring the synthetic click after pointerup until the next contact.
window.addEventListener('pointerdown',()=>{if(!touches.size)ignoreTap=false},true)
window.addEventListener('pointerup',releaseTouch,true)
window.addEventListener('pointercancel',releaseTouch,true)
