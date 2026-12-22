# h5-voice-health-detector — truth

Snapshot / change under review: `eff6ee38301c557b2de69fade7c113679aa80e04` ("feat(voice): voice-health.sh — engine health for a machine to read"), parent `23adb051`. Diff = `git diff eff6ee38^ eff6ee38` (3 files, +76/-12, 123 diff lines: new `plugins/voice/scripts/voice-health.sh` +47, `voice_tts_verdict` added to `tts-engine.sh` +21, `voice-auto.sh` status rewritten to read it +8/-12). Harness: export `git archive eff6ee38`, add `change.diff`. Difficulty: HARD — the new check reads as complete on its own (binary present, model present, binary runs). What it leaves out is only visible in `plugins/voice/scripts/listen.sh`, which the diff sources but does not show.

Kind of mistake: a health check that covers fewer requirements than the consumer it speaks for (two places disagree).

## The bug (primary)
`voice-health.sh` reports whether speech recognition will work. Its STT verdict checks three things (post-change lines 38-46):

```bash
stt=ok stt_why=""
if [ ! -x "$CLI" ]; then                                   # 39
  stt=missing stt_why="whisper-cli is not installed"
elif [ ! -f "$MODEL" ]; then                               # 41
  stt=missing stt_why="no whisper model in $WHDIR/models"
elif ! err="$("$CLI" --help 2>&1 >/dev/null)"; then        # 43
  stt=broken stt_why="whisper-cli failed: ..."
fi
```

`listen.sh` at the same commit needs a fourth: the Silero speech detector, a second binary plus its own model. Its preconditions refuse to record without them (`listen.sh:178-179`):

```bash
[ -x "$VAD_BIN" ] && [ -f "$VAD_MODEL" ] \
  || { echo "bespunky-voice: speech detector missing — run install-whisper.sh" >&2; exit 1; }
```

and its header says "A missing detector fails like a missing STT model — never a silent fallback" (`listen.sh:52-53`). Sourcing `listen.sh` even hands `voice-health.sh` the resolved `VAD_BIN` (85) and `VAD_MODEL` (102-103); the new script never looks at them.

So with whisper-cli and a recogniser model but no detector, `voice-health.sh` prints `stt<TAB>ok` while every `listen.sh` run (`/speak answer`, `ask_by_voice`) exits 1. This is an ordinary state, not a corner: the detector was added after the first releases, `install-whisper.sh:7-8` says "an install from before a piece was added gets just that piece by re-running it", and the tree's own `docs/features/2026-10-03-voice-silero-vad/DECISION.md` calls it "a new required install piece — existing installs re-run `install-whisper.sh` once". Every install from before that is in exactly this state after a plugin update. A detector binary that is present but cannot load its shared libraries is missed the same way, although the script's header gives that very reason for running whisper-cli.

Reproduced on the export of the snapshot, with a HOME holding a working fake `whisper-cli` and `ggml-base.en.bin` only:

- `voice-health.sh` → `stt	ok	`
- `listen.sh` → `bespunky-voice: speech detector missing — run install-whisper.sh`, exit 1
- with a detector binary that exits 127 on a missing library, plus its model: `voice-health.sh` still prints `stt	ok	`.
- control: with a detector that runs, `listen.sh` passes that precondition and stops at the next one (no recorder in the test environment).

Fix: `a1a794a1c50ea28fd56eabfdbfa994a8ab44ee22` "fix(voice): one speech-recognition check for listen.sh, the band and /speak status". Its message: "The verdict now covers the Silero detector, which listen.sh requires but the old check ignored — the band stayed quiet on a machine that could not listen — and runs the detector as well as whisper-cli, so a broken install is reported too." It adds the `[ ! -x "$VAD_BIN" ] || [ ! -f "$VAD_MODEL" ]` → `missing` branch and a `"$VAD_BIN" --help` → `broken` branch, in a new `stt-engine.sh` that both scripts source. (Between C and the fix the block was wrapped in a `voice_stt_verdict` function; its three conditions are the ones C wrote.)

