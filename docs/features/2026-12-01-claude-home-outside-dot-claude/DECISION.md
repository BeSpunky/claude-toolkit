---
effort: claude-home-outside-dot-claude
status: concluded
concluded: 2026-12-01
summary: The house dev container's Claude home moved from .claude/data to a self-ignoring .devcontainer/.claude-home, so the desktop app's worktree copies of .claude/ no longer duplicate it; the host probe carries the old folder on the next open, a 0.57.0 rung retires the old mount. nx-tools 0.57.0, bespunky-house 0.55.0.
tags: [house, devcontainer, claude-home, worktrees, host-probe, migration, agent-layer]
---

# The dev container's Claude home leaves `.claude/`

## Why (observed in zanshin, 2026-12-01, relayed by its coordinator session)

- The generated `devcontainer.json` bind-mounts `${localWorkspaceFolder}/.claude/data` as the container's Claude home
  (`target=/home/node/.claude`); `host-probe.sh` creates it when missing.
- The Claude Code desktop app copies a project's gitignored `.claude/` contents into every worktree it creates. So every
  worktree got a full copy of `.claude/data`: 4.7 GB, 4.2 GB of it `projects/` transcripts plus a whisper model.
- Nothing ever wrote to those copies (the shared container mounts only the main checkout's). About 66 GB of dead copies
  on one laptop, deleted by hand.

Shy: **"Yes, fix it"** (relayed by the coordinator).

The desktop app's copy is not documented (code.claude.com/docs/en/desktop.md lists no copied files; worktrees.md says a
fresh worktree checks out tracked files only and documents `.worktreeinclude` as the way to copy gitignored ones). It is
an observed fact: zanshin has no `.worktreeinclude`, and the copies were there. Nothing documented copies `.devcontainer/`.

## Where the home goes: `.devcontainer/.claude-home/`, a gitignored host folder

| Candidate | Rebuild | Fresh clone | Host probe | Verdict |
| --- | --- | --- | --- | --- |
| named volume `<folder>-claude` | survives | volume made on first create | nothing to do | rejected — see below |
| `.devcontainer/.claude-home/` bind | survives (host folder) | probe creates it | creates it, as it did `.claude/data` | **chosen** |

- **Not a volume, because Shy already chose a host folder for this home** (2026-10-06, `persist-auth`): offered folding
  Claude into the `~/.config` volume, the answer was **"B"** — keep a plain host folder, which survives a Docker volume
  prune. Nothing here changes that reason. A volume would also be unreachable for the move below: the host cannot write
  into a volume without Docker, and moving 4.7 GB into one from inside the container is a copy, not a rename.
- **`.devcontainer/` is where the concept belongs.** `.claude/` is the project's Claude Code *configuration* (settings,
  skills, agents), and the desktop app treats it as such. The container's Claude home is the *dev container's runtime
  state*. `.devcontainer/.host/` (the probe's audio link) is the precedent for gitignored machine-local state there.
- **It is in the image's build context, and that costs nothing.** `house.Dockerfile` builds with `context: "."` (the
  `.devcontainer/` folder). Measured on this host (Docker 29.10, BuildKit): a 300 MB folder beside the Dockerfile,
  `COPY` naming one small file → `transferring context: 39B`. BuildKit sends only what `COPY` names.
- **It is excluded from the rebuild detector's inputs by name** (`container-inputs.ts`), not only by `.gitignore`: it is
  state the container writes, never a file it is built from, and reading 4.7 GB of transcripts to compare them would be
  the failure if a project ever stopped ignoring it.

## Who moves the data: the host probe — not a ladder migration (a departure from the brief)

The brief asked for a migration that moves `.claude/data` on `house.sh upgrade`. That cannot reach the data:

1. **The upgrade runs in a fresh worktree** (`/bespunky-house:upgrade` step 3: `git worktree add .claude/worktrees/<slug>`).
   `git worktree add` checks out tracked files only, so that tree has no `.claude/data`: the rung would find nothing, the
   branch would land, and the next rebuild would mount an empty home (logged out, no plugins, transcripts out of view).
2. **The state is per checkout and per machine; the ladder is per repository.** The migration runs once, in one tree,
   and the stamp it leaves is committed. Every other clone (another laptop, a teammate) pulls the new config and never
   runs a rung.
