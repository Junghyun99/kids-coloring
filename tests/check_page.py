"""Exercise every paintable SVG element in the offline app with Chromium."""
import argparse
import base64
import html
import io
import json
import shutil
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'review'
W, H = 700, 550

# Color-code a detached copy so overlaps, transforms and protected artwork
# are resolved by the same SVG renderer as the actual coloring page.
RENDER = """async labels => {
  const svg = art.cloneNode(true)
  svg.setAttribute('width',700)
  svg.setAttribute('height',550)
  if(labels === 'outline'){
    // Preserve duplicate outline antialiasing when isolating the pencil layer.
    svg.querySelectorAll('.drawing').forEach(layer=>layer.replaceChildren())
  } else if(labels){
    const originals = [...art.querySelectorAll('[fill]')]
    const targets = areas()
    svg.querySelectorAll('[fill]').forEach((el,i)=>{
      const n = targets.indexOf(originals[i])+1
      if(labels === true && n) el.setAttribute('fill','rgb(0,'+(n>>8)+','+(n&255)+')')
      if(n === labels) el.setAttribute('fill','#ff5259')
    })
  }
  const image = new Image()
  image.src = 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.outerHTML)
  await image.decode()
  const c = document.createElement('canvas')
  c.width=700; c.height=550
  const ctx = c.getContext('2d')
  ctx.fillStyle='white'; ctx.fillRect(0,0,700,550)
  ctx.drawImage(image,0,0)
  return c.toDataURL().split(',')[1]
}"""


def render(page, labels=False):
    data = base64.b64decode(page.evaluate(RENDER, labels))
    return np.array(Image.open(io.BytesIO(data)).convert('RGB'), dtype=np.int16)


def analyze(rgb, count, radius, gap):
    ids = rgb[:, :, 1].astype(int)*256 + rgb[:, :, 2]
    ids[(rgb[:, :, 0] != 0) | (ids > count)] = 0
    # Expand nearest labels only halfway across the configured outline width.
    distances, nearest = ndi.distance_transform_edt(ids == 0, return_indices=True)
    expanded = ids[tuple(nearest)]
    expanded[distances > gap/2 + 1] = 0
    adjacent = {i: set() for i in range(1, count+1)}
    for grid in (expanded, expanded.T):
        a, b = grid[:-1], grid[1:]
        different = (a != b) & (a != 0) & (b != 0)
        for i, j in zip(a[different].tolist(), b[different].tolist()):
            adjacent[i].add(j)
            adjacent[j].add(i)
    rows = []
    for i, box in enumerate(ndi.find_objects(ids, max_label=count), 1):
        row = dict(id=i, neighbors=sorted(adjacent[i]), errors=[], leaks=0,
                   pixels=0, radius=0, small=False, point=None)
        rows.append(row)
        if box is None:
            row['errors'].append('보이는 영역 없음')
            continue
        mask = ids[box] == i
        depth = ndi.distance_transform_edt(np.pad(mask, 1))[1:-1, 1:-1]
        y, x = np.unravel_index(depth.argmax(), depth.shape)
        row.update(point=[int(x+box[1].start), int(y+box[0].start)],
                   radius=round(float(depth.max()), 1), pixels=int(mask.sum()),
                   small=bool(depth.max() < radius))
    return ids, rows


def check_pixels(before, after, mask, row, tool):
    changed = np.max(np.abs(after-before), axis=2) > 24
    # Permit one antialiased edge pixel, but never ignore entire neighboring cells.
    leaks = changed & ~ndi.maximum_filter(mask, size=3)
    if leaks.any():
        row['leaks'] += int(leaks.sum())
        y, x = np.argwhere(leaks)[0]
        row['errors'].append(f'{tool} 경계 침범 ({x}, {y})')
    x, y = row['point']
    if not changed[y, x]:
        row['errors'].append(tool+' 중심 미채색')
    return leaks


