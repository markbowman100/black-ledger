// Customs, patrols and the law: inspection and detection odds, docking outcomes, getting caught, convictions,
// outlaw ports, patrols, standing labels, bounties, fixers.

T.req('LAW-1');
fresh();learn('concord');S.rep.concord=0;S.events=[];S.conflicts=[];
const st=strictOf('aur');
T.near(inspectChance('aur'),clamp(st,.03,.98),1e-9,'inspection = strictness at standing 0');
S.rep.concord=50;T.near(inspectChance('aur'),clamp(st*(1-50/250),.03,.98),1e-9,'× (1 − standing/250)');
S.rep.concord=-30;T.near(inspectChance('aur'),clamp(st*(1+30/250)+.2,.03,.98),1e-9,'+0.2 when Suspect or worse');
S.rep.concord=0;S.codes={concord:S.day+3};T.near(inspectChance('aur'),clamp(st*.5,.03,.98),1e-9,'stolen patrol codes halve it');S.codes={};
S.member={f:'concord',rank:1,day:1,level:1};T.eq(inspectChance('aur'),0,'Concord members are never inspected at Concord ports');S.member=null;
T.eq(inspectChance('gut'),0,'outlaw ports never inspect');
S.events=[{t:'crackdown',sys:'aur',good:'food',until:S.day+5}];
T.near(strictOf('aur'),Math.min(.97,SYSM.aur.strict+.25),1e-9,'a crackdown adds 0.25 strictness');S.events=[];
T.ok(SYS.every(s=>{const c=inspectChance(s.id);return c===0||(c>=.03&&c<=.98)}),'inspection odds are clamped to 3%–98%');

T.req('LAW-2');
fresh();
T.eq(detectChance(0),0,'nothing banned, nothing to find');
const sv=stats(),k=(1-sv.conceal);
T.near(detectChance(sv.stash),1-Math.pow(1-.04*k,sv.stash),1e-9,'units in the stash are found at 4% each');
T.near(detectChance(sv.stash+3),1-Math.pow(1-.35*k,3)*Math.pow(1-.04*k,sv.stash),1e-9,'exposed units at 35% each');
S.skills.smug=5;T.ok(detectChance(6)<1-Math.pow(1-.35*k,6-sv.stash)*Math.pow(1-.04*k,sv.stash),'Smuggling skill lowers detection');

T.req('LAW-3');
fresh();S.loc='aur';learn('concord');addCargo('dust',2,1);let sm=S.stats.smuggled;
withRandom(.999,()=>customs(SYSM.aur,()=>{}));
T.eq(S.stats.smuggled,sm+2,'no inspection: contraband counts as smuggled');
fresh();S.loc='aur';learn('concord');const r0=S.rep.concord;
withRandom(0,()=>customs(SYSM.aur,()=>{}));
T.eq(S.rep.concord,r0+1,'inspected with a clean hold: +1 standing');
fresh();S.loc='aur';learn('concord');addCargo('dust',2,1);
withRandom(0,()=>customs(SYSM.aur,()=>{}));
T.eq(mtitle(),'Contraband found','detection opens "Contraband found"');closeAll();endFlight();

T.req('LAW-4','UX-1');
const caughtAt=(f,good,q)=>{fresh();S.loc=SYS.find(s=>s.f===f&&!s.hidden).id;learn(f);addCargo(good,q,1);S.credits=20000;portCaught(SYSM[S.loc],()=>{})};
caughtAt('concord','dust',4);
T.match(mbody(),/Surrender[\s\S]*Bribe[\s\S]*Gun the engines/,'the choices and their penalties are shown');
T.match(mbody(),/% chance/,'bribe odds are shown');
const fine=Math.round(4*320*.5+200),cv=S.stats.caught,rc=S.rep.concord,crs=S.credits;
press('Surrender');
T.eq([S.cargo.dust||0,crs-S.credits,S.rep.concord-rc,S.stats.caught-cv],[0,fine,-8,1],'Surrender: seized, fine 50% of base value + ₵200, −8, +1 conviction');
endFlight();
caughtAt('concord','dust',4);const rb=S.rep.concord;withRandom(.999,()=>press('Bribe'));
T.eq([S.cargo.dust||0,S.rep.concord-rb,S.stats.caught],[0,-18,1],'failed bribe: seized, −18, conviction');
endFlight();
caughtAt('concord','dust',4);const cb2=S.credits;withRandom(0,()=>press('Bribe'));
T.eq([S.cargo.dust,S.stats.caught],[4,0],'successful bribe clears it');
endFlight();
caughtAt('concord','dust',4);const rr=S.rep.concord;press('Gun the engines');
T.eq([S.cargo.dust,S.rep.concord-rr,!!(F&&F.escape)],[4,-15,true],'Run: keep the cargo, −15, pursuit');
endFlight();
fresh();S.loc='aur';learn('concord');let m=null;while(!m)m=genM('ith','deliver',1);m.good='dust';m.qty=2;S.contracts.push(m);addCargo('dust',2,1);S.reserved.dust=2;
confiscate(['dust']);
T.eq(S.contracts.length,0,'seizure fails a delivery carrying that good');
fresh();S.role='broker';S.level=5;S.loc='aur';learn('concord');addCargo('dust',2,1);portCaught(SYSM.aur,()=>{});
T.ok(btnLabels().some(l=>/Lose the manifest/.test(l)),'a Shadow Broker can lose the manifest');
press('Lose the manifest');T.eq([S.cargo.dust,S.stats.caught],[2,0],'losing the manifest has no consequences');endFlight();

