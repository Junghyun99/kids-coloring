const tip=$('tip')
// Change only the viewport. All marks remain in the original 700 × 550 coordinates.
const scales = [1, 1.5, 2, 3]
let level = 0, centerX = 350, centerY = 275, moving = false, drag = null
function moveMode(on) {
 moving = on && level > 0
 drag = null
 tip.hidden = true
 $('pan').setAttribute('aria-pressed', moving)
 const drawing=brush()&&!$('editor').classList.contains('guided')
 art.style.touchAction = moving || drawing ? 'none' : 'manipulation'
 art.style.cursor = moving ? 'grab' : drawing ? 'none' : 'crosshair'
}
function setView(next) {
 level = next
 const w = 700/scales[level], h = 550/scales[level]
 centerX = Math.max(w/2, Math.min(700-w/2, centerX))
 centerY = Math.max(h/2, Math.min(550-h/2, centerY))
 art.setAttribute('viewBox', [centerX-w/2, centerY-h/2, w, h].join(' '))
 $('numbers').setAttribute('viewBox',art.getAttribute('viewBox'))
 $('smaller').disabled = $('pan').disabled = !level
 $('larger').disabled = level === scales.length-1
 if(!level) moveMode(false)
}
$('larger').onclick=()=>setView(level+1)
$('smaller').onclick=()=>setView(level-1)
$('pan').onclick=()=>moveMode(!moving)
