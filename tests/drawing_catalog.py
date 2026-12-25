"""Resolve source keys and runtime IDs consistently for all coloring modes."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'review'


def resolve(keys, configs, entries):
    configs = dict(configs)
    registered = {entry['id']: entry for entry in entries}
    aliases = {}
    for key, cfg in configs.items():
        app_id = cfg.get('id', key)
        for alias in (key, app_id):
            if alias in aliases and aliases[alias] != key:
                raise ValueError(f'Ambiguous drawing key: {alias}')
            aliases[alias] = key
    for app_id, entry in registered.items():
        if app_id not in aliases:
            configs[app_id] = entry
            aliases[app_id] = app_id
        elif configs[aliases[app_id]].get('id', aliases[app_id]) != app_id:
            raise ValueError(f'Drawing ID conflicts with a source key: {app_id}')
    selected = {}
    for name in keys or sorted(configs):
        if name not in aliases:
            raise ValueError(f'Unknown drawing: {name}. Available: {", ".join(sorted(configs))}')
        key = aliases[name]
        cfg = configs[key]
        app_id = cfg.get('id', key)
        if not all(re.fullmatch('[a-z0-9-]+', value) for value in (key, app_id)):
            raise ValueError(f'Invalid drawing key or ID: {key}')
        if app_id not in registered or registered[app_id]['name'] != cfg['name']:
            raise ValueError(f'{key}: source and app differ. Check registration and rebuild.')
        selected[key] = dict(cfg, id=app_id)
    if not selected:
        raise ValueError('Empty drawing catalog')
    return selected


def select_drawings(browser, keys):
    configs = {p.stem:json.loads(p.read_text(encoding='utf-8'))
               for p in (ROOT/'sources').glob('*.json')}
    page = browser.new_page(offline=True)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    try:
        page.set_content((ROOT/'dist/kids-coloring.html').read_text(encoding='utf-8'))
        entries = page.evaluate('[...drawings.values()].map(({id,name})=>({id,name}))')
        if errors:
            raise ValueError('Catalog errors: '+' / '.join(errors))
        return resolve(keys, configs, entries)
    finally:
        page.close()
