(()=>{
 if(!window.isSecureContext||!/^https?:$/.test(location.protocol))return
 const button=document.getElementById('installApp')
 const help=document.getElementById('installHelp')
 const status=document.getElementById('offlineStatus')
 const standalone=matchMedia('(display-mode: standalone)')
 let promptEvent=null,installed=false
 function showButton(){
  button.hidden=installed||standalone.matches||navigator.standalone===true
 }
 showButton()
 standalone.addEventListener?.('change',showButton)
 window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault()
  promptEvent=event
  showButton()
 })
 window.addEventListener('appinstalled',()=>{
  installed=true
  promptEvent=null
  help.close()
  showButton()
 })
 button.onclick=async()=>{
  if(promptEvent){
   const request=promptEvent
   promptEvent=null
   try{
    await request.prompt()
    await request.userChoice
    return
   }catch(error){console.warn(error)}
  }
  const ua=navigator.userAgent
  const ios=/iPhone|iPad|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
  document.getElementById('installSteps').textContent=ios
   ?'Safari에서 이 페이지를 열고 공유 버튼 → 홈 화면에 추가 → 추가를 눌러 주세요.'
   :/Android/.test(ua)
   ?'Chrome에서 이 페이지를 열고 ⋮ 메뉴 → 홈 화면에 추가 → 설치를 눌러 주세요.'
   :/Safari/.test(ua)&&!/Chrome/.test(ua)&&/Macintosh/.test(ua)
   ?'Safari의 파일 메뉴에서 Dock에 추가를 선택해 주세요.'
   :'Chrome 또는 Edge에서 주소창의 설치 아이콘이나 브라우저 메뉴의 앱 설치를 선택해 주세요. 이미 설치했다면 앱 목록에서 색칠놀이를 열어 주세요.'
  help.showModal()
 }
 if('serviceWorker' in navigator){
  status.textContent='오프라인 사용을 준비하고 있어요.'
  navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
   const failed=()=>{status.textContent='오프라인 준비에 실패했어요. 인터넷 연결 후 다시 열어 주세요.'}
   const worker=reg.installing
   worker?.addEventListener('statechange',()=>{if(worker.state==='redundant'&&!reg.active)failed()})
   return navigator.serviceWorker.ready
  }).then(()=>{status.textContent='인터넷 없이도 색칠할 수 있어요.'})
   .catch(()=>{status.textContent='이 브라우저에서는 인터넷 연결이 필요해요.'})
 }
})()
