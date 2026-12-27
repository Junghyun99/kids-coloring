const sessions = new Map()
let galleryScroll = 0

function outlined(content, width) {
  return `<g stroke="${ink}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round">${content}</g>`
}

// Keep card dimensions stable while deferring the expensive SVG paths.
function renderPreview(svg) {
  const drawing = drawings.get(svg.dataset.id)
  svg.dataset.ready='true'
  const pending=progressStore.ensure(drawing.id)
  if(pending){
    pending.then(()=>renderPreview(svg)).catch(()=>{$('storageWarning').hidden=false})
    return
  }
  if(!pixelMode&&drawing.thumb&&!progressStore.started(drawing.id)){
    delete svg.parentNode.dataset.work
    svg.parentNode.setAttribute('aria-label',drawing.name)
    if(svg.firstElementChild?.localName==='image')return
    const img=document.createElementNS('http://www.w3.org/2000/svg','image')
    img.setAttribute('width',700)
    img.setAttribute('height',550)
    img.onerror=()=>{delete drawing.thumb;renderPreview(svg)}
    img.setAttribute('href',drawing.thumb)
    svg.replaceChildren(img)
    return
  }
  if(!drawing.artwork){
    svg.replaceChildren()
    loadDrawing(drawing).then(()=>renderPreview(svg)).catch(()=>{svg.parentNode.title='다시 눌러 주세요'})
    return
  }
  if(progressStore.preview(svg,drawing))return
  if(pixelMode)return pixelArt.preview(svg,drawing)
  svg.innerHTML = outlined(drawing.preview, 8)
}

const previews = typeof IntersectionObserver === 'undefined' ? null :
  new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      renderPreview(entry.target)
      previews.unobserve(entry.target)
    }
  }, {rootMargin: '200px'})

for (const drawing of drawings.values()) {
  const card = button('gallery', drawing.name, () => {
    galleryScroll = window.scrollY
    location.hash = drawing.id
  })
  card.dataset.category = drawing.category
  card.style.setProperty('--paper', drawing.background)
  card.innerHTML = `<svg aria-hidden="true" viewBox="0 0 700 550"></svg>`
  const svg = card.querySelector('svg')
  svg.dataset.id = drawing.id
  if (previews) previews.observe(svg)
  else renderPreview(svg)
}

const categories = new Set([...drawings.values()].map(drawing => drawing.category))
for (const category of ['전체', ...categories]) {
  const tab = button('themes', category, () => {
    select('themes', tab)
    for (const card of $('gallery').children) {
      card.hidden = category !== '전체' && card.dataset.category !== category
    }
  })
  if(pictures[category]) tab.innerHTML=pictures[category]
  else tab.textContent=category
  tab.setAttribute('aria-pressed', category === '전체')
}

let navigation=0
async function route() {
  const ticket=++navigation
  const drawing=drawings.get(location.hash.slice(1))
  const pending=drawing&&progressStore.ensure(drawing.id)
  if(drawing&&(pending||!drawing.artwork)){
    try{await Promise.all([pending,loadDrawing(drawing)])}
    catch{
      if(ticket===navigation){
        location.hash=''
        alert('도안을 불러오지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.')
      }
      return
    }
    if(ticket!==navigation)return
  }
  progressStore.flush()
  resetTouches()
  setView(1,null)
  pixelArt.end()
  $('save').disabled=false
  if (state&&!state.marks) state.html = art.innerHTML
  tip.hidden = true
  $('home').hidden = !!drawing
  $('editor').hidden = !drawing
  document.title = drawing ? drawing.name + ' · 알록달록 색칠놀이' : '알록달록 색칠놀이'
  if (!drawing) {
    if(state)progressStore.refreshCards(state.key)
    state = null
    art.replaceChildren()
    window.scrollTo(0, galleryScroll)
    return
  }

  const key = progressStore.keyFor(drawing.id)
  if(pixelMode&&!sessions.has(key))sessions.set(key,{html:'',past:[],future:[]})
  if (!sessions.has(key)) {
    sessions.set(key, {html: progressStore.blank(drawing), past: [], future: []})
  }
  state = sessions.get(key)
  progressStore.restore(key,state)
  $('drawingName').textContent = drawing.name
  art.innerHTML = state.html
  if(!guided)progressStore.restorePage()
  $('editor').classList.toggle('guided',guided||connecting())
  $('editor').classList.toggle('connecting',!!connecting())
  if(dotMode){
    $('switchMode').innerHTML=connecting()?pictures.pencil:$('dotMode').innerHTML
    $('switchMode').title=connecting()?'자유 색칠':'점 잇기 다시 시작'
    $('switchMode').setAttribute('aria-label',$('switchMode').title)
  }
  $('editor').classList.toggle('pixel',pixelMode)
  moveMode(false)
  if(connecting())openDots(drawing)
  else if(pixelMode)pixelArt.open(drawing)
  else if(guided)openGuide(drawing)
  else $('numbers').replaceChildren()
  refresh()
  window.scrollTo(0, 0)
}

$('back').onclick = () => { location.hash = '' }
progressStore.init()
