---
name: black-ledger-dev
description: Use when changing, testing, balancing, reviewing or publishing the Black Ledger browser space game (single-file index.html artifact), or when running its specialist agent team (QA, balance, UX, architecture, content).
---

# Black Ledger development

Black Ledger is a single-file HTML space trading/smuggling/combat sandbox published as a claude.ai artifact.
This skill is the working method for changing it safely, plus a team of specialist agents for the improvement roadmap
(foundation → balance → clarity → feel → depth → mobile).

- Artifact slug: `63bf0a05-6170-44a4-9012-b363dd314828` (title "Black Ledger").
- Architecture map and pitfalls: `references/architecture.md` (read before editing code).
- Agent briefs: `references/agents.md` (read before spawning any agent). Claude Code versions of the same agents are in `agents/`.
- Scripts (all tested): `scripts/mktest.py`, `scripts/check.js`, `scripts/run.py`, `scripts/combat_sim.py`, `scripts/trader_bot.js`, `scripts/saves_test.py`.

## 1. Get the current game onto disk
1. If `index.html` (the game) is already in the working directory or attached, copy it to the working directory and use that.
2. Otherwise ask the person to attach the current `index.html` (they can download it from the artifact). Reading the
   ~280 KB file through `read_artifact` costs a lot of context; use it only if the person can't attach the file, reading it in
   parts and writing it back to disk in one go.
3. Before any edit: `cp index.html index.bak<N>.html` (keep numbered backups; never edit without one).

## 2. Make changes
- Edit with small, anchored Python string replacements: `assert s.count(old)==1` before each `replace`, so a missed or
  duplicated anchor fails loudly instead of silently corrupting the file. Lines are very long; grep with `cut -c1-300`.
- Follow the conventions in `references/architecture.md` (action dispatch `data-a`, `~` for colons, save-compatible state, no alerts).
- New saved state must tolerate old saves: initialise lazily (`S.x=S.x||{}`), or for a rename/restructure bump `SAVE_V`
  and add a `MIGRATE[n]` step plus a fixture in `fixtures/saves/`. Never assume a field exists.
- Keep player-facing text plain and specific. Show odds, costs and consequences before the player commits.

## 3. Test every change (mandatory before publishing)
```bash
node scripts/check.js index.html                      # syntax
python3 scripts/mktest.py index.html /tmp/test.html   # test copy with window.__ev hook
python3 scripts/run.py /tmp/test.html snippet.js [--shot out.png --live --full]
```
- `snippet.js` is ONE JS expression evaluated inside the game's scope, usually an IIFE that calls `newGame()`, sets up
  state, exercises the feature and `return`s a JSON object of observations. The game loop is frozen by default; step
  flight with `update(1/60)` in a loop. Use `--live` for flight screenshots.
- Look at screenshots with the Read tool for any UI change. Check desktop (1300×900) and narrow (390×844) widths.
- Exercise success, failure, edge cases (zero credits, unknown factions, old saves without the new fields) and confirm
  `run.py` reports no page errors.
- Combat or durability changes: run `scripts/combat_sim.py` on the old and new test copies and compare.
- Any change to saved state or loading: run `scripts/saves_test.py index.html` (loads every fixture save; must exit 0).
- Economy changes: run `scripts/trader_bot.js` (a trader campaign bot; see its header) on the old and new test copies and compare.

## 4. Publish
1. `get_artifact` with the slug for the live `version` (and `read` mode).
2. `publish_files` with `slug`, `base_version`, `files:[{as:"index.html", path:"<abs path>"}]`, a short `label`.
3. Tell the person what changed, what you tested, and any trade-offs. Saves carry over automatically, so mention it
   if one won't (it shouldn't).

## 5. Agent team
For larger work, spawn specialist agents with the Agent tool, using the briefs in `references/agents.md`:

| Agent | Use for |
|---|---|
| Playtester (QA) | Regression sweeps, finding bugs, verifying a change end to end |
| Balance Analyst | Campaign bot runs, economy/combat tuning proposals with numbers |
| UX & Onboarding Reviewer | Screen-by-screen clarity review, tutorial and feedback design |
| Code Architect | Save versioning, module split, test harness, mobile-readiness |
| Content Designer | Faction arcs, missions, goods, characters, writing in the game's voice |

Rules:
- Only spawn agents when the person asks for agent help, or the task is large enough that independent work clearly pays off.
- Give each agent the path to the game file and test scripts, the specific question, and the brief's output format.
- Agents that change code work in their own copy (`isolation: "worktree"` where available, or a copied file) and return a
  patch description. Only the main session edits the real `index.html` and publishes.
- For high-stakes changes, have the Playtester verify the work without having written it.
- Relay agents' findings to the person yourself. Their reports are not shown to the person.
