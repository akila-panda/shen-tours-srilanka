#!/usr/bin/env python3
"""Turn a clip from assets-src/video into a numbered WebP frame sequence for the scroll scrubber.

  python3 tools/make_frames.py road d    # desktop set for the "road" sequence
  python3 tools/make_frames.py road m    # phone set
  python3 tools/make_frames.py road      # both
  python3 tools/make_frames.py sig       # the Sigiriya climb (R4): several clips in one sequence
  python3 tools/make_frames.py hills     # the cool hills (R5.2)

Each sequence writes public/media/<name>/<set>/0001.webp … and a poster
(public/media/<name>/poster-<set>.webp, the first frame at a higher quality) for the HTML.
Needs ffmpeg and cwebp (brew install ffmpeg webp).
"""
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# A small grade so the grey overcast footage sits with the laterite and ink palette.
GRADE = 'eq=contrast=1.06:saturation=1.1:gamma=0.98'
HD = f'{GRADE},scale=1920:-2:flags=lanczos,unsharp=5:5:0.5'

# start/end in seconds; count = frames in the set; vf = ffmpeg crop/scale for that set.
SEQUENCES = {
    'road': {
        'src': 'assets-src/video/pexels-road2.mp4',
        'start': 0.0,
        'end': 23.0,
        'sets': {
            # 16:9 landscape, the full frame. Foliage compresses badly, so a light blur
            # (invisible once the canvas is moving) halves the size: about 45 KB a frame.
            'd': {'count': 120, 'vf': f'{GRADE},scale=1280:-2:flags=lanczos,gblur=sigma=0.8', 'q': 44},
            # Portrait 9:16 crop, a little left of centre so the car is in the opening frame.
            'm': {'count': 56, 'vf': f'{GRADE},crop=ih*9/16:ih:iw*0.25:0,scale=540:-2:flags=lanczos,gblur=sigma=0.5', 'q': 44},
            # Sharp "settle" frames (frames.js `hd`): every 2nd frame of the d set at full 1920 width,
            # loaded one at a time only when the scroll stops on a large screen.
            'hd': {'count': 60, 'vf': HD, 'q': 62},
        },
    },
    # Sigiriya climb (R4, doc 09 moment 2): one sequence, one block of frames per chapter that has
    # film (chapter 3 holds a frame). Frames per part must match SETS in src/js/sections/climb.js.
    # start/end are first guesses: view the result and trim. Phones: sig6 (portrait) opens, the
    # landscape clips are cropped to 9:16 from the centre.
    # Cool hills (R5.2, doc 09 moment 3): mist (mt3), tea into cloud (tea2), walk to the waterfall (wf1).
    # Frames per part must match SETS in src/js/sections/cool.js. start/end are first guesses: trim after viewing.
    'hills': {
        'sets': {
            'd': {'q': 44, 'vf': f'{GRADE},scale=1280:-2:flags=lanczos,gblur=sigma=0.8', 'parts': [
                {'src': 'assets-src/video/pexels-mt3.mp4', 'start': 0.0, 'end': 20.0, 'count': 30},
                {'src': 'assets-src/video/pexels-tea2.mp4', 'start': 0.0, 'end': 15.0, 'count': 24},
                {'src': 'assets-src/video/pexels-wf1.mp4', 'start': 0.0, 'end': 35.0, 'count': 40},
            ]},
            'm': {'q': 44, 'vf': f'{GRADE},scale=540:-2:flags=lanczos,gblur=sigma=0.5', 'parts': [
                {'src': 'assets-src/video/pexels-mt3.mp4', 'start': 0.0, 'end': 20.0, 'count': 20, 'pre': 'crop=ih*9/16:ih,'},
                {'src': 'assets-src/video/pexels-tea2.mp4', 'start': 0.0, 'end': 15.0, 'count': 18, 'pre': 'crop=ih*9/16:ih,'},
                {'src': 'assets-src/video/pexels-wf1.mp4', 'start': 0.0, 'end': 35.0, 'count': 24, 'pre': 'crop=ih*9/16:ih,'},
            ]},
        },
    },
    'sig': {
        'sets': {
            'd': {'q': 44, 'vf': f'{GRADE},scale=1280:-2:flags=lanczos,gblur=sigma=0.8', 'parts': [
                {'src': 'assets-src/video/pexels-sig7.mp4', 'start': 0.0, 'end': 9.0, 'count': 30},
                {'src': 'assets-src/video/pexels-sig8.mp4', 'start': 0.0, 'end': 16.0, 'count': 30},
                {'src': 'assets-src/video/pexels-sig5.mp4', 'start': 0.0, 'end': 12.0, 'count': 30},
                {'src': 'assets-src/video/pexels-sig2.mp4', 'start': 0.0, 'end': 11.0, 'count': 30},
                {'src': 'assets-src/video/pexels-sig9.mp4', 'start': 0.0, 'end': 20.0, 'count': 30},
            ]},
            'hd': {'q': 62, 'vf': HD, 'parts': [
                {'src': 'assets-src/video/pexels-sig7.mp4', 'start': 0.0, 'end': 9.0, 'count': 15},
                {'src': 'assets-src/video/pexels-sig8.mp4', 'start': 0.0, 'end': 16.0, 'count': 15},
                {'src': 'assets-src/video/pexels-sig5.mp4', 'start': 0.0, 'end': 12.0, 'count': 15},
                {'src': 'assets-src/video/pexels-sig2.mp4', 'start': 0.0, 'end': 11.0, 'count': 15},
                {'src': 'assets-src/video/pexels-sig9.mp4', 'start': 0.0, 'end': 20.0, 'count': 15},
            ]},
            'm': {'q': 44, 'vf': f'{GRADE},scale=540:-2:flags=lanczos,gblur=sigma=0.5', 'parts': [
                {'src': 'assets-src/video/pexels-sig6.mp4', 'start': 0.0, 'end': 2.85, 'count': 24},
                {'src': 'assets-src/video/pexels-sig8.mp4', 'start': 0.0, 'end': 16.0, 'count': 24, 'pre': 'crop=ih*9/16:ih,'},
                {'src': 'assets-src/video/pexels-sig9.mp4', 'start': 0.0, 'end': 20.0, 'count': 24, 'pre': 'crop=ih*9/16:ih,'},
            ]},
        },
    },
}


