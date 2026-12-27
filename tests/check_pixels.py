"""Check real gestures and solve all pixel boards with interpolated strokes."""
from PIL import Image
from mode_runner import run_single


def regression(page):
    page.tap('#gallery button:has(svg[data-id="cat"])')
    page.wait_for_function('!!state?.board')
    def point(i):
        return page.evaluate("""i=>{
          const p=new DOMPoint((i%56+.5)*12.5,(Math.floor(i/56)+.5)*12.5).matrixTransform(art.getScreenCTM())
          return [p.x,p.y]
        }""",i)
    assert page.evaluate("state.quarter===0 && art.getAttribute('viewBox')==='0 0 350 275'")
    page.evaluate("$('larger').click()")
    page.evaluate("$('pan').click()")
    page.mouse.move(*point(10*56+12))
    page.mouse.down()
    page.mouse.move(*point(0))
    page.mouse.up()
    assert page.evaluate('centerX+350/3<=350.001 && centerY+275/3<=275.001')
    page.evaluate("$('smaller').click()")
    wrong,correct=page.evaluate("""()=>[false,true].map(match=>
      state.board.tiles.findIndex((v,i)=>i<1232&&i%56<28&&v>=0&&(v===state.selected)===match))""")
    page.touchscreen.tap(*point(wrong))
    assert page.evaluate('state.past.length===0')
    page.touchscreen.tap(*point(correct))
    assert page.evaluate('state.past.length===1')
    page.tap('#undo')
    row=correct//56
    page.mouse.move(*point(row*56+1))
    page.mouse.down()
    page.mouse.move(*point(row*56+30),steps=3)
    page.mouse.up()
    count=page.evaluate('state.marks.filter(Boolean).length')
    assert count>1 and page.evaluate('state.past.length===1 && state.marks.every((m,i)=>!m||(i%56<28&&i<1232&&state.board.tiles[i]===0))')
    page.tap('#undo')
    page.tap('#redo')
    page.tap('#switchMode')
    assert page.evaluate('!guided && !state.past.length')
    page.tap('#switchMode')
    page.wait_for_function('!!state?.board')
    assert page.evaluate('state.marks.filter(Boolean).length')==count
    page.tap('#clearAll')
    page.tap('#confirmClear')
    page.wait_for_function('!state.marks.some(Boolean)')
    with page.expect_download() as dl:
        page.tap('#save')
    with Image.open(dl.value.path()) as img:
        assert img.size==(2100,1650)
        assert img.convert('RGB').getpixel((0,0))==(255,237,201)


def check(page, app_id, capture):
    page.evaluate('id=>location.hash=id',app_id)
    page.wait_for_function("id=>state===sessions.get('pixel:'+id)&&!!state?.board",arg=app_id)
    stats = page.evaluate("""()=>{
      const {tiles,colors,cols,rows,side,total}=state.board
      const quarters=[0,0,0,0]
      tiles.forEach((v,i)=>{
        if(v>=0)quarters[Number(i%56>=28)+2*Number(i>=1232)]++
      })
      return {cols,rows,cells:total,colors:colors.length,quarters}
    }""")
    if ((stats['cols'],stats['rows']) != (56,44) or not 1 <= stats['colors'] <= 12
            or not stats['cells'] or sum(stats['quarters'])!=stats['cells']):
        raise AssertionError(f'픽셀 격자 또는 색상 오류 {stats}')
    if app_id=='dino' and stats['cells']!=943:
        raise AssertionError('공룡 전용 도안 불일치')
    for q,count in enumerate(stats['quarters']):
        if not count:
            continue
        capture(f'pixel-{q+1}', '#editor')
        passed=page.evaluate("""q=>{
          const {side}=state.board
          const section=i=>Number(i%56>=28)+2*Number(i>=1232)
          if(state.quarter!==q||zoomScale!==2)return false
          const x0=q%2*28,y0=Math.floor(q/2)*22
          if(art.getAttribute('viewBox')!==[x0*side,y0*side,350,275].join(' '))return false
          const matrix=art.getScreenCTM()
          for(const b of $('paints').children){
           if(state.quarter!==q)break
           if(b.disabled)continue
           b.click()
           for(let y=y0;y<y0+22&&state.quarter===q;y++){
            let pixelStarted=false
            for(const x of [x0,x0+27,x0]){
             const p=new DOMPoint((x+.5)*side,(y+.5)*side).matrixTransform(matrix)
             const type=x===x0&&!pixelStarted?'pointerdown':'pointermove'
             pixelStarted=true
             art.dispatchEvent(new PointerEvent(type,{pointerId:9,clientX:p.x,clientY:p.y}))
            }
            pixelArt.end()
           }
          }
          if(state.quarter===q||state.marks.some((m,i)=>m&&section(i)>q))return false
          const next=state.quarter
          $('undo').click()
          if(state.quarter!==q)return false
          $('redo').click()
          if(state.quarter!==next)return false
          return true
        }""",q)
        if not passed:
            raise AssertionError(f'{q+1}구역 확대, 경계, 전환 또는 되돌리기 오류')
    complete=page.evaluate("""()=>{
      return zoomScale===1 && state.quarter===-1 &&
        state.marks.filter(Boolean).length===state.board.total && !$('numbers').childElementCount &&
        $('score').textContent==='🏆' && art.innerHTML===$('sample').firstElementChild.innerHTML
    }""")
    if not complete:
        raise AssertionError('픽셀 완성본, 전체 보기 또는 미리보기 불일치')
    capture('pixel-done', '#art')
    return stats


if __name__ == '__main__':
    run_single('pixels', check, regression)
