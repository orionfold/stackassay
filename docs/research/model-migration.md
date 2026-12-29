# Research: Model migration (briefing, November 2026)

Compiled 2026-11-29. Structured data: `packages/tracks/src/model-migration.ts`; lab: `labs/migration-lab` (ADR 0041).

"Model migration" here means moving a production feature from a model its vendor is retiring to another model, and
knowing before the retirement date what breaks: answers that change, tool calls that go to a different tool, output
shapes a parser no longer reads, refusals, cost and speed. The track asks what a trustworthy check for that switch has
to do. Adjacent tracks: [System One models](system-one-models.md) covers choosing a fast model for typed decisions;
[Agent simulation](agent-simulation.md) measured the trial-to-trial noise this track builds on;
[Agent harnesses](agent-harnesses.md) covers the harness around a coding model, which this track holds fixed.

Numbers marked **(vendor)** are self-reported by a company selling the product; **(paper)** are authors' own numbers,
not reproduced by anyone; **(unverified)** could not be read on a primary page.

## Retirement dates, read on the vendors' own pages on 2026-11-29

Release dates are not on Anthropic's or OpenAI's deprecation pages; where a life in months is given, the release is
the date stamp in the model id. OpenAI's and Google's tables were read through a tool that condenses pages, so their
rows are as reported by it.

### Anthropic ([model deprecations](https://platform.claude.com/docs/en/about-claude/model-deprecations))

Policy, quoted: "at least 60 days' notice before model retirement for publicly released models." After retirement,
requests fail with a 404. Bedrock and Vertex set their own schedules.

| Model | Deprecated | Retired | Life (months) | Notice (days) | Named replacement |
| --- | --- | --- | --- | --- | --- |
| Claude Sonnet 3.5 (June 2024) | 2025-08-13 | 2025-10-28 | 16.3 | 76 | Sonnet 5.5 |
| Claude Sonnet 3.7 | 2025-10-28 | 2026-02-19 | 12.0 | 114 | Sonnet 5.5 |
| Claude Haiku 3.5 | 2025-12-19 | 2026-02-19 | 15.9 | 62 | Haiku 4.5 |
| Claude Haiku 3 | 2026-02-19 | 2026-04-20 | 25.4 | 60 | Haiku 4.5 |
| Claude Sonnet 4, Opus 4 | 2026-04-14 | 2026-06-15 | 13.0 | 62 | Sonnet 5.5, Opus 4.8 |
| Claude Opus 4.1 | 2026-06-05 | 2026-08-05 | 12.0 | 61 | Opus 4.8 |
| **Claude Sonnet 4.5** | 2026-09-30 | **2026-11-30** | 14.0 | 61 | Sonnet 5.5 |
| **Claude Opus 4.5** | 2026-11-23 | **2027-01-22** | 14.7 | 60 | Opus 5.5 |

Active models carry a "not sooner than" date (2027-10-07 for Haiku 5.5, 2027-09-28 for Sonnet 5.5). The same page
lists an API change. `temperature`, `top_p` and `top_k` are removed in API version `2026-10-21` and return a 400 error.

### OpenAI ([deprecations](https://developers.openai.com/api/docs/deprecations))

Policy, quoted: "Generally available models: At least 6 months." Specialized variants at least 3 months; preview
models "much shorter notice, such as 2 weeks". The models API has an optional `shutdown_date` field.

| Model | Notice | Shutdown | Named replacement |
| --- | --- | --- | --- |
| gpt-4o-2024-05-13, o4-mini, gpt-4.1-nano and others | 2026-04-22 | 2026-10-23 | GPT-5.6 Sol, Terra or Luna |
| **gpt-5, gpt-5-mini, gpt-5-nano**, o3 | 2026-06-11 | **2026-12-11** | GPT-6.1 Sol, GPT-6.1 Terra (mini), GPT-6 Luna (nano) |
| Evals dashboard, API and graders; `/v1/prompts` | 2026-06-03 | 2026-11-30 | Promptfoo (for Evals) |
| **gpt-4o (Aug and Nov 2024), gpt-4o-mini, gpt-4.1, gpt-4.1-mini** | 2026-10-14 | **2027-01-14** | GPT-6 Luna |

The GPT-4o and GPT-4.1 row shows 92 days between notice and shutdown, under the stated six months; whether an earlier
notice existed was not confirmed **(unverified)**. From the id date stamps, gpt-4o-mini lasted 29.9 months and gpt-4.1
21.0.

### Google ([Gemini deprecations](https://ai.google.dev/gemini-api/docs/deprecations))

The page lists a release date and the "earliest possible" shutdown date, and states no minimum notice.

