# Models × effort — fact-checked evidence base

Unit U2 of the model-routing fan-out. Researched 2026-12-09. Scope: Claude Fable 5.2, Opus 5.5, Sonnet 5.5, Haiku 5.5, at the five effort levels Claude Code supports, for routing work done by Claude Code agents. The user's plan is a Claude subscription formerly sold as "Max 20x". Anthropic has renamed it **Ultra** (see §3.2).

## How to read the tags

| Tag | Meaning |
|---|---|
| **VERIFIED** | Two independent sources agree, or a primary Anthropic doc states it explicitly. Pricing, limits, supported features, defaults and Anthropic's *own guidance* count as primary. |
| **SINGLE** | One independent secondary source only, such as one benchmark site. |
| **SINGLE-vendor** | A quality number that only Anthropic reports: launch posts, doc measurements and customer quotes. The brief says vendor numbers are not primary for quality claims, so these are not VERIFIED until an independent source matches them. |
| **UNVERIFIED** | Could not be confirmed. The entry says what was tried. |

"Direction VERIFIED" means two sources agree on the ordering or sign, even though their exact numbers differ.

All Artificial Analysis (AA) numbers come from AA's own harness. They are not Claude Code measurements. The AA "Intelligence Index" is a composite index. Its "cost per task" is API list-price dollars, not subscription quota.

---

## 1. Capability profile

### 1.1 Overall ranking

- **Fable 5.2 > Opus 5.5 > Sonnet 5.5 > Haiku 5.5 on general capability.** — **VERIFIED** (direction).
  - Anthropic: Fable 5.2 is "a step above Opus 5.5 in almost all the capabilities we evaluated." The lineup describes Fable as "For demanding reasoning and long-horizon agentic work", Opus as "For long-running agentic coding and knowledge work", Sonnet as "The best combination of speed and intelligence", and Haiku as "For high-volume, latency-sensitive tasks". https://www.anthropic.com/news/claude-fable-and-mythos-5-2 · https://platform.claude.com/docs/en/about-claude/models/overview
  - AA Intelligence Index at max effort: Fable 65, Opus 59, Sonnet 55, Haiku 37. https://artificialanalysis.ai/models/claude-opus-5-5 · https://artificialanalysis.ai/models/claude-fable-5-2
- **The family is close at the top. Anthropic itself warns against reading too much into small margins.** The Opus 5.5 launch post says "benchmark margins have become a less reliable guide to real-world differences," and that the gap with Fable 5.1 is "narrower than these scores suggest." — **VERIFIED** (primary statement). https://www.anthropic.com/news/claude-opus-5-5

### 1.2 Fable 5.2 (`claude-fable-5-2`, released 2026-11-09)

- **Best at:** demanding reasoning, long-horizon agentic work, and ambiguous problems.
  - Claude Code tells you to hand it "ambiguous problems": root-cause investigations, outage debugging and architecture decisions. It says Fable "holds long sessions without losing the thread."
  - The model-choice matrix lists "Agent sessions that run for hours, multistep deep research".
  - — **VERIFIED** (primary guidance). https://code.claude.com/docs/en/model-config · https://platform.claude.com/docs/en/about-claude/models/choosing-a-model
- **Agentic coding, FrontierCode 2.0: Fable 49.1% (xhigh) vs Opus 5.5 45.5%.** AA's FrontierCode-AA 2.0 has Fable 48.8% and Opus 46.9%. — **Direction VERIFIED.** https://www.anthropic.com/news/claude-fable-and-mythos-5-2 · https://artificialanalysis.ai/models/claude-fable-5-2
- **Vendor-only rows.** — **SINGLE-vendor.** https://www.anthropic.com/news/claude-fable-and-mythos-5-2
  - FrontierSWE v2: 69.9% vs Opus 62.3%.
  - Remote Labor Index: 41.3% (high) vs Opus 21.3%.
  - WANDR agentic search: 82.1% vs 72.3%.
  - OSWorld 2.1: 89.3% vs 87.2%.
  - HLE with tools: 74.2% vs 67.7%.
  - On the AA-Briefcase Elo row, Opus 5.5 leads (1800 vs 1785).
- **Long-horizon swarm example.** 1,000 Fable 5.2 agents formalized Fermat's Last Theorem in 30 h. Opus 5.5 with the same setup reached 26% in 18 h and "barely made any more progress after 30." — **SINGLE-vendor**. Same URL.
- **Terminal-Bench is not where Fable leads.** AA Terminal-Bench 4.1 at max: Fable 61.6%, Opus 59.1%, Sonnet 65.2%. — **SINGLE** (AA). https://artificialanalysis.ai/models/releases/comparisons/claude-opus-5-5-vs-claude-fable-5-2 · https://artificialanalysis.ai/models/claude-sonnet-5-5
- **Weak spots and behaviour.** — **VERIFIED** (primary doc). https://platform.claude.com/docs/en/models/fable-5-2/whats-new-fable-5-2 · https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-fable-5-2
  - "A turn can end before the work is done … more often at `low` and `medium` effort."
  - At `high` and above it "thinks before almost every reply", even a greeting.
  - Prompt lines asking it to think less don't work at medium and above.
  - It delegates readily when prompts invite it. "Subagents can account for a large part of what a session costs."
  - At xhigh and max it starts reviewer subagents to check its own work.
  - It follows style rules and "never" rules very literally, so caution can pile up across sessions.
- **Hallucination profile.** AA-Omniscience: accuracy 79.13% (highest of the four) but non-hallucination rate 40.73% (lowest of the four). It answers more and is wrong more confidently when it misses. — **SINGLE** (AA). https://artificialanalysis.ai/models/claude-fable-5-2
- **Safeguard reroutes.** Cyber and biology classifiers reroute blocked queries to Opus 4.8 and Opus 5. That is a model switch. — **VERIFIED** (primary). https://www.anthropic.com/news/claude-fable-and-mythos-5-2

### 1.3 Opus 5.5 (`claude-opus-5-5`, released 2026-09-22)

- **Best at:** long-running agentic coding in real repos, code review, knowledge work, charts and diagrams, computer use and delegating to subagents.
  - "strongest on multistep work in a real repository"
  - "sustains long-running autonomous work … with parallel subagents"
  - — **VERIFIED** (primary doc). https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-5
- **Vendor table (max effort unless noted).** — **SINGLE-vendor.** https://www.anthropic.com/news/claude-opus-5-5
  - Terminal-Bench 4.0: 66.4% (xhigh).
  - FrontierCode 1.1: 54.4%.
  - CursorBench 4.0: 57.8%.
  - GDPval-AA v2.1: 1846.
  - OSWorld 2.1: 81.8%.
  - HLE with tools: 67.7%.
