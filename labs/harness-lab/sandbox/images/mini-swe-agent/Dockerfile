# mini-swe-agent 2.4.6: the ~100-line bash-only loop Vals uses as a neutral harness. LiteLLM calls OpenRouter.
FROM python:3.13-slim-bookworm@sha256:a5a7017efc5969e00ae2b91c8eb0631049a569652aa4ffc4501769049ae45c72
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates git && rm -rf /var/lib/apt/lists/* \
 && pip install --no-cache-dir mini-swe-agent==2.4.6 \
 && useradd -u 10000 -m -d /home/agent agent
# LiteLLM would otherwise fetch its model price map from GitHub, which the sandbox cannot reach.
ENV LITELLM_LOCAL_MODEL_COST_MAP=True HOME=/home/agent
USER 10000:10000
WORKDIR /work
