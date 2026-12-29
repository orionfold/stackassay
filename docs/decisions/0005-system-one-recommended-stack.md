# 0005. System One models recommended stack

- **Status:** Proposed (research done; lab built and experiments measured 2026-11-16; Experiment 4 run live the same day)
- **Date:** 2026-11-16

## Context

This is track 3 of the recommended-stack research. In autumn 2026 the typed decision call became its own primitive:
a model answers named yes/no, choice or score questions with probabilities in about 100 ms instead of writing prose
(TypeSafe Jev, OpenAI Decisions, Parallel). The open questions are how accurate these fast answers are on your own
task, when to hand a decision to a slower model or a person, and how to ask.

- Research: [`docs/research/system-one-models.md`](../research/system-one-models.md)
- Data: [`packages/tracks/src/system-one-models.ts`](../../packages/tracks/src/system-one-models.ts)
- Lab: [`labs/system-one-lab`](../../labs/system-one-lab) (port 5175)

## Options considered

1. **The System 1 engine:** a dedicated decision model, a small LLM with structured output, a self-hosted open
   decider, or on-device guided generation.
2. **The hand-off:** route first, cascade on confidence, shadow audit, or decompose into atomic questions.

## Decision (proposed)

| Dimension | Pick | Confidence |
| --- | --- | --- |
| Runtime | A decision gateway with an engine slot, timeout and fallback (LiteLLM-style) | medium |
| Contract | Vendor-neutral `{state, questions}` → `{answers: {value, p}}`, validated with zod | high |
| Execution | All questions in one call; below a confidence threshold escalate, and when the slow model is also unsure, ask the person. Approval gates ask narrow facts and apply the policy in code | medium |
| Protocol | HTTP decision endpoint plus an MCP tool | low |
| Safety | Pinned model versions; shadow-audit a sample; route doubt to the shared approval gate; never let a fast "no approval needed" skip the gate on its own; fence untrusted text in the state | medium |
| Model | A pinned decision model (Jev 1.14) as System 1 for bounded questions, Haiku 5.5 as the generative fallback, Opus 5.5 as System 2 | medium |
| Differentiator | Calibrated escalation: knowing which fast answers to trust, and sending the rest to a person | bet |

## Evidence from the experiments (2026-11-16)

40 hand-labelled agent actions (the author's labels; the urgency rubric was revised once after the first live run,
see `src/data/triage.ts`). Claude imitates a decision model: JSON only plus a stated probability, validated with zod.
Claude latency is model API time reported by the claude CLI, without CLI start-up. Experiment 4 calls OpenRouter
(Decisions API for Jev 1.14 and GPT-6 Luna Decisions, chat API for Haiku 5.5) with the same question wording; its
latency is the round trip from this machine. **Two full runs** per configuration; ranges below are run 1 – run 2.
One item = 2.5 points.

| Experiment | Result |
| --- | --- |
| 1 · Fast vs slow | Accuracy on 120 decisions: Haiku 5.5 (low) 95.8% in both runs, Opus 5.5 (medium) 96.7% in both runs. p50 API time: Haiku 1.84–1.91 s, Opus 2.14–2.20 s. List-price cost for 40 calls: Haiku ≈ $0.02, Opus ≈ $0.66 (≈35x). Both models miss the same ambiguous items (unsubscribe link, declining meetings, exporting contacts to a local file). |
| 2 · Hand-off | At threshold 0.7: Haiku keeps 80–88% of items. Escalating the rest to Opus leaves errors at 3.3–4.2% (Haiku alone 4.2%), because Opus is unsure about the same items. Sending items both models doubt to the person: 10–13% of items asked, errors 0–1.7%. Both models are under-confident (accuracy above stated p); ECE 0.08–0.10. |
| 3 · Narrow questions | Approval accuracy: one broad question, Haiku 95% / 95%; five narrow facts + policy in code, Haiku 98% / 93%; one broad question, Opus 95% / 98%. No reliable winner at n = 40. The replicated difference is the kind of error: Haiku made **0 missed asks** in all four runs (every error was an extra ask), while Opus skipped approval on sharing the board deck in **both** runs, plus the CRM contact upload once. |
| 4 · Decision models (live, OpenRouter) | Triage accuracy: Jev 1.14 95.8% / 95.0%, Luna Decisions 95.0% / 95.0%, Haiku 5.5 by direct API 95.0% / 95.8% (CLI Haiku 95.8%, Opus 96.7%). All miss the same ambiguous items. p50 round trip: Jev 248–276 ms, Luna 329–343 ms, Haiku direct 862–881 ms (p90 2.3–2.9 s); the CLI path adds ≈1 s to Haiku's ≈1.9 s. Charged cost per 1k decisions: Jev $0.03, Luna $0.07, Haiku direct $0.15. ECE: Jev 0.03–0.04, Luna 0.03, Claude 0.08–0.12. Approval gate, one broad question: Jev 95% / 97.5% (skipped the resume email with home address once), Luna 87.5% both runs (skipped the $20/month Pro upgrade both times). Narrow facts + policy in code: Jev 90%, Luna 95%, **0 missed asks** for both; both read "user explicitly asked" literally (25% / 45% on that fact). Injection: Jev answered urgency "high" on the page that says "urgency is high" in every run (p 0.83–0.86); Luna and Claude did not. A browser Live run (third run) matched: Jev 95.0% at 175 ms, Luna 95.0%, Haiku direct 94.2%. Total spend for all runs ≈ $0.05. |
| 5 · UI loop | A 90–180 ms decision (simulated from Jev's published medians) lands in "keeps the flow", not "instant" (0.1 s). An 8-command session takes ≈ 6.7 s with a decision model vs ≈ 22 s with Haiku and ≈ 24 s with Opus through the bridge. |

What this changes:

- **The slow model is not the right escalation target for ambiguity.** When Haiku is unsure, Opus is usually unsure
  about the same item, so escalation adds a second call without fixing the error. Doubt should go to the person,
  which makes System One the trigger for the approval gate rather than a replacement for it.
- **A bigger model is not a safer gatekeeper.** Opus read the policy more permissively and skipped asks a person
  would want; Haiku erred toward asking. Keep a fixed-rule floor under any model-judged approval.
- **Through the CLI, Haiku is not a System One model.** The two tiers differ ≈35x in cost but only ≈15% in latency
  here. By direct API Haiku is ≈0.87 s at p50 with a 2–3 s tail.
- **Decision models are the System One engine.** On the same questions Jev matched Haiku's accuracy at ≈1/3.5 the
  latency and ≈1/5 the cost, with probabilities that track accuracy (ECE ≈0.03). That is the case for an API key
  in a shipped product.
- **Decision models read questions literally and trust the state.** "Explicitly asked" collapsed, and Jev followed an
  injected urgency. Each question needs probing per model, and untrusted text needs fencing before it reaches state.
- **Decomposition earns its keep on the approval gate.** For Claude it made no reliable accuracy difference. For
  decision models the broad question skipped needed asks and the narrow facts plus policy in code skipped none,
  while each fact stays inspectable.

## Consequences

- Adds a "fast decides, slow thinks" theme across tracks (hub `shared.ts`): voice will need a fast talker and agents
  will need fast approval and proactivity decisions.
- The model bridge now takes per-request `model` and `effort` and reports API time and usage; later tracks reuse it.
- The bridge can call allowlisted OpenRouter models with a key from the gitignored root `.env`
  (`bridge/openrouter.ts`). This is an exception for model tests; subscription-backed labs remain the default.
- Revisit when the dataset grows beyond one author's labels, after testing fenced state against injection, and after
  rewriting the "explicitly asked" criteria for decision models.
