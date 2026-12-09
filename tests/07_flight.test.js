// Flight and combat, and stations in local space.
const local=()=>{fresh();ACT.undock();F.encT=1e9;F.sched=[];F.ships=[];return F};
const calm=()=>{F.ships=[];F.mis=[];F.bul=[]};

T.req('FLT-1','TEC-10');
const km=Object.entries(KM).reduce((o,[k,v])=>(o[k]=v,o),{});
T.eq([km.KeyW,km.ArrowUp,km.KeyA,km.KeyD,km.KeyS,km.Space,km.KeyF,km.KeyE,km.ShiftLeft,km.KeyR,km.KeyQ,km.KeyX,km.KeyB,km.KeyC,km.KeyH,km.KeyJ],
 ['up','up','left','right','down','fire','msl','emp','boost','nano','shr','flr','broad','call','hail','jump'],'flight keys');
local();const a0=F.p.a;K.left=true;step(.5);K.left=false;
T.ok(F.p.a<a0,'A/← turns the ship');
K.down=true;F.p.vx=200;step(1);K.down=false;T.ok(Math.abs(F.p.vx)<200,'S/↓ brakes');
T.ok(!!document.querySelector('#touch, .touch, [data-k]'),'an on-screen button set exists for touch');
endFlight();

T.req('FLT-2');
local();plotCourse('dus');closeAll();calm();F.sched=[];F.charge=0;step(1);
const rate=(1/22)*2.5;
T.near(F.charge,rate,rate*.15,'charge (1 + 0.06 × Piloting)/22 per second, ×2.5 with nobody attacking');
F.charge=0;const h=spawnShip('raider','red',0,200);hostilize(h);h.x=F.p.x+200;h.y=F.p.y;step(1);
T.near(F.charge,(1/22)*.25,(1/22)*.25*.6,'×0.25 when mass-locked by an attacker within 450 units');
calm();F.charge=1;const px=S.sxp.pilot;tryJump();
T.ok(!!F.warp&&S.sxp.pilot>px,'J jumps at 100% and trains Piloting');endFlight();

T.req('FLT-3');
fresh();
const sch=courseSched('ith','dus');
T.eq(sch[0].at,.05,'an encounter is scheduled at 5% charge');
T.ok(sch.every(e=>[.05,.5,.7].includes(e.at)),'and possibly at 50% (and 70% with a bounty)');
S.bounties=[{id:'b',f:'concord',amount:1,until:99}];let b70=0;for(let i=0;i<60;i++)if(courseSched('ith','dus').some(e=>e.force==='bounty'))b70++;
T.range(b70,10,50,'bounty hunters at 70% about half the time when a bounty exists');
local();F.encT=0;let spawned=0;for(let i=0;i<10;i++){update(1/60)}
T.range(F.encT,22-1,48,'local space rolls the next encounter 22–48 s later');closeAll();endFlight();

T.req('FLT-4');
const roll=(from,to,n,setup)=>{const c={};for(let i=0;i<n;i++){fresh();setup&&setup();startFlight(from,null,{});F.from=from;F.to=to;F.ships=[];rollEncounter({});
 const t=F.ships.map(s=>s.type).sort().join('+')||(modalOpen()?mtitle():'none');c[t]=(c[t]||0)+1;closeAll();endFlight()}return c};
const red=SYS.find(s=>s.f==='red'&&!s.hidden).id;
const enc=roll('gut',red,80);
T.ok(Object.keys(enc).some(k=>/raider|marauder/.test(k)),'Red Sun raiders on dangerous routes',enc);
const law=roll('aur','mer',80);
T.ok(Object.keys(law).some(k=>/cutter/.test(k)),'patrols on lawful routes',law);
const pat=c=>Object.entries(c).filter(([k])=>/cutter|patrol/i.test(k)).reduce((a,[,v])=>a+v,0);
const ghost=roll('aur','mer',160,()=>{S.ship.type='nightjar'}),plain=roll('aur','mer',160);
T.ok(pat(ghost)<pat(plain),'a ghost field halves patrol encounters',{ghost:pat(ghost),plain:pat(plain)});
const wanted=roll('aur','mer',60,()=>{S.rep.concord=-45;learn('concord')});
T.ok(Object.keys(wanted).some(k=>/hunter|Bounty hunter/.test(k)),'bounty hunters when Wanted',wanted);

