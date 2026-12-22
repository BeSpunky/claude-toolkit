---
effort: model-routing-5-6
status: concluded
concluded: 2026-12-22
summary: The agent routing now describes Opus 5.6 and Sonnet 5.6; re-measured on both, no kind of task changes model tier or effort, and moving reviews to Sonnet waits for a harder test
tags: [model-routing, effort, benchmark, visual-bench, opus-5-6, sonnet-5-6]
---

The user: "2 new models came in." Offered a code round and a mock round: "Run both". On the mocks: "New versus old." On the drafted update: "Approve and land".

What was measured:
- **Code** (`bench/RESULTS-code.md`): 96 runs. Sonnet 5.6 averages 0.90 at medium, against 0.92 for Opus 5.6 and 0.78 for Sonnet 5.5. High never beat medium; low saved 7–13%.
- **Mocks** (`bench/RESULTS-mocks.md`): 21 blind pairs. The user preferred Opus 5.6 14 to 6, with one tie.

Decided:
- Tiers and efforts stay. The aliases already launch 5.6, so the update is to the mapping, the evidence and the list of known models.
- Each round keeps the routed cell's mocks (`bench/incumbent-opus-5-6/`), because a new version takes the alias over and the old model can't be launched again.

Not done, on purpose:
- **Lens reviews stay on Opus.** Sonnet matched it on one hard bug, and nothing downstream catches a missed bug. It is the skill's first open question.
- **Low effort is not used.** The saving is small, and Sonnet at low played one bug down.

Seen on the way: the routing guard's first live refusal. It stopped a launch that relied on an agent definition's own model.
