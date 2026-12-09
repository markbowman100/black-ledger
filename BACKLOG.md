# Black Ledger backlog

Add ideas anywhere in "Ideas" in plain words; no format needed. Then say "let's do the top two in the backlog".
Requirement IDs (e.g. `TRV-4a`) refer to [REQUIREMENTS.md](REQUIREMENTS.md).

## Next up
- Nothing queued.

## Later: when brainstorming and prototyping wind down
- Nothing queued.

## Ideas
- Professional art: brief a freelance artist for faction emblems, ship silhouettes, stations and portraits (style test first).

## Done, not yet pushed
- 2026-12-08 · Bigger touch targets on phones (REQUIREMENTS UX-5, DEF-7). On touch screens every button, chip, tab
  and the Shipyard's "Class bonus only" checkbox is at least 40 px tall (market Buy/Sell buttons were 32 px). Desktop
  is unchanged. The market tab gets about 100 px longer on a phone. Screenshots via `run.py` now emulate touch below
  600 px wide, so they show the phone layout players get.

## Live on Pages
Pushing to `main` deploys the game to GitHub Pages. Entries up to 2026-12-09 also name the claude.ai artifact version
they were published as; the artifact is retired and stays at version 1796776325-faff.
- 2026-12-08 · Pushed (079c4b5):
  - 2026-12-08 · Full regression suite (`tests/`). `python tests/run_all.py` runs about 590 checks in 100 s: syntax and
    static checks, 16 browser test files covering every system (careers, trading, supplies, difficulty, customs, flight
    and docking, combat, ranks and ships, every mission type, factions and the Great War, endings, saves, phone layout,
    reduced motion), a long seeded play-through with reloads, and the save fixtures. Every requirement is tagged by a
    check or listed in `tests/manual.txt` (2: writing voice, hosting); the run fails if a requirement has neither.
    CLAUDE.md and the skill now require a test for each new requirement and bug fix. Found DEF-7 (small touch targets).
- 2026-12-08 · Pushed (febc661):
  - 2026-12-08 · Difficulty levels (REQUIREMENTS DIF-1 to DIF-4). New careers choose Relaxed, Moderate, Hard or Ironclad,
    fixed for the career. It changes starting credits, market margins, store days, fuel/repair/ration prices, rescues
    (3 / 1 / 1 / none), customs odds and fines, damage taken, pirate and hunter encounters, and mission pay. Score is
    multiplied ×0.6 / 1 / 1.3 / 1.6, and the level shows on the Captain tab, Careers list, epilogue and hall of legends.
    Existing careers are Moderate, which plays as before.
- 2026-12-08 · Pushed (7b57fa7):
  - 2026-12-08 · Ship supplies (REQUIREMENTS SUP-1 to SUP-7). Your crew (1–5, from hull size; the Mule has 2) eats food
    and drinks water every day, in jumps and in local space. Stores hold 9 days; Provision lockers add 3 days a level.
    Fill them at Shipyard › Services or with Restock all on the Launch tab, or carry food, water and fuel as cargo, which
    the stores and tank draw on. Fuel is now a market good (cheap at industrial and mining worlds, dear on the frontier)
    and costs more in wars. Launching without enough supplies asks first; customs' "Gun the engines" says where you'd run
    and warns when no port is in reach. Running out once brings a distress rescue for 60% of credits and 75% of cargo;
    the second time the career ends ("Lost in the void"). Old saves start with full stores.
  - 2026-12-08 · Fix: a port's Cantina or faction board could crash if the screen opened before the day's board was made
    (seen about once in 600 scripted mission runs).
- 2026-12-09 · Pushed:
  - 2026-12-09 · Export career works on the claude.ai artifact: the file goes through claude.ai's download prompt
    (needs the `downloads` capability declared on the artifact before publishing). Declining does nothing; if the app
    can't save files, the dialog offers the save code. The Pages site is unchanged.
    (Only matters inside claude.ai; the artifact was retired before this was published there.)
