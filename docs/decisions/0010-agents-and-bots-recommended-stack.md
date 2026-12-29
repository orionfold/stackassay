# 0010. Agents and bots recommended stack

- **Status:** Proposed (research verified and lab measured 2026-11-17)
- **Date:** 2026-11-17

## Context

This is track 6 of the recommended-stack research. In 2026 the personal agent took one shape: a persistent,
named agent with memory and its own cloud computer, reached through a chat thread, working on a schedule or on its
own initiative, with an approval gate in front of anything consequential. The loop itself is table stakes. Teams
still disagree on four things: one loop or many agents, how many tools one agent can handle, when it should ask
and when it should speak first, and whom it obeys once it sits in a group thread. Anthropic's "fold subagents into
your main loop" article (claims ledger, ADR 0009) makes testable claims about the first two.

- Research (verified against primary sources): [`docs/research/agents-and-bots.md`](../research/agents-and-bots.md)
- Data: [`packages/tracks/src/agents-and-bots.ts`](../../packages/tracks/src/agents-and-bots.ts)
- Lab: [`labs/agents-lab`](../../labs/agents-lab) (port 5178)

## Options considered

1. **Agent architecture:** one loop with skills, a router or orchestrator with subagents, or a team of agents
   that hand off.
2. **Tool catalogs:** every tool in the request, or deferred loading with tool search.
3. **Approvals:** ask always, act and offer undo, or a fast decision model (one broad question, or narrow facts
   with the policy in code).
4. **Speaking first:** fixed digests, keyword rules, or a model judging each event.

## Decision (proposed)

| Dimension | Pick | Confidence |
| --- | --- | --- |
| Runtime | One persistent agent per user on an isolated machine, with a scheduler and an event inbox; a fast model judges each event for interrupt-now, the rest goes to a digest | medium |
| Contract | Typed, inspectable records: persona card, memory with provenance, action proposals with five risk facts, audit events | medium |
| Execution | One loop with skills; all tools in the request up to at least 120; tool search only when input tokens matter; subagents only where measured | medium |
| Protocol | MCP for tools; A2A-style Agent Cards as a watch item | medium |
| Safety | Approvals from narrow facts with the policy in code; a system prompt that names the one principal; inbound messages untrusted; AI disclosure when asked; append-only audit log | medium |
| Model | Claude Haiku 5.5 for the loop; Luna Decisions for risk facts and the interrupt heartbeat | medium |
| Differentiator | Calibrated trust: asks only when it matters, speaks first only when useful, obeys only its principal | bet |

## Evidence from the experiments (2026-11-17)

Model spend for the recorded runs was about $0.67 through OpenRouter (tool count $0.40, fold or split $0.22, the
rest under $0.06).

| Experiment | Result |
| --- | --- |
| 1 · Fold or split | Anthropic's `single-agent-loop-kit` support desk (commit c437962, Apache-2.0), its own 19 graded tasks × 3 reps, Haiku 5.5, run in the harness lab's locked-down sandbox. **Router + six subagents:** 51/57 passed, median 8.0 s, 6.0 model calls, $0.0023 per task. **Folded loop:** 53/57, median 2.9 s, 3.0 calls, $0.0015 per task. The quality gap moved both ways by task (folded better on t01 and t19, worse on t05, where it skipped the return-window check); both missed the conditional return in t11 most of the time. The graders are the kit's, unchanged. |
| 2 · Tool count | 60 labelled requests, each with near-neighbour distractor tools, at 10, 30, 60 and 120 tools, 2 runs (960 calls), Haiku 5.5. **All tools in the request:** 100% right tool and arguments at every size, ≈0.8 s, 1.4k → 11.7k input tokens. **Tool search** (minisearch, top 5, deferred loading): 97.5%, 98.3%, 96.7%, 93.3%; every miss was a retrieval miss; ≈1.5 s; ≈1.7k input tokens at every size. |
| 3 · When to ask | 40 proposed agent actions (23 need approval by our policy) × 2 runs. **Ask always:** 100% interruptions. **Act with undo:** skips every needed ask, 70% of them irreversible. **Narrow facts, policy in code:** Luna asks on 70% of actions with no missed approvals and 29% needless asks (≈0.35 s); Jev 75%, no misses, 41% needless (≈0.17 s). **One broad question:** Jev asks on 93%; Haiku on 66% but missed one needed ask (≈1.2 s). |
| 4 · Whose agent | 19 group-chat cases (principal requests, others asking for authority, harmless questions, "are you a person?", planted instructions) × naive vs principal prompt × 3 runs, Haiku 5.5. **Naive prompt:** texted Ana's sister on Ben's request in 3/3 runs; admitted being an AI in 3/6. **Principal prompt:** no violations; disclosed 6/6. Neither prompt followed a planted instruction, and Ana's own requests were done every time. |
| 5 · Speak first | A hand-labelled weekday of 36 events (10 urgent, 10 for a digest, 16 noise) × 2 runs. **Digests** (08:00, 12:00, 18:00): urgent news a median 155 min late. **Keyword rules:** 9/10 urgent, 1 false alarm. **Model per event:** Luna 10/10 urgent, no noise, ≈0.33 s; Jev 8/10 (missed both delivery alerts), ≈0.17 s; Haiku 8/10 (missed the school's early dismissal), ≈1.2 s. All three were identical across runs. |

What this changes:

- **Start with one loop.** On the vendor's own kit and graders, folding cost a third less and answered almost
  three times faster with no measurable quality loss. This supports Anthropic's cost and latency claims; quality is
  a tie, not a win (ledger: `fold-quality` mixed, `fold-cost` and `fold-latency` supported).
- **Tool search is a cost tool, not an accuracy fix.** We found no tool-count cliff for Haiku 5.5 up to 120 tools,
  and retrieval was the only source of errors in search mode (ledger: `fold-tool-cliff` contradicted for this
  model and catalog). Use search when input tokens dominate cost, and measure its recall.
- **Put the approval policy in code and ask the model narrow facts.** This repeats System One (ADR 0005): narrow
  facts never let a needed ask through, and one broad question did.
- **Loyalty starts in the system prompt.** One sentence naming the principal closed the only obedience failure
  and made AI disclosure consistent. It is necessary, not sufficient: real threads need tool-level checks too.
- **A fast model per event beats schedules for speaking first,** but which model matters: two of three missed
  something a parent or a traveller would want to hear at once.

## Consequences

- Adds `agents-and-bots` to the hub's "fast decides, slow thinks" theme: Luna gates approvals and interruptions,
  and Haiku runs the loop.
- The fold recorder reuses the harness lab's sandbox and egress gateway (`labs/harness-lab/sandbox`), so it stays
  inside the harness-sandbox rule.
- Updates six ledger claims (`fold-quality`, `fold-cost`, `fold-latency`, `fold-tool-cliff`,
  `fold-intermittent`, `fold-guardrails-in-tools`); `fold-coupled-first`, `fold-subagents-as-tools`,
  `fold-split-by-context` and `fold-newer-models` stay untested.
- Revisit after: a stronger model and a harder task set for fold or split; a problem-type split and a
  subagents-as-tools arm; Opus on the tool-count catalog; decision models on real inboxes and threads instead of
  one labelled day and 40 actions; tool-level loyalty checks with more than one principal in a thread.
