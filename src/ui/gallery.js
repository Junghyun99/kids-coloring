const sessions = new Map()
let galleryScroll = 0

function outlined(content, width) {
  return `<g stroke="${ink}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round">${content}</g>`
}

// Keep card dimensions stable while deferring the expensive SVG paths.
function renderPreview(svg) {
  const drawing = drawings.get(svg.dataset.id)
  svg.dataset.ready='true'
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

function route() {
  resetTouches()
  setView(1,null)
  pixelArt.end()
  $('save').disabled=false
  if (state&&!state.marks) state.html = art.innerHTML
  tip.hidden = true
  const drawing = drawings.get(location.hash.slice(1))
  $('home').hidden = !!drawing
  $('editor').hidden = !drawing
  document.title = drawing ? drawing.name + ' · 알록달록 색칠놀이' : '알록달록 색칠놀이'
  if (!drawing) {
    state = null
    art.replaceChildren()
    window.scrollTo(0, galleryScroll)
    return
  }

  const key = dotMode ? "dots:"+drawing.id : pixelMode ? "pixel:"+drawing.id : guided ? 'numbers:'+drawing.id : drawing.id
  if(pixelMode&&!sessions.has(key))sessions.set(key,{html:'',past:[],future:[]})
  if (!sessions.has(key)) {
    // One editable sheet behind the opaque shapes, also included in history and PNGs.
    const paper = '<rect class="paper" width="700" height="550" fill="white"/>'
    sessions.set(key, {html: paper + outlined(drawing.artwork, 5.5), past: [], future: []})
  }
  state = sessions.get(key)
  $('drawingName').textContent = drawing.name
  art.innerHTML = state.html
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
window.addEventListener('hashchange', route)
route()
