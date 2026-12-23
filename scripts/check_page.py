"""Check two neighboring paint regions using source PNG coordinates."""
from pathlib import Path
import json
import shutil
import sys
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
key = sys.argv[1]
config = json.loads((root / 'sources' / (key + '.json')).read_text())
drawing_id = config.get('id', key)
review = root / 'review'
review.mkdir(exist_ok=True)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width': 1280, 'height': 850}, has_touch=True)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.set_default_timeout(5000)
    page.set_content((root / 'kids-coloring.html').read_text())
    page.get_by_role('button', name=config['name'], exact=True).click()
    page.wait_for_selector('#art')
    assert page.evaluate('location.hash') == '#' + drawing_id
    count = page.evaluate('areas().length')
    assert count == config['expected'] and count > 1, count

    def point(pair):
        return page.evaluate("""([x,y])=>{
          const group = document.querySelector('#art > g > g')
          const p = new DOMPoint(x,y).matrixTransform(group.getScreenCTM())
          return [p.x,p.y]
        }""", pair)

    def pixel(pair):
        return page.evaluate("""async ([x,y])=>{
          const img = new Image()
          img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(art.outerHTML)
          await img.decode()
          const ctx = document.createElement('canvas').getContext('2d')
          const pt = new DOMPoint(x,y).matrixTransform(art.getScreenCTM().inverse())
          ctx.drawImage(img,-pt.x,-pt.y,700,550)
          return [...ctx.getImageData(0,0,1,1).data].slice(0,3)
        }""", pair)

    first, second = map(point, config['testPoints'])
    white = [255,255,255]
    page.click('#bucket')
    page.touchscreen.tap(*first)
    red = pixel(first)
    assert red != white and pixel(second) == white, 'Pick two separate white areas'
    page.click('#pencil')
    page.click('#colors button:nth-child(8)')
    page.mouse.move(*second)
    page.mouse.down()
    page.mouse.move(*first, steps=16)
    page.mouse.up()
    blue = pixel(second)
    assert blue not in (white, red) and pixel(first) == red, 'Check clipping'
    page.click('#undo')
    assert pixel(second) == white
    page.click('#redo')
    assert pixel(second) == blue
    page.click('#erase')
    page.touchscreen.tap(*second)
    assert pixel(second) == white and pixel(first) == red
    page.click('#undo')
    page.click('#glitter')
    page.touchscreen.tap(*second)
    page.mouse.move(0,0)
    page.locator('#art').screenshot(path=review / (key + '-test.png'))
    with page.expect_download() as dl:
        page.click('#save')
    data = dl.value.path().read_bytes()
    assert data.startswith(b'\x89PNG') and len(data) > 5000
    assert not errors, errors
    print(drawing_id, count, 'regions: bucket, pencil clipping, undo/redo, erase and PNG passed')
    browser.close()