def run(page, key, config, args):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(5000)
    page.set_content((ROOT / 'dist/kids-coloring.html').read_text())
    page.get_by_role('button', name=config['name'], exact=True).click()
    page.wait_for_selector('#art')
    if page.evaluate('location.hash') != '#' + config.get('id', key):
        raise ValueError('잘못된 그림 주소')
    count = page.evaluate('areas().length')
    if not count or count != config.get('expected', count):
        errors.append(f"칸 수 {count}, 예상 {config.get('expected')}")
    original = page.evaluate('art.innerHTML')
    before = render(page)
    ids, rows = analyze(render(page, True), count, args.radius, args.gap)
    matrix = page.evaluate('()=>{const m=art.getScreenCTM();return [m.a,m.d,m.e,m.f]}')
    sx, sy, dx, dy = matrix
    def screen(pt):
        return dx+(pt[0]+.5)*sx, dy+(pt[1]+.5)*sy

    def click(name):
        page.evaluate('id=>document.getElementById(id).click()', name)

    overlay = np.zeros_like(ids, dtype=bool)
    print(key, count, 'regions', flush=True)
    for row in rows:
        if row['point'] is None:
            continue
        # A one-color reference captures even subpixel tips of narrow regions.
        reference = render(page, row['id'])
        mask = np.max(np.abs(reference-before), axis=2) > 4
        start = screen(row['point'])
        click('bucket')
        page.touchscreen.tap(*start)
        actual = render(page)
        overlay |= check_pixels(before, actual, mask, row, '물통')
        if not np.array_equal(actual, reference):
            row['errors'].append('물통 기준 이미지 불일치')
        click('undo')
        if not page.evaluate('markup=>art.innerHTML === markup', original) and not np.array_equal(before, render(page)):
            row['errors'].append('물통 되돌리기 실패')
            page.evaluate('initial=>{art.innerHTML=initial}', page.evaluate('state.html'))
        click('pencil')
        page.mouse.move(*start)
        page.mouse.down()
        destinations = [rows[n-1]['point'] for n in row['neighbors']]
        if not destinations:
            destinations = [[1, 1], [W-2, H-2]]
        for pt in destinations:
            page.mouse.move(*screen(pt))
            page.mouse.move(*start)
        page.mouse.up()
        outline = render(page, 'outline')
        overlay |= check_pixels(outline, render(page), mask, row, '색연필')
        click('undo')
        if not page.evaluate('markup=>art.innerHTML === markup', original) and not np.array_equal(before, render(page)):
            row['errors'].append('색연필 되돌리기 실패')
            page.evaluate('art.innerHTML=state.html')

    # One representative end-to-end history, eraser, glitter and export check.
    if any(r['point'] for r in rows):
        sample = max(rows, key=lambda r:r['radius'])
        pos = screen(sample['point'])
        click('pencil')
        page.mouse.click(*pos)
        painted = render(page)
        click('undo')
        if not page.evaluate('markup=>art.innerHTML === markup', original) and not np.array_equal(before, render(page)):
            errors.append('되돌리기 실패')
        click('redo')
        if not np.array_equal(painted, render(page)):
            errors.append('다시하기 실패')
        click('erase')
        page.touchscreen.tap(*pos)
        x, y = sample['point']
        if not np.all(render(page)[y,x] == 255):
            errors.append('지우개 실패')
        click('glitter')
        page.touchscreen.tap(*pos)
        page.mouse.move(0,0)
        page.locator('#art').screenshot(path=OUT / (key+'-test.png'))
        with page.expect_download() as dl:
            page.click('#save')
        with Image.open(dl.value.path()) as png:
            png.load()
            if png.format != 'PNG' or png.size != (2100,1650):
                errors.append('PNG 형식 또는 해상도 오류')
            if png.convert('RGB').getpixel((3*x+1,3*y+1)) == (255,255,255):
                errors.append('반짝이 저장 실패')

    before[overlay] = [255,0,100]
    image = Image.fromarray(before.astype('uint8'))
    draw = ImageDraw.Draw(image)
    for r in rows:
        if r['errors']:
            print(key, r['id'], r['errors'], flush=True)
        if r['point'] is None:
            continue
        x,y = r['point']
        color = '#ce1640' if r['errors'] else '#b95a00' if r['small'] else '#087962'
        draw.ellipse((x-10,y-10,x+10,y+10),fill=color,outline='white')
        draw.text((x,y),str(r['id']),fill='white',anchor='mm')
    image.save(OUT / (key+'-map.png'))
    return dict(key=key, name=config['name'], errors=errors, regions=rows)


