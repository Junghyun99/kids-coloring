"""Verify offline audio playback, visual feedback, mute and reduced motion."""
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    for file, size in [('kids-coloring-mobile.html',(844,390)),('kids-coloring.html',(1280,850))]:
        page = browser.new_page(viewport=dict(zip(('width','height'),size)),has_touch=True,offline=True)
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.set_default_timeout(5000)
        page.set_content("""<script>
        const played=[],shapes=[]
        const original=HTMLMediaElement.prototype.play
        HTMLMediaElement.prototype.play=function(){
          return original.call(this).then(()=>played.push(this.src))
        }
        new MutationObserver(entries=>{
          for(const entry of entries)if(entry.target.id==='flecks')
            for(const node of entry.addedNodes)shapes.push(node.textContent)
        }).observe(document,{subtree:true,childList:true})
        </script>"""+(root/'dist'/file).read_text())
        page.evaluate("location.hash='cat'")
        page.wait_for_selector('#art')
        def tap():
            page.locator('#art').tap(position={'x':15,'y':15})
        for n,tool in enumerate(page.evaluate('Object.keys(choices)'),1):
            page.tap('#'+tool)
            tap()
            page.wait_for_function('n=>played.length===n',arg=n)
            assert not errors,errors
        assert page.evaluate('new Set(played).size===11 && played.every(src=>src.startsWith("data:audio/"))')
        assert page.evaluate('new Set(shapes).size===11')
        page.tap('#sound')
        page.emulate_media(reduced_motion='reduce')
        page.evaluate('shapes.length=0')
        page.tap('#pencil')
        tap()
        page.wait_for_timeout(700)
        assert page.evaluate('played.length===11 && !shapes.length && !$("flecks").childElementCount')
        print(file,'11 sounds, 11 visual effects, mute and reduced motion OK',flush=True)
        page.close()
