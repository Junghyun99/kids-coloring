function maskMarks(layer){
  // Mask earlier marks only, revealing the original picture and bucket fills.
  const id='mask'+(++nextId)
  layer.innerHTML='<mask maskUnits="userSpaceOnUse" x="0" y="0" width="700" height="550" id="'+id+'"><rect width="700" height="550" fill="white"/></mask><g mask="url(#'+id+')">'+layer.innerHTML+'</g>'
  return layer.firstElementChild
}

function eraseFill(marks,stroke){
 // Mask earlier pencil marks and cover the bucket color until the next refill.
  const gap=stroke.cloneNode(false)
  gap.setAttribute('stroke','white')
  gap.classList.add('gap')
  marks.append(gap)
  stroke.gap=gap
}