def report(results, args):
    content = ['''<!doctype html><html lang="ko"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>색칠 도안 검사</title><style>
body{max-width:850px;margin:auto;padding:20px;font:16px system-ui;color:#23324b}
img{width:100%}table{width:100%;border-collapse:collapse;text-align:left}
th,td{padding:7px;border-bottom:1px solid #ddd}strong{color:#ce1640}
small{color:#a64f00}h2{margin-top:3em}</style><h1>색칠 도안 검사</h1>''',
    f'<p>초록은 통과, 주황은 내부 반경 {args.radius:g}px 미만, 빨강은 실패입니다. 경계를 넘은 픽셀은 분홍색입니다.</p>']
    for result in results:
        key, rows = result['key'], result['regions']
        failed = sum(bool(r['errors']) for r in rows)
        small = sum(r['small'] for r in rows)
        summary = f"{len(rows)}칸 · 실패 {failed} · 작은 칸 {small} · 도안 오류 {len(result['errors'])}"
        print(key, summary, result['errors'], flush=True)
        content.append(f"<h2>{html.escape(result['name'])}</h2><p>{summary}</p>")
        for error in result['errors']:
            content.append('<strong>'+html.escape(error)+'</strong>')
        if not rows:
            continue
        encoded = base64.b64encode((OUT / (key+'-map.png')).read_bytes()).decode()
        content.append(f'<img alt="검사 위치" src="data:image/png;base64,{encoded}">')
        content.append('<table><tr><th>칸</th><th>내부 반경</th><th>이웃 칸</th><th>침범 픽셀</th><th>결과</th></tr>')
        for r in rows:
            status = '<small>작은 칸</small>' if r['small'] else '통과'
            if r['errors']:
                status = '<strong>'+html.escape(', '.join(r['errors']))+'</strong>'
            neighbors = ', '.join(map(str,r['neighbors'])) or '—'
            content.append(f"<tr><td>{r['id']}</td><td>{r['radius']}px</td><td>{neighbors}</td><td>{r['leaks']}</td><td>{status}</td></tr>")
        content.append('</table>')
    (OUT/'report.html').write_text('\n'.join(content)+'</html>', encoding='utf-8')
    (OUT/'report.json').write_text(json.dumps(dict(settings=vars(args), results=results),
                                              ensure_ascii=False, indent=2), encoding='utf-8')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('keys', nargs='*', help='source keys or built-in drawing IDs, default all')
    parser.add_argument('--radius', type=float, default=10)
    parser.add_argument('--gap', type=float, default=14)
    args = parser.parse_args()
    OUT.mkdir(exist_ok=True)
    configs = {f.stem:json.loads(f.read_text(encoding='utf-8')) for f in (ROOT/'sources').glob('*.json')}
    results = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
        catalog = browser.new_page()
        catalog.set_content((ROOT / 'dist/kids-coloring.html').read_text())
        entries = catalog.evaluate('[...drawings.values()].map(({id,name})=>({id,name}))')
        catalog.close()
        known = {cfg.get('id', key) for key,cfg in configs.items()}
        for entry in entries:
            if entry['id'] not in known:
                configs.setdefault(entry['id'],entry)
        keys = args.keys or sorted(configs)
        if not keys or set(keys)-configs.keys():
            parser.error('Available drawings: '+', '.join(configs))
        for key in keys:
            page = browser.new_page(viewport={'width':1280,'height':850},has_touch=True)
            try:
                results.append(run(page, key, configs[key], args))
            except Exception as exc:
                results.append(dict(key=key,name=key,errors=[str(exc)],regions=[]))
            finally:
                page.close()
        browser.close()
    report(results, args)
    return int(any(d['errors'] or any(r['errors'] for r in d['regions']) for d in results))


if __name__ == '__main__':
    raise SystemExit(main())
