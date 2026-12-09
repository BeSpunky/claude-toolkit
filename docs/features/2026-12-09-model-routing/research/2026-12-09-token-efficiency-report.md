# Token efficiency for a Zanshin-scale Opus workflow

*Researched 2026-12-09. Based on your local transcripts (last 14 days), an audit of `claude-toolkit`, Claude Code docs, and community tools with independent test results.*

## 1. Where the quota actually goes

| Fact (last 14 days) | Number |
|---|---|
| Total tokens | ~18.8B, **99%+ Opus 5.5** |
| Zanshin share | **97%** |
| Subagents vs main sessions | **60%** of tokens, **72%** of output, **76%** of cache writes. 970 runs, ~11.6M tokens each |
| Top agent types | general-purpose 824 runs (10.0B), sanity-reviewer 83 runs (0.97B), Explore 57 runs (0.29B). Explore also runs on Opus |
| Context size | Median session peak **440k**. 35 sessions over 500k. One session alone used 1.1B tokens |
| Cache hit rate | 98%. Caching works fine. The cost is re-reading a huge context on every turn |
| Tool output | Bash: 66k calls, 236M chars. Read: up to 205k chars per call |

**Root cause:** your toolkit never says which model or effort a child agent should use, so every agent inherits Opus at high effort. HOUSE.rules also calls subagents "the free everyday tier", and sanity-review launches ~8–12 Opus agents per run, some of which launch their own sub-reviewers. On top of that, every one of those agents loads ~23k tokens of CLAUDE.md + HOUSE.rules and ~8k of skill descriptions before doing anything.

**Takeaway:** the fix is mostly *your own config and skills*. Add-on tools help only at the margins.

## 2. Design: "one experience that optimizes itself"

No built-in Claude Code feature picks a model by cost while you work, and no community tool does it safely on a Max plan. Model routers are unofficial and a terms-of-service risk. What *does* work without you touching anything is **routing encoded once, by role**:

| Role | Model / effort | Why |
|---|---|---|
| You ↔ main session (planning, design, synthesis, final judgment) | **Opus 5.5, high** (unchanged) | Quality where it matters |
| Final adversarial verify / architecture judgment on large diffs | Opus, high | Keeps the quality gate |
| Lens reviewers, implementers of a settled plan, research | **Sonnet 5.5, high** | Strong at well-scoped work |
| Scouts, greps, call-site audits, Explore, log/usage parsing | **Haiku 5.5, low** | Mechanical work |

The orchestrating skills (`delegate-and-parallelize`, `sanity-review`) pick the tier for each child automatically, based on the kind of task. You keep talking to Opus and never switch models yourself.

## 3. Ranked actions

### A. Claude Code settings: set once (biggest, safest)

`~/.claude/settings.json`:

```jsonc
{
  "env": {
    "CLAUDE_CODE_SUBAGENT_MODEL": "sonnet",          // default for any agent that doesn't declare a model; NOT forced, so skills can still ask for opus
    "CLAUDE_CODE_SUBAGENT_EFFORT": "high",
    "CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS": "8"     // caps how many agents run at once (default 20)
  },
  "autoCompactWindow": 300000                       // compact near 300k instead of ~367k+. Median peak today is 440k
}
```

`~/.claude/agents/Explore.md`. The built-in Explore runs on Opus under a subscription, and the env var above doesn't change it:

```markdown
---
name: Explore
description: Read-only search agent for broad fan-out searches across many files; returns conclusions, not dumps.
model: haiku
effort: low
---
```

- **Verify after a day:** open `/usage` and check the subagent breakdown (press `w` for the 7-day view). There are bug reports where `inherit` or the env var still ran Opus. `/usage` also gives effort recommendations, and pressing `f` applies them. That is the closest thing to automatic tuning.
- **Avoid:**
  - Mid-session model or effort switches. A model switch breaks the prompt cache.
  - `/effort ultracode` as a default.
  - Agent teams. They cost ~7× a normal session.

### B. Fix `claude-toolkit` (the real 40–60% lever)

1. **`sanity-review` and `sanity-reviewer`**
   - Add `model: sonnet` and `effort: high` to `plugins/workflow/agents/sanity-reviewer.md`.
   - Lens reviewers run on Sonnet. Only the final verify runs on Opus, plus architecture when the diff is over ~400 lines.
   - Default to 3 lenses (correctness, architecture, completeness). Add more only when the diff is over ~300 lines or touches auth, shell or network.
   - Use **one** batched verifier instead of one per lens.
   - **No nested sub-reviewers** (that is the depth-2 spawning you see in the logs).
   - Have reviewers read only their lens's section of a rubric, not whole 34 KB skills.
2. **`delegate-and-parallelize`**
   - Add the tier table above as a hard rule. Today no skill in the toolkit names haiku or sonnet anywhere.
   - Lower the default budget from 12 to ~6 agents.
   - Change the trigger to "independent units AND more than ~10 files or a long build". Drop "about to read a fifth file".
