#!/usr/bin/env python3
"""Compare frames on disk with the counts in tools/make_frames.py. Usage: python3 tools/check_frames.py"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from make_frames import SEQUENCES, ROOT

bad = 0
for name, seq in SEQUENCES.items():
    for key, s in seq['sets'].items():
        want = s['count'] if 'count' in s else sum(p['count'] for p in s['parts'])
        have = len(list((ROOT / 'public/media' / name / key).glob('*.webp')))
        ok = have == want
        bad += not ok
        print(f"{'ok ' if ok else 'BAD'} {name}/{key}: {have}/{want}")
sys.exit(1 if bad else 0)
