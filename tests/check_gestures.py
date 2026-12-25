"""Chromium multi-touch, wheel and zoom control regression checks."""
import shutil
from playwright.sync_api import sync_playwright
from drawing_catalog import ROOT


def exercise(page, mode):
    if mode != 'pencil':
        page.tap('#'+mode)
    page.tap('#gallery button:has(svg[data-id="cat"])')
    page.wait_for_selector('#art')
    if mode == 'pencil':
        page.tap('#pencil')
        page.locator('#art').tap(position={'x':12,'y':12})
        page.tap('#undo')
    assert page.locator('#zoom button:visible').count() == 1
    cdp = page.context.new_cdp_session(page)

    def send(kind, *points):
        cdp.send('Input.dispatchTouchEvent', dict(type='touch'+kind,
            touchPoints=[dict(x=x,y=y,id=i+1) for i,(x,y) in enumerate(points)]))
        if kind=="Move": page.wait_for_timeout(60)

    def history():
        return page.evaluate('[snapshot(),state.past,state.future,state.selected]')

    before = history()
    box = page.locator('#art').bounding_box()
    x = round(box['x']+.44*box['width'])
    y = round(box['y']+.46*box['height'])
    def pair(d,shift=0):
        return [(x-d+shift,y),(x+d+shift,y)]

    start = page.evaluate('zoomScale')
    anchor = page.evaluate('([x,y])=>artPoint(x,y).x',[x,y])
    if mode == 'pixelMode':
        first = page.evaluate("""()=>{
          const i=state.board.tiles.findIndex((v,i)=>i<1232&&i%56<28&&v===state.selected)
          const p=new DOMPoint((i%56+.5)*12.5,(Math.floor(i/56)+.5)*12.5).matrixTransform(art.getScreenCTM())
          return [p.x,p.y]
        }""")
        send('Start',first)
        assert page.evaluate('state.past.length===1')
        send('Start',first,(x+40,y))
        send('End')
        assert before == history()
    send('Start',pair(36)[0])
    send('Start',*pair(36))
    send('Move',*pair(72))
    assert abs(page.evaluate('zoomScale')-start*2)<.03
    send('Move',*pair(72,20))
    assert abs(page.evaluate('([x,y])=>artPoint(x,y).x',[x+20,y])-anchor)<2
    assert page.evaluate("art.getAttribute('viewBox')===$('numbers').getAttribute('viewBox')")
    send('Move',*pair(54,20))
    assert abs(page.evaluate('zoomScale')-start*1.5)<.03
    send('End',pair(54,20)[0])
    send('Move',(x,y))
    send('End')
    assert history()==before
    for _ in range(2):
        send('Start',*pair(30))
        send('End')
    assert page.evaluate('zoomScale')==start
    assert history()==before
    if mode=='pencil':
        page.touchscreen.tap(x,y)
        assert page.evaluate('state.past.length===1')
    print(mode,'OK',flush=True)


with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'))
    errors=[]
    for mode in ['pencil','numberMode','pixelMode','desktop']:
        desktop=mode=='desktop'
        page=browser.new_page(has_touch=not desktop,offline=True,is_mobile=not desktop,
            viewport=dict(width=1280,height=850) if desktop else dict(width=844,height=390))
        page.on('pageerror',lambda exc:errors.append(str(exc)))
        page.set_default_timeout(5000)
        name='kids-coloring.html' if desktop else 'kids-coloring-mobile.html'
        page.set_content((ROOT/'dist'/name).read_text())
        if desktop:
            page.click('#gallery button:first-child')
            page.click('#larger')
            page.click('#pan')
            assert page.evaluate('moving && zoomScale===1.5')
            page.click('#fitView')
            page.locator('#art').hover()
            page.mouse.wheel(0,-800)
            page.wait_for_function('zoomScale===3 && !moving')
            page.click('#smaller')
            assert page.evaluate('zoomScale===2')
            print('desktop OK')
        else:
            exercise(page,mode)
        assert not errors,errors
        page.close()
    browser.close()