T.req('FLT-5');
local();S.rep.red=30;corsairHail([spawnShip('raider','red',0,500)]);
T.ok(!modalOpen(),'raiders let the player go at standing ≥ +25');calm();
S.rep.red=0;S.credits=5000;corsairHail([spawnShip('raider','red',0,500)]);
T.ok(modalOpen()&&btnLabels().includes('Fight'),'otherwise they hail with choices');
T.ok(btnLabels().some(l=>l==='Pay ₵1,000 tribute'),'tribute is 20% of credits',btnLabels());
closeAll();calm();S.credits=500;corsairHail([spawnShip('raider','red',0,500)]);
T.ok(btnLabels().some(l=>l==='Pay ₵300 tribute'),'minimum tribute ₵300',btnLabels());closeAll();calm();
addCargo('arms',2,1);corsairHail([spawnShip('raider','red',0,500)]);
T.ok(btnLabels().some(l=>/Sell them your 2 arms \(₵1,410\)/.test(l)),'they buy arms at 1.5× base',btnLabels());closeAll();endFlight();

T.req('FLT-6');
const o1={sh:100,hull:100};applyDmg(o1,10,'kin');T.eq([o1.sh,o1.hull],[90,100],'kinetic: shields first, 1×');
const o2={sh:0,hull:100};applyDmg(o2,10,'eng');T.near(o2.hull,93,1e-9,'energy: 0.7× to hull');
const o3={sh:100,hull:100};applyDmg(o3,10,'eng');T.near(o3.sh,86,1e-9,'energy: 1.4× to shields');
const o4={sh:0,hull:100};applyDmg(o4,10,'exp');T.near(o4.hull,85,1e-9,'explosive: 1.5× to hull');
const o5={sh:0,hull:100};applyDmg(o5,10,'emp');T.eq(o5.hull,100,'EMP does no hull damage');
const o6={sh:100,hull:100};applyDmg(o6,10,'emp');T.near(o6.sh,70,1e-9,'EMP: 3× to shields');
const o7={sh:0,hull:100};applyDmg(o7,10,'kin',{kin:.5});T.near(o7.hull,95,1e-9,'resistances reduce damage');
fresh();S.ship.up.armor=3;S.ship.up.kinarm=3;
T.ok(Object.values(stats().res).every(v=>v<=.6),'resistances cap at 60%');

T.req('FLT-7');
local();const st=stats();
T.eq(st.dmg,9,'forward guns do 9 damage at base');
F.bul=[];fire();T.ok(F.bul.length===st.guns&&F.bul[0].d===9&&F.bul[0].t==='kin','firing spawns kinetic bullets');
S.skills.gun=10;T.near(stats().dmg,9*1.5,.01,'+5% per Gunnery level');S.skills.gun=0;
T.eq(stats().mdmg,60,'missiles do 60 damage');
S.ship.type=Object.keys(SHIPS).find(k=>SHIPS[k].launchers>0);S.ship.ammo=4;const tg=spawnShip('raider','red',0,400);tg.x=F.p.x+400;tg.y=F.p.y;F.p.a=0;hostilize(tg);F.mis=[];F.mcool=0;fireMissiles();
T.ok(F.mis.length>=1&&F.mis[0].d===60,'missiles launch at a hostile');endFlight();

T.req('FLT-8');
local();S.ship.up.nano=1;S.ship.hull=40;useAb('nano');
T.ok(F.ab.nano===1,'nanobots deploy');step(4.2);
T.ok(S.ship.hull>40,'nanobots repair hull over 4 s');
const h2=S.ship.hull;S.ship.hull=40;useAb('nano');step(4.2);T.ok(S.ship.hull<=41,'once per fight');
S.ship.up.boost=1;F.ab.burnCD=0;F.ab.burnT=0;useAb('boost');
T.ok(F.ab.burnT>0||!has('boost'),'afterburner fires');
endFlight();

T.req('FLT-9');
local();S.ship.sh=0;F.p.shT=0;step(2.4);
T.near(S.ship.sh,0,.5,'no shield regeneration in the first 2.5 s after damage');
step(1.1);T.range(S.ship.sh,stats().maxSh*.05,stats().maxSh*.12,'then about 8% of max per second');endFlight();

