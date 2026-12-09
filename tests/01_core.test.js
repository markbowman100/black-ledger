// Core: title, new career, world data, docked screen, HUD, notes, dialogs, click dispatch, script scope, flight loop.

T.req('TEC-7');
T.ok(typeof window.S==='undefined'&&typeof window.F==='undefined'&&typeof window.ACT==='undefined'&&typeof window.SYS==='undefined','game state, data and actions are not on window');

T.req('SCR-1','PRD-1');
localStorage.clear();S=null;$('#title').style.display='';$('#dock').style.display='none';titleButtons();
const title=$('#title').innerText;
T.match(title,/Buy low, fly hard/i,'title shows the tagline');
T.ok($('#contBtn').hidden,'no Continue button without a save');
T.ok(document.querySelectorAll('#title .card').length>=4,'title shows the pillar cards');
T.match(title,/W|thrust/i,'title shows the flight controls');

T.req('DIF-1','SCR-1');
ACT.newgame();
T.eq(mtitle(),'Choose a difficulty','New career asks for a difficulty first');
press('Moderate');closeAll();S.scenes=[];
T.ok(S&&S.diff==='moderate'&&$('#title').style.display==='none','picking Moderate starts the career');
$('#title').style.display='';S=null;titleButtons();
T.ok(!$('#contBtn').hidden,'Continue appears once a save exists');
T.match($('#contBtn').textContent,/slot 1/,'Continue names its slot');

T.req('WLD-7');
fresh();
T.eq([S.credits,S.day,S.loc,S.ship.type,S.ship.hull,S.ship.sh,S.fuel,stats().fuelMax,S.level,S.txp],[3000,1,'ith','mule',100,40,16,16,1,150],'Moderate start: ₵3,000, day 1, New Ithaca, Mule 100/40, fuel 16/16, level 1, 150 training XP');
T.eq([S.rep.free,S.rep.red,S.rep.ash,S.rep.concord,S.rep.helix],[10,-10,-10,0,0],'starting standings');
T.range(S.events.length,1,5,'random events at the start');
T.range(S.gw.start,110,160,'Great War scheduled for day 110–160');

T.req('WLD-1');
T.eq(Object.keys(FACTIONS).length,14,'fourteen factions');
T.ok(Object.values(FACTIONS).some(f=>f.lawful)&&Object.values(FACTIONS).some(f=>!f.lawful),'some factions are lawful, some outlaw');
T.req('WLD-1a');
T.ok(Object.values(FACTIONS).every(f=>f.kind&&f.desc&&f.motto),'every faction has a kind, description and motto');
T.eq(FACTIONS.red.name,'Red Sun Free Crews','the Red Sun faction is the Free Crews');

T.req('WLD-2','UX-6');
T.eq(S.known,['free'],'only the Free Worlds are known at the start');
T.ok(!known('concord')&&fs('concord')==='Unknown faction','unknown factions display as "Unknown faction"');
S.loc='aur';dock();closeAll();S.scenes=[];
T.ok(known('concord'),'docking at a faction port makes it known');

T.req('WLD-3');
T.eq(SYS.length,41,'41 star systems');
T.ok(SYS.every(s=>s.x>=0&&s.x<=MAPW&&s.y>=0&&s.y<=920),'every system sits on the 1700×920 map');
T.ok(SYS.every(s=>FACTIONS[s.f]&&ECON[s.e]&&s.strict>=0.04&&s.strict<=0.95),'every system has an owner, economy and strictness 0.04–0.95');
T.ok(['quo','mir','cold'].every(id=>SYSM[id].f==='lat'&&SYSM[id].buy.cores>=2.2),'Lattice systems buy cores at a premium');

T.req('WLD-4');
const hid=SYS.filter(s=>s.hidden);
T.eq(hid.length,4,'four hidden systems');
S.level=1;T.ok(hid.every(h=>!vis().includes(h)),'hidden systems are off the map at level 1');
S.level=12;T.ok(hid.every(h=>vis().includes(h)),'all hidden systems appear by level 12');
S.level=5;T.ok(vis().some(x=>x.id==='drift')&&!vis().some(x=>x.id==='spz'),'The Drift appears at level 4+, Spire Zero not before level 10');
S.level=1;

T.req('WLD-5');
T.eq(GOODS.length,13,'13 goods');
T.eq(GOODS.filter(g=>!g.c).map(g=>g.id+':'+g.base).join(' '),'water:22 food:48 fuel:15 ore:65 mach:190 elec:270 meds:230 lux:430','legal goods and base prices');
T.eq(GOODS.filter(g=>g.c).map(g=>g.id+':'+g.base).join(' '),'stims:210 dust:320 arms:470 data:390 cores:950','contraband and base prices');

