# Where did higher effort help? Mining the Claude Code history

Date: 2026-12-09. Read-only analysis of the user's transcripts across 19 stores (host `~/.claude/projects` plus the dev-container stores). Scripts: `/tmp/claude-1000/s/001963739368/scratchpad/effort-mine/` (`extract.py`, `table.py`, `commits.py`, `survive.py`, `kinds.py`, `ctype.py`, `appendix.py`).

**Ground rule (from the user):** picking an effort level is not evidence of anything. The user sometimes set high/xhigh only to see how Claude behaved, and keeping a level does not mean it worked better. So no session is scored by its setting, or by a switch between sessions. Each session is scored on its own evidence: was the work committed and did it reach a mainline branch (checked read-only against the repo's git history), was it redone, reverted or fixed by a later session, and what the user said in the chat. Where none of that is visible, the outcome is **unknown**.

## Bottom line

1. **The history can't show a clean effect of effort.** In this history effort is almost entirely tied up with three other things: the model, the time period, and who started the session. Medium is almost all Opus 5.5 user sessions from October to November. High is mostly Opus 4.8, Opus 5 and Fable sessions from July to November. Most xhigh sessions (61 of 78) are Opus 5.5 sessions that *another session* started with a full written brief, from 27 November onward. No task was run twice at different effort levels.
2. **No overall difference shows up, even after holding the model fixed.** In user-started Opus 5.5 sessions, the share of user turns that correct the work is 4.3% at medium, 4.3% at high and 7.2% at xhigh. xhigh was used on the most open-ended work, so its higher rate tells us nothing either way.
3. **The failures fall into types, and the type matters more than the level:**
   - **Missed context.** The work ignored things that existed but weren't in the prompt. The clearest cases are at **medium** (Zanshin redesign, November).
   - **Wrong mental model on a judgment problem.** The fix looked right but was wrong. Seen at **high**: photo-backup time estimates failed three times, and the recurring pop-ups needed three sessions. Higher effort did not cure these at that time.
   - **Ambiguous request.** The user was still working out what they wanted, so the work missed the intent. This happens at every level: medium, high, xhigh and max.
   - **Overreach.** The work went past what was asked. The clearest case is at **xhigh** (a research request where Claude started doing unrequested work).
4. **Where the evidence favours higher effort:** long, multi-constraint work where the constraints already live in the repo or the conversation rather than the prompt. That covers redesigns, consolidations and "make it astonishing" UX work in a mature codebase. Medium sessions on this kind of work drew "did you consider our existing X?" corrections. The xhigh consolidation session did not, though it still needed explicit "leave no room for error" checks. Confidence: **low to moderate** (one task line, different model periods). The briefed xhigh fan-out sessions landed 896 of 1,049 commits (49 of 54 sessions landed work), but nothing comparable ran at medium, so this shows the setup works, not that effort helped.
5. **Where it does not matter:** repetitive, procedural work such as house upgrades and syncs, version bumps and "launch the app". Every level from medium to xhigh landed with zero corrections. Confidence: **moderate**.

## Method

- **Sessions.** One row per main session (`<store>/<project-key>/<session>.jsonl`), read line by line. Subagent transcripts were checked separately: 2,832 of 2,950 copy their parent's effort, so they add no independent variation.
- **Effort.** Taken from the assistant entry's `effort` field and/or the `api-request` entry's `params.output_config.effort`. Where both exist they agree. Five sessions recorded two levels: three mixed high with a little low or medium, and two Crushit sessions mixed high and max. These are counted at their highest level.
- **Effort not recorded.** 502 of 737 main sessions have no effort field. That is every transcript from before about September 2026, plus some later ones. These old transcripts have no `api-request` entries, no effort in system or init entries, and no `/effort` command in the user's turns, so their effort cannot be established. They are **excluded**.
- **User turns.** A user turn is a user entry with typed text. Excluded: tool results, meta and compaction entries, task notifications, messages from peer sessions, scheduled runs, and host-synthetic turns. `<system-reminder>` blocks are stripped and interrupts are counted separately. A session whose opening turn is host-synthetic or SDK-originated, or starts with "Background (from the session that started this one)", counts as **started by a session**.
- **Outcome evidence:**
  - Commit subjects were pulled from the session's own `git commit` commands and matched against the repo's mainline (`main`/`development`), read-only.
  - The branch was checked for being merged into mainline.
  - Fix-ups: `fix…`/`revert…` commits on mainline within 14 days that touch the same non-docs files. This is noisy on frequently edited files, so it was used only as a weak signal.
  - Redo chains: a later session that opens by referring to failed earlier work ("still", "again", "yesterday you…", "should've fixed", "not well implemented").
  - The user's corrections: a regular-expression pass, with every flagged turn then read and sorted into four types:
    - **depth**: missed context, a patch instead of a fix, shallow work;
    - **broken**: still or again not working;
    - **intent**: not what was meant;
    - **overreach**: unrequested or harmful actions.
- **Task kind** comes from a keyword pass over the title or first request (upgrade, review, research, UX/visual, debugging, ops, writing, implementation). It is rough.

## Counts

| | medium | high | xhigh | max |
|---|---|---|---|---|
| Main sessions with known effort (235) | 79 | 75 | 78 | 3 |
| Started by the user | 70 | 67 | 17 | 3 |
| Started by another session (written brief) | 9 | 8 | **61** | 0 |
| Models (user-started) | Opus 5.5 63, Fable 5.2 4, Haiku 2 | Opus 4.8 25, Opus 5.5 21, Opus 5 16, Fable 5.1 5 | Opus 5.5 9, Opus 5 8 | Opus 4.8 2, Fable 1 |
| Period | 1 Oct – 5 Dec | 22 Jun – 27 Nov | 10 Sep – 6 Oct, 27 Nov – 9 Dec | Jul |
| Correction turns ÷ later user turns (user-started) | 4.4% | 4.6% | 6.8% | 20% |
| … Opus 5.5 only | 4.3% | 4.3% | 7.2% | — |
| User-driven sessions (≥2 user turns) with any correction | 15/58 | 25/58 | 6/16 | 2/3 |
| "Depth" corrections per user turn, Opus 5.5 only | 8/722 (1.1%) | 10/442 (2.3%) | 2/293 (0.7%) | — |
| "Overreach" corrections per user turn (all models) | 3/768 | 2/1089 | 3/385 | 0 |
| Commits that reached mainline (user-started) | 263/333 | 206/358 | 162/804* | 40/43 |
| Commits that reached mainline (session-started) | — | 10/16 | 896/1049 | — |

\* 626 of xhigh's commits sit on `feat/ui-consolidation`, which is still in progress and unmerged.

How to read this: the correction counts are small. One long session moves a cell by a whole point, and the efforts differ in model, period and task mix, so **none of the raw differences is evidence about effort.**

## Errata (2026-12-09, from building the replay tasks)

- **Case A:** the medium-effort redesign session did land on mainline (merge `59d20442`). Its later "briefing" home was replaced on 19 Nov, so what survived is the contract/SDK, design-system and interface-as-theme layers. The missed-infrastructure corrections stand.
- **Case D:** the 26 Sep pop-ups (`6ae9d75e`) were test-suite dialogs, a different problem from the in-app alert cards fixed later (`eee88a15`, root cause `d858a36`/`365f56d`: alerts never auto-resolved). "Three attempts at one problem" is not supported; case D is weaker evidence than stated below.

## Natural experiments

No task was attempted twice at different effort levels. The lexical similarity search (`pairs.py`) found no near-identical openings across effort levels in the same project, and no shared feature branches. What exists instead are **task lines**: the same problem carried across several sessions, sometimes at different levels.

### A. Zanshin UI redesign → UI consolidation (medium → xhigh, Opus 5.5 throughout) — *the best case for "effort helped"*
- **11–16 Nov, medium** (`5393c8d7`, 45 user turns). The request was a redesign of the whole app. Corrections:
  - "Did you see the infrastructure we previously developed for custom UIs?", then "Not what I asked. Did you consider our custom UIs infrastructure?";
  - "These designs were made before you considered the customizable UIs";
  - "How are these better? Redesign means rethink".

  Outcome: 1 commit, not on mainline. The design direction was reset twice.
- **16 Nov, medium** (`9c98c175`). The user said the custom-interfaces concept "wasn't designed correctly". The world view failed to open (twice reported). Answered mock choices were not taken in. No commits.
- **19 Nov, medium** (`7403561f`). Opens with "Zanshin is still difficult for me to operate … read between the lines". It misread "one chat" (one chat infrastructure, not one chat view). No commits.
- **27 Nov – 7 Dec, xhigh** (`6f7e8ad5`, 190 user turns, then `ffae5e17`, 79 turns). Abstracting dozens of interacting requirements into one consolidation proposal, then running a fan-out of agents.
  - 11 correction-like turns in 190. Most are about coordination and intent ("Not what I meant", a wrong host instruction in the sibling `ff9a8518`). Only one is a "missed existing context" correction.
  - The user still had to ask: "Review the proposal again against our conversation … leave no room for error."
  - Outcome: 398 + 228 commits on `feat/ui-consolidation`, **not merged yet**, so the final quality is **unknown**.
  - The wave-1 child sessions it spawned (xhigh, below) landed almost everything.
- **Reading.** The medium sessions failed in a specific way: they didn't read existing infrastructure and earlier decisions that the prompt didn't hand them. The xhigh session did not show that failure on a larger, more constrained version of the same problem. **Confounders:** the user had also matured the vision by then (and said earlier that "I don't have a clear vision" was part of the problem), and the xhigh work ran on newer skills (`redesign-means-rethink`, delegation). **Confidence: low to moderate.**

### B. Our-journey redesign (xhigh → medium, Opus 5 → Opus 5.5)
- **10 Sep – 6 Oct, xhigh, Opus 5** (`e077f4f1`, 51 turns, 98 of 103 commits landed). Corrections include "That's not a fix. That's a patch", an avatar distance already tried before, and "Ultrathink of edge cases and facilitate those through the design".
- **6–7 Oct, xhigh, Opus 5** (`5f1a02c7`). An overnight implementation of the plan with a "to the letter" goal. 7 of 8 commits landed.
- **7 Oct, medium, Opus 5.5** (`51fab715`): "nice concepts but … not well implemented". The water effect was too heavy and janky. The following concept rounds failed ("These also don't work", "tired and frustrated … I don't have a clear vision"). 28 of 29 commits landed. One bug report came back the next morning ("Ask to come in doesn't work").
- **Reading.** xhigh produced concepts the user liked, but performance quality slipped: the overnight implementation was criticised the next day. Medium then struggled with *ambiguity* the user owned. **Effort is not the separating variable here.** This line is evidence that xhigh does not guarantee implementation quality on unattended long runs. **Confidence: low.**

### C. Photo-backup time-left estimate (high, Opus 5.5, three attempts)
- **19 Nov, high** (`3a0274db`). Researched and built an estimator.
- **20 Nov, high** (`116185d5`). Opens with "Yesterday you've release a fix … It broke estimates". It was fixed and released.
- **22 Nov, same session**: "Estimates just don't make sense", then "you've been getting this wrong from the moment we created this app".
- Git shows releases r5, r7 and r8 in four days. Later work moved to "catalogue progress" (28 Nov), from a session not in this data (the user also uses Codex).
- **Reading.** This is a modelling and judgment problem: the total is unknown, and the API gives only a rounded count. High effort kept producing plausible-but-wrong fixes. It shows the *type* of task where more reasoning should help (question the model, don't tune the formula), but there is **no comparison at a higher level**. **Confidence that high failed: high. That xhigh would have done better: unknown.**

### D. Zen-station recurring pop-ups (high, Opus 5, three sessions)
- `6ae9d75e` (26 Sep, one turn, 2 commits landed). Then `eee88a15` the next day: "Why am I still seeing these? Our two last conversations should've fixed them."
- The structural fix came only after the user said: "look for places in the code where we should've centralized … instead of creating multiple entrypoints".
- **Reading.** Fixing the symptom where the cause is spread across several entry points failed twice at high. The user had to supply the "find the root cause across the codebase" framing. **Confidence that high failed: high. No higher-level comparison.**

### E. Zanshin self-update hang (high, Opus 4.8 → medium, Opus 5.5, same day)
- `980900c7` (high) diagnosed the hang, got it unstuck and wrote a fix prompt. `abf8b41a` (medium) took the prompt and fixed the root cause.
- **Reading.** When a strong brief carries the context, medium executed well. Later the hang was asked about once more ("Is it hanging again?" at 20:06, while the fix was still in progress). The next day's sessions don't report it again. **Outcome: likely good. Confidence: low.**

### F. Wave-1 fan-out and fixes from session briefs (xhigh, Opus 5.5, 27 Nov – 9 Dec, 61 sessions)
- Each session got a complete written brief and almost no user turns. 49 of 54 sessions that made commits landed them on `development` (896 of 1,049 commits). 21 had fix-ups touching the same files within 14 days. That is a noisy signal on Zanshin's frequently edited files, so most of it is churn, not reverts.
- There is one explicit redo: `d67c0da3` ("the company and its hierarchy"), followed by `3338b052` ("the company page, fixed").
- **Reading.** The setup works. But **no medium control group exists**, so this says nothing about whether xhigh was needed.

### G. Repetitive procedures (all levels)
- House upgrades and syncs: 5 at medium, 5 at high, 4 at xhigh. All landed: 31 of 33, 10 of 10 and 14 of 15 commits. Correction turns: one at medium (a "didn't you merge X?" state confusion), none at high or xhigh.
- The same picture holds for version bumps, "launch the app" and fixing failing tests on development: `1ad2a49f` at high, and `21465332`, `54ef801b` and `e4449541` at xhigh, all landed.
- **Reading.** No sign that effort matters. **Confidence: moderate.**

### H. Ambiguous product or concept work (high and max)
- A personal life-companion app concept (high, Opus 5.5, three forks, about 60 turns each): "That's not exactly what I meant", "I'm still not convinced", "the conclusion the agents made is wrong".
- Crushit "add work" redesign (max, Opus 4.8): about 10 corrections, including "we modeled something wrong".
- Trading-app research (high): "junior-level work … unpolished".
- **Reading.** Even max effort didn't get these right when the request itself was unresolved. That bottleneck is shared understanding, not reasoning depth. **Confidence: moderate.**

### I. Overreach at xhigh
- `9a148b3b` (xhigh, Opus 5): "You're taking initiatives I didn't ask you to. I asked for online research".
- `ff9a8518` (xhigh): told the user to run a container setup command on the host, which had to be undone.
- Medium has its own overreach cases (GPU configuration in `50468939`: "Revert GPU configs and anything you installed").
- **Reading.** Overreach happens at every level, but the share of user turns is highest at xhigh (0.8% vs 0.4% medium and 0.2% high). Higher effort widens scope; on narrow requests that is a cost. **Confidence: low.**

## The conditions that separate the cases

| Candidate condition | Where higher effort looked better / medium looked worse | Where it made no difference or hurt | Verdict |
|---|---|---|---|
| **Context to read beyond what was handed over** | A: medium missed existing custom-UI infrastructure and earlier decisions; the xhigh consolidation absorbed far more context with one such miss | E, F: when a session brief carries the context, medium (E) and xhigh (F) both execute well | **Strongest signal.** Escalate when the request depends on existing systems or earlier decisions the prompt doesn't spell out |
| **Number of interacting constraints** | A (dozens of folded-in requirements); B's edge-case demand ("ultrathink edge cases") | G: one-constraint procedures | Supporting: escalate when many must hold at once |
| **Judgment or modelling vs execution** | C, D: high failed by tuning symptoms; the problem needed rethinking the model or root cause | G, F: execution with a known target | Plausible but **unproven**: there are failures at high, with nothing higher to compare |
| **Ambiguity of the request** | — | H: max and high fail just like medium | **Not an effort problem.** Ask or mock first. Effort doesn't substitute for clarity |
| **Horizon / length, unattended** | A: a long xhigh session held the thread | B: the overnight xhigh run still shipped a heavy implementation | Mixed. Length alone is not a trigger |
| **Novelty vs repetition** | Novel design and architecture (A) | Repeated procedures (G) | Repetition → medium is enough (moderate) |
| **Narrow request with an explicit scope** | — | I: xhigh overreached | Don't escalate narrow asks. Higher effort widens scope |

## Confounders

1. **Model and period.** Medium is Opus 5.5 almost throughout. High spans four models. xhigh is two periods on two models. Model upgrades (Opus 5 → 5.5) happened mid-line in B.
2. **Selection.** The user put xhigh on the biggest, most open-ended efforts (UI consolidation, wave 1) and also used levels experimentally. Harder tasks draw more corrections at any level.
3. **Who started the session.** Most xhigh sessions were started by another session with a full written brief. That makes the brief, not the level, the likely reason they did well.
4. **Skills and tooling.** The toolkit kept changing (sanity-review, redesign-means-rethink, delegation, handoffs), and later sessions benefit from it.
5. **Outcome measurement.** Commit subjects are matched by text: squash merges or reworded commits count as "not landed", and frequently edited files inflate fix-ups. Many sessions make no commits (research, ops, home server), so their outcome is unknown. Work done outside Claude Code (Codex) is invisible.
6. **Missing data.** The 502 sessions without a recorded effort are excluded, including all of May 2026 (389 sessions).

## Signals that should trigger high or xhigh

Each signal below is backed by the cases above. Confidence is low to moderate throughout, because no case is a controlled comparison.

1. **The answer depends on existing systems or earlier decisions the prompt doesn't name.** Examples: "redesign", "consolidate", "make it work with what we have", a mature repo with its own infrastructure. **→ xhigh** (case A).
2. **Many interacting constraints must all hold**, especially when the user is folding in requirements as the conversation goes. **→ xhigh**, plus an explicit check of the result against the conversation (case A).
3. **A fix for this problem has already failed once** ("still", "again", "regression", "yesterday's fix broke…"). **→ escalate at least one level** and require a root-cause or model-level rethink rather than another patch (cases C, D). This is the most actionable trigger, and the history shows the failures.
4. **A judgment or modelling problem with no known target**: estimators, heuristics, policies, "make it feel right". **→ high or xhigh**, with an explicit step that questions the approach (case C).
5. **Design or architecture of something new** that other work will build on. **→ high or xhigh** (cases A, B).

Signals that should **not** trigger escalation:

- Repetitive or procedural work: upgrades, syncs, version bumps, launching, a known failing test with a clear brief (cases F, G).
- Execution of a complete written brief: the brief already did the deep work (cases E, F).
- An ambiguous or exploratory request. Clarify or mock first; max didn't help (case H).
- A narrow, explicitly scoped request. Higher effort tends to overreach (case I).

## What would settle it

The history can't separate effort from model, period and brief quality. To answer the question properly:

- Take tasks matching triggers 1–4 above and **replay 3–5 of them at medium and at xhigh from the same commit**, using the original opening request.
- Score them blind on: the share of required constraints met, whether the work survives review, and whether a later fix was needed.
- Good candidates from this history:
  - the custom-UI redesign request in case A, from its 11 November state;
  - the photo-backup estimator in case C;
  - the pop-up root cause in case D.

## Appendix: one row per session

- `corr` = user turns matching the correction pattern (rough).
- `fix-ups 14d` = later mainline `fix…` commits touching the same files (noisy).
- "landed" = the session's commit subjects found on mainline.
- Outcomes marked poor/mixed come from the redo chains above.
- Task summaries are trimmed to 14 words and personal names are removed.

| session | project | effort | model | date | kind | started by | user/asst turns | corr | commits made/landed | fix-ups 14d | outcome | task (≤14 words) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| e1db6c27 | chbalbez | high | opus-4-8 | 2026-08-07 | implementation | user | 13/123 | 0 | 5/5 | 0 | good: landed 5/5 | Make another version of the business card we rendered which fits a standard wallet. |
| 3da1ff32 | chbalbez | high | opus-5 | 2026-08-23 | upgrade | user | 2/7 | 0 | 0/0 | 0 | unknown (no commits) | /bespunky-project-starter:sync |
| 25bc3397 | chbalbez | high | opus-5 | 2026-08-23 | upgrade | user | 4/52 | 0 | 6/6 | 0 | good: landed 6/6 | /bespunky-project-starter:sync |
| 122c7ff6 | chbalbez | high | opus-5 | 2026-08-23 | ux-visual | user | 15/189 | 1 | 7/6 | 0 | mixed: landed 6/7, 1 corrections | We need to launch the site in "under construction" mode. There's an event coming |
| 4b9fffca | scratch-2026-09-28-d0c | high | opus-5 | 2026-09-28 | debug | user | 1/52 | 0 | 2/0 | 0 | pending/unknown: on branch, not on mainline (0) | TeamViewer retained files cleanup |
| 7e37bbe6 | scratch-2026-09-29-2ab | high | opus-5 | 2026-09-29 | debug | user | 1/121 | 0 | 0/0 | 0 | unknown (no commits) | Kernel version mismatch in Changelog |
| efc980ca | scratch-2026-09-29-696 | high | opus-5 | 2026-09-29 | review | user | 2/55 | 1 | 2/0 | 0 | poor/mixed: user: undo everything | Personal folders parity Ubuntu/Windows |
| 48f9b874 | scratch-2026-09-29-d45 | high | opus-5 | 2026-09-29 | review | user | 1/32 | 0 | 1/0 | 0 | pending/unknown: on branch, not on mainline (0) | TeamViewer leftover cleanup |
| 410b09cf | scratch-2026-12-09-993 | high | opus-5-5 | 2026-12-09 | research | user | 19/124 | 0 | 0/0 | 0 | unknown (no commits) | Token optimization for Opus workflows |
| 57b7f27a | Projects | high | opus-4-8,opus-5 | 2026-09-22 | research | user | 59/909 | 2 | 0/0 | 0 | poor/mixed: user rejected quality, switched model | AI trading app research |
| e139a840 | Projects | high | opus-5-5 | 2026-10-28 | implementation | user | 63/139 | 4 | 1/0 | 0 | pending/unknown: on branch, not on mainline (0) | Personal life companion app concept (fork) |
| 9a4b16c7 | Projects | high | opus-5-5 | 2026-10-28 | implementation | user | 16/21 | 0 | 0/0 | 0 | unknown (no commits) | Personal life companion app concept |
| eeb9b51c | Projects | high | opus-5-5 | 2026-10-28 | implementation | user | 59/184 | 3 | 1/0 | 0 | pending/unknown: on branch, not on mainline (0) | Personal life companion app concept (fork 2) |
| 99a8fff8 | Projects | high | opus-5-5 | 2026-11-02 | debug | session | 0/19 | 0 | 2/0 | 0 | pending/unknown: on branch, not on mainline (0) | Fix house.sh scaffold failing on the Node 26 image |
| 39c7e649 | Projects | high | opus-5-5 | 2026-11-04 | ops | user | 17/91 | 3 | 18/0 | 0 | pending/unknown: on branch, not on mainline (0) | Zanshin repo setup from bundle |
| 8d5c56cf | Projects | high | opus-5-5 | 2026-11-05 | ops | user | 19/148 | 2 | 0/0 | 0 | unknown; corrections | Blender configuration for connection |
| 68b39074 | Projects | high | opus-5-5 | 2026-11-05 | ops | user | 4/17 | 0 | 0/0 | 0 | unknown (no commits) | Blender configuration for connection |
| ac82426b | Projects | high | opus-5-5 | 2026-11-15 | ops | user | 17/217 | 1 | 0/0 | 0 | unknown; corrections | btw: where is the source code you wrote for this? |
| cef32837 | Projects | high | opus-5-5 | 2026-11-15 | ops | user | 15/60 | 0 | 0/0 | 0 | unknown (no commits) | Umbrel MCP server setup |
| 3f8945fa | Projects | high | opus-5-5 | 2026-11-15 | ops | user | 56/776 | 3 | 8/0 | 0 | pending/unknown: on branch, not on mainline (0) | Google Photos backup to home server |
| 3367a232 | Projects | high | opus-5-5 | 2026-11-15 | ops | user | 33/173 | 1 | 0/0 | 0 | unknown; corrections | Umbrel MCP server setup |
| d5dec846 | Projects | high | opus-5-5 | 2026-11-18 | implementation | session | 10/77 | 0 | 0/0 | 0 | unknown (no commits) | Remove the duplicate auto_cool AC engine in HA |
| a1a470ad | Projects | high | opus-5-5 | 2026-11-18 | ops | user | 13/75 | 0 | 2/0 | 0 | pending/unknown: on branch, not on mainline (0) | btw: so the matter hub will be wrapped in an Umbrel app? |
| cdacdf64 | Projects | high | opus-5-5 | 2026-11-18 | ops | user | 46/364 | 0 | 7/0 | 0 | pending/unknown: on branch, not on mainline (0) | Home Assistant MCP connection |
| bacd9c2a | backitup | high | opus-4-8 | 2026-11-26 | ops | user | 28/340 | 0 | 2/0 | 0 | pending/unknown: on branch, not on mainline (2) | Marketing launch handoff |
| 9865acbc | claude-toolkit | high | opus-5-5 | 2026-11-27 | ops | session | 6/70 | 1 | 1/0 | 0 | pending/unknown: on branch, not on mainline (1) | Land the claude-toolkit version bump |
| 4ec403d4 | crushit | high | opus-4-8 | 2026-07-15 | writing | user | 9/582 | 0 | 18/18 | 4 | good: landed 18/18 | /bespunky-workflow:session-handoff our life-model branch contains handoff docs. Read them |
| 7cc0004d | crushit | high | opus-4-8 | 2026-07-20 | ux-visual | user | 1/1 | 0 | 0/0 | 0 | unknown (no commits) | /goal /astonishing-to-use redesign the add work flow UX. It's annoying |
| 9c02b680 | crushit | high | opus-4-8 | 2026-07-20 | implementation | user | 5/88 | 0 | 2/2 | 1 | good: landed 2/2 | The add work module creates a very annoying UX problem. It assumes a lot |
| 4aa1d2ba | crushit | high | opus-4-8 | 2026-07-21 | upgrade | user | 2/11 | 0 | 0/0 | 0 | unknown (no commits) | Update the claude-toolkit plugin |
| bd2cddc3 | crushit | high | opus-4-8 | 2026-07-23 | writing | user | 7/44 | 0 | 2/2 | 0 | good: landed 2/2 | I received an email from Anthropic suggesting we use prompt caching to save API |
| 5fd6486b | crushit | high | opus-5 | 2026-07-27 | upgrade | user | 8/112 | 0 | 3/3 | 0 | good: landed 3/3 | Run the scaffolder's sync from the claude-toolkit plugin |
| 232dfe15 | crushit | high | opus-4-8 | 2026-07-28 | upgrade | user | 2/10 | 0 | 1/1 | 0 | good: landed 1/1 | /bespunky-project-starter:sync |
| 41146dbb | vision-lab | high | opus-4-8 | 2026-06-22 | ux-visual | session | 4/97 | 0 | 0/0 | 0 | unknown (no commits) | Redesign a completely new version. Only work on the world |
| 5667513e | zanshin | high | opus-4-8,opus-5-5 | 2026-11-24 | ux-visual | user | 27/474 | 0 | 23/23 | 37 | good: landed 23/23 | Zanshin onboarding redesign continuation |
| 1ad2a49f | zanshin | high | opus-5-5 | 2026-11-24 | ux-visual | session | 1/90 | 0 | 4/4 | 4 | good: landed 4/4 | Fix pre-existing platform test failures on development |
| 980900c7 | zanshin | high | opus-4-8 | 2026-11-25 | debug | user | 4/32 | 1 | 0/0 | 0 | unknown; corrections | Zanshin update hanging |
| d87035af | zanshin | high | opus-4-8,opus-5-5 | 2026-11-26 | debug | user | 30/387 | 1 | 22/21 | 6 | mixed: landed 21/22, 1 corrections | Zanshin service troubleshooting |
| c971b21a | zanshin | high | opus-4-8 | 2026-11-26 | ops | user | 11/92 | 0 | 2/2 | 3 | good: landed 2/2 | btw: Why does the release command need a company? |
| 7b724a6d | zanshin | high | opus-4-8,opus-5-5 | 2026-11-26 | debug | user | 23/214 | 0 | 4/4 | 1 | good: landed 4/4 | Zanshin distributed computing OS |
| 2a7363e9 | zanshin | high | opus-5-5 | 2026-11-27 | ops | session | 2/126 | 0 | 4/4 | 22 | good: landed 4/4 | Show set-aside decisions in Zanshin's app |
| c577fc48 | zanshin | high | opus-5-5 | 2026-11-27 | review | session | 5/579 | 0 | 5/2 | 0 | good: landed 2/5 | Zanshin: break stuck-task loops, readable briefs |
| 32b6c5bd | zen-station | high | fable-5-1 | 2026-09-15 | review | user | 8/142 | 0 | 8/4 | 1 | good: landed 4/8 | Zen Station OS feature ideas |
| af19669e | zen-station | high | fable-5-1 | 2026-09-15 | review | user | 4/24 | 0 | 1/1 | 0 | good: landed 1/1 | Zen-Station issue d6a3aa40 |
| 7a698b57 | zen-station | high | fable-5-1 | 2026-09-16 | research | user | 2/24 | 0 | 2/2 | 0 | good: landed 2/2 | Zen-station-os feature analysis |
| 4251df5b | zen-station | high | fable-5-1 | 2026-09-21 | review | user | 9/139 | 1 | 15/15 | 0 | poor/mixed: redone in sibling session | ZenStationOS redesign |
| 89324565 | zen-station | high | fable-5-1 | 2026-09-21 | review | user | 28/416 | 1 | 40/33 | 0 | mixed: landed 33/40, 1 corrections | ZenStationOS redesign |
| 3f78ca37 | zen-station | high | opus-5 | 2026-09-22 | debug | user | 9/130 | 2 | 0/0 | 0 | unknown; corrections | Claim 3a8143db5539 hostname checker binding |
| 6ae9d75e | zen-station | high | opus-5 | 2026-09-26 | implementation | user | 1/60 | 0 | 2/2 | 0 | poor/mixed: redone: popups recurred (next-day session) | Recurring popup issue |
| c9af012e | zen-station | high | opus-5 | 2026-09-26 | research | user | 5/153 | 0 | 6/6 | 0 | good: landed 6/6 | Partition layout change investigation |
| abca3206 | zen-station | high | opus-5 | 2026-09-26 | research | user | 2/48 | 0 | 3/3 | 0 | good: landed 3/3 | Fix live-record test asserting retired instructions |
| cee90c93 | zen-station | high | opus-5 | 2026-09-27 | debug | user | 1/102 | 0 | 0/0 | 0 | unknown (no commits) | Fix six pre-existing test failures |
| eee88a15 | zen-station | high | opus-5 | 2026-09-27 | debug | user | 11/251 | 1 | 1/0 | 0 | poor/mixed: third attempt; structural fix | Recurring issue from previous sessions |
| daebc67d | zen-station | high | opus-5 | 2026-09-29 | debug | user | 1/111 | 0 | 3/3 | 0 | good: landed 3/3 | Hard drive usage notifications |
| 930e00e1 | zen-station | high | opus-5 | 2026-09-29 | implementation | user | 2/155 | 0 | 1/1 | 0 | good: landed 1/1 | Version mismatch notifications |
| 0eb224b8 | zen-station | high | opus-5-5 | 2026-11-18 | ops | user | 14/267 | 0 | 14/1 | 0 | good: landed 1/14 | Home server apps handoff doc |
| 5a47e5a4 | zen-station | high | opus-5-5 | 2026-11-18 | ops | user | 31/452 | 0 | 7/3 | 0 | good: landed 3/7 | Umbrel native delivery handoff |
| 8f480362 | zen-station | high | opus-5-5 | 2026-11-19 | ux-visual | user | 3/113 | 0 | 5/2 | 0 | good: landed 2/5 | Favicon updates for home apps |
| 1e916bf1 | zen-station | high | opus-5-5 | 2026-11-19 | review | user | 2/121 | 0 | 0/0 | 0 | unknown (no commits) | Home-store and home-registry redesign |
| 2241a12a | zen-station | high | opus-5-5 | 2026-11-19 | debug | user | 1/26 | 0 | 0/0 | 0 | unknown (no commits) | Home-spike image cleanup |
| 3a0274db | zen-station | high | opus-5-5 | 2026-11-19 | ux-visual | user | 14/295 | 0 | 23/11 | 0 | poor/mixed: redone: estimate fix regressed next day | Photo-backup app icon with Google Photos |
| 52086b15 | zen-station | high | opus-5-5 | 2026-11-20 | research | user | 9/45 | 1 | 1/1 | 0 | poor/mixed: install later undone | App proposals for Umbrel server |
| 7ae4a254 | zen-station | high | opus-4-8 | 2026-11-20 | ops | user | 79/698 | 3 | 13/5 | 0 | mixed: landed 5/13, 3 corrections | btw: how do I ssh the vm from my Ubuntu? |
| 6078461e | zen-station | high | opus-4-8 | 2026-11-20 | ops | user | 81/781 | 6 | 17/5 | 0 | mixed: landed 5/17, 6 corrections | Zanshin home server migration |
| 3c53a0bf | zen-station | high | opus-4-8 | 2026-11-20 | ops | user | 61/575 | 3 | 13/5 | 0 | mixed: landed 5/13, 3 corrections | Side chat |
| ec71bdda | zen-station | high | opus-4-8 | 2026-11-20 | ops | user | 59/580 | 3 | 13/5 | 0 | mixed: landed 5/13, 3 corrections | btw: Check out this output: ``` shy@zanshin:~$ zanshin status Za... |
| 8b84c9e8 | zen-station | high | opus-4-8 | 2026-11-20 | implementation | user | 10/96 | 1 | 0/0 | 0 | poor/mixed: misread intent (disable vs fix) | Disable smart cooling for Shabbat |
| 90c2d915 | zen-station | high | opus-5-5 | 2026-11-20 | debug | session | 0/38 | 0 | 0/0 | 0 | unknown (no commits) | Keep a failed release build's error tail (infra) |
| 116185d5 | zen-station | high | opus-5-5 | 2026-11-20 | debug | user | 12/135 | 1 | 9/5 | 0 | poor/mixed: failed: estimates still wrong 2 days later | Photo-backup estimate regression |
| 792bda80 | zen-station | high | opus-4-8 | 2026-11-23 | ux-visual | user | 31/532 | 3 | 7/0 | 0 | pending/unknown: on branch, not on mainline (0) | Zanshin home server migration |
| 8f5a3d68 | zen-station | high | opus-4-8 | 2026-11-24 | ux-visual | user | 14/261 | 1 | 13/0 | 0 | pending/unknown: on branch, not on mainline (0) | Zanshin no-terminal onboarding redesign |
| 63db4dbf | zen-station | high | opus-4-8 | 2026-11-24 | ops | user | 7/155 | 0 | 0/0 | 0 | unknown (no commits) | Zanshin home server migration |
| 6b62a1b1 | zen-station | high | opus-4-8 | 2026-11-25 | implementation | user | 7/136 | 0 | 1/0 | 0 | pending/unknown: on branch, not on mainline (0) | Photo backup deletion sync |
| 9bace748 | zen-station | high | opus-4-8 | 2026-11-25 | implementation | user | 5/121 | 0 | 1/0 | 0 | pending/unknown: on branch, not on mainline (0) | btw: do we have automatic CICD? I can't remember we developed it... |
| 4c708eb9 | zen-station | high | opus-4-8 | 2026-11-25 | research | user | 1/3 | 0 | 0/0 | 0 | unknown (no commits) | DevContainer GPU access service |
| 953d7832 | crushit | max | opus-4-8 | 2026-07-20 | ux-visual | user | 36/656 | 7 | 19/18 | 0 | mixed: landed 18/19, 7 corrections | /goal /astonishing-to-use redesign the "add work" flow UX. It's annoying |
| 0626882a | crushit | max | opus-4-8 | 2026-07-20 | ux-visual | user | 40/717 | 8 | 24/22 | 0 | mixed: landed 22/24, 8 corrections | /goal /astonishing-to-use redesign the "add work" flow UX. It's annoying |
| d0fa32e4 | vision-lab | max | fable-5 | 2026-07-18 | implementation | user | 2/36 | 0 | 0/0 | 0 | unknown (no commits) | claude-fable-5[1m] |
| 1d9f0c53 | Projects | medium | opus-5-5 | 2026-10-01 | debug | user | 1/8 | 0 | 0/0 | 0 | unknown (no commits) | claude-toolkit DevContainer startup |
| 16e208cb | backitup | medium | opus-5-5 | 2026-10-28 | implementation | user | 31/398 | 1 | 0/0 | 0 | unknown; corrections | What would lead to such a case where two drives have the same id? |
| 033ac32e | backitup | medium | opus-5-5 | 2026-11-04 | implementation | user | 13/88 | 0 | 3/0 | 0 | pending/unknown: on branch, not on mainline (3) | /linuxify resume |
| 2b9af557 | backitup | medium | opus-5-5 | 2026-11-04 | upgrade | user | 3/19 | 0 | 1/1 | 0 | good: landed 1/1 | /bespunky-house:upgrade |
| 9b1b218d | backitup | medium | opus-5-5 | 2026-11-04 | debug | user | 10/220 | 0 | 55/53 | 10 | good: landed 53/55 | Laptop crashed. Resume please |
| 313326de | backitup | medium | opus-5-5 | 2026-11-06 | implementation | user | 5/257 | 0 | 1/0 | 0 | pending/unknown: on branch, not on mainline (0) | Laptop froze. Resume |
| f57013f8 | backitup | medium | opus-5-5 | 2026-11-09 | implementation | user | 11/114 | 0 | 31/28 | 29 | good: landed 28/31 | Laptop froze. Resume |
| 74dc7554 | backitup | medium | opus-5-5 | 2026-11-19 | writing | user | 9/190 | 0 | 1/0 | 0 | pending/unknown: on branch, not on mainline (0) | /workspaces/backitup/.claude/worktrees/f24-loose-ends/docs/features/2026-11-19-f24-loose-ends/handoffs/2026-11-19T1231Z.md |
| 50468939 | backitup | medium | opus-5-5 | 2026-11-24 | research | user | 54/461 | 6 | 0/0 | 0 | unknown; corrections | I want to start concieving the marketing for the app now that we're commercializing |
| 266b2639 | backitup | medium | opus-5-5 | 2026-11-26 | implementation | user | 9/165 | 0 | 15/11 | 0 | good: landed 11/15 | Are you talking about maintaining compatibility with older BackItUp versions? |
| f6ba4366 | backitup | medium | opus-5-5 | 2026-11-27 | implementation | user | 4/58 | 0 | 0/0 | 0 | unknown (no commits) | Watch it and start yourself |
| 2dfbc314 | backitup | medium | opus-5-5 | 2026-11-27 | implementation | user | 2/8 | 0 | 0/0 | 0 | unknown (no commits) | Show me a roadmap of our linuxification |
| bc4ec445 | backitup | medium | opus-5-5 | 2026-11-27 | implementation | user | 2/222 | 0 | 0/0 | 0 | unknown (no commits) | commercialize /commercialize |
| 439f4d15 | backitup | medium | opus-5-5 | 2026-11-27 | implementation | user | 3/191 | 0 | 12/12 | 0 | good: landed 12/12 | /clear clear |
| 48073366 | claude-toolkit | medium | opus-5-5 | 2026-10-28 | review | session | 0/1 | 0 | 0/0 | 0 | unknown (no commits) | Without using any tools: list every subagent type available to you (the agent types |
| 5bb84bb5 | claude-toolkit | medium | opus-5-5 | 2026-10-28 | review | session | 0/2 | 0 | 0/0 | 0 | unknown (no commits) | You are the top-level session. Dispatch the bespunky-workflow:sanity-reviewer agent synchronously with this brief, then |
| 976dfbe2 | claude-toolkit | medium | opus-5-5 | 2026-10-28 | review | session | 0/2 | 0 | 0/0 | 0 | unknown (no commits) | You are the top-level session. Dispatch the bespunky-workflow:sanity-reviewer agent synchronously with this brief, then |
| c76851ff | claude-toolkit | medium | opus-5-5 | 2026-10-28 | review | session | 0/2 | 0 | 0/0 | 0 | unknown (no commits) | You are the top-level session. Dispatch the bespunky-workflow:sanity-reviewer agent synchronously with this brief, then |
| 9d18fac5 | claude-toolkit | medium | opus-5-5 | 2026-10-28 | review | user | 42/364 | 0 | 2/0 | 0 | pending/unknown: on branch, not on mainline (0) | Something I always do after giving Claude a long running task before approving it |
| f4e298b7 | claude-toolkit | medium | opus-5-5 | 2026-11-03 | implementation | user | 18/156 | 0 | 3/0 | 0 | pending/unknown: on branch, not on mainline (1) | /bespunky-workflow:project-standing |
| e79a41a6 | claude-toolkit | medium | haiku-5-5 | 2026-11-03 | implementation | user | 1/5 | 0 | 0/0 | 0 | unknown (no commits) | /bespunky-workflow:project-standing |
| 66e698e3 | claude-toolkit | medium | haiku-5-5 | 2026-11-03 | implementation | user | 1/7 | 0 | 0/0 | 0 | unknown (no commits) | /bespunky-workflow:project-standing |
| d926eefd | claude-toolkit | medium | haiku-5-5 | 2026-11-03 | writing | session | 0/1 | 0 | 0/0 | 0 | unknown (no commits) | bespunky-workflow:session-handoff /bespunky-workflow:session-handoff |
| e3df5b24 | claude-toolkit | medium | haiku-5-5 | 2026-11-03 | implementation | session | 0/2 | 0 | 0/0 | 0 | unknown (no commits) | Use the Skill tool to load the skill bespunky-workflow:project-standing, then reply only: ok |
| 2d48ebb0 | claude-toolkit | medium | opus-5-5 | 2026-11-04 | research | user | 7/41 | 0 | 5/5 | 1 | good: landed 5/5 | We have this ongoing problem with pnpm-store always popping up in git changes. A |
| 0bf80dcc | claude-toolkit | medium | opus-5-5 | 2026-11-04 | research | user | 28/338 | 2 | 2/0 | 0 | pending/unknown: on branch, not on mainline (1) | Before you implement, I need you to research Postgres and Supabase online, then research |
| 0934f05d | claude-toolkit | medium | opus-5-5 | 2026-11-05 | implementation | user | 1/2 | 0 | 0/0 | 0 | unknown (no commits) | /clear clear |
| 8ad49a59 | claude-toolkit | medium | opus-5-5 | 2026-11-06 | debug | user | 6/63 | 0 | 1/0 | 0 | pending/unknown: on branch, not on mainline (1) | When I run `gh auth login` it gives this before the code: "Failed to |
| 2b319ccc | claude-toolkit | medium | opus-5-5 | 2026-11-20 | ux-visual | user | 8/153 | 0 | 0/0 | 0 | unknown (no commits) | - Bug in the toolkit: its generators overwrote three files the project had customised, |
| 04d82470 | kosher-travel-planner | medium | opus-5-5 | 2026-11-04 | upgrade | user | 10/112 | 0 | 24/24 | 7 | good: landed 24/24 | /bespunky-house:upgrade |
| 984cd9c5 | kosher-travel-planner | medium | opus-5-5 | 2026-11-04 | implementation | user | 2/13 | 0 | 1/1 | 0 | good: landed 1/1 | /bespunky-vscode-identity:window-identity |
| 37b3d93c | kosher-travel-planner | medium | opus-5-5 | 2026-11-05 | research | user | 15/119 | 0 | 0/0 | 0 | unknown (no commits) | I haven't worked on this project for a while. I need you to thoroughly |
| 67cbebcc | kosher-travel-planner | medium | opus-5-5 | 2026-11-06 | implementation | user | 8/70 | 1 | 1/0 | 0 | pending/unknown: on branch, not on mainline (1) | /bespunky-workflow:project-standing |
| 3ebc86a8 | kosher-travel-planner | medium | opus-5-5 | 2026-11-09 | implementation | user | 5/7 | 0 | 0/0 | 0 | unknown (no commits) | I want the platform to collect Kosher places from WhatsApp groups and social media. |
| 79cfcccd | kosher-travel-planner | medium | opus-5-5 | 2026-11-09 | ops | user | 1/10 | 0 | 0/0 | 0 | unknown (no commits) | Launch the app and give me the link please |
| 97277c8c | our-journey | medium | opus-5-5 | 2026-10-06 | upgrade | user | 19/113 | 2 | 5/4 | 0 | mixed: landed 4/5, 2 corrections | /bespunky-house:upgrade |
| 51fab715 | our-journey | medium | opus-5-5 | 2026-10-07 | ux-visual | user | 21/217 | 1 | 29/28 | 0 | mixed: landed 28/29, 1 corrections | Our last efforts to redesign gave birth to nice concepts but those are not |
| 9f1b9667 | our-journey | medium | opus-5-5 | 2026-10-28 | implementation | user | 11/98 | 0 | 9/9 | 0 | good: landed 9/9 | /bespunky-workflow:project-standing |
| 56ec49c8 | our-journey | medium | opus-5-5 | 2026-10-28 | implementation | user | 3/16 | 0 | 0/0 | 0 | unknown (no commits) | /bespunky-workflow:project-standing |
| d5d3b1a3 | shir-halili-coaching | medium | opus-5-5 | 2026-10-06 | upgrade | user | 9/33 | 0 | 2/2 | 0 | good: landed 2/2 | /bespunky-house:upgrade |
| dd199481 | shir-halili-coaching | medium | opus-5-5 | 2026-10-07 | research | user | 32/283 | 2 | 4/0 | 0 | pending/unknown: on branch, not on mainline (4) | Send agents to research online for SEO practices on websites. Just research for now |
| 0ac7029c | zanshin | medium | opus-5-5 | 2026-11-04 | writing | user | 24/187 | 0 | 0/0 | 0 | unknown (no commits) | Resume the MVP handoff: docs/features/2026-11-04-mvp/handoffs/2026-11-04T1746Z.md, in the worktree .claude/worktrees/mvp on feat/mvp. |
| 07d12b10 | zanshin | medium | opus-5-5 | 2026-11-04 | implementation | user | 7/33 | 0 | 2/1 | 8 | good: landed 1/2 | I logged into GitHub using gh. Please create the repo on GitHub |
| bfdb40a3 | zanshin | medium | opus-5-5 | 2026-11-04 | implementation | user | 4/25 | 0 | 1/1 | 0 | good: landed 1/1 | /bespunky-voice:voice-conversation |
| e751e2be | zanshin | medium | opus-5-5 | 2026-11-04 | implementation | user | 2/21 | 0 | 0/0 | 0 | unknown (no commits) | /bespunky-vscode-identity:window-identity |
| a5d83136 | zanshin | medium | opus-5-5 | 2026-11-04 | implementation | user | 1/1 | 0 | 0/0 | 0 | unknown (no commits) | - |
| f5a0bee4 | zanshin | medium | opus-5-5 | 2026-11-05 | ux-visual | user | 100/2034 | 6 | 61/45 | 164 | mixed: landed 45/61, 6 corrections | Resume the MVP handoff: docs/features/2026-11-04-mvp/handoffs/2026-11-05T0828Z.md, in the worktree .claude/worktrees/mvp on feat/mvp. Yes, start step |
| 5393c8d7 | zanshin | medium | opus-5-5 | 2026-11-11 | writing | user | 45/482 | 2 | 1/0 | 0 | poor/mixed: concept later judged wrong (custom-UI design) | Resume from handoff |
| 9c98c175 | zanshin | medium | opus-5-5 | 2026-11-16 | writing | user | 14/210 | 4 | 0/0 | 0 | poor/mixed: world view broke; concept redone | /bespunky-workflow:session-handoff /workspaces/zanshin/.claude/worktrees/supervise-self-hosting/docs/features/2026-11-06-supervise-self-hosting/handoffs/2026-11-16T0024Z.md |
| b893d90c | zanshin | medium | opus-5-5 | 2026-11-16 | debug | user | 5/140 | 0 | 0/0 | 0 | unknown (no commits) | Why is Zanshin not working on anything? It's on |
| ac8835bb | zanshin | medium | opus-5-5 | 2026-11-16 | implementation | user | 21/406 | 1 | 11/3 | 0 | mixed: landed 3/11, 1 corrections | Implement rotation, tilt and other camera abilities on the world map |
| 4a488cb5 | zanshin | medium | fable-5-2,opus-5-5 | 2026-11-17 | ux-visual | user | 16/305 | 2 | 2/0 | 0 | pending/unknown: on branch, not on mainline (0) | I clicked a dormant agent (figure), read the status - which says it's waiting |
| c3f2d0de | zanshin | medium | fable-5-2 | 2026-11-17 | ux-visual | user | 17/147 | 1 | 18/18 | 126 | mixed: landed 18/18, 1 corrections | The world view is becoming very nice. I need you to make it more |
| 7fecbbdd | zanshin | medium | opus-5-5 | 2026-11-17 | implementation | user | 6/84 | 0 | 3/2 | 43 | good: landed 2/3 | There's a queued issue about weekly cap increase I already answered. The request doesnt |
| a86ab53a | zanshin | medium | fable-5-2 | 2026-11-17 | implementation | user | 1/7 | 0 | 0/0 | 0 | unknown (no commits) | /bespunky-voice:voice-conversation |
| 52dbdc6c | zanshin | medium | fable-5-2,opus-5-5 | 2026-11-17 | debug | user | 16/265 | 0 | 16/15 | 58 | good: landed 15/16 | /bespunky-workflow:session-handoff docs/features/2026-11-17-world-realism/handoffs/2026-11-17T-landed-baton.md |
| 5e06e6ee | zanshin | medium | opus-5-5 | 2026-11-18 | implementation | user | 1/64 | 0 | 0/0 | 0 | unknown (no commits) | Camera rotation feels like it's always relative to the center of the viewport. It |
| 657de413 | zanshin | medium | opus-5-5 | 2026-11-18 | debug | user | 9/185 | 0 | 1/0 | 0 | pending/unknown: on branch, not on mainline (0) | /bespunky-workflow:session-handoff docs/features/2026-11-17-world-realism-fixes/handoffs/2026-11-18T1820Z-shy-answers.md |
| bbe3f043 | zanshin | medium | opus-5-5 | 2026-11-19 | research | user | 39/437 | 2 | 2/0 | 0 | pending/unknown: on branch, not on mainline (1) | I want us to start conceptualizing Zanshin as an engine that can clone repos |
| f38b88a8 | zanshin | medium | opus-5-5 | 2026-11-19 | debug | user | 4/77 | 0 | 0/0 | 0 | unknown (no commits) | /bespunky-workflow:session-handoff docs/features/2026-11-19-world-realism-fixes-3/handoffs/2026-11-19T1200Z-handover-next.md Before you implement anything, note there's an agent working on Zanshin's |
| f78816df | zanshin | medium | opus-5-5 | 2026-11-19 | upgrade | user | 3/21 | 0 | 1/0 | 0 | pending/unknown: on branch, not on mainline (1) | /bespunky-house:upgrade |
| 7403561f | zanshin | medium | opus-5-5 | 2026-11-19 | ux-visual | user | 7/191 | 0 | 0/0 | 0 | unknown (no commits) | Zanshin is still difficult for me to operate. I need you to read the |
| ed3f2937 | zanshin | medium | opus-5-5 | 2026-11-19 | implementation | user | 12/31 | 0 | 0/0 | 0 | unknown (no commits) | Talking hypothetically, were JavaScript and web the right choices for Zanshin's world view engine? |
| 0e8d1d6e | zanshin | medium | opus-5-5 | 2026-11-23 | implementation | user | 26/385 | 0 | 1/0 | 0 | pending/unknown: on branch, not on mainline (1) | Zanshin is supposed to create a clear company structure and roles for each company. |
| 897c61f1 | zanshin | medium | opus-5-5 | 2026-11-23 | implementation | user | 1/1 | 0 | 0/0 | 0 | unknown (no commits) | insights /insights |
| 382396e4 | zanshin | medium | opus-5-5 | 2026-11-23 | research | user | 12/253 | 1 | 1/0 | 0 | pending/unknown: on branch, not on mainline (1) | We are migrating Zanshin to my home server. There are existing assessments and docs |
| 62aeae15 | zanshin | medium | opus-5-5 | 2026-11-24 | debug | user | 5/121 | 0 | 0/0 | 0 | unknown (no commits) | /workspaces/zanshin/.claude/worktrees/company-structure/docs/features/2026-11-24-company-structure/handoffs/2026-11-24T2104Z.md. |
| b22fffd3 | zanshin | medium | opus-5-5 | 2026-11-25 | writing | user | 8/261 | 0 | 1/0 | 0 | pending/unknown: on branch, not on mainline (1) | docs/features/2026-11-24-company-structure/handoffs/2026-11-25T1008Z.md |
| fae1044c | zanshin | medium | opus-5-5 | 2026-11-25 | debug | user | 3/164 | 0 | 1/0 | 0 | pending/unknown: on branch, not on mainline (1) | When the new version panel shows the changelog, does it include all the developments |
| cc790180 | zanshin | medium | opus-5-5 | 2026-11-25 | debug | user | 4/199 | 0 | 0/0 | 0 | unknown (no commits) | When a company's new structure is approved, it changes shape and new figures appear |
| abf8b41a | zanshin | medium | opus-5-5 | 2026-11-25 | debug | user | 8/158 | 0 | 0/0 | 0 | unknown (no commits) | A self-update switch on the live server hung today. Fix the root cause. What |
| 5e67c300 | zen-station | medium | opus-5-5 | 2026-10-05 | review | user | 2/122 | 0 | 3/0 | 0 | pending/unknown: on branch, not on mainline (2) | ZenStation OS code review and refactoring plan |
| fd116dc3 | zen-station | medium | opus-5-5 | 2026-10-05 | research | user | 7/157 | 0 | 0/0 | 0 | unknown (no commits) | Ubuntu freeze investigation continuation |
| c8e086a0 | zen-station | medium | opus-5-5 | 2026-10-06 | implementation | user | 1/2 | 0 | 0/0 | 0 | unknown (no commits) | Claim credits endpoint |
| 1284460a | zen-station | medium | opus-5-5 | 2026-11-27 | implementation | user | 0/5 | 0 | 0/0 | 0 | unknown (no commits) | AC comfort data analysis |
| 9a63348f | zen-station | medium |  | 2026-12-05 | implementation | user | 0/1 | 0 | 0/0 | 0 | unknown (no commits) | Photo Backup: did Google stay signed in? |
| 11b9ba9c | scratch-2026-11-27-f59 | xhigh | opus-5-5 | 2026-11-27 | ux-visual | user | 2/4 | 0 | 0/0 | 0 | unknown (no commits) | Ubuntu UI customization |
| 708e0f42 | claude-toolkit | xhigh | opus-5-5 | 2026-12-01 | writing | session | 2/132 | 0 | 0/0 | 0 | unknown (no commits) | Tripwire: floating Nx vs the platform firewall writer |
| 018e4172 | claude-toolkit | xhigh | opus-5-5 | 2026-12-01 | debug | session | 1/145 | 0 | 0/0 | 0 | unknown (no commits) | Worktrees never copy the dev container's Claude home |
| 8568c612 | claude-toolkit | xhigh | opus-5-5 | 2026-12-01 | review | session | 0/105 | 0 | 7/0 | 0 | pending/unknown: on branch, not on mainline (7) | Symlink-safe main guards in voice, workflow, shared-browser |
| 3ca17ceb | claude-toolkit | xhigh | opus-5-5 | 2026-12-01 | debug | session | 1/126 | 0 | 9/8 | 0 | good: landed 8/9 | Dogfood-consumer seeds fail on a 0.56+ baseline |
| b07de815 | claude-toolkit | xhigh | opus-5-5 | 2026-12-02 | debug | session | 0/62 | 0 | 5/0 | 0 | pending/unknown: on branch, not on mainline (5) | Fix paths derived from URL.pathname (tips, house-probe) |
| e077f4f1 | our-journey | xhigh | opus-5 | 2026-09-10 | implementation | user | 51/625 | 4 | 103/98 | 0 | mixed: landed 98/103, 4 corrections | /bespunky-workflow:project-standing |
| 3155b99a | our-journey | xhigh | opus-5 | 2026-10-04 | upgrade | user | 2/74 | 0 | 0/0 | 0 | unknown (no commits) | /bespunky-project-starter:sync |
| b2dff4da | our-journey | xhigh | opus-5 | 2026-10-05 | upgrade | user | 4/63 | 0 | 5/5 | 1 | good: landed 5/5 | /bespunky-house:upgrade |
| c4812df4 | our-journey | xhigh | opus-5 | 2026-10-06 | upgrade | user | 7/57 | 0 | 2/2 | 1 | good: landed 2/2 | /bespunky-house:upgrade |
| 5f1a02c7 | our-journey | xhigh | opus-5 | 2026-10-06 | writing | user | 11/341 | 0 | 8/7 | 0 | poor/mixed: criticised next day: concepts good, implementation heavy/janky | /bespunky-workflow:session-handoff read the baton from the `reconceive-v1` branch. It's the last commit |
| a2c12122 | shir-halili-coaching | xhigh | opus-5 | 2026-09-15 | implementation | user | 12/74 | 0 | 6/0 | 0 | pending/unknown: on branch, not on mainline (6) | Job-application research and materials (personal) |
| 9a148b3b | shir-halili-coaching | xhigh | opus-5 | 2026-09-16 | research | user | 3/40 | 1 | 0/0 | 0 | poor/mixed: overreach: did unrequested work | Job-application research and materials (personal) |
| 1be8aadf | shir-halili-coaching | xhigh | opus-5 | 2026-10-06 | upgrade | user | 10/118 | 0 | 8/7 | 5 | good: landed 7/8 | /bespunky-project-starter:sync |
| 797e1c1d | zanshin | xhigh | opus-5-5 | 2026-11-27 | debug | session | 1/145 | 0 | 0/0 | 0 | unknown (no commits) | Repair the browser end-to-end suite (zanshin open is gone) |
| 1287f0a7 | zanshin | xhigh | opus-5-5 | 2026-11-27 | debug | user | 7/308 | 0 | 0/0 | 0 | unknown (no commits) | Idle agents picking up new work |
| 86096af0 | zanshin | xhigh | opus-5-5 | 2026-11-27 | debug | session | 2/170 | 0 | 10/10 | 17 | good: landed 10/10 | Escape e2e and link spec still call /api/v2 |
| 2159fba6 | zanshin | xhigh | opus-5-5 | 2026-11-27 | debug | session | 1/223 | 0 | 13/12 | 4 | good: landed 12/13 | Platform git never discovers a repository |
| d6aedb26 | zanshin | xhigh | opus-5-5 | 2026-11-27 | ux-visual | user | 7/268 | 1 | 1/0 | 0 | pending/unknown: on branch, not on mainline (1) | Zanshin resource management UI |
| f5cf66a7 | zanshin | xhigh | opus-5-5 | 2026-11-27 | writing | session | 1/199 | 0 | 14/12 | 8 | good: landed 12/14 | Heavy runs can't overload the shared dev container |
| 86a99353 | zanshin | xhigh | opus-5-5 | 2026-11-27 | ux-visual | session | 1/190 | 0 | 0/0 | 0 | unknown (no commits) | 10× measurement harness (F0) |
| f2c13327 | zanshin | xhigh | opus-5-5 | 2026-11-27 | debug | session | 1/309 | 0 | 21/19 | 12 | good: landed 19/21 | Release builds run company config on the host |
| aee1dd7a | zanshin | xhigh | opus-5-5 | 2026-11-27 | implementation | session | 3/234 | 0 | 30/27 | 8 | good: landed 27/30 | One 'work to give' path for hand-outs and returned work |
| 19e16c8b | zanshin | xhigh | opus-5-5 | 2026-11-27 | ux-visual | session | 1/173 | 0 | 12/12 | 9 | good: landed 12/12 | Percentages Zanshin says read cleanly |
| 5c3337b9 | zanshin | xhigh | opus-5-5 | 2026-11-27 | ux-visual | session | 2/323 | 0 | 32/32 | 14 | good: landed 32/32 | Migration-ledger guard (F0) |
| 2c1950b9 | zanshin | xhigh | opus-5-5 | 2026-11-27 | review | user | 7/224 | 0 | 41/41 | 0 | good: landed 41/41 | Zanshin code quality analysis |
| 6f7e8ad5 | zanshin | xhigh | opus-5-5 | 2026-11-27 | research | user | 190/2097 | 11 | 398/0 | 0 | pending/unknown: on branch, not on mainline (392) | Zanshin UI consolidation strategy |
| 905d57cc | zanshin | xhigh | opus-5-5 | 2026-11-27 | research | user | 1/8 | 0 | 0/0 | 0 | unknown (no commits) | Zanshin UI consolidation strategy |
| ff9a8518 | zanshin | xhigh | opus-5-5 | 2026-11-27 | research | user | 6/35 | 2 | 1/0 | 0 | poor/mixed: gave wrong host instruction | Zanshin UI consolidation strategy |
| 7ddc7cf6 | zanshin | xhigh | opus-5-5 | 2026-11-27 | debug | session | 8/196 | 2 | 9/9 | 20 | mixed: landed 9/9, 2 corrections | Keeper calls the old API; own-company settings unapplied |
| 26d76eb3 | zanshin | xhigh | opus-5-5 | 2026-11-27 | debug | session | 2/218 | 0 | 12/10 | 22 | good: landed 10/12 | Line turns can stall for good: pin a person's occasion |
| ba6a5572 | zanshin | xhigh | opus-5-5 | 2026-11-27 | debug | session | 1/233 | 0 | 11/8 | 6 | good: landed 8/11 | 'Couldn't deliver' questions never break your queue |
| 212c5b5f | zanshin | xhigh | opus-5-5 | 2026-11-27 | ux-visual | session | 1/161 | 0 | 9/9 | 5 | good: landed 9/9 | Contract surface snapshot (F0) |
| ccaae295 | zanshin | xhigh | opus-5-5 | 2026-11-27 | ux-visual | session | 1/348 | 0 | 49/36 | 31 | good: landed 36/49 | Guard suite: design, then build (F0) |
| 34ca1d72 | zanshin | xhigh | opus-5-5 | 2026-11-27 | ux-visual | session | 2/326 | 0 | 23/21 | 15 | good: landed 21/23 | Command line shows hidden characters (F0) |
| 10cf62c5 | zanshin | xhigh | opus-5-5 | 2026-11-27 | ux-visual | session | 1/293 | 0 | 20/18 | 14 | good: landed 18/20 | Undoing one change undoes only that change |
| 1d50ed48 | zanshin | xhigh | opus-5-5 | 2026-11-27 | review | session | 1/126 | 0 | 1/0 | 0 | pending/unknown: on branch, not on mainline (1) | Box escape: host git runs box-written config |
| 522487cb | zanshin | xhigh | opus-5-5 | 2026-11-27 | review | session | 1/32 | 0 | 3/3 | 11 | good: landed 3/3 | Rule: companies release to main on their own policy |
| 7bafc712 | zanshin | xhigh | opus-5-5 | 2026-12-01 | ux-visual | session | 0/174 | 0 | 30/29 | 0 | good: landed 29/30 | Wave 1: foundations |
| 3f9468c7 | zanshin | xhigh | opus-5-5 | 2026-12-01 | review | session | 0/226 | 0 | 14/13 | 6 | good: landed 13/14 | Work in a sealed box can't stop its own box |
| 8391685b | zanshin | xhigh | opus-5-5 | 2026-12-01 | ux-visual | session | 0/135 | 0 | 13/12 | 0 | good: landed 12/13 | Wave 1: one word per meaning |
| cf45c071 | zanshin | xhigh | opus-5-5 | 2026-12-01 | ux-visual | session | 0/159 | 0 | 27/22 | 0 | good: landed 22/27 | Wave 1: delegation by resources |
| 1ece29b0 | zanshin | xhigh | opus-5-5 | 2026-12-01 | ux-visual | session | 0/213 | 0 | 23/23 | 0 | good: landed 23/23 | Wave 1: journal |
| e3261457 | zanshin | xhigh | opus-5-5 | 2026-12-01 | ux-visual | session | 0/214 | 0 | 31/17 | 0 | good: landed 17/31 | Wave 1: what each app owes you |
| 9f72229c | zanshin | xhigh | opus-5-5 | 2026-12-01 | ux-visual | session | 0/195 | 0 | 10/10 | 0 | good: landed 10/10 | Wave 1: Zanshin's mark |
| 21465332 | zanshin | xhigh | opus-5-5 | 2026-12-01 | ux-visual | session | 1/130 | 0 | 9/9 | 7 | good: landed 9/9 | Fix development's failing spec and lint errors |
| 0e302c60 | zanshin | xhigh | opus-5-5 | 2026-12-01 | ux-visual | session | 0/212 | 0 | 22/18 | 0 | good: landed 18/22 | Wave 1: protocols |
| 893c56e9 | zanshin | xhigh | opus-5-5 | 2026-12-01 | ux-visual | session | 0/215 | 0 | 21/20 | 0 | good: landed 20/21 | Wave 1: the code's layer map |
| e027bbb4 | zanshin | xhigh | opus-5-5 | 2026-12-02 | debug | session | 0/202 | 0 | 19/19 | 13 | good: landed 19/19 | Hostile specs only in the sandbox (Q-36) |
| ad0dd823 | zanshin | xhigh | opus-5-5 | 2026-12-02 | ux-visual | session | 0/203 | 0 | 7/7 | 4 | good: landed 7/7 | Close today's protected-list gaps |
| 54ef801b | zanshin | xhigh | opus-5-5 | 2026-12-02 | debug | session | 0/130 | 0 | 5/5 | 0 | good: landed 5/5 | Fix two failing e2e specs on development |
| fc87f6de | zanshin | xhigh | opus-5-5 | 2026-12-02 | ux-visual | session | 0/254 | 0 | 0/0 | 0 | unknown (no commits) | Wave 1: visual toolkit |
| 7bd355cb | zanshin | xhigh | opus-5-5 | 2026-12-02 | ux-visual | session | 0/181 | 0 | 14/13 | 0 | good: landed 13/14 | Wave 1: permission model |
| 0d82b4bb | zanshin | xhigh | opus-5-5 | 2026-12-02 | research | session | 1/158 | 0 | 0/0 | 0 | unknown (no commits) | Lead-failed question for nested plan turns |
| e3763d86 | zanshin | xhigh | opus-5-5 | 2026-12-02 | ux-visual | session | 0/323 | 0 | 34/33 | 0 | good: landed 33/34 | Wave 1: one conversation |
| ffae5e17 | zanshin | xhigh | opus-5-5 | 2026-12-02 | ux-visual | user | 79/1575 | 7 | 228/0 | 0 | pending/unknown: on branch, not on mainline (226) | Zanshin UI consolidation strategy |
| 37293e53 | zanshin | xhigh | opus-5-5 | 2026-12-02 | ux-visual | session | 0/224 | 0 | 17/16 | 0 | good: landed 16/17 | Wave 1: the person |
| d8d09eee | zanshin | xhigh | opus-5-5 | 2026-12-02 | ops | session | 0/288 | 0 | 23/22 | 7 | good: landed 22/23 | Company landings run the sandboxed attack tests |
| 65d53a6b | zanshin | xhigh | opus-5-5 | 2026-12-02 | writing | session | 1/362 | 0 | 29/29 | 0 | good: landed 29/29 | Wave 1: the work board |
| ab2cf8de | zanshin | xhigh | opus-5-5 | 2026-12-02 | ux-visual | session | 0/106 | 0 | 10/8 | 0 | good: landed 8/10 | Wave 1: untrusted input |
| 6f301e48 | zanshin | xhigh | opus-5-5 | 2026-12-02 | ux-visual | session | 0/122 | 0 | 15/14 | 0 | good: landed 14/15 | Wave 1: safeguard recognition |
| e7492bc5 | zanshin | xhigh | opus-5-5 | 2026-12-02 | ux-visual | session | 0/148 | 0 | 21/21 | 0 | good: landed 21/21 | Wave 1: settings |
| 8859c90a | zanshin | xhigh | opus-5-5 | 2026-12-02 | debug | session | 0/188 | 0 | 0/0 | 0 | unknown (no commits) | Move the e2e XSS checks into the sandbox |
| ad0dd823 | zanshin | xhigh | opus-5-5 | 2026-12-02 | ux-visual | session | 0/341 | 0 | 13/11 | 1 | good: landed 11/13 | Close today's protected-list gaps |
| 3d7337ce | zanshin | xhigh | opus-5-5 | 2026-12-07 | ux-visual | session | 0/445 | 0 | 12/12 | 0 | good: landed 12/12 | Fix four live bugs the work-board design found |
| f9820a64 | zanshin | xhigh | opus-5-5 | 2026-12-07 | ux-visual | session | 1/793 | 0 | 41/41 | 0 | good: landed 41/41 | Wave 1: Zanshin's own look |
| d67c0da3 | zanshin | xhigh | opus-5-5 | 2026-12-07 | ux-visual | session | 0/556 | 0 | 25/25 | 0 | poor/mixed: follow-up session "company page, fixed" | Wave 1: the company and its hierarchy |
| e4449541 | zanshin | xhigh | opus-5-5 | 2026-12-08 | debug | session | 0/175 | 0 | 14/14 | 0 | good: landed 14/14 | Every project's specs type-check |
| 87feb679 | zanshin | xhigh | opus-5-5 | 2026-12-08 | ux-visual | session | 0/591 | 0 | 50/50 | 0 | good: landed 50/50 | Wave 1: packages and shared infrastructure |
| 9909481e | zanshin | xhigh | opus-5-5 | 2026-12-08 | ux-visual | session | 0/372 | 0 | 41/33 | 0 | good: landed 33/41 | Wave 1: between companies |
| 4ba17767 | zanshin | xhigh | opus-5-5 | 2026-12-08 | ux-visual | session | 0/520 | 0 | 32/31 | 0 | good: landed 31/32 | Wave 1: shipping and the release hold |
| e3d048b8 | zanshin | xhigh | opus-5-5 | 2026-12-08 | debug | session | 0/298 | 0 | 6/5 | 0 | good: landed 5/6 | A line question names only its own item |
| b3b7232c | zanshin | xhigh | opus-5-5 | 2026-12-08 | ux-visual | session | 0/483 | 0 | 20/20 | 0 | good: landed 20/20 | Wave 1: Zanshin as a light in the city |
| 081c6dfe | zanshin | xhigh | opus-5-5 | 2026-12-09 | ux-visual | session | 0/1207 | 0 | 32/0 | 0 | pending/unknown: on branch, not on mainline (26) | Wave 1: what the World shows |
| 3338b052 | zanshin | xhigh | opus-5-5 | 2026-12-09 | debug | session | 1/199 | 0 | 15/15 | 0 | good: landed 15/15 | Wave 1: the company page, fixed |
| 6502e507 | zanshin | xhigh | opus-5-5 | 2026-12-09 | ux-visual | session | 0/810 | 0 | 35/33 | 0 | good: landed 33/35 | Wave 1: moving and acting in the World |
| 052cc607 | zanshin | xhigh | opus-5-5 | 2026-12-09 | ux-visual | session | 0/277 | 0 | 29/0 | 0 | pending/unknown: on branch, not on mainline (25) | Wave 1: how a company works |
| 3dacd554 | zen-station | xhigh | opus-5-5 | 2026-12-02 | implementation | user | 3/75 | 0 | 3/2 | 0 | good: landed 2/3 | Google Photos login persistence |
