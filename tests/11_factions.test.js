// Factions: relations, conflicts and war prices, diplomacy, enlistment, the Great War, espionage, the five newest factions.

T.req('DIP-1');
fresh();
T.eq(relOf('concord','helix'),55,'Concord–Helix start allied at +55');
T.ok(Object.keys(FACTIONS).every(a=>Object.keys(FACTIONS).every(b=>relOf(a,b)>=-100&&relOf(a,b)<=100)),'relations stay within −100…100');
addRel('concord','helix',-10);passDays(2);
T.near(relOf('concord','helix'),46,1e-9,'relations drift back 0.5 a day');
T.eq([40,15,0,-15,-60].map(v=>relLabel(v)[0]),['Allied','Friendly','Neutral','Tense','Hostile'],'relation labels');
T.ok(allies('concord').includes('helix'),'allies are factions at +40 or more');

T.req('DIP-2');
fresh();S.conflicts=[];
const war=(type,a,b)=>{S.conflicts=[];ZC={};startConflict(a,b,type);const c=S.conflicts[0];c.start=S.day-40;c.until=S.day+5;ZC={};const z=zoneOf(c);return{c,fr:[...z.front][0],nr:[...z.near][0]}};
let w=war('war','concord','red');
T.near(conflictMult(w.fr,'water'),1.75,.01,'open war: core goods (water) ×1.75 at the front');
T.near(conflictMult(w.fr,'fuel'),1.75,.01,'fuel is a core war good');
T.near(conflictMult(w.fr,'mach'),1.375,.01,'every other good takes half the rise');
T.ok(w.nr&&conflictMult(w.nr,'water')>1&&conflictMult(w.nr,'water')<1.4,'near the front: about a third of the effect');
S.loc=w.fr;const ff=fuelPrice();S.conflicts=[];ZC={};const f0=fuelPrice();
T.near(ff/f0,1.4,.1,'fuel at the front costs +40% in open war');
w=war('feud','concord','red');T.near(conflictMult(w.fr,'meds'),1.55,.01,'blood feud ×1.55 on medicine');
w=war('trade','concord','red');T.ok(w.c.goods.length>=2&&w.c.goods.length<=3,'trade war hits 2–3 goods');
T.near(conflictMult(w.fr,w.c.goods[0]),1.4,.01,'trade war ×1.4');
S.conflicts=[];ZC={};startConflict('concord','red','war');S.conflicts[0].start=S.day;ZC={};const early=conflictMult([...zoneOf(S.conflicts[0]).front][0],'water');
T.range(early,1.1,1.3,'war prices start at about 25% strength');
fresh();S.conflicts=[];for(let i=0;i<400;i++){passDays(1);if(S.conflicts.length>3)break}
T.ok(S.conflicts.length<=3,'at most 3 conflicts at once');
fresh();S.conflicts=[];startConflict('concord','red','trade');const k=pkey('concord','red'),rb=relOf('concord','red');S.conflicts[0].until=S.day-1;passDays(1);
T.near(relOf('concord','red'),Math.min(100,rb+5),1,'a ceasefire improves relations by 5');

T.req('DIP-3','UX-1');
fresh();learn('concord');S.loc='aur';dock();closeAll();S.scenes=[];S.rep.concord=10;
const opts=dipOptions('concord');
T.ok(opts.length>5,'diplomacy offers many options');
T.ok(opts.every(o=>o.od==null||(o.od>=0&&o.od<=1)),'each option shows its odds');
const gift=opts.find(o=>o.k==='gift:1000');
T.ok(!!gift&&gift.cost===1000,'a ₵1,000 gift');
S.credits=10000;const r=S.rep.concord;dipDo('concord','gift:1000');closeAll();
T.ok(S.rep.concord>r,'a gift raises standing');
const g2=giftVal('concord','s');dipDo('concord','gift:1000');closeAll();
T.ok(giftVal('concord','s')<=g2,'gifts have diminishing returns');
tab='hq';hqView='dip';dipSel='concord';T.safe('render diplomacy',()=>render());
T.match($('#dock').innerText,/in person|hologram|text/i,'the channel is shown');

