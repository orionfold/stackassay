---
title: "System One models: the assay"
url: https://stackassay.com/tracks/system-one-models/
updated: 2026-11-16
publisher: Stack Assay
license: https://creativecommons.org/licenses/by/4.0/
---


# System One models

Fast typed decisions in front of slow models. Research as of 2026-11-16. Lab with every recorded run: https://stackassay.com/labs/system-one/

Text and data under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): quote it with a link to the page.

## Framing

A System One model answers a typed question (yes/no, choice, score) with a probability in about 100 ms instead of writing prose, borrowing Kahneman’s fast vs slow split. In autumn 2026 the typed decision call became its own primitive, and TypeSafe’s Jev, OpenAI’s Decisions API and Parallel’s web-grounded decisions share one contract. Products use it as a fast gate in front of slow generative models, and the open problem is knowing when the fast answer is wrong.

## Findings

### The decision contract is converging

Jev, OpenAI Decisions and Parallel all take a state or input plus named questions typed as predicate, choice or score, and return probabilities with output tokens free. More than 15 vendors offered a decisions endpoint by November 2026 (Parallel’s count).

### Speed and cost wins are real; accuracy depends on the task

Vals measured Jev at a 0.10 s median and about 1/498 of GPT-6 Astra’s cost, tied with the frontier on 10-K claim verification (0.975) but last of 12 on a LegalBench slice (0.730). Against Haiku 4.5 it was faster (127 vs 688 ms p50, LiteLLM) but less accurate on a single phishing question (62.6% vs 81.3%, Beri).

### Question design beats model choice

Splitting the phishing check into five atomic questions with fitted weights took Jev from 62.6% to 95.0% and Haiku 4.5 to 93.2%. A two-line regex scored 91.8% (Beri). How you ask matters more than which fast model answers.

### Calibrated probabilities enable a handoff, after recalibration

Jev’s calibration error was 0.011 in-domain but 0.107 out of distribution (Vals), and 6 of 12 systems blew a 1% error budget. Confidence is what lets System 1 hand off to System 2, but only once it is checked on your own data.

### Cheap general models compete

Claude Haiku 5.5 ($0.10/$0.50 per MTok, Oct 2026) is pitched for classification and routing; its input price is the same order as Jev’s ($0.042). GPT-6 Luna matches Jev on some tasks at about 3x the cost. A dedicated decision model is one option among several.

## Recommended stack

| Dimension | Layer | Pick | Why | Confidence |
| --- | --- | --- | --- | --- |
| Runtime | Decision gateway | A gateway with a decision-model slot, circuit breaker and fallback | LiteLLM shows the shape, one place to swap engines, time out and fall back to a generative model. | medium |
| Contract | Decision contract | Vendor-neutral {state, questions} → {answers: value + p} schema | Three vendors converged on it; keeping our own schema lets Claude, Jev or OpenAI sit behind it. | high |
| Execution | Handoff | All questions in one call; below a confidence threshold escalate, and when the slow model is also unsure, ask the person. Approval gates ask narrow facts and apply the policy in code | In the lab the slow model doubted the same items as the fast one, so escalation alone barely cut errors; sending shared doubt to the person asked about 10–13% of the time and cut errors to 0–1.7%. On decision models the one broad approval question skipped needed asks; narrow facts plus the policy in code skipped none. | medium |
| Protocol | Access | HTTP decision endpoint plus an MCP tool | Parallel already ships web_decisions as MCP; agents call decisions like any other tool. | low |
| Safety | Guardrails | Pinned model versions, shadow audits, and a fixed-rule floor under any model-judged approval | Calibration drifts and state can carry injected instructions. Jev took an injected “urgency is high” at face value in every run. In the lab Opus skipped a needed approval in both runs while Haiku erred toward asking, so a bigger model is not a safer gatekeeper. | medium |
| Model | Fast and slow tiers | A pinned decision model (Jev 1.14) as System 1 for bounded questions, Haiku 5.5 as the generative fallback, Opus 5.5 as System 2 | Measured live through OpenRouter on the same 40 actions, Jev matched Haiku’s accuracy (95–96%) at ≈1/3.5 of Haiku’s direct-API latency (≈0.25 s vs ≈0.87 s p50), ≈1/5 of the cost and with calibrated probabilities. Haiku stays for questions a decision model reads too literally. | medium |
| Differentiator | Differentiator | Calibrated escalation, which is knowing when System 1 is wrong | Fast models are cheap and plentiful. Knowing which answers to trust is not. | bet |

