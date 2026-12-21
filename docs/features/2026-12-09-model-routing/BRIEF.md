# Brief — model routing

## The problem

Quota for a Max 20x plan runs out at the start of the week. Measured on 2026-12-09 (last 14 days, local transcripts — see `research/2026-12-09-token-efficiency-report.md`): ~18.8B tokens, 99%+ on Opus 5.5; subagents are 60% of tokens across 970 runs; no toolkit skill or agent says which model or effort a child agent gets, so all inherit the session's top model at high effort.

## What the user decided (their words)

On hardcoding models into skills and settings:

> "We're not fixing skills or Claude settings. With models and effort levels. Today it's true, tomorrow new models come in and we have to adapt."

On a single source of truth:

> "create a file that holds the different models with their effort levels and the permutations of the two, along with explanations of when to use them, what to use them for. Is it a long-running task? Is it a very technical detail? Is it architectural? What is it? Is it building something, designing something? That file should be the only source of truth for when to select an agent model and its effort."

> "So instead of adapting 100 skills and configs that we're never gonna remember are there, we adapt that file that everybody already points to."

On where changes land:

> "some of the changes we're gonna make are infrastructural inside of `claude-toolkit`. These should be applied in the project itself. And published. Then we update them in Claude Desktop."

On the experience:

> "I don't want to do is start managing the models I use, switching between them, optimizing manually, etc. I want a single experience that is optimized and gets dynamically optimized"

On a steward that maintains the file:

> "let's make that agent run independently, maybe on a trigger or on a schedule. It should be able to um, maybe read the news on models, um, or test things."

> "Or maybe it's a hook that from time to time suggests that we run it, and I approve, and it runs it automatically."

On model-agnosticism:

> "I initially spoke about me using Opus 5.5, but it's not always going to be the case. As model improve, maybe I use something else in the future. The optimization logic should be the same"

On evidence:

> "That file should be written after research. It can't be invented. We need actual stats, fact-checking, and maybe even local tests."

## Shape agreed so far (2026-12-09)

1. **Routing file** — two layers: model-agnostic logic (task kind → capability tier + effort) and a mapping (tier → today's concrete model). Every recommendation cites its evidence.
2. **Delivered as a skill** whose body is the routing file; agent-launching skills point to it. Not a per-spawn selector agent (each spawn would pay a full cold context to look up a table, with less context than the caller).
3. **Enforcement hook** — blocks an agent launch that names no model and effort.
4. **Model steward agent** — reruns the research + local tests when something changes and proposes the update as a PR. Triggered by a `SessionStart` check (no model, detect-don't-execute) that suggests a run; the user approves.

## Order

Taxonomy from real runs → fact-checked research → local test suite (cost confirmed before running) → routing file v1 for approval → skill, pointers, hook, steward → publish.
