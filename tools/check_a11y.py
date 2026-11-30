#!/usr/bin/env python3
"""Axe + sideways-overflow check at 360 px (en, pl) and 1280 px, reduced motion on.
Needs: pip install playwright axe-playwright-python; a Chromium (playwright install chromium).
Usage: bun run build && (cd dist && python3 -m http.server 5190 &) && python3 tools/check_a11y.py
Set CHROME=/path/to/chrome to use a specific browser. "Failed to load resource" lines are
hotlinked Unsplash / Wikimedia images when offline, not bugs.
"""
import os
import json,sys
from playwright.sync_api import sync_playwright
from axe_playwright_python.sync_playwright import Axe
res={}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--no-sandbox'])
    for name,vp,path in [('en-m',{'width':360,'height':740},'/'),('en-d',{'width':1280,'height':800},'/'),('pl-m',{'width':360,'height':740},'/pl/')]:
        ctx=b.new_context(viewport=vp,reduced_motion='reduce')
        pg=ctx.new_page(); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.on('console',lambda m:m.type=='error' and errs.append(m.text[:120]))
        pg.goto('http://localhost:5190'+path,wait_until='load'); pg.wait_for_timeout(1500)
        ov=pg.evaluate('document.documentElement.scrollWidth-innerWidth')
        r=Axe().run(pg)
        v=[(x['id'],x['impact'],len(x['nodes']),x['nodes'][0]['target'][0][:70]) for x in r.response['violations']]
        print(name,'overflow',ov,'errs',errs[:3]); [print('  ',i) for i in v]
    b.close()