- **Independent checks.** — **SINGLE** each. https://vals.ai/models/anthropic_claude-opus-5-5 · https://artificialanalysis.ai/models/claude-opus-5-5 · https://metr.org/blog/2026-11-20-q4-2026-capability-update/ · https://www.developersdigest.tech/benchmarks/lmarena
  - Vals: Terminal-Bench 4.0 65.15% ±5.21. The same page's update text says 61.62%. SWE-bench Multimodal 70.21% (rank 1/24). Vals Index 68.70% (rank 5/47).
  - AA: Terminal-Bench 4.0 59.6%, AA-LCR long context 84.7%.
  - METR 50% time horizon: **39 h** (95% CI 12–1253 h), run at xhigh or higher. METR calls the task estimates "quite speculative".
  - LMArena WebDev: Opus 5.5 (Max) was #1 as of 2026-10-17, according to a third-party snapshot.
- **Weak spots.**
  - Unattended loops: some progress updates end the turn with text, so a harness that treats `end_turn` as "done" stops early. — **VERIFIED** (primary doc). https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-5
  - Low effort is a cliff on terminal-style agentic tasks: AA Terminal-Bench 4.1 is 31.3% at low vs 53.0% at medium. — **SINGLE** (AA). https://artificialanalysis.ai/models/releases/comparisons/claude-opus-5-5-vs-claude-fable-5-2

### 1.4 Sonnet 5.5 (`claude-sonnet-5-5`, released 2026-09-28)

- **Best at:** well-scoped everyday coding, bug fixing, documents and slides, and implementing an architecture someone else set.
  - Anthropic: Opus 5.5 "remains clearly stronger at complex, open-ended work requiring sustained judgment."
  - Docs: "For the hardest long-horizon work, an Opus model is the better choice."
  - — **VERIFIED** (primary). https://www.anthropic.com/news/claude-sonnet-5-5 · https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-sonnet-5-5
- **Sonnet 5.5 matches or beats Opus 5.5 on Terminal-Bench at top effort.** — **VERIFIED** (direction, two sources). https://www.anthropic.com/news/claude-sonnet-5-5 · https://artificialanalysis.ai/models/claude-sonnet-5-5
  - Anthropic: 70.6% vs 66.4%.
  - AA Terminal-Bench 4.0: 63.6% vs 59.6%.
  - AA Terminal-Bench 4.1: 65.2% vs 59.1%.
- **Vendor numbers vs Opus 5.5.** — **SINGLE-vendor.** https://www.anthropic.com/news/claude-sonnet-5-5
  - FrontierCode 1.1: 52.1% (xhigh) vs 54.4%.
  - CursorBench: 55.5% vs 57.8%.
  - GDPval-AA: 1844 vs 1846.
  - OSWorld: 80.1% vs 81.8%.
- **Max can score lower than xhigh.** FrontierCode: 46.2% at max vs 52.1% at xhigh, because at max the model "more often ran a code-review skill that spawned many subagents", causing a timeout or out-of-scope edits. — **SINGLE-vendor**. Same URL. See §2.4 for the corroboration.
- **Weak spots.** — **VERIFIED** (primary doc). https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-sonnet-5-5
  - At low it "can skip verifying a change".
  - At low and medium on long agentic tasks it is "more likely to stop and check in."
  - At xhigh and max it starts its own review rounds, "sometimes with subagents".
  - It adds tests and docs nobody asked for.
  - It sometimes calls a tool with the wrong letter case or a slightly wrong parameter name.
- **Hallucination profile.** AA-Omniscience: accuracy 51.47%, non-hallucination rate 56.73%. — **SINGLE** (AA).

### 1.5 Haiku 5.5 (`claude-haiku-5-5`, released 2026-10-07)

- **Best at:** high-volume, narrowly scoped work: classification, extraction, summaries, compaction, lookups and subagent tasks. Anthropic says it "pairs well with Opus 5.5 and Sonnet 5.5 as a subagent on coding work." — **VERIFIED** (primary positioning). https://www.anthropic.com/news/claude-haiku-5-5
- **Not for complex agentic coding.** Anthropic: "Sonnet 5.5 and Opus 5.5 remain better choices for complex agentic coding." — **VERIFIED.**
  - Terminal-Bench 4.0: Anthropic reports 39.2% vs Sonnet's 70.6%. AA reports 32.8%. Direction VERIFIED.
  - https://www.anthropic.com/news/claude-haiku-5-5 · https://artificialanalysis.ai/models/claude-haiku-5-5
- **Strong for its price on knowledge and computer-use rows.** — **SINGLE-vendor.**
  - GDPval-AA: 1620 vs Sonnet 1840.
  - OSWorld offline subset: 72.4% vs 83.9%.
  - FrontierCode 1.1: 46.4% vs 52.1%.
- **Weak spots.** — **VERIFIED** (primary doc). https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-haiku-5-5
  - **Long agent prompts at `low`:** "the model is more likely to skip a search, stop early, or skip a check." With a long coding-agent system prompt at low it "sometimes stops early and hands the task back." Moving low to medium "roughly halved early stopping" but "more than doubled the output tokens."
  - At low and medium it sometimes reports code done without running a check.
  - Mid-turn user text placed after a tool result can be ignored as an injection.
  - It has no server-side fallback, and its cyber safeguard is stricter.
- **Fewest hallucinations when unsure.** AA-Omniscience non-hallucination rate 65.77% (highest of the four), accuracy 34.67%. — **SINGLE** (AA).

### 1.6 Long context, instruction following and tool use

- **Context window.** All four have a 1M context window and 128K max output. — **VERIFIED.** https://platform.claude.com/docs/en/about-claude/models/overview
- **Claude Code compacts near 400K by default** on native-1M models (about 367K tokens), not at 1M. — **VERIFIED.** https://code.claude.com/docs/en/model-config
- **Long-context reliability is flat across the family on AA-LCR v1.1:** Opus 84.7%, Fable 83.3%, Sonnet 82.7%, Haiku 82.7%. — **SINGLE** (AA). The identical Sonnet and Haiku values look suspicious and should be re-checked.
- **Instruction following.**
  - Anthropic says Fable 5.2 "follows style rules closely", that Opus 5.5 "follows the writing rules you give it", and to use `high` on Haiku for "strict instruction following". — **VERIFIED** (primary guidance).
  - **No independent IFBench number was found for any of the four.** — **UNVERIFIED.** AA model pages were checked, and they list no IFBench or tau-bench for these models.
- **Tool use.** No independent tool-use benchmark (tau-bench etc.) was found for the 5.5 generation. — **UNVERIFIED**. Same pages checked.
- **SWE-bench Verified and Pro.** No authoritative leaderboard row was found for the 5.5 models. Aggregators quote vendor-reported SWE-bench Pro figures (Opus 89.9%, Sonnet 81.3%) that do not appear in Anthropic's launch tables. — **UNVERIFIED**. Tried morphllm, benchmarklist and the vals.ai SWE-bench page.
- **Aider polyglot:** not attempted in this pass.

---

## 2. Effort

### 2.1 Which models support which levels