T.req('FLT-10');
T.eq(Object.keys(NPC).length,18,'18 NPC types');
fresh();S.level=5;ACT.undock();const s5=spawnShip('raider','red',0,600);
T.near(s5.mh,NPC.raider.hull*(1+4*.045),.01,'NPC stats +4.5% per captain level above 1');endFlight();

T.req('FLT-11');
local();learn('red');const r1=spawnShip('raider','red',0,300);hostilize(r1);const xp=S.xp,gx=S.sxp.gun,c1=S.credits,cr0=S.rep.concord,kills=S.stats.kills;
withRandom(0,()=>kill(r1));
T.ok(S.stats.kills===kills+1,'a kill counts');
T.ok(F.pods.length>=1,'kills drop loot pods');
T.eq(S.credits-c1,NPC.raider.bounty||0,'the Concord pays a bounty for Red Sun raiders');endFlight();

T.req('FLT-12');
local();learn('helix');const fr=spawnShip('freighter','helix',0,300);const rh=S.rep.helix;aggro(fr);
T.eq(S.rep.helix,rh-3,'firing on a non-hostile ship costs −3 standing');
T.ok(fr.hostile&&(F.heat||0)>0,'it turns hostile and adds heat');
fresh();S.member={f:'helix',rank:1,day:1,level:1};learn('helix');ACT.undock();aggro(spawnShip('freighter','helix',0,300));
T.ok(!S.member,'members who fire on their own faction are expelled');closeAll();endFlight();

T.req('FLT-13');
local();learn('helix');const vic=spawnShip('freighter','helix',0,200);vic.x=F.p.x+200;vic.y=F.p.y;const rr=S.rep.red,rv=S.rep.helix;
withRandom(0,()=>demand());
T.ok(F.pods.length>0&&S.rep.helix===rv-5&&S.rep.red===rr+2,'a successful demand drops loot, −5 with the victim, +2 Free Crews');
const v2=spawnShip('freighter','helix',0,200);v2.x=F.p.x+150;v2.y=F.p.y;withRandom(.999,()=>demand());
T.ok(v2.hostile,'a refusal turns them hostile');endFlight();

T.req('FLT-14');
local();F.pods=[{x:F.p.x+5,y:F.p.y,vx:0,vy:0,g:'ore',q:2,t:0,a:0,war:null}];step(.2);
T.eq(S.cargo.ore,2,'pods are scooped on contact');
F.pods=[{x:F.p.x+3000,y:F.p.y,vx:0,vy:0,g:'ore',q:2,t:0,a:0,war:null}];step(46);
T.eq(F.pods.length,0,'pods fade after 45 s');endFlight();

T.req('FLT-15','PRD-3');
local();hurtPlayer(99999,'kin');
T.ok(F.dead,'hull at zero: the ship explodes');
step(1);T.ok(!S.ended,'the epilogue waits about 1.8 s');step(1.2);
T.match($('#epi').innerText,/LOST WITH ALL HANDS/,'then "lost with all hands"');$('#epi').hidden=true;
fresh();ACT.undock();F.encT=1e9;const hh=spawnShip('hunter','hunt',0,300);hh.name=Object.values(HUNTN)[0];hostilize(hh);hurtPlayer(99999,'kin');step(2.2);
T.match($('#epi').innerText,/HUNTED DOWN/,'"hunted down" if a faction hunter was present');$('#epi').hidden=true;

T.req('FLT-16');
fresh();enlist('free');S.member.rank=3;ACT.undock();
T.ok(F.ships.some(x=>x.ally&&/wingman/.test(x.name)),'a Commander gets a faction wingman');endFlight();
fresh();S.role='admiral';S.level=10;S.skills.pilot=5;ACT.undock();
const wings=F.ships.filter(x=>x.ally&&/Wingman/.test(x.name));
T.eq(wings.length,2,'a rank-2 Fleet Admiral flies with 2 wingmen');
T.ok(wings[0].mh>NPC.wing.hull*(1+9*.045),'allies are tougher with Piloting');endFlight();

