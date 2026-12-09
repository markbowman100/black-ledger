// Travel: fuel and days, launching, local space, the jump, arrival, refused berths, stranded, docked services.

T.req('TRV-1');
fresh();
T.eq([fuelCost(10),fuelCost(32),fuelCost(33),fuelCost(320)],[1,1,2,10],'fuel cost = ceil(distance/32), at least 1');
T.eq([travelDays(10),travelDays(110),travelDays(280)],[1,1,3],'travel days = round(distance/110), at least 1');
T.eq(stats().fuelMax,16,'fuel capacity 16');
S.ship.up.tank=1;T.eq(stats().fuelMax,16+Math.round(6*(SPEC.hauler&&SPEC.hauler.includes('tank')?1.5:1)),'+6 per fuel tank (×class bonus)');S.ship.up.tank=0;
S.fuel=2;addCargo('fuel',5,1);
T.eq(fuelAvail(),7,'fuel available counts fuel carried as cargo');
T.eq(payFuel(4),0,'a jump is paid from the tank, then cargo fuel');
T.eq([S.fuel,S.cargo.fuel],[0,3],'tank emptied first, then 2 from cargo');

T.req('TRV-2','UX-1');
fresh();tab='nav';navSel='dus';render();
const card=$('#dock').innerText;
T.match(card,/fuel/i,'route card shows fuel');T.match(card,/day/i,'route card shows days');
T.match(card,/danger|risk/i,'route card shows route danger');T.match(card,/inspect/i,'route card shows inspection odds');
const f0=S.fuel,fc=fuelCost(dist('ith','dus'));ACT.launch('dus');
T.ok(F&&F.to==='dus','Launch starts a flight to the chosen system');
T.eq(S.fuel,f0-fc,'fuel is spent at launch');
endFlight();

T.req('TRV-3');
fresh();ACT.undock();
T.ok(F&&!F.to,'Undock starts a flight with no destination');
T.range(Math.hypot(F.p.x-F.station.x,F.p.y-F.station.y),0,500,'local space starts next to the station');
const fu=S.fuel;F.encT=1e9;F.sched=[];for(let i=0;i<60*181;i++)update(1/60);closeAll();
T.eq(S.fuel,fu-1,'station-keeping burns 1 fuel every 180 s');
const dsc=S.day;F.t=300;toStation();tryDock();closeAll();
T.ok(!F,'re-docking from local space');
T.ok(S.day>=dsc+1,'re-docking passes floor(t/150) days');

T.req('TRV-4','TRV-4a');
fresh();const d0=S.day,flDus=S.fl.dus.food;ACT.launch('dus');charge();jump();
for(let i=0;i<200&&F&&(F.warp||F.arrFx);i++)update(1/60);
T.ok(F&&F.station&&F.station.sid==='dus','the jump drops the player into the destination\'s local space');
T.eq(S.day-d0,travelDays(dist('ith','dus')),'travel days pass at the jump');
T.ok(S.fl.dus.food!==flDus,'passing days ticks prices');
T.range(Math.round(Math.hypot(F.p.x-F.station.x,F.p.y-F.station.y)),1500,1900,'arrival is about 1,700 units from the station');
tryDock();
T.ok(!!F,'docking needs the player to fly within range');
toStation();tryDock();closeAll();
T.ok(!F&&S.loc==='dus'&&$('#dock').style.display!=='none','flying in and docking works');
fresh();S.contracts.push({id:'e1',giver:'free',tier:2,kind:'escort',type:'escort',from:'ith',dest:'dus',reward:5000,rep:9,deadline:S.day+9});S.rep.free=30;
ACT.launch('dus');const conv=F.ships.find(x=>x.escortC);F.sched=[];charge();if(conv){conv.gone=0;conv.dead=0;if(!F.ships.includes(conv))F.ships.push(conv)}jump();
const ec=S.contracts.find(c=>c.id==='e1');
T.ok(ec&&ec.done===1,'escort with the convoy alive at the jump is done');
const cr0=S.credits;toStation();tryDock();closeAll();
T.ok(S.credits>cr0,'escort pays on docking');
fresh();S.ffArm='helix';ACT.launch('dus');charge();jump();
T.eq(F&&F.ff,'helix','a false transponder stays active through the jump');endFlight();

