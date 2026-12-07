# Black Ledger — reverse-engineered requirements

Context file for anyone changing the game (people and agents). It records what the game is required to do, as
inferred from `index.html` (1,862 lines; reviewed in full on 2026-12-06 and kept current with each change since;
published build: artifact version `1796606199-9c75`, 2026-12-07), so that changes can be checked against
intended behaviour. Numbers are the live values; treat them as the current spec, not as sacred.

- **Spec vs. defect:** sections 1–15 describe intended behaviour. Section 16 lists places where the code
  contradicts that intent (verified by running the game unless marked otherwise). Section 17 lists open design questions.
- **IDs** (e.g. `ECO-4`) let tests, issues and agent reports point at a requirement.
- **Code names** in `backticks` are the functions and tables that implement each rule. The architecture map and pitfalls
  are in [black-ledger-dev/references/architecture.md](black-ledger-dev/references/architecture.md).

---

## 1. Product

**PRD-1** Black Ledger is a single-player, browser-based space trading, smuggling and combat sandbox with a
career arc. The pitch on the title screen: *"Buy low, fly hard, sell high … Every port inspects. Every faction remembers."*

**PRD-2** Four pillars, each a viable way to play and to end a career:
| Pillar | Core verbs | Signature risk |
|---|---|---|
| Trade | buy cheap by economy type, sell where scarce, contracts | price pressure, pirates |
| Smuggle | carry contraband past customs and patrols | inspection, seizure, convictions |
| Fight | bounties, hunts, raids, robbery, station assaults | ship loss = career over |
| Intrigue | diplomacy, enlistment, espionage, the Great War | standing, suspicion, treason |

**PRD-3** Permadeath career: losing the ship ends the career with an epilogue. There is no respawn.

**PRD-4** Every career ends in a newspaper-style epilogue with a score and a local hall of fame (§14).

**PRD-5** Voice: grounded, dry, slightly noir space opera. Player-facing text is plain and specific.
Odds, costs and consequences are shown **before** the player commits (this rule shapes almost every UI below).

**PRD-6** Visual identity (from the CSS header): "a smuggler's cockpit console": deep teal-black void, bone ink,
thruster-orange accent (`--acc #ff7a3d`), faction colours layered on top. Fonts: Chakra Petch (display) and Barlow (body).

## 2. Platform and technical constraints

**TEC-1** One self-contained `index.html`: inline CSS, inline DOM, one inline `<script>`. No build step, no libraries.
**TEC-2** Published as a claude.ai artifact (slug `63bf0a05-6170-44a4-9012-b363dd314828`). It runs sandboxed, so
`alert`, `confirm` and `prompt` are not allowed; all dialogs go through `modal(title, html, actions)`.
**TEC-3** The only network dependency is Google Fonts; the game must remain fully playable if fonts fail (system fallbacks).
**TEC-4** Persistence is `localStorage` only:
  - `black-ledger-save-v1`: the whole game state `S` as JSON, with `S.v === 1`.
  - `black-ledger-hall`: the top 8 finished careers.
  Storage errors must be swallowed silently (private mode, quota).
**TEC-5** Saving happens when docking (`dock()`), after each story scene resolves, and in flight: on undocking, on
plotting a course, on arriving in a new system, when port customs find contraband, on running from customs, and every 4 s
of flight with no attacking hostiles. `S.fly` records how to rebuild the flight (`local`, `arrive`, `caught`, `escape`,
plus any paid course and transponder spoof); Continue calls `resumeFlight()` when it is set, and docking clears it.
Positions, NPC ships, fights and uncollected loot are not saved: a resumed flight starts calm near the station (or with
customs security still chasing, for `escape`), and the paid course is restored without charging fuel again. A
customs inspection that found contraband resumes at the same "Contraband found" choice, so closing the tab can't reroll
it. Saves without `S.fly` load docked as before.
**TEC-6** Old saves must keep loading. New state fields are initialised lazily (`S.x = S.x || {}`) or in the
`ACT.cont` migration block. A save is never assumed to have a field newer than `v:1`'s original shape.
**TEC-7** All script lives in one block scope `{ … }`; nothing is exported to `window` (tests use the `__ev` hook from `mktest.py`).
**TEC-8** Click handling is a single delegated listener: `data-a="action:arg1:arg2"` → `ACT[action](arg1, arg2)`.
Arguments that contain `:` are encoded as `~`.
**TEC-9** The flight loop runs on `requestAnimationFrame` with `dt` capped at 0.05 s. The simulation (`update(dt)`) must be
steppable headlessly with no rendering (combat sims and tests rely on this).
**TEC-10** Must work with mouse and keyboard, and on touch screens (coarse pointer shows on-screen flight buttons).
Layout must hold from 390 px to desktop widths (breakpoints at 460/560/640/760/900 px). Respects `prefers-reduced-motion`.

## 3. Game structure and screens

