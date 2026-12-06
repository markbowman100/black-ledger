#!/usr/bin/env python3
"""Make a test copy of Black Ledger with a window.__ev(code) hook.

The game's state (S, F, tab...) lives in block-scoped `let`s, so page.evaluate() can't see it.
The hook evals code inside that scope. Usage: mktest.py index.html /tmp/test.html
If the anchor below ever changes (refactor), pick any statement inside the main block instead."""
import sys
src, dst = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf-8').read()
ANCHOR = "let mActs=[];"
if ANCHOR not in s:
    sys.exit(f"anchor {ANCHOR!r} not found: update mktest.py")
open(dst, 'w', encoding='utf-8').write(s.replace(ANCHOR, ANCHOR + "window.__ev=c=>eval(c);", 1))
print(dst)
