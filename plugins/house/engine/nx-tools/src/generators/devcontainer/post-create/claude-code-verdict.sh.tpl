# --- Did this container end up on the pinned Claude Code? (agent) ---
# Last on purpose: everything above has run. A mismatch FAILS this step, so it is seen rather than discovered later.
claude_have="$("$HOME/.local/bin/claude" --version 2>/dev/null | cut -d' ' -f1 || true)"
claude_failed=0
if [ "$claude_have" != "{{CLAUDE_CODE_VERSION}}" ]; then
  echo "[post-create] ERROR: Claude Code is NOT at the pinned version. .bespunky/house.json pins {{CLAUDE_CODE_VERSION}}; installed: ${claude_have:-none}."
  echo "[post-create]        THE PIN is why this step fails. Offline? Rebuild once online. If {{CLAUDE_CODE_VERSION}} cannot be installed,"
  echo "[post-create]        change claudeCode.version in .bespunky/house.json, run \`house.sh upgrade\`, then rebuild the container."
  claude_failed=1
fi
# The version above was written into this script by the last upgrade; say so if the file has moved on since.
claude_declared=""
if [ -f .bespunky/house.json ]; then
  claude_declared="$(node -p 'require("./.bespunky/house.json").claudeCode?.version ?? ""' 2>/dev/null || echo "something unreadable")"
fi
if [ "$claude_declared" != "{{CLAUDE_CODE_VERSION}}" ]; then
  echo "[post-create] ERROR: .bespunky/house.json now says ${claude_declared:-no pin}, but this script still installs {{CLAUDE_CODE_VERSION}}."
  echo "[post-create]        A rebuild alone does not move the pin: run \`house.sh upgrade\`, then rebuild the container."
  claude_failed=1
fi
if [ "$claude_failed" = 1 ]; then exit 1; fi
