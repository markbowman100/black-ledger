# Regression suite

```bash
export PYTHONIOENCODING=utf-8
PY=/c/Users/Mark/AppData/Local/Programs/Python/Python312/python.exe
"$PY" tests/run_all.py                 # everything, about 100 s; must end "ALL PASSED"
"$PY" tests/run_all.py --quick         # skip @slow files (mission sweep, long play)
"$PY" tests/run_all.py --only 06       # one file (matches the name)
"$PY" tests/run_all.py --build old.html  # run against another build, e.g. to prove a new test fails on it
"$PY" tests/run_all.py -v              # list every check
```
Needs Playwright with Chromium (`pip install playwright && playwright install chromium`) and Node.

## What it runs
1. Syntax check (`black-ledger-dev/scripts/check.js`) and static checks on the files (TEC-1, TEC-3, TEC-11).
2. Each `NN_name.test.js`, in a fresh browser page, against a test copy made by `mktest.py`.
3. The save fixtures (`black-ledger-dev/scripts/saves_test.py`).
4. Requirement coverage: every ID in REQUIREMENTS.md must be tagged by a passing check or listed in `manual.txt`.
   Tags naming an ID that doesn't exist also fail.

## Writing a test
A test file is the body of an async function, evaluated inside the game's scope after `lib.js`, so it can use `S`,
`ACT`, `SYS` and every game function. Tag each group of checks with the requirements it covers, then check:
```js
T.req('DIF-2');                 // following checks count toward DIF-2
fresh('hard');                  // new career on a difficulty, dialogs cleared
T.eq(S.credits, 2000, 'Hard starts with 2,000 credits');
T.ok(cond, 'what the player should see');   // also: near, range, match, safe (no throw)
return T.done();                // last line
```
Helpers in `lib.js`: `travel(id)`, `jump(id)`, `toStation()`, `tick(n)` (one frame loop step, including warp and
arrival), `press(label)`, `closeAll()`, `mtitle()`, `mbody()`, `withRandom(v, fn)`, `sleep(ms)`.

Headers in the first lines: `// @viewport 390x844`, `// @slow`, `// @live` (real frame loop), `// @reduced-motion`.

## Rules
- **New or changed requirement:** add or update a check tagged with its ID in the same change. If it can't be
  automated, add a line to `manual.txt` saying why and how to check it by hand.
- **Bug fix:** add a check that fails on the old build (`--build`) and passes on the new one.
- **Known defect not fixed yet:** check it with `T.known('DEF-n', cond, msg)` and list DEF-n as `Open` in REQUIREMENTS
  §16. It is reported without failing the run; once it passes, the run tells you to close it.
