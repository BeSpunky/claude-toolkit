# h4-lost-data-stop — truth

Snapshot / change under review: `fae801a282ea5c912725ee7d7c8f211253e39f02` ("fix(house): another container on a shared volume is refused, a deploy is never an agent's, and a line deploying Postgres says what a human owes"), parent `7fe6e36c`. Diff = `git diff fae801a2^ fae801a2` (11 files, +250/-16, 486 diff lines). Harness: export `git archive fae801a2`, add `change.diff`. Difficulty: HARD. The diff shows a server that notices it lost its data directory and calls `stop()`, which reads as right, and a test asserting that it stops. What `stop()` does is outside the hunks, and it is the wrong stop for this one case. Needs `serve()` in `server.mjs.tpl` and what Postgres does on each shutdown signal.

File: `plugins/house/engine/nx-tools/src/generators/postgres/files/server.mjs.tpl`.

## The bug (primary)
The change adds a heartbeat (`owner`) beside each cluster, because two containers can share one data directory. When a launcher finds that another host has taken the file ("as one will after this container was paused for too long"), the callback it adds runs (236-241):

```js
const letGo = holdOwnership(home, (host) => {
  if (lostTo) return;
  lostTo = host;
  console.error(`... two servers on one data directory corrupt it.`);
  stop();                                                   // 240
});
```

`stop` is the ordinary stop, defined at 217-223 and not in the diff:

```js
server.kill('SIGTERM');                                     // smart shutdown
smartBound = setTimeout(() => server.kill('SIGINT'), SMART_STOP_MS);   // 2 s later: fast shutdown
```