**SCR-1** Title screen: tagline, "New career", "Continue" (only if a save exists), four pillar cards, flight controls
cheat sheet, and the top 5 of the hall of legends. Starting a new career over an existing save asks for confirmation.
**SCR-2** Docked screen: sticky HUD strip, station banner (procedural art seeded by system id), tabs, panel.
**SCR-3** Docked tabs, in order: Market · Ships · Shipyard · Launch · Cantina · Factions · Missions · Captain.
Tab labels carry counts and alerts (e.g. `Cantina (3)`, `Missions (2) !`, `Captain •` when training XP is unspent).
**SCR-4** HUD shows credits, then gauges for fuel, hull (percent) and cargo, then, when relevant, urgent mission countdowns and
the total bounty on the player, then day, ship name, commission, Great War balance, level, role and unspent training XP.
Gauges turn amber then red as fuel or hull runs low (fuel under 50%/25%, hull under 70%/35%); cargo turns amber when full.
On screens 600 px wide or less only the first group (credits, gauges, alerts) shows; a ▾ button reveals the rest for the
session (not saved).
**SCR-5** The last 6 notes (event log lines) show at the top of the panel; switching tabs clears them.
**SCR-6** Flight screen: full-screen canvas with an in-canvas HUD (shield/hull bars, credits/cargo, ability states,
jump-drive bar, radar, toasts). Readouts sit on translucent backing panels. Messages stack from the bottom, newest
lowest (5 on desktop, 3 on phones), each wrapped to the screen width and fading out after about 7 s. Flight pauses for any modal, the cargo panel (I) and the navigation panel (N).
**SCR-7** Modals pause flight, release held keys, and focus the first enabled action.
**SCR-8** The epilogue replaces everything and offers "Start a new career".

## 4. World

**WLD-1** Nine factions. `lawful` factions run customs; outlaw factions do not.

| id | Name | Kind | Lawful | Bans | Enlistment perk (`FPERK`) |
|---|---|---|---|---|---|
| concord | Concord Authority | Government | yes | stims, dust, arms, data, cores | Concord customs never inspect you at Concord ports |
| helix | Helix Combine | Megacorporation | yes | dust, data, cores | A bigger trade bonus at Helix markets |
| free | Free Worlds Union | Colonial people | yes | dust, cores | Free fuel at Free Worlds ports |
| vey | Vey Syndicate | Black-market cartel | no | — | Fences pay +15% for contraband wherever it's banned |
| orr | Orrery Institute | Scientific guild | yes | arms, stims | Live price intel for visited ports |
| choir | The Pale Choir | Religious order | yes | lux, stims, dust, data, cores | No Choir inspections; free hull repairs at Choir ports |
| ash | Ashfall Reclaimers | Scavenger clans | no | — | Scavengers never raid you; tractor beam (+200 reach) |
| iron | Iron Compact | Mercenary guild | yes | data | A Compact mercenary flies with you; +15% mission pay |
| red | Red Sun Corsairs | Pirate clans | no | — | Corsair raiders never attack you |

**WLD-2** Factions start unknown except the Free Worlds. A faction becomes known when the player docks at its port or
meets its ships (`learn`). Unknown factions display as "Unknown faction" everywhere, including the map, customs and
route details; their laws and the player's standing are hidden.

**WLD-3** 30 star systems on a 1440×920 map (`SYS`). Each has an owner faction, an economy type, a customs strictness
(0.04–0.95), and optionally goods it produces (`prod`, contraband at ×0.5) or buys at a premium (`buy`).
**WLD-4** Four hidden systems appear on the map only at a captain level, and some need standing to dock:

| System | Owner | Appears at | Dock requirement | Special |
|---|---|---|---|---|
| The Drift | vey | level 4 | — | sells every contraband cheaply |
| Admiralty Reach | concord | level 6 | Concord +20 | sells Sovereign and Colossus flagships |
| Blackstar Keep | red | level 8 | Corsairs ≥ 0 | sells Black Sun |
| Spire Zero | helix | level 10 | Helix ≥ 0 | sells Argosy and Colossus |

**WLD-5** 12 goods: 7 legal (water 22, food 48, ore 65, machinery 190, electronics 270, medicine 230, luxury 430) and
5 contraband (stims 210, Dreamdust 320, arms 470, stolen data 390, rogue AI cores 950). Numbers are base prices.
**WLD-6** 12 economy types, each with a price multiplier per legal good (e.g. agricultural food ×0.55, mining ore ×0.5,
frontier medicine ×1.6, cloister medicine ×1.75).

**WLD-7** New career start: ₵3,000; day 1; New Ithaca; a Mule (hull 100, shield 40); fuel 16/16; level 1; 150 training XP;
standing 0 everywhere except Free Worlds +10, Corsairs −10, Ashfall −10. Three random events, faction relations at base
values, and a Great War scheduled for day 110–160.

## 5. Economy and trading

**ECO-1 Price** (`priceAt`) = base × multiplier × local fluctuation × trade pressure, where
- legal goods: multiplier = economy type × shortage ×1.6 × glut ×0.6 × conflict multiplier;
- contraband: ×2.1 where banned, ×0.5 where produced, the port's `buy` premium (×1.5–2.8) where listed, else ×1.05;
  ×1.3 more under a lobbied crackdown;
- fluctuation `S.fl` drifts daily within 0.75–1.3 and mean-reverts toward 1;
- pressure `S.pr` moves 1.2% per unit traded (buys up, sells down), clamped to ×0.55–1.9, and decays 15% a day
  (30% for a Merchant Prince).

**ECO-2 Spread.** Buy = price × (1.05 − tb); sell = price × (0.95 + tb). The raw bonus `tbRaw` sums:
Trading skill ×0.012/level, Broker office ability +0.05, Broker uplink module +0.02/level (×class bonus),
Merchant Prince +0.004 × Trading, Helix membership +0.05 at Helix ports. The effective bonus is softened:
`tb = 0.04 × (1 − e^(−tbRaw/0.04))`, about 1% per Trading level at first and approaching 4% each way
(Trading 3 → 2.4%, 5 → 3.1%, 10 → 3.8%). The Market tab shows the player's live bonus.
**ECO-2a Fence bonuses** apply only where the good is banned (sold through the fence): ×(1.15 + 0.01 × Smuggling) for a
rank-2 Shadow Broker, ×1.15 for Syndicate members.
**ECO-2b Invariant:** at any port that sells a good, its buy-back price is at most 98.5% of its own asking price.
Buying and selling back at the same port must always lose money, for every good, port, skill level and perk combination.