- **All four models support `low`, `medium`, `high`, `xhigh` and `max`.** An unsupported level falls to "the highest supported level at or below the one you set." — **VERIFIED** (two primary docs). https://code.claude.com/docs/en/model-config · https://platform.claude.com/docs/en/build-with-claude/effort
- **Thinking can't be turned off in Claude Code** on Opus 5.5, Sonnet 5.5, Haiku 5.5 or the Fable models. "You can't turn off thinking … which always use extended thinking." — **VERIFIED.** https://code.claude.com/docs/en/costs
  - On the API, Sonnet 5.5 accepts `between_tools` at high or below.
  - On the API, Haiku 5.5 accepts `disabled` at high or below.
- **"Ultracode" is a Claude Code setting, not a level.** It turns on workflow orchestration. `--effort ultracode` starts the session at xhigh. — **VERIFIED.** https://code.claude.com/docs/en/workflows

### 2.2 Defaults depend on the surface (routing-relevant)

| Model | Claude API default | Claude Code default |
|---|---|---|
| Fable 5.2 | `high` | `medium` |
| Opus 5.5 | `medium` | `medium` |
| Sonnet 5.5 | `high` | `medium` |
| Haiku 5.5 | `medium` | `medium` |

- **VERIFIED.**
  - API: https://platform.claude.com/docs/en/about-claude/models/overview
  - Claude Code: https://code.claude.com/docs/en/model-config
  - Sonnet's post also says "Medium in Claude Code and the apps, and High on the Claude Platform": https://www.anthropic.com/news/claude-sonnet-5-5
- **Effort precedence in Claude Code** (first that applies wins):
  1. `CLAUDE_CODE_EFFORT_LEVEL`
  2. A level picked in the session (`/effort`)
  3. `--effort`
  4. Saved per-model settings (`modelSettings` or `effortLevel`)
  5. The model default
  - — **VERIFIED.** https://code.claude.com/docs/en/model-config
- **Effort for subagents.** — **VERIFIED.** https://code.claude.com/docs/en/sub-agents
  - A subagent's `effort` frontmatter overrides the session level. A per-invocation `effort` parameter (v2.1.292+) overrides the frontmatter. `CLAUDE_CODE_EFFORT_LEVEL` overrides both.
  - A subagent with no effort set takes the first that applies: `CLAUDE_CODE_EFFORT_LEVEL`, then the spawning subagent's or skill's turn-level effort, then `CLAUDE_CODE_SUBAGENT_EFFORT`. If none apply, a subagent **on the session's model** inherits the session level, while **"On another model, that level doesn't apply."**

### 2.3 What each level changes

- **Effort governs every output token**, not only thinking. "The effort parameter affects **all tokens** in the response", meaning text, tool calls and thinking. "Lower effort also means fewer and terser tool calls." Effort "is a behavioral signal, not a strict token budget." — **VERIFIED.** https://platform.claude.com/docs/en/build-with-claude/effort
- **In Claude Code, effort also sets thoroughness.** It "affects files read, verification, tool use, and how far Claude pushes a multi-step task before checking in." "Model ≈ how capable; effort ≈ how thorough." — **VERIFIED** (Anthropic blog, 2026-07-07). https://www.claude.com/blog/claude-model-and-effort-level-in-claude-code
- **Anthropic's per-level uses (API doc):** — **VERIFIED.** Same effort-doc URL.
  - `low`: "Simpler tasks that need the best speed and lowest costs, such as subagents"
  - `medium`: "Agentic tasks that require a balance of speed, cost, and performance"
  - `high`: "Complex reasoning, difficult coding problems, agentic tasks"
  - `xhigh`: "Long-running agentic and coding tasks (over 30 minutes) with token budgets in the millions"
  - `max`: "deepest possible reasoning"
- **Claude Code's per-level uses.** — **VERIFIED.** https://code.claude.com/docs/en/model-config
  - `low`: "Quick exchanges where you review each result"
  - `medium`: "day-to-day engineering work with a clear scope"
  - `high`: "Work where verification matters or edge cases are likely"
  - `xhigh`: "Deeper reasoning at higher token spend"
  - `max`: "may show diminishing returns and is prone to overthinking, so test before adopting it broadly"
- **Level names are not comparable across models.** "Effort level names don't correspond to the same amount of thinking across models." Opus 5.5 at medium ≥ Opus 5 at high. Sonnet 5.5's levels are "recalibrated." — **VERIFIED.** https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-5 · https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-sonnet-5-5

### 2.4 Measured quality vs tokens per level

**Source: Artificial Analysis, own harness. All rows are SINGLE (AA).**
- Index, time and cost per task: https://artificialanalysis.ai/models/releases/comparisons/claude-opus-5-5-vs-claude-fable-5-2 and https://artificialanalysis.ai/models/releases/comparisons/claude-haiku-5-5-vs-claude-sonnet-5-5
- Output tokens per task: the four AA model pages.

Columns: AA Intelligence Index / output tokens per task / API $ per task / minutes per task.

| Effort | Fable 5.2 | Opus 5.5 | Sonnet 5.5 | Haiku 5.5 |
|---|---|---|---|---|
| low | 54 / 35.9k / $3.10 / 5.4 | 35 / 19.1k / $0.98 / 2.9 | 26 / 20.9k / $0.51 / 2.5 | 19 / 28.2k / $0.044 / 2.2 |
| medium | 56 / 43.1k / $3.80 / 6.6 | 48 / 43.8k / $2.45 / 6.5 | 31 / 30.7k / $0.78 / 3.7 | 25 / 53.3k / $0.092 / 4.1 |
| high | 62 / 97.8k / $9.08 / 14.9 | 52 / 60.1k / $3.46 / 9.0 | 41 / 58.4k / $1.64 / 7.0 | 30 / 88.1k / $0.16 / 6.5 |
| xhigh | 62 / 162k / $14.83 / 24.3 | 58 / 103k / $6.05 / 15.4 | 50 / 122k / $4.09 / 14.8 | 35 / 136k / $0.25 / 9.6 |
| max | 65 / 274k / $26.54 / 41.1 | 59 / 173k / $10.04 / 24.5 | 55 / 285k / $10.02 / 33.8 | 37 / 226k / $0.41 / 14.6 |

**Marginal steps, derived from the table above** (index points, then % more output tokens and % more $ per task):

| Step | Fable 5.2 | Opus 5.5 | Sonnet 5.5 | Haiku 5.5 |
|---|---|---|---|---|
| low → medium | +2 pts, +20% tok, +23% $ | **+13 pts**, +129% tok, +150% $ | +5, +47%, +53% | +6, +89%, +110% |
| medium → high | **+6**, +127%, +139% | +4, +37%, +41% | **+10**, +90%, +110% | +5, +65%, +74% |
| high → xhigh | **+0**, +66%, +63% | +6, +71%, +75% | +9, +109%, +149% | +5, +54%, +56% |
| xhigh → max | +3, +69%, +79% | **+1**, +68%, +66% | +5, +134%, +145% | +2, +66%, +64% |

Terminal-Bench 4.1 per effort (AA, SINGLE):

| Effort | Opus 5.5 | Fable 5.2 |
|---|---|---|
| low | 31.3% | 54.5% |
| medium | 53.0% | 54.5% |
| high | 56.1% | 60.1% |
| xhigh | **59.6%** | 61.6% |
| max | **59.1%** | 61.6% |

