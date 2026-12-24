"""Exercise each brush on the cat page, including exported pixels across its outline."""
from pathlib import Path
import shutil
import sys
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    for file, size in [('kids-coloring-mobile.html',(844,390)),('kids-coloring.html',(1280,850))]:
        page = browser.new_page(viewport=dict(zip(('width','height'),size)),has_touch=True,offline=True)
        page.set_default_timeout(4000)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.set_content((root/'dist'/file).read_text())
        assert not errors,errors
        page.evaluate("location.hash='cat'")
        page.wait_for_selector('#art')
        def save():
            with page.expect_download() as dl:
                page.tap('#save')
            with Image.open(dl.value.path()) as image:
                return image.convert('RGB')
        def point(x):
            return page.evaluate('x=>{const p=new DOMPoint(x,235).matrixTransform(art.getScreenCTM());return [p.x,p.y]}',x)
        initial=save()
        for tool in sys.argv[1:] or page.evaluate('Object.keys(extraTools)'):
            assert page.locator('#tools > button:visible').count()==11
            page.tap('#'+tool)
            assert page.evaluate('mode')==tool
            page.tap('#colors .rainbow')
            page.mouse.move(*point(40))
            page.mouse.down()
            page.mouse.move(*point(510),steps=10)
            page.mouse.up()
            diff=ImageChops.difference(initial,save())
            assert diff.crop((100,640,400,770)).getbbox(),tool
            assert not diff.crop((990,670,1060,740)).getbbox(),tool
            page.tap('#undo')
            assert not page.locator('.region').count()
            page.tap('#colors button:first-child')
            page.touchscreen.tap(*point(80))
            assert page.locator('.region').count()
            page.tap('#undo')
            assert not errors,errors
            print(file,tool,'OK',flush=True)
        page.close()