**ECO-3** Goods banned at a port cannot be bought there; they can be sold to the station fence at the banned-price premium.
**ECO-4** Market buttons, in two grouped controls per good: Buy 1 · 5 · Max (limited by credits and free space) and
Sell 1 · All. Contraband rows sit under a "Contraband" divider with a magenta edge. Cargo under contract
(`S.reserved`) cannot be sold or dumped.
**ECO-5** Hold tracks average paid per good (`S.cost`) and shows it; profit on sale (sale − avg cost) feeds captain XP
(profit/25), Trading practice (profit/40) and the career trade-profit stat.
**ECO-6** Selling contraband gives +1 Syndicate standing (Corsair if sold at a Corsair port); selling arms at a Corsair
port +2 Corsairs. Intended: the Syndicate runs the fences and takes a cut. The gain is once per good per port per day,
however the sale is split, and a dock note tells the player (`fenceRep()`).
**ECO-7** Events (`S.events`, max 5, ~22% chance of a new one each day, 5–11 days long): crackdown (lawful only, +0.25 strictness),
shortage (×1.6), glut (×0.6), pirate surge (+0.3 route danger). They are listed under Cantina › News.
**ECO-8** Trade intel: visiting a port records its prices (`snapIntel`). The Launch tab shows the 4 best margins from here to the
selected port, using recorded prices, or live prices for a Merchant Prince or an Orrery member.
**ECO-9** Net worth = credits + ship trade-in value + cargo at base price.

## 6. Travel

