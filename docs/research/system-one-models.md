# Research: System One models (briefing, November 2026)

Compiled 2026-11-16. Structured data: none yet (track not registered in `packages/tracks`).

"System One" borrows Kahneman's fast/intuitive vs slow/deliberate split: models that return a typed decision
(yes/no, choice, score) in ~100 ms instead of generating prose. Most coverage is secondary reporting. Numbers marked
**(vendor)** are self-reported; **(independent)** means a third party measured them.

## Primary sources studied

| Source | Takeaway |
| --- | --- |
| "TypeSafe Jev" (user seed) | **Verified.** The user's spelling matches: TypeSafe AI's **Jev**, which TypeSafe calls the first "System One model," launched 15 Sep 2026 in early access with a $40M seed round led by DCVC ([runtimewire](https://runtimewire.com/article/typesafe-jev-system-one-ai-model-early-access), [truefoundry](https://www.truefoundry.com/blog/typesafe-ai-jev)). It is transformer-based but not autoregressive, generates no text, and trains with "RL for calibrated decisions" ([The Batch](https://www.deeplearning.ai/the-batch/models-built-to-do-one-thing-well)). I could not fetch TypeSafe's own launch post or [The New Stack](https://thenewstack.io/typesafe-jev-system-one/) (403). |
| [Jev on Cloudflare AI Gateway](https://developers.cloudflare.com/ai-gateway/models/typesafe/jev/) | The contract: `state` (text/JSON) plus named `questions`, each typed as yes/no (spelled `noul` in the docs), `choice` (label → description) or `score` (ordered levels). It returns probabilities, `confidence` and the pinned `model` (`jev-1.13.0`). Context is 32k. Input costs $0.042/MTok and output is free. Image input is beta. |
| [openrouter.ai/openai/gpt-6-luna-decisions](https://openrouter.ai/openai/gpt-6-luna-decisions) (user seed) | **Returns 404 today**, as does the dated `-20261006` variant, so I could not verify it on OpenRouter. The same model ID is listed on [Vercel AI Gateway](https://vercel.com/ai-gateway/models/gpt-6-luna-decisions.md): it "evaluates classification and scoring questions against shared text and image input," with predicate/choice/score question types, a 1.05M-token context, 0 output tokens and $0.10/MTok input. |
| OpenAI Decisions API | Per [MIXED](https://mixed-news.com/de/openais-decisions-api-lauft-allein-auf-gpt-6-luna-und-die-eigene-endpunkt-tabelle-des-modells-lasst-es-weg/), public beta from 6 Oct 2026 at `POST /v1/decisions`. It accepts only `gpt-6-luna`. Questions can be refused, ZDR is available, output is free, and OpenAI claims it is "10x faster than Responses" without publishing a benchmark. Announced at DevDay on 29 Sep ([OrcaRouter](https://www.orcarouter.ai/blog/openai-decisions-api-gpt-6-luna)). |
| [Claude Haiku 5.5](https://platform.claude.com/docs/en/models/haiku-5-5/overview) | Released 7 Oct 2026 and positioned "for high-volume, latency-sensitive tasks such as classification, extraction, and routing." Pricing is $0.10/$0.50 per MTok up to 100k input tokens, with a 1M context. Adaptive thinking is steered by `effort` (default `medium`). It is a generative LLM, not a typed decision model. |

## Landscape highlights

- **Hosted decision models.** Per [Parallel](https://parallel.ai/articles/what-is-a-decisions-api) (a competitor), more than 15 first-party vendors were offering one by 2 Nov 2026.
  - [Parallel Decisions API](https://parallel.ai/blog/decisions-api) answers with live web evidence and returns citations. It costs about $1 per 1k calls and runs about 0.5–0.9 s per call. It also ships as a free `web_decisions` MCP tool.
  - Perplexity open-sourced `pplx-decider-v1-27b` under Apache 2.0 (a Qwen fine-tune with a 262k input limit) on 1 Oct ([AI Weekly](https://aiweekly.co/alerts/perplexity-open-sources-27b-decider-edges-jev-on-11-test-panel)).
  - Jev imitators include Laya, Bespoke Nimble (a Qwen-3.5-9B fine-tune) and Kev; none has a public benchmark ([The Batch](https://www.deeplearning.ai/the-batch/models-built-to-do-one-thing-well)).
- **Fast generative tier.** Haiku 5.5, GPT-6 Luna (Artificial Analysis index 37.3 vs Sol's 47.5, per [OrcaRouter](https://www.orcarouter.ai/blog/openai-decisions-api-gpt-6-luna)) and Gemini Flash-Lite. Aggregators also list diffusion LLMs (Inception Mercury 2) at roughly 800–1,000 tok/s ([costbench](https://costbench.com/best/fastest-llm-inference/), [lmmarketcap](https://lmmarketcap.com/fastest-ai-models)); these are unverified.
- **Routers and cascades.**
  - LiteLLM ships Jev as a `classifier_type` in its Auto Router, which sends each request to a model pool by complexity tier. It has a circuit breaker and a fallback model ([LiteLLM](https://docs.litellm.ai/blog/jev-auto-router-benchmark)).
  - Research weighs routing before generation against verifying the answer afterwards (cascades) ([SATER](https://arxiv.org/html/2510.05164v1)), and self-routing cascades ([DiSRouter](https://arxiv.org/html/2510.19208v1)).
  - "System 1 gate → System 2 frontier" appears in practitioner write-ups as an analogy, not a research result ([router-pattern blog](https://dev.to/alexcloudstar/the-llm-router-pattern-in-2026-model-routing-fallbacks-and-cost-control-that-actually-works-24k)).
- **Draft-model speedups.** vLLM's P-EAGLE (parallel speculative drafting) gives 1.05–1.69x over EAGLE-3. Gains are largest at low concurrency and shrink at batch 64 ([vLLM](https://vllm.ai/blog/2026-03-13-p-eagle)).
- **On-device.** Apple Foundation Models uses constrained decoding for typed Swift output with a 4k context, and calls can still fail a constraint ([WWDC25](https://developer.apple.com/videos/play/wwdc2025/286/), [forum](https://developer.apple.com/forums/thread/833642?answerId=892961022)). Gemini Nano 4 "Fast" was previewed in Apr 2026 per a weak source ([tech-insider](https://tech-insider.org/ca/?p=1008)). I found no credible on-device latency numbers.

## Benchmarks and numbers

| Measurement | Result | Flag |
| --- | --- | --- |
| Jev speed and cost claims | 20–200x faster and 40–400x cheaper than LLMs, with 70–500 ms latency ([runtimewire](https://runtimewire.com/article/typesafe-jev-system-one-ai-model-early-access), [layer3labs](https://www.layer3labs.io/guides/jev-benchmarks)). Accuracy of 67% is "about the same" as GPT-5.6 Terra and Sonnet 5, on internal datasets labelled by frontier models ([The Batch](https://www.deeplearning.ai/the-batch/models-built-to-do-one-thing-well)). | vendor |
| Vals: claim verification on 400 10-K items | Jev 0.975, tied with GPT-6 Astra and Luna; Sonnet 5.5 0.995. Jev's ECE of 0.011 was the best of 12. Jev cost $0.02 per 1k cases, about 1/498 of Astra. Median latency 0.10 s; 194x faster than Astra at 32 questions/doc ([Vals](https://vals.ai/blogs/independent-evaluation-of-jev)). | independent |
| Vals: LegalBench slice (396 items) | Jev last of 12 at 0.730 (Haiku 4.5 0.732, Terra 0.932). Its ECE of 0.108 was the worst of 12, and it answered "Yes" to all 33 items of one subtask (same source). | independent |
| LiteLLM: router tiering (80 cases × 3 runs) | Jev p50 127 ms vs Haiku 4.5 688 ms. Jev matched the expected tier on 95.0% of calls vs Haiku's 73.75%, at 96% lower classifier cost. The labels were author-written ([LiteLLM](https://docs.litellm.ai/blog/jev-auto-router-benchmark)). | independent (LiteLLM integrates Jev) |
| Beri: 2,000 phishing emails | Asked as one question: Jev 62.6% vs Haiku 4.5 81.3%. Split into 5 atomic questions with fitted weights: Jev 95.0%, Haiku 93.2%, a two-line regex 91.8%. Choice and score answers were overconfident out of distribution ([Beri](https://www.beri.net/article/typesafe-jev-typed-decision-model-calibration-decomposition-shadow-eval)). | independent |
| Every: editorial checks | 777 judgments in under 0.7 s for about $0.0025. Median 0.35 s vs 8.83 s for Fable 5.1 (high effort). Jev caught 6 of 7 planted defects; Fable caught 7 of 7 ([OrcaRouter](https://www.orcarouter.ai/blog/openai-decisions-api-gpt-6-luna)). | independent, small |
| JevBench v1.8.7 (1,500 typed items, 1,200 sealed) | Jev 1.13.0 capability 77.1 (calibration 90.6). GPT-6 Luna at medium effort has the top capability, 98.4, but costs about 3.5x as much and takes about 3.1x as long ([Parallel explainer](https://parallel.ai/articles/jevbench-benchmark)). | independent board, reported by a competitor |
| pplx-decider vs Jev (11 tests, 7,210 samples) | 85.71% vs 84.51%. Latency under 2 s for short inputs ([AI Weekly](https://aiweekly.co/alerts/perplexity-open-sources-27b-decider-edges-jev-on-11-test-panel)). | vendor |
| OpenAI Decisions | Claimed ~150 ms vs ~1.6 s for regular Luna calls; no distribution published ([OrcaRouter](https://www.orcarouter.ai/blog/openai-decisions-api-gpt-6-luna)). | vendor |

## Timeline

- **2025-10-15:** Claude Haiku 4.5, at $1/$5 ([Anthropic](https://platform.claude.com/docs/en/models/haiku-4-5/overview)).
- **2026-03-13:** vLLM P-EAGLE ([vLLM](https://vllm.ai/blog/2026-03-13-p-eagle)).
- **2026-09-15:** Jev launches; GA on 21 Sep per [OrcaRouter](https://www.orcarouter.ai/blog/openai-decisions-api-gpt-6-luna).
- **2026-09-20:** LiteLLM and Beri benchmarks published.
- **2026-09-22:** GPT-6 Luna.
- **2026-09-29:** OpenAI announces the Decisions API at DevDay.
- **2026-10-01:** Perplexity opens its Decisions API and the open-weight decider.
- **2026-10-06:** OpenAI Decisions public beta; Vals evaluation.
- **2026-10-07:** Haiku 5.5.
- **2026-10-22 to 25:** Parallel Decisions API.
- **2026-11-03:** JevBench v1.8.7.

## Candidate framing and findings

**Framing:** a typed decision call is becoming a primitive distinct from chat completion. Its contract is
question → closed answer set → probability. It is used as a fast gate in front of slow generative models.

1. **The contract is converging across vendors.** Jev, OpenAI Decisions and Parallel all take a `state`/`input` plus named questions typed as predicate, choice or score, and return probabilities with output tokens free ([Cloudflare](https://developers.cloudflare.com/ai-gateway/models/typesafe/jev/), [MIXED](https://mixed-news.com/de/openais-decisions-api-lauft-allein-auf-gpt-6-luna-und-die-eigene-endpunkt-tabelle-des-modells-lasst-es-weg/), [Parallel](https://parallel.ai/blog/decisions-api)).
2. **The speed and cost wins are real; accuracy depends on the task.** Jev's speed holds up in independent tests ([Vals](https://vals.ai/blogs/independent-evaluation-of-jev)). It ranges from tying the frontier on claim verification to last place on LegalBench, and loses to Haiku when a question is asked once ([Beri](https://www.beri.net/article/typesafe-jev-typed-decision-model-calibration-decomposition-shadow-eval)).
3. **Question design matters more than model choice.** Splitting one question into atomic ones took Jev from 62.6% to 95.0% ([Beri](https://www.beri.net/article/typesafe-jev-typed-decision-model-calibration-decomposition-shadow-eval)).
4. **Calibrated probabilities make a System 1 → System 2 handoff possible, but only after recalibration.** ECE was 0.011 in-domain but 0.107 out of distribution, and 6 of 12 systems blew a 1% error budget ([Vals](https://vals.ai/blogs/independent-evaluation-of-jev), [Beri](https://www.beri.net/article/typesafe-jev-typed-decision-model-calibration-decomposition-shadow-eval)).
5. **Cheap generative models compete.** Haiku 5.5 is priced at Jev's order of magnitude for input ($0.10 vs $0.042/MTok), though it charges for output ([Anthropic](https://platform.claude.com/docs/en/models/haiku-5-5/overview)). GPT-6 Luna matches Jev on some tasks at about 3x the cost ([Vals](https://vals.ai/blogs/independent-evaluation-of-jev)).

## Stack layers (maturity)

| Layer | Maturity |
| --- | --- |
| Typed decision API (question → probability) | emerging, moving toward converging |
| Fast generative tier (Haiku / Luna / Flash-Lite) | standardized |
| Router / cascade gateways (LiteLLM, OpenRouter) | converging |
| Calibration and escalation policy | frontier |
| Speculative decoding (EAGLE-3 / P-EAGLE) | standardized in serving stacks |
| On-device typed output (Apple guided generation) | emerging |
| Decision benchmarks (JevBench, Vals) | frontier |

## Key choices

- **A: What the System 1 engine is.**
  1. A dedicated decision model (Jev, OpenAI Decisions).
  2. A small LLM with structured output (Haiku 5.5 at low effort).
  3. An open-weight decider you host yourself (pplx-decider).
  4. On-device guided generation.
- **B: How System 1 hands off to System 2.**
  1. Route before generation, using a tier classifier.
  2. Cascade: answer fast, then escalate on low confidence.
  3. Shadow mode: System 2 audits a sample of System 1 decisions.
  4. Decompose into atomic questions combined by fitted weights.

## Capabilities (maturity)

- **Converging:** multi-question batch per call; probability per answer.
- **Emerging:** refusal ("can't answer"); web-grounded decisions with citations; image state.
- **Frontier:** per-question recalibration; cost per correct decision as a metric.

## Candidate picks (7 dimensions)

| Dimension | Pick |
| --- | --- |
| Runtime | A gateway with a decision-model slot and a circuit breaker to fallback, in the style of LiteLLM ([LiteLLM](https://docs.litellm.ai/blog/jev-auto-router-benchmark)) |
| Contract | A `{state, questions{name: predicate/choice/score}}` → `{answers{p, confidence}}` schema that is vendor-neutral |
| Execution | All questions in one parallel call; escalate below a confidence threshold |
| Protocol | HTTP decision endpoint plus MCP tool (Parallel `web_decisions`) |
| Safety | A "none of these" option, a pinned model version, and shadow evaluation before any action ([Beri](https://www.beri.net/article/typesafe-jev-typed-decision-model-calibration-decomposition-shadow-eval)) |
| Model | Haiku 5.5 as the fast tier and Opus 5.5 as the slow tier; Jev or OpenAI Decisions as the option to test with an outside key |
| Differentiator | Calibrated escalation, so we know when System 1 is wrong |

## Risks

- Calibration drifts out of distribution, and the "no hallucination" claim covers only schema validity.
- Decision APIs are in preview, with no SLA, deprecation policy or published OpenAI price ([OrcaRouter](https://www.orcarouter.ai/blog/openai-decisions-api-gpt-6-luna)).
- Instructions planted in `state` can inject into the decision ([Beri](https://www.beri.net/article/typesafe-jev-typed-decision-model-calibration-decomposition-shadow-eval)).
- Most benchmarks use labels from frontier models or are sealed.

## Uncertain or conflicting

- The OpenRouter seed page returns 404.
- Jev's context window: 32k vs 64k ([The Batch](https://www.deeplearning.ai/the-batch/models-built-to-do-one-thing-well)).
- Jev's access model: waitlisted or GA.
- The OpenAI Decisions date: 29 Sep (preview) vs 6 Oct (beta).
- The Parallel launch date: 22 vs 25 Oct.
- Whether `noul` is the real type name or a docs typo.
- On-device latency numbers.
- The diffusion-LLM throughput figures, which come only from aggregators.

## Candidate lab experiments

1. **Fast vs slow on the same typed questions.** Does Haiku 5.5 at low effort match Opus 5.5 on predicate/choice/score items, at what latency gap? Works in **Live** with Claude.
   - The bridge's model is fixed by env today, so per-request selection is a lab-kit change.
   - CLI spawn overhead inflates absolute latency, so compare ratios.
2. **Cascade escalation threshold.** What confidence cutoff keeps errors under 1% while sending the most traffic to System 1? Use Haiku as System 1 and Opus as System 2. Works in **Live** with Claude, and **Scripted** from recorded traces.
3. **Question decomposition.** Do atomic questions beat one holistic question, as in Beri's result? Works in **Live** with Haiku.
4. **Dedicated decision model vs Haiku.** How do Jev and OpenAI Decisions compare with Haiku on latency, cost per correct answer and calibration? **Scripted** from published numbers (later run live through OpenRouter, see ADR 0005). Live needs an **outside key** (TypeSafe, OpenAI or OpenRouter).
5. **System 1 UI loop.** Can a sub-200 ms decision drive the next UI or action choice without visible lag? **Scripted only**, replaying recorded latencies; the Live CLI bridge is too slow to be representative.
