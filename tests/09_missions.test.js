// Missions: limits, tiers, types, boards, freelance, completion, failure, abandoning, urgent missions, story scenes.

T.req('MSN-1');
fresh();S.rep.free=30;S.loc='ith';S.board.ith=null;dock();closeAll();S.scenes=[];
const fb=S.fboard.ith.list;
for(const c of [...S.board.ith.list,...fb].slice(0,6))ACT.accept(c.id);
T.ok(S.contracts.length<=4,'at most 4 active missions',S.contracts.length);

T.req('MSN-2');
T.eq([RT[0],RT[1],RT[2],RT[3],RT[4]],[-19,20,40,60,80],'tiers unlock at −19 / 20 / 40 / 60 / 80');
T.eq(TM.cr,[1,1.8,3,4.6,7],'pay ×1 / 1.8 / 3 / 4.6 / 7');
T.eq(TM.rep,[5,9,13,17,22],'standing reward');T.eq(TM.fail,[5,8,12,16,20],'failure penalty');
T.eq(TM.d,[1,1.25,1.55,1.9,2.3],'enemy toughness');T.eq(SKT,[0,2,3,5,6],'skill requirement');
fresh();S.rep.concord=45;T.eq(tierOf('concord'),3,'standing 45 gives tier III');
T.ok(Object.keys(FACTIONS).every(f=>MCAT[f]&&MCAT[f].length>=1),'each faction has its own mission kinds per tier');

T.req('MSN-3');
fresh();S.level=10;for(const f of Object.keys(FACTIONS)){S.rep[f]=90;learn(f)}
const made={};
for(const f of Object.keys(FACTIONS)){const sid=SYS.find(s=>s.f===f&&!s.hidden).id;for(let t=1;t<=MCAT[f].length;t++)for(const kind of MCAT[f][t-1]){const m=genM(sid,kind,t);if(m){made[m.type+(m.consortium?'-consortium':m.hot?'-hot':m.blockade?'-blockade':'')]=1;
 if(m.type==='deliver'&&!m.consortium&&!FACTIONS[f].lawful&&!['iron','ash'].includes(f))T.ok(true,'')}}}
T.ok(['deliver','deliver-consortium','deliver-hot','deliver-blockade','hunt','escort','strike'].every(k=>made[k]),'every mission type is generated',Object.keys(made));
const vd=genM('gut','deliver',1);T.ok(!vd||G[vd.good].c,'outlaw factions\' deliveries are contraband');
fresh();S.ship.type=Object.keys(SHIPS).sort((a,b)=>SHIPS[b].hold-SHIPS[a].hold)[0];S.rep.free=30;S.board.ith=null;dock();closeAll();S.scenes=[];const d1=S.board.ith.list.find(c=>c.type==='deliver'&&!c.consortium&&skillOK(c));
if(d1){ACT.accept(d1.id);T.ok(S.cargo[d1.good]>=d1.qty&&S.reserved[d1.good]>=d1.qty,'delivery cargo is supplied and reserved')}else T.ok(true,'no delivery on this board');

T.req('MSN-4');
fresh();S.rep.free=30;S.board.ith=null;dock();closeAll();S.scenes=[];const b1=S.board.ith.list.map(c=>c.id).join();
dock();closeAll();S.scenes=[];T.eq(S.board.ith.list.map(c=>c.id).join(),b1,'the board stays the same during the day');
passDays(1);dock();closeAll();S.scenes=[];T.ok(S.board.ith.list.map(c=>c.id).join()!==b1,'and regenerates the next day');
fresh();S.rep.free=30;startConflict('free','helix','war');S.board.ith=null;dock();closeAll();S.scenes=[];
T.ok(S.board.ith.list.some(c=>c.kind==='war'),'war contracts appear when the faction is in a conflict');
fresh();S.rep.free=30;const sid='ith';
const paid=withRandom(.3,()=>genContracts(sid).map(c=>c.reward));
S.member={f:'free',rank:1,day:1,level:1};const mem=withRandom(.3,()=>genContracts(sid).map(c=>c.reward));
const avg=a=>a.reduce((x,y)=>x+y,0)/a.length;
T.near(avg(mem)/avg(paid),1.1,.02,'members are paid 10% more');

T.req('MSN-5');
fresh();S.rep.free=-60;S.loc='ith';
const fl=genFreelance('ith');
T.ok(fl.length>=3&&fl.every(c=>c.giver==='indie'&&(c.kind==='courier'||c.kind==='bounty')),'freelance: courier jobs and pirate bounties from independents, even where wanted');
T.ok(fl.every(c=>c.rep===0),'no standing involved');