**TRV-1** Fuel cost = ceil(distance/32), at least 1. Travel time = round(distance/110) days, at least 1. Fuel capacity 16 (+6 per tank).
**TRV-2** Launch from the Launch tab: pick a system on the map (lines show reachable ones), review the route card (economy,
fuel, days, route danger, banned goods, inspection and detection odds, war-front warnings, escort warnings, trade intel),
then launch. Fuel is spent at launch.
**TRV-3** "Undock into local space" starts a flight with no destination: the player can fight or loot near the station,
plot a course later (N), or re-dock (L). Station-keeping burns 1 fuel every 180 s. Re-docking passes floor(t/150) days
and refunds the fuel if a course had been plotted.
**TRV-4** Travel days pass at the jump (`passDays`), which ticks prices, events, conflicts, relations, the Great War,
espionage and contract deadlines.
**TRV-4a Arrival** (`arrive`): the jump drops the player into the destination's local space, 170 km (1,700 units) out,
facing the station. They fly in and dock manually (L / DOCK, within 62 km, no attackers within 60 km). Customs run on docking,
not on arrival. Local encounters can find a player who lingers (first roll after 20–35 s). The HUD shows the distance to the
station, and an edge arrow points to it while it is off-screen. Escort contracts are judged at the jump (convoy alive →
done, paid on docking). Allies jump with the player; a false transponder stays active until the next dock.
**TRV-4b Jump sequence** (`startWarp`, `warpStep`, `arrStep`): pressing J with a charged drive starts a 1.05 s warp-out
at the source with gameplay frozen: a rift tears open 200 units ahead, stars streak, the ship dives in and the screen
flashes; then `arrive()` runs. The arrival plays a 0.7 s hyperspace tunnel (no control, no docking), an exit rift behind
the ship, stars slowing from streaks to points, and a title card for about 4 s: "Arrived · N days in transit", the
system name, and the station's distance with the dock key (or "Traffic control is refusing you a berth"). A refused-berth
dialog waits until 0.9 s after the tunnel. During the warp-out, jumping, docking, the cargo and course panels and flight
controls are ignored. Reduced motion: a 0.35 s fade out, a 0.35 s fade in and the title card; no streaks or rifts.
**TRV-5** Docking can be refused (`dockBlock`): the station is razed or being refitted after capture; the player is Hostile
(≤ −50); or the port has a standing requirement. A refused berth is announced on arrival in a modal: plot a course elsewhere,
or stay in local space (getting within 150 km starts the station's 15 s "leave or we fire" countdown). Hostile players also
face 2–3 security ships. If no port that will accept them is within fuel range, the modal offers a course to the nearest
such port on reserve fuel. If every port refuses, the least hostile grants a one-time emergency berth (`S.amnesty`).
**TRV-6** Stranded: if no system is in fuel range, the player can beg the dockmaster for exactly enough fuel (−2 standing).
With <₵200 and an empty hold they may also "Give up" (bankrupt ending).
**TRV-7** Docked services: refuel (₵12–22 per unit by faction, +war surcharges, −20% for members, free for Free Worlds members
at Free Worlds ports), repair (₵4/hull point at Helix and Compact ports, ₵6 elsewhere, −20% members, free for Choir members at
Choir ports), restock missiles (₵80 each), and "Service everything".

## 7. Customs, patrols and the law

**LAW-1 Inspection chance** at a lawful port = strictness × (1 − standing/250) + 0.2 if Suspect or worse (≤ −20), then ×0.5 for each of:
ghost field, lobbied "ease customs", stolen patrol codes; ×(1 − 0.02 × Smuggling) for a Shadow Broker; clamped 3%–98%.
Concord and Choir members are never inspected at their own ports. Strictness gains +0.25 under a crackdown event,
+0.25 under a lobbied crackdown, and +0.15 at lawful ports in a non-feud conflict (cap 0.97).
**LAW-2 Detection chance** for n banned units: the first `stash` units are hidden (4% each to find), the rest exposed
(35% each), each scaled by (1 − concealment) × (1 − 0.07 × Smuggling).
**LAW-3** Docking outcomes (customs inspect as the player docks, TRV-4a): no inspection → contraband counts as smuggled; inspection with clean hold → +1 standing;
inspection that misses → smuggled with bonus XP; detection → the "Contraband found" choice (LAW-4).
**LAW-4** When caught (port or patrol), the player chooses, with odds and penalties shown:
- *Lose the manifest* (Shadow Broker, once per trip): no consequences.
- *Surrender*: goods seized, fine = 50% of cargo base value + ₵200, −8 standing, +1 conviction.
- *Bribe* (cost scales with value, strictness and Smuggling; chance 8–92%): success clears it; failure = seizure, double fine,
  −18 standing, +1 conviction.
- *Run / open fire*: keep the cargo, −15 standing, pursuit or the patrol attacks.
Seizure also fails any delivery contract carrying that good.
**LAW-5** Six convictions end the career (prison epilogue); the fifth triggers a warning note.
**LAW-6** Outlaw ports have no customs. If standing there is below −20, dock bosses take a fee of up to ₵400 + ₵100/level.
**LAW-7** Patrols in flight (`patrolHail`): officer-rank members and Fleet Admirals (unless Wanted, ≤ −40) are waved through.
Wanted (≤ −40) players are ordered to surrender (pay 40% of credits and lose contraband) or fight. Otherwise the player can
comply with a scan (detection odds shown), "expedite" with a bribe, or run (−6, attack).
**LAW-8** Standing labels: Hostile ≤ −50 (docking refused, patrols attack), Wanted ≤ −40 (patrols demand surrender,
bounty hunters), Suspect ≤ −20 (more customs scans, no contracts, outlaw dock fees), Neutral,
Friendly ≥ 20, Allied ≥ 50. Standing is clamped to −100…100.
**LAW-9** Bounties on the player (`S.bounties`) come from failed urgent missions, desertion and treason. They lapse on a set day,
spawn faction hunters on routes, and can be settled at that faction's ports, via a Syndicate fixer (+25%), bought off through
diplomacy, or paid off to the hunters (80%).
**LAW-10** Syndicate fixers (at Syndicate ports) reset a lawful faction's standing to −10 for ₵(90 × −standing + 500), half
price for a rank-2 Shadow Broker.

## 8. Flight and combat

**FLT-1** Controls: W/↑ thrust, A/D/←/→ turn, S/↓ brake, Space fire, F missiles, E EMP, Shift afterburner, R nanobots,
Q shield regenerator, X flares, B broadside, C call patrol, H hail/demand cargo, J jump, N navigation, I cargo, L dock, Esc closes cargo.
Touch: an on-screen button set, showing only the buttons for abilities the ship has.
**FLT-2** Jump drive charges at (1 + 0.06 × Piloting)/22 per second × 2 with a fast drive × jump capacitor bonus;
×0.25 when mass-locked (hostile attacker within 450 units, unless afterburning), ×2.5 when no hostiles are attacking.
J jumps once charged at 100%; jumping under fire gives double Piloting practice.
**FLT-3** Encounters on a course are scheduled at 5% charge, plus 50% (chance rises with route danger), plus 70% (bounty
hunters, if any bounty exists), plus forced encounters from contracts. Local space rolls an encounter every 22–48 s (max 6 non-allied ships).
**FLT-4** Encounter table (weights): nothing; skirmish (war fronts nearby); Compact mercs (Compact routes); corsairs (by route
danger, ×1.8 with "fat target"; Ashfall scavengers instead on Ashfall routes); freighter (type matches the route's factions);
Syndicate courier; patrol (lawful routes, more with heat); bounty hunter (if Wanted, ≤ −40, with any lawful faction); faction hunters (if bounty).
Shadow Brokers can slip patrols; a ghost field halves patrol and hunter encounters.
**FLT-5** Corsair/scavenger hail: they let the player go if standing ≥ +25, a Red Sun flag (corsairs) or membership. Otherwise:
fight, sell them your arms at 1.5× base, dump half your cargo, or pay 20% of credits (min ₵300) tribute.
**FLT-6 Damage types** (`DT`): kinetic (guns; 1× shield, 1× hull), energy (turrets, drones, Concord cutters; 1.4× / 0.7×),
explosive (missiles, broadsides; 0.6× / 1.5×), EMP (3× shield, no hull damage). Shields absorb first.
Resistances per type cap at 60%; reactive plating reduces all damage to a floor of 55%.
**FLT-7 Player weapons:** forward guns (9 dmg base, +25%/overcharge level, +5%/Gunnery), auto-turrets (7 dmg energy, 540 range,
also shoot down incoming missiles at 75% per turret cycle), homing missiles (60 dmg, ammo-limited, salvo = launchers), EMP cannon (80 dmg, 3 s
cooldown), escort drones, broadside ring (rank-2 Capital Commander, 8 s cooldown).
**FLT-8 Actives:** afterburner (burst, ignores mass-lock, 30 s cooldown), nanobots (30–70% hull over 4 s, once per fight),
shield regenerator (50–100% shield over 1.5 s, once per fight), flares (see FLT-17). "Once per fight" (and flare salvos)
re-arm after 12 s without attackers.
**FLT-9** Shields regenerate 8%/s of max after 2.5 s without damage (×regen module). Ship size equals hit radius, so big hulls
are easier to hit; this is balanced by their hull, shields and resistances.
**FLT-10** NPC stats scale +4.5% per captain level above 1. 18 NPC types (`NPC`), from Corsair raiders to Concord dreadnoughts
and vault barges. Contract enemies get an extra tier multiplier (`TM.d`: ×1–2.3 hull/shield).
**FLT-11 Kills** give XP, Gunnery practice (2.5× the target's XP), loot pods (70% per loot slot), Concord bounties for corsairs
(unless Concord standing ≤ −20), standing changes from `KREP` (the victim's faction loses its taste for you, its enemies gain),
−1 with the victim's allies, and +2×intensity with the other side of any active war.
**FLT-12 Aggression and crime:** firing on a non-hostile ship costs −3 standing, turns its lawful partners hostile, and adds
heat. Heat in lawful systems summons police (1–4 ships, 40 s cooldown); the victim's faction and its allies may send help.
Members who fire on their own faction are expelled.
**FLT-13 Robbery (H):** demand cargo from the nearest unarmed ship within 520 units. Success chance 10–92% from weapons,
Gunnery, Corsair standing and the Pirate Lord role. Success drops half the loot (full for a Pirate Lord), −5 with the victim,
+2 Corsairs, a crime. Refusal turns them hostile.
**FLT-14 Loot pods** fade after 45 s and are scooped on contact (30 units) or pulled in by a tractor beam. When the hold is full
the player is told to dump cargo (I). Looting a war wreck while its side's ships are within 720 units risks being seen
(standing loss and attacks).
**FLT-15** Player death: explosion, then after 1.8 s the "lost with all hands" epilogue, or "hunted down" if a faction hunter was present.
**FLT-17 Missile defence:** enemy missiles (ships and stations) carry armour of 30 + 15% of warhead damage, capped at 50
(about 34 for ship missiles, 42 for station missiles): 4 hits from base guns, 3 with upgraded guns. Player guns, turret fire,
drones and point defence damage them (hit radius 6); EMP destroys one outright. A kill gives 4 Gunnery practice. Damaged
missiles flash and show a health bar. While missiles home on the player within 700 units, a blinking "MISSILE INBOUND ×N"
warning names the counter (flares or "shoot it down"). Countermeasure modules:
- **Flare launcher** (`flare`, active, X / FLR): drops 3 flares behind the ship; each incoming missile within 600 units is
  decoyed with chance 58% + 12% × level (×class bonus, max 95%) and bursts harmlessly on its flare. Salvos per fight =
  round(1 + level) (2/3/4); 1.2 s between salvos; re-armed with the once-per-fight systems.
- **Point-defence laser** (`pdl`, passive): every 0.2 s zaps an incoming missile within 320 units for 12 × level damage,
  staying on the same missile until it dies or leaves range. Never fires at ships or decoyed missiles.
Measured (4-missile salvo from all sides, no shooting): 90 damage unprotected, 53 with point defence 1, 15 with point
defence 3, 20 with flares 1, 8 with both at level 1. Guns alone stop a missile lined up head-on; 15° off the nose they miss.
**FLT-16 Allies in flight:** faction wingman (Commander rank), Compact mercenary (Compact members), Fleet Admiral wingmen
(1, or 2 at rank 2), Corsair escorts (Pirate Lord), convoy freighters (escort missions). Allies are tougher with Piloting.

## 9. Stations

**STN-1** Every port has a station in local space (0, −420). Lawful stations: 48,000 hull and 32,000 shield; outlaw ×0.75.
Resists kinetic 35%, explosive 25%, energy 20%, EMP 50%. 12 mounts: 6 flak, 4 lances, 2 missile batteries.
**STN-2 Warning ladder:** the first player hit draws a warning and a 3 s grace; continued fire raises a final warning; continued
fire after that makes the station hostile (−40 standing, heat, lawful ships join). Warnings reset after 30 s of no hits.
Fire while hostile ships are attacking counts at about a third.
**STN-3** Ships barred from docking who fly within 1,500 units get a 15 s countdown, then the station opens fire.
**STN-4** Hostile stations launch two defence ships every 40 s (max 6 alive).
**STN-5** Each 10% of hull lost costs −4 standing. Hull damage persists between visits (`S.stHP`) and repairs 4% per day.
**STN-6** Destroying a station: −60 with the owner, −15 with its allies, +10 with factions hostile to it, +400 XP, a loot field.
If the player holds a commission with a faction at war with the owner (conflict or the opposing Great War bloc), and the owner
has more than one port, that faction captures the system (`S.own`; +25 standing, +300 XP, war points) and it reopens in 5 days.
Otherwise it is a wreck for 30 days (`S.razed`).

## 10. Progression

**PRG-1 Captain level** 1–12. XP to next level = 80 + 70 × level. XP comes from trade profit, smuggling, kills, robbery and
contracts. Each level grants 80 + 20 × level training XP.
**PRG-2 Milestones:** 2 tier-1 ships and the Jackal; 4 The Drift; 5 choose a role, tier-2 ships; 6 Admiralty Reach;
8 tier-3 ships, Blackstar Keep; 10 role rank 2, flagships, Spire Zero; 12 max.
**PRG-3 Skills** Trading, Smuggling, Piloting, Gunnery, each 0–10. Each level needs 50 + 50 × current level practice.
Practice comes from doing the thing (sale profit, contraband landed, jumps, kills, contracts) or from training XP spent in the
Captain tab. Each skill's effect and practice sources are listed in-game (`SKILLS[k].desc`) and must stay accurate.
**PRG-4 Roles** (choose at level 5; rank 2 at level 10; switching costs ₵25,000): Merchant Prince (Trading 4), Shadow Broker
(Smuggling 4, Syndicate +20), Fleet Admiral (Concord +20), Capital Commander (Gunnery 4), Pirate Lord (Corsairs +20).
Each has rank-1 and rank-2 perks and a flagship (`ROLES`). A role is required for its flagship.
**PRG-5** Notes announce each level, each skill level, each unlocked ship (`unlockNote`) and the role prompt at level 5.

## 11. Ships and outfitting

**SHP-1** 24 hulls in lines: Hauler (Trading), Runner (Smuggling), Fighter and Missile (Gunnery), Scout (Piloting), each with
tiers 1–3 needing skill 3/6/9 and captain level 2/5/8; Hybrids (mixed requirements, level 2 or 5); Flagships (role rank 2,
level 10, sold only at specific ports). Some hulls also need standing (Friendly +20 or Allied +50).
**SHP-2** Each hull has an archetype (capital, missile, gunship, balanced, smuggler, hauler) that drives its class bonus, and
may have abilities (broker office, fat target, ghost field, escort drone, fast drive, afterburner, tractor beam, Red Sun flag,
EMP cannon, broadside).
**SHP-3** Buying a ship trades in the current one at 60% of hull price + 50% of upgrade spend. Upgrades don't transfer. A new hull
must fit the current cargo. Discounts from scenes (15%) or officer rank (10%) apply. Blacklisted yards refuse sales.
**SHP-4** Ships tab: "Sold here" (sorted unlocked-first) and "All ships" (every line, with requirements and where sold), plus a
side-by-side Compare modal.
**SHP-5 Upgrades:** 31 modules in 7 categories, each up to level 3; every level uses one slot (4–12 slots per hull).
Price = base × (level + 1)^1.6, rounded to ₵100. Removing refunds 40% of the last level. Modules are sold only at listed
factions' ports. Class bonus: ×1.5 effect for the archetype's specialities, ×1.15 for everything on a balanced hull.
**SHP-6** Shipyard tab order: Services, Your ship (stats, resists, slots, fitted modules), Outfitting (category chips,
"class bonus only" filter, modules sold elsewhere folded away), Damage-type reference.

## 12. Missions

**MSN-1** At most 4 active missions (faction, freelance, urgent and finale combined).
**MSN-2 Faction tiers** unlock by standing: I ≥ −19, II ≥ 20, III ≥ 40, IV ≥ 60, V ≥ 80. Pay ×1/1.8/3/4.6/7;
standing reward +5/9/13/17/22; failure −5/8/12/16/20; enemy toughness ×1/1.25/1.55/1.9/2.3; tier skill requirement 0/2/3/5/6.
Each faction has its own mission kinds per tier (`MCAT`), e.g. Concord: deliver/hunt → escort/hunt → interdict → ace → warlord.
**MSN-3 Mission types:** delivery (cargo supplied, reserved), consortium haul (buy it yourself), hot cargo (guaranteed patrol),
blockade run (blockade squadron, tight deadline), hunt (kill N ships of a faction anywhere), escort (convoy freighter must
survive from A to B), strike (interdict, raid, heist, ace, warlord, prototype, siege, vault, assassination: spawns on a flight
to or from the target system). Outlaw factions' deliveries are contraband.
**MSN-4** Boards regenerate once per day per port. Hidden ports add a top-tier job. War contracts are added when the port's
faction is in a conflict. Members get +10% pay (+15% Compact) and officers +25% standing.
**MSN-5 Freelance** (Cantina): courier jobs and pirate bounties from independents; no standing involved; offered even where wanted.
**MSN-6 Completion:** deliveries complete on docking at the destination with the goods; hunts and strikes complete when the
count is reached and pay at any port. Completed contracts pay credits, standing, captain XP and skill practice.
**MSN-7 Failure:** missed deadlines, seized cargo, a lost convoy or flying elsewhere with an escort. A missed delivery leaves
the player holding the cargo and costs 6 extra standing.
**MSN-8 Abandon:** costs the same as failing; freelance costs nothing; at the giver's port, supplied cargo can be handed back
for half the penalty; keeping it costs 6 more.
**MSN-9 Urgent missions** (tier ≥ II, offered at most every 5 days per faction): 1.5× pay, +5 standing, short deadline, refusing
costs −4, and failure carries faction-specific consequences (`CONSEQ`: −25 to −35 standing, warrants, bounties up to ₵9,000,
yard blacklists) shown before accepting.
**MSN-10 Story scenes** (`runScene`, portraits of each faction's liaison and leader): thanks after tier III+ wins (choose a
bonus, standing, or a 15% ship discount from a leader), confrontation after failures (pay restitution, explain, or walk out),
promotion on reaching tier III+, urgent requests, enlistment/resignation/expulsion/treason, legacy offers. Scenes queue and
play on docking.

## 13. Factions, diplomacy and war

**DIP-1 Inter-faction relations** (−100…100) start from base values (alliances such as Concord–Helix +55; rivalries −20 to −74)
and drift back 0.5/day. Labels: Allied ≥ 40, Friendly ≥ 15, Neutral, Tense, Hostile ≤ −60. Allies send help and resent harm to friends.
**DIP-2 Conflicts** (max 3 at once, ~7% chance a day, among pairs below −25): trade war (8–16 days, ×1.4 prices, tighter customs),
blood feud (5–10 days, ×1.55 on medicine/arms/stims/food, fighting on routes), open war (18–30 days, ×1.75). War prices build from 25%
to full strength over ~70% of the conflict. The war zone grows from one front system per side to 3–4, with a "near the front"
ring (about a third of the effect). The map marks fronts (red dashes) and nearby systems (yellow dots). Ceasefire +5 relations.
**DIP-3 Diplomacy** (Factions › Diplomacy) per known faction, through a channel: in person (at their port), hologram (relay fee
₵200 + 50/level, weaker odds) or text only (standing < −20). The leader takes over from the liaison at +40 (or +20 in person).
Options, each with shown odds and cost: gifts (₵1,000, ₵5,000, preferred goods; diminishing returns, 14-day reset),
apologise, pay off a warrant, buy off a bounty, lift a blacklist, grease customs, ask allies to vouch, broker ceasefires,
lobby for eased customs or a crackdown, influence relations with others (once a day at +40), and Great War moves.
"Trust" scales gifts and favours from 25% effect at standing ≤ 0 to 100% at +50. Big requests have a 3–5 day cooldown;
refusals cost standing; failed bribes to clear your name are refunded.
**DIP-4 Enlistment** (Factions › Services; standing +20, one faction at a time): rank fixed by captain level at enlistment
(Recruit < 4, Officer 4–7, Commander 8+). Perks by rank (fuel/repair discounts and +10% pay; +25% standing gains, no patrol
stops, 10% off ships; a wingman) plus the faction perk (WLD-1). Enlisting costs −8 with each rival. Expulsion if standing
falls below 0 or the player fires on the faction. Resigning costs −30 (−45 and a desertion bounty if served < 20 days).
Joining a rival within 30 days is treason (standing to ≤ −60, bounty, hostility).
**DIP-5 The Great War:** warned ~20 days before it starts (day 110–160). Coalition (Concord, Helix, Choir) vs Uprising (Corsairs,
Syndicate, Ashfall); neutrals (Free Worlds, Orrery, Compact) can be persuaded to join. Lasts up to 60 days. The balance W
(−100…100) moves with kills of bloc ships, war contracts, war-goods sales to a bloc's ports, intel and captures, plus noise.
At ±50 and ±85 the leader captures named enemy systems. Ends at ±99, at the deadline, or by peace terms; winner needs W beyond ±15.
**DIP-6 Espionage** (Cantina › Covert ops; no commission needed; odds from Smuggling, concealment, port strictness and
suspicion): steal intel (once a day per port: patrol codes, trade secrets, fleet movements; lasts 20 days) to sell, trade for
standing, or use (codes halve inspections for 10 days); buy and plant forged evidence to sour relations (can start conflicts);
fit a false transponder for one flight (attacks are blamed on another faction until the cover is blown); hire a clean sweep;
double-agent sales against your own faction; anonymous covert jobs (steal, plant, sabotage −20% station hull, dead drop,
extract a defector), max 3 active. Suspicion per faction (0–100, −1/day) above 40 brings tails and smear campaigns.

## 14. Endgame and scoring

**END-1 Legacies** (each can be claimed once; on earning one, the player can end immediately or retire later from Captain):
- Merchant Dynasty: buy a Helix board seat (₵1,500,000 and Helix +40).
- Champion / Lord of the Underworld: as a Commander-rank member with standing +80, finish the faction's 3-step finale
  (coup for Corsairs, Syndicate, Ashfall).
- The Last Run: Smuggling 8, 250 units smuggled, Syndicate +40; land 30 rogue AI cores at Vesper Cloister within 18 days.
- Kingmaker: put 60+ war points into the winning side of the Great War.
**END-2 Other endings:** retire any time (Captain tab); lost with all hands; hunted down; life in prison (6 convictions); bankrupt.
**END-3 Score** = net worth/500 + 150 × level + 6 × kills + 3 × units smuggled + 4 × total positive standing + 1,500 per legacy
+ ending bonus (legacies 3,500–4,500, retired 500, bad endings 0).
**END-4** Epilogue newspaper: headline per ending, career title, how each known faction remembers the captain, Great War outcome,
stats, score, hall of legends (top 8 kept, top 5 on title).

## 15. UX requirements (cross-cutting)

**UX-1** Show odds before risky choices: inspection and detection on the route card and customs dialogs, bribe chance, robbery
outcome, diplomacy and covert-op odds on their buttons, mission skill requirements, urgent-mission consequences.
**UX-2** Show costs before commitment: confirmations for buying ships, roles, enlisting, resigning, abandoning, retiring,
restarting; fees on every button.
**UX-3** Disabled buttons explain why (inline reason text or the button label, e.g. "No free slot", "Cargo won't fit").
**UX-4** Important events go to notes (persist until the next tab switch) as well as flight toasts; toasts alone are for
transient flight feedback.
**UX-5** Touch targets ≥ 40 px (44 px for primary), visible focus rings, `aria-pressed` on toggle chips, dialog roles on modals.
**UX-6** Unknown information stays unknown (WLD-2); the UI never leaks hidden factions or systems.
**UX-7** Faction colour is used consistently for that faction's name, map ring, ships and tags.
**UX-8** Visual system: orange (`--acc`) marks the main action on a screen and alerts only; instrument cyan (`--ui`) marks
interface chrome: the selected tab, selected sub-view, focus rings, notes and panel frames. Panels are lit surfaces
(`--surf` gradient, faint `--edge` hairline, `--lift` shadow) rather than outlined boxes. Sub-views within a tab are a
segmented control (`[role=tablist]` or `.chips`), not orange buttons. Labels over values are small uppercase with
letter-spacing; numbers use Chakra Petch. Disabled buttons are transparent with dim text, never a faded fill.
**UX-9** Art (all drawn in code, no image files):
- Flight: a nebula tinted by the local faction and economy, on its own layer behind the game canvas (drawn once per
  system, then only moved, so it costs nothing per frame); parallax stars, near ones glowing; additive glow on engines,
  shots, missiles, pods, explosions (with a shock ring) and hostile station turrets; ships have lit hulls with a rim
  light in their colour; hostile ships carry red targeting brackets; hull hits flash a red screen-edge vignette.
- Stations: one docking ring for all (its 12 turrets sit on it), with a hub silhouette per economy (`STN`): domes
  for capitals and farms, armour plates and a dish for military, an asteroid for mining, hulks for salvage, a steeple
  for cloisters, dishes for research, spikes for pirates, and so on. The same art draws the flight station and the
  docked banner.
- Icons: line icons for the 12 goods (market, cargo panel) and the 9 factions (banner tag, route card, Factions strip,
  Captain standings).
**UX-10** Motion: the jump sequence (TRV-4b), screen shake on hull hits, nearby explosions and jump exits, credits counting to their new value, dialogs and
the cargo panel easing in, the panel fading on tab change, the radar sweep. Players who set reduced motion get none
of these (values change instantly).

---

## 16. Deviations found in the current build

Verified by running the game headlessly unless marked *(code reading)*.

| ID | Severity | Finding | Evidence | Where |
|---|---|---|---|---|
| ID | Status | Finding | Fix |
|---|---|---|---|
| DEF-1 | **Fixed** (published 2026-12-07, `1796606199-9c75`) | Buying then selling back at the same port made money once the trade bonus passed 5%: worst case +₵10,513 per 30 rogue AI cores at Calyx Observatory with Trading 10. Syndicate members and rank-2 Shadow Brokers could also sell contraband back to the haven that sold it at +15–25%. | Tapered trade bonus (ECO-2), fence bonuses only where banned (ECO-2a), buy-back invariant (ECO-2b). Verified: every good × port × Trading 0/3/5/8/10 now loses on a round trip (best case −₵12). |
| DEF-2 | **Fixed** (published 2026-12-07, `1796606199-9c75`) | Loading a save reset 5 convictions to 4, dodging the prison ending. | Removed the reset from `ACT.cont`. Verified: 5 stays 5 after reload. |
| DEF-3 | **Fixed** (published 2026-12-07, `1796606199-9c75`) | Finales fail by running out of time, and expiry took the generic tier-V path (−20 and a confrontation) instead of the intended "another chance at −10". The dedicated `c.failed&&c.fin` branch in `dock()` was also unreachable. | Finale expiry in `passDays` and the `dock()` branch both cost −10, keep the finale step and skip the confrontation. Verified on both paths. |
| DEF-4 | **Fixed** (published 2026-12-07, `1796606199-9c75`) | Continue cleared every mission board, so reloading rerolled today's missions. | Boards are kept; only boards holding pre-migration contract shapes are dropped. Verified. |
| DEF-5 | **Fixed** (published 2026-12-07, `1796606199-9c75`) | Dead code in `gameOver()` and a no-op in `ACT.sell`. | Removed. Death still ends in the epilogue (verified). |
| DEF-6 | Open (risk) | Save format is fixed at `v:1`; migrations are an ad-hoc chain inside `ACT.cont`. Any field rename or new required field needs care (TEC-6). | — |

Balance note for DEF-1: high-skill traders now earn less per trade than before (Trading 10 bonus 3.8% each way instead of 12%,
plus no stacking past the spread). Inter-port trading is driven by price differences between economies, as the title screen
promises.

Trade balance pass (2026-12-06, `black-ledger-dev/scripts/trader_bot.js`): an honest trader bot with perfect price
knowledge, no contracts, combat or contraband, buying hauler ships and cargo pods as soon as affordable; 10 campaigns of
150 days per build. Averages:
| | Trade profit day 30 | day 90 | day 150 | Net worth day 150 | Leaves the Mule |
|---|---|---|---|---|---|
| Before DEF-1, no role | ₵19.6k | ₵90.8k | ₵210.7k | ₵115.7k | day ~60 |
| After DEF-1, no role | ₵15.9k | ₵66.1k | ₵121.8k | ₵75.6k | day ~80 |
| Before DEF-1, Merchant Prince | ₵19.3k | ₵140.4k | ₵387.0k | ₵445.8k | day ~50 |
| After DEF-1, Merchant Prince | ₵15.5k | ₵73.7k | ₵142.4k | ₵129.2k | day ~60 |
Findings: the first month is about 20% slower; late income is 40% (no role) to 63% (Merchant) lower, removing the old
Merchant runaway (its bonus reached 21%, past the 10% spread). The Merchant role still roughly doubles a trader's result.
The main pacing drag is the Mule plateau: Trading reaches 5–8 by day 40 but the 20-unit hold caps income at about ₵450/day
until the ₵48,000 Bulkhead Hauler. Simulated options: Bulkhead at ₵36,000 (adopted 2026-12-06) leaves the Mule ~20 days sooner and lifts day-150
results +12% profit / +35% median net worth (no role), +9% profit / +22% net worth (Merchant). Raising the bonus ceiling to 4.5% changed
little (+6% profit) and added variance. Trading levels above 7 add only 0.3% to the bonus.

## 17. Open questions (intent unclear from the code)

None open.

Decided:
- Standing labels match their consequences (owner, 2026-12-06): Suspect from −20, Wanted from −40, Hostile from −50 (LAW-8).
- Contraband sales raising Syndicate standing is intended (owner, 2026-12-06). Now explained to the player and limited to
  once per good per port per day (ECO-6).
- The game should save mid-flight (owner, 2026-12-06). See TEC-5.
- Same-port arbitrage is prevented structurally: with the trade bonus capped at 4% (DEF-1 fix), the best sell price is
  99% of value and the best buy price 101%, so buying and selling at one port always loses at least 2%.

## 18. How to use this file

- Before changing a system, read its section and keep its IDs true, or update the section in the same change.
- When fixing a DEF item, move it to a "Fixed" note with the version label you published.
- Agent reports (QA, balance, UX) should cite IDs, e.g. "violates UX-1: no odds shown on …".
