# Run budget: cost and run guardrails for track experiments

How every track buys evidence as cheaply as it can, and how a recorder is stopped before it wastes money. Decision
and budgets: [ADR 0032](../decisions/0032-run-budget-guardrails.md). Applies to every recorder that calls a metered
model (OpenRouter today) and to work done on the Claude Code subscription through the model bridge.

## 1. Buy evidence in this order

Climb only as far as the question needs. Each rung is cheaper than the next by an order of magnitude or more.

| Rung | Source | Cost | Example |
| --- | --- | --- | --- |
| 1 | **Secondary research**: papers, vendor numbers, leaderboards, brought in through the [claims ledger](claim-intake.md) | $0 | Sim2Real's 451 people against 31 simulators answered "are simulators too easy?" before we ran anything |
| 2 | **Public datasets and published runs**: trajectories, leaderboard submissions, eval sets that ship with a benchmark | $0 | τ²-bench ships four-trial runs for four agents (`import:public`): the agent-simulation track's noise measurement cost nothing |
| 3 | **Re-scoring what we already recorded**: replays, regrades, new analyses of saved traces | $0 | `factory-lab regrade`, `rescore-lane-a` |
| 4 | **The Claude Code subscription** through the bridge: roles with no tools (simulated users, judges, labellers, reviewers), and harness runs where the harness under test is Claude Code itself | $0 per call (flat plan) | agent-simulation's default simulated user is Haiku 5.5 on the plan |
| 5 | **The cheapest metered models that can do the job**, chosen by measured *effective* price after caching, not list price | cents per conversation | GLM-5.3 Flash, DeepSeek V4.1 Flash, Qwen3.8 Flash |
| 6 | **Frontier models**, only in the cell that tests a frontier claim | dollars | one Sonnet arm, one trial per task, in the factory lab |

## 2. Pick models by effective price

- **List price misleads.** On τ²-bench retail (2026-11-19), DeepSeek V4.1 Flash listed at $0.30 per million input
  tokens cost $0.055 effective, because the provider cached 87% of the prompt automatically; Haiku 5.5 at $0.10 cost
  $0.113 (no caching through OpenRouter). Measure a model's effective price in the pilot and put it in the estimator.
- **Find the expensive role.** In multi-role runs one role usually carries the tokens. In τ²-bench the agent re-reads
  the policy and tools every turn (about 125k prompt tokens a conversation) and the simulated user about 15k, so
  moving the simulator to a cheaper model or the subscription saves little; the agent model decides the bill.
- **Prefer pinned snapshots** (`deepseek-v4.1-flash-1017`) over floating names: cheaper here, and reproducible.
- **Cheap Chinese open models are the default** for agents and simulators unless the question is about a specific
  model: GLM-5.3 Flash ($0.04 / $0.08), DeepSeek V4.1 Flash 1017 ($0.15 / $0.60, cached heavily), Qwen3.8 Flash
  ($0.15 / $0.47), MiniMax M3.1 Flash ($0.15 / $0.60). Name the vendor mix in the experiment; a five-vendor mix is
  also the cheapest same-vendor bias check.
- **`:batch` variants** on OpenRouter list at half price but are asynchronous: use them for one-shot grading and
  labelling jobs, never for live multi-turn conversations.

## 3. Use the subscription where it fits

The bridge (`packages/lab-kit/bridge`) drives the logged-in `claude` CLI with tools off. Two routes:

- `/api/turn` for the labs' own pages and scripts;
- `/api/openai/v1/chat/completions`, an OpenAI-compatible, **text-only** route for harnesses in the Docker sandbox
  (LiteLLM, τ²-bench). The egress gateway forwards `/bridge/v1/chat/completions` to it and adds
  `BRIDGE_SANDBOX_TOKEN` from the root `.env`, so a harness never holds the token; the route refuses tools,
  allowlists Claude models and runs at most `BRIDGE_SANDBOX_CONCURRENCY` (default 6) CLI processes at once.

