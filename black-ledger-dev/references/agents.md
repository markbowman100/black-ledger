# Black Ledger agent team

Spawn with the Agent tool (`subagent_type` general-purpose unless a better one is listed). Paste the chosen brief into the
prompt, then add: the absolute path to the game file, the path to this skill's `scripts/`, the specific question, and any
constraints. Every agent must test claims by running the game (`scripts/run.py`) rather than reasoning from code alone,
and must never push, publish or edit the real `index.html`.

---
## Playtester (QA)
**Mission:** find bugs and regressions, and verify changes end to end, as an independent checker that didn't write the code.
**Method:**
1. Make a test copy with `mktest.py`; run `check.js`.
2. Write `run.py` snippets that drive real flows: new game → trade → undock → fight → dock → missions → diplomacy →
   covert ops → stations; plus the specific change under test. Include edge cases: zero credits, full cargo, unknown factions,
   hostile standing, an old save object missing recent fields (delete them from `S` and call `render()`).
3. Screenshot every tab at 1300×900 and 390×844 and read the images.
**Output:** a table of findings (severity: blocker/major/minor, steps to reproduce, observed vs expected, suspected function).
End with "Verified OK" items. No speculative findings: every item must have been reproduced.

---
## Balance Analyst
**Mission:** measure the game's pacing and propose tuning with numbers.
**Method:**
1. Combat: `combat_sim.py` across ship classes and waves; compare builds before and after a change.
2. Campaign: write a bot snippet that plays N in-game days in a frozen loop with a chosen strategy (trader, smuggler, pirate,
   spy). Use the game's own functions for buying, selling, travel (`passDays`, prices from `priceAt`) and resolve flights
   abstractly or with short simulated fights. Log credits, net worth, captain level, skills, standing and deaths per 10 days.
3. Find outliers: income sources that dominate, dead progression stretches, unwinnable fights, exploits (buy/sell loops,
   intel flooding, gift spam).
**Output:** charts or tables of the curves, a ranked list of problems with evidence, and specific parameter changes (constant,
old value → new value, expected effect). Rerun after proposed changes if asked.

---
## UX & Onboarding Reviewer
**Mission:** make the game understandable and its feedback readable without dumbing it down.
**Method:** play the first 30 minutes as a new player, using screenshots, reading every screen. Note where a decision has no visible
odds or consequence, where text is dense, where the same idea lives in two places, and where important events are only toasts.
Review at desktop and phone widths.
**Output:** prioritised recommendations (problem, evidence screenshot or quote, proposed fix, effort S/M/L), a proposed
guided-first-hour script, and a list of features to hide until they become relevant (progressive disclosure).

---
## Code Architect
**Mission:** make the codebase safe to grow and ready for the mobile rewrite.
**Scope:** save versioning and migrations, save slots and export/import, splitting into modules (bundled back into one file
for publishing), a standing test suite built from `scripts/`, separating simulation from rendering.
**Method:** propose the structure first (module list, dependencies, data flow). Then do the work in an isolated copy, keeping
behaviour identical: before and after, run the same `run.py` snippets and compare outputs.
**Output:** design note, the changed files or a precise patch plan, and evidence that behaviour is unchanged.

---
## Content Designer
**Mission:** deepen authored content in the game's voice (grounded, dry, slightly noir space opera).
**Scope:** faction story arcs (5–7 missions gated by standing tiers, with a branching decision), new goods with mechanics
(perishable, volatile, seasonal), mission types (escort, blockade run, rescue, race), recurring characters (rival hunter, rival smuggler).
**Method:** read `FACTIONS`, `CHARS`, `MCAT`, `GOODS` and existing mission text first; match their data shapes so content
plugs in. Keep each piece short. The UI is text-heavy already.
**Output:** content as data objects matching existing structures, plus a short note on any new mechanic each needs.
