#!/usr/bin/env bash
# Start (building if needed) the devcontainer and open a shell in it.
# Usage: .devcontainer/dev.sh            -> shell
#        .devcontainer/dev.sh claude     -> run a command instead
#        .devcontainer/dev.sh --rebuild  -> rebuild the image first
set -euo pipefail
cd "$(dirname "$0")/.."

# The devcontainer CLI needs Node 20+; npx fetches a Node 22 for it when the host's is older.
dc() { npx -y -p node@22 -p @devcontainers/cli devcontainer "$@"; }

# Snap Docker can't read /tmp or hidden folders in $HOME, where the CLI writes its generated Dockerfile.
# One folder per run, so a second terminal exiting doesn't delete the folder another run is using.
export TMPDIR="$(mktemp -d "$HOME/devcontainer-tmp.XXXXXX")"
trap 'rm -rf "$TMPDIR"' EXIT

up_args=(--workspace-folder .)
if [[ "${1:-}" == "--rebuild" ]]; then up_args+=(--remove-existing-container --build-no-cache); shift; fi

dc up "${up_args[@]}" >/dev/null
dc exec --workspace-folder . "${@:-bash}"
