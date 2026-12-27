"""Check the shared background on every drawing, plus touch gestures and export."""
from pathlib import Path
import shutil
from PIL import Image
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    for file, width, height in [('kids-coloring.html',1280,850),('kids-coloring-mobile.html',390,844)]:
        page = browser.new_page(viewport=dict(width=width,height=height),has_touch=True,offline=True)
        page.set_content((root/'dist'/file).read_text())
        page.set_default_timeout(4000)
        ids = page.evaluate('[...drawings.keys()]')
        assert ids
        page.click('#gallery button:first-child')
        page.wait_for_selector('#art')
        page.tap('#bucket')
        for key in ids:
            page.evaluate('key=>location.hash=key',key)
            page.wait_for_function('key=>state===sessions.get(key) && !!state',arg=key)
            assert page.evaluate("""()=>{
              const bg=art.querySelector(':scope > .paper')
              const p=new DOMPoint(18,18).matrixTransform(art.getScreenCTM())
              if(document.elementFromPoint(p.x,p.y)!==bg)return false
              const picture=bg.nextElementSibling.outerHTML
              bg.dispatchEvent(new MouseEvent('click',{bubbles:true}))
              const ok=bg.getAttribute('fill')===color && picture===bg.nextElementSibling.outerHTML
              $('undo').click()
              return ok && art.firstElementChild.getAttribute('fill')==='white'
            }"""),key
        page.evaluate("location.hash='cat'")
        page.wait_for_function("state===sessions.get('cat')")
        def point(x,y):
            return page.evaluate('([x,y])=>{const p=new DOMPoint(x,y).matrixTransform(art.getScreenCTM());return [p.x,p.y]}',[x,y])
        def saved(x,y):
            with page.expect_download() as dl:
                page.tap('#save')
            with Image.open(dl.value.path()) as image:
                return image.convert('RGB').getpixel((3*x,3*y))
        page.touchscreen.tap(*point(345,235))
        page.tap('#colors button:nth-child(8)')
        page.touchscreen.tap(*point(40,235))
        assert saved(40,235)==(72,116,239)
        page.tap('#pencil')
        page.tap('#colors button:nth-child(5)')
        page.mouse.move(*point(40,235))
        page.mouse.down()
        page.mouse.move(*point(640,235),steps=8)
        page.mouse.up()
        assert saved(345,235)==(255,82,89)
        assert saved(100,235)==(49,191,120)
        page.tap('#erase')
        page.touchscreen.tap(*point(100,235))
        assert saved(100,235)==(255,255,255)
        page.tap('#glitter')
        page.touchscreen.tap(*point(100,235))
        assert saved(100,235)!=(255,255,255)
        prior = page.evaluate('art.innerHTML')
        page.tap('#clearAll')
        page.tap('#confirmClear')
        assert saved(40,235)==(255,255,255)
        page.tap('#undo')
        assert page.evaluate('art.innerHTML')==prior
        assert saved(40,235)==(49,191,120)
        print(file,len(ids),'passed',flush=True)
        page.close()
