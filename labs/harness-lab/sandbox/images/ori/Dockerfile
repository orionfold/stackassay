# Ori (OpenRouter) CLI 0.17.0, the standalone binary from its release mirror, verified against SHA256SUMS.
# The install script is skipped (it also sends install telemetry).
FROM python:3.13-slim-bookworm@sha256:a5a7017efc5969e00ae2b91c8eb0631049a569652aa4ffc4501769049ae45c72
ARG ORI_TAG=cli-0.17.0-31fbdff
ARG ORI_SHA256_ARM64=9dbceb5f6d2da0ebe2e1260fd1d271dcc84621d926bea2530be2d6730fe08e72
ARG ORI_SHA256_X64=6cab3009a1e46d0dc3c2931e76c7ada82f4b9abff31eb762e904ab189fcc45ad
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates curl git ripgrep && rm -rf /var/lib/apt/lists/* \
 && arch="$(dpkg --print-architecture)" \
 && case "$arch" in arm64) asset=ori-linux-arm64; sum=$ORI_SHA256_ARM64;; amd64) asset=ori-linux-x64; sum=$ORI_SHA256_X64;; *) exit 1;; esac \
 && curl -fsSL -o /usr/local/bin/ori "https://github.com/OpenRouterLabs/ori-releases/releases/download/${ORI_TAG}/${asset}" \
 && echo "${sum}  /usr/local/bin/ori" | sha256sum -c - && chmod 755 /usr/local/bin/ori \
 && apt-get purge -y curl && apt-get autoremove -y \
 && useradd -u 10000 -m -d /home/agent agent
ENV ORI_DISABLE_UPDATES=1 ORI_TELEMETRY=0 ORI_TELEMETRY_LEVEL=off ORI_FALLBACK_MODELS= ORI_FORCE_OPENROUTER_API_KEY=1
# Ori builds a global workspace on first run (templates from GitHub plus dependencies). The sandbox has no route to
# GitHub, so build it here, once, with a placeholder key (the one model call it attempts fails harmlessly), and keep
# only ~/.ori/global. The entrypoint copies it into the run's tmpfs home.
RUN mkdir -p /opt/ori-seed /tmp/seed-work && chown -R 10000:10000 /opt/ori-seed /tmp/seed-work
USER 10000:10000
RUN cd /tmp/seed-work && HOME=/opt/ori-seed OPENROUTER_API_KEY=sk-or-v1-sandbox-placeholder \
      ori code -p noop --model anthropic/claude-haiku-5.5 --output jsonl >/dev/null 2>&1 || true; \
    test -f /opt/ori-seed/.ori/global/AGENTS.md \
 && find /opt/ori-seed/.ori -mindepth 1 -maxdepth 1 ! -name global -exec rm -rf {} + \
 && rm -rf /tmp/seed-work
COPY --chmod=755 entrypoint.sh /usr/local/bin/ori-sandbox
ENV HOME=/home/agent
WORKDIR /work
ENTRYPOINT ["/usr/local/bin/ori-sandbox"]
