# Sanity review — R2 (items 3, 6a, 6b)

Mode: fix. Scope: `git diff development...HEAD` (development = 193d6673), HEAD 65246107, 45 files.

## Frame
R2 of Zanshin's house requests, into the `@bespunky/nx-tools` payload and `bespunky-house`. Item 3: a generated
`.devcontainer/house.mounts.json` lists every devcontainer.json mount, machine-local host folders marked. Item 6a: a generated
`.devcontainer/house.runs.json` lists what each generated shell script runs (a `.runs.json` beside each template). Item 6b:
opt-in pin `.bespunky/house.json` → `claudeCode.version` (exact x.y.z): post-create installs it, `DISABLE_AUTOUPDATER=1` +
`FORCE_AUTOUPDATE_PLUGINS=1`, HOUSE.md section, upgrade reports set/moved/removed (stamp `claude-code=`), a last `verdict`
phase fails naming the pin, a detect-only SessionStart hook (`plugins/house/hooks/check-claude-pin.mjs`) says newer / not
the pin / could not check. Decisions not to undo: opt-in only, no toolkit Claude Code version; total transparency ("No
surprises"); a rebuild alone does not move the pin (edit → upgrade → rebuild, said everywhere); manifest route for 6a; no
migration planned (to be checked).

## Lenses (budget 6: 4 reviewers + 2 verifiers)
- R-A correctness + security: shell templates, hook, manifests/compose, house-settings
- R-B architecture + reuse + clean code: manifests.ts/compose.ts seam, house-settings placement, hook vs engine
- R-C completeness + tests: migration question, sweep, CLAUDE.md/README/tips/persistence, test strength
- R-D UX/DX: every message the user meets (post-create, upgrade report, hook, HOUSE.md)
Not run: scalability (no data path), types (folded into R-B), visual (no UI).

## Status
- [x] reviewers dispatched
- [x] reviewers returned (R-A 10, R-B 10, R-C 7, R-D 9)

## Consolidated findings (deduped)
- C1 verdict names `house.sh upgrade`, which consumers cannot run (D1) [high]
- C2 verdict after "done": no "container usable", no lighter retry (D2)
- C3 hook/tip say "run the house upgrade", not the command (D3)
- C4 hook: a hand `claude update` gets the upgrade road, a rebuild suffices (D4)
- C5 hook compares PATH `claude`, every session on host: noise / wrong binary (D5, A3) [decision]
- C6 "could not check installed" gives no next step (D6)
- C7 house.json grammar: hook JSONC vs generator/verdict strict (D7, B2, C4, A5)
- C8 settlePinEnv is a pin-only provenance record beside houseAdded (B1) [decision]
- C9 path/regex copies with no cross-reference or drift test (B3)
- C10 machineLocal hand flag vs derived bind sources (B4); adopted ${localEnv} binds null (A9) [decision]
- C11 runs drift check: no pinned shape; `$HOME/.local/bin/claude` undeclared; `bash -s` parsed as script; one-way checks (C1, A8, B5)
- C12 house-doc decides "updater held" by regex over raw devcontainer.json (B6, C5)
- C13 README silent on R2; line ~624 claims the updater keeps Claude Code current (C2)
- C14 malformed pin refused only mid-upgrade, not in house-probe (C3, A6)
- C15 hook never exits: undici keeps loop ~10 s after abort on blackholed net (A1)
- C16 adopted chain `|| echo WARNING` swallows the verdict's exit 1 (A2) [decision]
- C17 `cut -d' ' -f1` version parse (A4)
- C18 verdict blames house.json when node is missing (C6, A5)
- C19 regex accepts leading zeros (A7)
- C20 no adopted+pinned post-create test (C7)
- C21 HOUSE.md doesn't mention the session check or a retry (D9)
- C22 house-doc "no agent layer" notice has no road out (D8)
- lows: B7 CLAUDE_CODE_PIN_ENV placement, B8 name-keyed branches, B9 casts, B10 throttle copy, A10 release note

## Verification (V1: C1 C3 C4 C5 C7 C11 C14 C15 C16 C17 C18 C19 · V2: C8 C9 C10 C12 C13 C20 C21 C22)
Stand: C1 C3 C4 C5 C7 C8 C9 C10(derivable; `null` matches the stated contract) C11 C12 C13 C14 C15 C16 C20 C21 C22.
Refuted: C17 (real `claude --version` prints `2.1.354 (Claude Code)`); C18 (node is in every house container; only C7's case
reaches "unreadable"); C19 (a leading-zero pin is a loud self-typo, nothing silent).
Lows checked by me: B7/B8/B9/B10 real but cosmetic, left (see report); A10 informational.

## Outcomes
- Fixed: C1 C2 C3 C4 C6 C7 C9 C11 (pinned + adopted-pinned shapes, `bash -s`, home-path programs; reads/two-way not done) C12
  C13 C14 C15 C16 (documented honestly; the route is a decision) C20 C21 C22. Side fix: agent runs claude-settings BEFORE
  devcontainer (the pinned pieces' pointer made a first run differ from the second).
- Needs decision: C5 (host / PATH claude noise), C8 (general env provenance vs pin-only record), C10 (derive machineLocal;
  adopted ${localEnv} binds), C16 route (a verdict that survives the chain feature).
- Not fixed, low: B5 remainder (reads unchecked, scripts/downloads one-way), B7 placement, B8 name-keyed branches, B9 casts,
  B10 throttle copy.
- Verification after fixes: test-layers 126/0, test-generators 501/0 (35 skipped), test-migrations 493/0, test-claude-pin-check 17/0, test-scaffold all passed (30 files), tips/descriptions/script-modes ok. tsc typecheck not runnable here (no @types/node).
