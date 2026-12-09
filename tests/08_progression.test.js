// Progression (levels, skills, roles, notes) and ships and outfitting.

T.req('PRG-1','PRG-5');
fresh();
T.eq(need(),150,'XP to level 2 = 80 + 70 × 1');
const tx=S.txp;addXP(150);
T.eq(S.level,2,'enough XP raises the captain level');
T.eq(S.txp-tx,trainAward(2),'each level grants training XP');
T.eq(trainAward(2),80+20*2,'training XP = 80 + 20 × level');
T.ok(S.notes.some(n=>/Promoted to captain level 2/.test(n)),'a note announces the level');
for(let i=0;i<30;i++)addXP(5000);
T.eq(S.level,MAXLV,'levels stop at the maximum');T.eq(MAXLV,12,'maximum level 12');

T.req('PRG-2');
T.ok(MILESTONES[4]&&/Drift/.test(MILESTONES[4])&&/role/i.test(MILESTONES[5])&&/Spire/.test(MILESTONES[10]),'milestone notes at levels 4, 5 and 10',MILESTONES);

T.req('PRG-3','PRG-5');
fresh();
T.eq([sneed(0),sneed(3)],[50,200],'each skill level needs 50 + 50 × level practice');
skillXP('trade',50);
T.eq(S.skills.trade,1,'practice raises a skill');
T.ok(S.notes.some(n=>/Trading rose to 1/.test(n)),'a note announces the skill level');
S.txp=500;ACT.train('gun','fill');
T.eq(S.skills.gun,1,'training XP can be spent on a skill');
T.ok(Object.values(SKILLS).every(s=>s.name&&s.desc),'every skill describes its effect and practice');
S.skills.pilot=10;skillXP('pilot',9999);T.eq(S.skills.pilot,10,'skills stop at 10');

T.req('PRG-4');
fresh();S.level=4;S.skills.trade=4;
ACT.role('merchant');T.ok(!modalOpen(),'no role before level 5');
S.level=5;ACT.role('merchant');T.match(mtitle(),/Merchant Prince/,'a role asks to confirm');press('Confirm');
T.eq(S.role,'merchant','the role is taken');T.eq(rank(),1,'rank 1 at level 5');
S.level=10;T.eq(rank(),2,'rank 2 at level 10');
S.skills.gun=4;S.credits=30000;ACT.role('commander');press('Confirm');
T.eq([S.role,S.credits],['commander',5000],'switching costs ₵25,000');
T.eq(Object.keys(ROLES).sort(),['admiral','broker','commander','merchant','pirate'],'five roles');
fresh();S.level=5;S.skills.smug=4;S.rep.vey=0;
T.ok(roleLock('broker').length>0,'Shadow Broker needs Syndicate +20');
T.ok(Object.values(SHIPS).filter(v=>v.line==='flagship').every(v=>v.role&&ROLES[v.role]),'every flagship belongs to a role');

T.req('SHP-1');
T.eq(Object.keys(SHIPS).length,24,'24 hulls');
fresh();
const t1=Object.keys(SHIPS).filter(k=>SHIPS[k].tier===1&&SHIPS[k].line!=='hybrid');
S.level=1;for(const k in S.skills)S.skills[k]=10;
T.ok(t1.every(k=>shipLock(k).length>0),'tier-1 hulls need captain level 2');
S.level=2;T.ok(t1.every(k=>!shipLock(k).some(x=>/level/i.test(x))),'and are open at level 2 with the skill');
S.level=12;for(const k in S.skills)S.skills[k]=2;
T.ok(t1.every(k=>shipLock(k).length>0),'tier-1 hulls need skill 3');

T.req('SHP-2');
T.ok(Object.values(SHIPS).every(v=>ARCH[v.arch]),'every hull has an archetype');
T.ok(Object.values(SHIPS).every(v=>(v.abil||[]).every(a=>ABIL[a])),'every ability is defined');

