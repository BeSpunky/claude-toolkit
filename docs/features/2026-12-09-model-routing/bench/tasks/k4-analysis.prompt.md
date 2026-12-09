You are working in a snapshot of a software repository (no git history). It contains an "upgrade" engine for projects scaffolded by a toolkit. Before an upgrade writes anything, a probe works out where the project's installed toolkit payload (`@bespunky/nx-tools`) actually is, using two independent pieces of evidence, and then uses them in two different ways: one way to decide where migrations must start from, and another to decide whether the upgrade must be refused outright.

Write a design analysis (roughly 300-600 words) answering:

1. What are the two sources of evidence, and where in the repository are they read?
2. How does the probe combine the two to decide the migration starting point, and why is that the right rule? What concrete failure does the rule prevent, and why does that failure happen in the common case?
3. How does it combine them to decide on refusal, and why is it a different combination from (2)? What would go wrong if the same rule were used for both?
4. Why does the migration run pass an explicit starting version instead of letting the migration tool infer it, and what does that change about the order of the upgrade's steps? Why does the probe run before anything is written?
5. What does the probe do when only one source exists, or one is malformed, or HOUSE.md exists with no version stamp?

Ground every claim in the repository's own files and cite them (file path and line numbers or section). Distinguish what the code does from what the documentation says; if they disagree anywhere, say so.
