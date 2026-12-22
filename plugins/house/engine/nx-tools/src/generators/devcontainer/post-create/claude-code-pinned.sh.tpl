# --- Claude Code, PINNED at {{CLAUDE_CODE_VERSION}} by this project (agent) ---
# `.bespunky/house.json` → claudeCode.version. Its own updater is off (DISABLE_AUTOUPDATER, devcontainer.json), so this
# step decides the version: exactly the pin, installed natively (~/.local/bin, persisted), reinstalled when the copy
# there is another one. Whether it worked is judged at the END of this script, so a failure costs no other step.
claude_installed() { "$HOME/.local/bin/claude" --version 2>/dev/null | cut -d' ' -f1; }
claude_have="$(claude_installed || true)"
if [ "$claude_have" = "{{CLAUDE_CODE_VERSION}}" ]; then
  echo "[post-create] Claude Code {{CLAUDE_CODE_VERSION}} already installed — the version .bespunky/house.json pins"
else
  echo "[post-create] Claude Code: installing {{CLAUDE_CODE_VERSION}}, the version .bespunky/house.json pins (installed now: ${claude_have:-none})"
  curl -fsSL https://claude.ai/install.sh | bash -s {{CLAUDE_CODE_VERSION}} \
    || echo "[post-create] ERROR: installing the pinned Claude Code {{CLAUDE_CODE_VERSION}} failed (see above) — details at the end."
fi
export PATH="$HOME/.local/bin:$PATH"
