"""Bundle local styles and scripts into a single offline HTML file."""
from pathlib import Path
import re
import base64
import json
from catalog import register

root = Path(__file__).resolve().parents[1]


def inline(match):
    tag = 'style' if match[1] else 'script'
    content = (root / (match[1] or match[2])).read_text(encoding='utf-8')
    if match[2] == 'src/effects/sound.js':
        clips = {f.stem: 'data:audio/mpeg;base64,' + base64.b64encode(f.read_bytes()).decode()
                 for f in sorted((root/'assets/sounds').glob('*.mp3'))}
        content = content.replace('const embeddedClips={}', 'const embeddedClips='+json.dumps(clips))
    return f'<{tag}>{content}</{tag}>'


dist = root / 'dist'
dist.mkdir(exist_ok=True)
source = (root / 'index.html').read_text(encoding='utf-8')
updated = register(source)
if updated != source:
    (root/'index.html').write_text(updated,encoding='utf-8')
# Only the hosted page chooses its layout via a media query.
source = re.sub(r'<link rel="stylesheet" href="src/styles/mobile\.css" media="[^"]+">\n', '', updated)
assets = r'<link rel="stylesheet" href="([^"]+)">|<script src="([^"]+)"></script>'
bundle = re.sub(assets, inline, source)
(dist / 'kids-coloring.html').write_text(bundle, encoding='utf-8')

# Share the same artwork and editor code with the mobile layout.
mobile_css = (root / "src/styles/mobile.css").read_text(encoding='utf-8')
mobile = bundle.replace('</head>', f'<meta name="theme-color" content="#fff8e8">\n<style>{mobile_css}</style>\n</head>', 1)
(dist / 'kids-coloring-mobile.html').write_text(mobile, encoding='utf-8')
