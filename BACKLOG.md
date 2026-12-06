# Black Ledger backlog

Add ideas anywhere in "Ideas" in plain words; no format needed. Then say "let's do the top two in the backlog".
Requirement IDs (e.g. `TRV-4a`) refer to [REQUIREMENTS.md](REQUIREMENTS.md).

## Next up
- Publish the unpublished changes below.
- Balance pass: re-measure trade income across a campaign now that the trade bonus tapers to 4% (DEF-1 fix).

## Ideas
- Visual pass B (flight): glow, parallax stars and faction nebula, filled ship silhouettes, smaller station with lights,
  backed HUD readouts, readable phone toasts, hit flashes. Measure phone frame rate before and after.
- Visual pass C (art and motion): station silhouette per economy, icons for goods and factions, credit tick-up,
  dialog and tab transitions (off under reduced motion), cleaner title emblem.
- Save versioning and migrations (DEF-6) before larger features change the save format.
- Decide the open questions in REQUIREMENTS.md §17 (Syndicate standing from fence sales, saving mid-flight,
  standing thresholds, how arbitrage should be prevented).

## Done, not yet published
- 2026-12-06 · Bug fixes DEF-1 to DEF-5: no same-port arbitrage (tapered trade bonus, fence bonuses only where banned);
  convictions survive a reload; finale failure costs −10 and keeps your step; reloading keeps today's mission boards; dead code removed.
- 2026-12-06 · Manual arrival (TRV-4a): jumps drop you into the destination's space 170 km out; fly in and dock yourself;
  customs on docking; refused berths announced on arrival; station marker and distance on the HUD.
- 2026-12-06 · Visual system pass (UX-8): lit panels instead of outlined boxes; orange kept for main actions and alerts,
  cyan for tabs and focus; segmented sub-tabs; market rows with grouped Buy 1·5·Max / Sell 1·All controls and a
  Contraband divider; status bar with fuel/hull/cargo gauges that collapses to one line on phones; 2×2 title cards;
  title text now says customs inspect you when you dock.

## Published
- (nothing yet)

## Tooling
- The skill's `run.py` crashes printing `₵` on Windows unless `PYTHONIOENCODING=utf-8` is set; it could set UTF-8 output itself.
- The skill's instructions say `python3` and `/tmp`; on this machine use the Python path and scratchpad in CLAUDE.md.
