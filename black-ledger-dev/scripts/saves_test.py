#!/usr/bin/env python3
"""Load every save fixture into a build through Continue and check it plays (TEC-6, DEF-6).

Usage: saves_test.py index.html [--fixtures DIR] [--out summary.json]
 - Fixtures are raw save JSON files (what localStorage holds), named <version>-<build>-<state>.json.
   Add one whenever the save format changes (bump SAVE_V, add MIGRATE[n]); keep the old ones.
 - For each fixture: store it, press Continue, then open every docked tab. Fails if anything throws, the game
   doesn't end up docked or in flight, or the loaded career's day/credits/cargo/contracts differ from the file.
 - Then the safety checks: damaged, newer-version, incomplete and crashing saves must leave the stored save
   untouched and show a dialog; a save code must round-trip.
Prints a JSON summary; exits 1 on any failure. Needs mktest.py and run.py beside it."""
import sys, os, json, glob, argparse, subprocess, tempfile
here = os.path.dirname(os.path.abspath(__file__))
ap = argparse.ArgumentParser(); ap.add_argument('html')
ap.add_argument('--fixtures', default=os.path.join(here, '..', 'fixtures', 'saves')); ap.add_argument('--out')
a = ap.parse_args()
fx = {os.path.basename(f)[:-5]: open(f, encoding='utf-8').read() for f in sorted(glob.glob(os.path.join(a.fixtures, '*.json')))}
if not fx: sys.exit('no fixtures in ' + a.fixtures)
tmp = tempfile.mkdtemp(); test = os.path.join(tmp, 'test.html'); snip = os.path.join(tmp, 'snippet.js')
subprocess.run([sys.executable, os.path.join(here, 'mktest.py'), a.html, test], check=True, capture_output=True)
JS = r"""(()=>{const FX=__FX__,out={fixtures:{},safety:{}},bad=[];
const reset=()=>{F=null;S=null;$('#modal').hidden=true;$('#flight').style.display='none';$('#dock').style.display='none';$('#title').style.display=''};
const close=()=>{$('#modal').hidden=true;if(F)F.paused=false};
const cargo=s=>Object.values(s.cargo||{}).reduce((x,y)=>x+y,0);
for(const[name,raw]of Object.entries(FX)){const o={};out.fixtures[name]=o;const f=JSON.parse(raw);
 try{reset();localStorage.setItem(SAVEKEY,raw);ACT.cont();o.modal=$('#modal').hidden?null:$('#mt').textContent;close();
  o.v=S.v;o.where=F?(F.escape?'escape':'flight'):($('#dock').style.display==='block'?'docked':'nowhere');o.fly=f.fly?f.fly.k:null;
  o.same=S.day===f.day&&Math.round(S.credits)===Math.round(f.credits)&&cargo(S)===cargo(f)&&S.contracts.length===f.contracts.length&&S.loc===f.loc;
  if(F){for(let i=0;i<120;i++)update(1/60);o.flew=true}
  else{for(const t of ['market','ships','nav','yard','bar','hq','log','cap']){tab=t;render()}o.tabs='ok'}
  const st=JSON.parse(localStorage.getItem(SAVEKEY));o.storedV=st.v;
  if(o.where==='nowhere'||!o.same||o.v!==SAVE_V||o.storedV!==SAVE_V||(o.fly&&o.where==='docked')||(!o.fly&&o.where!=='docked'))bad.push(name)}
 catch(e){o.error=String(e&&e.stack||e).split('\n').slice(0,2).join(' | ');bad.push(name)}}
const fresh=Object.values(FX)[0],check=(name,raw,expectTitle)=>{const o={};out.safety[name]=o;
 try{reset();localStorage.setItem(SAVEKEY,raw);ACT.cont();o.modal=$('#modal').hidden?null:$('#mt').textContent;o.untouched=localStorage.getItem(SAVEKEY)===raw;o.onTitle=$('#title').style.display!=='none'&&!S;close();
  if(!o.modal||!o.untouched||!o.onTitle)bad.push('safety:'+name)}catch(e){o.error=String(e);bad.push('safety:'+name)}};
check('damaged','{"v":1,"credits":',1);
const nw=JSON.parse(fresh);nw.v=SAVE_V+1;check('newer',JSON.stringify(nw),1);
const inc=JSON.parse(fresh);delete inc.ship;check('incomplete',JSON.stringify(inc),1);
const cr_=JSON.parse(fresh);cr_.v=1;delete cr_.ship.ammo;cr_.ship.up=null;check('crashing',JSON.stringify(cr_),1);out.safety.crashing.why=$('#mb').textContent.slice(0,90);out.safety.crashing.backup=localStorage.getItem(BAKKEY)===JSON.stringify(cr_);if(!/error while loading/.test(out.safety.crashing.why))bad.push('safety:crash-path');
reset();localStorage.removeItem(SAVEKEY);newGame();close();S.credits=4321;const code=encodeSave(JSON.stringify(S));
out.safety.codeRoundTrip=decodeSave(code)===JSON.stringify(S);if(!out.safety.codeRoundTrip)bad.push('safety:code');
out.failures=bad;return out})()"""
open(snip, 'w', encoding='utf-8').write(JS.replace('__FX__', json.dumps(fx)))
r = subprocess.run([sys.executable, os.path.join(here, 'run.py'), test, snip], capture_output=True, text=True, encoding='utf-8')
print(r.stdout.strip()); print(r.stderr.strip()) if r.stderr.strip() else None
if a.out: open(a.out, 'w', encoding='utf-8').write(r.stdout)
try:
    body = r.stdout[:r.stdout.rindex('}') + 1]; res = json.loads(body)
except Exception:
    sys.exit(1)
sys.exit(1 if r.returncode or res.get('failures') else 0)
