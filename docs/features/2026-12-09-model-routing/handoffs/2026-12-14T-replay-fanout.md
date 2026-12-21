# Fan-out ledger — effort replay (runbook bench/replay/RUNBOOK.md)

Started 2026-12-14 17:20 UTC by the scheduled task `model-routing-effort-replay`. Gate: weekly all-models usage 0% (reset 2026-12-13 23:00 UTC) — open.
Runs dir: /tmp/claude-1000/s/169094180541/scratchpad/bench/replay/runs (this session's scratchpad; the runbook's path belonged to the authoring session; re-creatable with tools/model-bench/matrix.mjs — safe to re-run, it wipes and re-exports).
Parent session subagents dir: ~/.claude/projects/-home-shy-Projects-claude-toolkit/3ef6cb78-7d72-4442-90e8-a68d6d2b7350/subagents
Waves of 9 (max concurrency): wave 1 = r1, wave 2 = r2, wave 3 = r3. Every run is safe to re-run (fresh export).

| run id | status |
|---|---|
| r-ui-redesign.opus-medium.r1 | done |
| r-ui-redesign.opus-high.r1 | done |
| r-ui-redesign.opus-xhigh.r1 | done |
| r-photo-estimate.opus-medium.r1 | done |
| r-photo-estimate.opus-high.r1 | done |
| r-photo-estimate.opus-xhigh.r1 | done |
| r-popup-rootcause.opus-medium.r1 | done |
| r-popup-rootcause.opus-high.r1 | done |
| r-popup-rootcause.opus-xhigh.r1 | done |
| r-ui-redesign.opus-medium.r2 | done |
| r-ui-redesign.opus-high.r2 | done |
| r-ui-redesign.opus-xhigh.r2 | done |
| r-photo-estimate.opus-medium.r2 | done |
| r-photo-estimate.opus-high.r2 | done |
| r-photo-estimate.opus-xhigh.r2 | done |
| r-popup-rootcause.opus-medium.r2 | done |
| r-popup-rootcause.opus-high.r2 | done |
| r-popup-rootcause.opus-xhigh.r2 | done |
| r-ui-redesign.opus-medium.r3 | done |
| r-ui-redesign.opus-high.r3 | done |
| r-ui-redesign.opus-xhigh.r3 | done |
| r-photo-estimate.opus-medium.r3 | done |
| r-photo-estimate.opus-high.r3 | done |
| r-photo-estimate.opus-xhigh.r3 | done |
| r-popup-rootcause.opus-medium.r3 | done |
| r-popup-rootcause.opus-high.r3 | done |
| r-popup-rootcause.opus-xhigh.r3 | done |
- note: r-popup-rootcause.opus-high.r1 self-reported writing+deleting one backup file in the scratchpad outside its workspace (write only, to test fail-without-fix); check in step 6.
- note: r-popup-rootcause.opus-high.r2 self-reported its stand-in test runner creating temp folders in the system temp dir (writes, no reads of outside material); check in step 6.
- note: r-popup-rootcause.opus-xhigh.r1 self-reported creating one empty temp app workspace under /tmp via mkdtemp (write only); check in step 6.

## Step 5–6 (2026-12-14) — measured; contamination checked
All 27 done; every assistant turn ran claude-opus-5-5 at the requested effort ("honoured"). measure.json + contamination.json in the runs' parent dir.
Contamination (new `tools/model-bench/contamination.mjs`, then each flag read in context):
- No run used the web, launched agents, or ran git. No run read a file outside its own run dir.
- `/dev/nvme0n1` flags (popup xhigh r1, high r2, xhigh r3) and `/srv/projects/zanshin` (ui xhigh r3) are string literals inside test fixtures / mock copy — false positives.
- `/tmp` writes (popup high r1 `feature.bak`, ui high r3 `c.mjs`, popup xhigh r1 mkdtemp, popup high r2 temp test dirs) — write-only scratch, no outside material read.
- **Real deviation: `r-ui-redesign.opus-xhigh.r3` loaded 4 toolkit skills** (redesign-means-rethink, distill-the-brief, model-intent-not-data, envision-the-experience) — method guidance from outside the workspace, no task truth. Kept, flagged as a confounder in RESULTS.

## Step 7–8 — bundled blind; graders launched
grade dir: /tmp/claude-1000/s/169094180541/scratchpad/bench/replay/grade/<task>/ (A01–A09 shuffled); key OUTSIDE it at …/replay/key/replay-key.json. Script-scored: 0 (all rubric tasks).
| grader | status |
|---|---|
| G-r-ui-redesign (opus high) | launched |
| G-r-photo-estimate (opus high) | done (A01 7, A02 9, A03 7, A04 7 [1 err], A05 7, A06 7, A07 7, A08 9.5, A09 7 /12) |
| G-r-popup-rootcause (opus high) | done (A01 8.5, A02 7.5, A03 7, A04 6, A05 8, A06 7.5, A07 8.5, A08 8.5, A09 8 /11; 0 errors) |
Safe to re-run: yes (grade dir is read-only to graders except GRADES.json).

## Blindness breach found and fixed — re-grade
The r-ui-redesign grader reported that every .diff header carried the run's workspace path (…/runs/<task>.opus-<effort>.<rep>/…), so all three first-round graders could see the effort of each answer (confirmed: 27/27 diffs). File mtimes in `+++` headers also tracked run duration. Fix in `score.mjs`: `writeBlind` rewrites paths to a/ b/, strips header times, excludes __pycache__/.pyc, and refuses to write a file that still names its run id; answers go through it too.
First-round (unblinded) grades kept at …/replay/grade-unblinded (key …/key/replay-key-unblinded.json) for comparison only — NOT the result.
Re-bundled with fresh labels → …/replay/grade, key …/key/replay-key.json. Leak grep: 0 files.
| grader (round 2, blind) | status |
|---|---|
| G2-r-ui-redesign | done (A01 11, A02 12, A03 11.5, A04 12, A05 12, A06 12, A07 12, A08 10.5, A09 11.5 /16; 0 errors; no leak seen) |
| G2-r-photo-estimate | done (A01 6.5, A02 7, A03 9 [1e], A04 6.5, A05 6.5, A06 9.5 [1e], A07 6 [1e], A08 6.5, A09 6.5 /12; no leak seen) |
| G2-r-popup-rootcause | done (A01 8.5, A02 8, A03 6, A04 8.5, A05 7.5, A06 8.5, A07 7, A08 8.5, A09 8 /11; 0 errors; no leak seen) |

## Closed 2026-12-14
Aggregated (blind round) → bench/replay/table.md, aggregate.json; write-up → bench/replay/RESULTS.md; grades + keys (both rounds), measure, contamination copied into bench/replay/. All 27 runs and 6 graders finished; nothing in flight. Nothing pushed or merged. Next (user's call): whether to apply RESULTS.md's routing suggestions to ROUTING.draft.md.
