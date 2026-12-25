const tip=$('tip')
// Change only the viewport. All marks remain in the original 700 × 550 coordinates.
const scales = [1, 1.5, 2, 3, 4, 6]
let zoomScale = 1, centerX = 350, centerY = 275, moving = false, drag = null
function moveMode(on) {
 moving = on && zoomScale > minimumZoom()
 drag = null
 tip.hidden = true
 $('pan').setAttribute('aria-pressed', moving)
 const drawing=brush()&&!$('editor').classList.contains('guided')
 art.style.cursor = moving ? 'grab' : drawing ? 'none' : 'crosshair'
}
// Each unfinished pixel quadrant occupies exactly one 2× viewport.
let viewQuarter=null
function minimumZoom(){return viewQuarter===null?1:2}
function maximumZoom(){return $('editor').classList.contains('pixel')?6:3}
function clampZoom(value){return Math.max(minimumZoom(),Math.min(value,maximumZoom()))}

function setView(next,quarter=viewQuarter) {
 viewQuarter=quarter
 const limited=quarter!==null
 zoomScale=clampZoom(next)
 const w=700/zoomScale,h=550/zoomScale
 const left=limited?quarter%2*350:0
 const top=limited?Math.floor(quarter/2)*275:0
 centerX=Math.max(left+w/2,Math.min(left+(limited?350:700)-w/2,centerX))
 centerY=Math.max(top+h/2,Math.min(top+(limited?275:550)-h/2,centerY))
 art.setAttribute('viewBox', [centerX-w/2, centerY-h/2, w, h].join(' '))
 $('numbers').setAttribute('viewBox',art.getAttribute('viewBox'))
 const fitted=zoomScale===minimumZoom()
 $('fitView').disabled=$('smaller').disabled=$('pan').disabled=fitted
 $('larger').disabled=zoomScale===maximumZoom()
 if(fitted)moveMode(false)
}
function fitView(){setView(minimumZoom())}
$('fitView').onclick=fitView
$('larger').onclick=()=>setView(scales.find(s=>s>zoomScale)??maximumZoom())
$('smaller').onclick=()=>setView([...scales].reverse().find(s=>s<zoomScale)??minimumZoom())
$('pan').onclick=()=>moveMode(!moving)

// Keep the original point under the midpoint even when both fingers move.
function focusAt(anchor,x,y,scale){
 const matrix=art.getScreenCTM()
 const screen=new DOMPoint(centerX,centerY).matrixTransform(matrix)
 const next=clampZoom(scale)
 const ratio=matrix.a*next/zoomScale
 centerX=anchor.x-(x-screen.x)/ratio
 centerY=anchor.y-(y-screen.y)/ratio
 setView(next)
}
function artPoint(x,y){
 return new DOMPoint(x,y).matrixTransform(art.getScreenCTM().inverse())
}
art.addEventListener('wheel',ev=>{
 ev.preventDefault()
 if(activeId!=null||drag||touches.size)return
 const delta=ev.deltaY*(ev.deltaMode===1?16:ev.deltaMode===2?550:1)
 focusAt(artPoint(ev.clientX,ev.clientY),ev.clientX,ev.clientY,zoomScale*Math.exp(-delta*.002))
},{passive:false})
