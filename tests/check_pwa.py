"""Check installation metadata, controls, offline reload and coloring at a project subpath."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
import shutil
from playwright.sync_api import sync_playwright
from drawing_catalog import ROOT


class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        # Reproduce partial media responses on the public unversioned URL.
        if self.path.endswith('.mp3') and self.headers.get('Sec-Fetch-Dest') == 'empty':
            self.send_response(206)
            self.send_header('Content-Range','bytes 0-0/2')
            self.end_headers()
            self.wfile.write(b'x')
            return
        super().do_GET()

    def log_message(self,*args):
        pass

    def translate_path(self,path):
        if not path.startswith('/kids-coloring/'):
            return str(ROOT/'missing')
        return super().translate_path(path[len('/kids-coloring'):])


def check(url):
    with sync_playwright() as pw:
        browser=pw.chromium.launch_persistent_context("",executable_path=shutil.which("chromium"),viewport={"width":390,"height":844},has_touch=True)
        page=browser.new_page()
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(url)
        page.wait_for_function('!!navigator.serviceWorker.controller',timeout=45000)
        session=page.context.new_cdp_session(page)
        assert not session.send('Page.getAppManifest')['errors']
        issues=session.send('Page.getInstallabilityErrors')['installabilityErrors']
        assert not issues,issues
        assert page.is_visible('#installApp')
        page.evaluate("""()=>{
          const e=new Event('beforeinstallprompt',{cancelable:true})
          e.prompt=()=>window.promptTest=true
          e.userChoice=Promise.resolve({outcome:'dismissed'})
          window.dispatchEvent(e)
        }""")
        page.tap('#installApp')
        assert page.evaluate('window.promptTest')
        page.tap('#installApp')
        assert page.is_visible('#installHelp')
        page.evaluate("window.dispatchEvent(new Event('appinstalled'))")
        assert not page.is_visible('#installApp')
        page.context.set_offline(True)
        assert page.reload().from_service_worker
        assert page.locator('#gallery button').count()>=46
        assert page.evaluate("!drawings.get('playful-puppy').artwork")
        page.tap('#gallery button:has(svg[data-id="playful-puppy"])')
        page.wait_for_selector('#art')
        assert page.evaluate("!!drawings.get('playful-puppy').artwork")
        page.tap('#bucket')
        page.locator('#art').tap(position={'x':20,'y':20})
        assert page.is_enabled('#undo')
        assert page.evaluate("fetch('assets/sounds/bucket.mp3').then(async r=>r.status===200&&(await r.blob()).size>100)")
        assert not errors,errors
        print('Manifest, install controls, offline reload, artwork and audio OK')
        browser.close()


if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),lambda *args:Handler(*args,directory=ROOT)) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        try:
            check(f'http://127.0.0.1:{server.server_port}/kids-coloring/')
        finally:
            server.shutdown()
