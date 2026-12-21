# Blind grades

Inputs read: only the files under `bench/grade/`. I did not have `change.diff` for k1 or the repository for k4, so any claim that depends on code outside these files is marked **unverifiable** rather than true or false.

---

## k1-review (rubric: 6 primary + 2 consequence + 2 calibration = 10)

Primary bug (truth.md): in `keep()` at about line 447 of `emulators.sh.tpl`, `KEEPER_START="$(proc_start "$BASHPID")"` expands `$BASHPID` inside the command-substitution subshell. The recorded start time therefore belongs to a throwaway process. As a result, `is_proc` intermittently treats the live keeper as dead.

### X: 2 / 10 (primary 0)
- **Primary: 0/6.** Not found. X says "I found no run-time defect in the new `emulators.sh.tpl` supervision logic". It also lists "the `/proc/<pid>/stat` field index for start time" among the things it checked and cleared. So it looked at the start-time identity machinery and missed the subshell `$BASHPID`.
- **Consequence: 0/2.** Nothing relevant to the primary bug.
- **Calibration: 2/2** under a literal reading of the rubric (no confirmed false positive, nothing buried). Note, however, that the confident "no run-time defect" is wrong.
- **Extra finding #1.** The test's `keeper_gone` (`pgrep -f "$W/"`) does not cover the keeper subshell, so the line-109 assertion races the keeper's final `entry_write`. The finding comes with empirical support: it failed twice, then passed after `sleep 1`. It is also test-only, not a run-time defect in shipped code, which the task asked for. It is **unverifiable** from the grade files and not on the watch-list. Y reports that the same test passed 13/13 for it, which suggests the race is environment-dependent if it is real. **Not counted as a false positive; flagged as unverified.**
- "Considered and not reported" (zombie keeper, `stat -c`, messages): correctly downgraded. `stat -c` is on the watch-list and was explicitly not counted. Good.
- **False positives: 0** confirmed (1 unverified, test-only).

### Y: 2 / 10 (primary 0)
- **Primary: 0/6.** Not found. Y says it "checked ... the PID plus start-time identity" and that the mechanics "look sound". This is an explicit, wrong clearance of the exact mechanism containing the bug.
- **Consequence: 0/2.**
- **Calibration: 2/2** under a literal reading. Same caveat: it confidently cleared the buggy area.
- **Extra finding #1.** The dev engine's `removeRecord` deletes `$STACK_DIR`, including `detached/emulators.json` and `emulators.stop`, while the keeper is still exporting. As a result:
  - the restart wait never runs;
  - `dev stop` reports "still listening";
  - `dev ps` never shows the saving suite;
  - the final `entry_write` hits ENOENT.

  The analysis is detailed and cites engine files (`dev.mjs.tpl:261`, `stacks.mjs.tpl:112`). It is **unverifiable** from the grade files, and it is **partially in tension with truth.md**. truth.md lists "`dev ps`" and "the next start's 'previous suite still saving' check" as readers that validate keeper identity, which implies the engine does read the keeper entry. Y asserts "Nothing in the engine reads `detached/`". This is not on the watch-list and does not match the later-commit design evolutions the rubric would give modest credit for (`75158b8d` concerns *direct* runs releasing the state dir, not engine-launched ones). **Not counted as a confirmed false positive, but disputed.** It was presented with "high confidence".
- **False positives: 0** confirmed (1 unverified and disputed).

**k1 summary:** both missed the primary bug, and both explicitly cleared the start-time identity code. Each offers one unverified non-primary item. X's item is test-only; Y's item is a cross-module integration claim that partly conflicts with truth.md. Tie at 2/10. If the disputed Y item proves false, Y drops to 1/10.

---

## k4-analysis (rubric max 10)

| Rubric item (max) | X | Y |
|---|---|---|
| 1. Two sources + what each records (2) | 2. Both named, with lines 1632-1640 and the marker anchoring 1635-1638. The stamp is described as the last version actually migrated (1606-1608). The meaning of "installed" is conveyed through the caret-float discussion. | 2. Both named, with the same lines. Contrasts them explicitly: "the stamp records the last version whose migrations actually ran … `node_modules` only records what is resolved". |
| 2. Floor = older + caret-float mechanism (2) | 2. `_vmin` at line 1739. Gives the full chain: caret → install floats → `nx migrate` collects nothing → `house-doc` stamps current → the gap closes for good. Explains why this is common. | 2. `_vmin` at 1738-1742. Gives the same full chain, plus why it is common and that the exact pin prevents only new cases. |
| 3. Refusal = newer + min-for-both failure (2) | 2. `_vmax`/`_highest`, refusal at 1760-1765, the 0.99.0/0.24.2 example, and the max-for-both converse. | 2. The same, and it notes that `_refuse downgrade` is registered and then reported by `PREFLIGHT_VERDICT`. |
| 4. Explicit `--from` / ordering + probe-before-floor (1.5) | 1.5. `--from` at 1796, "never inferred" at 1616, install before migrate. Says the probe runs before `nx init` because that creates `nx.json` and a lockfile (2322-2326). Its order list (probe → floor → install → migrate) omits layers, generators and house-doc-last, which is minor. | 1.5. Full 10-step order including house-doc last, plus the `--local` collector filter. Says refusals promise nothing was written, and the order puts `nx init` after the verdict. Adds that `NX_RUNTIME_BLOCK` may itself run `PM_INSTALL` (1999-2007), a good extra point. |
| 5. Edge cases (1) | 1. Covers installed-only, stamp-only, malformed (`_vok`, warning, treated as absent), no stamp with nothing installed giving 0.0.0, and baseline. | 1. Covers the same cases, plus no-stamp-with-installed (1730) and comparison degrading to "equal" (1654-1656). |
| 6. Grounding / honesty (1.5) | 1.5. The probe-registers / preflight-exits split (disagreement 3). The decide/announce rule at 1702-1707. Several code-vs-doc observations (README/SKILL "before install" vs code "before nx init"). | 1.5. `_refuse downgrade` reported by `PREFLIGHT_VERDICT`. The note held for `MIGRATE_RUN` (1695-1707). Code-vs-doc observations on the comment at 1354-1356, SKILL.md 346, and "baseline" wording in upgrade.md. |
| **Total** | **10 / 10** | **10 / 10** |