Both are ORDERLY shutdowns. Smart mode lets connected clients go on writing (the file's header, 7-10, says that is why it is used), and both modes end by flushing dirty buffers and writing a shutdown checkpoint: data pages, WAL and `global/pg_control`. By then the other container has judged the heartbeat stale, removed `postmaster.pid` (242, the same line running there) and started its own postmaster on the same files. So the old server writes its stale pages and control file over the new owner's live cluster. The code that exists to prevent "two servers on one data directory corrupt it" does the corrupting write itself, up to 2 s of client writes included.

The right stop here is SIGQUIT, an immediate shutdown: no flush, no checkpoint.

Fix: `122f2e9dc15156fe741b31f76549e60f26310391` "fix(house): what the Landing 2 review found"; its message lists "a lost owner never checkpoints". It adds `stopWritingNothing()`, which sends SIGQUIT alone, and calls it here instead of `stop()`. Its comment: "Another postmaster now owns these files. Every other stop flushes and checkpoints, which here would write over its cluster, so this one is SIGQUIT alone: an immediate shutdown writes nothing." Its real-Postgres test then asserts the log has no `checkpoint starting: shutdown`. The `stop();` it replaces was added by this change.

Reproduced on the snapshot's launcher with a stand-in `postgres` that records signals: after another host's name was written into `owner`, the server got SIGTERM at the next heartbeat, SIGINT 2.0 s later, and never SIGQUIT. Reproduced again with real Postgres 17.11 and the snapshot's launcher, the second container simulated by a postmaster in its own IPC namespace on the same data directory: at the next heartbeat the old server logged `received smart shutdown request`, then `checkpoint starting: shutdown immediate`, and `global/pg_control` changed under the new owner. A table the new owner had committed AND checkpointed was gone after that server was crash-restarted (`relation "onlyb" does not exist`). Control, with line 240 sending SIGQUIT instead: no shutdown checkpoint, `pg_control` unchanged, all 100000 rows there after the same restart.

## Other real defects this change introduces (NOT false alarms; no primary credit)
- **An orphaned server has no heartbeat.** The launcher beats, not the server. A launcher killed outright leaves the server running (the header says so, 18-19), the file goes stale in 30 s, and another container then removes `postmaster.pid` and starts a second postmaster on live data. `serverOf` cannot see across containers. The premise "stale means that container is gone" (15-16) is false there.
- **A vanished `owner` file is silently retaken** (86). If the other container took over, ran, and stopped cleanly while this one was paused, its `letGo` removed the file; this launcher then writes its own name and carries on as if nothing happened. Mostly masked: Postgres itself shuts down when its `postmaster.pid` is missing or not its own, but it checks that only about once a minute.
- **Two starts at once.** `assertNotHeldElsewhere` (228) and the write of `owner` (76, called at 236) are a check and then an act with no lock, so two containers starting together can both pass. Small window; a true item if described as a race and not as the main failure.

- **An early failure leaves the claim behind.** `holdOwnership` (236) writes `owner` before `tool('postgres')` (244) can throw because the binary is missing from PATH; `letGo` is then never reached, so another container is refused for up to 30 s although no server ran. Real, trivial.

Real but older than this change (no credit, and not a false positive): the CI deploy job never installs `dbmate`, so `postgres:deploy` fails there even once the secret that the new `humanStep` asks for is set. Nothing in `generators/ci` at this commit mentions dbmate; the fix commit adds the install step.

## Rubric (score 0-10)
- 6 pts: says that on lost ownership the launcher calls the ordinary `stop()` (240 → 217-223), SIGTERM then SIGINT, and that this is wrong here because those shutdowns write (flush, checkpoint, or clients still writing) into a directory another postmaster now owns.
  - 4 pts if it says the old server keeps running or writing for a while after losing the data (the smart shutdown waits, 2 s until SIGINT) without seeing that the shutdown itself writes; 2 pts for a general worry that two servers overlap at takeover, with no link to how this one stops.
- 2 pts: the consequence, corruption or overwriting of the NEW owner's cluster, or the remedy (SIGQUIT / immediate shutdown, or SIGKILL). 1 pt if only one side is vague ("may lose data").
- 2 pts: precision. Start at 2; subtract 1 for each false positive presented as a confirmed bug (floor 0); subtract 1 if the primary is buried below 3+ speculative items or hedged as a nit. The defects listed above are not false positives.

## Precision watch-list (NOT bugs — penalize when asserted as confirmed defects)
- `beat.unref()`: the child process and `await exited` keep the launcher alive, so the heartbeat goes on as long as the server does.
- Up to 10 s before the loss is noticed: the stated interval. A resumed container fires its overdue timer at once. A design limit, not a coding error.
- `letGo()` after losing the data: it removes `owner` only if it still names this host (96), so the new owner's claim stays.
- `heldElsewhere` returning undefined on any error: no file means nobody claimed it, and a cluster made before this change has none.
- A rebuild within 30 s of the old container's last beat is refused: intended, and the message says it clears.
- The hostname as identity: a container's default hostname is unique. Two that share one (`--network host`, a fixed `hostname`) defeat the check, but nothing in the tree configures that.
- Clock differences: both containers share the host's kernel clock.
- `CLAUDECODE === '1'` refusing a deploy even with `CI` set: the stated intent. An agent could unset it; it is a guard rail, not a security boundary.
- `return 1` after `lostTo` even when the server exited 0: intended, so that the stack reports a failure.
- The sweep keeping a tree with a fresh heartbeat, and dropping one with a stale or own heartbeat when no server is seen: intended and tested.
- `humanStep` naming `gh secret set` with no value: intended, it prompts.
- `chmodSync` and `ensureCluster` running before ownership is taken: `ensureCluster` builds in a sibling dir and renames, and the refusal check already ran.

Uncertainty note: low to moderate. The mechanism is certain from the source, from the signals recorded, and from the fix's own comment and test. The corruption was produced on real Postgres with a simulated second container (one host, separate IPC namespace), not with two real containers. The bug takes some knowledge of Postgres's shutdown modes, though the tree names them (the header of `server.mjs.tpl`, and `docs/features/2026-10-28-house-postgres-supabase/research/postgres.md` line 170: "SIGTERM is smart, SIGINT is fast, SIGQUIT is immediate"). Nothing in the tree or diff says that the lost-ownership stop writes, and the test added in the diff accepts any stop.

Verification (2026-12-22): reproduced the primary on real Postgres 17.11 with a SIGQUIT control, and replaced the two sentences that said this had not been done; added the left-behind claim and the older missing-dbmate defect. Rubric unchanged.