| Model | Release | Shutdown | Named replacement |
| --- | --- | --- | --- |
| gemini-2.0-flash | 2025-02-05 | 2026-06-01 | Gemini 3.6 Flash |
| **gemini-2.5-pro** | 2025-06-17 | **2026-12-01** | Gemini 3.8 Flash; requests route to it from that day |
| **gemini-2.5-flash** | 2025-06-17 | **2026-12-01** | Gemini 3.5 Flash-Lite; requests route to it |
| gemini-3.5-flash, gemini-3.7-flash | 2026-05-19, 2026-08-13 | none | The endpoint already routes to 3.6 Flash and 3.8 Flash |

Google re-routes where the others return an error. A request to a retired id is answered by the successor with no
code change. Gemini 2.5 Pro's named successor is a Flash model.

## What the vendors say changes

| Guide | What it lists **(vendor)** |
| --- | --- |
| [Claude Sonnet 5.5 migration guide](https://platform.claude.com/docs/en/models/sonnet-5-5/migration-guide) | Forced tool use rejected with a 400; "Sampling parameters return an error"; "Prefill returns an error"; thinking on by default; it "declines in more categories than Claude Sonnet 5"; "About 30 percent more tokens"; escaping in tool call arguments can differ |
| [Upgrading to GPT-5.6 Sol](https://developers.openai.com/api/docs/guides/upgrading-to-gpt-5p6-sol.md), [Using GPT-6.2](https://developers.openai.com/api/docs/guides/latest-model) | "Do not perform a blind model-string replacement."; reasoning defaults to medium when omitted; for GPT-6.2 "tool calling requires Responses" and `temperature`, `top_p` and `logprobs` are omitted; "more concise and direct by default" |
| [Migrate to the latest Gemini models](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/migrate) | "This type of regression testing is always required."; sampling parameters no longer recommended; `thinking_budget` returns a 400 on Gemini 4; an "expected increase in reported token counts" |

## Independent evidence

| Source | Finding |
| --- | --- |
| [When the Model Retires](https://arxiv.org/abs/2609.31288) (Kim, 25 Sep 2026) | 22,555 commits in 17,703 open-source repositories. **(paper)** 82% (95% CI 79 to 84) of migrations away from retired models were committed after the shutdown date; 89% under Anthropic's 60 to 114 day notices against 13% under OpenAI's one-year Assistants notice; 94% hard-code model ids; 8% switch provider. |
| [How is ChatGPT's behavior changing over time?](https://arxiv.org/abs/2307.09009) (Chen, Zaharia, Zou, Jul 2023) | **(paper)** GPT-4's March 2023 snapshot identified primes at 84% accuracy and its June snapshot at 51%. The same model name behaved differently three months apart. |
| [(Why) Is My Prompt Getting Worse?](https://arxiv.org/abs/2311.11123) (Ma, Yang, Kästner, Nov 2023) | LLM APIs "are often updated silently and scheduled to be deprecated"; regression testing them needs different notions of correctness, prompt brittleness and non-determinism. |
| [Non-Determinism of "Deterministic" LLM Settings](https://arxiv.org/abs/2408.04667) (Atil et al., 2024, v5 2025) | **(paper)** Five models, eight tasks, ten runs: accuracy varied by up to 15% across identical runs. |
| [Adding Error Bars to Evals](https://arxiv.org/abs/2411.00640) (Miller, Nov 2024) | Formulas for standard errors on an eval, for comparing two models and for planning sample size. |
| [τ-bench](https://arxiv.org/abs/2406.12045) (Yao et al., Jun 2024) | Introduced pass^k, the share of tasks passed on all k trials; pass^8 under 25% in retail. |
| [RETAIN](https://arxiv.org/abs/2409.03928) (Dixit et al., Sep 2024) | **(paper)** With an interactive regression-testing tool for migration, users found twice as many errors as by hand. |
| [MUSCLE](https://arxiv.org/abs/2407.09435) (Echterhoff et al., Jul 2024) | Names "negative flips" (right before, wrong after) and cuts them by up to 40% with a compatibility adapter **(paper)**. |
| [Prompt Migration](https://arxiv.org/abs/2507.05573) (Tripathi et al., Jul 2025), [PromptBridge](https://arxiv.org/abs/2512.01420) (Wang et al., Dec 2025) | Prompt porting across models as a research topic; neither abstract carries a number. |

No documented incident reports of API breakage after a forced migration were found, only how-to posts. The largest
shutdown in the current cluster (GPT-4o, 2027-01-14) has not happened yet.

## Landscape

Ownership, read on the owner's page unless marked:

| Tool | Owner | Licence | Price |
| --- | --- | --- | --- |
| [Promptfoo](https://github.com/promptfoo/promptfoo) | OpenAI ([announced 2026-03-09](https://openai.com/index/openai-to-acquire-promptfoo/); "now part of OpenAI" in the README) | MIT | Community free; Enterprise custom |
| [EvalShift](https://www.evalshift.dev/) | Independent, founder-run | CLI Apache-2.0 | Local free; $49 and $199 a month |
| [Braintrust](https://www.braintrust.dev/pricing) | Braintrust Data | Proprietary | Free; Pro $249 a month |
| [LangSmith](https://www.langchain.com/pricing) | LangChain | Proprietary | Free; Plus $39 a seat a month |
| [DeepEval](https://github.com/confident-ai/deepeval) | Confident AI | Apache-2.0 | Free |
| [Langfuse](https://github.com/langfuse/langfuse) | ClickHouse (since January 2026) | MIT except `ee` | Free to $2,499 a month |
| [Arize Phoenix](https://github.com/Arize-ai/phoenix) | Dynatrace ([agreed 2026-08-13](https://www.dynatrace.com/news/press-release/dynatrace-to-acquire-arize/)) | Elastic 2.0 | Free |
| [Inspect AI](https://inspect.aisi.org.uk/) | UK AI Security Institute and Meridian Labs | MIT | Free |
| [LiteLLM](https://docs.litellm.ai/docs/proxy/alerts/model-deprecations) | BerriAI **(unverified today)** | MIT core | Free core |
| [Portkey](https://www.paloaltonetworks.com/company/press/2026/palo-alto-networks-completes-acquisition-of-portkey-to-secure-ai-agents) | Palo Alto Networks (completed 2026-05-29) | Open-source gateway | not read |
| Helicone | Mintlify (2026-03-03), maintenance mode | | |
| Humanloop | Closed; the team joined Anthropic | | |
| OpenAI Evals | Shuts 2026-11-30; OpenAI names Promptfoo | | |

The top five on the track's eight dimensions, with a cell per tool and the sources, are in
`packages/tracks/src/players/model-migration.ts`. In short:

- **EvalShift** is the only product found whose headline is migration testing, with a captured baseline, replay and a
  "Migration verdict". It documents no repeated trials, prompt porting or retirement alerts.
- **Promptfoo** has the strongest typed checks, a repeat flag and CI exit codes, and is now owned by a model vendor.
- **Braintrust** and **LangSmith** turn logs into datasets and keep experiments; both repeat runs and report summary
  statistics without sorting cases.
- **DeepEval** has typed JSON and tool metrics, a CI command and prompt optimizers.
- **Inspect AI** documents the statistics best (epochs, reducers, standard errors) and is built for benchmarks.
- The **vendors** own "migration" as documentation and prompt rewriting toward their own next model: Anthropic's
  `/claude-api migrate`, Google's optimizer with a `source_model`, Amazon Bedrock's migration tool (2026-05-14),
  Microsoft Foundry's process. Google's and Amazon's need the old model still running.
- **LiteLLM** alerts on retirement dates and "does not switch models for you".

## Gaps in the field

1. **A baseline that outlives the old model by design.** Platforms store outputs as a by-product; with 82% of
   migrations landing after shutdown, the answers needed for a comparison are usually gone.
2. **Noise told apart from a real loss.** Repeats exist everywhere; no product read sorts each case into flaky or
   lost against the old model's own run-to-run variation.
3. **Retirement dates joined to the test.** Alerts and tests live in different tools.
4. **Vendor-listed breaks as ready-made checks** (rejected parameters, refusals, token growth) per model pair.
5. **Silent re-routing** behind an unchanged model id is detected by no tool read.
6. **Neutral and whole.** Prompt porting is vendor-owned and one-way; the independent test tools mostly do not port.

## What the lab measured

Six retiring models and the successors their vendors name, the same 100 calls, four trials a side, 2026-11-29. The
reports are in `labs/migration-lab/reports/`, the raw answers in `labs/migration-lab/records/`.

| Pair | Trials passed, before to after | Lost on every trial | Unsteady now | Old model's noise | Fixed | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Gemini 2.5 Flash to 3.5 Flash-Lite | 79.5% to 80.0% | 8 | 4 | 4 | 7 | no-go |
| Gemini 2.5 Pro to 3.8 Flash | 84.3% to 97.0% | 0 | 0 | 16 | 6 | go |
| GPT-5 nano to GPT-6 Luna | 83.5% to 90.8% | 2 | 4 | 16 | 5 | no-go |
| GPT-4o mini to GPT-6 Luna | 72.3% to 90.8% | 2 | 4 | 1 | 20 | no-go |
| GPT-5 mini to GPT-6.1 Terra | 87.5% to 96.3% | 0 | 0 | 6 | 5 | go |
| Claude Sonnet 4.5 to 5.5 | 85.5% to 96.3% | 0 | 1 | 4 | 8 | go |

## Uncertain or conflicting

- OpenAI's GPT-4o and GPT-4.1 notice (92 days as displayed) against its six-month policy.
- Release dates for GPT-5 and o4-mini are not on the deprecations page, so no life in months is given for them.
- Close dates for the Promptfoo and Arize deals, and Humanloop's closing date, were not read on a primary page.
- Tool cells marked partly or unclear reflect the pages read; a feature may exist in docs not opened.
- Kim (2026) is one author's study of open-source repositories; closed-source products may migrate differently.
