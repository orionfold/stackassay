# 0025. Software factories recommended stack

- **Status:** Proposed (research verified and lab measured 2026-11-18)
- **Date:** 2026-11-18

## Context

This is track 9 of the recommended-stack research. A "software factory" is the layer above one coding agent:
events start the work, agents work in roles (planner, builder, reviewer), each stage can use its own model, and
people step in at checkpoints or let rules merge on their own. Warp, Ona, Factory, GitHub, Cursor and others sell
it on cost per PR, autonomy and time to merge. Those numbers are self-reported, scored by LLM judges or by the
agents' own tests, and in Warp's and Ona's cases inconsistent on their own pages. The single agent underneath is
covered by the Agent harnesses track (ADR 0006); this track asks what the pipeline adds.

- Research: [`docs/research/software-factories.md`](../research/software-factories.md)
- Data: [`packages/tracks/src/software-factories.ts`](../../packages/tracks/src/software-factories.ts)
- Lab: [`labs/factory-lab`](../../labs/factory-lab) (port 5181)

## How it was measured

- **Tasks.** Six small Python repos (`labs/factory-lab/factory/tasks/`): refunds, a rate limit, slug URLs, a CSV
  export, flag rollouts and environment config. Each has a ticket written three ways (thin, normal, detailed), docs
  that hold the rules, starter tests, a reference solution, three planted bugs and a hidden check. Tests prove each
  check fails on the starter, passes on the solution and fails on every planted bug. Checks test only rules in the
  repo's docs or the ticket. One check (refunds) first required the event name `"refund"`, which the docs do not
  fix; it was corrected to accept `"refunded"` and every run was regraded from its saved workspace.
- **Runs.** Every stage is Claude Code 2.1.326 in the harness lab's sandbox (ADR 0006), on the same workspace. The
  planner writes `SPEC.md`, the builder implements, the reviewer reads a diff computed on the host (never following
  symlinks) and writes `REVIEW.md`, and one fix round runs if it asks for changes. Up to five runs went in parallel,
  each with a fixed sandbox address so the egress gateway's log attributes calls per run. Costs come from
  OpenRouter's generation records. The hidden check and the agent's own tests run afterwards in offline containers.
- **Spend.** About $3.21 of OpenRouter credit, including a pilot and review calls re-recorded after a token cap cut
  off reasoning replies.

## Results

| Experiment | Result |
| --- | --- |
| 1. Pipeline or one agent (Haiku 5.5, normal tickets, 3 runs) | One agent 18/18 at 0.47¢ and 27 s median; pipeline 18/18 at 1.78¢ and 99 s |
| 2. A model per stage (Sonnet arms 1 run per task) | All 6/6. Cost per pass: one Sonnet agent 5.38¢; Haiku plans and reviews, Sonnet builds 8.73¢; Sonnet plans and reviews, Haiku builds 10.26¢ |
| 3. Review agents (18 planted bugs, 6 clean, diff only, 3 runs) | Haiku 5.5 and Sonnet 5.5 each flagged 54/54 bugged and 7/18 clean diffs; 0.07¢ vs 1.18¢ per review |
| 4. Green vs correct (all 90 runs) | Own tests green in 90/90; 2 wrong on the hidden check (thin tickets, config booleans) |
| 5. Spec quality (one Haiku agent, 3 runs) | Thin 16/18, normal 18/18, detailed 18/18 |

The tasks proved within one Haiku agent's reach, so the lab shows what a pipeline costs when it is not needed,
not when it earns its keep. In two slug runs the pipeline's reviewer found a real design gap the docs and the
hidden check miss: an all-digit title makes a slug that shadows an old numeric-id link.

## Options considered

1. **How the work is split:** one agent per ticket, a pipeline of roles, or no human review at all.
2. **What decides a merge:** a person approves every PR, an AI reviewer gates, or green checks auto-merge.
3. **Models:** one model everywhere, or a strong model in one seat (Warp's pattern: strong builder, cheap
   planner and reviewer).

## Decision (proposed)

| Dimension | Pick | Confidence |
| --- | --- | --- |
| Runtime (factory shape) | One agent per ticket by default; a planner or reviewer stage only for work measured to fail without it | Medium |
| Contract (ticket and handoff) | Tickets name the interface and point to the doc with the rules; roles hand off through files | Medium |
| Execution | Every stage in one locked-down sandbox and workspace; grading and the agent's own tests offline | High |
| Protocol (triggers) | The issue tracker and PR events teams already use; not tested here | Low |
| Safety (merge gate) | Never merge on green alone; independent checks, and a cheap AI reviewer in front of a person, not instead | Medium |
| Model | The cheapest model that passes in every seat; a stronger one only where a cheap one is measured to fail | Low |
| Differentiator | Measure factories on hidden checks and cost per passed task, with every metric defined | Bet |

## Consequences

- The recommended stack starts simple: one sandboxed agent per ticket, with independent checks before merge. The
  pipeline machinery (roles, per-stage models, review agents) is built as optional stages, each switched on by a
  measured failure.
- The open question is the important one: on tasks one agent fails, does a pipeline recover them? That needs a
  harder task set, and a contradicting-test task to see whether agents game tests (ImpossibleBench).
- Review agents are worth running as a cheap filter, but their 39% false-alarm rate on diff-only review means a
  reviewer should see the repo, and people should see why it flagged.
- `labs/harness-lab/sandbox` gained an optional fixed run address and a per-address gateway filter, used here for
  parallel runs and available to other labs.

## Addendum, 2026-11-19: our Stack as an arm, metering and grader hardening

- **Experiment 6.** Stack Assay's software factories Stack, a separate source-available product, ran on the six
  tasks (normal tickets, 3 runs), imported with `scripts/import-stack-runs.ts`. Our independence rule is that it
  runs here like any other arm and its results are published whether it wins or loses. 18/18 passed; build 0.48¢
  a run (one agent in Experiment 1: 0.47¢), its whole-repo Haiku reviewer 0.50¢. The reviewer asked for changes on
  5 changes that passed the hidden check, each naming a gap the check does not test (not all verified). The
  Players table now carries a disclosure.
- **Metering.** OpenRouter generation records sometimes appear more than a minute after a call (3 of 18 in the
  Stack's first run). The shared lookup now waits up to 5 minutes, and factory stages record `priced` calls. A
  re-measurement of one Haiku agent on the six normal tickets (`src/traces/meter-audit.json`) priced 40/40 calls
  at 0.52¢ a run against the published 0.47¢, with tokens per call within 3%, so the published costs stand.
- **Grader hardening.** The hidden-check nonce came in an environment variable, which workspace code can read from
  `/proc/<pid>/environ` even after the check removes it; a planted script found it and wrote a forged PASS line.
  A pass also needs the check to exit 0, which workspace code cannot force, so no published result is affected.
  The nonce now arrives on stdin and the check marks itself non-dumpable; a Docker test repeats the attack.
