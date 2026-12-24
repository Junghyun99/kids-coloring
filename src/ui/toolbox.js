const toolbox=$('toolbox')
$('moreTools').onclick=()=>toolbox.showModal()
$('closeTools').onclick=()=>toolbox.close()
toolbox.onclick=ev=>{
 if(ev.target===toolbox)toolbox.close()
}
for(const [id,spec] of Object.entries(extraTools)){
 const b=button('extras',spec.name,()=>{
  toolbox.close()
  tool(id)
 })
 b.id=id
 const sample=document.createElement('i')
 sample.style.background=extraPaint(id,spec.initial).preview+' center/cover'
 b.append(sample,spec.name)
}
