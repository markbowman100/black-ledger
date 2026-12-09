// @slow
// Every faction × mission kind × tier × outcome (win, fail, expire) × first or second dialog choice: accept, finish,
// dock, run the story scene, open every tab, save and reload. Then every delivery kind docking at Ninefold Anchorage
// (the 2026-12-08 crash). Any exception fails the run.
const clickN=k=>{for(let i=0;i<15&&modalOpen();i++){const bs=[...document.querySelectorAll('#modal button:not([disabled])')];if(!bs.length)break;bs[Math.min(k,bs.length-1)].click()}};
const kinds=f=>[...new Set(MCAT[f].flat())];
const fails={};let ok=0;
const fail=(key,e)=>{fails[key]=fails[key]||String(e&&e.message||e)+' | '+String(e&&e.stack||'').split('\n')[1]};

T.req('MSN-3','MSN-6','MSN-7','MSN-10','TEC-6');
for(const f of Object.keys(FACTIONS)){const gs=SYS.find(x=>x.f===f);
 for(const kind of [...kinds(f),'war','courier','bounty','finale'])for(let tier=1;tier<=5;tier++)for(const how of ['win','fail','expire'])for(const btn of [0,1]){
  let stage='setup';try{$('#modal').hidden=true;localStorage.clear();newGame();$('#modal').hidden=true;S.level=12;S.credits=200000;S.food=S.water=9999;dock();clickN(0);S.scenes=[];
   for(const ff of Object.keys(FACTIONS)){S.rep[ff]=60;learn(ff)}S.loc=gs.id;
   let m=null;
   if(kind==='war'){startConflict(f,Object.keys(FACTIONS).find(z=>z!==f),'war');m=genWar(gs.id,S.conflicts[0],Math.min(tier,4))}
   else if(kind==='courier'||kind==='bounty'){for(let k=0;k<40&&!m;k++)m=genFreelance(gs.id).find(c=>c.kind===kind)}
   else if(kind==='finale'){if(tier>1)continue;S.rep[f]=100;S.level=20;enlist(f);S.member.rank=3;m=genFinale(f,1+btn);if(!m)continue}
   else{if(tier>MCAT[f].length||!MCAT[f][tier-1].includes(kind))continue;for(let k=0;k<40&&!m;k++)m=genM(gs.id,kind,tier)}
   if(!m)continue;
   stage='accept';S.contracts.push(m);if(m.good){S.cargo[m.good]=(S.cargo[m.good]||0)+m.qty;if(supplied(m))S.reserved[m.good]=(S.reserved[m.good]||0)+m.qty}
   stage='text';contractText(m);
   if(how==='win'){if(m.type==='hunt'||m.type==='strike')m.have=m.need;m.done=1;if(m.type==='deliver')delete m.done}
   if(how==='fail')m.failed=1;
   if(how==='expire'){stage='expire';passDays((m.deadline-S.day)+1)}
   stage='dock '+how;const dest=m.dest&&how==='win'?m.dest:gs.id;S.loc=dest;if(dockBlock(dest))S.rep[SYSM[dest].f]=60;
   dock();clickN(btn);runScene();clickN(btn);
   stage='tabs';for(const tb of ['market','ships','nav','yard','bar','hq','log','cap']){tab=tb;render()}
   stage='reload';{const r=readSave();S=null;F=null;loadCareer(r);clickN(btn);if(/couldn/.test($('#modal').innerText))throw new Error('reload failed')}
   ok++;
  }catch(e){fail(`${kind} ${how} [${stage}]`,e)}}}
T.ok(ok>1500,'mission outcomes exercised',ok);
T.eq(Object.keys(fails).length,0,'every mission kind wins, fails and expires without an error, then saves and reloads',fails);

T.req('TRV-4a','MSN-6');
const nf={};let nok=0;
for(const f of Object.keys(FACTIONS)){const gsys=SYS.find(x=>x.f===f);if(!gsys)continue;
 for(const kind of ['deliver','hot','blockade','source','escort'])for(let tier=1;tier<=3;tier++)for(const btn of [0,1,2]){let stage='new';
  try{$('#modal').hidden=true;localStorage.clear();newGame();$('#modal').hidden=true;S.level=10;S.credits=100000;S.fuel=99;S.food=S.water=9999;for(const ff of Object.keys(FACTIONS))S.rep[ff]=60;
   let m=null;for(let k=0;k<40&&!m;k++)m=genM(gsys.id,kind,tier);if(!m)continue;
   m.dest='nine';if(m.type==='escort')m.from=gsys.id;S.contracts.push(m);if(m.good){S.cargo[m.good]=(S.cargo[m.good]||0)+m.qty;if(supplied(m))S.reserved[m.good]=(S.reserved[m.good]||0)+m.qty}
   if(m.type==='escort')m.active=1;
   stage='fly';S.loc=gsys.id;startFlight('nine',null,{arrive:gsys.id});S.loc='nine';
   F.arrFx=null;F.warp=null;F.p.x=F.station.x+150;F.p.y=F.station.y;F.ships=F.ships.filter(s=>!s.hostile);for(let i=0;i<5;i++){update(1/60);draw()}
   stage='dock';tryDock();clickN(btn);S.scenes&&runScene();clickN(btn);
   stage='tabs';for(const tb of ['market','ships','nav','yard','bar','hq','log','cap']){tab=tb;render()}
   stage='reload';{const r=readSave();S=null;F=null;loadCareer(r);clickN(btn);if(/couldn/.test($('#modal').innerText))throw new Error('reload failed')}
   nok++}catch(e){nf[`${f} ${kind} [${stage}]`]=String(e&&e.message)}}}
T.ok(nok>500,'deliveries docking at Ninefold Anchorage exercised',nok);
T.eq(Object.keys(nf).length,0,'every delivery kind docks at Ninefold Anchorage without an error',nf);
$('#modal').hidden=true;
