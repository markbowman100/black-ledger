# Black Ledger

A single-file browser space trading, smuggling and combat game (`index.html`), published as a claude.ai artifact
(slug `63bf0a05-6170-44a4-9012-b363dd314828`, title "Black Ledger").

## Files
- `index.html`: the whole game (CSS, DOM, one inline script). The only file the claude.ai artifact needs.
- `manifest.webmanifest`, `sw.js`, `icons/`: make the Pages site installable and playable offline (REQUIREMENTS TEC-11).
  Pages serves them with the game; keep them in step with `index.html`.
- `REQUIREMENTS.md`: how the game works, as numbered requirements (e.g. `TRV-4a`), plus known defects and open questions.
  Read the section for a system before changing it, and update that section in the same change.
- `BACKLOG.md`: what the owner wants next, ideas, and changes not yet published.
- `FACTIONS.md`: design draft for the faction overhaul (identity, history, five new peoples, map growth). Not built yet.
- `black-ledger-dev/`: the project's skill: architecture map, agent briefs and test scripts. `black-ledger-dev.skill` is its packaged copy.

## How to work
- Use the `black-ledger-dev` skill for any change, test, review or publish. Its `references/architecture.md` lists the code
  conventions and pitfalls (`data-a` actions, `~` for colons, no `alert`/`confirm`, save compatibility).
- Git replaces the skill's `index.bak<N>.html` backups: work on a clean tree, and commit each tested change with a short
  message saying what changed for the player. Old `index.bak*.html` files are ignored by git.
- Test every change by running the game, not by reading code. Compare against the previous build when behaviour changes.
- Keep player-facing text accurate. If a number in a description changes, update the description.

## Testing on this machine (Windows, Git Bash)
Python is installed but not on PATH, and the console isn't UTF-8 by default:
```bash
export PYTHONIOENCODING=utf-8
PY=/c/Users/Mark/AppData/Local/Programs/Python/Python312/python.exe
node black-ledger-dev/scripts/check.js index.html                 # syntax
"$PY" black-ledger-dev/scripts/mktest.py index.html <scratch>/test.html
"$PY" black-ledger-dev/scripts/run.py <scratch>/test.html snippet.js [--shot out.png --live --vw 390 --vh 844]
```
Put test copies, snippets and screenshots in the session scratchpad, not in the project. Check UI changes at
1300×900 and 390×844.

## Working with the owner
- They describe what they want the player to experience; work out the mechanics, then explain the design choices and any
  side effects (balance, saves, player-facing text) when reporting back.
- "Let's do X" means build, test and report. "What do you think / how would X work" means propose and wait.
- **Ask before publishing** to the artifact, every time. When reporting finished work, say whether it is published.
- GitHub: `origin` is https://github.com/markbowman100/black-ledger (private; history begins with two early uploads of
  an older build). Commit locally freely, but **push only when the owner asks**. Never force-push or rewrite pushed history.
  The token lives in Windows Credential Manager; never ask for it in chat or write it to a file.
- The game is also served from a GitHub Pages site built from `main`, so **every push goes live**. Treat a push as a
  release: push only tested builds. When reporting, say separately whether a change is pushed (live on Pages) and
  published (live on the artifact).
- When work finishes, move it in `BACKLOG.md` to "Done, not yet published", and to "Published" after a publish.
  "Published" there means the artifact.