3. **Reaching into the main checkout from the upgrade's tree** would move the data before that checkout's config names
   the new place: a rebuild there before landing makes an empty `.claude/data`, and an abandoned upgrade strands the data.

The one step that runs **in the checkout the container mounts, on each machine, right before a container is created from
the new config** is the host probe (`initializeCommand`). Its job already is "make every bind source this devcontainer
declares valid on this machine". So:

- A mount declares where its bind source used to live: **`movedFrom`** on the layer descriptor's mount (the agent
  layer's home: `movedFrom: ['.claude/data']`). The generator renders the probe from the composed mounts, as it already
  does for the sources it creates; the template names no path.
- The probe's new first step **carries** a former source to the current one: a non-empty former folder is renamed into
  place when the current one is absent or empty; an empty former folder (what an older probe left) is removed; both
  non-empty → both left, said on every open. A link is left alone (moving a relative link would retarget it) — and,
  since the sanity review, so is a former place reached through a linked parent; state behind either is treated like a
  failed carry (below), never as nothing to carry.
- **A carry that fails never becomes an empty home**: the probe then does not create the current source, so Docker
  refuses to start with the source named, under the probe's own line saying what to move by hand. A container that
  starts logged out and silently forks Claude's state is worse than one that does not start.
- The carry is one-way and reads nothing: the container never mounts the old path again, so it is not a fallback reader.

What still needs a **migration** is the committed shape: `devcontainer.json`'s old mount. The devcontainer merge only adds
members, and it takes two string mounts on one target for the same mount (`sameMember`), so without a rung the old mount
would stay, the new one would never be added, and the probe would move the folder out from under the mount that is still
declared. (This paragraph first said the two would sit side by side and Docker would refuse the duplicate; the sanity
review found the merge dedups by target — the duplicate is what Docker says when both are given to it directly, below.)
Rung `0.57.0/retire-claude-data-mount` removes every `.claude/data` mount at a home's `.claude`, in any spelling (owned
or adopted, whoever wrote it: it is superseded, nothing can depend on it). A project's own `~/.claude` mount with another
source stays the home, as it did before; only an object-form one is reported, because the merge adds the house's string
beside it. And the generator never renders a carry for a former place the written devcontainer.json still mounts: it
reports it instead, so the probe cannot leave a declared mount without its source.

### Measured before choosing (a throwaway busybox container on this host)

- Renaming the bind source of a running container's mount, from inside it: the mount follows the folder; writes land in
  the new place.
- Then restarting that container without recreating it: `bind source path does not exist: …/.claude/data`. Docker
  re-resolves the source path on start.

So after the upgrade lands, the next open must be a **rebuild**: a plain reopen of the old container runs the new probe
(initializeCommand runs on every start), which carries the folder, and the old container's mount then has no source. The
upgrade's notes say so; recovering is the rebuild itself.

## What stays

- `.claude/data/` stays in every existing project's `.gitignore`: a clone whose container has not been opened since
  still holds the old folder until its next open. New projects never get the line (the gitignore generator only adds).

## Observed on real Docker (this host, Docker 29.10, throwaway busybox containers)

- The rendered probe on a checkout holding `.claude/data` (credentials, a transcript) and `.claude/settings.json`: first
  open says `moved .claude/data to .devcontainer/.claude-home`; a second open says nothing and changes nothing;
  `.claude/settings.json` is untouched. A container with the new mount string reads the state and writes into it.