3. **HOUSE.rules (template + consumers)**
   - Delete "Subagents are the free everyday tier".
   - Shrink each always-on directive to 3–5 lines that point to its skill.
   - Zanshin gets this through the house template, so the fix reaches it too.
4. **CLAUDE.md slimming**
   - `claude-toolkit/CLAUDE.md` (69 KB) plus HOUSE.rules (22 KB) is ~23k tokens loaded into *every* agent.
   - Target under 10 KB. Move procedures (release, dogfood, migration) into skills that load on demand.
   - Check Zanshin's CLAUDE.md the same way.
5. **Skill descriptions**
   - 26 descriptions are over 900 chars, and the listing is already overflowing: 14 skills show up with no description, which hurts triggering.
   - Cut each to ≤300 chars. That saves ~5.5k tokens per agent.
   - Add `disable-model-invocation: true` to skills you only run yourself: `new`, `firebase-app-hosting`, `local-server-isolation`, `window-identity`.
   - Narrow `branch-and-release`'s "at the START of any request" trigger.
6. **Split huge skill bodies**
   - Split `house/new` (140 KB, ~35k tokens per use), `envision-the-experience` (47 KB), `architect-mentality` (34 KB) and `distill-the-brief` (29 KB) into a short router plus reference files.
   - Move the bulk of `mock-to-choose`, `realize-the-vision`, `stage-the-vision` and `delegate-and-parallelize` into the references folders they already have.
7. **Output style**
   - Trim "Pitch to the listener" from 15.5 KB to ~3 KB. It is added to every main-session turn.

### C. Session hygiene, built into the workflow

- **Fresh session per effort** with a handoff note. Your `session-handoff` skill already does this; make it the default when context passes ~300k, instead of compacting 8–11 times in one session.
- **Bounded tool output:** use a PreToolUse Bash hook that pipes noisy commands (test runners, builds, logs) through `tail` or a filter. There is a working example in the docs' costs page. Read caps already default to 25k tokens.
- **Prune MCP servers** you rarely use in Zanshin (Blender, Canva, Umbrel, etc.) per project. Deferred loading softens this but doesn't remove it.

### D. Community tools: trial, measure, keep only if `/usage` drops

| Tool | Verdict | Evidence |
|---|---|---|
| **RTK** (`rtk-ai/rtk`) | Trial. It targets your biggest tool output (Bash) | JetBrains test: real but low-double-digit savings, not the advertised 60–90%. One broken `find` rewrite found. Install from the official repo, not `cargo install rtk` |
| **context-mode** (`mksglu/context-mode`) | Optional trial | Claims 98%. An independent test found ~25%. Risk: the agent can miss detail |
| **ccusage** | Use | Zero-risk usage tracking from your local logs |
| **Caveman** | Low value | Saves 4–15% of a session realistically. Terse output can hurt reviews |
| **Superpowers** | Skip | Its review fan-out *raised* usage 588k → 1.48M in one report. It would stack on your own sanity-review |
| **claude-mem** | Skip | Adds ~5.2k tokens per request |
| **Serena / code-index MCPs** | Skip | Agents mostly ignore them when grep is available. Tool definitions raised input tokens ~2.2× |
| **claude-code-router** / model routers | Skip | Unofficial proxy, terms-of-service and quality risk on Max |

A cross-tool benchmark (ComputingForGeeks, ten tools) found 20–43% savings per tool. Treat any single claim over 50% as unproven.

## 4. Expected effect

Sections A and B attack the 60% that goes to subagents in three ways: fewer agents, a smaller context each agent loads, and running most of them off Opus. Section C cuts down the 440k-median context that gets re-read every turn. The exact quota gain can't be stated, because Anthropic doesn't publish how Opus usage is weighted against Sonnet. Measure it with `/usage` (7-day view) before and after.

## 5. What couldn't be verified

- How Opus usage is weighted against Sonnet and Haiku on Max (not documented).
- GitHub star counts and activity for the community tools (GitHub was unreachable from the research agent; data is second-hand).
- `MAX_MCP_OUTPUT_TOKENS` and exactly what `alwaysLoad` does.

## Sources

- Claude Code docs: [sub-agents](https://code.claude.com/docs/en/sub-agents.md), [model-config](https://code.claude.com/docs/en/model-config.md), [costs](https://code.claude.com/docs/en/costs.md), [prompt-caching](https://code.claude.com/docs/en/prompt-caching.md), [workflows](https://code.claude.com/docs/en/workflows.md)
- [JetBrains RTK test](https://blog.jetbrains.com/ai/2026/07/rtk-claude-code-token-savings/) · [Better Stack context-mode test](https://betterstack.com/community/guides/ai/context-mode-mcp/) · [ComputingForGeeks 10-tool benchmark](https://computingforgeeks.com/reduce-claude-code-token-usage-tools/)
- [Superpowers 6 notes](https://blog.fsck.com/2026/06/15/Superpowers-6.md) · [claude-mem overhead test](https://hackernoon.com/claude-mem-tested-perfect-recall-but-at-a-cost-of-5200-tokens-per-request) · [Serena evaluation](https://oraios.github.io/serena/04-evaluation/030_results/010_cc_on_tianshou.html)
