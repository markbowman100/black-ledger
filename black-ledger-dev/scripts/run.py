#!/usr/bin/env python3
"""Run a JS snippet inside the game (test copy from mktest.py) and print its JSON result.

Usage: run.py test.html snippet.js [--shot out.png] [--wait 800] [--vw 1300 --vh 900] [--live]
 - snippet.js must be ONE expression, e.g. an IIFE: (()=>{newGame(); ... return {...}})()
 - By default the animation loop is frozen (requestAnimationFrame stubbed) so you can step
   the simulation yourself with update(1/60). Pass --live to let the game loop run (for screenshots
   of flight). Exits 1 if the page threw any error."""
import sys, json, argparse
from playwright.sync_api import sync_playwright
ap = argparse.ArgumentParser()
ap.add_argument('html'); ap.add_argument('snippet')
ap.add_argument('--shot'); ap.add_argument('--wait', type=int, default=300)
ap.add_argument('--vw', type=int, default=1300); ap.add_argument('--vh', type=int, default=900)
ap.add_argument('--live', action='store_true'); ap.add_argument('--full', action='store_true')
a = ap.parse_args()
code = open(a.snippet, encoding='utf-8').read()
if not a.live:
    code = "(window.requestAnimationFrame=()=>0,0)," + code
with sync_playwright() as p:
    b = p.chromium.launch()
    # Narrow viewports are phones: emulate touch so (pointer:coarse) styles apply, as tests/run_all.py does.
    pg = b.new_page(viewport={'width': a.vw, 'height': a.vh}, has_touch=a.vw < 600); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + __import__('os').path.abspath(a.html)); pg.wait_for_timeout(300)
    try:
        r = pg.evaluate('js=>window.__ev(js)', code)
    except Exception as e:
        print('EVAL ERROR:', str(e).split('\n')[0]); sys.exit(1)
    pg.wait_for_timeout(a.wait)
    if a.shot: pg.screenshot(path=a.shot, full_page=a.full)
    print(json.dumps(r, indent=1, ensure_ascii=False))
    if errs: print('PAGE ERRORS:', errs); sys.exit(1)
