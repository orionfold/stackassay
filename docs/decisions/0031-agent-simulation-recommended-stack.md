# 0031. Agent simulation recommended stack

- **Status:** Proposed (research verified and lab measured 2026-11-19)
- **Date:** 2026-11-19

## Context

This is track 10 of the recommended-stack research. Before a support or sales agent meets customers, teams run it
against simulated ones: an LLM plays a customer with a hidden goal, the agent's tools answer from a mock, and the
conversation is scored. Vendors sell that score as a forecast of production. The published evidence says
simulated users are kinder than people (63.6% agent success with 451 people against up to 77.8% with LLM
simulators, Sim2Real) and that swapping only the simulator moves scores by up to 15.2 points (UserProxyBench).
Nobody had published whether it changes which agent wins, which is the question a buyer needs answered.

- Research: [`docs/research/agent-simulation.md`](../research/agent-simulation.md)
- Data: [`packages/tracks/src/agent-simulation.ts`](../../packages/tracks/src/agent-simulation.ts)
- Lab: [`labs/sim-lab`](../../labs/sim-lab) (port 5182)
- Run budget: [ADR 0032](0032-run-budget-guardrails.md), written during this track

## How it was measured

- **Harness.** Sierra's τ²-bench 2.0.0 (MIT, commit `989d328`), on its 40 retail test tasks. A simulated customer
  with hidden instructions talks to an agent holding the store policy and tools over a mock order database; the run
  is scored by the database's end state and the required actions. 11 of the 40 tasks are partly graded by
  natural-language assertions, which τ²-bench judges with a hardcoded direct OpenAI model; the image changes that one
  config line so the same judge model goes through OpenRouter, and the build fails if the line moves.
- **Runs.** The image (`labs/sim-lab/sandbox/tau2`) runs in the harness lab's locked-down Docker sandbox (ADR 0006).
  Model calls leave only through the egress gateway, which holds the key and logs every call; exact cost per cell
  comes from OpenRouter's generation records. Agents and API simulators run at temperature 0. The Claude Code plan
  serves as one simulated user through the model bridge's OpenAI-compatible route: it sends earlier turns as one
  transcript prompt and has no temperature setting.
- **Grid.** Three agents (Claude Haiku 5.5, DeepSeek V4.1 Flash 1017, GLM-5.3 Flash) × five simulated users (Haiku
  5.5 on the Claude Code plan, GPT-6 Luna, DeepSeek, Qwen3.8 Flash, GLM), one trial each. Plus: τ²-bench's
  ground-truth agent (`llm_agent_gt`, handed the expected actions) on GLM under all five users; the terse persona
  (`verbosity: minimal`) for the DeepSeek and GLM agents under the plan user; and Haiku 5.5 as the user through the
  API for the GLM agent. Trial-to-trial noise comes free from τ²-bench's published four-trial retail runs
  (`pnpm --filter sim-lab import:public`).
- **Spend.** 920 conversations, 16,827 calls, **$5.85 exact** (estimate $8.31), 0 infrastructure errors, 31 minutes
  on four parallel workers. Plan work worth $1.01 at list price, not billed. Before the guardrails in ADR 0032,
  $6.19 went on pilots, smoke tests and a grid stopped by the key's limit; the track ledger stands at $12.07.

## Results

Pass rate on 40 retail tasks, one trial:

| Simulated user | Haiku 5.5 | DeepSeek V4.1 Flash | GLM-5.3 Flash | Top |
| --- | --- | --- | --- | --- |
| Haiku 5.5 on the plan | 87.5% | 80% | 72.5% | Haiku |
| GPT-6 Luna | 77.5% | 80% | 87.5% | GLM |
| DeepSeek V4.1 Flash | 82.5% | 92.5% | 90% | DeepSeek |
| Qwen3.8 Flash | 80% | 82.5% | 90% | GLM |
| GLM-5.3 Flash | 90% | 87.5% | 87.5% | Haiku |

| Experiment | Result |
| --- | --- |
| 1. Does the winner flip? | Every agent tops at least one simulator; Kendall τ between simulators from −1 to +1. Each agent's score moves 12.5–17.5 points with the simulator |
| 2. Same-vendor simulators | Own-vendor user: Haiku +5 (plan path), DeepSeek +10, GLM +2.5 points, all within noise |
| 3. Terse persona | No drop: DeepSeek 80% → 80%, GLM 72.5% → 77.5%; conversations not consistently shorter |
| 4. Known-better agent | 2 of 5 simulators rank GLM with the expected actions above plain GLM (plan Haiku +10, GLM +7.5); DeepSeek 0, Qwen −5, Luna −7.5. Plain GLM already 72.5–90% |
| 5. Noise, access path, cost | Published runs: same agent and simulator swing up to 12.5 points across four trials, 11–17 of 40 tasks mixed. Haiku user via API 82.5% against 72.5% via the plan, agreeing on 30 of 40 tasks. 0.64¢ a conversation |

Simulator profile: Haiku on the plan talks longest (8.1 user turns per conversation), GPT-6 Luna shortest (5.1);
8–13% of opening messages volunteer an order id, email or zip before being asked (GPT-4.1 in the published runs:
6–8%). The simulator's side cost 0.04¢ (GLM) to 0.17¢ (Qwen) a conversation.

Reading: the simulator changes the winner, but by about as much as trial-to-trial noise, so one simulator and one
trial cannot pick between close agents. Most simulators failed the known-better check, though with little headroom.
The access path to the same model is part of the simulator.

## Options considered

1. **Who plays the customer:** a prompted general model, a model trained on user conversations, or personas built
   from the team's own logs.
2. **What answers the agent's tools:** a stateful mock database, mocks at the tool boundary, or a copy of the
   team's systems.
3. **How a score is trusted:** one simulator's score, several simulators' agreement, or a tester check with a
   known-better agent.

## Decision (proposed)

| Dimension | Pick | Confidence |
| --- | --- | --- |
| Runtime (harness) | τ²-bench 2.0 or a harness with its shape: hidden-goal user, stateful tools, end-state scoring | Medium |
| Contract (task format) | Tasks as a hidden user goal plus the expected end state and actions | Medium |
| Execution | One locked-down container per batch; model calls through a gateway that holds the key and logs every call | High |
| Protocol (model access) | Any OpenAI-compatible endpoint through LiteLLM, so agent and simulator can be swapped | High |
| Safety (trusting the score) | Never pick an agent from one simulator or one trial; check the simulator ranks a known-better agent first | Medium |
| Model (simulator) | GLM-5.3 Flash as the everyday simulator, plus a second vendor's simulator and repeated trials before a decision | Low |
| Differentiator | Report simulator agreement and a tester check with every simulation score | Bet |

GLM-5.3 Flash and Haiku on the plan were the only simulators to pass the known-better check, and they agreed on the
agents' order (τ = 0.82); GLM is the cheapest. That rests on one check over 40 tasks, hence low confidence.

## Consequences

- A simulation score is reported with its simulator, the access path, the number of trials and the tester result.
  A winner is called only when it wins under two simulators by more than the noise.
- The lab measures simulators against each other and a known-better agent, not against real users; the open
  question (which simulator ranks agents like customers do) needs a study with people.
- A second trial of the 15 grid cells (about $5) would firm up the two noise-bound findings; a known-better check
  with more headroom (a weaker agent or harder tasks) would separate simulators more clearly.
- The model bridge gained an OpenAI-compatible route with a sandbox token, and the repo a spend ledger and
  recorder guardrails (ADR 0032); other labs can use both.
