FROM node:22-bookworm-slim

# Small toolset: git + ssh to talk to GitHub, ripgrep for the agents, python3 to serve the static site.
RUN apt-get update \
 && apt-get install -y --no-install-recommends \
      git openssh-client ca-certificates curl ripgrep less procps python3 \
 && rm -rf /var/lib/apt/lists/*

# GitHub CLI from GitHub's own apt repository (Debian's package is far behind).
RUN install -d -m 755 /etc/apt/keyrings \
 && curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg \
      -o /etc/apt/keyrings/githubcli-archive-keyring.gpg \
 && chmod go+r /etc/apt/keyrings/githubcli-archive-keyring.gpg \
 && echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" \
      > /etc/apt/sources.list.d/github-cli.list \
 && apt-get update \
 && apt-get install -y --no-install-recommends gh \
 && rm -rf /var/lib/apt/lists/*

USER node
ENV NPM_CONFIG_PREFIX=/home/node/.npm-global \
    PATH=/home/node/.npm-global/bin:$PATH \
    CLAUDE_CONFIG_DIR=/home/node/.claude \
    CODEX_HOME=/home/node/.codex \
    GIT_CONFIG_GLOBAL=/home/node/.config/git/config

# Agents (and the Playwright MCP server for headless browser checks) in a user-owned prefix,
# so the agents can self-update.
ENV PLAYWRIGHT_BROWSERS_PATH=/home/node/.cache/ms-playwright
RUN npm install -g @anthropic-ai/claude-code @openai/codex @playwright/mcp \
 && npm cache clean --force

# Headless Chromium matching the Playwright version bundled with @playwright/mcp:
# system libraries as root, the browser itself as node.
USER root
RUN PW=$(find /home/node/.npm-global/lib/node_modules/@playwright/mcp -path '*/playwright-core/cli.js' | head -1) \
 && node "$PW" install-deps chromium \
 && rm -rf /var/lib/apt/lists/*
USER node
RUN PW=$(find /home/node/.npm-global/lib/node_modules/@playwright/mcp -path '*/playwright-core/cli.js' | head -1) \
 && node "$PW" install --only-shell chromium

# Directories that become volumes / bind-mount targets must exist and be owned by node.
RUN mkdir -p /home/node/.ssh /home/node/.claude /home/node/.codex /home/node/.config/git /home/node/.config/gh \
 && chmod 700 /home/node/.ssh

# SSH: only the personal key, never an agent (keeps any forwarded host agent out of the picture).
COPY --chown=node:node ssh_config /home/node/.ssh/config
RUN echo 'github.com ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOMqqnkVzrm0SdG6UOoqKLsabgH5C9okWi0dh2l9GKJl' \
      > /home/node/.ssh/known_hosts \
 && chmod 600 /home/node/.ssh/config /home/node/.ssh/known_hosts

# Git identity for this container only; GIT_CONFIG_GLOBAL means a copied host ~/.gitconfig is ignored.
COPY --chown=node:node gitconfig /home/node/.config/git/config

# Browser settings for the Playwright MCP: headless Chromium with a fake webcam already allowed,
# so the camera mode can be smoke-tested (it shows a test pattern, not a person).
COPY --chown=node:node playwright-mcp.json /home/node/.config/playwright-mcp.json
COPY post-create.sh /usr/local/bin/post-create.sh

WORKDIR /workspaces/umbrina