T.req('SHP-3','UX-2');
fresh();S.credits=200000;S.level=12;for(const k in S.skills)S.skills[k]=10;S.ship.up.pod=1;S.ship.spent=3000;
T.eq(tradeIn(),Math.round(SHIPS.mule.price*.6+3000*.5),'trade-in = 60% of hull price + 50% of upgrade spend');
const k2=Object.keys(SHIPS).find(k=>SHIPS[k].line==='hauler'&&SHIPS[k].tier===1);S.loc=SYS.find(s=>(SHIPS[k2].where||[]).includes(s.f)&&!s.hidden).id;
ACT.ship(k2);T.match(mtitle(),/Buy the/,'buying a ship asks first, with the price');press('Buy it');
T.eq([S.ship.type,Object.values(S.ship.up).filter(Boolean).length],[k2,0],'the new ship arrives without the old upgrades');
fresh();S.credits=1e6;S.level=12;for(const k in S.skills)S.skills[k]=10;S.cargo={ore:200};
const small=Object.keys(SHIPS).find(k=>SHIPS[k].hold+SHIPS[k].stash<200&&!shipLock(k).length);S.loc=SYS.find(s=>(SHIPS[small].where||[]).includes(s.f)&&!s.hidden).id;
ACT.ship(small);T.ok(!modalOpen()&&S.ship.type==='mule','a new hull must fit the current cargo');

T.req('SHP-4');
fresh();tab='ships';shipView='here';render();
T.match($('#dock').innerText,/Sold here/,'Ships tab: Sold here');
shipView='all';render();
T.ok(Object.values(SHIPS).every(v=>$('#dock').innerText.includes(v.name)),'All ships lists every hull');
const cmp=document.querySelector('[data-a^="cmp:"],[data-a^="compare:"]');
T.ok(!!cmp,'a Compare button');cmp&&cmp.click();T.match(mtitle()||'',/vs/,'Compare opens side by side');closeAll();

T.req('SHP-5');
T.eq(UPG.length,42,'42 modules');
T.eq(new Set(UPG.map(u=>u.cat)).size,7,'7 categories');
T.eq(upPrice({base:2000},0),2000,'level 1 costs the base price');
T.eq(upPrice({base:2000},1),Math.round(2000*Math.pow(2,1.6)/100)*100,'price = base × (level + 1)^1.6, rounded to ₵100');
fresh();S.credits=1e6;S.loc='ith';
const u=UPG.find(x=>x.where.includes('free')&&!x.uniq);
ACT.up(u.id);ACT.up(u.id);ACT.up(u.id);ACT.up(u.id);
T.eq(S.ship.up[u.id],3,'modules go up to level 3');
T.eq(slotsUsed(),3,'every level uses one slot');
const c3=S.credits;ACT.down(u.id);
T.eq(S.credits-c3,Math.round(upPrice(u,2)*.4),'removing refunds 40% of the last level');
const elsewhere=UPG.find(x=>!x.where.includes('free'));ACT.up(elsewhere.id);
T.ok(!S.ship.up[elsewhere.id],'modules are sold only at their factions\' ports');
S.ship.up={};S.ship.up.pod=1;
T.eq(stats().hold,SHIPS.mule.hold+Math.round(8*1.5),'class bonus: ×1.5 for the archetype\'s specialities (Cargo pod on a hauler)');
S.ship.up={};
fresh();S.credits=1e6;S.loc='ith';const cheap=UPG.filter(x=>x.where.includes('free')&&!x.uniq).slice(0,6);
for(const x of cheap)for(let i=0;i<3;i++)ACT.up(x.id);
T.ok(slotsUsed()<=stats().slots,'upgrades stop when the slots are full');

T.req('SHP-5a');
const uq=UPG.filter(x=>x.uniq);
T.eq(uq.length,10,'ten speciality modules');
T.ok(uq.every(x=>x.where.length===1&&x.where[0]===x.uniq),'each is sold only at its faction\'s ports');
T.eq(uq.map(x=>x.uniq).sort(),['choir','drift','helix','iron','kolva','lat','orr','red','unb','vey'],'the ten factions');
fresh();S.loc='kol';dock();closeAll();S.scenes=[];tab='yard';render();
T.match($('#dock').innerText,/Kolva Commons speciality|speciality/,'speciality cards are labelled');

T.req('SHP-6');
fresh();tab='yard';render();
const yt=$('#dock').innerText,i1=yt.indexOf('Services'),i2=yt.indexOf('Your Mule'),i3=yt.indexOf('Outfitting'),i4=yt.indexOf('Damage types');
T.ok(i1>=0&&i1<i2&&i2<i3&&i3<i4,'Shipyard order: Services, Your ship, Outfitting, Damage types',[i1,i2,i3,i4]);
T.match(yt,/Class bonus only/i,'a class-bonus filter');
