# A visual benchmark: the raw data

This folder holds everything about one benchmark except anyone's analysis of it. No conclusions are included.

## What was run

- **7 tasks.** Each one is a brief for a visual / UX mock taken from the judge's own projects: `briefs/<task>.prompt.md`. Every brief was given together with the shared rules in `briefs/v-RULES.md`. `briefs/<task>.json` holds each task's title, kind and viewport.
- **4 models, named M1–M4 here.** The real names are withheld on purpose. Efforts: `medium`, `high`, `xhigh`, `max`. Two of the four models ran at medium, high and xhigh only, with no `max`. 14 model × effort cells in all.
- **3 runs per cell per task: 294 mocks.** Each run was a fresh agent with the brief and an empty folder. It had to finish by writing `index.html`, a self-contained page.

## How it was judged

- **One judge:** the person the mocks are for, and the only visual judge. They did not know which model or effort made a mock. Each mock ran live in the page at the task's viewport (desktop or phone), and they could replay it.
- **The question:** "Would I take this as the starting point?", answered 1 to 5:
  - 1 Unusable
  - 2 Weak
  - 3 Okay
  - 4 Good
  - 5 Keep as is
- **Optional tags**, any number per showing, saved as codes. Faults:
  - `B` Doesn't work
  - `O` Off-brief
  - `D` Flawed detail
  - `T` Hard to read
  - `M` Annoying motion
  - `J` Janky / slow
  - `U` Ugly
  - `X` UX fault / missed
  - `G` Generic

  Qualities:
  - `+O` Nails the brief
  - `+D` Crafted details
  - `+T` Clear
  - `+M` Lovely motion
  - `+J` Smooth
  - `+U` Beautiful
  - `+X` Incredible UX
  - `I` Original idea
  - `W` Wow
- **The tag set grew while scoring was under way.** The quality tags (`+…`) were added after scoring had started, and `X` / `+X` later still. Showings scored before then could not carry them.
- **Hidden duplicates.** About 10% of each task's mocks were shown a second time, at least 8 places after the first showing. The judge was not told. That makes 322 showings for 294 mocks.
- **Order.** Each task's mocks were shown in a shuffled order. Mocks were also added to the page in batches as their generation finished, and each batch joined the end of its task's order. Runs that took longer to generate tended to finish, and so to appear, later.
- **Fatigue.** The judge said they were tired for the last tasks they scored, and scored many of those without tags.

## The data files (`data/`)

- `scores.jsonl` — one line per showing:
  - `task`, `label`: the mock, blind
  - `pos`: its place in that task's order
  - `score` and `tags`
  - `repeat`: true for a hidden duplicate's second showing
  - `ms`: time from the mock loading to the score
  - `viewport`
  - `at`: the time the score was given, in epoch ms
- `key.json` — label → run id, written `<task>.<model>-<effort>.<run>`.
- `cost-attempts.json` — one entry per generation attempt, from that agent's own transcript:
  - `tokens`: `input` (uncached), `cacheWrite`, `cacheRead` and `output`
  - `seconds`: wall time
  - `turns`

  A run can have more than one attempt: one that failed, then a retry. Prices per token and how much each model counts against a usage plan are **not known**, so don't assume them.
- `outside-access.json` — an automatic check of whether each run touched anything outside its own folder. `temp` is a scratch file written to a temporary folder. `path` is a path outside the run's folder that a command touched.
