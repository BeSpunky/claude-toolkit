# Fan-out ledger — visual bench phase 1 (bench/visual/DESIGN.md)

Approved by the user 2026-12-14: "Build and run it". 294 runs = 7 tasks × 14 cells (fable/opus × medium/high/xhigh/max; sonnet/haiku × medium/high/xhigh) × 3 repeats.
Runs dir: /tmp/claude-1000/s/169094180541/scratchpad/bench/visual/runs (matrix.json there; re-creatable with tools/model-bench/matrix.mjs — safe to re-run, it wipes each workspace).
Dispatch: three orchestrator subagents (O-r1, O-r2, O-r3), one per repeat, each at most 3 runs at once (9 total), so ~300 completion notices stay out of the main context. Each orchestrator keeps its own status file /tmp/claude-1000/s/169094180541/scratchpad/bench/visual/status-rN.tsv (run id, status), the source of truth for this ledger.
Measure: node tools/model-bench/measure.mjs ~/.claude/projects/-home-shy-Projects-claude-toolkit/3ef6cb78-7d72-4442-90e8-a68d6d2b7350/subagents (nested runs land there too, as in phase B).

| unit | status |
|---|---|
| O-r1 (98 runs) | launched |
| O-r2 (98 runs) | launched |
| O-r3 (98 runs) | launched |
| judge page + bundler (main session) | building |

## 2026-12-14 ~19:00 UTC — judge page published (test), loop verified
Artifact "Mock judging": slug bc3461cb-fece-431c-9d58-9edfe6c53bbb, https://claude.ai/artifact/QEwQ5Ac9Kb4t2KgUCBRJSn — db declared (rules: scores read view, write owner). Published with 8 early mocks as a test; the full bundle replaces them.
Verified: bundle (blind labels, duplicates), craft (0 errors, 60 fps at concurrency 1; favicon served), page locally against a db stand-in (score, tags, keys from inside a mock, phone frame, undo, resume), and the real db by db_write/db_query/delete. Not verified: the page's own db calls on claude.ai (the browser pane is not signed in) — first thing to confirm when the user opens it.

## 2026-12-15 07:45Z — batch 1 published (user: "Publish what's done")

- The user had opened the test page and found every empty task marked "Done" (the old page, fixed but unpublished). Their 9 scores on the light task saved on claude.ai; kept in `bench/visual/early-scores.json`.
- Scores are now keyed by mock and showing (`task~label~occurrence`); `bundle.mjs --append --finished=<ids>` keeps earlier labels and order. The 9 db rows were moved to the new keys (old ones deleted).
- Batch 1: 126 mocks (cloud-plane 46 showings, light-axis 36, rose-home 10, soft-light 46 incl. the test 8). Artifact version `1797320733-49b1`. Key: `bench/visual/key/visual-key.json` (never published).
- Contamination on finished runs: no reads of outside material. Several runs probed for shader validators (`which glslangValidator`, `ls /usr/bin`, `~/.cache`, python GL modules) to compile-check GLSL; none rendered or screenshotted. Noted, not excluded.
- Craft checks deferred to the end (the judge never sees them).
- Next batch: re-run `finished.txt` from the status files, `bundle.mjs … --append --finished=…`, publish in patch mode (new files + manifest.json).

## 2026-12-15 09:16Z — batch 2 (+30 mocks, 156 total) published, version `1797326201-e67b`

- Fable had hit its usage limit (49 runs skipped); the user said it reset, and all three dispatchers were told to requeue them.
- Judging guidance given to the user: score the whole page against the whole prompt (the world counts); a fixable flaw on a strong page is a 4, a flaw that breaks the core of the brief a 3; B only for a page that does not work.

