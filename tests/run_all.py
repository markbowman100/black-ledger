#!/usr/bin/env python3
"""Black Ledger regression suite: one command, pass/fail summary. Run it before every push (a push goes live).

Usage (from the repo root; see CLAUDE.md for the Python path on this machine):
  python tests/run_all.py                 # everything
  python tests/run_all.py --only economy  # test files whose name contains "economy"
  python tests/run_all.py --quick         # skip files marked // @slow
  python tests/run_all.py --build other.html   # test another build (e.g. the previous one, for comparison)

What runs:
  1. Syntax check of the game script (black-ledger-dev/scripts/check.js).
  2. Static checks of the files around the game (single file, network use, installable-app files).
  3. Every tests/*.test.js, each in a fresh browser context (own localStorage) on a test copy of the game.
     A test file is the body of an async function evaluated inside the game's scope, with the helpers in
     tests/lib.js. Each check is tagged with the REQUIREMENTS.md IDs it proves (T.req('ECO-2')).
     Any uncaught exception or page error fails the file.
  4. The save fixtures (black-ledger-dev/scripts/saves_test.py): every old save loads and plays.
  5. Coverage: every requirement ID in REQUIREMENTS.md must be checked by a passing test, or be listed in
     tests/manual.txt with the reason it can't be automated. A new requirement with neither fails the run.

File headers (first lines of a .test.js): // @viewport 390x844   // @slow   // @live (let the game loop run)
  // @reduced-motion (the browser asks for reduced motion)
Exit code 0 only if everything passed."""
import argparse, glob, json, os, re, shutil, struct, subprocess, sys, tempfile, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TESTS = os.path.join(ROOT, 'tests')
SCRIPTS = os.path.join(ROOT, 'black-ledger-dev', 'scripts')
ap = argparse.ArgumentParser()
ap.add_argument('--only'); ap.add_argument('--quick', action='store_true')
ap.add_argument('--build', default=os.path.join(ROOT, 'index.html'))
ap.add_argument('--verbose', '-v', action='store_true')
a = ap.parse_args()

results = []   # {file, req:[...], ok, msg, detail}
def rec(file, req, ok, msg, detail=None, known=None):
    results.append({'file': file, 'req': req if isinstance(req, list) else [req], 'ok': bool(ok), 'msg': msg, 'detail': detail, 'known': known})

def say(s=''): print(s, flush=True)

# ---------- 1. syntax ----------
t0 = time.time()
node = shutil.which('node')
r = subprocess.run([node, os.path.join(SCRIPTS, 'check.js'), a.build], capture_output=True, text=True, encoding='utf-8')
rec('syntax', 'TEC-1', r.returncode == 0, 'game script parses', (r.stdout + r.stderr).strip())
r = subprocess.run([node, '--check', os.path.join(ROOT, 'sw.js')], capture_output=True, text=True, encoding='utf-8')
rec('syntax', 'TEC-11', r.returncode == 0, 'service worker parses', (r.stdout + r.stderr).strip())
if not results[0]['ok']:
    say('SYNTAX ERROR: ' + results[0]['detail']); sys.exit(1)

# ---------- 2. static checks ----------
html = open(a.build, encoding='utf-8').read()
scripts = re.findall(r'<script\b([^>]*)>', html)
rec('static', 'TEC-1', len(scripts) == 1 and 'src=' not in scripts[0], 'one inline <script>, no external scripts', scripts)
urls = set(re.findall(r'''(?:src|href)=["'](https?://[^"']+)''', html))
rec('static', 'TEC-3', all(u.startswith(('https://fonts.googleapis.com', 'https://fonts.gstatic.com')) for u in urls),
    'only Google Fonts is loaded from the network', sorted(urls))