Opus 5.5 at max scores *below* xhigh here.

Readings that matter for routing:

1. **Diminishing returns at `max`: VERIFIED.**
   - Anthropic says max "is prone to overthinking" (Claude Code), that it "often [gives] only a small gain" on Fable 5.2, and to "Reserve `max` for measuring the model's ceiling."
   - AA measures +1 point for +66% cost on Opus 5.5, and Opus is lower at max than at xhigh on Terminal-Bench 4.1.
   - https://code.claude.com/docs/en/model-config · https://platform.claude.com/docs/en/build-with-claude/effort
2. **`max` can be *worse* than `xhigh` on agentic coding: VERIFIED** (two sources).
   - Sonnet FrontierCode: 46.2% at max vs 52.1% at xhigh, caused by subagent sprawl (Anthropic).
   - Opus Terminal-Bench 4.1: 59.1% at max vs 59.6% at xhigh (AA).
3. **Fable 5.2: most of the gain arrives by `high`. VERIFIED.** Anthropic: "Most of the gain in capability is already present at `high`, and above it, gains are uneven." AA: high = xhigh = 62.
4. **Opus 5.5 `low` is a large drop.** −13 index points and −22 Terminal-Bench points vs medium (AA, SINGLE). Anthropic says low on "several coding evaluations … comes close to" Opus 5 at high (SINGLE-vendor). See contradiction C5.
5. **Sonnet 5.5's biggest jumps are medium→high and high→xhigh** (+10 and +9). Claude Code runs it at medium by default. (AA, SINGLE.)

**Vendor effort points.** — **SINGLE-vendor.** https://www.anthropic.com/news/claude-opus-5-5 · https://www.anthropic.com/news/claude-fable-and-mythos-5-2
- Opus 5.5 at medium matched Opus 5 at high with 20–25% fewer output tokens (Factory).
- Fable 5.2 at high matches Opus 5.5's best on FrontierCode 2.0 "for roughly half the cost per task."
- Fable 5.2 at low matches Opus 5.5's top HLE score for under a tenth of the cost.

### 2.5 Overthinking and over-delegation at high effort

- **Self-started review and subagents at xhigh/max.** Sonnet 5.5 and Fable 5.2 start their own review rounds and subagents at xhigh and max. A system-prompt line that stops reviewer subagents at max "cut session cost by about a third, with no change in quality" (Sonnet). — **VERIFIED** (primary doc). https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-sonnet-5-5 · https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-fable-5-2
- **Prompts can't turn thinking down.** "Asking the model in the system prompt to think less doesn't reliably reduce its thinking". This holds for Sonnet, Haiku and Fable 5.2. — **VERIFIED.** Same URLs plus https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-haiku-5-5
- **Opus 5.5 thinks more per turn than Opus 5 at the same level,** "especially at `xhigh` and `max`." — **VERIFIED** (primary doc).

### 2.6 Under-thinking at low and medium (the other failure)

Early stopping, skipped checks and check-ins before the work is done are documented for all four models at low and/or medium:
- Haiku: low.
- Sonnet: low and medium.
- Fable: low and medium.
- Opus: unattended `end_turn`.

**VERIFIED** (four primary prompting guides, URLs above). The fix prompts raise output tokens: Fable about +30%, Haiku low→medium more than 2×.

---

## 3. Cost

### 3.1 API list prices (USD per million tokens) — VERIFIED (primary pricing)

| Model | Input | Output | Cache read | 5m cache write | Batch in/out | Fast mode in/out |
|---|---|---|---|---|---|---|
| Fable 5.2 | $8 | $40 | $0.20 (0.025×) | $10 | $4 / $20 | $16 / $80 |
| Opus 5.5 | $4 | $20 | $0.20 (0.05×) | $5 | $2 / $10 | $8 / $40 |
| Sonnet 5.5 | $2 | $10 | $0.10 (0.05×) | $2.50 | $1 / $5 | — |
| Haiku 5.5 ≤100K prompt | $0.10 | $0.50 | $0.01 | $0.125 | $0.05 / $0.25 | — |
| Haiku 5.5 >100K prompt | $0.50 | $2.50 | $0.05 | $0.625 | $0.25 / $1.25 | — |

https://platform.claude.com/docs/en/about-claude/pricing

- **Price ratios per token.** Fable is 2× Opus. Opus is 2× Sonnet. Sonnet is 20× Haiku (≤100K). — **VERIFIED** (derived from the table).
- **Haiku 5.5 is priced by prompt length.** A request whose prompt, *including cache reads*, exceeds 100K tokens pays 5× on every token category. "Each request is priced on its own." — **VERIFIED.** Same URL.
- **Thinking tokens bill as output tokens.** — **VERIFIED.** https://code.claude.com/docs/en/costs
- **Tokenizer.** The 4.7-era tokenizer, used by all four, makes "approximately 30% more tokens for the same text" than Sonnet 4.6 and earlier. Haiku 5.5's tokenizer "uses slightly more tokens per task." — **VERIFIED.** Pricing URL · https://www.anthropic.com/news/claude-haiku-5-5

### 3.2 Subscription usage

**Documented facts:**

- **"Max 20x" is now called "Ultra".** "The Max 20x plan is now called the Ultra plan. Existing Max 20x subscribers move to Ultra automatically, with no price change." — **VERIFIED** (support article plus the claude.com pricing page). https://support.claude.com/en/articles/17728952-what-is-the-ultra-plan · https://claude.com/pricing
  - Ultra: $200/mo, "10 times the Pro plan's usage every week."
  - Verified Ultra accounts have **no five-hour limit**.
  - Ultra has a weekly limit for all models plus "a separate weekly limit for Fable".
  - Max: $100/mo, 5× Pro per five hours and per week, plus the same separate weekly Fable limit. https://support.claude.com/en/articles/11049741-what-is-the-max-plan
- **The Fable allowance is a ceiling inside the weekly limit, not extra capacity.** "up to 50% of your weekly usage limits on Fable models at no extra cost". You "can never use more than your weekly limit." Fable models "use your usage limits faster than other Claude models", but **no multiplier is published**. — **VERIFIED.** https://support.claude.com/en/articles/15424964-claude-fable-models-on-your-plan · https://support.claude.com/en/articles/17506494-claude-fable-5-2-launch-offers
- **Fable 5.2 launch offer.** Max and Ultra get 1–3 "Fable limit resets", depending on subscription length. A reset restores the Fable share of the weekly limit. The resets expire 2027-03-08 23:59 PT. — **VERIFIED.** Launch-offers URL.
- **What drives usage.** "Your usage is affected by … which Claude model you're chatting with, and the effort level you've selected." Usage in claude.ai, Claude Code and Desktop shares one limit. — **VERIFIED.** https://support.claude.com/en/articles/11647753-how-do-usage-and-length-limits-work
- **Opus is weighted more heavily, but by an unpublished amount.** — **VERIFIED** (that it is heavier). https://support.claude.com/en/articles/14552983-models-usage-and-limits-in-claude-code
  - Opus "uses meaningfully more of your quota."
  - "Opus costs several times more per turn than Sonnet, and Sonnet more than Haiku."
