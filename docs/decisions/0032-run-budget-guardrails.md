# 0032. Run budget: cost and run guardrails for track experiments

- **Status:** Accepted
- **Date:** 2026-11-19

## Context

Track experiments call metered models through OpenRouter from Docker-sandboxed recorders. Earlier tracks cost a few
dollars each. The agent-simulation track (track 10) planned about 1,400 τ²-bench conversations, and on its first day
spent $6.19 with nothing kept: a DNS fault in the sandbox, an assertion judge hardcoded to a provider the sandbox
blocks, and the key's $10 limit tripping halfway through a run. Each failure surfaced only after the tokens were
spent. The founder asked for guardrails that make every track cheaper to run: cheaper Chinese open models, sampling,
reuse of secondary research and public datasets, and the Claude Code subscription, which is already paid for, in the
mix of models that run evals.

## Options considered

1. **A spending cap per run only** (`--max-usd`, as the factory lab had). Simple, but it caps a run, not a track, and
   it does not stop a run that is failing within its cap.
2. **A written policy only.** Cheap to adopt, but nothing enforces it in the recorders.
3. **A policy plus enforcement in the recorders, and the subscription as a model provider in the sandbox.** More
   code: a shared spend ledger, an estimator, a pilot gate, a watchdog, and a text-only bridge route reachable from
   the sandbox through the egress gateway.

## Decision

Option 3. The policy is [docs/patterns/run-budget.md](../patterns/run-budget.md): buy evidence cheapest-first
(secondary research, public data, re-scoring, the subscription, the cheapest metered model by effective price,
frontier models last), size samples from published noise, and guard every run with a dry-run estimate, a track
budget checked against the shared ledger (`.spend/ledger.jsonl`), a pilot that exercises every grading path, a
watchdog, exact per-cell cost from the gateway, and a hard key limit as the backstop.

The subscription joins the model mix through a new bridge route, `/api/openai/v1/chat/completions`: OpenAI-compatible,
text-only (tools refused), Claude models only, at most six CLI processes at once, and callable only with
`BRIDGE_SANDBOX_TOKEN`, which the egress gateway adds on `/bridge/v1/chat/completions`. Sandboxed harnesses never
hold the token or reach the host directly.

Budgets: each track's ADR names its lifetime OpenRouter budget. Agent simulation: $20.20 ($6.19 already spent, $9
for the recording, and $5 added 2026-11-28 for repeat trials on current models: four trials of each agent, to read a
model switch against trial-to-trial noise). The shared OpenRouter key's hard limit is raised in $10 steps, matched to planned spend.

## Consequences

- Recorders take a little longer to start (a dry run, a pilot) and cannot overspend a track silently. The reference
  implementation is `labs/sim-lab/scripts/record-grid.ts`; the factory lab's recorders should adopt the ledger and
  pilot when next touched.
- Tool-free roles (simulated users, judges, labellers) cost nothing per call. Experiments that use the subscription
  must disclose two differences from an API call (transcript prompt, no temperature) and measure the access path
  once.
- The subscription saves most where the expensive role is tool-free. Where agents carry the tokens, as in τ²-bench,
  the agent model decides the bill; a prompted tool-call shim for the bridge could move agents onto the plan too, at
  the price of a different agent scaffold. Not built.
- Any sandboxed harness can reach the subscription's text route through the gateway. The concurrency cap and the
  model allowlist bound what a misbehaving harness can spend.
- `.spend/` is gitignored: the ledger is local. Track ADRs report spend in prose.