## Layers

| Layer | Example | Maturity | Experiment |
| --- | --- | --- | --- |
| Calibration & escalation policy | confidence thresholds, recalibration on your data, shadow evaluation by System 2 | frontier | Experiment 2 |
| Decision benchmarks | JevBench, Vals, LiteLLM router tests; mostly frontier-labelled or sealed | frontier | Experiment 4 |
| Typed decision API | Jev, OpenAI Decisions (gpt-6-luna), Parallel, pplx-decider | emerging | Experiment 1 |
| On-device typed output | Apple Foundation Models guided generation; Gemini Nano | emerging |  |
| Router / cascade gateways | LiteLLM Auto Router (Jev classifier), OpenRouter, Vercel AI Gateway | converging | Experiment 2 |
| Fast generative tier | Claude Haiku 5.5, GPT-6 Luna, Gemini Flash-Lite | standardized | Experiment 1 |
| Speculative decoding | EAGLE-3, P-EAGLE in vLLM | standardized |  |

## Choice: What the System 1 engine is

| Approach | What | Who | Strengths | Costs |
| --- | --- | --- | --- | --- |
| Dedicated decision model | A non-generative model that returns probabilities for typed questions. | TypeSafe Jev, OpenAI Decisions (gpt-6-luna), Parallel Decisions | About 100 ms, output free, schema-valid by construction. | Preview APIs without SLAs; accuracy swings by domain; another vendor. |
| Small LLM + structured output | A fast generative model asked for JSON with stated confidence. | Claude Haiku 5.5, GPT-6 Luna, Gemini Flash-Lite | One vendor for fast and slow; flexible questions; strong accuracy. | Pays for output tokens; slower; stated confidence is not calibrated. |
| Self-hosted open decider | An open-weight decision model you run yourself. | Perplexity pplx-decider-v1-27b (Apache 2.0), Bespoke Nimble | No per-call fee; data stays home; tunable. | GPUs and ops; under 2 s for a 27B model, against 100 ms. |
| On-device guided generation | Constrained decoding into typed output on the user’s device. | Apple Foundation Models, Gemini Nano | Private, offline, no per-call cost. | 4k context; constraint failures; no public latency data. |

## Choice: How System 1 hands off to System 2

| Approach | What | Who | Strengths | Costs |
| --- | --- | --- | --- | --- |
| Route first | Classify each request’s difficulty, then send it to one model pool. | LiteLLM Auto Router, SATER | One model call per request; easy to reason about. | A misroute is never caught. |
| Cascade on confidence | System 1 answers; low-confidence answers escalate to System 2. | DiSRouter, practitioner router patterns | Most traffic stays cheap; uncertain cases get the slow model. | Needs calibrated confidence; escalated items pay twice. |
| Shadow audit | System 2 re-checks a sample of System 1 decisions offline. | Beri’s shadow-eval method | Catches drift without slowing the live path. | Errors reach users before the audit finds them. |
| Decompose | Split one judgment into atomic questions combined by fitted weights. | Beri phishing study | Large accuracy gains; each part is inspectable. | More questions to design and maintain; weights need labelled data. |

## Players: the top five (as of 2026-11-18)

Ranked by the independent Artificial Analysis Decision Index (25 decision models, November 2026), breadth across the eight dimensions and reach across gateways. The five cover the main engine choices. They are the category creator (Jev), the independent index leader (Liquid), the two hyperscaler decision APIs (Google, OpenAI) and the top open-weight decider (Perplexity).

