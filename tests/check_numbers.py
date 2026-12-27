"""Hit every guide label, compare finished fills and verify independent mode histories."""
from mode_runner import run_single


def regression(page):
    page.tap('#gallery button:has(svg[data-id="cat"])')
    page.wait_for_selector('#numbers text')
    def tap_label(index):
        x,y=page.evaluate("""i=>{
          const {x,y}=state.points[i]
          const p=new DOMPoint(x,y).matrixTransform(art.getScreenCTM())
          return [p.x,p.y]
        }""",index)
        page.touchscreen.tap(x,y)
    tap_label(1)
    assert page.evaluate('!state.past.length')
    page.tap('#paints button:nth-child(2)')
    tap_label(1)
    assert page.evaluate("$('progress').value===1")
    page.tap('#undo')
    assert page.evaluate("$('progress').value===0")
    page.tap('#redo')
    page.tap('#switchMode')
    assert page.evaluate("!guided && state.past.length===0")
    page.tap('#bucket')
    page.locator('#art').tap(position={'x':10,'y':10})
    free=page.evaluate('art.innerHTML')
    page.tap('#erase')
    page.tap('#switchMode')
    assert page.evaluate("$('progress').value===1")
    page.tap('#clearAll')
    page.tap('#confirmClear')
    page.wait_for_function("$('progress').value===0")
    page.tap('#switchMode')
    assert page.evaluate('art.innerHTML')==free
    page.tap('#switchMode')
    assert page.locator('#paints button').first.is_visible()
    page.evaluate("$('larger').click()")
    assert page.evaluate("art.getAttribute('viewBox')===$('numbers').getAttribute('viewBox')")
    page.evaluate("$('smaller').click()")


def check(page, app_id, capture):
    page.evaluate('id=>location.hash=id',app_id)
    page.wait_for_function("id=>state===sessions.get('numbers:'+id)&&!!state?.points",arg=app_id)
    capture('numbers', '#editor')
    result=page.evaluate("""()=>{
      const cells=[...art.querySelectorAll('[data-number]')]
      const missed=[]
      if(!document.querySelectorAll('#numbers .badge').length)throw Error('missing highlight')
      if(document.querySelectorAll('#numbers .badge').length!==art.querySelectorAll('.target').length)throw Error('wrong badges')
      for(let j=0;j<cells.length;j++){
        const i=cells.findIndex(c=>+c.dataset.number===state.selected && c.getAttribute('fill')==='white')
        const {x,y,r}=state.points[i]
        const p=new DOMPoint(x,y).matrixTransform(art.getScreenCTM())
        const hit=document.elementFromPoint(p.x,p.y)
        if(!r||hit!==cells[i])missed.push([i,x,y,r])
        cells[i].dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:p.x,clientY:p.y}))
      }
      const preview=$('sample').querySelectorAll('[fill]')
      const same=[...art.querySelectorAll('[fill]:not(.paper)')].every((el,i)=>{
        const expected=preview[i].getAttribute('fill')
        return el.getAttribute('fill')===expected || (expected==='white'&&el.getAttribute('fill')==='#ffffff')
      })
      return [cells.length,missed,same,$('numbers').childElementCount]
    }""")
    count, missed, same, remaining = result
    if missed or not same or remaining or not count:
        raise AssertionError(f'번호 위치 오류 {missed}, 색 일치 {same}, 남은 표시 {remaining}')
    if not page.evaluate("state.selected===undefined && $('score').textContent==='🏆' && art.firstElementChild.getAttribute('fill')===drawings.get(location.hash.slice(1)).background"):
        raise AssertionError('번호 도안 배경 또는 완성 표시 오류')
    capture('numbers-done', '#art')
    return dict(cells=count, colors=page.evaluate('state.colors.length'))


if __name__ == '__main__':
    run_single('numbers', check, regression)
