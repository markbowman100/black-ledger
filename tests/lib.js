/* Helpers for Black Ledger tests. run_all.py pastes this, then a test file, into an async function evaluated inside
   the game's script scope, so tests can use S, F, ACT, newGame and every other game name directly.
   Tag checks with the requirement they prove: T.req('ECO-2','ECO-2b'); later checks carry those tags until the next T.req. */
const T=(()=>{const checks=[];let cur=[];
 const add=(ok,msg,detail)=>{checks.push({req:cur.slice(),ok:!!ok,msg,detail:ok?undefined:detail});return !!ok};
 const js=v=>{try{return JSON.stringify(v)}catch(e){return String(v)}};
 return{
  req(...ids){cur=ids},
  ok(c,msg,detail){return add(c,msg,detail)},
  eq(a,b,msg){const ok=js(a)===js(b);return add(ok,msg,ok?null:`got ${js(a)}, expected ${js(b)}`)},
  near(a,b,tol,msg){const ok=Math.abs(a-b)<=tol;return add(ok,msg,ok?null:`got ${a}, expected ${b} ± ${tol}`)},
  range(a,lo,hi,msg){const ok=a>=lo&&a<=hi;return add(ok,msg,ok?null:`got ${a}, expected ${lo}…${hi}`)},
  /* A check for a known deviation (REQUIREMENTS §16, e.g. 'DEF-7'): reported, but doesn't fail the run while the
     deviation is listed as open. When it starts passing, the runner says to close the deviation. */
  known(id,c,msg,detail){checks.push({req:cur.slice(),ok:!!c,known:id,msg,detail:c?undefined:detail});return !!c},
  match(s,re,msg){const ok=re.test(String(s));return add(ok,msg,ok?null:`"${String(s).slice(0,200)}" doesn't match ${re}`)},
  /* Run fn; an exception fails one check instead of the whole file. Returns fn's value. */
  safe(label,fn){try{const v=fn();return v}catch(e){add(false,label+' threw',String(e&&e.stack||e).split('\n').slice(0,3).join(' | '));return undefined}},
  async safeA(label,fn){try{return await fn()}catch(e){add(false,label+' threw',String(e&&e.stack||e).split('\n').slice(0,3).join(' | '))}},
  done(){return{checks}}}})();

const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const modalOpen=()=>!$('#modal').hidden;
const mtitle=()=>modalOpen()?$('#mt').textContent:null;
const mbody=()=>modalOpen()?$('#mb').innerText:'';
const btns=()=>[...document.querySelectorAll('#ma button')];
const btnLabels=()=>btns().map(b=>b.textContent);
/* Click the dialog button whose label is or starts with `label` (a string or RegExp). */
const press=label=>{const b=btns().find(b=>label instanceof RegExp?label.test(b.textContent):b.textContent===label||b.textContent.startsWith(label));
 if(!b)throw new Error(`no button ${label} in dialog "${mtitle()}": ${btnLabels().join(' | ')}`);b.click()};
/* Close dialogs by clicking their last enabled button (Cancel, Close, Understood…), up to n deep. */
const closeAll=(n=12)=>{for(let i=0;i<n&&modalOpen();i++){const b=btns().filter(b=>!b.disabled).pop();if(!b){$('#modal').hidden=true;break}b.click()}if(F)F.paused=false};
/* Same, clicking the first enabled button (accept / the main choice). */
const acceptAll=(n=12)=>{for(let i=0;i<n&&modalOpen();i++){const b=btns().find(b=>!b.disabled);if(!b){$('#modal').hidden=true;break}b.click()}if(F)F.paused=false};
/* Click a data-a control on the page (docked panel or dialog body). */
const clickA=a=>{const b=document.querySelector(`[data-a="${a}"]`);if(!b)throw new Error('no control data-a='+a);b.click()};
/* A new career in slot 1, docked at New Ithaca, no story scenes or dialogs waiting. */
const fresh=(d='moderate')=>{$('#modal').hidden=true;localStorage.clear();setSlot(1);F=null;$('#flight').style.display='none';$('#epi').hidden=true;
 newGame(d);closeAll();S.scenes=[];return S};
const endFlight=()=>{$('#modal').hidden=true;F=null;$('#flight').style.display='none'};
/* One frame of the game loop without drawing: the warp-out and arrival sequences run here, not in update(). */
const tick=(dt=1/60)=>{if(!F)return;if(F.dead){F.deadT+=dt;if(F.deadT>1.8&&!F.over){F.over=1;gameOver()}}else if(F.warp)warpStep(dt);else if(!F.paused&&!(F.arrFx&&F.arrFx.t<WTUN()))update(dt);if(F&&F.arrFx)arrStep(dt)};
/* Step the flight for `sec` seconds, closing nothing. */
const step=(sec=1)=>{for(let i=0;i<sec*60&&F;i++)tick()};
/* Charge the jump drive, clearing non-allied ships so nothing interrupts. */
const charge=()=>{let n=0;while(F&&F.charge<1&&n<60*120){F.ships.forEach(x=>{if(!x.ally)x.gone=1});$('#modal').hidden=true;F.paused=false;update(1/60);n++}};
/* Put the player beside the station with nobody hostile around. */
const toStation=()=>{if(!F||!F.station)return;F.arrFx=null;F.warp=null;F.ships=F.ships.filter(x=>x.ally);F.p.x=F.station.x;F.p.y=F.station.y+300;F.p.vx=F.p.vy=0};
/* Fly from the current port to `to`: launch, charge, jump, approach, dock. Returns false if a dialog blocked it. */
const jump=()=>{tryJump();for(let i=0;i<600&&F&&(F.warp||F.arrFx);i++)tick()};
const travel=to=>{ACT.launch(to);if(modalOpen()&&!F)return false;charge();jump();
 closeAll();if(!F)return false;toStation();tryDock();return !F};
const tabText=t=>{tab=t;render();return $('#dock').innerText};
const savedSlot=(n=1)=>{const r=localStorage.getItem(slotKey(n));return r?JSON.parse(r):null};
/* Run fn with the game's dice fixed: R() returns v (0 = always "yes, it happens" for chance checks, .999 = never). */
const withRandom=(v,fn)=>{const r=Math.random;Math.random=()=>v;try{return fn()}finally{Math.random=r}};
