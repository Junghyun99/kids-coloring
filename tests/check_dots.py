"""Exercise real taps and solve the selected dot puzzles."""
from mode_runner import run_single


def regression(page):
    page.tap('#gallery button:has(svg[data-id="playful-puppy"])')
    page.wait_for_selector('[data-dot="1"]')
    def tap(n):
        box=page.locator(f'[data-dot="{n}"]').bounding_box()
        page.touchscreen.tap(box['x']+box['width']/2,box['y']+box['height']/2)
    tap(2)
    assert page.evaluate('state.dots.count===0')
    tap(1)
    assert page.evaluate('state.dots.count===1')
    page.tap('#undo')
    assert page.evaluate('state.dots.count===0')
    page.tap('#redo')
    total=page.evaluate('state.dots.points.length')
    for n in range(2,total+1):
        tap(n)
    page.wait_for_selector('#tools')
    assert page.evaluate('state.connected && !state.past.length && !$("save").disabled')
    page.tap('#bucket')
    page.locator('#art').tap(position=dict(x=12,y=12))
    assert page.evaluate('state.past.length===1')
    page.tap('#undo')
    page.tap('#switchMode')
    page.wait_for_selector('[data-dot="1"]')
    assert page.evaluate('state.dots.count===0')


def check(page, app_id, capture):
    page.evaluate("id=>location.hash=id",app_id)
    page.wait_for_function("id=>state===sessions.get('dots:'+id)&&!!state?.dots",arg=app_id)
    capture('dots','#editor')
    count=page.evaluate("""()=>{
      const pts=state.dots.points
      if(pts.length<6||pts.length>16)throw Error('점 개수 오류')
      for(let i=0;i<pts.length;i++){
        const {x,y}=pts[i]
        if(pts.slice(i+1).some(p=>Math.hypot(x-p.x,y-p.y)<64))throw Error('번호 겹침')
        const p=new DOMPoint(x,y).matrixTransform(art.getScreenCTM())
        if(document.elementFromPoint(p.x,p.y)!==art)throw Error('터치 불가 '+i)
        art.dispatchEvent(new MouseEvent('click',{clientX:p.x,clientY:p.y}))
        if(state.dots.count!==i+1)throw Error('순서 오류 '+i)
      }
      if($('numbers').querySelectorAll('path').length!==pts.length)throw Error('선 누락')
      return pts.length
    }""")
    page.wait_for_function("state.connected && !$('save').disabled && !$('numbers').childElementCount")
    assert page.evaluate("areas().length>0 && !state.past.length")
    capture('dots-done','#art')
    return dict(cells=count,dots=count)


if __name__=='__main__':
    run_single('dots',check,regression)
