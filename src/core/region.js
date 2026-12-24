function paintable(shape){
 return shape.hasAttribute('fill') && !shape.closest('[pointer-events]') &&
   !['none',ink].includes(shape.getAttribute('fill'))
}
// Keep artwork numbering independent of the shared background.
function areas(){
 return [...art.querySelectorAll('[fill]:not(.paper)')].filter(paintable)
}
// Keep strokes directly above their fill and below the outline and details.
let nextId=0
function createRegion(shape){
 const id='region'+(++nextId)
 const outline=shape.cloneNode(false)
 outline.setAttribute('fill','none')
 // Store strokes in page coordinates even inside scaled or mirrored groups.
 const inverse=shape.parentNode.getScreenCTM().inverse().multiply(art.getScreenCTM())
 shape.insertAdjacentHTML('afterend',
  '<g class="region" pointer-events="none">'+
  '<clipPath id="'+id+'">'+shape.outerHTML+'</clipPath>'+
  '<g clip-path="url(#'+id+')"><g class="drawing" transform="'+DOMMatrix.fromMatrix(inverse)+'"></g></g>'+
  outline.outerHTML+'</g>')
 return shape.nextElementSibling
}