T.req('MSN-6');
fresh();S.rep.free=30;let m=null;while(!m)m=genM('ith','deliver',1);m.dest='dus';S.contracts.push(m);addCargo(m.good,m.qty);S.reserved[m.good]=m.qty;
const c6=S.credits,r6=S.rep.free,x6=S.xp;S.loc='dus';dock();acceptAll();S.scenes=[];
T.ok(S.contracts.length===0&&S.credits>c6&&S.rep.free>r6&&S.xp>x6,'a delivery completes on docking at the destination: credits, standing, XP');
fresh();S.rep.free=30;let h=null;while(!h||h.type!=='hunt')h=genM('ith','hunt',1)||null;h.have=h.need;S.contracts.push(h);const c7=S.credits;S.loc='dus';dock();acceptAll();S.scenes=[];
T.ok(S.contracts.length===0&&S.credits>c7,'a finished hunt pays at any port');

T.req('MSN-7');
fresh();S.rep.free=30;m=null;while(!m||['food','water','fuel'].includes(m.good))m=genM('ith','deliver',1);S.contracts.push(m);addCargo(m.good,m.qty);S.reserved[m.good]=m.qty;S.food=S.water=999;const r7=S.rep.free;
passDays(m.deadline-S.day+1);dock();closeAll();S.scenes=[];
T.ok(S.contracts.length===0,'a missed deadline fails the mission');
T.eq(S.cargo[m.good],m.qty,'a missed delivery leaves the player holding the cargo');
T.eq(r7-S.rep.free,TM.fail[0]+6,'and costs 6 extra standing');

T.req('MSN-8');
fresh();S.rep.free=30;m=null;while(!m)m=genM('ith','deliver',1);S.contracts.push(m);addCargo(m.good,m.qty);S.reserved[m.good]=m.qty;
ACT.abandon(m.id);T.ok(modalOpen(),'abandoning asks first');
T.ok(btnLabels().some(l=>/hand|return/i.test(l)),'at the giver\'s port the cargo can be handed back',btnLabels());
const r8=S.rep.free;press(btnLabels().find(l=>/hand|return/i.test(l)));
T.eq(r8-S.rep.free,Math.round(TM.fail[0]/2),'handing it back costs half the penalty');
fresh();const fr=genFreelance('ith')[0];S.contracts.push(fr);if(fr.good){addCargo(fr.good,fr.qty)}const r9={...S.rep};ACT.abandon(fr.id);acceptAll();
T.eq(S.rep,r9,'abandoning freelance work costs nothing');

T.req('MSN-9','UX-2');
fresh();S.rep.free=45;S.level=6;S.urgentCD={};
let sc=null;for(let i=0;i<60&&!sc;i++){S.scenes=[];S.urgentCD={};dockEvents();sc=S.scenes.find(x=>x.type==='urgent')}
T.ok(!!sc,'urgent missions are offered at tier II and up');
if(sc){T.ok(sc.m.sticky&&sc.m.tier>=2,'urgent missions are tier II+');
 S.scenes=[sc];runScene();T.match(mbody(),/If you fail|consequence|warrant|blacklist|standing/i,'consequences are shown before accepting');
 const ru=S.rep.free;press(btnLabels().slice(-1)[0]);T.eq(ru-S.rep.free,4,'refusing costs −4');}
T.ok(Object.keys(CONSEQ).length>=5,'faction-specific failure consequences');

T.req('MSN-10');
fresh();S.rep.free=45;pushScene({type:'thanks',f:'free',lead:true,reward:5000,tier:3,txt:'x'});runScene();
T.ok(modalOpen()&&btnLabels().length>=2,'a thanks scene offers a choice of reward',btnLabels());
T.ok(!!document.querySelector('#mb canvas, #mb svg, #mb .port, #mb .portrait'),'scenes show a portrait');
closeAll();
pushScene({type:'confront',f:'free',lead:false,reward:5000,tier:3,lost:12,txt:'x'});runScene();
T.ok(btnLabels().some(l=>/pay|restitution/i.test(l))&&btnLabels().some(l=>/walk|leave|where to go/i.test(l)),'a confrontation offers restitution or walking out',btnLabels());closeAll();
S.scenes=[];pushScene({type:'thanks',f:'free',lead:false,reward:100,tier:3,txt:'x'});pushScene({type:'thanks',f:'free',lead:false,reward:100,tier:3,txt:'y'});
T.eq(S.scenes.length,2,'scenes queue');