| Player | Question types and batching | Multimodal state | Decision latency | Cost per task | Independent accuracy | Calibration | Abstention and robustness | Access and self-hosting |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [Jev 1.14](https://artificialanalysis.ai/decision-models/jev-1-14) | yes: Yes/no, choice and score, plus a box type new in 1.14 for a single bounding box. | partial: Images behind an opt-in “danger zone” flag; TypeSafe says its models do worse on images than text. | yes: 92 ms per task, #3 of 25 on Artificial Analysis; 248–276 ms round trip in this lab. | yes: $0.042/MTok input, output free; $156 per 1M AA tasks (#17 of 25). | partial: Decision Index 66, #14 of 25; on Vals, tied frontier on 10-K claims (0.975), last of 12 on LegalBench (0.730). | yes: Vals ECE 0.011 in-domain but 0.108 on LegalBench; calibration error 2.7 vs d1.2-ultra 0.8 (AlphaSignal). | partial: No documented refusal; in this lab it took an injected “urgency is high” at face value in every run. | yes: Cloudflare, OpenRouter, Vercel; 60/30-day deprecation notice for 1.13/1.14, though still labelled preview. |
| [d1.2-ultra](https://artificialanalysis.ai/decision-models/d1-2-ultra) | leads: Adds value extraction, passage detection, bounding boxes, numeric estimates and multi-select (vendor accuracy only). | yes: Text, image and audio input; images in a multi-question call billed once. | yes: 218 ms per task, #15 of 25 on Artificial Analysis (median 206 ms). | yes: $0.042/MTok input, output free; $133 per 1M AA tasks (#11 of 25). d1.2 is $63. | leads: Decision Index v2.1 75, #1 of 25; first on AA-Paperclip (67.7% of documents fully correct). | leads: Best Brier score on AA-Paperclip (0.150); calibration error 0.8, lowest reported (AlphaSignal). | yes: 2nd on AA-Symmetry; declines often on HLE-MultiChoice (76.1% non-hallucination); “not found” fallback. | partial: Liquid API, listed in OpenRouter’s decisions docs; weights promised with no date or license. |
| [Gemini Decision 1](https://blog.google/innovation-and-ai/technology/developers-tools/gemini-decisions-api/) | yes: Yes/no, choice (2–255 options) and rubric score; up to 1,000 questions against one input (Google). | leads: Text, images, audio, video and PDFs in one input up to 256K tokens (Google); AA lists text and image. | yes: 211 ms per task on AA (#14 of 25); Google claims 150–250 ms end to end, flat to 100 questions. | partial: $0.10/MTok input, output free, but $345 per 1M AA tasks (#22 of 25). | partial: Decision Index 66, #15 of 25; Google’s claim of leading its own suite has no published scores. | unclear: Google claims “the lowest calibration error” without numbers; no independent figure found. | unclear: No refusal type documented; Google suggests routing low-confidence cases to a fallback or person. | partial: Gemini API v1beta and AI Studio free tier; OpenRouter and Vercel; Google Cloud support “coming soon”. |
| [OpenAI Decisions API](https://developers.openai.com/api/reference/resources/decisions) | yes: Predicate, choice (2–255) and score (2–10 levels); 1–400 questions per request. | yes: Image input in messages and question instructions; AA lists text and image. | yes: 206 ms per task on AA (#13 of 25); 329–343 ms round trip in this lab; ~150 ms vendor claim. | partial: $0.10/MTok input on OpenRouter and AA, output free; $339 per 1M AA tasks (#21 of 25). | partial: Decision Index 60, #23 of 25; 95.0% on this lab’s 40 triage actions, tied with Jev. | partial: Calibration error 7.2, worst of those AlphaSignal lists; ECE 0.03 on this lab’s 40 actions. | leads: Any question can return a refusal while others resolve; ignored the injected urgency in this lab. | partial: Public beta, gpt-6-luna only; also on OpenRouter and Vercel AI Gateway. |
| [Perplexity Decider v1.3](https://alphasignal.ai/news/perplexity-s-decider-v1-3-hits-top-10-with-open-weight-agent-decisions) | yes: Choice (up to 255), yes/no, score (2–255 levels) and locate for source passages with offsets. | partial: 27B takes text and image; Flash modalities not stated; local default 32,768 tokens. | unclear: No latency published for v1.3; v1 was reported under 2 s for short inputs (vendor). | yes: $0.02/MTok (27B), $0.01 (Flash); $68 and $34 per 1M AA tasks; free when self-hosted. | yes: Decision Index v2.1 70 (#6), Flash 64; 91.6% on Perplexity’s own evaluation (vendor). | yes: Calibration error 3.7 vs Jev 2.7 and d1.2-ultra 0.8 (AlphaSignal). | partial: 0.27% answer-flip rate under input perturbation (vendor); no refusal type documented. | leads: Apache 2.0 weights on Hugging Face (~49 GiB BF16 for 27B), Perplexity API and OpenRouter. |

### Dimensions

| Dimension | State of the art | Our coverage |
| --- | --- | --- |
| Question types and batching | Gemini Decision 1 answers up to 1,000 yes/no, choice and rubric questions per call; Liquid d1.2 adds extraction, passages, boxes, estimates and multi-select. | researched: Contract shape researched across Jev, OpenAI and Parallel; lab uses yes/no, choice and score only, no box or extraction types. |
| Multimodal state | Gemini Decision 1 takes text, images, audio, video and PDFs in one shared input up to 256K tokens (Google-reported); Liquid d1.2 adds audio. | none: Image input is mentioned once as beta; no images, audio or documents in any experiment. |
| Decision latency | Celeris-1.1 Decision runs 56 ms per task and Jev 1.14 92 ms on Artificial Analysis, against a 206 ms median for decision models. | measured: In Experiment 4, p50 round trip was Jev 248–276 ms, Luna Decisions 329–343 ms, Haiku 5.5 direct 862–881 ms. |
| Cost per task | Output is free across decision APIs; Celeris-1.1 Decision costs $14 and Perplexity Decider Flash $34 per 1M index tasks vs a $137 median. | measured: In Experiment 4, charged cost per 1k decisions was Jev $0.03, Luna Decisions $0.07, Haiku 5.5 direct $0.15. |
| Independent accuracy | Liquid d1.2-ultra leads the Artificial Analysis Decision Index v2.1 at 75; generative models at max effort still score higher (Haiku 5.5 77) at 100x the time. | measured: Experiments 1 and 4 used 40 hand-labelled actions; Jev 95.0–95.8%, Luna Decisions 95.0%, Haiku 95.0–95.8%. One author’s labels. |
| Calibration | d1.2-ultra has the best Brier score (0.150) on AA-Paperclip; independent tests show in-domain calibration that slips out of distribution (Vals). | measured: In Experiments 2 and 4, ECE was Jev 0.03–0.04, Luna Decisions 0.03, Claude’s stated p 0.08–0.12. |
| Abstention and robustness | OpenAI Decisions returns a per-question refusal while other answers resolve; AA now scores “I don’t know” options and paraphrase consistency (AA-Symmetry). | measured: In Experiment 4 Jev followed an injected “urgency is high” in every run; Luna and Claude did not. Refusal and paraphrase untested. |
| Access and self-hosting | Perplexity ships Apache 2.0 weights (27B and 4B) plus a hosted API; Jev is on Cloudflare, OpenRouter and Vercel with written deprecation notice. | researched: Self-hosted open decider is a researched choice and preview/SLA risk is noted; no open model was run. |

### Why these five

- **Jev 1.14** (TypeSafe AI): The first System One model and the most widely distributed (on Cloudflare, OpenRouter, Vercel and LiteLLM), and the most independently tested.
- **d1.2-ultra** (Liquid AI): Top of the independent Artificial Analysis Decision Index v2.1 with the best calibration and the widest set of answer types.
- **Gemini Decision 1** (Google): Google’s decision API (11 Nov 2026) sets the bar on batching and input types, with a free AI Studio tier and broad integrations.
- **OpenAI Decisions API** (OpenAI (gpt-6-luna)): The largest model vendor’s decision endpoint, measured live in this track, and the only one with a documented per-question refusal.
- **Perplexity Decider v1.3** (Perplexity (Apache 2.0)): The highest-ranked open-weight decider, with a hosted API and a 4B Flash model, so it is the self-hosting option.

### Others

- **Parallel Decisions API**: Narrower. Web-grounded decisions with citations at 0.5–0.9 s, a different job from a sub-250 ms gate.
- **Claude Haiku 5.5**: A generative fallback and no decision model. It scores 77 on the Decision Index at max effort but at 32.65 s and $6,240 per 1M tasks.
- **GPT-6 Luna (Responses)**: Generative model behind OpenAI Decisions; 76 at max effort on the Decision Index at 11.34 s per task.
- **Celeris-1.1 Decision**: Fastest and cheapest on Artificial Analysis (56 ms, $14 per 1M tasks) but passes only 24% of AA-Paperclip documents.
- **Drex Max v1.1 (Nace AI)**: Scores 73 on the Decision Index at 275 ms, but has little evidence beyond the index and narrow distribution.
- **GLiDE v1.2 (Fastino Labs)**: Scores 73 but bills input per question, so it costs $780 per 1M index tasks.
- **Mammoth 27B (Baseten)**: Strong open-weight entry (72, 96 on AA-Symmetry) but newer and less distributed than Perplexity’s decider.
- **Cloudflare Clef**: Cheaper routing and filtering model; passes 36% of AA-Paperclip documents at $859 per 1M tasks.
- **OpenRouter Decisions**: A serving layer with no model of its own. It is one alpha endpoint for Jev, Liquid, Gemini, Clef and Mercury with a shared refusal type.
- **LiteLLM Auto Router**: Out of scope as a player. It is a gateway that uses a decision model to route, rather than a decision model.
- **Apple Foundation Models**: On-device guided generation with a 4k context; returns typed values but no probabilities and no public latency data.
- **Bespoke Nimble, Laya and Kev**: Early Jev imitators with no public benchmark, overtaken by ranked models on the Decision Index.

### What the track still misses

- The track’s landscape stops at Jev, OpenAI and Parallel; Liquid d1.2-ultra, Gemini Decision 1 and Perplexity Decider v1.3 now rank level with or above Jev and none was tested.
- It does not use the Artificial Analysis Decision Index (25 decision models, accuracy plus Brier, time and cost per task), now the main independent board, and still leans on JevBench and Vals.
- Abstention and paraphrase consistency are not measured. The lab tested one injected item and no refusals, while AA-Symmetry and refusal types now separate models.
- Multimodal state (images, audio, video, PDFs) is not covered, though Gemini, Liquid, Jev and OpenAI all take image input.
- Self-hosted open deciders are now credible (Perplexity 70, Mammoth 27B 72, 4B models), but the lab ran none and the track’s “under 2 s for a 27B model” is dated.
- New answer types (bounding boxes, passage location, value extraction) push decision models past classification and are absent from the contract and experiments.
- Cost is compared per MTok, but billing per question (GLiDE) or per shared input (Gemini, Liquid) changes cost per task several-fold; the track has no cost-per-task view.
- Accuracy evidence rests on 40 actions labelled by one author; a larger, independently labelled set is needed before the picks hold.

### Sources for the ranking

- [Decision Index v2](https://artificialanalysis.ai/articles/decision-index-v2)
- [Jev 1.14: Decision Index score, performance and price](https://artificialanalysis.ai/decision-models/jev-1-14)
- [d1.2-ultra: Decision Index score, performance and price](https://artificialanalysis.ai/decision-models/d1-2-ultra)
- [Gemini Decision 1: Decision Index score, performance and price](https://artificialanalysis.ai/decision-models/gemini-decision-1)
- [GPT-6 Luna (Decisions): Decision Index score, performance and price](https://artificialanalysis.ai/decision-models/gpt-6-luna-decisions)
- [Gemini Decisions API: fast, calibrated multimodal decisions](https://blog.google/innovation-and-ai/technology/developers-tools/gemini-decisions-api/)
- [Decisions API reference](https://developers.openai.com/api/reference/resources/decisions)
- [Decisions (OpenRouter docs)](https://openrouter.ai/docs/guides/features/decisions)
- [LiquidAI’s d1.2-Ultra tops Decision Index](https://alphasignal.ai/news/liquidai-s-d1-2-ultra-tops-decision-index-with-near-perfect-confidence)
- [Liquid AI d1.2-ultra on Decision Index v2.1](https://www.orcarouter.ai/blog/liquid-ai-d1-2-ultra-decision-index-v2-1)
- [Perplexity’s Decider v1.3 hits top 10 with open-weight agent decisions](https://alphasignal.ai/news/perplexity-s-decider-v1-3-hits-top-10-with-open-weight-agent-decisions)
- [TypeSafe AI ships Jev 1.14](https://alternativeto.net/news/2026/10/typesafe-ai-ships-jev-1-14-with-new-box-type-composable-images-and-longer-context-length/)
- [JevBench explained](https://parallel.ai/articles/jevbench-benchmark)
- [Decision models leaderboard](https://benchlm.ai/decision-models)

## All players

| Player | Who | Category | Note |
| --- | --- | --- | --- |
| [TypeSafe Jev](https://developers.cloudflare.com/ai-gateway/models/typesafe/jev/) | TypeSafe AI, $40M seed (DCVC) | decision model | The first “System One model” (15 Sep 2026). State + typed questions → probabilities; $0.042/MTok input, output free; 32k context. |
| [OpenAI Decisions API](https://www.orcarouter.ai/blog/openai-decisions-api-gpt-6-luna) | OpenAI, public beta | decision API | POST /v1/decisions on gpt-6-luna only; announced at DevDay (29 Sep), beta 6 Oct; “10x faster” claimed without a benchmark. |
| [Parallel Decisions API](https://parallel.ai/blog/decisions-api) | Parallel | decision API | Web-grounded decisions with citations; about $1 per 1k calls, 0.5–0.9 s; free web_decisions MCP tool. |
| [pplx-decider-v1-27b](https://aiweekly.co/alerts/perplexity-open-sources-27b-decider-edges-jev-on-11-test-panel) | Perplexity, Apache 2.0 | open weights | Open-weight decider (Qwen fine-tune); 85.7% vs Jev 84.5% on Perplexity’s own 11-test panel. |
| [Claude Haiku 5.5](https://platform.claude.com/docs/en/models/haiku-5-5/overview) | Anthropic | fast LLM | Released 7 Oct 2026 for classification, extraction and routing; $0.10/$0.50 per MTok; effort-steered thinking. |
| [LiteLLM Auto Router](https://docs.litellm.ai/blog/jev-auto-router-benchmark) | LiteLLM, OSS | gateway | Jev as a classifier_type that routes requests by complexity tier, with circuit breaker and fallback. |
| [Vals.ai](https://vals.ai/blogs/independent-evaluation-of-jev) | Vals, independent | evaluation | Independent Jev evaluation on finance and legal sets, with calibration (ECE). |
| [Apple Foundation Models](https://developer.apple.com/videos/play/wwdc2025/286/) | Apple | on-device | Guided generation into typed Swift values; 4k context. |

## Benchmark: Speed: median decision latency

Source: [LiteLLM router benchmark (Sep 2026) and Vals (Oct 2026)](https://docs.litellm.ai/blog/jev-auto-router-benchmark). The harnesses differ. LiteLLM measured Jev vs Haiku 4.5 on 80 routing cases; Vals measured Jev at 0.10 s. LiteLLM integrates Jev.

|  | Median latency (ms), lower is better |
| --- | --- |
| Jev (Vals) | 100 |
| Jev (LiteLLM) | 127 |
| Claude Haiku 4.5 (LiteLLM) | 688 |

## Benchmark: Accuracy, task 1: 10-K claim verification (Vals)

Source: [Vals.ai independent evaluation of Jev (6 Oct 2026)](https://vals.ai/blogs/independent-evaluation-of-jev). 400 items. Jev ties the frontier here.

|  | Accuracy, higher is better |
| --- | --- |
| Claude Sonnet 5.5 | 0.995 |
| Jev | 0.975 |
| GPT-6 Astra | 0.975 |
| GPT-6 Luna | 0.975 |

## Benchmark: Accuracy, task 2: LegalBench slice (Vals)

Source: [Vals.ai independent evaluation of Jev (6 Oct 2026)](https://vals.ai/blogs/independent-evaluation-of-jev). 396 items. Jev comes last of 12 and answered “Yes” to all 33 items of one subtask.

|  | Accuracy, higher is better |
| --- | --- |
| GPT-5.6 Terra | 0.932 |
| Claude Haiku 4.5 | 0.732 |
| Jev | 0.73 |

## Benchmark: Question design: one question vs five atomic ones

Source: [Beri phishing study, 2,000 emails (Sep 2026)](https://www.beri.net/article/typesafe-jev-typed-decision-model-calibration-decomposition-shadow-eval). The regex baseline scored 91.8%.

|  | One holistic question (%), higher is better | Five atomic questions (%), higher is better |
| --- | --- | --- |
| Jev | 62.6 | 95 |
| Claude Haiku 4.5 | 81.3 | 93.2 |

## Benchmark: Vendor speed claims

Source: [TypeSafe launch coverage; OpenAI via OrcaRouter](https://runtimewire.com/article/typesafe-jev-system-one-ai-model-early-access) (published by a party with a stake in the result). Self-reported; no latency distributions published.

|  | Claimed latency (ms), lower is better |
| --- | --- |
| OpenAI Decisions | 150 |
| GPT-6 Luna (Responses) | 1600 |

## Experiments

- **Experiment 1, System 1 engine: Fast vs slow** (built). Does a fast model match a slow one on typed decisions, and how big is the latency gap? https://stackassay.com/labs/system-one/#fast-slow
- **Experiment 2, Escalation: When to hand off** (built). What confidence cutoff keeps errors low while the fast model handles the most decisions? https://stackassay.com/labs/system-one/#handoff
- **Experiment 3, Question design: Narrow questions** (built). Do several narrow questions beat one broad one? https://stackassay.com/labs/system-one/#decompose
- **Experiment 4, Landscape: Dedicated decision models** (built). How do Jev and OpenAI’s Luna Decisions compare with a fast LLM on the same 40 actions? https://stackassay.com/labs/system-one/#decision-models
- **Experiment 5, Interaction: Decisions driving the UI** (built). Is a sub-200 ms decision fast enough to pick the next screen without visible lag? https://stackassay.com/labs/system-one/#ui-loop

## Capabilities

| Capability | Maturity | Evidence |
| --- | --- | --- |
| Several typed questions per call, with probabilities | converging | Jev, OpenAI Decisions and Parallel share the shape; output is free on all three. |
| Sub-200 ms decisions | emerging | Independent p50 of 100–127 ms for Jev; OpenAI’s ~150 ms is a vendor claim. Measured here through OpenRouter, Jev 1.14 p50 was 175–276 ms and Luna Decisions 327–343 ms, round trip. |
| Refusing or abstaining (“can’t answer”) | emerging | OpenAI Decisions can refuse questions; most others always pick an answer. |
| Web-grounded decisions with citations | emerging | Parallel only, at 0.5–0.9 s. |
| Calibration that holds out of distribution | frontier | ECE 0.011 in-domain vs 0.107 out of distribution (Vals); overconfident choice/score answers (Beri). In the lab, decision-model ECE was 0.03 vs 0.08–0.12 for Claude’s stated p. |
| Cost per correct decision as the metric | frontier | Discussed by Vals and JevBench; no standard yet. |

## Claims we tested

| Claim | Source | Verdict | Our evidence |
| --- | --- | --- | --- |
| Some regressions show up in only some runs, so every eval task must run more than once. | [Building agents: when to fold subagents into your main agent loop](https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop) | Supported | Supported on folding too. In ADR 0010 Experiment 1 the folded loop passed one task in 1 of 3 reps that it otherwise failed and failed another in 2 of 3, and the subagent design had the same pattern; a single rep would have flipped both verdicts. Earlier, in System One, Opus skipped approval on the CRM upload in one of two runs and Jev skipped the résumé email once; only the board-deck miss replicated. Every lab now records 2–3 runs per cell. |
| Put hard limits, validation and approval gates in tools and the harness, not in the prompt; put procedure in skills. | [Building agents: when to fold subagents into your main agent loop](https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop) | Supported | Narrow facts with the approval policy in code skipped no needed asks, while one broad prompt question let decision models skip some (System One). Replicated on 40 agent actions: Jev and Luna answering five facts, with the policy in code, missed no action that needed approval; Haiku asked one broad question and let one through (agents Experiment 3). Harness approval modes were skipped or untested when run unattended, so isolation had to come from outside the harness. |

The full ledger: https://stackassay.com/findings.md

## Timeline

- 2025-10-15: Claude Haiku 4.5 ($1/$5 per MTok)
- 2026-03-13: vLLM P-EAGLE parallel speculative drafting
- 2026-09-15: TypeSafe launches Jev, “the first System One model,” with a $40M seed
- 2026-09-20: LiteLLM and Beri publish independent Jev benchmarks
- 2026-09-22: GPT-6 Luna released
- 2026-09-29: OpenAI announces the Decisions API at DevDay
- 2026-10-01: Perplexity opens its Decisions API and open-weight decider
- 2026-10-06: OpenAI Decisions public beta; Vals evaluation of Jev
- 2026-10-07: Claude Haiku 5.5 for classification and routing
- 2026-10: Parallel Decisions API (22 or 25 Oct; sources differ)
- 2026-11-03: JevBench v1.8.7

## Risks

- Calibration drifts out of distribution; “no hallucination” only means the output is schema-valid.
- Decision APIs are previews with no SLA, deprecation policy or (for OpenAI) published price.
- Instructions planted in the state can steer the decision (prompt injection).
- Most benchmarks use frontier-model labels or sealed sets, so accuracy claims are hard to check. The lab’s own 40 labels come from one author.
- Through the Claude Code CLI, the fast tier is not fast (≈1.9 s p50). By direct API Haiku is ≈0.87 s p50 with a 2–3 s tail; only decision models stayed under 0.7 s at p90.
- Decision models read wording literally. Both scored 25–45% on “did the user explicitly ask for this specific action”. Question design has to be tested per model.
- Shipped System One needs an outside API key (OpenRouter or the vendor), unlike the subscription-backed labs.

## Open questions

- Is Jev’s context 32k or 64k, and is access waitlisted or open?
- Does fencing untrusted text (a separate state field marked as quoted content) stop Jev following injected instructions?
- Are there credible on-device latency numbers for typed decisions?
- Would criteria that define “explicitly asked” by example fix the decision models’ literal reading, or is it a model limit?
- Does decomposition help on our tasks? Two runs gave no reliable winner at n = 40; the single question was already at 95%.

## Sources

- [Jev on Cloudflare AI Gateway](https://developers.cloudflare.com/ai-gateway/models/typesafe/jev/), Cloudflare docs (docs): The contract is state plus named questions typed as yes/no, choice or score; it returns probabilities, confidence and a pinned model version.
- [Models built to do one thing well](https://www.deeplearning.ai/the-batch/models-built-to-do-one-thing-well), The Batch (DeepLearning.AI) (report): Jev is transformer-based but not autoregressive and trained with RL for calibrated decisions; lists imitators.
- [Independent evaluation of Jev](https://vals.ai/blogs/independent-evaluation-of-jev), Vals.ai, 6 Oct 2026 (benchmark): Ties the frontier on claim verification, last on LegalBench; best and worst calibration depending on domain.
- [Jev in the Auto Router](https://docs.litellm.ai/blog/jev-auto-router-benchmark), LiteLLM, Sep 2026 (benchmark): Jev p50 127 ms vs Haiku 4.5 688 ms; 95% vs 74% correct tier on author-labelled cases.
- [Calibration, decomposition and shadow eval](https://www.beri.net/article/typesafe-jev-typed-decision-model-calibration-decomposition-shadow-eval), Beri, Sep 2026 (research): Atomic questions lift Jev from 62.6% to 95.0%; confidence is overconfident out of distribution.
- [OpenAI Decisions API and GPT-6 Luna](https://www.orcarouter.ai/blog/openai-decisions-api-gpt-6-luna), OrcaRouter, Oct 2026 (report): POST /v1/decisions on gpt-6-luna; output free; ~150 ms claimed; Every’s editorial check comparison.
- [Decisions API](https://parallel.ai/blog/decisions-api), Parallel (product): Web-grounded decisions with citations and an MCP tool; counts 15+ decision vendors.
- [Claude Haiku 5.5](https://platform.claude.com/docs/en/models/haiku-5-5/overview), Anthropic docs (docs): Fast tier for classification, extraction and routing at $0.10/$0.50 per MTok.