Disclose what differs from an API call: earlier turns arrive as a transcript in one prompt, and the CLI has no
temperature. Measure the access path once per track (the same model through the API and through the plan, one
cell each); agent-simulation's Experiment 5 does this. The ledger records the list-price value of subscription work
(`subscriptionListUsd`) so the saving is visible, but it is not charged.

Not on the subscription: roles that need native tool calls (most agents), and anything shipped to customers
(shipped code uses API credentials).

## 4. Size the sample before spending

- **Read the noise from free data first.** τ²-bench's published runs show a single trial on 40 retail tasks
  swinging by up to 13 points with the same agent and simulator, and 11 to 17 of 40 tasks flipping between trials.
  So a single-trial comparison under about 13 points is not a result, and shrinking the task set makes it worse.
- **Spend on breadth, then depth.** For comparisons, more tasks beat more trials. Default to one trial per cell; get
  repeat-trial noise from published multi-trial runs, or from repeats on the cheapest cell only.
- **Fixed, stratified samples** when a sample is needed (`sampleTasks`): the same share of each grading path (for
  example judge-graded tasks) as the full split, and the same tasks in every cell.
- **Cut cells, not tasks**, to fit a budget: fewer agents, fewer rows, cheap agents for the checks that only need
  *an* agent (tester checks, access-path checks).
- **Order the plan by priority**, so a cap that stops the run leaves out the least important cells.

## 5. Guard every run

Every recorder that spends money implements these. `labs/sim-lab/scripts/record-grid.ts` is the reference.

1. **Estimate first.** A `--dry-run` that prints every cell, its conversation count and its estimated cost, from a
   measured token profile and effective prices.
2. **Check the budget.** Refuse to start when the estimate passes `--max-usd` or the track's remaining budget in
   the shared spend ledger (`.spend/ledger.jsonl`, gitignored; `labs/harness-lab/sandbox/ledger.ts`). Say what to
   cut.
3. **Pilot before the plan.** A small cell (a few tasks, cheapest models) that exercises *every* grading path,
   including any LLM judge, and must come back clean. Two of agent-simulation's lost dollars came from a judge the
   sandbox could not reach, which a four-task pilot without judged tasks had missed.
4. **Watch and stop.** A watchdog that kills a run once it is clearly failing (agent-simulation: infrastructure
   errors over 10% after 8 conversations). A cell that will be discarded should not finish spending.
5. **Exact cost, attributed.** Every call leaves through the egress gateway; each worker has a fixed sandbox address;
   OpenRouter's generation records give each cell's exact cost. Token estimates miss calls in failed conversations.
6. **Ledger everything**, kept or discarded, with how it was measured.
7. **Keys as a backstop.** The OpenRouter key carries a hard limit near the planned spend, so a bug cannot run up a
   bill. When it trips, raise it by the next planned amount, never to "unlimited".
8. **Record once, replay forever.** Labs read recorded traces in Scripted mode; a public visitor never triggers a call.

## 6. Before a track records, check

- [ ] Rungs 1 to 3 searched: which question is already answered, and which public data can stand in?
- [ ] The expensive role found, and its model chosen by effective price.
- [ ] Subscription used for every tool-free role; access path measured once.
- [ ] Sample size checked against published noise; plan ordered by priority.
- [ ] Dry run under the remaining budget; pilot covers every grading path.
- [ ] Budget and models recorded in the track's ADR.

## What this cost to learn

The agent-simulation track spent $6.19 of OpenRouter credit on 2026-11-19 before these guardrails, with nothing kept:
Docker's DNS intermittently failed to resolve the gateway, τ²-bench's assertion judge called OpenAI directly (which the
sandbox blocks), and a run hit the key's $10 limit halfway. Each failure was recorded as an "infrastructure error" and
discarded, after the tokens were spent.
