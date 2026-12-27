// Accumulate all input samples, but only rewrite SVG geometry once per frame.
let pendingPath='',strokeFrame=0
function discardStrokeFrame(){
 cancelAnimationFrame(strokeFrame)
 strokeFrame=0
 pendingPath=''
}
function flushStrokeFrame(){
 if(!pendingPath||!stroke)return
 const path=stroke.getAttribute('d')+pendingPath
 stroke.setAttribute('d',path)
 stroke.washes?.forEach(veil=>veil.setAttribute('d',path))
 stroke.gap?.setAttribute('d',path)
 discardStrokeFrame()
}
function queuePath(data){
 if(!data)return
 pendingPath+=data
 if(!strokeFrame)strokeFrame=requestAnimationFrame(flushStrokeFrame)
}
function point(ev){
 const matrix=art.getScreenCTM()
 const {x,y}=new DOMPoint(ev.clientX,ev.clientY).matrixTransform(matrix.inverse())
 if(ev.pointerType!=='touch'){
  tip.hidden=false
  tip.style.left=ev.clientX+'px'
  tip.style.top=ev.clientY+'px'
  tip.style.width=tip.style.height=width*matrix.a+'px'
 }
 return x.toFixed(1)+' '+y.toFixed(1)
}
art.onpointerdown=ev=>{
 if(moving){
  if(drag || ev.button!==0)return
  art.setPointerCapture(ev.pointerId)
  drag={id:ev.pointerId,x:ev.clientX,y:ev.clientY}
  art.style.cursor='grabbing'
  return
 }
 if(pixelMode)return pixelArt.start(ev)
 if(!guided&&!connecting())beginStroke(ev)
}
art.onpointermove=ev=>{
 if(moving){
  if(drag?.id!==ev.pointerId)return
  const scale=art.getScreenCTM().a
  centerX+=(drag.x-ev.clientX)/scale
  centerY+=(drag.y-ev.clientY)/scale
  drag.x=ev.clientX
  drag.y=ev.clientY
  setView(zoomScale)
  return
 }
 if(pixelMode)return pixelArt.move(ev)
 if(connecting()||guided||!brush()||(activeId!=null&&ev.pointerId!==activeId))return
 const pos=point(ev)
 if(stroke){
  feedback.move(ev)
  if(stroke.extend)return stroke.extend(pos)
  queuePath('L'+pos)
 }
}
art.onpointerleave=()=>tip.hidden=true
art.onlostpointercapture=ev=>{
 pixelArt.end(ev)
 if(drag?.id===ev.pointerId)moveMode(true)
 if(ev.pointerId===activeId){flushStrokeFrame();stroke?.stop?.();stroke=null;activeId=null;tip.hidden=true}
}
art.onclick=ev=>{
 if(moving||pixelMode||ignoreTap)return
 if(connecting())return touchDot(ev)
 if(guided)return paintNumber(ev)
 if(mode==='sticker'&&placeSticker(ev))feedback.start(ev)
 if(mode==='bucket'&&fillRegion(ev.target))feedback.start(ev)
}