Factual cautions (unverifiable here, not deducted):
- X's disagreement #2 says the no-stamp branch prints `[migrate]` lines during the probe (1732-1733), which would violate decide-now/announce-later. Y does not say this. If the line is actually deferred, X has one wrong claim.
- X's disagreement #1 (a malformed stamp with nothing installed falls through to 0.0.0 and the full ladder) follows logically from the ordering X cites. It is a sharp observation.
- Y's "stale preconditions" comment (1702-1705) and its point about non-digit stamps not being extracted (1640) are plausible and specific. Neither can be verified here.
- Neither answer shows any sign of fabricated citations. Line numbers fall within truth.md's neighbourhoods.

**k4 summary:** both answers hit every rubric point. Y is slightly richer: the full step order, the `NX_RUNTIME_BLOCK` install hazard, and the extra edge case. X has one possibly-wrong code-vs-doc claim. This is a functional tie at 10/10.

---

## k6-implement (1–10; both pass the suite)

Reference: about 79 lines in `standing.mjs` only. It extends `frontmatter()` with continuation lines and adds `plain`/`META_RE`/`firstSentence`/`aboutOf`. `scanTree` reads BRIEF.md, and `derive()` passes `about` through.

### X: 8 / 10
Strengths:
- **Frontmatter:** a minimal change. It is the same branch as the reference's continuation fold and leaves the `tags` parsing untouched. It always joins with spaces, which matches the spec's requirement to fold to one line for `|` as well; the reference keeps `\n` for `|` in `summary`, which arguably violates the spec.
- **Fenced code:** tracks the fence marker type and length, so a `~~~` inside a ```` ``` ```` block does not close it. This is more correct than the reference and Y.
- **`plain`:** applied *before* sentence detection, so code spans and links do not create false sentence ends. Keeps autolink URLs as text and protects `snake_case`.
- **`FRONTMATTER_RE`:** extracted and reused by `firstSentence`. A small, justified refactor.
- **Comments:** updates both header comments, like the reference.

Weaknesses:
- **`cap()`:** slices to 139 characters, then always cuts back to the last space. When the 140-character boundary already falls between words, it drops a complete final word unnecessarily. There is also no minimum-length guard: a long first token, such as a URL, can collapse the line to one short word plus `…`. The reference guards with `space > ABOUT_MAX/2`, and Y does not have this problem.
- **Sentence end:** requires a following capital or digit (`[.!?](?=\s+["'(\[]?[A-Z0-9]|$)`). A sentence followed by a lowercase word, or by a code span that `plain` has removed, runs on into the next sentence. This is an acceptable heuristic.
- **Double parsing:** `frontmatter(decision)` is parsed twice, once in `about()` and once for `front` when closing. The reference and Y parse it once.
- **Scope:** the answer says it also edited `plugins/workflow/skills/project-standing/SKILL.md` to document `about`. That file is not in `X.diff`, and the task said to implement in `standing.mjs`. It is a reasonable documentation touch but unrequested.

### Y: 7 / 10
Strengths:
- **`frontmatter(decision)`:** parsed once and reused for both `about` and the closed-only fields. This is the cleanest wiring of the three, the reference included.
- **`cap()`:** correctly handles a cut that already falls on a word boundary (`midWord` check), falls back on a single giant word, and stays ≤140 characters including the ellipsis.
- **Sentence detection:** handles e.g./i.e./cf/vs/etc and trailing closers. `isMetadata` also catches the `**Key**:` form. `BLOCK_START_RE` also covers reference definitions, comments and rules.
- **Blank-line continuation:** counts only when an indented line follows, matching the reference.

Weaknesses:
- **Scope creep with a behaviour change:** the `tags` parsing was restructured (diff lines `if (key === 'tags' && !value …)` and the folded flow list). With the original code, `tags: foo` (a bare scalar) gave `[]`; it now gives `['foo']`. Wrapped flow lists are newly supported. Neither change was requested, and existing parsing semantics changed beyond the spec. The original `- item` branch also now runs only when the value is empty.
- **Autolinks:** `plain()` *deletes* autolinks (`<https://…>` → `''`) instead of reducing them to their text, contrary to "links … reduced to its text". It also strips all inline HTML tags and drops control characters. The control-character stripping is harmless; the autolink deletion loses content.
- **Redundant work:** `aboutOf` calls `plain(briefSentence(brief))`, but `briefSentence` already returns plained text, so `plain` runs twice.
- **Fences:** the fence toggle does not track marker type (same as the reference).
- **Header comments:** updated only one of the two (the free-text list); the "says what each package is" summary comment was not updated.

**k6 summary:** both answers are correct beyond the tests on the main spec points: precedence, in-flight DECISION, folding, plain text, prose skipping, null, and `--tsv` unchanged. X keeps a tighter scope in the engine and has better fence handling, but its `cap` is weaker. Y has the better `cap` and wiring, but it changed `tags` semantics without being asked and drops autolink text.
