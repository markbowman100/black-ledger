// Supplies: crew, stores, daily use, restocking, warnings, distress rescues, begging, old saves.

T.req('SUP-1');
fresh();
T.eq(crewOf('mule'),2,'the Mule has a crew of 2');
const bySize=Object.keys(SHIPS).map(k=>[SHIPS[k].size,crewOf(k)]);
T.ok(bySize.every(([z,c])=>c===(z<=13?1:z<=20?2:z<=30?3:z<=45?4:5)),'crew comes from hull size (≤13 → 1 … >45 → 5)');
tab='ships';render();
T.match($('#dock').innerText,/Crew/,'ship cards show crew');
tab='yard';render();
T.match($('#dock').innerText,/Crew · stores\s*2 · 9 days/,'your ship panel shows crew and store days');

T.req('SUP-2');
T.eq([S.food,S.water,stats().foodMax],[18,18,18],'stores hold crew × 9 days of rations at Moderate');
S.ship.up.larder=1;
T.eq(stats().foodMax,24,'each Provision lockers level adds 3 days');
S.ship.up.larder=0;S.food=18;
T.ok(UPG.some(u=>u.id==='larder'&&u.base===2000),'Provision lockers cost ₵2,000 base');
S.ship.up.larder=2;fillStores();S.ship.up.larder=0;clampStores();
T.eq(S.food,18,'removing lockers trims the stores to fit');

T.req('SUP-3','SCR-4');
fresh();passDays(3);
T.eq([S.food,S.water,supLeft()],[12,12,6],'each day eats one ration per crew member of each');
S.food=1;S.cargo={food:2};passDays(1);
T.eq([S.food,S.cargo.food],[3,1],'when stores run short, a cargo unit (4 rations) is opened');
S.cargo={food:3};S.reserved={food:3};S.food=2;passDays(1);
T.eq(S.cargo.food,3,'cargo reserved for a contract is never eaten');
S.reserved={};
fresh();render();
T.match($('#hud').innerText,/SUPPLIES\s*9 days/i,'the HUD shows supplies in days');

T.req('SUP-4');
fresh();S.food=4;S.credits=5000;const c0=S.credits;
T.eq(rationP('food'),Math.max(1,Math.ceil(buyP('ith','food')/4)),'a ration costs the local food price ÷ 4');
ACT.restock('food');
T.eq([S.food,c0-S.credits],[18,14*rationP('food')],'Fill tops up food and charges per ration');
S.food=2;S.water=2;S.fuel=3;ACT.restock();
T.eq([S.food,S.water,S.fuel],[18,18,16],'Restock all fills food, water and fuel');
tab='yard';render();
T.match($('#dock').innerText,/Food\s*9\/9 days · crew of 2/,'the Shipyard shows Food and Water rows');
tab='nav';navSel=null;S.food=4;render();
T.match($('#dock').innerText,/Restock all/,'the Launch tab offers Restock all');
tab='market';render();
T.match($('#dock').innerText,/\bFuel\b/,'fuel is sold in the market');

T.req('SUP-5','UX-2');
fresh();
const longT=SYS.filter(x=>!dockBlock(x.id)&&x.id!=='ith'&&fuelCost(dist('ith',x.id))<=S.fuel).sort((a,b)=>dist('ith',b.id)-dist('ith',a.id))[0];
S.food=2;ACT.launch(longT.id);
T.eq(mtitle(),'Not enough supplies','launching short of food asks first');
T.match(mbody(),/Food lasts 1 day; the trip takes/,'it says how long food lasts');
T.match(mbody(),/once more/,'it says how many rescues are left');
press('Cancel');
T.ok(!F,'Cancel stays docked');
ACT.launch(longT.id);press('Go anyway');
T.ok(!!F,'Go anyway launches');endFlight();
fresh();S.fuel=0;S.food=0;S.water=0;S.cargo={dust:3};S.prev='ith';S.loc='dus';
portCaught(SYSM.dus,()=>{});
T.match(mbody(),/Fleeing would be catastrophic/,'with no port in reach, running from customs warns it would be catastrophic');
closeAll();endFlight();
fresh();S.prev='ith';S.loc='dus';
T.eq(fleeTarget('dus','ith').id,'ith','running from customs goes back to the previous port when supplies reach it');

T.req('SUP-6');
fresh();S.credits=10000;S.food=0;S.water=0;S.cargo={ore:8};passDays(4,'ith','dus');
T.eq([S.credits,S.cargo.ore,S.food,!!S.ended],[4000,2,6,false],'first time: a rescue takes 60% of credits and 75% of cargo and leaves 3 days of stores');
T.eq(rescuesLeft(),0,'no rescue left after one at Moderate');
T.ok(!!rescueMsg,'the rescue is announced');
showRescue();T.eq(mtitle(),'Distress call answered','"Distress call answered" dialog');closeAll();
S.food=0;S.water=0;passDays(2,'ith','dus');
T.ok(!!S.ended,'running out again ends the career');
T.match($('#epi').innerText,/LOST IN THE VOID/,'the void epilogue');
$('#epi').hidden=true;
fresh();S.fuel=0;S.cargo={fuel:7};const fc=fuelCost(dist('ith','dus'));ACT.launch('dus');closeAll();
T.eq([!!F,S.cargo.fuel||0],[true,7-fc],'fuel carried as cargo pays for the jump');endFlight();

T.req('SUP-7');
fresh();S.fuel=0;S.food=0;S.water=0;S.credits=0;ACT.beg();
T.ok(S.fuel>0&&S.food>0&&S.water>0,'begging also gives food and water');
fresh();delete S.food;delete S.water;normalise();
T.eq([S.food,S.water],[18,18],'saves from before supplies start with full stores');
