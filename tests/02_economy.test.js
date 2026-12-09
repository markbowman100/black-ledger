// Economy: prices, spread, the buy-back invariant, banned goods, market buttons, cost basis, fences, events, intel, net worth.

T.req('ECO-1');
fresh();
const sid='dus',g='food';
S.fl[sid][g]=1;S.pr[sid][g]=0;S.events=[];S.conflicts=[];
T.near(priceAt(sid,g),G[g].base*ECON[SYSM[sid].e].m[g],0.01,'price = base × economy multiplier when fluctuation is 1 and no pressure');
S.fl[sid][g]=1.2;T.near(priceAt(sid,g),G[g].base*ECON[SYSM[sid].e].m[g]*1.2,0.01,'local fluctuation multiplies the price');
S.fl[sid][g]=1;S.pr[sid][g]=10;T.near(priceAt(sid,g),G[g].base*ECON[SYSM[sid].e].m[g]*1.12,0.01,'trade pressure moves the price 1.2% per unit');
S.pr[sid][g]=200;T.near(priceAt(sid,g),G[g].base*ECON[SYSM[sid].e].m[g]*1.9,0.01,'pressure clamps at ×1.9');
S.pr[sid][g]=10;passDays(1);T.near(S.pr[sid][g],8.5,0.01,'pressure decays 15% a day');
S.events=[{t:'shortage',sys:sid,good:g,until:S.day+5}];S.pr[sid][g]=0;S.fl[sid][g]=1;
T.near(priceAt(sid,g),G[g].base*ECON[SYSM[sid].e].m[g]*1.6,0.01,'a shortage multiplies the price by 1.6');
S.events=[{t:'glut',sys:sid,good:g,until:S.day+5}];
T.near(priceAt(sid,g),G[g].base*ECON[SYSM[sid].e].m[g]*.6,0.01,'a glut multiplies the price by 0.6');
S.events=[];
T.ok(SYS.every(s=>GOODS.every(x=>{const p=priceAt(s.id,x.id);return isFinite(p)&&p>0})),'every price at every port is a positive number');
for(let d=0;d<40;d++)passDays(1);
T.ok(SYS.every(s=>GOODS.every(x=>S.fl[s.id][x.id]>=.75&&S.fl[s.id][x.id]<=1.3)),'fluctuation stays within 0.75–1.3 as days pass');

T.req('ECO-2');
fresh();S.skills.trade=0;
T.near(tb(),0,1e-9,'no trade bonus at Trading 0');
const p0=priceAt('ith','ore');
T.eq(buyP('ith','ore'),Math.round(p0*1.05),'buy = price × 1.05 with no bonus');
S.skills.trade=10;
T.range(tb(),.037,.04,'trade bonus approaches 4% at Trading 10');
const tbs=[0,3,5,10].map(l=>{S.skills.trade=l;return +(tb()*100).toFixed(1)});
T.eq(tbs,[0,2.4,3.1,3.8],'trade bonus curve: Trading 3 → 2.4%, 5 → 3.1%, 10 → 3.8%');
S.skills.trade=0;tab='market';render();
T.match($('#dock').innerText,/bonus/i,'the Market tab shows the live trade bonus');

T.req('ECO-2b');
let worst=-1e9,worstAt=null;
for(const lv of [0,5,10])for(const x of GOODS)for(const s of SYS){if(!canBuyHere(s.id,x.id))continue;
 fresh();S.credits=1e7;S.skills.trade=lv;S.loc=s.id;const c=S.credits;ACT.buy(x.id,'20');ACT.sell(x.id,'all');const v=S.credits-c;if(v>worst){worst=v;worstAt=[lv,x.id,s.id]}}
T.ok(worst<0,'buying and selling back at the same port always loses money (every good, port, Trading 0/5/10)',{worst,worstAt});
fresh();S.credits=1e7;S.skills.trade=10;S.skills.smug=10;S.level=10;S.role='broker';S.member={f:'vey',rank:2,day:1,level:10};S.rep.vey=60;S.loc='drift';
const cb=S.credits;ACT.buy('cores','20');ACT.sell('cores','all');
T.ok(S.credits<cb,'the same holds for a rank-2 Shadow Broker Syndicate member at The Drift');

T.req('ECO-2a');
fresh();addCargo('dust',1,100);
const base=sellP('aur','dust');S.member={f:'vey',rank:1,day:1,level:1};
T.near(sellP('aur','dust')/base,1.15,0.02,'Syndicate members get ×1.15 selling banned goods through the fence');

T.req('ECO-3');
fresh();S.loc='aur';S.credits=1e5;
T.ok(!canBuyHere('aur','dust'),'Dreamdust is banned at Aurelia');
ACT.buy('dust','5');
T.eq(S.cargo.dust||0,0,'banned goods cannot be bought');
addCargo('dust',3,100);const cc=S.credits;ACT.sell('dust','all');
T.ok(S.credits>cc&&!S.cargo.dust,'banned goods can be sold to the fence');

