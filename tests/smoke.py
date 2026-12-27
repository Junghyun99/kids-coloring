"""Offline source and standalone regression checks."""
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    for name, size in [('index.html',(1280,850)), ('kids-coloring.html',(1280,850)),
                       ('kids-coloring-mobile.html',(844,390))]:
        file = root/name if name == 'index.html' else root/'dist'/name
        page = browser.new_page(viewport=dict(zip(('width','height'),size)), offline=True, has_touch=True)
        errors = []
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.set_default_timeout(3500)
        html = file.read_text()
        if name == 'index.html':
            import re, sys
            sys.path.insert(0,str(root/'scripts'))
            from catalog import register
            html=register(html, offline=True)
            html = re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>'+(root/m[1]).read_text()+'</script>',html)
            html = re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>'+(root/m[1]).read_text()+'</style>',html)
        page.set_content(html)
        assert not errors, errors
        count = page.locator('#gallery button').count()
        assert count >= 46
        assert page.locator("#gallery button[aria-label]").count() == count
        assert page.locator("#themes button[aria-label] svg").count() >= 5
        page.wait_for_selector('#gallery button:first-child svg g',state='attached')
        assert page.locator('#gallery svg > g').count() < count
        page.locator('#gallery button').last.scroll_into_view_if_needed()
        page.wait_for_selector('#gallery button:last-child svg g',state='attached')
        page.get_by_role('button',name='과일',exact=True).click()
        assert 10 <= page.locator('#gallery button:visible').count() < count
        page.wait_for_selector('#gallery button:not([hidden]) svg path')
        page.locator('#themes button').first.click()
        page.locator('#gallery button').first.click()
        page.wait_for_selector('#art')
        assert page.locator('#tools > button[aria-label] > svg:visible').count() == 11
        for tool in ('bucket','pencil','glitter','erase','sticker'):
            page.tap('#'+tool)
            if tool in ('bucket','pencil','glitter'):
                page.tap('.rainbow')
            before = page.evaluate('state.past.length')
            page.locator('#art').tap(position={'x':15,'y':15})
            assert page.evaluate('state.past.length') == before+1, tool
        page.tap('#undo')
        assert not page.locator('.stamp').count()
        page.tap('#redo')
        assert page.locator('.stamp').count()
        page.evaluate("$('larger').click()")
        page.evaluate("$('pan').click()")
        assert page.evaluate('zoomScale===1.5 && moving')
        page.tap('#back')
        page.wait_for_selector('#gallery')
        page.locator('#gallery button').first.click()
        page.wait_for_selector('#art')
        assert page.evaluate('zoomScale===1 && !moving && !!art.querySelector(".stamp")')
        assert not errors, errors
        print(name,count,'OK',flush=True)
        page.close()
