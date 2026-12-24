// Pencil, glitter and eraser share a single clipped stroke per gesture.
function beginStroke(ev){
 if(!brush()||ev.button!==0||activeId!=null)return
 const shape=ev.target
 if(!paintable(shape))return
 const erasing=color==='white'
 let region=shape.nextElementSibling
 if(!region?.classList.contains('region'))region=null
 const deepErase=mode==='erase'
 if(erasing&&!region&&(!deepErase||shape.getAttribute('fill')==='white'))return
 art.setPointerCapture(ev.pointerId)
 activeId=ev.pointerId
 const start=point(ev)
 remember()
 const marks=(region||createRegion(shape)).querySelector('.drawing')
 const layer=erasing ? maskMarks(marks) : marks
 layer.insertAdjacentHTML('beforeend','<path fill="none" stroke="'+(erasing?'black':color)+'" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round" d="M'+start+'l0 0"/>')
 stroke=layer.lastElementChild
 if(!erasing)extraTools[mode]?.style?.(stroke,width)
 if(!erasing&&extraTools[mode]?.stamp)startStamps(stroke,start,width,extraTools[mode])
 if(deepErase)eraseFill(marks,stroke)
 feedback.start(ev)
}