T.req('DIP-4');
fresh();S.rep.free=25;S.level=5;const rivals=rivalsOf('free'),rr=rivals.map(f=>S.rep[f]);
enlist('free');closeAll();S.scenes=[];
T.eq(S.member.rank,2,'Officer rank at captain level 4–7');
T.ok(rivals.every((f,i)=>S.rep[f]===Math.max(-100,rr[i]-8)),'enlisting costs −8 with each rival');
S.day+=25;const rf=S.rep.free;resign(false);closeAll();S.scenes=[];
T.eq(rf-S.rep.free,30,'resigning costs −30');
fresh();S.rep.free=25;enlist('free');S.day+=5;resign(false);closeAll();S.scenes=[];
T.ok(S.bounties.some(b=>b.f==='free'),'resigning within 20 days brings a desertion bounty');
const riv=rivalsOf('free')[0];S.rep[riv]=30;enlist(riv);closeAll();S.scenes=[];
T.ok(S.rep.free<=-60,'joining a rival within 30 days is treason');
fresh();S.rep.free=25;enlist('free');closeAll();S.scenes=[];S.rep.free=-5;dock();closeAll();
T.ok(!S.member,'expelled when standing falls below 0');

T.req('DIP-5');
fresh();S.gw.start=S.day+20;passDays(1);
T.ok(S.notes.some(n=>/blocs are arming/.test(n)),'the Great War is announced about 20 days ahead');
S.gw.start=S.day;gwDay();
T.eq(S.gw.state,'active','the war starts on its day');
T.eq(BLOC.co,['concord','helix','choir'],'Coalition');T.eq(BLOC.up,['red','vey','ash'],'Uprising');
T.ok(S.conflicts.filter(c=>c.gw).length===3,'three war fronts');
T.eq(S.gw.end-S.day,60,'lasts up to 60 days');
const W0=S.gw.W;addWar('co',10);T.ok(S.gw.W>W0,'contributions move the balance');
S.gw.W=55;gwDay();T.ok(S.own.gut==='concord','at +50 the Coalition captures its first named system');
S.gw.W=99;gwDay();T.eq([S.gw.state,S.gw.winner],['over','co'],'the war ends at ±99 with a winner');
S.gw={state:'active',W:10,end:S.day,contrib:{},join:{}};gwDay();T.eq(S.gw.winner,'none','no winner unless the balance is beyond ±15');

T.req('DIP-6');
fresh();S.loc='gut';dock();closeAll();S.scenes=[];S.skills.smug=10;
withRandom(0,()=>spyDo('steal','patrol'));
T.ok((S.spyI||[]).length===1,'stealing intel succeeds on a good roll');
const n1=S.spyI.length;withRandom(0,()=>spyDo('steal','patrol'));
T.eq(S.spyI.length,n1,'once a day per port');
T.ok(S.spyI[0].until===S.day+20,'intel lasts 20 days');
tab='bar';barView='covert';T.safe('render covert ops',()=>render());
T.match($('#dock').innerText,/Covert|transponder|sweep/i,'Cantina › Covert ops');
S.susp={concord:50};passDays(5);T.eq(S.susp.concord,45,'suspicion falls 1 a day');

T.req('WLD-3','UX-6');
const NEW=['drift','kolva','cov','unb','lat'],errs=[];
fresh();S.credits=500000;S.level=12;S.fuel=99;
for(const f of NEW)for(const x of SYS.filter(x=>x.f0===f)){S.loc=x.id;try{dock();closeAll();S.scenes=[];for(const t of ['market','ships','nav','yard','bar','hq','log','cap']){tab=t;render()}}catch(e){errs.push(x.id+': '+e.message)}
 if(GOODS.some(g=>!isFinite(buyP(x.id,g.id))||!isFinite(sellP(x.id,g.id))))errs.push(x.id+': bad price')}
T.eq(errs,[],'every port of the five newest factions docks, prices and renders');