T.req('WLD-6');
T.eq(Object.keys(ECON).length,12,'12 economy types');
T.ok(ECON.agri.m.food===.55&&ECON.mining.m.ore===.5,'economy multipliers (agricultural food ×0.55, mining ore ×0.5)');

T.req('SCR-2','SCR-3');
fresh();
T.ok($('#dock').style.display!=='none'&&$('#hud').style.display!=='none','docked screen and HUD show');
T.ok(document.querySelector('#banner canvas, #banner, .banner')!=null,'station banner present');
const tabs=[...document.querySelectorAll('#tabs [data-a^="tab:"], .tabs [data-a^="tab:"]')].map(b=>b.dataset.a.split(':')[1]);
T.eq(tabs,['market','ships','yard','nav','bar','hq','log','cap'],'tabs in order: Market, Ships, Shipyard, Launch, Cantina, Factions, Missions, Captain');
for(const t of tabs)T.safe('render tab '+t,()=>tabText(t));
T.match(document.querySelector('[data-a="tab:cap"]').textContent,/•/,'Captain tab flags unspent training XP');

T.req('SCR-4');
let hud_=$('#hud').innerText;
T.match(hud_,/CREDITS[\s\S]*FUEL[\s\S]*HULL[\s\S]*CARGO/i,'HUD order: credits, fuel, hull, cargo');
T.match(hud_,/DAY[\s\S]*SHIP[\s\S]*LEVEL/i,'HUD shows day, ship and level');
S.fuel=3;hud();
T.match($('#hud').innerHTML,/var\(--bad\)/,'fuel gauge turns red under 25%');
S.fuel=16;

T.req('SCR-5','UX-4');
note('Test note one');render();
T.match($('#dock').innerText,/Test note one/,'notes show at the top of the panel');
ACT.tab('market');
T.ok(!/Test note one/.test($('#dock').innerText),'switching tabs clears the notes');

T.req('TEC-8');
fresh();tab='market';render();
const c0=S.credits;
const buyBtn=document.querySelector('[data-a^="buy:food:"]');
T.ok(!!buyBtn,'market buttons use data-a');
buyBtn&&buyBtn.click();
T.ok(S.credits<c0&&(S.cargo.food||0)>0,'clicking a data-a control runs its ACT handler');

T.req('SCR-7');
ACT.undock();
const pausedBefore=F&&F.paused;
K.up=true;modal('Test','<p>x</p>',[{label:'A'},{label:'B'}]);
T.ok(F.paused&&!pausedBefore,'a dialog pauses flight');
T.ok(!K.up,'a dialog releases held keys');
await sleep(60);
T.eq(document.activeElement&&document.activeElement.textContent,'A','the first enabled action takes focus');
closeAll();endFlight();

T.req('TEC-9','SCR-6');
fresh();ACT.undock();
const x0=F.p.x,y0=F.p.y;K.up=true;step(1);K.up=false;
T.ok(Math.hypot(F.p.x-x0,F.p.y-y0)>5,'update(dt) steps the flight headlessly (thrust moves the ship)');
T.safe('draw()',()=>draw());
T.ok(Array.isArray(F.toasts),'flight keeps a toast stack');
endFlight();

T.req('TEC-4','TEC-5');
fresh();
T.ok(!!localStorage.getItem('black-ledger-save-v1'),'docking saves to black-ledger-save-v1');
T.eq(savedSlot().v,SAVE_V,'the save records its version');
const realSet=Storage.prototype.setItem;Storage.prototype.setItem=function(){throw new DOMException('denied','SecurityError')};
T.safe('save with storage blocked',()=>save());
Storage.prototype.setItem=realSet;closeAll();
T.ok(true,'storage errors are swallowed');

T.req('SCR-8','PRD-3','PRD-4');
fresh();epilogue('lost',{from:'New Ithaca',to:'Dustfall'});
T.ok(!$('#epi').hidden&&$('#dock').style.display==='none','the epilogue replaces the docked screen');
T.match($('#epi').innerText,/LOST WITH ALL HANDS/,'losing the ship ends the career with an epilogue');
T.ok(!!document.querySelector('#epi [data-a="newgame2"]'),'the epilogue offers Start a new career');
T.eq(savedSlot(),null,'the ended career is gone from its slot (no respawn)');
$('#epi').hidden=true;
