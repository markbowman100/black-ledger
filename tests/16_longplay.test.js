// @slow
// Randomised long play: several careers at every difficulty doing random things (trade, travel, missions, services,
// training, local fights, diplomacy, saving and reloading) for months of game time. Fails on any error, any
// broken number in the save, or a save that won't reload. The seed is reported so a failure can be replayed.
T.req('TEC-6','TEC-9','PRD-2');
let seed=Date.now()%100000;const rnd=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646};
const startSeed=seed,pickR=a=>a[Math.floor(rnd()*a.length)];
const errs=[],bad=[],ends=[];let days=0,acts=0,careers=0,reloads=0;
/* Keep the ship alive: this test hunts for errors over a long career, not for skill. */
const realHurt=hurtPlayer;hurtPlayer=(d,t)=>realHurt(d*.02,t);
const armour=()=>{if(F&&!F.dead&&S.ship.hull<stats().maxHull*.4)S.ship.hull=stats().maxHull};
const finite=(o,path='S',depth=0)=>{if(depth>5||o==null)return;if(typeof o==='number'){if(!isFinite(o))bad.push(path);return}if(typeof o==='object')for(const k of Object.keys(o).slice(0,400))finite(o[k],path+'.'+k,depth+1)};
const doAct=()=>{const here=S.loc,legal=GOODS.filter(g=>canBuyHere(here,g.id)).map(g=>g.id);
 const r=rnd();
 if(r<.25){ACT.buy(pickR(legal),pickR(['1','5','max']))}
 else if(r<.45){const held=Object.keys(S.cargo);if(held.length)ACT.sell(pickR(held),pickR(['1','all']))}
 else if(r<.65){const to=pickR(vis().filter(x=>x.id!==here&&!dockBlock(x.id)&&fuelCost(dist(here,x.id))<=fuelAvail()).map(x=>x.id).concat([null]));
  if(to){ACT.launch(to);if(modalOpen())press(rnd()<.8?'Cancel':'Go anyway');if(F){F.sched=F.sched.filter(()=>rnd()<.5);let n=0;
   while(F&&n++<60*90){if(modalOpen()){const b=btns().filter(b=>!b.disabled);if(b.length)pickR(b).click();else $('#modal').hidden=true}
    if(F&&!F.paused){if(F.charge>=1&&!F.warp&&!F.arrFx)tryJump();else if(F.station&&F.station.sid!==here&&!F.arrFx&&!F.warp){toStation();tryDock()}}
    if(F){if(rnd()<.02)K.fire=!K.fire;armour();tick()}}
   if(F){endFlight();dock()}}}}
 else if(r<.72){ACT.svcall&&ACT.svcall()}
 else if(r<.78){const all=[...(S.board[here]?S.board[here].list:[]),...((S.fboard||{})[here]?S.fboard[here].list:[])];if(all.length)ACT.accept(pickR(all).id)}
 else if(r<.82){if(S.txp)ACT.train(pickR(Object.keys(SKILLS)),'fill')}
 else if(r<.86){ACT.undock();if(F){for(let i=0;i<60*20&&F;i++){if(modalOpen()){const b=btns().filter(b=>!b.disabled);if(b.length)pickR(b).click();else $('#modal').hidden=true}K.fire=rnd()<.5;armour();tick()}K.fire=false;if(F&&!F.dead){toStation();tryDock()}if(F&&!S.ended){endFlight();dock()}}}
 else if(r<.9){for(const t of ['market','ships','yard','nav','bar','hq','log','cap'])tabText(t)}
 else if(r<.93){const f=pickR(S.known);try{const o=dipOptions(f).filter(x=>x.ok&&x.cost<=S.credits);if(o.length&&S.loc&&SYSM[S.loc].f===f)dipDo(f,pickR(o).k)}catch(e){throw e}}
 else if(r<.96){save();const rs=readSave();S=null;F=null;loadCareer(rs);reloads++;if(/couldn/.test(mbody()))throw new Error('reload failed')}
 else passDays(1);
 while(modalOpen()){const b=btns().filter(b=>!b.disabled);if(!b.length){$('#modal').hidden=true;break}pickR(b).click()}
 if(S&&S.scenes&&S.scenes.length&&!S.ended){runScene();while(modalOpen()){const b=btns().filter(b=>!b.disabled);if(!b.length){$('#modal').hidden=true;break}pickR(b).click()}}};
for(let c=0;acts<3000&&c<24;c++){const d=DKEYS[c%4];
 careers++;fresh(d);S.scenes=[];let guard=0;
 try{while(!S.ended&&S.day<200&&guard++<900){const d0=S.day;doAct();acts++;if(S&&!S.ended){days+=Math.max(0,S.day-d0);finite({credits:S.credits,rep:S.rep,fuel:S.fuel,food:S.food,water:S.water,hull:S.ship.hull,cargo:S.cargo,xp:S.xp},'S')}}}
 catch(e){errs.push(`${d} career ${c}, day ${S&&S.day}: ${e&&e.message} | ${String(e&&e.stack||'').split('\n').slice(1,3).join(' | ')}`)}
 ends.push(`${d}: day ${S&&S.day} ${S&&S.ended?($('#epi').innerText.match(/[A-Z][A-Z ]{6,}/)||['?'])[0]:'played on'}`);$('#epi').hidden=true;K.fire=false}
hurtPlayer=realHurt;
T.ok(acts>=3000,`random actions taken (seed ${startSeed})`,{acts,ends});
T.eq(errs,[],`no errors in ${careers} random careers (seed ${startSeed})`);
T.eq([...new Set(bad)].slice(0,10),[],'no broken numbers in the save');
T.ok(reloads>5,'saves reloaded mid-career',reloads);
T.ok(days>=300,'months of game time played',{days,ends});
