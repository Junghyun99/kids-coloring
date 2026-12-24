for(const id of [...Object.keys(choices),'save','undo','redo','clearAll'])pictureButton(id)
pictureButton('back','그림 목록')
function tool(next){
 mode=next
 $("editor").dataset.brush=mode
 tip.hidden=true
 for(const id of Object.keys(choices))$(id).setAttribute('aria-pressed',mode===id)
 palette()
 $('sizes').hidden=!brush()
 moveMode(false)
}
for(const id of Object.keys(choices))$(id).onclick=()=>tool(id)
for(const [i,d] of [10,24,48].entries()){
 const b=button('sizes',['가는 선','보통 선','굵은 선'][i],()=>{
  width=d
  select('sizes',b)
  if(!color)tool('pencil')
 })
 b.innerHTML='<i style="--d:'+ [7,15,25][i]+'px"></i>'
 if(d===width)b.click()
}