- 2026-12-09 · Version 1796776325-faff ("War prices, delivery crash fix, save slots, save files"). The installable app
  applies to the Pages site only. On the artifact, Export career can't download a file (fixed in code later, never published there).
  - 2026-12-08 · Installable app (Pages site): add Black Ledger to the iPhone home screen (Share › Add to Home Screen)
    or install it from Chrome/Edge. It opens full screen with its own icon, plays offline, and on iPhone its storage is
    exempt from Safari's 7-day clearing. Updates still show on the next open. The installed iPhone app keeps separate
    saves from Safari: move careers with Export career / Import save file. (REQUIREMENTS TEC-11)
  - 2026-12-08 · Save files: Export career saves the career as a small text file (share sheet on phones for Save to
    Files / iCloud Drive, a download elsewhere); Import save file loads one into a chosen slot. The file holds a save
    code, so files and codes are interchangeable. A station note reminds you to back up every 30 days without one, and
    the Captain screen shows the last backup day. (REQUIREMENTS TEC-6e)
  - 2026-12-08 · Save slots: nine careers per browser. Careers (title screen, Captain screen and after an epilogue) lists
    each slot with level, location, day, credits, ship and save time, to load, start, delete or copy a code. Continue
    opens the last slot played. New careers and save codes ask which slot to use, confirming before replacing one
    (the replaced career goes to the backup). Existing saves appear as slot 1. A full-storage warning replaces silent
    save failures. (REQUIREMENTS TEC-6d)
  - 2026-12-08 · Fixed: docking to complete a tier 2+ delivery mission crashed the game before it saved, so the career was
    stuck arriving at the destination and crashed again on every reload (found at Ninefold Anchorage). Stuck saves recover:
    the next dock completes the delivery. The bug dated from the first build.
  - 2026-12-08 · Fixed: the Cantina's conflict summary said a trade war's "fighting is still spreading"; it now says the embargo is.
  - 2026-12-08 · War prices: open wars and the Great War now raise every good near the front. Water, food, medicine, arms
    and stims take the full rise (×1.75 open war, ×1.8 Great War) and everything else half of it. Before, only six goods
    rose (machinery and electronics fully in the Great War; they now rise ×1.4). Trade wars and blood feuds unchanged.
- 2026-12-08 · Version 1796695143-be93 ("Faction speciality modules"):
  - 2026-12-07 · Faction speciality modules: ten factions make a unique module sold only at their ports (Helix smart
    warheads, Kolva deep-rock plating, Drift Fleet vector thrusters, Lattice co-pilot, Unbound Exodus compartment, Orrery
    jump calculus, Choir hymnal shield, Syndicate smuggler's lining, Red Sun raider's cycler, Compact war turret). Badged
    and listed first in the Shipyard, with a Specialities filter. Tuned by combat sim so each beats any single standard
    module but not two (numbers in REQUIREMENTS SHP-5a).
- 2026-12-07 · Version 1796670773-2973 ("Faction overhaul, five new factions, safer saves, save codes"):
  - 2026-12-07 · Five new factions: the Drift Fleet, Kolva Commons, Covenant of the Long Voyage, the Unbound and the
    Lattice, each with 2–3 systems (41 in all, map widened), leaders and liaisons with portraits, voice lines, missions,
    a finale, a membership perk and a shipyard stocked to suit them. Selling cores at Lattice ports frees them; selling them elsewhere angers the Lattice.
    Also fixes "the The Pale Choir"-style doubled articles everywhere.
  - 2026-12-07 · Faction identity, step 1: the nine factions have new descriptions (origin, government, shared history),
    a people-and-government label and a motto on their Factions "About" card. The Red Sun Corsairs are now the Red Sun
    Free Crews (ships: "Red Sun raiders"); Marra Kell is their elected captain.
  - 2026-12-07 · Safer saves (DEF-6): saves now carry a version and upgrade step by step; a save that can't be loaded
    shows a message and is never deleted; "New career" always warns before replacing a save. Save fixtures and
    `saves_test.py` added to the skill.
  - 2026-12-07 · Save codes: "Copy save code" on the Captain screen and "Load save code" on the title and Captain
    screens, to back up a career or move it between devices.
