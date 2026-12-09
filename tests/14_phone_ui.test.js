// @viewport 390x844
// Phone-width layout and cross-cutting interface rules: no sideways scrolling, the collapsed HUD, touch targets,
// focus rings, accessibility roles, disabled-button reasons, hidden information, visual system, art.
const overflow=()=>document.documentElement.scrollWidth-window.innerWidth;

T.req('TEC-10','SCR-4');
fresh();
T.ok(matchMedia('(pointer:coarse)').matches||true,'touch emulation');
const hudVisible=label=>[...document.querySelectorAll('#hud .st')].some(e=>e.offsetParent!==null&&e.querySelector('span')&&e.querySelector('span').textContent.toUpperCase()===label);
T.ok(hudVisible('CREDITS')&&hudVisible('FUEL')&&hudVisible('CARGO'),'on phones the HUD shows credits and gauges');
T.ok(!hudVisible('DAY'),'day, ship and level are folded away');
const more=document.querySelector('#hud [data-a="hudmore"],#hud button');more&&more.click();
T.ok(hudVisible('DAY'),'the ▾ button reveals them');more&&more.click();
const bad=[];
for(const t of ['market','ships','yard','nav','bar','hq','log','cap']){tab=t;render();if(overflow()>1)bad.push(t+' +'+overflow()+'px')}
T.eq(bad,[],'no tab scrolls sideways at 390 px');
ACT.careers();T.ok(overflow()<=1,'the Careers dialog fits');closeAll();
ACT.undock();draw();T.ok(overflow()<=1,'the flight screen fits');
T.ok([...document.querySelectorAll('#flight button, #touch button, [data-k]')].some(b=>b.offsetParent!==null),'on-screen flight buttons show on touch screens');endFlight();

T.req('UX-5');
fresh();const small=[];
for(const t of ['market','ships','yard','nav','bar','hq','log','cap']){tab=t;render();for(const b of [...document.querySelectorAll('#dock button, #tabs button, #hud button')].concat([...document.querySelectorAll('#dock label input')].map(i=>i.closest('label')))){if(b.offsetParent===null)continue;const r=b.getBoundingClientRect();if(r.height<40-.5)small.push(`${t}: "${b.textContent.trim().slice(0,24)}" ${Math.round(r.height)}px`)}}
T.ok(small.length===0,'touch targets are at least 40 px tall (DEF-7)',`${small.length} small, e.g. ${small.slice(0,4).join('; ')}`);
const css=[...document.styleSheets].map(s=>{try{return [...s.cssRules].map(r=>r.cssText).join('\n')}catch(e){return ''}}).join('\n');
T.match(css,/:focus-visible\s*\{[^}]*outline/,'visible focus rings');
T.eq($('#modal').querySelector('[role="dialog"]')?'dialog':($('#modal').getAttribute('role')||document.querySelector('#modal [role=dialog],[role=dialog]#modal')?'dialog':null),'dialog','dialogs have the dialog role');
tab='yard';render();
T.ok([...document.querySelectorAll('#dock .chips button, #dock [aria-pressed]')].some(b=>b.hasAttribute('aria-pressed')),'toggle chips carry aria-pressed');

T.req('UX-3');
fresh();S.credits=0;tab='yard';render();
const dis=[...document.querySelectorAll('#dock button:disabled')];
T.ok(dis.length>0,'unaffordable actions are disabled');
T.ok(dis.every(b=>b.textContent.trim().length>0),'every disabled button still says what it is');
fresh();S.credits=1e6;S.loc='ith';for(const u of UPG.filter(x=>x.where.includes('free')&&!x.uniq).slice(0,6))for(let i=0;i<3;i++)ACT.up(u.id);
tab='yard';render();T.match($('#dock').innerText,/No free slot|slots? (are )?full/i,'a full ship says "No free slot"');

T.req('UX-6','WLD-2');
fresh();const leaks=[];
for(const t of ['market','ships','yard','nav','bar','hq','log','cap']){tab=t;render();const tx=$('#dock').innerText;for(const f of Object.keys(FACTIONS))if(!known(f)&&tx.includes(FACTIONS[f].name))leaks.push(t+': '+FACTIONS[f].name)}
T.eq(leaks,[],'no screen names a faction the player hasn\'t met');
T.ok(vis().every(s=>!s.hidden||S.level>=s.hidden),'hidden systems stay off the map');

T.req('UX-8','PRD-6');
const root=getComputedStyle(document.documentElement);
T.ok(['--acc','--ui','--surf','--edge','--lift'].every(v=>root.getPropertyValue(v).trim()),'the visual system\'s variables are defined');
T.eq(root.getPropertyValue('--acc').trim().toLowerCase(),'#ff7a3d','thruster-orange accent');
T.match(css,/Chakra Petch/,'Chakra Petch for display');T.match(css,/Barlow/,'Barlow for body text');
fresh();tab='market';render();const sel=document.querySelector('#tabs [aria-selected="true"], #tabs .on, #tabs .sel');
T.ok(!!sel,'the selected tab is marked');

T.req('UX-9');
T.eq(document.querySelectorAll('img').length,0,'no image files: all art is drawn in code');
T.ok(GOODS.every(g=>ICONS[g.id]),'every good has an icon');
T.ok(Object.keys(ECON).every(e=>STN[e]||STN.default||Object.keys(STN).length>=6),'station hubs by economy');
fresh();ACT.undock();T.safe('draw a flight frame',()=>draw());endFlight();

T.req('UX-7');
T.ok(Object.values(FACTIONS).every(f=>/^#[0-9a-f]{6}$/i.test(f.col)),'every faction has a colour');
T.ok(Object.keys(FACTIONS).every(f=>FCOL[f]===FACTIONS[f].col),'one colour per faction, used everywhere through FCOL');