T.req('LAW-5');
fresh();S.stats.caught=4;S.loc='aur';learn('concord');addCargo('dust',1,1);portCaught(SYSM.aur,()=>{});press('Surrender');
T.ok(S.notes.some(n=>/Five convictions/.test(n)),'the fifth conviction warns');
endFlight();S.stats.caught=6;dock();
T.match($('#epi').innerText,/LIFE IN A CELL/,'six convictions end the career in prison');$('#epi').hidden=true;

T.req('LAW-6');
fresh();S.loc='gut';learn('vey');S.rep.vey=-30;S.level=3;const cf=S.credits;customs(SYSM.gut,()=>{});
T.eq(cf-S.credits,700,'outlaw dock bosses take ₵400 + ₵100/level below −20');
fresh();S.loc='gut';learn('vey');const cg=S.credits;addCargo('dust',5,1);customs(SYSM.gut,()=>{});
T.eq([cg-S.credits,S.cargo.dust],[0,5],'outlaw ports have no customs');

T.req('LAW-7');
fresh();learn('concord');addCargo('dust',2,1);ACT.undock();const g1=[spawnShip('cutter','concord',0,600)];patrolHail(g1,'concord');
T.match(mbody()+btnLabels().join('|'),/Comply with the scan/,'a patrol offers a scan');
T.ok(btnLabels().some(l=>/Expedite/.test(l))&&btnLabels().some(l=>/Run/i.test(l)),'or expedite with a bribe, or run',btnLabels());
closeAll();endFlight();
fresh();learn('concord');S.rep.concord=-45;ACT.undock();patrolHail([spawnShip('cutter','concord',0,600)],'concord');
T.match(mbody(),/wanted/i,'Wanted players are ordered to surrender');
closeAll();endFlight();
fresh();learn('concord');S.member={f:'concord',rank:2,day:1,level:5};ACT.undock();patrolHail([spawnShip('cutter','concord',0,600)],'concord');
T.ok(!modalOpen(),'officer-rank members are waved through');endFlight();

T.req('LAW-8');
T.eq([-50,-40,-20,0,20,50].map(v=>standing(v)[0]),['Hostile','Wanted','Suspect','Neutral','Friendly','Allied'],'standing labels and thresholds');
fresh();addRep('free',500);T.eq(S.rep.free,100,'standing clamps at 100');addRep('free',-500);T.eq(S.rep.free,-100,'and at −100');

T.req('LAW-9');
fresh();S.bounties=[{id:'b1',f:'concord',amount:2000,until:S.day+2}];learn('concord');
passDays(3);dock();closeAll();
T.eq(S.bounties.length,0,'bounties lapse once their day has passed (checked on docking)');
fresh();learn('concord');S.bounties=[{id:'b1',f:'concord',amount:2000,until:S.day+20}];S.loc='aur';S.credits=5000;ACT.paybounty('b1');
T.eq([S.bounties.length,S.credits],[0,3000],'a bounty can be settled at that faction\'s ports');
fresh();learn('concord');S.bounties=[{id:'b1',f:'concord',amount:2000,until:S.day+20}];S.loc='gut';S.credits=5000;ACT.paybounty('b1');
T.eq(S.credits,5000-2500,'or through a Syndicate fixer for 25% more');
fresh();S.bounties=[{id:'b1',f:'concord',amount:2000,until:S.day+20}];ACT.undock();T.safe('bounty hunters spawn',()=>bountyHunt(0));
T.ok(F.ships.some(x=>x.type==='hunter'),'bounties spawn faction hunters');closeAll();endFlight();

T.req('LAW-10');
fresh();learn('concord');S.rep.concord=-40;S.loc='gut';S.credits=10000;
T.eq(fixerP('concord'),90*40+500,'fixer price ₵(90 × −standing + 500)');
ACT.fixer('concord');
T.eq([S.rep.concord,S.credits],[-10,10000-4100],'a fixer resets standing to −10');
S.rep.concord=-40;S.role='broker';S.level=10;
T.ok(fixerP('concord')===Math.round(4100*(isR('broker',2)?.5:1)),'half price for a rank-2 Shadow Broker');
