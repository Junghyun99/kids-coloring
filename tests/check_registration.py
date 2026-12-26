"""Exercise the coloring-page --write workflow without touching real artwork."""
import json
from pathlib import Path
import shutil
import subprocess
import tempfile

root = Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory() as tmp:
    work = Path(tmp)
    for folder in ('src','scripts','assets'):
        shutil.copytree(root/folder, work/folder)
    shutil.copy(root/'index.html',work)
    shutil.copy(root/'manifest.webmanifest',work)
    (work/'sources').mkdir()
    shutil.copy(root/'sources/puppy.png', work/'sources/sample.png')
    config = json.loads((root/'sources/puppy.json').read_text())
    config.update(id='test-sample', name='테스트 강아지', category='동물')
    (work/'sources/sample.json').write_text(json.dumps(config))
    path = 'assets/drawings/animals/sample.js'
    for _ in range(2):
        subprocess.run(['node','scripts/trace.cjs','sample','--write'],
                       cwd=work,check=True,stdout=subprocess.DEVNULL)
        assert (work/path).with_suffix('.svg').exists()
        assert json.loads((work/'assets/manifest.json').read_text()).count(path)==1
        assert (work/'index.html').read_text().count(path)==1
        for file in ('kids-coloring.html','kids-coloring-mobile.html'):
            html = (work/'dist'/file).read_text()
            assert html.count('"id":"test-sample"')==1
            assert '<script src=' not in html and '<link rel="stylesheet"' not in html
    print('Registration and repeated conversion passed')
