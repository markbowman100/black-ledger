# Black Ledger architecture map

One `index.html`: CSS, DOM, and one inline `<script>` (~1,830 very long lines). No build step, no dependencies. The Pages site
also serves `manifest.webmanifest`, `sw.js` (network-first service worker, registered only on github.io/localhost) and
`icons/` so it can be installed (REQUIREMENTS TEC-11). Fixed and full-screen elements pad with `env(safe-area-inset-*)`.

## State
- `S`: the saved game, in one of nine slots (`slotKey(n)`: slot 1 is `black-ledger-save-v1`, slots 2–9 add `-s<n>`;
  current slot `SLOT`, last played `black-ledger-slot`; backup `black-ledger-save-backup`; hall of fame `black-ledger-hall`).
  `readSave()` with no argument reads the current slot; use `readSlot(n)` for others. Careers dialog: `careers(mode)`.
  `save()`, `newGame()`, `readSave()` (inspect without changing), `loadCareer()` (upgrade + load), `MIGRATE`, `SAVE_V`,
  `normalise()`, save codes `encodeSave()`/`decodeSave()`. See REQUIREMENTS TEC-6 to TEC-6c.
- `F`: current flight (null when docked). Built in `startFlight(from,to,o)`. `F.p` player body, `F.ships`, `F.bul`, `F.mis`,
  `F.pods`, `F.parts`, `F.pending` (timed callbacks `{t,fn}`), `F.station`, `F.ab` (ability timers), `F.ff` (false flag).
- UI view state lives in `let` globals: `tab`, `barView`, `hqView`, `dipSel`, `shipView`, `yardCat`, `navSel`, `cvX/cvY/cvT`.
- **These `let`s are block-scoped, not on `window`.** Tests reach them through the `window.__ev` hook (`scripts/mktest.py`).

## Data tables (top of script)
`FACTIONS` (9; `lawful` flag, illegal goods), `SYS`/`SYSM` (30 systems; `f` owner, `strict`), `GOODS`/`G` (13, fuel included), `ECON`,
`SHIPS` (24; `arch`, `line`, `size`, `hull`, `sh`, optional `res`), `UPG` (29 modules; `cat`, `where`), `SPEC` (class bonuses),
`ARCH`, `NPC` (18 enemy/traffic types), `DT` (damage types kin/eng/exp/emp), `SKILLS` (trade, smug, pilot, gun), `ROLES`,
`CHARS` (leaders/liaisons), `CTYPE` (conflict types), `ALLIES`, `BLOC`/`FLIPS` (Great War), `LEG` (legacies), `INTK`/`CJK` (espionage).

## Systems → key functions
- Difficulty: `DIFF` table, `DF()` for the current career's level (`S.diff`, default Moderate), `pickDiff(go)` before
  `newGame(d)`, `rescuesLeft()`. New tuning that should vary by level reads `DF()`. See REQUIREMENTS DIF-1 to DIF-4.
- Supplies: `crewOf`, `eatDay` (called from `passDays(n,from,to)`), `payFuel`/`fuelAvail` (tank then cargo fuel), `supShort`,
  `supConfirm`, `fleeTarget`, `starve`/`showRescue`, `ACT.restock`. Stores are `S.food`/`S.water` in rations. See REQUIREMENTS SUP-1 to SUP-7.
- Economy: `priceAt`, `passDays`, events (`newEvent`, `evText`), conflicts (`startConflict`, `zoneOf`, `warE`, `warK`, `conflictMult`).
- Customs: `inspectChance`, `detectChance`, `strictOf`, `customs`, `caught`, `confiscate`.
- Reputation and relations: `addRep`, `standing`, `relOf`/`addRel`/`baseRel`/`relDrift`, `allies`, `dockBlock`.
- Progression: `addXP`, `skillXP` (practice, `sneed`), training XP, `MAXLV` 12, roles, enlistment (`enlist`, `resign`, `rankPerks`).
- Missions: `genM`, `genContracts`, `genFreelance`, `contractText`, sticky missions and bosses (`spawnStrike`), bounties.
- Diplomacy: `odds`, `dipOptions`, `dipDo`, `inflDo`, trust (`trustF`), gifts (`giftVal`), views `pDip`, `pRel`, `pHQ`.
- Espionage: `spyOdds`, `spyDo`, `pCovert`, hooks `spyOnDock`, `spyOnLaunch`, `spyDay`, false flag `ffAggro`/`ffKill`.
- Great War and endgame: `gwOn`, `gwDay`, `addWar`, `addFront`, `applyOwners` (`S.own` captures), `offerLegacy`, `epilogue`.
- Flight: `update(dt)`, `draw()`, `spawnShip`, `hostilize`, `aggro`, `crime`, `kill`, `dmgShip`, `applyDmg`, `hurtPlayer`,
  `fire`, `fireMissiles`, `fireEMP`, `broadside`, `useAb` (afterburner, nanobots, shield regenerator), `tryJump`, `tryDock`.
- Stations: `initStation`, `updStation`, `stationShot` (warning ladder), `dmgStation`, `destroyStation`, `captorOf`, `STT`, `STSC`.
- UI: `render()` (docked screen), tab renderers `pMarket pShips pYard pNav pBar pHQ pLog pCap`, `modal(title,html,acts)`
  (pauses flight), `toast`, `note`, `hud`.

## Tests (`tests/`)
- `run_all.py` runs, in order: syntax check, static checks, every `NN_name.test.js` in a fresh Playwright page against a
  mktest copy, the save fixtures, then requirement coverage against REQUIREMENTS.md and `manual.txt`.
- `lib.js` is evaluated inside the game's scope before each test file and defines `T` (req, ok, eq, near, range, known,
  match, safe, done) and helpers (`fresh(diff)`, `travel`, `jump`, `tick`, `step`, `toStation`, `press`, `closeAll`,
  `withRandom`...). A test file is one async body that ends `return T.done()`.
- Headers on a test file: `// @viewport 390x844`, `// @slow` (skipped by `--quick`), `// @live`, `// @reduced-motion`.
- Pitfalls: warp and arrival run in the frame loop, so use `tick()` not `update()`; `fresh()` hides any open dialog so
  stale callbacks don't fire into a new career; `decodeSave` throws on bad input; roles need level 5.

## Conventions and pitfalls
- **Clicks:** `data-a="action:arg1:arg2"` is split on `:` into at most 3 parts and calls `ACT[action](arg1,arg2)`.
  An argument that contains `:` must encode it as `~` and the handler converts it back.
- No `alert`/`confirm` (the game must also run in sandboxed frames); use `modal`. The only service worker is `sw.js`
  (Pages only), and the only network use is Google Fonts.
- Don't name locals after helpers (`fc`, `fs`, `pct`, `cr`...). Shadowing broke things before.
- Never add a second definition of an existing function name. A stray empty `render(){}` once broke the whole UI.
- Hidden/unknown factions display as "Unknown faction" via `fs()`. Call `learn(f)` when the player meets one.
- Long-running randomness: `R()` is the game RNG; `pick`, `rint`, `clamp` helpers exist.
- Size equals hit radius in combat. Bigger ships are easier to hit, which is balanced with hull, shields and `res`.
- Station hull damage persists in `S.stHP`; wrecks in `S.razed`; Great War captures in `S.own`.
