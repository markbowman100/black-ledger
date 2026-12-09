// Difficulty: choosing a level, what each level changes, score, where it shows.

T.req('DIF-1');
localStorage.clear();S=null;$('#title').style.display='';titleButtons();
ACT.newgame();
T.eq(btnLabels(),['Relaxed','Moderate','Hard','Ironclad','Cancel'],'four levels and Cancel');
T.match(mbody(),/score ×1\.6/,'each level shows its score multiplier');
T.match(mbody(),/₵5,000 to start · 14 days of stores · 3 rescues/,'each level shows credits, stores and rescues');
press('Cancel');
T.ok($('#title').style.display!=='none'&&!S,'Cancel stays on the title');
ACT.newgame();press('Hard');closeAll();
T.eq(S.diff,'hard','the chosen level is stored on the career');
fresh();delete S.diff;normalise();
T.eq(S.diff,'moderate','saves from before difficulty load as Moderate');
fresh();S.credits=1e6;S.loc='ith';
ACT.restart();press('Erase and restart');
T.eq(mtitle(),'Choose a difficulty','Start over asks for a difficulty too');
press('Ironclad');closeAll();
T.eq(S.diff,'ironclad','restart takes the new level');

T.req('DIF-2','ECO-2','LAW-1');
const L={};
for(const k of DKEYS){fresh(k);S.fl.ith.lux=1;S.pr.ith.lux=0;S.fl.dus.lux=1;S.pr.dus.lux=0;S.events=[];const st=stats();
 L[k]={cr:S.credits,days:st.foodMax/st.crew,buy:buyP('ith','lux')/priceAt('ith','lux'),sell:sellP('dus','lux')/priceAt('dus','lux'),fuel:fuelPrice(),rep:repairPrice(),insp:inspectChance('mer'),left:rescuesLeft()};
 S.loc='ith';
 let rw=0,n=0;S.level=5;for(let i=0;i<30;i++)for(const c of genFreelance('ith')){rw+=c.reward;n++}L[k].rew=rw/n;
 S.ship.sh=0;S.ship.hull=100;startFlight('ith',null,{});hurtPlayer(20,'kin');L[k].dmg=100-S.ship.hull;endFlight();}
T.eq(DKEYS.map(k=>L[k].cr),[5000,3000,2000,1500],'starting credits');
T.eq(DKEYS.map(k=>L[k].days),[14,9,6,5],'store days');
T.eq(DKEYS.map(k=>+L[k].buy.toFixed(2)),[1.03,1.05,1.07,1.09],'buy spread −2% / 0 / +2% / +4%');
T.eq(DKEYS.map(k=>+L[k].sell.toFixed(2)),[.97,.95,.93,.91],'sell spread −2% / 0 / +2% / +4%');
T.eq(DKEYS.map(k=>L[k].fuel),[10,14,18,21],'fuel prices ×0.7 / 1 / 1.25 / 1.5');
T.eq(DKEYS.map(k=>L[k].rep),[4,6,8,9],'repair prices ×0.7 / 1 / 1.25 / 1.5');
T.ok(L.relaxed.insp<L.moderate.insp&&L.moderate.insp<L.hard.insp&&L.hard.insp<=L.ironclad.insp,'customs inspection odds rise with difficulty',DKEYS.map(k=>L[k].insp));
T.eq(DKEYS.map(k=>L[k].dmg),[15,20,24,27],'damage taken ×0.75 / 1 / 1.2 / 1.35');
T.ok(L.relaxed.rew>L.moderate.rew&&L.moderate.rew>L.hard.rew&&L.hard.rew>L.ironclad.rew,'mission rewards fall with difficulty',DKEYS.map(k=>Math.round(L[k].rew)));
T.eq(DKEYS.map(k=>L[k].left),[3,1,1,0],'distress rescues 3 / 1 / 1 / none');
for(const k of ['moderate','ironclad']){fresh(k);S.cargo={dust:5};caught({f:'concord',il:{goods:['dust']},who:'Officer',strict:.5,where:'port',onResolve(){},onRun(){}});L[k].fine=+btnLabels()[0].replace(/\D/g,'');closeAll()}
T.eq(L.ironclad.fine/L.moderate.fine,1.5,'customs fines ×1.5 on Ironclad');
fresh('relaxed');S.credits=10000;S.cargo={ore:10};S.food=0;S.water=0;passDays(1,'ith','dus');
T.eq([S.credits,S.cargo.ore,rescuesLeft()],[7000,6,2],'a Relaxed rescue takes 30% of credits and 40% of cargo');
fresh('ironclad');S.food=0;S.water=0;passDays(1,'ith','dus');
T.ok(!!S.ended,'on Ironclad, running out ends the career at once');$('#epi').hidden=true;
const enc=k=>{fresh(k);S.rep.red=-30;let c=0;for(let i=0;i<300;i++){startFlight('ith',null,{});F.to=SYS.find(x=>x.f==='red').id;F.from='gut';const before=F.ships.length;rollEncounter({});if(F.ships.some(x=>x.type==='raider'||x.type==='marauder'||x.type==='scav'))c++;closeAll();endFlight()}return c};
const er=enc('relaxed'),ei=enc('ironclad');
T.ok(ei>er,'pirates are met more often on Ironclad than on Relaxed',{relaxed:er,ironclad:ei});

T.req('DIF-3','END-3');
const sc={};for(const k of DKEYS){fresh(k);S.credits=0;sc[k]=score('retired')}
const base=sc.moderate;
T.ok(Math.abs(sc.hard/base-1.3)<.05&&Math.abs(sc.ironclad/base-1.6)<.05&&Math.abs(sc.relaxed/base-.6)<.05,'score ×0.6 / 1 / 1.3 / 1.6',sc);

T.req('DIF-4');
fresh('hard');tab='cap';render();
T.match($('#dock').innerText,/Hard difficulty · score ×1\.3 · 1 rescue left/,'the Captain tab shows the level and rescues left');
save();
T.match(slotInfo(readSlot(1)),/Hard/,'the Careers list shows the level');
epilogue('retired');
T.match($('#epi').innerText,/Difficulty\s*Hard/,'the epilogue shows the level');
T.match($('#epi').innerText,/×1\.3/,'the epilogue shows the multiplier');
T.eq(JSON.parse(localStorage.getItem('black-ledger-hall'))[0].d,'Hard','the hall of legends records the level');
$('#epi').hidden=true;
