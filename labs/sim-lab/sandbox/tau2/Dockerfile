# τ²-bench 2.0.0 (Sierra, MIT), pinned to the release commit. Runs only in the harness sandbox: no route out
# except the egress gateway, which forwards OpenRouter API paths and adds the key. LiteLLM calls OpenRouter.
# Python 3.12: the 2.0.0 base install imports audioop, which Python 3.13 removed.
FROM python:3.12-slim-bookworm@sha256:935c3c5b12357a7e10caa9c1e6ca5692344d97cf229832ef584be2cec9fc03df
ARG TAU2_COMMIT=989d328
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates git && rm -rf /var/lib/apt/lists/* \
 && git clone --filter=blob:none https://github.com/sierra-research/tau2-bench /opt/tau2-src \
 && cd /opt/tau2-src && git checkout "$TAU2_COMMIT" \
 && pip install --no-cache-dir . \
 # 11 of the 40 retail test tasks are partly graded by natural-language assertions, judged by a hardcoded direct
 # OpenAI model the sandbox cannot reach. Same judge model, routed through OpenRouter; fails the build if it moved.
 && CFG=$(python -c 'import tau2.config as c; print(c.__file__)') \
 && grep -q 'DEFAULT_LLM_NL_ASSERTIONS = "gpt-5.4-mini-2026-03-17"' "$CFG" \
 && sed -i 's|DEFAULT_LLM_NL_ASSERTIONS = "gpt-5.4-mini-2026-03-17"|DEFAULT_LLM_NL_ASSERTIONS = "openrouter/openai/gpt-5.4-mini"|' "$CFG" \
 && mkdir -p /opt/tau2/data && cp -r /opt/tau2-src/data/tau2 /opt/tau2/data/tau2 \
 && rm -rf /opt/tau2-src /opt/tau2/data/tau2/domains/*/audio* \
 && useradd -u 10000 -m -d /home/agent agent
COPY tau2-sandbox /usr/local/bin/tau2-sandbox
# LiteLLM would otherwise fetch its model price map from GitHub, which the sandbox cannot reach.
ENV LITELLM_LOCAL_MODEL_COST_MAP=True HOME=/home/agent TAU2_DATA_DIR=/work/data PYTHONDONTWRITEBYTECODE=1
USER 10000:10000
WORKDIR /work
