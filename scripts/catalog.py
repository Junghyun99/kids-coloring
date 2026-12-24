"""Map drawing sources to folders and generate the offline script list."""
import json
import re
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
library = root / 'assets/drawings'
folders = {'동물':'animals','동화 인물':'fairy-tales','과일':'fruits','채소':'vegetables','공룡':'dinosaurs'}


def destination(key):
    config = json.loads((root / 'sources' / (key+'.json')).read_text(encoding='utf8'))
    folder = folders.get(config.get('category','동물'),'other')
    return library / folder / key


def register(source):
    order = (root/'assets/order.txt').read_text().splitlines()
    rank = {key:i for i,key in enumerate(order)}
    files = sorted(library.glob('*/*.js'), key=lambda f:(rank.get(f.stem,len(rank)),f.stem))
    keys = set()
    paths = []
    for f in files:
        if not re.fullmatch('[a-z0-9-]+',f.stem) or f.stem in keys:
            raise ValueError(f'Invalid or duplicate drawing key: {f}')
        keys.add(f.stem)
        paths.append(f.relative_to(root).as_posix())
    tags = '\n'.join(f'<script src="{path}"></script>' for path in paths)
    start, end = '<!-- drawings -->', '<!-- /drawings -->'
    left, rest = source.split(start)
    _, right = rest.split(end)
    (root/'assets/manifest.json').write_text(json.dumps(paths,indent=2)+'\n')
    return left+start+'\n'+tags+'\n'+end+right


if __name__ == '__main__':
    print(destination(sys.argv[1]).relative_to(root).as_posix())
