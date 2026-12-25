const tip=$('tip')
// Change only the viewport. All marks remain in the original 700 × 550 coordinates.
const scales = [1, 1.5, 2, 3, 4, 6]
let level = 0, centerX = 350, centerY = 275, moving = false, drag = null
function moveMode(on) {
 moving = on && level > 0
 drag = null
 tip.hidden = true
 $('pan').setAttribute('aria-pressed', moving)
 const drawing=brush()&&!$('editor').classList.contains('guided')
 art.style.touchAction = moving || drawing || $('editor').classList.contains('pixel') ? 'none' : 'manipulation'
 art.style.cursor = moving ? 'grab' : drawing ? 'none' : 'crosshair'
}
// Each unfinished pixel quadrant occupies exactly one 2× viewport.
let viewQuarter=null
function setView(next,quarter=viewQuarter) {
 viewQuarter=quarter
 const limited=quarter!==null
 const minLevel=limited?2:0
 const maxLevel=$('editor').classList.contains('pixel')?scales.length-1:3
 level=Math.max(minLevel,Math.min(next,maxLevel))
 const w=700/scales[level],h=550/scales[level]
 const left=limited?quarter%2*350:0
 const top=limited?Math.floor(quarter/2)*275:0
 centerX=Math.max(left+w/2,Math.min(left+(limited?350:700)-w/2,centerX))
 centerY=Math.max(top+h/2,Math.min(top+(limited?275:550)-h/2,centerY))
 art.setAttribute('viewBox', [centerX-w/2, centerY-h/2, w, h].join(' '))
 $('numbers').setAttribute('viewBox',art.getAttribute('viewBox'))
 $('smaller').disabled = $('pan').disabled = level===minLevel
 $('larger').disabled = level === maxLevel
 if(level===minLevel) moveMode(false)
}
$('larger').onclick=()=>setView(level+1)
$('smaller').onclick=()=>setView(level-1)
$('pan').onclick=()=>moveMode(!moving)