def run(cmd):
    subprocess.run(cmd, check=True)


def extract(part, vf, tmp, offset):
    """Extract one clip's frames into tmp, numbered from offset + 1. Returns how many."""
    fps = part['count'] / (part['end'] - part['start'])
    sub = Path(tmp) / f'p{offset}'
    sub.mkdir()
    run([
        'ffmpeg', '-v', 'error', '-y',
        '-ss', str(part['start']), '-to', str(part['end']),
        '-i', str(ROOT / part['src']),
        '-vf', f"fps={fps:.5f},{part.get('pre', '')}{vf}",
        '-frames:v', str(part['count']),
        '-q:v', '2', f'{sub}/%04d.jpg',
    ])
    files = sorted(sub.glob('*.jpg'))
    for k, f in enumerate(files):
        f.rename(Path(tmp) / f'{offset + k + 1:04d}.jpg')
    return len(files)


def make(name, set_key):
    seq = SEQUENCES[name]
    cfg = seq['sets'][set_key]
    out = ROOT / 'public' / 'media' / name / set_key
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    parts = cfg.get('parts') or [{'src': seq['src'], 'start': seq['start'], 'end': seq['end'], 'count': cfg['count']}]
    with tempfile.TemporaryDirectory() as tmp:
        offset = 0
        for part in parts:
            offset += extract(part, cfg['vf'], tmp, offset)
        frames = sorted(Path(tmp).glob('*.jpg'))
        for f in frames:
            run(['cwebp', '-quiet', '-q', str(cfg['q']), '-m', '6', '-sharp_yuv', str(f), '-o', str(out / f'{f.stem}.webp')])
        run(['cwebp', '-quiet', '-q', '78', '-m', '6', str(frames[0]),
             '-o', str(out.parent / f'poster-{set_key}.webp')])
    total = sum(p.stat().st_size for p in out.glob('*.webp'))
    print(f'{name}/{set_key}: {len(frames)} frames, {total / 1e6:.1f} MB')


if __name__ == '__main__':
    name = sys.argv[1]
    for key in (sys.argv[2:] or SEQUENCES[name]['sets'].keys()):
        make(name, key)
