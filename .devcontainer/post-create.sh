#!/usr/bin/env bash
# Runs once when the container is created. Login data lives in volumes, so only add what is missing.
set -u

MCP_CONFIG=/home/node/.config/playwright-mcp.json

# Claude Code: user-scoped MCP server (stored in the umbrina-claude volume). Re-registered on every
# create so a change here replaces what an older image left in the volume.
claude mcp remove --scope user playwright >/dev/null 2>&1 || true
claude mcp add --scope user playwright -- playwright-mcp --config "$MCP_CONFIG"

# Codex: same server in $CODEX_HOME/config.toml (stored in the umbrina-codex volume).
CODEX_CFG="${CODEX_HOME:-$HOME/.codex}/config.toml"
touch "$CODEX_CFG"
# Drop an existing [mcp_servers.playwright] table (up to the next table), then append the current one.
awk '/^\[/{skip = ($0 == "[mcp_servers.playwright]")} !skip' "$CODEX_CFG" > "$CODEX_CFG.tmp" && mv "$CODEX_CFG.tmp" "$CODEX_CFG"
cat >> "$CODEX_CFG" <<TOML
[mcp_servers.playwright]
command = "playwright-mcp"
args = ["--config", "$MCP_CONFIG"]
TOML

# GitHub over SSH with the personal key only.
if ssh -T git@github.com 2>&1 | grep -q 'successfully authenticated'; then
  echo 'GitHub SSH OK (personal key)'
else
  echo 'WARNING: GitHub SSH check failed'
fi

# GitHub CLI: the login is kept in the umbrina-gh volume.
if ! gh auth status >/dev/null 2>&1; then
  echo 'GitHub CLI not logged in: run "gh auth login" once inside the container'
fi