- **Bursts hit the weekly limit too.** "Usage counts against the session and weekly allowances at the same time. A single burst of heavy activity, such as a large workflow fanout, can exhaust the weekly allowance before the session window resets." — **VERIFIED.** https://code.claude.com/docs/en/errors
- **Fast mode on subscriptions** "is available via usage credits only and not included in the subscription rate limits". It "draws directly from usage credits, even if you have remaining usage on your plan." — **VERIFIED.** https://code.claude.com/docs/en/fast-mode
- **Monthly API credits.** Max includes $100/mo and Ultra $200/mo of API credits. They "can't be used in Claude Code or the Claude apps." They can pay for Messages-API calls. — **VERIFIED.** https://claude.com/pricing · https://support.claude.com/en/articles/11145838-use-claude-code-with-your-pro-max-or-ultra-plan
- **Subagents count against the same limits.** — **VERIFIED.** https://code.claude.com/docs/en/sub-agents
- **`/usage` shows a plan-usage breakdown** by skill, subagent, plugin and MCP server, with recommendations. Pressing `f` applies `/effort` recommendations. It covers this machine only. — **VERIFIED.** https://code.claude.com/docs/en/costs

**Not documented (inference or community only):**

- **The Opus vs Sonnet vs Haiku multiplier against plan limits is undocumented.** — **UNVERIFIED.** Support pages, Claude Code docs and community posts were searched.
  - A third-party post claims the multiplier tracks API price. It also says Fable draws about 2× an Opus session; that figure was not found on any Anthropic page.
  - "Several times more per turn" (support) does not match the 2× per-token price ratio unless Opus turns are also larger. Treat any multiplier as unknown until measured locally (§8).
  - https://pilot-shell.com/blog/higher-usage-limits
- **Per-family weekly limits are unclear.** Claude Code's error reference lists "You've hit your Opus limit" and "You've hit your Sonnet limit", which apply "only to requests to that model family". The plan articles list only a five-hour limit, an all-models weekly limit and a Fable weekly limit. — **UNVERIFIED** whether Opus- or Sonnet-only limits apply to Ultra today. See C3. https://code.claude.com/docs/en/errors
- **Effort's weight in quota beyond token volume** is not documented. — **UNVERIFIED.**
- **Haiku's >100K pricing tier and quota.** Whether it carries into subscription quota weighting is unknown. — **UNVERIFIED.**

---

## 4. Speed, latency and tokens per task

- **Anthropic's comparative latency:** Fable "Moderate", Opus "Moderate", Sonnet "Fast", Haiku "Fastest". — **VERIFIED.** https://platform.claude.com/docs/en/about-claude/models/overview
- **Measured output speed (AA):** Haiku 214–257 tok/s, Sonnet about 140, Opus 109–118, Fable 109–111. Speed barely changes with effort. — **SINGLE** (AA). See §2.4 URLs.
- **Generation-over-generation speed.** — **SINGLE-vendor**, consistent with the AA numbers above.
  - Opus 5.5 output is ">30% faster than Opus 5".
  - Sonnet 5.5 is "30%+ faster than Sonnet 5".
  - Fable 5.2 is "up to 30% faster than Fable 5.1".
- **Time to first answer token grows sharply with effort.** — **SINGLE** (AA).
  - Opus: 5.4 s at low, 15 s at medium, 25 s at high, 71 s at xhigh, 319 s at max.
  - Sonnet: 2.9 s, 4.7 s, 10.6 s, 25 s, 252 s.
- **Fast mode** gives up to 2.5× output speed at 2× price, on Fable 5.2 and Opus 5.5 only. Quality is unchanged ("same model"). It has its own cache, so toggling it re-reads the context uncached. — **VERIFIED.** https://code.claude.com/docs/en/fast-mode · https://code.claude.com/docs/en/prompt-caching

**Tokens per task changes the price comparison.** — **SINGLE** (AA), arithmetic derived.
- **Haiku uses more output tokens per task than Sonnet at the same effort.** Medium: 53.3k vs 30.7k. High: 88.1k vs 58.4k.
  - Haiku is still about 8–10× cheaper per task at the same level.
  - It is **not faster per task**: medium takes 4.1 min vs Sonnet's 3.7.
- **Opus 5.5 at high beats Sonnet 5.5 at xhigh, and costs less.** Index 52 vs 50, $3.46 vs $4.09 per task.
- **Opus 5.5 at xhigh beats Sonnet 5.5 at max for 60% of the cost.** Index 58 vs 55, $6.05 vs $10.02.
- **Fable 5.2 at low beats Opus 5.5 at high, and costs less.** Index 54 vs 52, $3.10 vs $3.46. Fable at medium (56, $3.80) approaches Opus at xhigh (58, $6.05).
- **Haiku 5.5 at xhigh ties Opus 5.5 at low for a quarter of the cost.** Index 35, $0.25 vs $0.98. Haiku at max beats Sonnet at medium: 37 vs 31, $0.41 vs $0.78.

So a cheaper per-token model at high effort is often *dominated* by a pricier model at lower effort, in API dollars on AA's mix.
- Anthropic says the same in principle: "a larger model can lower total cost per task" on hard multi-step work (blog), and "Tuning effort is often a better lever than switching models" (model-choice doc). — **VERIFIED** (principle).
- https://www.claude.com/blog/claude-model-and-effort-level-in-claude-code · https://platform.claude.com/docs/en/about-claude/models/choosing-a-model
- **Caveat:** subscription quota is not API dollars (§3.2), and AA's mix is not Claude Code work.

---

## 5. Anthropic's guidance on model and effort, including subagents

### 5.1 General — VERIFIED (primary guidance)

- **Starting point.** "If you're unsure which model to use, start with Claude Opus 5.5 for most workloads". Use Fable 5.2 "when your evals on Claude Opus 5.5 at higher effort still fall short." https://platform.claude.com/docs/en/about-claude/models/overview
- **Model-choice matrix.** https://platform.claude.com/docs/en/about-claude/models/choosing-a-model
  - Fable: hours-long agent sessions and deep research.
  - Opus: "Multihour autonomous coding agents, large-scale refactoring".
  - Sonnet: "everyday coding, agent, and enterprise workloads".
  - Haiku: "Real-time applications … subagent tasks".
- **Tune effort before switching models,** and sweep effort on your own evals. Do not carry settings over between model versions. Same URL.
- **Claude Code blog.** https://www.claude.com/blog/claude-model-and-effort-level-in-claude-code
  - "Pick a larger model when the problem is genuinely hard" (subtle bugs, unfamiliar domains, architecture).
  - "Pick a smaller model when the work is routine."
  - "for most tasks you should use the model's default effort level."
  - Raise effort if Claude "skipped a file, didn't run tests".
  - Treat effort "as a general preference based on the type of work, not a per-task decision."
