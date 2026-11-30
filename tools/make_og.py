#!/usr/bin/env python3
"""Share images (1200×630) for every page, rendered with headless Chrome.

  bun run build (or start the dev server once) so vite.config.js writes tools/og-pages.json, then:
  python3 tools/make_og.py

Writes public/og/<page path>index.jpg. vite.config.js points each page's og:image at its file.
Set CHROME=/path/to/chrome if Chrome is elsewhere.
"""
import json
import os
import subprocess
import tempfile
import urllib.parse
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CHROME = os.environ.get('CHROME', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
pages = json.loads((ROOT / 'tools/og-pages.json').read_text())


def photo_file(key):
    if key == 'roadPoster':
        return ROOT / 'public/media/road/poster-hd.webp'
    f = ROOT / 'public/media/img' / f'{key}-1280.webp'
    return f if f.exists() else ROOT / 'public/media/img/sigiriya-1280.webp'


with tempfile.TemporaryDirectory() as tmp:
    for p in pages:
        out = ROOT / 'public/og' / p['path'].lstrip('/') / 'index.jpg'
        out.parent.mkdir(parents=True, exist_ok=True)
        q = urllib.parse.urlencode({'photo': photo_file(p['photo']).as_uri(), 'title': p['title'], 'kicker': p['kicker']})
        url = (ROOT / 'tools/og-template.html').as_uri() + '?' + q
        png = Path(tmp) / 'og.png'
        subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files',
                        '--virtual-time-budget=4000', '--window-size=1200,630', f'--screenshot={png}', url],
                       check=True, capture_output=True)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(png), '-q:v', '3', str(out)], check=True)
        print(p['path'])