T.req('FLT-17');
local();const em={x:F.p.x+600,y:F.p.y,a:Math.PI,t:0,tg:F.p,d:60,own:'n'};F.mis=[em];step(1/60);
T.eq(em.mh,Math.min(50,Math.round(30+60*.15)),'enemy missiles carry armour 30 + 15% of warhead damage, max 50');
missileDmg(em,9,'kin');T.eq(em.hp,em.mh-9,'guns damage missiles');
const xg=S.sxp.gun;missileDmg(em,999,'emp');T.ok(em.hit&&S.sxp.gun>xg,'EMP destroys a missile outright; a kill trains Gunnery');
calm();S.ship.up.flare=1;F.ab.flr=0;F.ab.flrCD=0;const m2={x:F.p.x+300,y:F.p.y,a:Math.PI,t:0,tg:F.p,d:60,own:'n'};F.mis=[m2];
withRandom(0,()=>useAb('flr'));T.ok(m2.decoy===1,'flares decoy incoming missiles');
T.eq(stats().flareN,2,'flare salvos per fight = round(1 + level)');endFlight();

T.req('STN-1');
local();initStation();const stn=F.station;
T.eq([stn.x,stn.y],[0,-420],'the station sits at (0, −420)');
T.eq([stn.mh,stn.ms],[48000,32000],'lawful station: 48,000 hull, 32,000 shield');
T.eq(stn.res,{kin:.35,exp:.25,eng:.2,emp:.5},'station resistances');
T.eq(STT.length,12,'12 mounts');endFlight();
fresh();S.loc='gut';dock();closeAll();ACT.undock();initStation();T.eq(F.station.mh,36000,'outlaw stations ×0.75');endFlight();

T.req('STN-2');
local();initStation();const ss=F.station;
stationShot({x:0,y:0,o:'p',d:5,t:'kin'});T.eq(ss.warn,1,'the first hit draws a warning');
ss.grace=0;for(let i=0;i<6;i++)stationShot({x:0,y:0,o:'p',d:5,t:'kin'});T.eq(ss.warn,2,'continued fire raises a final warning');
const rf=S.rep.free;for(let i=0;i<7;i++)stationShot({x:0,y:0,o:'p',d:5,t:'kin'});
T.ok(ss.hostile&&S.rep.free===rf-40,'continued fire after that makes the station hostile, −40');endFlight();
local();initStation();F.station.warn=1;F.station.lastHit=0;F.station.clock=31;updStation(1/60);
T.eq(F.station.warn,0,'warnings reset after 30 s without hits');endFlight();

T.req('STN-3');
fresh();learn('concord');S.rep.concord=-60;S.loc='mer';startFlight('aur',null,{});F.encT=1e9;calm();initStation();
F.p.x=F.station.x;F.p.y=F.station.y+1000;for(let i=0;i<60*16;i++)updStation(1/60);
T.ok(F.station.hostile,'a barred ship within 1,500 units gets 15 s, then the station opens fire');endFlight();

T.req('STN-4');
local();initStation();F.station.hostile=true;F.station.waveCD=0;updStation(1/60);
T.eq(F.ships.filter(x=>x.stDef).length,2,'a hostile station launches two defence ships');
F.station.waveCD=0;for(let i=0;i<4;i++){F.station.waveCD=0;updStation(1/60)}
T.ok(F.ships.filter(x=>x.stDef&&!x.dead).length<=6,'never more than 6 alive');endFlight();

T.req('STN-5');
local();initStation();const r5=S.rep.free;F.station.sh=0;dmgStation(5000/(1-.35),'kin');
T.eq(S.rep.free,r5-4,'each 10% of hull lost costs −4 standing');
T.ok(S.stHP&&S.stHP.ith,'hull damage is remembered');
const hp=S.stHP.ith.hull;endFlight();passDays(5);ACT.undock();initStation();
T.near(F.station.hull,Math.min(48000,hp+48000*.04*5),1,'and repairs 4% a day');endFlight();

T.req('STN-6');
local();initStation();learn('free');const xp6=S.xp,r6=S.rep.free;F.station.sh=0;F.station.hull=1;F.station.tenths=10;dmgStation(100,'kin');
T.ok(F.station.dead,'the station is destroyed');
T.eq(S.rep.free-r6,-60,'−60 with the owner');
T.ok(S.razed.ith===S.day+30,'a wreck for 30 days');
T.ok(F.pods.length>=10,'a loot field');endFlight();