- **Claude Code cost guidance.** https://code.claude.com/docs/en/costs
  - "Sonnet handles most coding tasks well … Reserve Opus for complex architectural decisions or multi-step reasoning."
  - "For simple subagent tasks, specify `model: haiku`."
  - Agent teams: "Use Sonnet for teammates." Agent teams use about 7× the tokens of a standard session when teammates run in plan mode.
- **Support guide for Claude Code.** https://support.claude.com/en/articles/14552983-models-usage-and-limits-in-claude-code
  - Sonnet for "features, tests, known bugs, refactors".
  - Opus "when you're genuinely stuck or the change is wide".
  - Haiku for "renames, log lines, regex explanations, boilerplate".
  - "plan with Opus, execute with Sonnet".
- **Fable in Claude Code:** "Describe the outcome, not the steps", "Skip the verification reminders", "Size up larger tasks". https://code.claude.com/docs/en/model-config

### 5.2 Orchestrator, worker and advisor patterns (measured by Anthropic)

Source: https://platform.claude.com/docs/en/about-claude/models/optimizing-for-cost-and-intelligence. The guidance is **VERIFIED** (primary). The numbers are **SINGLE-vendor** (internal benchmarks).

- **The rule first.** Tune one model's effort curve first. Adopt a multi-model pairing only if it beats "the same model at lower effort and … the next model down running alone." "Price in cost per completed task, weighting the hardest tenth of your tasks."
- **When a fan-out wins.** Fan out when work "fans out across genuinely independent files, documents, or cases, especially more than one context window of it."
  - **Opus 5.5 at medium as orchestrator, with Sonnet 5.5 subagents**, cost "about a third less than one Claude Opus 5.5 session" and "scored about the same" on defect search larger than one context window.
- **Fable 5.2 as orchestrator instead of Opus** "cost 19% more and scored about the same."
- **Haiku 5.5 subagents under Opus 5.5 at medium** (coding) "cut cost per attempt by 32% and the pass rate by about 4 percentage points … about what a mix of `low` and `medium` without subagents would give at that cost." Haiku workers bought nothing that lowering effort didn't.
- **Dependent chains: don't split them.** "the orchestrator's model alone at lower effort won in every case measured."
- **Small workers on hard or tail items cost more than they save.** "a failed task still bills its tokens, then the retry, then whatever the failure costs downstream."
- **Advisor pattern.** Gains were within noise or negative. Advisors are rarely consulted at default effort. Lowering the executor's effort collapses the consult rate.

### 5.3 Multi-agent research system (2025, older models, still Anthropic's main write-up) — VERIFIED (primary, dated)

https://www.anthropic.com/engineering/multi-agent-research-system (published 2025-06-13)

- An Opus 4 lead with Sonnet 4 subagents beat single-agent Opus 4 by **90.2%** on Anthropic's research eval.
- Multi-agent systems used about **15×** the tokens of chat; single agents about 4×.
- Token usage explained 80% of the variance on BrowseComp.
- "upgrading to Claude Sonnet 4 is a larger performance gain than doubling the token budget on Claude Sonnet 3.7."
- It is a poor fit where agents must share context or depend on each other. "Most coding tasks have fewer parallelizable parts than research."
- Scaling rules: 1 agent and 3–10 calls for simple fact-finding; 2–4 subagents for comparisons; 10+ for complex research.
- Failure modes: "50 subagents for simple queries", endless searching, and duplicated work from vague briefs.

### 5.4 Model-specific subagent guidance — VERIFIED (primary)

- **Effort doc:** `low` is for "Simpler tasks … such as subagents." https://platform.claude.com/docs/en/build-with-claude/effort
- **Fable 5.2:** `low` suits "intelligent and fast subagents". It works well "as the planner and orchestrator for other models". "check which model your subagents use by default." https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-fable-5-2
- **Opus 5.5 multi-agent:** give a time budget or an elapsed-time signal. Teams then finish sooner with comparable quality. https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-5
- **Haiku 5.5:** "pairs well with Opus 5.5 and Sonnet 5.5 as a subagent on coding work" (launch post). Compare this with the 32%/−4 pt measurement in §5.2 (C4).

---

## 6. Known pitfalls

1. **A model switch rebuilds the cache.** "Each model has its own cache. Switching … means the next request reads the entire conversation history with no cache hits." — **VERIFIED.** https://code.claude.com/docs/en/prompt-caching
   - This also applies to `opusplan` plan-mode toggles.
   - It applies to a skill's `model:` frontmatter in a non-fork skill.
   - It applies to automatic safeguard fallback.
2. **Effort changes keep the cache on the 5.5 family in Claude Code (subscription or API key).** "changing effort keeps the cache on Fable 5.1 and later, Opus 5.5, Sonnet 5.5, and Haiku 5.5." On Bedrock, Vertex or a gateway, an effort change invalidates the cache. — **VERIFIED.** Same URL.
3. **Subagents don't share the parent's cache, and their cache lives 5 minutes even on a subscription.**
   - A subagent's "first request doesn't read the parent's cache."
   - Subagents "get five minutes even on a subscription". The main conversation gets 1 h.
   - Forks *do* read the parent's cache.
   - `experimental.cacheTtl: 1h` in subagent frontmatter, or `subagentPromptCacheTtl`, changes the TTL.
   - — **VERIFIED.** Same URL · https://code.claude.com/docs/en/sub-agents
