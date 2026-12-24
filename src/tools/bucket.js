function fillRegion(t){
  if(!paintable(t))return
  const region=t.nextElementSibling
  const gaps=region?.matches('.region')?region.querySelectorAll('.gap'):[]
  if(!gaps.length&&t.getAttribute('fill')===color)return
  remember()
  gaps.forEach(gap=>gap.remove())
  t.setAttribute('fill',color)
  return true
}
