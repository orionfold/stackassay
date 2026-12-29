# 0041. Model migration recommended stack

- **Status:** Proposed (research verified and lab measured 2026-11-29)
- **Date:** 2026-11-29

## Context

This is track 11 of the recommended-stack research. Model vendors retire models on dates. Anthropic gives at least
60 days' notice and its Claude 4 models lasted 12 to 15 months; Google re-routes a retired id to its successor;
OpenAI's policy is six months for generally available models. Six widely used models stop answering between
2026-11-30 and 2027-01-14. Every vendor's migration guide says to test before switching, and a study of 17,703
open-source repositories found that 82% of migrations land after the shutdown date, when the old model can no longer
be asked anything. The neutral test tools have mostly been bought (Promptfoo by OpenAI), and the vendors' own
migration tools rewrite prompts toward their own next model. Nobody had published, for the pairs retiring now, how
often the named successor loses a call the old model got right, or how much of an apparent loss is noise.

- Research: [`docs/research/model-migration.md`](../research/model-migration.md)
- Data: [`packages/tracks/src/model-migration.ts`](../../packages/tracks/src/model-migration.ts)
- Lab: [`labs/migration-lab`](../../labs/migration-lab) (port 5183), with the raw answers in `records/` and each
  pair's report in `reports/`
- Run budget: [ADR 0032](0032-run-budget-guardrails.md)

## How it was measured

- **Suite.** 100 single-turn calls from two sets this lab labelled by hand before the track existed, so no label was
  written with a migration result in view: 40 agent actions to triage (System One lab; one JSON answer with three
  typed fields, graded on all three) and 60 requests with one correct tool among 30 (agents lab; graded on the tool
  called). Built by `labs/migration-lab/scripts/build-cases.ts`. Prompts and tool descriptions are the same
  for every model.
- **Pairs.** Six retiring models and the successor each vendor names on its deprecations page, read 2026-11-29:
  Claude Sonnet 4.5 to Sonnet 5.5 (retires 2026-11-30), Gemini 2.5 Pro to 3.8 Flash and Gemini 2.5 Flash to 3.5
  Flash-Lite (2026-12-01), GPT-5 mini to GPT-6.1 Terra and GPT-5 nano to GPT-6 Luna (2026-12-11), GPT-4o mini to
  GPT-6 Luna (2027-01-14).
- **Runs.** Four trials of every case on every model, 4,400 calls, through OpenRouter's Chat Completions endpoint
  with each model's default settings. The old models' answers were recorded first and stored as text; every answer
  is graded from the stored text by typed checks, with no judge model.
- **Engine.** The runner, the checks and the report are the engine of the Model migration Stack (0.1.0), a product
  Stack Assay is building for this job. The lab publishes every raw answer so the grading can be repeated without it.
- **Reading.** A case is **lost** when the old model passed every trial and the new one failed every trial;
  **unsteady** when the old model passed every trial and the new one only some; the old model's **noise** when the
  old model itself passed only some; **fixed** when the old model failed every trial and the new one passed every
  trial. The verdict is no-go on any lost case, go when nothing is lost and the new model is no less steady, and none
  under three trials.
- **Spend.** $8.60 by the provider's records for all eleven models.

## Results

| Pair | Trials passed, before to after | Lost | Unsteady now | Old model's noise | Fixed | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Gemini 2.5 Flash to 3.5 Flash-Lite | 79.5% to 80.0% | 8 | 4 | 4 | 7 | no-go |
| Gemini 2.5 Pro to 3.8 Flash | 84.3% to 97.0% | 0 | 0 | 16 | 6 | go |
| GPT-5 nano to GPT-6 Luna | 83.5% to 90.8% | 2 | 4 | 16 | 5 | no-go |
| GPT-4o mini to GPT-6 Luna | 72.3% to 90.8% | 2 | 4 | 1 | 20 | no-go |
| GPT-5 mini to GPT-6.1 Terra | 87.5% to 96.3% | 0 | 0 | 6 | 5 | go |
| Claude Sonnet 4.5 to 5.5 | 85.5% to 96.3% | 0 | 1 | 4 | 8 | go |

| Experiment | Result |
| --- | --- |
| 1. Is the named successor safe? | Three go, three no-go. Gemini 3.5 Flash-Lite passes the same share of trials as 2.5 Flash and loses 8 cases on every trial. GPT-6 Luna loses the same two tool calls against both older models. Given a file by id, it calls `file_search` before acting |
| 2. One run or four? | One run of each model shows 5 to 9 apparent losses for GPT-5 nano to GPT-6 Luna (2 real), 3 to 5 for GPT-4o mini to Luna (2 real), 9 to 10 for Gemini 2.5 Flash to Flash-Lite (8 real) and 0 to 1 for the three go pairs (0 real) |
| 3. What else moves? | Sonnet 4.5 and Gemini 2.5 Pro fence all 160 JSON answers; Sonnet 5.5 sends 142 bare and 18 in prose, Gemini 3.8 Flash fences 12. Median cost of a call: +56% GPT-5 mini to GPT-6.1 Terra, +89% Gemini 2.5 Flash to 3.5 Flash-Lite, −73% Gemini 2.5 Pro to 3.8 Flash. Median reply time 848 ms to 1,646 ms from GPT-4o mini to GPT-6 Luna. No refusals on any model |

Reading: a pass rate cannot stand in for the per-case comparison, since the pair with the smallest change in pass
rate had the most lost cases. One run of each model overstates the loss where the old model is unsteady and is about
right where it is not, and cannot tell which case it is in. The named successor is a candidate, not a safe default.

## Options considered

1. **What the new model is compared with:** the old model run again side by side, the old model's kept answers, or
   expected answers alone.
2. **How a loss is called:** one run of each model, several trials with a lost-on-every-trial rule, or a confidence
   interval on the difference in pass rate.
3. **How answers are graded:** typed checks, a diff against the old answer, or a judge model.

## Decision (proposed)

| Dimension | Pick | Confidence |
| --- | --- | --- |
| Runtime (replay runner) | A small runner that sends recorded requests to a model endpoint and stores the answers; no sandbox, since it runs no code but its own | High |
| Contract (case format) | The request as the product sends it plus typed checks on the answer: fields, the tool called and its arguments, a refusal | Medium |
| Execution (the baseline) | The retiring model's answers stored as text beside the code, several trials a case, graded again at report time | High |
| Protocol (model access) | Chat Completions, with an endpoint, key and price list per model | Medium |
| Safety (calling a loss) | Four trials a side; lost only when the old model passed every trial and the new one failed every trial; no verdict under three trials | Medium |
| Model (the candidate) | The vendor's named successor is a candidate to test, with one alternative beside it | Medium |
| Differentiator | A go or no-go that names each lost case and the old model's own noise, with shape, cost and speed beside the pass rate | Bet |

Chat Completions is medium because OpenAI's guide for its newest family moves tool calling to the Responses API. The
trial rule is medium because four trials is a choice, and a case failing three of four is reported as unsteady.

## Consequences

- A migration result is reported per case, with the number of trials, the old model's noise and the answer's shape,
  never as one pass rate.
- The baseline has to be recorded before the retirement date. Three of these six retire within two days of the
  recording.
- Prompt porting is not measured. A no-go here is the result of a plain swap; Experiment 4 will measure how many
  lost cases a rewritten prompt or tool description wins back.
- The suite is single-turn and typed. Multi-turn agents, free-text quality and each vendor's own API are open.
- The lab's first experiments run on the engine of a product we are building. The disclosure is on the track page,
  and the raw answers are published.
