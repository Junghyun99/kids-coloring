"""Shared offline browser runner for assisted coloring modes."""
import argparse
import traceback
import shutil
from playwright.sync_api import sync_playwright
from drawing_catalog import ROOT, OUT, select_drawings

EDITIONS = {'mobile': ('kids-coloring-mobile.html',844,390), 'pc': ('kids-coloring.html',1280,850)}
BUTTONS = {'dots':'#dotMode', 'numbers':'#numberMode', 'pixels':'#pixelMode'}


def run_mode(browser, drawings, mode, check, regression=None, images=False):
    results = {}
    for device,(file,width,height) in EDITIONS.items():
        page = browser.new_page(viewport=dict(width=width,height=height), has_touch=True,
                                offline=True, reduced_motion='reduce')
        errors = []
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.set_default_timeout(12000)
        try:
            page.set_content((ROOT/'dist'/file).read_text(encoding='utf-8'))
            page.tap(BUTTONS[mode])
            page.evaluate("$('sound').click()")
            if regression:
                regression(page)
            if errors:
                raise RuntimeError(' / '.join(errors))
            for key, config in drawings.items():
                item = {'errors':[], 'images':[]}
                results.setdefault(key,{})[device] = item

                def capture(name, selector):
                    if images and device=='mobile':
                        path = OUT/f'{key}-{name}.png'
                        page.locator(selector).screenshot(path=path, animations='disabled')
                        item['images'].append(path.name)

                try:
                    item.update(check(page, config['id'], capture))
                except Exception as exc:
                    item['errors'].append(f'{type(exc).__name__} {exc}')
                item['errors'].extend(errors)
                errors.clear()
                if item['errors']:
                    print(mode,device,key,item['errors'],flush=True)
        except Exception as exc:
            traceback.print_exc()
            for key in drawings:
                results.setdefault(key,{}).setdefault(device,{
                    'images':[], 'errors':[f'{type(exc).__name__} {exc}']})
        finally:
            page.close()
        ok = sum(not results[k][device]['errors'] for k in drawings)
        print(mode,device,f'{ok}/{len(drawings)}',flush=True)
    return results


def run_single(mode, check, regression):
    parser=argparse.ArgumentParser()
    parser.add_argument('keys',nargs='*',help='source keys or app IDs, default all')
    args=parser.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which('chromium'))
        try:
            drawings=select_drawings(browser,args.keys)
        except ValueError as exc:
            parser.error(str(exc))
        results=run_mode(browser,drawings,mode,check,regression if not args.keys else None)
        for key,editions in results.items():
            for device,item in editions.items():
                print(key,device,item.get('cells','—'),item['errors'] or 'OK')
        if any(item['errors'] for editions in results.values() for item in editions.values()):
            raise SystemExit(1)
