# Claude Code 2.1.326 on Node 24, pointed at OpenRouter's Anthropic-compatible API at run time.
FROM node:24-bookworm-slim@sha256:dc26ae92c9fb15cf6b1d63e20f0944b2efe0f115b20e00be48fb23fceb061c54
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates git python3 ripgrep && rm -rf /var/lib/apt/lists/* \
 && npm install -g --no-fund --no-audit @anthropic-ai/claude-code@2.1.326 && npm cache clean --force \
 && useradd -u 10000 -m -d /home/agent agent
ENV DISABLE_TELEMETRY=1 DISABLE_AUTOUPDATER=1 DISABLE_ERROR_REPORTING=1 CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1 HOME=/home/agent
USER 10000:10000
WORKDIR /work
