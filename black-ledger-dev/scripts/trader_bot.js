/* Trader campaign bot. Usage: replace __CFG__ with a config object and run it with run.py, e.g.
   sed "s/__CFG__/{days:150,trials:10,role:null,arb:false}/" trader_bot.js > run.js; python run.py test.html run.js
   Returns average cumulative trade profit (prof) and net worth (nw) every 10 days, plus each campaign's final state.
    Plays DAYS in-game days as an honest trader using the game's own functions:
   market buys/sells (with price pressure), travel days and fuel, daily price drift, events, XP, training, ships, pods.
   It has perfect knowledge of live prices everywhere (an upper bound on a real player's route choice).
   No combat, contracts or contraband. CFG: {days, trials, role:'merchant'|null, arb:bool, diff:'relaxed'|'moderate'|'hard'|'ironclad'} */
(()=>{const CFG=__CFG__;const runs=[];
const closeModal=()=>{$('#modal').hidden=true;if(typeof F!=='undefined'&&F)F.paused=false};
const legal=GOODS.filter(g=>!g.c).map(g=>g.id);
for(let trial=0;trial<CFG.trials;trial++){
 newGame(CFG.diff);S.scenes=[];closeModal();if(typeof F!=='undefined')F=null;
 const log=[];let trips=0,profit=0,fuelSpent=0,starved=0;
 const snap=()=>log.push({day:S.day,credits:Math.round(S.credits),nw:Math.round(netWorth()),lvl:S.level,trade:S.skills.trade,tb:+(tb()*100).toFixed(2),ship:S.ship.type,hold:cap(),role:S.role||'',prof:Math.round(S.stats.profit||0)});
 snap();let nextSnap=10,guard=0;
 while(S.day<CFG.days&&guard++<2000){
  // sell everything legal we carry
  for(const g of legal)if((S.cargo[g]||0)>0){const c0=S.credits;ACT.sell(g,'all');profit+=0}
  closeModal();
  // spend training XP on Trading
  for(let i=0;i<20&&S.txp>0&&S.skills.trade<10;i++)ACT.train('trade','fill');
  // role
  if(CFG.role&&!S.role&&S.level>=5){ACT.role(CFG.role);const b=document.querySelector('#ma button.pri');if(b&&!$('#modal').hidden)b.click();closeModal()}
  // ship upgrades along the hauler line, keeping working capital
  for(const k of ['leviathan','caravel','bulk']){const v=SHIPS[k];if(S.ship.type===k||SHIPS[S.ship.type].hold>=v.hold)continue;if(shipLock(k).length)continue;if(!(v.where||[]).includes(SYSM[S.loc].f))continue;
   const cost=Math.round(v.price*(1-dsc()))-tradeIn();if(S.credits-cost<8000)continue;ACT.ship(k);const b=document.querySelector('#ma button.pri');if(b&&!$('#modal').hidden)b.click();closeModal();break}
  // cargo pods if sold here, leaving capital
  for(let i=0;i<3;i++){const u=UPG.find(x=>x.id==='pod'),lv=S.ship.up.pod||0;if(lv>=3||!u.where.includes(SYSM[S.loc].f))break;const p=upPrice(u,lv);if(S.credits-p<Math.max(8000,cap()*250))break;const before=lv;ACT.up('pod');if((S.ship.up.pod||0)===before)break}
  ACT.refuel();if(ACT.restock)ACT.restock();closeModal();
  // choose the best route: good bought here, sold at a reachable port, profit per day after fuel
  const here=S.loc,fp=fuelPrice()||10;let best=null;
  for(const dst of vis()){if(dst.id===here&&!CFG.arb)continue;const d=dist(here,dst.id),fc=dst.id===here?0:fuelCost(d);if(fc>S.fuel)continue;if(dst.id!==here&&dockBlock(dst.id))continue;
   const days=dst.id===here?1:travelDays(d);
   for(const g of legal){if(!canBuyHere(here,g)||FACTIONS[dst.f].illegal.includes(g))continue;const b=buyP(here,g),sl=sellP(dst.id,g);
    const qmax=Math.min(Math.floor(S.credits/b),cap()-used());if(qmax<1)continue;
    let bq=0,bp=-1e9;for(let q=1;q<=qmax;q+=Math.max(1,Math.floor(qmax/40))){const pr=q*(sl*(1-.006*q)-b*(1+.006*q));if(pr>bp){bp=pr;bq=q}}
    const v=(bp-fc*fp)/days;if(!best||v>best.v)best={v,dst:dst.id,g,q:bq,days,fc,exp:bp}}}
  if(!best||best.v<=0){ // nowhere profitable: hop to the nearest port and let prices move
   const n=vis().filter(x=>x.id!==here&&fuelCost(dist(here,x.id))<=S.fuel&&!dockBlock(x.id)).sort((a,b)=>dist(here,a.id)-dist(here,b.id))[0];if(!n)break;
   S.fuel-=fuelCost(dist(here,n.id));S.prev=here;S.loc=n.id;passDays(travelDays(dist(here,n.id)));snapIntel();closeModal();trips++;continue}
  const c0=S.credits;ACT.buy(best.g,best.q);
  if(best.dst===here){passDays(1)}else{S.fuel-=best.fc;fuelSpent+=best.fc;S.prev=here;S.loc=best.dst;S.stats.trips++;passDays(best.days);if(isR('merchant',2)){S.credits+=best.days*2*(250+80*S.skills.trade)}}
  snapIntel();closeModal();trips++;
  while(S.day>=nextSnap&&nextSnap<=CFG.days){snap();nextSnap+=10}
 }
 for(const g of legal)if((S.cargo[g]||0)>0)ACT.sell(g,'all');closeModal();snap();
 runs.push({log,trips,tradeProfit:Math.round(S.stats.profit||0),rescued:!!S.distress,ended:!!S.ended});
}
// average the trials by day
const days=[1];for(let d=10;d<=CFG.days;d+=10)days.push(d);
const avg=days.map(d=>{const rows=runs.map(r=>r.log.filter(x=>x.day<=d).slice(-1)[0]).filter(Boolean);const m=k=>Math.round(rows.reduce((a,x)=>a+x[k],0)/rows.length);
 return{day:d,prof:m('prof'),nw:m('nw'),credits:m('credits'),lvl:+(rows.reduce((a,x)=>a+x.lvl,0)/rows.length).toFixed(1),trade:+(rows.reduce((a,x)=>a+x.trade,0)/rows.length).toFixed(1),tb:+(rows.reduce((a,x)=>a+x.tb,0)/rows.length).toFixed(2),ships:[...new Set(rows.map(x=>x.ship))].join('/')}});
return{avg,final:runs.map(r=>({nw:r.log.slice(-1)[0].nw,day:r.log.slice(-1)[0].day,ship:r.log.slice(-1)[0].ship,trips:r.trips,profit:r.tradeProfit,rescued:r.rescued,ended:r.ended}))}})()
