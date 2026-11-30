#!/usr/bin/env python3
"""Map data for the route maps (doc 12). Run once, commit src/data/geo/*.json.

  python3 tools/fetch_geo.py

- Coastline: geoBoundaries LKA ADM0 (simplified), CC BY 4.0, simplified again here.
- Roads: each leg of every tour route, and Colombo airport to every destination, from the public
  OSRM demo router (OpenStreetMap data, ODbL). Stored as [lon, lat] lines plus the road distance.
Drive TIMES are never taken from here: only owner-confirmed times are shown (transfers.json).
"""
import json
import math
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'src' / 'data' / 'geo'
UA = {'User-Agent': 'shen-tours-site-build/1.0'}
BOUNDARY = 'https://github.com/wmgeolab/geoBoundaries/raw/main/releaseData/gbOpen/LKA/ADM0/geoBoundaries-LKA-ADM0_simplified.geojson'
OSRM = 'https://router.project-osrm.org/route/v1/driving/{a};{b}?overview=full&geometries=geojson'


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
        return json.loads(r.read())


def dp(points, tol):
    """Douglas-Peucker simplification."""
    if len(points) < 3:
        return points
    (x1, y1), (x2, y2) = points[0], points[-1]
    dmax, idx = 0, 0
    for i, (x, y) in enumerate(points[1:-1], 1):
        den = math.hypot(x2 - x1, y2 - y1) or 1e-12
        d = abs((y2 - y1) * x - (x2 - x1) * y + x2 * y1 - y2 * x1) / den
        if d > dmax:
            dmax, idx = d, i
    if dmax <= tol:
        return [points[0], points[-1]]
    return dp(points[: idx + 1], tol)[:-1] + dp(points[idx:], tol)


def ring_area(r):
    return abs(sum(x1 * y2 - x2 * y1 for (x1, y1), (x2, y2) in zip(r, r[1:] + r[:1]))) / 2


def coast():
    g = get(BOUNDARY)['features'][0]['geometry']
    polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
    rings = [p[0] for p in polys]
    rings = [r for r in rings if ring_area(r) > 0.002]  # mainland + larger islands
    rings.sort(key=ring_area, reverse=True)
    def simplify_ring(r):
        # A closed ring starts and ends on the same point, so simplify its two halves.
        h = len(r) // 2
        return dp(r[: h + 1], 0.0035)[:-1] + dp(r[h:], 0.0035)

    out = [[[round(x, 4), round(y, 4)] for x, y in simplify_ring([tuple(c) for c in r])] for r in rings]
    return {'source': 'geoBoundaries LKA ADM0 (CC BY 4.0), simplified', 'rings': out}


def legs():
    places = json.loads((ROOT / 'src/data/places.json').read_text())
    tours = json.loads((ROOT / 'src/data/tours.json').read_text())
    dests = json.loads((ROOT / 'src/data/destinations.json').read_text())
    pairs = set()
    for t in tours:
        r = [k for i, k in enumerate(t.get('route', [])) if i == 0 or k != t['route'][i - 1]]
        pairs.update(zip(r, r[1:]))
    for d in dests:
        if d['slug'] in places:
            pairs.add(('cmb', d['slug']))
    # Plan my trip: every pair of destinations (and the airport).
    keys = ['cmb'] + [d['slug'] for d in dests if d['slug'] in places]
    for i, a in enumerate(keys):
        for b in keys[i + 1:]:
            pairs.add((a, b))
    # Day trips: each pickup town to each trip.
    dt = ROOT / 'src/data/daytrips.json'
    if dt.exists():
        for town in json.loads(dt.read_text())['towns']:
            for trip in town['trips']:
                pairs.add((town['slug'], trip['to']))
    cache_file = OUT / 'legs.json'
    cache = json.loads(cache_file.read_text())['legs'] if cache_file.exists() else {}
    for a, b in sorted(pairs):
        key = f'{a}>{b}'
        if key in cache or f'{b}>{a}' in cache:
            continue
        pa, pb = places[a], places[b]
        res = get(OSRM.format(a=f"{pa['lon']},{pa['lat']}", b=f"{pb['lon']},{pb['lat']}"))
        route = res['routes'][0]
        line = dp([tuple(c) for c in route['geometry']['coordinates']], 0.0015)
        cache[key] = {'km': round(route['distance'] / 1000), 'line': [[round(x, 4), round(y, 4)] for x, y in line]}
        print(key, cache[key]['km'], 'km', len(cache[key]['line']), 'pts')
        time.sleep(1.1)  # be polite to the demo server
    return {'source': 'OSRM demo router, OpenStreetMap contributors (ODbL)', 'legs': cache}


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    if not (OUT / 'coast.json').exists():
        (OUT / 'coast.json').write_text(json.dumps(coast()))
    (OUT / 'legs.json').write_text(json.dumps(legs()))
    print('done')