- The old and the new mount together: `Duplicate mount point: /home/node/.claude`. (Corrected by the review: the merge
  never writes both — it keeps the old one — so the rung's real job is the paragraph above.)
- This repo has the same leak: this session's own worktree (made by the desktop app) carries a 1.3 GB copy of
  `.claude/data`, and an older worktree 269 MB.

## After the sanity review (ledger: `reviews/2026-12-01-sanity-review.md`)

Its fixes are in `57dcfcc4`. Of what it handed back for a decision:

1. **Taken: the home is SELF-IGNORING.** After the move, a commit that predates 0.57 has no `.gitignore` rule for
   `.devcontainer/.claude-home/` (every commit ever ignored `.claude/data/`). On such a commit — a branch cut before,
   a bisect — `git add -A` would stage logins and transcripts, and `git clean -fd` or `git stash -u` would take the home
   from under a running container. That hazard is the move's own (a break by omission), so it ships with it: the probe
   writes a `.gitignore` of `*` into each real-folder bind source that has none. Checked with a real `git status` on a
   checkout whose `.gitignore` has no rule for it.
2. **A desktop-app worktree opened as a container of its own starts with an empty home.** Before, it mounted its own dead
   copy, so it looked logged in with state that forked from the main home at copy time. The house's model is one
   container per checkout with worktrees served inside it, so nothing is offered for this; it is said here.
3. **No `.dockerignore`.** The house's own image builds with BuildKit, which sends only what `COPY` names (measured).
   The legacy builder (off by default since Docker 23) and a remote Podman would send the home as build context; the
   house supports neither, so no ignore file is written. Revisit if either is ever supported.
4. **`movedFrom` has no end date.** It costs one line in the probe, and no one can know when the last clone has opened
   its container. It stays until a release decides otherwise.
5. **After the upgrade the new mount sits last, without its comment** (the merge appends a member as bare text; same as
   0.49.0). Accepted.
6. **The shared comment-removal helper takes a project's comment directly above the house's mount.** Pre-existing;
   in this repo that comment explains the removed mount, so taking it is right. Left as is.

## Dogfood: this repo, upgraded from the working tree (`house.sh upgrade --yes --local .`, at 48f9ba63)

`--yes` because no terminal was attached; this repo's CLAUDE.md requires this run for every payload release. Its result
is NOT committed: it pins `@bespunky/nx-tools` 0.57.0, which npm does not have until the publish, so this repo's own
self-upgrade is a separate effort after it (as with 0.56.1).

- The ladder ran one rung, `retire-claude-data-mount`: the `.claude/data` mount left `devcontainer.json` (this repo's is
  adopted), the generator added `.devcontainer/.claude-home` at `/home/node/.claude`, the marker recorded it as the
  house's. `.gitignore` gained the rule (it would NOT have without the review's fix: this repo's own comment named the
  path). `HOUSE.md` says where the home is.
- `UPGRADE_NEXT: rebuild-container`, and `UPGRADE_ATTENTION` printed the rung's rebuild note in the summary.
- Left for the self-upgrade effort: this repo's own comment above `"mounts"` still describes `.claude/data` and the
  `.gitkeep` (the rung takes only comments directly above the mount it removes).
- The generated probe, run on this worktree's real dead copy (1.3 GB): moved in 25 ms; a second open said nothing;
  `git status` saw nothing, even with the root `.gitignore` removed (the home ignores itself); a container mounting the
  new home reads its 18 entries.

## Dogfood: consumers (`tools/dogfood-consumer/run.mjs`)

- `--only=consumer,new` (released = `development`): every `new` preset passed with 0.57.0 — agent, node, angular,
  angular + firebase, and the postgres and supabase `new` roads up to their real boots, which skip on this host (Ubuntu
  "resolute"; the closures cover Debian). 92 passed, 6 skipped. The one failure was the RELEASED side: `development`
  pins nx-tools 0.56.2, which npm does not have (it is bumped on `development` and has not reached `main`, which is
  what publishes).
- So the upgrade road ran against what consumers really have, `--released=main` (0.56.1). The `customised-shared-files`
  seed refuses that baseline (it expects 0.55's tab label, with `'#ffffff'`); dropped for this one run only, not
  committed. Then: the released Firebase + Angular consumer upgraded with 0.57.0 ran exactly one rung (this one),
  `UPGRADE_NEXT: rebuild-container`, the rebuild note first under `UPGRADE_ATTENTION`, every other seed survived, the
  second upgrade was a no-op, and build, lint and test passed. One check failed, independent of this change:
  `brand-lib` expects the library tagged `platform:web`, but the released 0.56.1 consumer's `nx sync` ran no sync
  generator, and the 0.50.0 rung that would classify it is outside a 0.56.1 → 0.57.0 ladder.
- Both seed findings are the dogfood tool's against a ≥ 0.56 baseline, not this effort's: a follow-up.

## Not observed

- A real VS Code "Rebuild Container" of a house project on the new config. The probe and the mount were each run for
  real (above), and zanshin's container is in use, so its rebuild is Shy's to time.

## Landed

Shy, at the merge gate: **"Land it"**. Merged into `development` on 2026-12-01. Not yet published: npm gets 0.57.0 when
`development` is promoted to `main`. This repo's own self-upgrade to 0.57.0 (and its stale comment above `"mounts"`)
follows that publish.
