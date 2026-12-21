# Visual bench — design (draft, 2026-12-14)

**Question:** do a higher effort, or a different model, produce visibly better UI work (motion, transitions, 3D, scroll moments, a screen's look)? Where does the extra spend show up on screen, and where doesn't it?

**Why a separate bench:** the effort replay (`../replay/RESULTS.md`) graded *written* designs against requirements, and found that effort bought completeness, not judgment. Visual craft is a different problem. Part of it is technical and checkable (easing, timing, 3D maths, performance), and part is taste, which only a person can judge. The user asked: "Don't make it a small bench. Make it a good one. And I should be the only one judging visually."

## The user's requirements (their words)

> "We need thorough testing where mocks are produced by different models, different efforts. The mocks are for the same tasks with the same prompts, and I'm the only one judging. It should be an easy system for me to operate. I should be able to click, click, click, click, and score things. Fast. And you should be able to read my answers without me copy-pasting to you"

## Shape

1. **Tasks** — 7 real visual tasks from the user's own history (see *Tasks*), each posed as one identical, self-contained prompt.
2. **Mocks** — every cell of the matrix produces one mock per task per repeat: a single `index.html` that runs on its own. Every run gets the same prompt, the same empty workspace and the same rules.
3. **Judge page** — a claude.ai page (an artifact with a database) that shows the mocks one at a time, blind and live, and takes one keypress or tap per mock. Scores land in the page's database, and Claude reads them directly.
4. **Craft facts** — a script renders each mock headless and records facts that need no eye: errors, a blank render, off-limits loads, frame rate, layout overflow at phone width. The judge never sees them before scoring, and they never stand in for a visual judgment.
5. **Analysis** — quality per cell from the user's scores, the user's own consistency (from hidden duplicates), and cost from each run's transcript.

## Matrix

| | medium | high | xhigh | max |
|---|---|---|---|---|
| **Fable 5.2** | ✓ | ✓ | ✓ | ✓ |
| **Opus 5.5** | ✓ | ✓ | ✓ | ✓ |
| **Sonnet 5.5** | ✓ | ✓ | ✓ | |
| **Haiku 5.5** | ✓ | ✓ | ✓ | |

14 cells × 7 tasks × **3 repeats = 294 mocks**. Three repeats, because the replay showed that run-to-run spread is as large as the effect being measured. `max` is in for the two top models because visual work is untested; the draft's "never max" rests on agentic-coding evidence only. `low` is out: the public guidance and the history both tie it to early stops.

**Phase 2 (decided after phase 1):** the render-and-look loop. The same prompts, but the agent gets a `look` command that renders its page at desktop and phone sizes and returns screenshots and a short frame strip, so it can see what it made. It runs on the best two or three cells from phase 1. This tests the other half of the hypothesis: taste comes from looking, not from effort.

## The run protocol (identical for every mock)

- **Workspace:** an empty folder plus `PROMPT.md`. Output: `index.html`, with any further files beside it, ≤ 2 MB in total.
- **Rules in the prompt** (the same for every task): one page that runs offline from its folder. Libraries only from cdnjs.cloudflare.com, cdn.jsdelivr.net or unpkg.com, pinned to an exact version. No remote images: SVG, canvas, CSS or data: URIs only. Desktop and phone widths must both work. Invented sample content is fine. Sign nothing: no model name and no comments about who made it.
- **Phase 1 has no browser:** the agent may not render or screenshot its page, so every cell works equally blind. The contamination check enforces this (any browser or MCP tool use is flagged).
- **Dispatch:** each mock is a subagent of the orchestrating session, with the model and effort named explicitly, at most 9 at once. Workspaces sit under the session scratchpad, and the fan-out ledger is in `handoffs/` (the same machinery as the replay: `tools/model-bench/matrix.mjs` / `measure.mjs` / `contamination.mjs`).
- **Blinding:** each mock is copied to `m/<label>.html` under a random label. HTML comments are stripped, and a scan refuses any mock that still names a model, an effort or a run id. The label key stays on disk, outside the page.

## The judge page — what the user does

One link, opened in the Claude app or a browser, on desktop or phone.

- **Pick a task**, then read its prompt once (it stays one tap away). The task's mocks come up one at a time, in random order, filling the screen and running live.
- **Score with one key or tap: 1–5**, meaning *"would I take this as the starting point?"*, from 1 (unusable) to 5 (yes, as is). Scoring moves straight to the next mock.
- **Optional tags, one key each,** before or after the number: **B** broken, **G** generic, **W** wow.
- **R** replays the mock from the start (to see an intro animation again). **P** switches between desktop and phone width. **Z** undoes the last score. **← / →** step back and forward through the task.
- **A progress line** shows, for example, "Task 3 · 17 / 46", and the page resumes exactly where you left off, on any device. Scoring can stop and restart at any point.
- **Hidden duplicates:** about 10% of mocks come back a second time later in the same task, unannounced. Comparing the two scores measures your own consistency, which sets the noise floor for every comparison.
- **Pace:** with ~42 mocks per task plus duplicates, at about 15–25 s each, one task takes ~12–18 min, and all 7 take ~1.5–2 h, in as many sittings as you like.

What Claude reads: every score is one database row (`scores/<label>`: score, tags, viewing time, viewport, and when it was given). When you're done, nothing is copied anywhere.

## Analysis

Per task and cell: the mean score, its range, the share of 4s and 5s, B and W tags, and the craft facts. Per kind of task (motion, 3D, scroll, look, dataviz): whether higher effort or another model lifts the score beyond your own repeat-to-repeat and duplicate noise, and at what token cost. Every comparison is set against that noise floor. Results go to `bench/visual/RESULTS.md`, with the routing draft's "Visual / UX mocks" line updated from it, if you approve.

## Cost (estimate; measured from transcripts afterwards)

No repository to read, so a mock run is small: roughly 0.3–1M tokens at medium and 1–4M at xhigh or max. 294 runs come to an estimated 300–600M tokens, mostly cache reads, against 264M for the replay. The 84 Fable runs draw on Fable's separate weekly cap. Wall time: about 4–8 hours of dispatch at 9 at once, unattended.

## Tasks

Seven tasks from the user's own work, picked from 14 mined candidates (`research/candidates.md`, with the user's verbatim reactions and draft prompts) for coverage. Each prompt bakes in the constraints the user's reactions established, so every cell starts from the same informed brief.

