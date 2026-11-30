#!/usr/bin/env python3
"""Resize the downloaded photos in assets-src/img into self-hosted WebP (H13).

  python3 tools/make_images.py          # every photo
  python3 tools/make_images.py tea yala # only these keys

assets-src/img/<source>-<key>.jpg -> public/media/img/<key>-640.webp and <key>-1280.webp.
vite.config.js (IMG) points PHOTOS at these files. Needs cwebp (brew install webp).
"""
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'assets-src' / 'img'
OUT = ROOT / 'public' / 'media' / 'img'
WIDTHS = (640, 1280)

OUT.mkdir(parents=True, exist_ok=True)
want = set(sys.argv[1:])
total = 0
for f in sorted(SRC.glob('*.jpg')):
    key = f.stem.split('-', 1)[1]
    if want and key not in want:
        continue
    for w in WIDTHS:
        dst = OUT / f'{key}-{w}.webp'
        subprocess.run(['cwebp', '-quiet', '-q', '72', '-m', '6', '-resize', str(w), '0', '-metadata', 'none', str(f), '-o', str(dst)], check=True)
        total += dst.stat().st_size
print(f'{len(list(OUT.glob("*.webp")))} files, {total / 1e6:.1f} MB written')
