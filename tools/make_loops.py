#!/usr/bin/env python3
"""Short silent loops for the tour cards and the destinations panel (H13).

  python3 tools/make_loops.py            # all
  python3 tools/make_loops.py galle2     # one

Each clip -> public/media/loops/<key>.mp4 (H.264, 640 wide, ~6 s, no audio, faststart) and
<key>.webp (first frame, the poster). The page plays them only on hover / when in view, and
never on Save-Data, 2G or reduced motion (src/js/lib/loops.js).
"""
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public' / 'media' / 'loops'
GRADE = 'eq=contrast=1.06:saturation=1.1:gamma=0.98'

# key: (source, start seconds, length seconds)
LOOPS = {
    'sigForest': ('assets-src/video/pixabay-sigForest.mp4', 0, 6),
    'tea2': ('assets-src/video/pexels-tea2.mp4', 2, 6),
    'galle2': ('assets-src/video/pexels-galle2.mp4', 0, 6),
    'el1': ('assets-src/video/pexels-el1.mp4', 0, 6),
    'nineArchPx': ('assets-src/video/pixabay-nineArchPx.mp4', 0, 6),
    'kandy3': ('assets-src/video/pexels-kandy3.mp4', 0, 6),
    'minneriyaHerd': ('assets-src/video/pixabay-minneriyaHerd.mp4', 0, 6),
    'bch2': ('assets-src/video/pexels-bch2.mp4', 0, 6),
    'sig8': ('assets-src/video/pexels-sig8.mp4', 2, 6),
    'mt1': ('assets-src/video/pexels-mt1.mp4', 0, 6),
    'arch1': ('assets-src/video/pexels-arch1.mp4', 0, 6),
    'fogRidge': ('assets-src/video/pixabay-fogRidge.mp4', 0, 6),
    'wf5': ('assets-src/video/pexels-wf5.mp4', 0, 6),
    'boat': ('assets-src/video/pexels-boat.mp4', 0, 6),
    'bch3': ('assets-src/video/pexels-bch3.mp4', 0, 6),
    'coconutHill': ('assets-src/video/pixabay-coconutHill.mp4', 0, 6),
    'bends18': ('assets-src/video/pixabay-bends18.mp4', 0, 6),
    'wfTea': ('assets-src/video/pixabay-wfTea.mp4', 0, 6),
    'fogLake': ('assets-src/video/pixabay-fogLake.mp4', 0, 6),
    'mt3': ('assets-src/video/pexels-mt3.mp4', 0, 6),
}

OUT.mkdir(parents=True, exist_ok=True)
# --hd: full-bleed page openings (inner pages) get a 1280 wide, 8 s version, <key>-hd.mp4 / .webp.
HD = '--hd' in sys.argv
want = set(a for a in sys.argv[1:] if not a.startswith('--'))
for key, (src, start, length) in LOOPS.items():
    if want and key not in want:
        continue
    name = f'{key}-hd' if HD else key
    mp4 = OUT / f'{name}.mp4'
    vf = f'{GRADE},scale={1280 if HD else 640}:-2:flags=lanczos,fps=30'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(start), '-t', str(8 if HD else length), '-i', str(ROOT / src),
                    '-an', '-vf', vf, '-c:v', 'libx264', '-preset', 'slow', '-crf', '27' if HD else '30', '-pix_fmt', 'yuv420p',
                    '-movflags', '+faststart', str(mp4)], check=True)
    with tempfile.TemporaryDirectory() as tmp:
        jpg = Path(tmp) / 'p.jpg'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(mp4), '-frames:v', '1', '-q:v', '2', str(jpg)], check=True)
        subprocess.run(['cwebp', '-quiet', '-q', '72', '-sharp_yuv', str(jpg), '-o', str(OUT / f'{name}.webp')], check=True)
    print(f'{name}: {mp4.stat().st_size / 1e6:.2f} MB')