- 2026-12-07 · Version 1796606199-9c75 ("Visual pass, jump sequence, missile defence, mid-flight saves, balance"):
  - 2026-12-06 · Bug fixes DEF-1 to DEF-5: no same-port arbitrage (tapered trade bonus, fence bonuses only where banned);
    convictions survive a reload; finale failure costs −10 and keeps your step; reloading keeps today's mission boards; dead code removed.
  - 2026-12-06 · Manual arrival (TRV-4a): jumps drop you into the destination's space 170 km out; fly in and dock yourself;
    customs on docking; refused berths announced on arrival; station marker and distance on the HUD.
  - 2026-12-06 · Visual system pass (UX-8): lit panels instead of outlined boxes; orange kept for main actions and alerts,
    cyan for tabs and focus; segmented sub-tabs; market rows with grouped Buy 1·5·Max / Sell 1·All controls and a
    Contraband divider; status bar with fuel/hull/cargo gauges that collapses to one line on phones; 2×2 title cards;
    title text now says customs inspect you when you dock.
  - 2026-12-06 · Visual passes B and C (UX-9, UX-10): flight gets a faction nebula, glowing engines, shots and explosions,
    lit ship hulls, targeting brackets, hit vignette and screen shake, backed HUD readouts and readable wrapped messages;
    each of the 12 economy types has its own station silhouette (in flight and on the docked banner); line icons for
    goods and factions; credits count up or down; dialogs and tabs ease in; new title emblem. Drawing cost per frame is
    unchanged (about 0.8 ms in the test browser). Reduced-motion players get no shake or animation.
  - 2026-12-06 · Jump sequence (TRV-4b): a rift opens ahead and the ship dives in, stars streak, a hyperspace tunnel,
    you exit through a rift at the destination, and a title card announces the system and the station's distance.
    A refused berth is announced after the title instead of over the tunnel.
  - 2026-12-06 · Missile defence (FLT-17): enemy missiles can be shot down (4 basic gun hits, EMP one-shots them) with a
    "missile inbound" warning; two new Defence modules: Flare launcher (X / FLR, decoys missiles, 2–4 salvos per fight;
    Syndicate, Corsair, Ashfall, Free Worlds and Compact yards) and Point-defence laser (automatic, zaps missiles near you;
    Concord, Helix, Orrery and Compact yards). Smugglers get the class bonus on flares, capital ships on point defence.
  - 2026-12-06 · Bulkhead Hauler ₵48,000 → ₵36,000, so traders leave the Mule about 20 days sooner (balance pass).
  - 2026-12-06 · Standing labels: new "Suspect" at −20 (more customs scans, no contracts, outlaw dock fees); "Wanted" now
    starts at −40, where patrols demand surrender and bounty hunters appear. Captain screen legend rewritten.
  - 2026-12-06 · Mid-flight saves: the game now saves on undocking, plotting a course, arriving in a system, customs
    finding contraband, running from customs, and every few calm seconds in flight. Continue resumes in space.
  - 2026-12-06 · Fence standing: selling contraband still earns Syndicate (or Corsair) standing, now with a dock note
    saying why, and once per good per port per day so splitting a sale into small lots earns nothing extra.
  - 2026-12-06 · Trade balance pass (measurement only, no game change): results in commit 5638c12; trader campaign
    bot added to the skill as `scripts/trader_bot.js`.

## Tooling
- The skill's `run.py` crashes printing `₵` on Windows unless `PYTHONIOENCODING=utf-8` is set; it could set UTF-8 output itself.
- The skill's instructions say `python3` and `/tmp`; on this machine use the Python path and scratchpad in CLAUDE.md.
