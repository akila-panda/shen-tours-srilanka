#!/usr/bin/env python3
"""Frame downloads on a phone viewport at the top of the page, then after scrolling to y=4000 and y=9000.
Usage: bun run build && (cd dist && python3 -m http.server 5190 &) && python3 tools/check_weight.py
Expect only 'road' at the top; 'sig' and 'hills' appear once scrolled near them (R6.3).
"""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--no-sandbox'])
    pg=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True).new_page()
    seen={}
    def on(r):
        if '/media/' in r.url:
            try: seen[r.url]=int(r.headers.get('content-length',0))
            except: pass
    pg.on('response',on); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://localhost:5190/',wait_until='load'); pg.wait_for_timeout(3000)
    def rep(l): 
        g={}
        for u,s in seen.items():
            k=u.split('/media/')[1].split('/')[0]; g.setdefault(k,[0,0]); g[k][0]+=1; g[k][1]+=s//1024
        print(l,g)
    rep('top')
    for y in [4000,9000]:
        pg.evaluate(f'window.scrollTo(0,{y})'); pg.wait_for_timeout(2500)
        rep(f'y={y}')
    print(errs)
    b.close()
