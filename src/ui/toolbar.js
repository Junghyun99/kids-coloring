for(let [id,d] of Object.entries({glitter:'M10 3Q11 11 19 12Q11 13 10 21Q9 13 1 12Q9 11 10 3ZM19 2v5m-2.5-2.5h5M20 17v4m-2-2h4',sticker:'M21 13V8Q21 3 16 3H8Q3 3 3 8V16Q3 21 8 21H13L21 13H16Q13 13 13 16V21M8 8v1m7-1v1M7 13q2 2 4 1',pencil:'M3 21l5-1L21 7l-4-4L4 16zM14 6l4 4M4 16l4 4',
bucket:'M2 12l9-9 9 9-9 9zM3 12h16M5 2l6 7M21 16q-4 6 0 6t0-6',
save:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',undo:'M9 4 3 10l6 6M3 10h11q8 0 6 10',redo:'M15 4l6 6-6 6m6-6H10q-8 0-6 10',clearAll:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',erase:'M3 14 14 3q1-1 2 0l5 5q1 1 0 2L10 21H8l-5-5q-1-1 0-2M8 9l7 7M9 21h12'}))$(id).insertAdjacentHTML('afterbegin','<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><path d="'+d+'"/></svg>')
function tool(next){
 mode=next
 $("editor").dataset.brush=mode
 tip.hidden=true
 for(const id of Object.keys(choices))$(id).setAttribute('aria-pressed',mode===id)
 const spec=extraTools[mode]
 $('moreTools').setAttribute('aria-pressed',!!spec)
 $('moreTools').querySelector('span').textContent=spec?.short||spec?.name||'도구함'
 palette()
 $('sizes').hidden=!brush()
 moveMode(false)
}
for(const id of Object.keys(choices))if(!extraTools[id])$(id).onclick=()=>tool(id)
for(const [i,d] of [10,24,48].entries()){
 const b=button('sizes',['가는 선','보통 선','굵은 선'][i],()=>{
  width=d
  select('sizes',b)
  if(!color)tool('pencil')
 })
 b.innerHTML='<i style="--d:'+ [7,15,25][i]+'px"></i>'
 if(d===width)b.click()
}
