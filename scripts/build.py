"""Bundle local styles and scripts into a single offline HTML file."""
from pathlib import Path
import re

root = Path(__file__).resolve().parents[1]


def inline(match):
    tag = 'style' if match[1] else 'script'
    content = (root / (match[1] or match[2])).read_text(encoding='utf-8')
    return f'<{tag}>{content}</{tag}>'


source = (root / 'index.html').read_text(encoding='utf-8')
assets = r'<link rel="stylesheet" href="([^"]+)">|<script src="([^"]+)"></script>'
bundle = re.sub(assets, inline, source)
(root / 'kids-coloring.html').write_text(bundle, encoding='utf-8')
