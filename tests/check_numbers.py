"""Hit every guide label, compare finished fills and verify independent mode histories."""
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    for file, size in [('kids-coloring-mobile.html',(844,390)),('kids-coloring.html',(1280,850))]:
        page = browser.new_page(viewport=dict(zip(('width','height'),size)),has_touch=True,
                                offline=True,reduced_motion='reduce')
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_default_timeout(5000)
        page.set_content((root/'dist'/file).read_text())
        page.tap('#numberMode')
        page.tap('#gallery button:first-child')
        page.wait_for_selector('#numbers text')
        page.tap('#sound')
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
        assert page.evaluate("$('progress').value===0")
        page.tap('#switchMode')
        assert page.evaluate('art.innerHTML')==free
        page.tap('#switchMode')
        assert page.locator('#paints button').first.is_visible()
        page.tap('#larger')
        assert page.evaluate("art.getAttribute('viewBox')===$('numbers').getAttribute('viewBox')")
        page.tap('#smaller')
        ids=page.evaluate('[...drawings.keys()]')
        total=0
        for key in ids:
            page.evaluate('key=>location.hash=key',key)
            page.wait_for_function("key=>state===sessions.get('numbers:'+key)&&!!state?.points",arg=key)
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
            total+=result[0]
            assert not result[1] and result[2] and not result[3],(key,result)
        assert not errors,errors
        print(file,len(ids),total,'completed',flush=True)
        page.close()