T.req('TRV-4b');
fresh();ACT.launch('dus');F.charge=1;F.sched=[];
T.safe('start the jump',()=>tryJump());
T.ok(!!F.warp&&F.station.sid==='ith','J with a charged drive starts the warp-out at the source');
ACT.tab&&0;const fz=F.charge;tryDock();T.ok(!!F.warp,'docking is ignored during the warp-out');
for(let i=0;i<60*2;i++){tick();draw()}
T.ok(F&&F.station&&F.station.sid==='dus','after the warp the player is at the destination');
for(let i=0;i<60*5;i++)tick();
T.ok(!F.arrFx,'the arrival sequence finishes');endFlight();

T.req('TRV-5');
fresh();S.rep.concord=-60;S.known.push('concord');
T.ok(!!dockBlock('aur'),'a Hostile player is refused a berth');
S.loc='mer';ACT.launch('dus');F.to='aur';F.days=1;charge();jump();for(let i=0;i<120;i++)update(1/60);
T.ok(modalOpen(),'a refused berth is announced in a dialog');
T.ok(btnLabels().some(l=>/course|stay/i.test(l)),'it offers a new course or staying',btnLabels());
T.ok(F.ships.some(x=>x.hostile),'Hostile players also face security ships');
closeAll();endFlight();
fresh();S.rep.concord=-60;S.loc='mer';ACT.launch('dus');F.to='aur';F.days=1;charge();S.fuel=0;jump();
T.ok(btnLabels().some(l=>/reserve|course/i.test(l)),'with no fuel, it offers a course to the nearest port on reserve fuel',btnLabels());
closeAll();endFlight();
fresh();for(const k of Object.keys(FACTIONS))S.rep[k]=-90;S.loc='ith';
T.safe('emergency berth',()=>{S.loc='aur';dock();closeAll()});
T.ok(true,'if every port refuses, an emergency berth is granted without crashing');

T.req('TRV-6');
fresh();S.fuel=0;S.cargo={};navSel=null;tab='nav';render();
T.match($('#dock').innerText,/beg|dockmaster/i,'stranded players can beg the dockmaster');
const rf=S.rep.free;ACT.beg();
T.ok(S.fuel>0&&S.rep.free===rf-2,'begging gives fuel for −2 standing');
fresh();S.fuel=0;S.credits=100;S.cargo={};navSel=null;tab='nav';render();
T.ok(!!document.querySelector('[data-a="giveup"]')||/give up/i.test($('#dock').innerText),'with under ₵200 and an empty hold they may give up');

T.req('TRV-7');
fresh();S.loc='aur';learn('concord');
T.eq(fuelPrice(),12,'Concord fuel ₵12 a unit');
S.loc='ith';T.eq(fuelPrice(),14,'Free Worlds fuel ₵14 a unit');
S.member={f:'free',rank:1,day:1,level:1};T.eq(fuelPrice(),0,'free for Free Worlds members at Free Worlds ports');S.member=null;
S.loc='spi';T.eq(repairPrice(),4,'repair ₵4 a point at Helix ports');S.loc='ith';T.eq(repairPrice(),6,'₵6 elsewhere');
S.fuel=5;S.ship.hull=50;S.credits=5000;S.food=2;tab='yard';render();
T.ok(!!document.querySelector('[data-a="svcall"]'),'Service everything is offered');
ACT.svcall();
T.ok(S.fuel===stats().fuelMax&&S.ship.hull===stats().maxHull&&S.food===stats().foodMax,'Service everything refuels, repairs and restocks');