4. **Effort is not carried across models.** "On another model, that level doesn't apply. To pick a subagent's level, set `effort` in its definition." — **VERIFIED.** https://code.claude.com/docs/en/model-config
   - A feature request asks for per-model inheritance (claudeissues #92660). — SINGLE.
5. **Built-in agents inherit expensive models.** — **VERIFIED.** https://code.claude.com/docs/en/sub-agents
   - On a subscription, built-in **Explore runs on Opus** ("the Opus model that the `opus` alias resolves to") even when the parent runs Fable.
   - `CLAUDE_CODE_SUBAGENT_MODEL` "by itself doesn't change the model the built-in Explore and Plan subagents run on."
   - Override Explore with a user agent named `Explore` and `model: haiku`, or set `CLAUDE_CODE_SUBAGENT_MODEL_FORCE=1`.
   - A `/model` switch "also reaches subagents that inherit."
6. **Model precedence.** Per-invocation `model` parameter (aliases only) > definition `model` (including `inherit`) > `CLAUDE_CODE_SUBAGENT_MODEL` > the parent's model. Nested subagents default to their parent's model. — **VERIFIED.** https://code.claude.com/docs/en/sub-agents
   - Changelog 2.1.339: "Claude is now less likely to pick a costlier model than your session's without being asked." — VERIFIED. https://github.com/anthropics/claude-code/blob/main/CHANGELOG.md
7. **Frontmatter `model` was not always honored.** — **SINGLE** (community issue mirrors). Verify with `/tasks`, which shows each subagent's model and effort (v2.1.242+).
   - Report: 1,149 of 1,371 subagents ran on the parent's Opus despite frontmatter, on versions 2.1.277–2.1.290. The reporter says it was fixed in 2.1.291/292. https://claudeissues.com/issue/100082-custom-subagent-frontmatter-model-haiku-sonnet-ignored-1-149-of-1-371-subagents
   - Report: `CLAUDE_CODE_SUBAGENT_MODEL` acted as a hard override on 2.1.236. https://claudeissues.com/issue/91160-claude-code-subagent-model-acts-as-hard-override-ignores-agent-frontmatter-model
8. **Smaller models and low effort stop early in long loops.** This is documented for every model at low or medium (§2.6). — **VERIFIED.**
   - Haiku is called out specifically for *long system prompts*, which is exactly Claude Code's situation.
   - Separately, background subagents ending with "I'll wait" or no final text are reported bugs. — SINGLE. https://claudeissues.com/issue/100595-subagent-ends-its-turn-right-after-starting-background-work-parent-receives-ill
9. **Unattended `end_turn` is not "done".** Opus 5.5 ends turns with progress text. Anthropic advises a checklist and at most two or three automatic continuations. — **VERIFIED.** https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-5
10. **Fable 5.2's thinking is lost when a router or fallback moves the conversation to any other model.** "Moving from Claude Fable 5.2 … to any other model loses their reasoning for the turns that run there." Fable 5.2 also rejects edited history with a 400 error at the API level. Claude Code is not affected. — **VERIFIED.** https://platform.claude.com/docs/en/models/fable-5-2/whats-new-fable-5-2
11. **Haiku context cliff (API pricing).** Above a 100K-token prompt, Haiku costs 5× on every token. Cache reads count toward the threshold. A Claude Code subagent with a large CLAUDE.md and a growing transcript can cross it. — **VERIFIED** (pricing); the Claude Code relevance is inference.
12. **Delegation prompts multiply cost.** "Standing instructions to delegate" in skills and agent files make Fable delegate more. A tool description about subagent cost "roughly halved the number of subagents." — **VERIFIED.** https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-fable-5-2
13. **Subagent startup context.** Subagents load the full CLAUDE.md hierarchy unless `omitClaudeMd: true` (v2.1.271+). Built-in Explore, Plan and web-fetch skip it. — **VERIFIED.** https://code.claude.com/docs/en/sub-agents
14. **Refusal fallback is a model switch.** Opus 5.5, Sonnet 5.5 and Fable fall back to older models (Opus 4.8, Opus 5, Sonnet 5) on safeguard hits. Haiku 5.5 has no server-side fallback. — **VERIFIED.** https://code.claude.com/docs/en/prompt-caching · https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-haiku-5-5
15. **A subagent's context window is sized by its own model.** — **VERIFIED.** https://code.claude.com/docs/en/sub-agents

---

## 7. Contradictions found

| # | Contradiction | Sources | Resolution / status |
|---|---|---|---|
| C1 | **Default effort differs by surface.** The API defaults Fable 5.2 and Sonnet 5.5 to `high`. Claude Code defaults all four to `medium`. Anthropic's Fable advice says "Start with `high`." | Models overview vs Claude Code model-config | Both are correct for their surface. In Claude Code, Fable and Sonnet run one level below the API recommendation unless set. **A routing rule must name effort explicitly.** |
| C2 | **Which model is "default for most work".** Platform docs: "Most workloads start with Claude Opus 5.5", and Claude Code's default on Max/Ultra is Opus 5.5. The Claude Code costs doc and support guide: Sonnet "handles most coding tasks well" / "the right choice for the large majority of coding work." | Choosing-a-model; model-config vs costs; support 14552983 | These optimise different things (capability vs quota). Not settled. Needs a local test on this toolkit's task kinds. |
| C3 | **Per-family weekly limits.** Claude Code's error reference lists "Opus limit" and "Sonnet limit" messages per family. The Max, Ultra and usage-limit articles list only five-hour, all-models weekly and Fable weekly limits. Third-party 2025 guides claim a "Sonnet-only" weekly limit. | errors doc vs support 11049741 / 17728952 / 11647753 | UNVERIFIED for Ultra today. Check Settings > Usage for the bars that exist. |
| C4 | **Haiku as a coding subagent.** Launch post: "pairs well … as a subagent on coding work"; the matrix lists "subagent tasks". Anthropic's own measurement: Haiku subagents gave the same cost/quality trade as lowering Opus effort (−32% cost, −4 pts). Sonnet subagents gave −33% cost at the same score. | Haiku post vs optimizing-for-cost doc | The measurement is more specific. Prefer Sonnet workers for coding fan-out and Haiku for mechanical or lookup work, pending local tests. |
| C5 | **Opus 5.5 at `low`.** Anthropic: low "comes close to" Opus 5 at high on several coding evals, and customers report the lowest effort beating Opus 5 at high on code review. AA: low is −13 index points and Terminal-Bench 4.1 drops from 53.0% (medium) to 31.3% (low). | Prompting Opus 5.5 / launch post vs AA | Different baselines (Opus 5 vs Opus 5.5 medium) and task types. Treat Opus low as risky for agentic terminal work until tested. |
| C6 | **Terminal-Bench 4.0 for Opus 5.5.** Anthropic 66.4% (xhigh). Vals 65.15% in the table, 61.62% in its own text. AA 59.6% (max). The public board carried no Opus 5.5 entry on launch day. | Launch post; vals.ai; AA; mixed-news.com | Harness differences. Use ordering, not absolute scores. Sonnet ≥ Opus holds in every source. |
| C7 | **"Opus costs several times more per turn than Sonnet"** (support) vs a 2× per-token API price ratio. | Support 14552983 vs pricing | Unresolved. The plan weighting is unpublished. Measure locally. |
| C8 | **Explore's model.** Old changelog: "Explore subagent … Powered by Haiku". Older issues say it was pinned to Haiku. Current docs: Explore runs on the session's Opus on a subscription. | CHANGELOG (old entry) vs sub-agents doc | The current docs supersede. The existing token report's observation (Explore on Opus) matches the current docs. |
| C9 | **Effort change vs cache.** The API prompting guides say a top-level effort change invalidates the cache. Claude Code says effort changes keep the cache on the 5.5 family. | Prompting Opus 5.5 vs Claude Code prompt-caching | Claude Code presumably uses per-message effort. Not a conflict for Claude Code on Anthropic's API, but it is on Bedrock and Vertex. |
| C10 | **AA long-context scores.** Haiku and Sonnet show the identical AA-LCR 82.7%. | AA model pages | Possibly a page or extraction artifact. Re-check before citing. |
| C11 | **Haiku "fastest".** Anthropic and AA rank it fastest per token. At equal effort its *time per task* is similar to or above Sonnet's (medium: 4.1 vs 3.7 min), because it emits more tokens. | Overview vs AA | Both are true. "Fastest" holds per token, not per task. |

---

## 8. Gaps that only local testing can close

These feed U3, the local test-suite design. Each says what to measure and why the public evidence can't answer it.

1. **Quota weight per model and effort on Ultra.** This is the central unknown (§3.2). Run a fixed task N times per model×effort cell and read the `/usage` weekly-percent delta, or the statusline `rate_limits` fields. Public sources give no multiplier. Fable "faster" has no number either.
2. **Quality per task kind** from U1's taxonomy: lens review, settled-plan implementation, scout/grep/audit, research synthesis, architecture judgment, long autonomous fixes. Run each model at medium, high and xhigh. AA's composite and Anthropic's internal benchmarks are not this toolkit's work. Use pass/fail rubrics with ≥3 runs per cell for variance. Vendor Terminal-Bench SE is about ±2.6 pts.
3. **Tokens and wall time per task inside Claude Code** with this toolkit's context: about 23k tokens of CLAUDE.md and HOUSE.rules plus about 8k of skill descriptions per agent. AA's per-task tokens come from a different harness. Measure with and without `omitClaudeMd`.
4. **Early stopping and skipped verification** for Haiku and Sonnet at low and medium under Claude Code's long system prompt plus the toolkit prompts. Anthropic documents the tendency but not its rate in this harness. Score "finished all items" and "ran a real check".
5. **Does subagent `model` and `effort` frontmatter actually apply** on the installed Claude Code version? Check `/tasks` and transcript `model` fields. Bugs with this were reported as recently as 2.1.290.
6. **What effort a subagent on a different model really runs at** when none is set: its model's Claude Code default (medium), or something else? The docs say only that the session level "doesn't apply."
7. **Max vs xhigh on this toolkit's tasks.** Count self-started reviewer subagents and out-of-scope edits at xhigh and max for Sonnet and Fable. That behaviour is documented. Its size in this harness is not.
8. **Cache economics of fan-out.** Measure the first-request uncached cost per subagent, the 5-minute TTL misses when a subagent waits on tools longer than 5 min, and whether `experimental.cacheTtl: 1h` pays off. Also test whether fork-style delegation beats fresh subagents for short tasks.
9. **The Haiku >100K threshold in practice.** How often do Haiku subagent requests cross 100K prompt tokens in this toolkit's runs? It matters for API cost; for quota it is unknown.
10. **Orchestrator pairings on this workload.** Compare Opus medium + Sonnet workers, Opus alone at lower effort, Fable orchestrator, and Haiku scouts. Anthropic's measured ordering is internal and fixed in time ("Recheck at every model release").
11. **Fable weekly-cap burn rate** against Ultra's 50% share for a typical long autonomous task, and whether the cap or the all-models limit binds first.
12. **Run-to-run variance** in every cell, so the routing file only encodes differences larger than noise.

**Budget note.** Max ($100/mo) and Ultra ($200/mo) include monthly API credits that "can't be used in Claude Code". They *can* fund an API-level test arm through the Messages API, sparing subscription quota. That arm would not reproduce Claude Code's harness, so it can only answer the model-capability cells (gaps 2 and 10 in reduced form), not the quota or harness cells (1, 3–8).

---

## 9. Source index

**Primary: Anthropic docs and posts**
- Models overview: https://platform.claude.com/docs/en/about-claude/models/overview
- Choosing a model: https://platform.claude.com/docs/en/about-claude/models/choosing-a-model
- Optimizing for cost and intelligence: https://platform.claude.com/docs/en/about-claude/models/optimizing-for-cost-and-intelligence
- Pricing: https://platform.claude.com/docs/en/about-claude/pricing
- Effort: https://platform.claude.com/docs/en/build-with-claude/effort
- Prompting guides:
  - Opus 5.5: https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-5
  - Sonnet 5.5: https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-sonnet-5-5
  - Haiku 5.5: https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-haiku-5-5
  - Fable 5.2: https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-fable-5-2
- What's new in Fable 5.2: https://platform.claude.com/docs/en/models/fable-5-2/whats-new-fable-5-2
- Claude Code docs:
  - Model config: https://code.claude.com/docs/en/model-config
  - Sub-agents: https://code.claude.com/docs/en/sub-agents
  - Prompt caching: https://code.claude.com/docs/en/prompt-caching
  - Costs: https://code.claude.com/docs/en/costs
  - Errors: https://code.claude.com/docs/en/errors
  - Fast mode: https://code.claude.com/docs/en/fast-mode
  - Workflows: https://code.claude.com/docs/en/workflows
  - Agent teams: https://code.claude.com/docs/en/agent-teams
- Claude Code changelog: https://github.com/anthropics/claude-code/blob/main/CHANGELOG.md
- Blog, model and effort in Claude Code: https://www.claude.com/blog/claude-model-and-effort-level-in-claude-code
- Launch posts:
  - Opus 5.5: https://www.anthropic.com/news/claude-opus-5-5
  - Sonnet 5.5: https://www.anthropic.com/news/claude-sonnet-5-5
  - Haiku 5.5: https://www.anthropic.com/news/claude-haiku-5-5
  - Fable and Mythos 5.2: https://www.anthropic.com/news/claude-fable-and-mythos-5-2
- Multi-agent research system: https://www.anthropic.com/engineering/multi-agent-research-system
- Support articles:
  - Ultra: https://support.claude.com/en/articles/17728952-what-is-the-ultra-plan
  - Max: https://support.claude.com/en/articles/11049741-what-is-the-max-plan
  - Fable on your plan: https://support.claude.com/en/articles/15424964-claude-fable-models-on-your-plan
  - Fable 5.2 offers: https://support.claude.com/en/articles/17506494-claude-fable-5-2-launch-offers
  - Usage limits: https://support.claude.com/en/articles/11647753-how-do-usage-and-length-limits-work
  - Claude Code on Pro, Max and Ultra: https://support.claude.com/en/articles/11145838-use-claude-code-with-your-pro-max-or-ultra-plan
  - Models, usage and limits in Claude Code: https://support.claude.com/en/articles/14552983-models-usage-and-limits-in-claude-code
  - Usage credits: https://support.claude.com/en/articles/12429409-manage-usage-credits-for-paid-claude-plans
  - Effort settings: https://support.claude.com/en/articles/8664678
- Pricing page: https://claude.com/pricing

**Independent**
- Artificial Analysis:
  - https://artificialanalysis.ai/models/claude-opus-5-5
  - https://artificialanalysis.ai/models/claude-fable-5-2
  - https://artificialanalysis.ai/models/claude-sonnet-5-5
  - https://artificialanalysis.ai/models/claude-haiku-5-5
  - https://artificialanalysis.ai/models/releases/comparisons/claude-opus-5-5-vs-claude-fable-5-2
  - https://artificialanalysis.ai/models/releases/comparisons/claude-haiku-5-5-vs-claude-sonnet-5-5
- Vals: https://vals.ai/models/anthropic_claude-opus-5-5
- METR Q4 2026: https://metr.org/blog/2026-11-20-q4-2026-capability-update/
- LMArena snapshot (third-party): https://www.developersdigest.tech/benchmarks/lmarena
- Terminal-Bench self-report note: https://mixed-news.com/en/anthropic-opus-5-5-terminal-bench-66-4-percent-public-board/

**Community (SINGLE)**
- Claude Code issue mirrors on claudeissues.com: #100082, #91160, #92660, #100595
- Usage-weighting claim: https://pilot-shell.com/blog/higher-usage-limits