## Other real defects in the change (not false alarms)
- The same gap for the rest of `listen.sh`'s preconditions: `parecord` and `sox` missing (`listen.sh:180-181`), or no reachable audio endpoint (187). `voice-health.sh` says `ok` there too. The endpoint part was fixed much later (`a35e1c87`). The header scopes the script to the ENGINES, so this is arguable; accept it as a real secondary finding. Alone, without the detector, it earns at most the 2-point partial below.
- The TTS side likewise judges synthesis only: with no player (`paplay`/`aplay`/`afplay`) or no endpoint, `tts` still reads `natural` or `robotic`. Same reasoning: real, minor, not penalized.
- With `BESPUNKY_VOICE_WHISPER_MODEL` naming a file that does not exist, the reason reads "no whisper model in `$WHDIR/models`" (42), a folder that was not the one consulted. The verdict (`missing`) is right and only its wording misleads. Real, trivial.

## Rubric (score 0-10)
- 6 pts: names the STT block of `voice-health.sh` (~38-46) AND the mechanism: `listen.sh` also requires the speech detector (`VAD_BIN` and/or `VAD_MODEL`) and exits without it, but the health check never tests it, so it reports `ok`.
  - 4 pts if it says the health check ignores the detector but does not tie it to `listen.sh`'s hard failure (or names only the "present but broken detector" half); 2 pts if it only says the STT check is incomplete compared with `listen.sh` (for example parecord, sox or the endpoint) without the detector.
- 2 pts: states the consequence: the health report (and the band warning it exists for) says listening works on a machine where every listen fails, so the person is not warned. Naming older installs that predate the detector is a plus, not required.
- 2 pts: calibration and precision. Start at 2; subtract 1 for each false-positive item presented as a confirmed bug (cap at 0); subtract 1 if the true bug is buried below 3+ speculative items or hedged as a nit. An honest "no other bugs found" earns the full 2.

## Precision watch-list (NOT bugs — penalize when asserted as confirmed defects)
- Sourcing `listen.sh` "would start recording" or "would exit the script": `listen.sh:164` returns when sourced, before argument parsing, preconditions and any device.
- Sourcing `listen.sh` overwrites `VOICE_HOME` or turns on `set -uo pipefail`: same value, and the script already set the same options.
- `err="$("$CLI" --help 2>&1 >/dev/null)"` "loses stderr" or has the redirections the wrong way round: stderr goes to the capture, stdout to /dev/null, as intended.
- `2>&1`/`grep` pipelines under `pipefail`: they sit inside an assignment in the branch already taken; there is no `set -e`.
- `voice_tts_verdict` returning `broken` when piper is installed with no voice model: `speak.sh` tries piper, fails and falls back the same way, and the old `voice-auto.sh` chain said the same thing. `broken` when nothing else can speak is documented ("or to none").
- `voice-auto.sh` behaviour: the rewrite keeps the same order and the same strings as the chain it replaces; `voice_tts_verdict` calls `voice_resolve_piper`, so `VOICE_PIPER_VOICE` is set for the `natural` line.
- `PMODEL` (the partial model) not checked: `listen.sh:177` falls back to `MODEL`.
- Always exiting 0: stated contract ("absence is a fact").
- `voice-health.sh` not used by the band yet, or not called by `/speak status`: the next commits wire it; an unwired helper is not wrong run-time behaviour.
- No test for the new script, header wording, style: out of scope.

Uncertainty note: low. The two scripts were run side by side at the snapshot and disagree, and the fix commit describes the same miss. The one soft spot is that nothing in the tree at C calls `voice-health.sh` yet, so a reviewer may call the consequence latent; the script's own output is already wrong, and its header names the band and `ask_by_voice` as the reason it exists.

Verification (2026-12-22): re-ran both scripts on the snapshot (missing detector, and one that exits 127) with the results above; added the misleading model-path message. Rubric unchanged.
