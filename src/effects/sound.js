// Use local recordings. The standalone build embeds the same clips as data URLs.
const sound = (() => {
 const toggle=$('sound')
 let enabled=true, current, last=-Infinity
 const embeddedClips={}
 const clips=new Map()
 try { enabled=localStorage.getItem('coloring-sound')!=='off' } catch {}
 function update(){
  toggle.title=enabled?'효과음 끄기':'효과음 켜기'
  toggle.setAttribute('aria-pressed',enabled)
  const waves=enabled?'M17 12Q21 16 17 20M21 8Q29 16 21 24':'M18 12L26 20M26 12L18 20'
  toggle.innerHTML='<svg width="29" height="29" viewBox="0 0 30 32" aria-hidden="true" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.6"><path fill="currentColor" d="M3 12H8L14 6V26L8 20H3Z"/><path fill="none" d="'+waves+'"/></svg>'
 }
 function play(id){
  if(!enabled||!clips.has(id)||performance.now()-last<110)return
  last=performance.now()
  if(current)current.pause()
  current=clips.get(id)
  current.currentTime=0
  current.play().catch(()=>{})
 }
 for(const id of Object.keys(choices)){
  const clip=new Audio()
  clip.preload='auto'
  clip.src=embeddedClips[id]||'assets/sounds/'+id+'.mp3'
  clips.set(id,clip)
 }
 toggle.onclick=()=>{
  enabled=!enabled
  if(!enabled)current?.pause()
  try { localStorage.setItem('coloring-sound',enabled?'on':'off') } catch {}
  update()
 }
 update()
 return {play}
})()