rec('static', 'TEC-3', not re.search(r'\bfetch\(|XMLHttpRequest|WebSocket', html.split('<script>', 1)[1]), 'game script makes no network calls')
try:
    man = json.load(open(os.path.join(ROOT, 'manifest.webmanifest'), encoding='utf-8'))
    rec('static', 'TEC-11', man.get('display') == 'standalone' and man.get('start_url') and man.get('name'), 'manifest: name, start_url, standalone')
    for ic in man['icons']:
        p = os.path.join(ROOT, ic['src']); ok = os.path.exists(p)
        if ok:
            w, h = struct.unpack('>II', open(p, 'rb').read()[16:24]); ok = f'{w}x{h}' == ic['sizes']
        rec('static', 'TEC-11', ok, f"manifest icon {ic['src']} exists at {ic['sizes']}")
except Exception as e:
    rec('static', 'TEC-11', False, 'manifest parses', str(e))
sw = open(os.path.join(ROOT, 'sw.js'), encoding='utf-8').read()
core = re.findall(r"'\./([^']*)'", sw.split('CORE', 1)[1].split(';', 1)[0])
rec('static', 'TEC-11', all(os.path.exists(os.path.join(ROOT, c or 'index.html')) for c in core), 'every file the service worker pre-caches exists', core)
rec('static', 'TEC-11', 'manifest.webmanifest' in html and "serviceWorker" in html, 'game links the manifest and registers the service worker')

# ---------- 3. browser tests ----------
tmp = tempfile.mkdtemp(prefix='bl-tests-')
test_html = os.path.join(tmp, 'test.html')
ANCHOR = 'let mActs=[];'
if ANCHOR not in html:
    say(f'mktest anchor {ANCHOR!r} missing: update tests/run_all.py and black-ledger-dev/scripts/mktest.py'); sys.exit(1)
open(test_html, 'w', encoding='utf-8').write(html.replace(ANCHOR, ANCHOR + 'window.__ev=c=>eval(c);', 1))
for d in ('icons',):
    if os.path.isdir(os.path.join(ROOT, d)): shutil.copytree(os.path.join(ROOT, d), os.path.join(tmp, d))
lib = open(os.path.join(TESTS, 'lib.js'), encoding='utf-8').read()
files = sorted(glob.glob(os.path.join(TESTS, '*.test.js')))
if a.only: files = [f for f in files if a.only in os.path.basename(f)]

from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    browser = p.chromium.launch()
    for f in files:
        name = os.path.basename(f)[:-8]; src = open(f, encoding='utf-8').read(); head = src[:400]
        if a.quick and '@slow' in head:
            say(f'  skip  {name} (slow)'); continue
        vw, vh = 1300, 900
        m = re.search(r'@viewport (\d+)x(\d+)', head)
        if m: vw, vh = int(m.group(1)), int(m.group(2))
        code = '(async()=>{\n' + lib + '\ntry{\n' + src + '\n}catch(e){T.ok(false,"uncaught exception",String(e&&e.stack||e))}\nreturn T.done()})()'
        if '@live' not in head: code = '(window.requestAnimationFrame=()=>0,0),' + code
        ctx = browser.new_context(viewport={'width': vw, 'height': vh}, has_touch=vw < 600,
                                  reduced_motion='reduce' if '@reduced-motion' in head else 'no-preference')
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(' | '.join((getattr(e, 'stack', None) or str(e)).splitlines()[:3])))
        t1 = time.time()
        try:
            pg.goto('file:///' + test_html.replace('\\', '/')); pg.wait_for_timeout(250)
            out = pg.evaluate('js=>window.__ev(js)', code)
            for c in out['checks']: rec(name, c['req'], c['ok'], c['msg'], c.get('detail'), c.get('known'))
            if not out['checks']: rec(name, [], False, 'test file made no checks')
        except Exception as e:
            rec(name, [], False, 'test file crashed', str(e).split('\n')[0])
        for e in errs: rec(name, [], False, 'page error', e)
        ctx.close()
        mine = [x for x in results if x['file'] == name]; bad = [x for x in mine if not x['ok'] and not x['known']]
        say(f"  {'FAIL' if bad else 'ok  '}  {name}: {len(mine) - len(bad)}/{len(mine)} checks ({time.time() - t1:.0f}s)")
        for x in bad[:12]:
            say(f"        ✗ [{','.join(x['req'])}] {x['msg']}" + (f" — {str(x['detail'])[:300]}" if x['detail'] else ''))
        if len(bad) > 12: say(f'        … and {len(bad) - 12} more')
    browser.close()

