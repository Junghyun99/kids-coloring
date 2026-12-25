"""Build and check chosen drawings in all four modes. Run from the repository root."""
import argparse
import base64
from html import escape
import json
import shutil
import subprocess
import sys
from playwright.sync_api import sync_playwright

import check_page
import check_numbers
import check_pixels
import check_dots
from mode_runner import run_mode
from drawing_catalog import OUT, ROOT, select_drawings

NAMES = {'dots':'점 잇기', 'free':'자유 색칠', 'numbers':'번호 색칠', 'pixels':'픽셀 색칠'}
CAPTIONS = {'dots':'점 잇기 · 시작','dots-done':'점 잇기 · 색칠 준비',
            'map':'자유 색칠 · 칸 검사 위치', 'test':'자유 색칠 · 도구 시험',
            'numbers':'번호 색칠 · 시작', 'numbers-done':'번호 색칠 · 완성',
            'pixel-done':'픽셀 색칠 · 완성',
            **{f'pixel-{q}':f'픽셀 색칠 · {q}구역' for q in range(1,5)}}


def free_check(browser, key, config, args):
    page = browser.new_page(viewport={'width':1280,'height':850}, has_touch=True,
                            offline=True, reduced_motion='reduce')
    try:
        result = check_page.run(page,key,config,args)
    except Exception as exc:
        result = dict(key=key,name=config['name'],errors=[str(exc)],regions=[])
    finally:
        page.close()
    rows = result['regions']
    errors = list(result['errors'])
    errors.extend(f"{r['id']}번 칸 · {msg}" for r in rows for msg in r['errors'])
    if not rows and not errors:
        errors.append('검사 가능한 칸 없음')
    images = [key+'-map.png'] if rows else []
    if any(r['point'] for r in rows):
        images.append(key+'-test.png')
    return result,dict(cells=len(rows), errors=errors, images=images,
                       small=[r['id'] for r in rows if r['small']])


def summary(item):
    if "dots" in item:
        return f"점 {item['dots']}개"
    text = f"{item.get('cells',0)}칸"
    if 'colors' in item:
        text += f" · {item['colors']}색"
    if 'quarters' in item:
        text += ' · 구역별 ' + ' / '.join(map(str,item['quarters']))
    if item.get('small'):
        text += ' · 작은 칸 ' + ', '.join(map(str,item['small']))+'번'
    return text


def report(results, radius):
    html = ['''<!doctype html><html lang="ko"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>색칠놀이 · 네 모드 검사</title><style>
body{max-width:1080px;margin:auto;padding:20px;background:#f5f5fa;color:#24263e;font:16px/1.55 system-ui}
section{padding:20px;background:white;border-radius:18px;margin-bottom:24px}
table{border-collapse:collapse;width:100%}th,td{padding:8px;border-bottom:1px solid #e4e4f1;text-align:left}
strong{color:#067253}.bad{color:#be2343;overflow-wrap:anywhere}
div{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,400px),1fr));gap:16px}
figure{margin:0}figcaption{padding:12px 0 4px;font-weight:bold}img{width:100%;display:block}
</style><h1>색칠놀이 · 네 모드 검사</h1>''',
            f'<p>자동 검사 대상 {len(results)}개 · 작은 칸 기준은 내부 반경 {radius:g}px 미만입니다.</p>',
            '<p>자유 색칠은 PC에서 칸별로 검사했습니다. 번호 색칠은 배경을 포함합니다. 픽셀 색칠은 미리 채운 칸을 제외합니다. 그림의 식별성은 아래 이미지로 별도 검토하세요.</p>']
    failed = False
    for key,record in results.items():
        html.append(f"<section><h2>{escape(record['name'])} · {escape(key)}</h2>")
        html.append('<table><tr><th>모드</th><th>환경</th><th>결과</th><th>검사 내용</th></tr>')
        images = []
        for mode, editions in record['modes'].items():
            for device,item in editions.items():
                device_name = 'PC' if device=='pc' else '모바일'
                failed |= bool(item['errors'])
                status = '<strong class="bad">실패</strong>' if item['errors'] else '<strong>통과</strong>'
                html.append(f'<tr><td>{NAMES[mode]}</td><td>{device_name}</td><td>{status}</td><td>{summary(item)}</td></tr>')
                for msg in item['errors']:
                    html.append(f'<tr><td colspan="4" class="bad">{escape(msg)}</td></tr>')
                images.extend(item['images'])
        html.append('</table><div>')
        for name in images:
            label = CAPTIONS[name[len(key)+1:-4]]
            data = base64.b64encode((OUT/name).read_bytes()).decode()
            html.append(f'<figure><figcaption>{label}</figcaption><img loading="lazy" alt="{label}" src="data:image/png;base64,{data}"></figure>')
        html.append('</div></section>')
    html.append('</html>')
    (OUT/'all-modes.html').write_text('\n'.join(html),encoding='utf-8')
    data = dict(passed=not failed, small_radius=radius, results=results)
    (OUT/'all-modes.json').write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf-8')
    print('review/all-modes.html', 'FAIL' if failed else 'PASS',flush=True)
    return int(failed)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('keys', nargs='*',help='source keys or registered IDs, default all')
    parser.add_argument('--radius', type=float,default=10)
    parser.add_argument('--gap', type=float,default=14)
    args = parser.parse_args()
    subprocess.run([sys.executable,'scripts/build.py'],cwd=ROOT,check=True)
    OUT.mkdir(exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
        try:
            drawings = select_drawings(browser,args.keys)
        except ValueError as exc:
            parser.error(str(exc))
        results = {}
        details = []
        for key,config in drawings.items():
            detail, free = free_check(browser,key,config,args)
            details.append(detail)
            results[key] = dict(id=config['id'],name=config['name'],modes={'free':{'pc':free}})
        check_page.report(details,args)
        for mode,module in [('numbers',check_numbers), ('pixels',check_pixels), ('dots',check_dots)]:
            checks = run_mode(browser,drawings,mode,module.check,
                              None if args.keys else module.regression,images=True)
            for key,item in checks.items():
                results[key]['modes'][mode] = item
        browser.close()
    return report(results,args.radius)


if __name__=='__main__':
    raise SystemExit(main())
