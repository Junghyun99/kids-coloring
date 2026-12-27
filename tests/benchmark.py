"""Repeatable Chromium workload. Timings exclude paint, network and disk I/O."""
import json
import re
import shutil
from playwright.sync_api import sync_playwright
from drawing_catalog import ROOT

scripts = re.findall(r'<script[^>]* src="([^"]+)"', (ROOT/'index.html').read_text())
results = dict(initial_scripts=len(scripts), initial_script_bytes=sum((ROOT/s).stat().st_size for s in scripts))
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':844,'height':390}, reduced_motion='reduce')
    page.set_content((ROOT/'dist/kids-coloring-mobile.html').read_text())
    page.evaluate("location.hash='playful-puppy'")
    page.wait_for_selector('#art')
    page.evaluate("""()=>{
      window.medianMs=f=>{
        const a=[]
        for(let i=0;i<31;i++){
          const t=performance.now()
          for(let j=0;j<10;j++)f(i*10+j)
          a.push((performance.now()-t)/10)
        }
        return a.sort((a,b)=>a-b)[15]
      }
    }""")
    results.update(page.evaluate("""()=>{
      const el=art.firstElementChild
      for(let i=0;i<60;i++){
        remember()
        const layer=el.nextElementSibling.matches('.region')?el.nextElementSibling:createRegion(el)
        const d='M10 10'+Array.from({length:250},(_,j)=>'L'+(j+10)+' '+(10+i)).join('')
        layer.querySelector('.drawing').insertAdjacentHTML('beforeend','<path stroke="red" d="'+d+'"/>')
        progressStore.flush()
      }
      const unique=new Set()
      JSON.stringify(state.past,(_,v)=>{if(typeof v==='string')unique.add(v);return v})
      const before=art.innerHTML
      const result={
        unique_history_chars:[...unique].reduce((n,s)=>n+s.length,0),
        snapshot_ms:medianMs(()=>snapshot()),
        save_ms:medianMs(()=>{progressStore.changed();progressStore.flush()})
      }
      for(let i=0;i<60;i++)$('undo').click()
      if(art.querySelector('.region'))throw Error('incomplete undo')
      for(let i=0;i<60;i++)$('redo').click()
      if(art.innerHTML!==before)throw Error('incomplete redo')
      return result
    }"""))
    page.evaluate("setPlayMode('pixel')")
    page.wait_for_function('!!state?.board')
    results['pixel_choice_ms']=page.evaluate("""()=>medianMs(i=>{
      const buttons=[...$('paints').children].filter(b=>!b.disabled)
      buttons[i%buttons.length].click()
    })""")
    browser.close()
print(json.dumps({k:round(v,3) for k,v in results.items()},indent=2))
# Gate on deterministic size budgets, not runner clock speed.
assert results['unique_history_chars'] < 250_000
assert results['initial_script_bytes'] < 200_000
