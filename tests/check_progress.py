"""Exercise offline IndexedDB persistence at the same subpath as Pages."""
from check_pwa import Handler, ThreadingHTTPServer, Thread, ROOT, sync_playwright, shutil

def check(url):
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which('chromium'))
        ctx=browser.new_context(has_touch=True,viewport={'width':844,'height':390})
        page=ctx.new_page()
        page.set_default_timeout(6500)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(url)
        page.wait_for_function('!!navigator.serviceWorker.controller')
        ctx.set_offline(True)
        card='#gallery button:has(svg[data-id="cat"])'
        def open_cat():
            page.tap(card)
            page.wait_for_selector('#art')
        def home(badge='started'):
            page.tap('#back')
            page.wait_for_selector(card)
            assert page.get_attribute(card,'data-work')==badge,errors
        def reload():
            assert page.reload().from_service_worker
            page.wait_for_selector('#art')
            assert not page.is_visible('#storageWarning')
        open_cat()
        for tool in ['bucket','crayon','pencil','sticker']:
            page.tap('#'+tool)
            page.locator('#art').tap(position=dict(x=30,y=25))
        painted=page.evaluate('art.innerHTML')
        home()
        assert page.locator(card+' .stamp').count()==1
        open_cat()
        reload()
        assert page.evaluate('art.innerHTML')==painted
        page.tap('#undo')
        assert not page.locator('#art .stamp').count()
        page.tap('#redo')
        assert page.evaluate('art.innerHTML')==painted
        page.tap('#clearAll')
        page.tap('#clearDialog button:first-child')
        assert page.evaluate('art.innerHTML')==painted
        home()
        print('Free OK',flush=True)
        page.tap('#numberMode')
        assert not page.get_attribute(card,'data-work')
        open_cat()
        page.wait_for_selector('#numbers .badge')
        page.evaluate("art.querySelector('.target').dispatchEvent(new MouseEvent('click',{bubbles:true}))")
        reload()
        page.wait_for_function('state?.points && $("progress").value===1')
        home()
        open_cat()
        page.evaluate("""()=>{while(state.selected)art.querySelector('.target').dispatchEvent(new MouseEvent('click',{bubbles:true}))}""")
        reload()
        page.wait_for_function("$('score').textContent==='🏆'")
        home('done')
        print('Numbers OK',flush=True)
        page.tap('#pixelMode')
        open_cat()
        page.wait_for_function('state?.board')
        page.evaluate("""()=>{
          const i=state.board.tiles.findIndex((v,i)=>i<1232&&i%56<28&&v===state.selected)
          const p=new DOMPoint((i%56+.5)*12.5,(Math.floor(i/56)+.5)*12.5).matrixTransform(art.getScreenCTM())
          art.dispatchEvent(new PointerEvent('pointerdown',{clientX:p.x,clientY:p.y}))
          pixelArt.end()
        }""")
        marks=page.evaluate('Array.from(state.marks)')
        assert sum(marks)
        reload()
        page.wait_for_function('state?.board')
        assert marks==page.evaluate('Array.from(state.marks)')
        home()
        print('Pixel OK',flush=True)
        page.tap('#dotMode')
        open_cat()
        page.wait_for_selector('[data-dot="1"]')
        def connect():
            page.evaluate("""()=>{
              const p=state.dots.points[state.dots.count]
              const t=new DOMPoint(p.x,p.y).matrixTransform(art.getScreenCTM())
              art.dispatchEvent(new MouseEvent('click',{clientX:t.x,clientY:t.y}))
            }""")
        connect()
        connect()
        reload()
        page.wait_for_function('state?.dots?.count===2')
        home()
        assert page.locator(card+' [data-dot]').count()>5
        open_cat()
        for _ in range(page.evaluate('state.dots.points.length-2')):
            connect()
        page.wait_for_selector('#tools')
        reload()
        assert page.evaluate('state.connected')
        home()
        page.tap('#freeMode')
        open_cat()
        assert page.evaluate('art.innerHTML')==painted
        page.tap('#clearAll')
        page.tap('#confirmClear')
        page.wait_for_function("!art.querySelector('.stamp')")
        home(None)
        assert not errors,errors
        print('Dots, independent modes and clear OK')
        browser.close()

with ThreadingHTTPServer(('127.0.0.1',0),lambda *args:Handler(*args,directory=ROOT)) as server:
    Thread(target=server.serve_forever,daemon=True).start()
    try:
        check(f'http://127.0.0.1:{server.server_port}/kids-coloring/')
    finally:
        server.shutdown()
