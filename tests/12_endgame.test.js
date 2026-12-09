// Endgame: legacies, other endings, score, the epilogue newspaper and hall of legends.

T.req('END-1');
fresh();S.credits=1600000;S.rep.helix=45;learn('helix');S.loc='spi';
ACT.buyboard();acceptAll();
T.ok((S.legacies||[]).some(l=>l.k==='dynasty')||S.ended,'buying a Helix board seat earns Merchant Dynasty');
$('#epi').hidden=true;
fresh();offerLegacy('legend',{f:'vey'});
T.eq(S.legacies.map(l=>l.k),['legend'],'a legacy is recorded');
offerLegacy('legend',{f:'vey'});T.eq(S.legacies.length,1,'each legacy can be claimed once');
T.ok(S.scenes.some(s=>s.type==='legacy'),'earning one offers to end the career');
S.scenes=[];tab='cap';render();
T.ok(!!document.querySelector('[data-a="retire:legend"]'),'or retire with it later from the Captain tab');
ACT.retire('legend');press('Retire');
T.match($('#epi').innerText,/THE LAST RUN/,'retiring with a legacy shows its epilogue');$('#epi').hidden=true;
for(const [k,x,head] of [['dynasty',{},/MERCHANT DYNASTY/],['champion',{f:'concord',boss:'X'},/CHAMPION OF THE CONCORD/],['lord',{f:'vey',boss:'Y'},/NEW POWER/],['kingmaker',{bloc:'co'},/KINGMAKER/]]){
 fresh();epilogue(k,x);T.match($('#epi').innerText,head,`${k} epilogue headline`);$('#epi').hidden=true}

T.req('END-2');
for(const [k,head] of [['retired',/A CAPTAIN RETIRES/],['lost',/LOST WITH ALL HANDS/],['hunted',/HUNTED DOWN/],['prison',/LIFE IN A CELL/],['bankrupt',/BROKE AND GROUNDED/],['void',/LOST IN THE VOID/]]){
 fresh();epilogue(k,{f:'concord'});T.match($('#epi').innerText,head,`${k} ending`);$('#epi').hidden=true}
fresh();tab='cap';render();ACT.retire();T.match(mtitle(),/Retire now/,'retire any time from the Captain tab');press('Retire');
T.match($('#epi').innerText,/A CAPTAIN RETIRES/,'retiring ends the career');$('#epi').hidden=true;

T.req('END-3');
fresh();S.credits=50000;S.level=4;S.stats.kills=10;S.stats.smuggled=20;for(const f in S.rep)S.rep[f]=0;S.rep.free=30;S.legacies=[{k:'legend'}];
const exp=Math.round(netWorth()/500+4*150+10*6+20*3+30*4+1500+3500);
T.eq(score('legend'),exp,'score = net worth/500 + 150×level + 6×kills + 3×smuggled + 4×positive standing + 1,500/legacy + ending bonus');
T.eq(score('lost')+3500,score('legend'),'bad endings get no bonus');

T.req('END-4','PRD-4','SCR-1');
localStorage.removeItem('black-ledger-hall');
for(let i=0;i<10;i++){const keep=localStorage.getItem('black-ledger-hall');fresh();if(keep)localStorage.setItem('black-ledger-hall',keep);S.credits=i*10000;epilogue('retired');$('#epi').hidden=true}
const hall=JSON.parse(localStorage.getItem('black-ledger-hall'));
T.eq(hall.length,8,'the hall keeps the top 8');
T.ok(hall.every((h,i)=>i===0||hall[i-1].score>=h.score),'sorted by score');
fresh();learn('concord');epilogue('retired');const ep=$('#epi').innerText;
T.match(ep,/The Expanse Ledger/,'newspaper masthead');
T.match(ep,/Independent captain|captain level/,'career title');
T.match(ep,/remember|curse|glass/,'how known factions remember the captain');
T.match(ep,/Great War|war/i,'the Great War outcome');
T.match(ep,/Net worth[\s\S]*Legacy score/,'stats and score');
T.match(ep,/Hall of legends/,'hall of legends');
$('#epi').hidden=true;