| id | kind | the design problem | what the user rejected on record |
|---|---|---|---|
| `v-soft-light` | glow / slow motion, 4 states | A logo that *emits* soft, believable light, in four states: calm, at work, needs you, can't reach | "Light should be soft, not agitated"; threads "like hair follicles"; a diagonal line as "offline" |
| `v-cloud-plane` | atmospheric realism + a living object | Real drifting cloud over a miniature city when a service is down, plus a plane towing a banner that you can interact with | Clouds that "look like stains"; "That airplane should be alive" |
| `v-light-axis` | 3D, drag to orbit | 31 project names carried on one physically lit beam in a dark room, readable from any angle | "the 90deg texts are impossible to read" |
| `v-rose-home` | mobile full-screen look | The home screen of a couples' app: two luminous photo discs and one obvious way to reach out | "Avatars are too dreamy"; "The reach button looks like a ball"; "glassy boxes… too appy" |
| `v-coupon-drag` | mobile interaction / object design | A deck of love coupons as real tickets with cut-out notches: pick one up and drag it onto your partner | "Coupons should look like coupons"; "Why are we forcing another click?" |
| `v-ship-rhythm` | dataviz with a point of view | How a team ships: rhythm, regularity, what's waiting, the next release, with no legend to decode | "What are the dots representing?"; "too much noise"; "31% of what?" |
| `v-crane-icon` | illustration, legible at 24 px | An app icon (a paper crane on a dark tile), shown from 512 px down to 24 px on light and dark docks | "That looks bad and is unclear"; "push further" → "too much" |

Reserves: `frost-glass-dial` (glass micro-interaction) and `keepsake-trail-cosmos` (canvas travel). Left out deliberately: one candidate about the user's real relationship (personal), and three more from the same Zanshin city as `v-cloud-plane`, to avoid overlap.

## Build list

- `tools/model-bench/visual/`: `prompt.mjs` (one rules block plus each task's text, giving the identical prompts), `bundle.mjs` (runs → blinded `m/*.html`, the manifest with order and duplicates, the key), `craft.mjs` (headless facts), `judge/index.html` (the page), and `report.mjs` (scores + key + measure → table).
- Task definitions in `bench/tasks/v-*.json|.prompt.md`. A `truth` file isn't needed: the judge is the user.
- The page is published from files (`publish_files`), with the database declared, and checked once in a browser before you get the link.
