# Anthropic's single-agent-loop-kit (Apache-2.0) at its only commit, for the agents lab's "Fold or split"
# experiment: the support-desk example as router + six subagents (app) and as one folded loop (single_loop).
# The Anthropic SDK talks to OpenRouter's Anthropic-compatible API through the sandbox's egress gateway.
FROM python:3.13-slim-bookworm@sha256:a5a7017efc5969e00ae2b91c8eb0631049a569652aa4ffc4501769049ae45c72
ARG KIT_COMMIT=c43796287b83bec847db923f07131d1cc8de750d
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates git && rm -rf /var/lib/apt/lists/* \
 && pip install --no-cache-dir anthropic==2.9.0 \
 && git clone https://github.com/anthropics/single-agent-loop-kit /opt/kit \
 && git -C /opt/kit checkout --quiet "$KIT_COMMIT" \
 && test "$(git -C /opt/kit rev-parse HEAD)" = "$KIT_COMMIT" \
 && useradd -u 10000 -m -d /home/agent agent
ENV HOME=/home/agent PYTHONDONTWRITEBYTECODE=1
USER 10000:10000
WORKDIR /opt/kit/examples/support-desk