# ---------- 4. save fixtures ----------
if not a.only:
    r = subprocess.run([sys.executable, os.path.join(SCRIPTS, 'saves_test.py'), a.build], capture_output=True, text=True, encoding='utf-8')
    try:
        fails = json.loads(r.stdout[r.stdout.index('{'):]).get('failures', ['unreadable output'])
    except Exception:
        fails = ['unreadable output: ' + (r.stdout + r.stderr)[-300:]]
    rec('saves', ['TEC-6', 'TEC-6c'], r.returncode == 0 and not fails, 'every save fixture loads and plays', fails or None)
    say(f"  {'ok  ' if r.returncode == 0 and not fails else 'FAIL'}  save fixtures")
shutil.rmtree(tmp, ignore_errors=True)

# ---------- 5. coverage ----------
reqs = re.findall(r'^\*\*([A-Z]{2,4}-\d+[a-z]?)\b', open(os.path.join(ROOT, 'REQUIREMENTS.md'), encoding='utf-8').read(), re.M)
manual = {}
for line in open(os.path.join(TESTS, 'manual.txt'), encoding='utf-8'):
    line = line.strip()
    if line and not line.startswith('#'):
        k, _, why = line.partition(' '); manual[k] = why.strip()
tested = {r_ for x in results if x['ok'] for r_ in x['req']}
failed_reqs = {r_ for x in results if not x['ok'] for r_ in x['req']}
missing = [r_ for r_ in reqs if r_ not in tested and r_ not in manual]
unknown = sorted({r_ for x in results for r_ in x['req'] if r_ and r_ not in reqs} | {k for k in manual if k not in reqs})
if not a.only:
    for r_ in missing: rec('coverage', r_, False, f'{r_} has no test (add one, or list it in tests/manual.txt with a reason)')
    for r_ in unknown: rec('coverage', r_, False, f'{r_} is tagged in a test or manual.txt but not in REQUIREMENTS.md')

# ---------- known deviations ----------
reqtext = open(os.path.join(ROOT, 'REQUIREMENTS.md'), encoding='utf-8').read()
devs = reqtext.split('## 16.', 1)[1].split('\n## ', 1)[0] if '## 16.' in reqtext else ''
open_devs = set(re.findall(r'^\|\s*(DEF-\d+)\s*\|\s*Open', devs, re.M))
known_fail = [x for x in results if x['known'] and not x['ok']]
for x in known_fail:
    if x['known'] not in open_devs:
        x['known'] = None   # not listed as open in REQUIREMENTS §16: a plain failure
closable = sorted({x['known'] for x in results if x['known'] and x['ok']})

# ---------- summary ----------
bad = [x for x in results if not x['ok'] and not x['known']]
kn = [x for x in results if not x['ok'] and x['known']]
say()
say(f"{len(results) - len(bad)}/{len(results)} checks passed in {time.time() - t0:.0f}s · "
    f"requirements: {len([r_ for r_ in reqs if r_ in tested])} tested, {len([r_ for r_ in reqs if r_ in manual and r_ not in tested])} manual, "
    f"{len(missing)} uncovered, of {len(reqs)}")
if a.only: say('(--only: coverage and save fixtures not checked)')
if bad:
    say('FAILED:')
    for x in bad[:40]:
        say(f"  {x['file']}: [{','.join(x['req'])}] {x['msg']}" + (f" — {str(x['detail'])[:200]}" if x['detail'] else ''))
    if len(bad) > 40: say(f'  … and {len(bad) - 40} more')
    sys.exit(1)
for x in kn:
    say(f"known deviation {x['known']} ({x['file']}): {x['msg']} — {str(x['detail'])[:160]}")
for d in closable:
    say(f"note: the {d} check passes now; close {d} in REQUIREMENTS §16")
say('ALL PASSED' + (f' ({len(kn)} known deviation check{"s" if len(kn) != 1 else ""})' if kn else ''))