T.req('ECO-4');
fresh();tab='market';render();
const acts=[...document.querySelectorAll('#dock [data-a^="buy:food:"],#dock [data-a^="sell:food:"]')].map(b=>b.dataset.a);
T.ok(['buy:food:1','buy:food:5','buy:food:max'].every(a=>acts.includes(a)),'Buy 1 · 5 · Max',acts);
S.credits=1e5;ACT.buy('food','2');
T.ok(!!document.querySelector('#dock [data-a="sell:food:1"]')&&!!document.querySelector('#dock [data-a="sell:food:all"]'),'Sell 1 · All once carried');
S.cargo={};S.cost={};
S.credits=1e5;ACT.buy('food','max');
T.eq(used(),cap(),'Buy Max fills the free hold');
S.cargo={};S.cost={};S.credits=100;ACT.buy('food','max');
T.ok(S.credits>=0&&S.credits<buyP('ith','food'),'Buy Max stops when credits run out');
fresh();S.loc='spi';render();
T.match($('#dock').innerText,/Contraband/,'contraband sits under a Contraband divider');
fresh();addCargo('ore',5,10);S.reserved.ore=5;ACT.sell('ore','all');
T.eq(S.cargo.ore,5,'cargo under contract cannot be sold');

T.req('ECO-5');
fresh();S.credits=1e5;
S.loc='ith';ACT.buy('food','5');const avg=S.cost.food;
T.ok(avg>0,'the hold records the average price paid');
const xp0=S.xp,prof0=S.stats.profit,sx0=S.sxp.trade;S.loc='dus';S.fl.dus.food=1.3;ACT.sell('food','all');
T.ok(S.stats.profit>prof0&&S.xp>xp0&&S.sxp.trade>sx0,'profit on sale feeds XP, Trading practice and the profit stat');
tab='market';S.loc='ith';ACT.buy('food','2');render();
T.match($('#dock').innerText,/paid|avg/i,'the market shows what you paid');

T.req('ECO-6');
fresh();S.loc='aur';learn('vey');addCargo('dust',10,10);const v0=S.rep.vey;
for(let i=0;i<4;i++)ACT.sell('dust','1');
T.eq(S.rep.vey-v0,1,'selling contraband gives +1 Syndicate standing, once per good per port per day');
S.day++;ACT.sell('dust','1');
T.eq(S.rep.vey-v0,2,'and again the next day');
fresh();const redp=SYS.find(s=>s.f==='red').id;S.loc=redp;addCargo('arms',3,1);const r0=S.rep.red;ACT.sell('arms','1');
T.eq(S.rep.red-r0,3,'arms sold at a Red Sun port: +1 +2 Free Crews');
fresh();S.loc='quo';addCargo('cores',3,1);const l0=S.rep.lat;ACT.sell('cores','1');
T.eq(S.rep.lat-l0,2,'cores sold at a Lattice port: +2 Lattice');
S.loc='orb';const l1=S.rep.lat;ACT.sell('cores','1');
T.eq(S.rep.lat-l1,-1,'cores sold elsewhere: −1 Lattice');

T.req('ECO-7');
fresh();S.events=[];
let maxEv=0;for(let d=0;d<200;d++){passDays(1);maxEv=Math.max(maxEv,S.events.length)}
T.range(maxEv,1,5,'events come and go, never more than 5 at once');
const durOk=S.events.every(e=>e.until-S.day<=11);
T.ok(durOk,'events last at most 11 days');
T.ok(S.events.every(e=>e.t!=='crackdown'||FACTIONS[SYSM[e.sys].f].lawful),'crackdowns only at lawful ports');
S.events=[{t:'shortage',sys:'dus',good:'food',until:S.day+5}];S.loc='ith';ACT.tab('bar');barView='news';render();
T.match($('#dock').innerText,/Dustfall: shortage of food/i,'events are listed under Cantina › News');

T.req('ECO-8');
fresh();S.intel={};snapIntel();
T.ok(S.intel.ith&&S.intel.ith.p.food>0,'visiting a port records its prices');
S.intel.dus={day:1,p:Object.fromEntries(GOODS.map(x=>[x.id,priceAt('dus',x.id)*1.5]))};
tab='nav';navSel='dus';render();
T.match($('#dock').innerText,/margin|intel|profit/i,'the Launch tab shows trade margins to the selected port');

T.req('ECO-9');
fresh();addCargo('ore',4,999);
T.eq(netWorth(),S.credits+tradeIn()+4*65,'net worth = credits + trade-in + cargo at base price');
