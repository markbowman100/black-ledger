#!/usr/bin/env python3
"""Headless combat balance sim. For each player ship, fight a wave of NPCs several times and report:
 dps      = incoming damage/sec with enemies made invulnerable (pure "how often am I hit")
 fightPct = damage taken as % of hull+shields in a real fight (turrets/drones fire automatically;
            forward guns are not aimed, so gun-only ships may time out at T seconds)
The player is invulnerable (damage is counted, not applied) and weaves to simulate flying.
Usage: combat_sim.py test.html '{"ships":["colossus","lancer"],"wave":["raider","raider","marauder"],
       "trials":4,"T":40,"level":8,"up":{}}'
Compare two builds by running it on both test copies."""
import sys, json
from playwright.sync_api import sync_playwright
JS = r"""(cfg)=>{window.requestAnimationFrame=()=>0;const out={};
for(const type of cfg.ships){const A=[],B=[];
 for(let trial=0;trial<cfg.trials;trial++)for(const mode of ['A','B']){
  newGame();S.level=cfg.level||8;S.ship.type=type;S.ship.up=cfg.up||{};const st0=stats();S.ship.hull=st0.maxHull;S.ship.sh=st0.maxSh;S.ship.ammo=st0.ammoMax;
  startFlight(S.loc,null,{});F.station=null;F.encT=1e9;F.p.x=0;F.p.y=0;
  let dmg=0;const oh=hurtPlayer;hurtPlayer=function(d,t){const h=S.ship.hull,s=S.ship.sh;oh(d,t);dmg+=(h-S.ship.hull)+(s-S.ship.sh);const st=stats();S.ship.hull=st.maxHull;S.ship.sh=st.maxSh};
  cfg.wave.forEach((k,i)=>{const s=spawnShip(k,NPC[k].f,i/cfg.wave.length*6.28,520);hostilize(s);if(mode==='A'){s.hull=s.mh=1e9}});
  let t=0,dt=1/60;for(;t<cfg.T;t+=dt){K.up=true;K.left=Math.floor(t/2)%2===0;K.right=!K.left;update(dt);if(mode==='B'&&!F.ships.some(x=>x.hostile&&!x.dead&&!x.gone))break}
  hurtPlayer=oh;const ehp=st0.maxHull+st0.maxSh;
  if(mode==='A')A.push(dmg/cfg.T);else B.push({pct:dmg/ehp,t});F=null}
 const av=a=>a.reduce((x,y)=>x+y,0)/a.length;S.ship.type=type;const st=stats();
 out[type]={size:st.size,ehp:st.maxHull+st.maxSh,dps:+av(A).toFixed(1),fightPct:+(100*av(B.map(b=>b.pct))).toFixed(1),fightT:+av(B.map(b=>b.t)).toFixed(1)}}
return out}"""
html, cfg = sys.argv[1], json.loads(sys.argv[2])
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + __import__('os').path.abspath(html)); pg.wait_for_timeout(300)
    r = pg.evaluate("([js,cfg])=>window.__ev('('+js+')')(cfg)", [JS, cfg])
    print(json.dumps(r, indent=1))
    if errs: print('PAGE ERRORS:', errs, file=sys.stderr); sys.exit(1)
