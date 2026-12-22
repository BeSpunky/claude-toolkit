---
effort: docker-new-fallback
status: concluded
concluded: 2026-12-22
summary: Creating a Node project through the Docker fallback works again; each container run gets a private home of its own, which Nx 24 requires
tags: [house, docker, fallback, nx-24, ci]
---

The user, on hearing the check was red: "Yes, fix it".

**Cause.** `create-nx-workspace` 24 installs only into a directory that belongs to its user, where no parent is writable by anyone else, and never under `/tmp` (`temp-install-directory.js` in the package). The fallback ran with `HOME=/tmp`. So `new --docker` on a Node project has died with "Failed to create workspace" since the Nx pin landed on 2026-12-01 (`runner-image-e2e.yml`: last green 2026-11-09, red on every run from f2d877f3's day on).

**Fix.** `container_run_program` makes a private directory on the host for each run, mounts it as the container's home (`/home/house`) and removes it afterwards. It belongs to whoever the container runs as, on rootful and rootless engines alike.

**Roads not taken**
- `NX_ALLOW_INSECURE_DIRECTORIES=true`: switches the check off instead of meeting it, and the next tool with the same rule would fail again.
- A tmpfs home: the package caches of an Angular workspace would sit in memory, on machines that may have little.
- `/home/node`: belongs to the image's uid 1000 and is not writable by any other (a GitHub runner is 1001, a Mac 501).

**Verified on a real engine.** GitHub run 51058115441 on this branch, uid 1001, `typescript-node:24`: `new --docker --preset=angular` ends in `NEW_OK`, with everything owned by the invoking user. The registry road only runs on `main`, so it is confirmed after the promotion.

**Kept from happening quietly again.** `check.sh` now asks the real image whether the home is private, by Nx's own rule, so a change there names the cause instead of "Failed to create workspace".