## 2026-12-15 — reason tags on the judge page (version 1797331105-7140)
- The user asked how their drifting scores can be read objectively. Answer: hidden duplicates measure test-retest noise, shuffle spreads drift evenly, ~20 data points per model×effort; analysis to check for drift over scoring order and use within-task ranks. Added one-click reason tags, saved as codes with each score: B broken, O off-brief, D flawed detail, T hard to read, M annoying motion, J janky/slow, U ugly, G generic, I great idea, W wow. Codes never get renamed. A head-to-head (A-or-B) round for close calls is planned after scoring.
- Finding: some mock agents opened their own output in the shared Browser pane (file:// tabs for rose-home fable-high r3, rose-home opus-max r2/r3, ship-rhythm sonnet-medium r2, ship-rhythm haiku-high r3). Those runs could see their render; the others could not. To check every transcript for browser tool use in the contamination pass and decide whether to flag, exclude or re-run.
- Correction (same day): a scan of all 183 bench transcripts found no browser tool use and no screenshot or headless render by any run; the "chrome" matches were UI-chrome comments in their own code. The file:// tabs were not opened by the runs' tools (likely the desktop app auto-previewing an HTML path). No run saw its render, so nothing to flag, exclude or re-run.

## 2026-12-15 — batch 3 published (version 1797331694-46e2)
- +18 mocks, 174 in total (191 showings incl. duplicates). The finished set is now status-file `done` ∪ runs whose transcript ends in a delivered handback with a mock on disk: dispatchers r1 and r2 had sat 40–85 min on delivered reports without recording them (nudged by SendMessage).

## 2026-12-15 — batch 4 published (version 1797334931-e191)
- +18 mocks, 192 in total (210 showings). All three dispatchers resumed; they appear to wake only once a whole batch of their children has finished, so a slow Fable max run holds back its siblings' records.

## 2026-12-15 — batch 5 published (version 1797340381-4ead)
- +25 mocks, 217 in total (237 showings). Batch step scripted (scratch `batch.sh`: finished set, append, tell scan, page check, publish list).

## 2026-12-15 — batch 6 published (version 1797345831-b33c)
- +28 mocks, 245 in total (268 showings).

## 2026-12-15 — good-quality tags (version 1797348488-937d)
- The user: "the interface should also allow me to tag good qualities. Not just the faulty ones … wow and great idea … are too wide, maybe." Added a Right row, each the mirror of a fault on Shift+its key: +O nails the brief, +D crafted details, +T clear, +M lovely motion, +J smooth, +U beautiful; I (relabelled "Original idea") moves to Shift+G, W to Shift+W (old i / w keys still work). Codes unchanged.
- UX pair added at the user's request (version 1797349744-dfb1): X "UX fault / missed" (x), +X "Incredible UX" (Shift+X).
- 15:51 (version 1797349862-5895): the user reported "Tags are not being saved". The db showed tags on every recent score; the gap was a tag changed AFTER a showing was scored (e.g. stepping back with ←), which only a re-score would save. Now a tag change on a scored showing saves at once ("Tags saved"), and tags on an unscored showing are kept as a draft while stepping around.

## 2026-12-15 — batch 7 published (version 1797351260-419c)
- +16 mocks, 261 in total (286 showings).

### 2026-12-15 17:45 UTC — batch 8 published

- 18 more mocks: 279 of 294 bundled, 306 showings. Live version `1797356704-aa8d`. Tell scan clean.
- r3 dispatcher finished: 98/98 done. It reported one Fable usage-limit stop: 15 Fable runs were marked skipped:limit, then requeued after the reset, and all completed.
- Rule note: r3 reported that `v-coupon-drag.fable-max.r3` wrote a temporary syntax-check file one level above its workspace and deleted it in the same command. Its output may be slightly outside the rules, so flag it in the analysis.
- Outstanding: r1 has 3 launched and 9 queued (v-ship-rhythm, v-crane-icon). r2 has 3 launched (v-crane-icon fable high/xhigh/max).

### 2026-12-15 19:15 UTC — batch 9 published

- 9 more mocks: 288 of 294 bundled, 316 showings. Live version `1797362133-50f5`. Tell scan clean.
- The r2 dispatcher finished: 98 of 98 done. It hit one Fable usage limit and requeued 17 runs after the reset; all of them completed.
- Rule notes from r2: these runs reported briefly writing scratch files outside their workspace and then deleting them:
  - `v-rose-home.opus-medium.r2`
  - `v-light-axis.opus-xhigh.r2`
  - `v-cloud-plane.opus-max.r2`
  Flag them in the analysis next to `v-coupon-drag.fable-max.r3`.
- Outstanding: the last 6 runs, all r1 v-crane-icon: fable-high, opus-high and fable-xhigh launched; opus-xhigh, fable-max and opus-max queued.

### 2026-12-15 20:45 UTC — batch 10 published

- 4 more mocks: 292 of 294 bundled, 320 showings. Live version `1797367555-4c6f`. Tell scan clean.
- Outstanding: the last 2 runs, `v-crane-icon.fable-max.r1` and `v-crane-icon.opus-max.r1`, both launched.

### 2026-12-15 20:58 UTC — batch 11 published: generation complete

- All 294 mocks bundled, 322 showings. Live version `1797368305-cd22`. Tell scan clean.
- All three dispatchers have finished (r1, r2, r3: 98 each). No generation agent is still running.
- r1 retries: 3 runs hit the 128k output-token cap on their first attempt and succeeded on retry:
  - `v-soft-light.fable-max.r1`
  - `v-cloud-plane.haiku-xhigh.r1`
  - `v-cloud-plane.opus-max.r1`
  Treat each as a first-attempt failure when scoring reliability.
- r1 rule notes: these runs wrote scratch files outside their workspace and then deleted them:
  - `v-light-axis.opus-high.r1`
  - `v-rose-home.opus-xhigh.r1`
  - `v-cloud-plane.opus-high.r1` (two scripts; its own report calls this a rule slip)
- Full list of rule-note runs for the analysis: the three above, the three from r2, and `v-coupon-drag.fable-max.r3`.
- Next: the user scores. Then contamination, measure and craft, read the scores, report.mjs, RESULTS.md, and a proposal for the routing line.

### 2026-12-17 — shortcuts work from any focus

- User: "Make keyboard shortcuts work regardless of where the focus is"
- Change: the key handler now runs in the capture phase, on the page window and on each mock's document. Each mock document is hooked as soon as it exists and again on load. If a mock cannot be hooked (another origin), focus is taken back from it, so the shortcuts still work. Clicks and drags inside the mock are unaffected. Held keys no longer repeat a toggle.
- Tested locally against a mock that stops key events:
  - With focus inside the mock, Shift+U, d, then 4 saved `{score 4, tags [+U, D]}` and moved to the next mock.
  - With focus left on a tag button, 3 scored the mock.

### 2026-12-17 — arrows after a mouse score

- User: "The arrow buttons stop working after I change a score with the mouse", then: "I have to click in the mock itself then it works".
- Could not reproduce locally, even with three origins (host frame, page, mocks) and mocks that take focus on load. Clicking in a mock fixes it because `reclaimFocus` calls `window.focus()`. So the live host, or the user's browser, leaves keyboard focus off the page after a click on its buttons.
- Fix 1: a click on the page's own controls now blurs the button and calls `window.focus()`, the same move that a click in a mock makes.
- Fix 2: a mock counts as hooked only once its own document is hooked; its blank placeholder document no longer counts. Focus is also reclaimed on load, for a mock that took focus while loading. This closes a race in which focus could stay in a cross-origin mock.
- Verified in the three-origin setup: score with the mouse, then Left steps back; change a score with the mouse, then Left still works. Not verified on the live host: the user should confirm.
- Confirmed on the live page by the user: "Yes, fixed".

### 2026-12-17 — key bridge: the root fix for shortcuts

- User: "I can't arrow key twice in a row. I have to click the mock in between"
- Cause: after a step, the newly loaded mock takes keyboard focus. On the live page mocks are another origin, so the page can neither listen inside them nor reliably take focus back out. Reproduced locally (page on localhost, mocks on 127.0.0.1, mocks that focus themselves on load): focus ended up on the mock's frame.
- Fix: `bundle.mjs` now adds one line to every bundled mock's index.html, `KEY_BRIDGE`. It posts each key pressed inside the mock to the page. The page accepts messages only from the mock on show, and runs its normal key handler.
  - The page's old focus workarounds are removed: the hook into the mock's document, and taking focus back. Its keys now have one path.
  - Kept: a click on a page button blurs the button and focuses the page.
  - The bridge is applied to every mock on each bundle run, idempotently.
- Checks:
  - Re-running the bundle left every task's order and the key unchanged.
  - Tell scan of the bridge line: clean.
  - Verified cross-origin, with focus inside a focus-grabbing mock: Right ×3 stepped 1→4; Shift+U, d, 4 saved `{4, [+U, D]}`; Left ×2 stepped back.
- Live version `1797500826-be9c`. All 294 mock pages were re-uploaded in two calls.
- Confirmed on the live page by the user: "Yes, fixed".

### 2026-12-17 — the chat scrolled from inside the panel

- User: "the focus is shifted from the artifact panel to this chat window. I can see that because up and down arrow scroll the chat"
- Cause: not lost focus, but scroll chaining. Up and Down are not shortcuts, and the page body is `overflow:hidden`. So a scroll key in a mock, or on the page, that has nothing to scroll is passed up frame by frame to the host, which here is the chat.
  - Reproduced with three origins: Down scrolled the host page by 40px while focus stayed in the artifact frame.
- Fix: `html{overscroll-behavior:none}` on the judge page. Scrolls stop at the page's edge, and the mocks' own scrolling is untouched.
- Verified in the same setup: Down ×3 and Up ×1 left the host at scrollY 0, and Right ×3 stepped 1→4. Live version `1797502728-3874`. Not yet confirmed by the user.

### 2026-12-17 — tags laid out as the keyboard

- User: "I don't want to learn the letters for each tag. I want to visually match the first tag with the first key, the last tag with the last key."
- Change: the tags form a 10-column grid shaped like the keyboard's letter rows.
  - Wrong is the top row, `Q`…`P`; Right is the home row, `A`…`;`.
  - Each column pairs a fault with its opposite, on vertically adjacent keys: Off-brief `W` over Nails the brief `S`.
  - `Doesn't work` (`Q`) has no good twin. `Wow` (`;`) has no fault twin, which leaves `P` free for phone/desktop.
  - Replay moved from `R`, which is now Hard to read, to `Space`.
  - Keys are matched by `KeyboardEvent.code`, the physical position, so the shortcuts work in any keyboard layout. Scores match `Digit1`–`Digit5` and the numpad.
  - Tag codes are unchanged, so earlier scores keep their meaning.
- Bridge v2: `KEY_BRIDGE` now also carries `code`. `bridgeKeys` replaces any earlier bridge version, so each page has exactly one. A second run changes nothing. All 294 mocks were re-uploaded.
- Verified cross-origin, focus inside a focus-grabbing mock:
  - Q, S, L, R toggled the matching tags, and 4 saved `[B, +O, I, T, W]`. A dispatched Semicolon toggled Wow; the test tool's own `;` key sends a different code.
  - With focus in the mock: E, J, P, Space, 3 saved `{3, [D, +U], phone}`.
- Live version `1797503213-d8d8`.
- Confirmed on the live page by the user: "Yes, works".

### 2026-12-20 — decided: later checks are challenger rounds, not full re-scores

- On a voice call (transcribed by speech recognition, not typed), the user asked whether a full scoring like this would have to be repeated. They agreed to a quick differential check instead: "If it's differential and it doesn't take a lot of time, yeah." When asked whether to set it up as part of this work: "Yeah".
- Decision: this full scoring is the baseline. When a new model arrives, it runs the same briefs, and each task gets one side-by-side choice between the new model's mock and today's winner. That is about one choice per task, minutes not hours.
- Build: an A-or-B mode in the judge page, which is also the planned head-to-head round for close calls, plus a runner that generates only the challenger's mocks.
- Order: it needs today's winners, so it is built after the analysis of this round, not before.

### 2026-12-21 — scoring done, analysis written and reviewed

- User: "So I'm done scoring the mocks. I got tired through the last ones … So those have 1 to 5 score without tags." The untagged tasks are soft-light (6 of 46 tagged) and rose-home (22 of 46).
- 322 showings saved to `bench/visual/scores.jsonl`. Wrote `tools/model-bench/visual/report.mjs`, which produces `report.md` and `report.json`, and `bench/visual/RESULTS.md`.
- Contamination: no browser or outside reads. Seven runs probed for shader or tool binaries; 50 runs wrote scratch scripts to the session scratch folder.
- Drift: the raw early-vs-late rise came from cell mix, since batches were appended in completion order. Against same-cell runs it is ±0.05, and duplicates shifted +0.07.
- Sanity review, fix mode. The two statistical fixes were verified in the diff:
  - Run noise is now pooled: ±0.61, or about ±0.51 for the model alone.
  - The bootstrap uses Rao–Wu n−1 draws. Opus medium's P(≥ best) went from 0.12 to 0.17.
  - The RESULTS claims were corrected: Fisher p≈0.3 on keep-as-is 8 vs 4, the 128k cap recorded for one retry only, and scratch-write counts and location.
- Result: top·medium (Opus medium) holds as the value pick. Opus max is best overall and made the most keep-as-is mocks, at about 7× the tokens.
- Open for the user: whether "never max" gets a named exception for one-shot mocks. Craft facts are still running headless (`craft.json`, about 3 h at concurrency 1).

### 2026-12-21 — independent review of the scoring (fan-out)

- User: "send agents to review the results of my scoring, have them review separately. And independently. Have them draw their own conclusions … Do not bias them in any way. I want to verify that the recommendations that come through are uniform."
- Bundle: `<scratch>/review-bundle/`, containing README (facts only), briefs, scores, key, cost attempts and outside-access.
  - Models are blinded as M1–M4. The mapping is kept outside the bundle at `bench/visual/key/review-unblind.json`.
  - Left out: RESULTS.md, report.*, the routing draft, this ledger, and any conclusion of mine.
- Units, all safe to re-run: R1 on opus, R2 on fable, R3 on sonnet. Each writes `out/R<n>.md` and returns at most 300 words.
- **R3 (sonnet), done.** Recommendation:
  - Default: M2·medium.
  - Escalate to M2·max for a weak first mock or a high-stakes one; the gain is unproven (+0.23, CI −0.19 to +0.62).
  - Second choice: M4·high. M4·medium is weak, M3 always weak, and M1 only reaches the top at xhigh.
  - Possible exception: icon tasks favour M4 xhigh/max. That rests on 3 runs, so it is a lead, not a finding.

  Insights: effort buys little once a model is capable; model matters more than effort; the judge is reliable (r=0.89 on repeats). Full report: `out/R3.md`.
- **R1 (opus), done.** Recommendation:
  - Default: M2·medium, the cheapest of an indistinguishable top group.
  - When quality matters: best of 2–3 M2·medium mocks. Best of 3 is 4.43, against 4.05 for one M2·max, at lower cost.
  - Icons: M4 at high or above (+0.67, p≈0.015, one task).
  - If M2 is unavailable: M4·high, never M4·medium. M1 needs xhigh; never use M3.

  Insights: the model matters more than effort, and each model has its own saturation point; "max is best" when pooled is an artefact of which models ran max; runs vary a lot, so the best of a few beats more effort; the strong models win on craft and beauty, not on working pages.

  Limits: one task per kind; ~24 s median look; soft-light is fatigue-affected (6.6 s median), and dropping it shrinks M2's lead but flips nothing. Full report: `out/R1.md`.
- **R2 (fable), done.** Recommendation:
  - Default: M2·medium.
  - One-shot work with no time limit: M2·max.
  - A weak medium mock: re-roll medium first.
  - Icons: M4·xhigh.
  - No M2: M4·high. Never M3, M4·medium or M1·medium.

  Insights: model over effort; per-model thresholds; a weak mock is mostly a hard brief. Full report: `out/R2.md`.
- **All three accounted for; the fan-out is closed.** Reports are kept in `bench/visual/independent-review/`, with the comparison in `SYNTHESIS.md`. Unblinding: M1 sonnet, M2 opus, M3 haiku, M4 fable.
  - Uniform: Opus·medium as default; max's lead unproven; per-model effort thresholds (Opus medium, Fable high, Sonnet xhigh, Haiku never); Fable·high as fallback; an icon lead for Fable; the judge consistent.
  - Split: how to buy extra quality. R1 says best of 2–3 medium, R2 says re-roll medium and keep max for one-shot work, R3 says escalate to max.

### 2026-12-21 — decided: two mediums, pick one

- Asked which rule to use when a mock matters. The user: "Two mediums, pick one".
- `ROUTING.draft.md`'s visual line is updated, the mocks entry is removed from "untested kinds", and a decision note is added to RESULTS.md. "Never max" stands.
- Still open: the craft facts (headless, running); the challenger-round tool, which needs today's winners and is now unblocked; the draft's overall approval; and landing on development, which waits on the user.
