// @reduced-motion
// Players who ask for reduced motion get no animation: values change instantly.
T.req('UX-10','TEC-10','TRV-4b');
T.ok(RM.matches,'the browser asks for reduced motion');
T.eq([WOUT(),WTUN()],[.35,0],'the jump becomes a short fade with no tunnel');
fresh();ACT.launch('dus');charge();jump();
T.ok(F&&F.station.sid==='dus','the jump still arrives');endFlight();
fresh();S.credits+=500;hud();
T.match($('#hud').innerText,/₵3,500/,'credits change instantly, without counting up');
