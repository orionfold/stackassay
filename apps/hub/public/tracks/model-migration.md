---
title: "Model migration: the assay"
url: https://stackassay.com/tracks/model-migration/
updated: 2026-11-29
publisher: Stack Assay
license: https://creativecommons.org/licenses/by/4.0/
---


# Model migration

What breaks when the model under your product is replaced. Research as of 2026-11-29. Lab with every recorded run: https://stackassay.com/labs/migration/

Text and data under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): quote it with a link to the page.

## Framing

Model vendors now retire models on dates. Anthropic gives at least 60 days’ notice and its Claude 4 models lasted 12 to 15 months; six widely used models from three vendors stop answering between 30 November 2026 and 14 January 2027. Each vendor names a successor and publishes a guide to what changes, and each guide says to test before switching. This track asks what that test has to do. It sends the same calls to a retiring model and its named successor, several times each, and asks which losses are real and which are noise.

## Findings

### The same pass rate hid eight lost cases

Gemini 2.5 Flash passed 79.5% of its trials on the lab’s 100 calls and its named successor, Gemini 3.5 Flash-Lite, passed 80.0%. Under that average, 8 cases the old model passed on all four trials failed on all four with the new one, 7 others were fixed and 4 became unsteady. Six of the eight were triage answers where one typed field changed, such as urgency read as normal where the old model said low. A team that compared one pass rate would have switched.

### One run of each model blamed the successor for the old model’s noise

GPT-5 nano and Gemini 2.5 Pro each passed only some of their four trials on 16 of the 100 cases. One run of GPT-5 nano beside one run of GPT-6 Luna showed 5 to 9 cases apparently lost, depending on which two runs were paired. Four trials a side left 2. For Gemini 2.5 Flash the one-run count was 9 or 10 and the real count 8, so the same method that overstates one switch is about right for another, and a single run cannot say which.

### A better model overall still broke two calls

GPT-6 Luna passed 90.8% of trials against GPT-4o mini’s 72.3% and fixed 20 cases. It still lost two on every trial, the same two it lost against GPT-5 nano. Asked to summarise or send a file it was given by id, it called the file search tool first. Both older models called the right tool every time. The loss is a habit of the new model, the report names both cases, and the fix belongs in the tool descriptions before the switch.

### A rewritten prompt won back every lost case and lost a new one

A model rewrote the system prompt for each of the two successors that got a no-go, and each successor answered the same calls four more times. Shown the lost cases, the rewrite won back all 10 on every trial. Shown only the prompt, the tools and the new model’s name, it won back 6. GPT-6 Luna lost nothing after either rewrite. Gemini 3.5 Flash-Lite passed 89.0% of its trials, up from 80.0%, and still got a no-go. The rewrite that won back its 8 lost cases failed another on every trial, one the old model always passed. A rewritten prompt is a change like the model swap, so the whole suite is replayed before it is accepted.

### Three current models passed within a point of each other, and no switch between them was clean

Claude Sonnet 5.5, Gemini 3.8 Flash and GPT-6.1 Terra passed 96.3%, 97.0% and 96.3% of their trials on the same 100 calls. Of the six switches between them, five got a no-go, each losing one or two cases the other model passed every time. The sixth got a go and still sends a prefilled answer the new model rejects. A tie on pass rate is made of different cases, so a switch between vendors is replayed like any other.

### Two of the three pairs that got a go send a request the new model rejects

A case every model passed was sent again with one request feature added, 20 features, four trials, eleven models. Three successors rejected a prefilled answer with an error on every trial, and Claude Sonnet 5.5 also rejected a forced tool. Two of the three pairs that got a go on behaviour carry one of these. A reply limit of 60 tokens returned nothing usable on five models, because thinking used the limit. Raising the limit fixed every one of those. Asking for less thinking fixed some. Three request rules, each replayed on the models that broke, fixed all 8 breaks they answer on every trial. A go on answers says nothing about a request the new model refuses, so the requests a product sends belong in the cases.

### A gateway accepted settings the vendor’s own API rejects

One gateway accepted six sampling settings on every call to all eleven models. They were temperature, top_p, the two penalties, a seed, a stop sequence, and temperature with tools. Sent to two vendors’ own APIs, Claude Haiku 5.5 and Sonnet 5.5 rejected temperature and top_p with an error, with tools and without, and rejected a stop sequence of two line breaks. Anthropic’s API has no seed or penalty setting to send. Gemini 3.8 Flash and 3.5 Flash-Lite on Google Cloud’s Vertex AI took every setting but the penalties, which they rejected. A team that tests through a gateway and ships on the vendor’s API meets these errors in production. Two trials a case, 56 calls.

### Three of six named successors got a go

Gemini 3.8 Flash (from 2.5 Pro), GPT-6.1 Terra (from GPT-5 mini) and Claude Sonnet 5.5 (from Sonnet 4.5) lost nothing on every trial, fixed 5 to 8 cases and were steadier than the models they replace. Gemini 3.5 Flash-Lite and GPT-6 Luna, from two older models, got a no-go. All eleven models, 4,400 calls, cost $8.60 by the provider’s records.

### Our Stack’s grading held under a second grader

The lab’s records were made and graded by the Model migration Stack, the product built from this track. A grader written for the lab from the suite’s checks alone, sharing no code with the Stack, graded all 4,400 stored answers again. The two agreed on every answer, sorted all 600 case comparisons the same way and reached the same six verdicts. The second grader was first checked on the suite’s own answers, passing all 100 expected answers and failing all 240 planted wrong ones. This checks the Stack’s reading of each answer, not the suite’s labels.

### The answer’s shape, cost and speed moved where the checks still passed

Claude Sonnet 4.5 and Gemini 2.5 Pro wrapped all 160 JSON answers in a code fence although the prompt asked for no other text. Sonnet 5.5 sent 142 bare and 18 inside prose, and Gemini 3.8 Flash fenced 12. A parser written around the fence breaks on the better model. The median cost of a call rose 56% from GPT-5 mini to GPT-6.1 Terra and 89% from Gemini 2.5 Flash to 3.5 Flash-Lite, fell 73% from Gemini 2.5 Pro to 3.8 Flash, and the median reply took twice as long from GPT-4o mini to GPT-6 Luna.

### Recent models were retired 12 to 18 months after release

On Anthropic’s deprecations page, Claude Sonnet 4, Opus 4, Opus 4.1 and Sonnet 4.5 each lasted 12 to 14 months from the date in their model id, on 60 to 62 days’ notice. Google lists Gemini 2.5 Pro and 2.5 Flash for shutdown 17.5 months after release and routes their requests to the successor from that day. OpenAI’s policy is at least six months’ notice for generally available models, and its GPT-4o snapshots lasted about 29 months.

### Most teams migrate after the model is gone

A September 2026 study of 22,555 commits in 17,703 open-source repositories found that 82% of migrations away from a retired model were committed after its shutdown date, and 89% under Anthropic’s 60 to 114 day notices against 13% under OpenAI’s one-year notice for the Assistants API. After the date the old model’s answers cannot be recorded, so there is nothing left to compare the new model with.

### The neutral test tools now have owners, and vendor tools port to the vendor’s own model

OpenAI announced it would buy Promptfoo in March 2026 and names it as the replacement for its own Evals product, which shuts on 30 November 2026. Humanloop closed when its team joined Anthropic. Langfuse, Arize Phoenix and W&B Weave belong to ClickHouse, Dynatrace and CoreWeave. The migration tools from Google, Amazon and Anthropic rewrite prompts for their own next model. No product we read sorts each case into noise or a real loss.

## Recommended stack

| Dimension | Layer | Pick | Why | Confidence |
| --- | --- | --- | --- | --- |
| Runtime | Replay runner | A small runner that sends recorded requests to a model endpoint and stores the answers. No sandbox, since it runs no code but its own | The whole lab was 4,400 plain requests; nothing in a migration check needs an agent or a container. | high |
| Contract | Case format | A case is the request as the product sends it (messages, tools, parameters) plus typed checks on the answer: fields, the tool called and its arguments, a refusal | Typed checks need no judge model, so the grade cannot drift with a judge between the old run and the new. | medium |
| Execution | The baseline | The retiring model’s answers stored as text beside the code, several trials a case, and graded again at report time | After the date they cannot be recorded, and 82% of migrations land after it. A check written later still grades them. | high |
| Protocol | Model access | Chat Completions, with an endpoint, key and price list per model, so the old model can sit on its vendor’s API and the candidate anywhere | All eleven models answered through it. OpenAI’s newest guides move tool calling to its Responses API, so this pick may age. | medium |
| Safety | Calling a loss | Four trials a side. A case is lost only when the old model passed every trial and the new one failed every trial; no verdict under three trials | One run showed 5 to 9 losses where 2 were real, and both GPT-5 nano and Gemini 2.5 Pro were unsteady on 16 of 100 cases. | medium |
| Model | The candidate | Treat the vendor’s named successor as a candidate to test, with one alternative beside it, never as the default | Three of six named successors got a no-go here, and two of the retiring models are routed to their successor automatically. | medium |
| Differentiator | Differentiator | A go or no-go that names each lost case, names the old model’s own noise, and reports shape, cost and speed beside the pass rate | No product we read does the first two, and the pass rate alone hid 8 lost cases. | bet |

Stack Assay sells a Stack built on this recommended stack: [Model migration Stack](https://stackassay.com/stacks/model-migration/). It runs as an arm in this track's lab and its results are published whether it wins or loses.

## Layers

| Layer | Example | Maturity | Experiment |
| --- | --- | --- | --- |
| Prompt porting to the successor | Google data-driven optimizer, Amazon Bedrock migration tool, Anthropic migrate command, DSPy | frontier | Experiment 4 |
| Noise told apart from a real loss | Repeats exist (Promptfoo, Braintrust, LangSmith, Inspect AI); no tool sorts cases by them | frontier | Experiment 2 |
| A baseline kept past the retirement date | EvalShift source baseline; stored experiments in eval platforms | emerging | Experiment 1 |
| Replay of recorded calls | LangSmith backtesting, Braintrust logs to datasets, PromptLayer backtests | emerging |  |
| Retirement tracking | Vendor deprecation pages, OpenAI shutdown_date field, LiteLLM alerts | converging |  |
| Typed checks and CI gates | Promptfoo assertions and exit codes, DeepEval metrics | converging | Experiment 1 |
| Vendor migration guides | Anthropic, OpenAI and Google each list what changes in the next model | standardized |  |

## Choice: What the new model is compared with

| Approach | What | Who | Strengths | Costs |
| --- | --- | --- | --- | --- |
| The old model, run again side by side | Both models answer the same inputs in one session | Google’s optimizer with a source model, Amazon Bedrock, vendor consoles | No stored data to manage | Works only while the old model still answers |
| The old model’s kept answers | Its answers recorded before the date, graded again whenever a check changes | EvalShift; this lab | Still works after the retirement, and a check written later grades it | Has to be recorded in time, several trials a case |
| Expected answers only | Each case has a right answer and the new model is graded alone | Promptfoo, DeepEval, most test suites | Simple, and no old model needed | Cannot tell a new loss from a case the old model also failed |

## Choice: How a loss is called

| Approach | What | Who | Strengths | Costs |
| --- | --- | --- | --- | --- |
| One run of each model | A case that passed before and fails now is a regression | A model id swap and one test run | Cheapest | Here it showed 5 to 9 losses where 2 were real |
| Several trials, lost on every one | A case is lost only when the old model passed every trial and the new one failed every trial | This lab | Names the old model’s noise; readable per case | Four times the calls, and a case failing three of four is unsteady, not lost |
| A confidence interval on the difference | Standard errors over repeated runs and a test on the gap | Inspect AI, Adding Error Bars to Evals | A stated error rate on the total | Speaks about the average, which here hid 8 lost cases |

## Players: the top five (as of 2026-11-29)

Breadth across the eight dimensions on shipped, documented features as of November 2026, for a team that must move a production feature off a model with a retirement date. Tools that only rewrite prompts for one vendor’s next model, or only alert on dates, sit outside the five. A cell says partly or unclear when the docs we read did not show the feature.

Stack Assay publishes software in this category. It is a Stack, a free, open-source (Apache 2.0) reference implementation of the recommended stack on this page. We do not rank it here. The records behind this track’s lab were made and graded with it, so the lab grades every stored answer a second time with its own grader (Experiment 6), and publishes every raw answer.

| Player | A baseline that outlives the old model | Replay of your own calls | Typed checks without a judge | Noise told apart from a real loss | A go or no-go and a CI gate | Prompt porting to the new model | Independence from model vendors | Retirement tracking |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [Promptfoo](https://github.com/promptfoo/promptfoo) | partial: Eval records export and import as JSON; no assertion compares an answer with a stored earlier one. | partial: Imports an OpenAI Evals JSONL export; a trace-to-test import was not documented. | leads: is-json with a schema, valid tool calls, tool-call F1, tool arguments and tool sequence. | partial: --repeat runs each test several times; no flaky-or-lost reading found. | yes: Exit code 100 on failure and a pass-rate threshold for CI. | partial: An optimize command improves one prompt for one provider. | partial: Calls every vendor’s models; owned by OpenAI since the deal announced 9 Mar 2026. | partial: Provider pages carry retirement notes; no alerts. |
| [EvalShift](https://www.evalshift.dev/) | leads: Captured traces are the source baseline; per-suite baselines on paid plans. | leads: A decorator captures prompts, tool calls and arguments and replays them on the target. | partial: Tool-routing checks are described; schema checks are not. | partial: “Paired statistics” (vendor); repeated runs per case not documented. | leads: A migration verdict of pass, conditional or fail, and a GitHub Action gate. | unclear: Not documented. | yes: Anthropic, OpenAI, Google and DeepSeek models; independent. | no: A blog post lists retirement dates; the product does not track them. |
| [Braintrust](https://www.braintrust.dev/) | yes: Experiments are stored; datasets are versioned and can be pinned. | yes: Logged requests go into datasets and run again on another model. | partial: Code scorers; ready-made typed tool-call checks not documented. | partial: trialCount repeats each input with summary statistics; no significance test found. | yes: A GitHub Action posts improvements and regressions against the baseline. | partial: Its Loop agent iterates on prompts; porting to a named model not documented. | yes: Independent; Starter free, Pro $249 a month. | no: None documented. |
| [LangSmith](https://docs.langchain.com/langsmith/evaluation-concepts) | yes: Experiments are kept per dataset. | yes: Converts real traces into examples; backtesting on historical data. | partial: Rule-based code evaluators; built-in typed tool-call checks not documented. | partial: num_repetitions with a mean and standard deviation across repetitions. | partial: pytest and Vitest integrations can assert a new version beats the baseline. | unclear: Not documented in the pages read. | yes: Independent; Developer free, Plus $39 a seat a month. | no: None documented. |
| [DeepEval](https://github.com/confident-ai/deepeval) | partial: Test runs are saved to a local SQLite file. | partial: Failing traces become goldens on the hosted Confident AI product. | yes: JSON Correctness, Tool Correctness, exact and pattern match. | unclear: Repeated runs per case not documented. | yes: deepeval test run fails a CI job; a regression-testing guide. | yes: GEPA, MIPROv2, SIMBA and COPRO optimizers, not tied to a model pair. | yes: Independent and open source. | no: None documented. |

### Dimensions

| Dimension | State of the art | Our coverage |
| --- | --- | --- |
| A baseline that outlives the old model | The retiring model’s real answers, stored so they can still be compared after it stops answering. EvalShift captures traces as a source baseline; eval platforms keep experiment outputs as a by-product. | measured: Experiment 1 grades stored answers from six retiring models, recorded before their dates. |
| Replay of your own calls | Production traces turned into test cases and sent to another model: LangSmith backtesting, Braintrust logs to datasets, PromptLayer backtests, EvalShift’s capture decorator. | researched: The lab replays a fixed suite of 100 requests, not a product’s logged traffic. |
| Typed checks without a judge | Assertions on JSON schema, the tool called and its arguments, and tool sequences (Promptfoo, DeepEval, Google’s computation-based metrics), so a grade does not drift with a judge model. | measured: Every case is graded on typed fields or the tool called; no judge model anywhere. |
| Noise told apart from a real loss | Repeated runs per case (Promptfoo --repeat, Braintrust trialCount, LangSmith repetitions, Inspect AI epochs with standard errors). No product we read sorts each case into flaky or truly lost. | measured: Experiment 2: four trials a side, and what one run of each would have shown. |
| A go or no-go and a CI gate | A named verdict for the switch (EvalShift’s pass, conditional or fail), or a failing exit code and pass-rate threshold in CI (Promptfoo, DeepEval, Braintrust’s pull request comments). | measured: Each pair gets go, no-go or no verdict, with the lost cases named. |
| Prompt porting to the new model | Rewriting prompts for the target model: Google’s data-driven optimizer with a source model, Amazon Bedrock’s migration tool, Anthropic’s migrate command, DSPy and DeepEval optimizers. | none: Not run yet. Experiment 4 is planned on the lost cases. |
| Independence from model vendors | Works across vendors and is not owned by one. Since 2025 Promptfoo went to OpenAI and Humanloop’s team to Anthropic; Langfuse, Phoenix and Weave now belong to infrastructure firms. | researched: Ownership read on each owner’s page; the lab ran three vendors’ pairs through one gateway. |
| Retirement tracking | Knowing the date before it arrives: vendor deprecation pages, the shutdown_date field in OpenAI’s models API, LiteLLM’s alerts 30 days and 1 day before a model with traffic retires. | researched: Dates read on the three vendors’ pages on 2026-11-29; no tracker was tested. |

### Why these five

- **Promptfoo** (OpenAI (MIT)): The broadest open-source test runner: typed assertions, repeats, CI exit codes and a prompt optimizer. OpenAI bought it in 2026 and names it as the replacement for its own Evals product.
- **EvalShift** (EvalShift (CLI Apache-2.0)): The one product whose headline is migration testing. It captures traces as a baseline, replays them on the target model and prints a migration verdict. Small and founder-run.
- **Braintrust** (Braintrust Data): An independent eval platform that turns logs into datasets, keeps every experiment and comments on pull requests with what regressed against a baseline.
- **LangSmith** (LangChain): Traces become examples, backtesting runs a new version against historical data, and repetitions report a standard deviation. Independent of the model vendors.
- **DeepEval** (Confident AI (Apache-2.0)): An open-source test framework with typed JSON and tool metrics, a CI command and four prompt optimizers, from an independent company.

### Others

- **Inspect AI (UK AI Security Institute, Meridian Labs)**: The best-documented statistics (epochs, reducers, standard errors) across more than 20 providers, but built for benchmarks, with no replay of your calls, gate or porting.
- **Langfuse, Arize Phoenix, W&B Weave**: Tracing platforms with datasets and stored experiments, now owned by ClickHouse, Dynatrace and CoreWeave; none documents repeats read as noise or a migration verdict.
- **Anthropic, OpenAI and Google migration guides**: Each vendor lists what changes in its next model and how to rewrite for it. They are the primary source on breaks, and none gives an independent verdict.
- **Google data-driven optimizer, Amazon Bedrock Advanced Prompt Optimization, Microsoft Foundry**: Prompt porting from a source model to a target inside one cloud; the old model must still be running, and the target is that cloud’s model.
- **DSPy**: Re-optimises prompts for a new model, for applications already written as DSPy programs.
- **LiteLLM**: The clearest retirement alerts (30 days and 1 day ahead, for models with traffic). It states that it does not switch models for you, and it does not test.
- **OpenRouter, Portkey**: Gateways that fall back or split traffic between models; a fallback fires on an error, not on a worse answer.
- **PromptLayer**: Backtests a new prompt version against logged requests; scoring is equality or similarity, and no migration verdict is documented.
- **OpenAI Evals, Humanloop, Helicone**: Gone or going. OpenAI shuts its Evals product on 30 Nov 2026, Humanloop was closed when its team joined Anthropic, and Helicone is in maintenance under Mintlify.
- **The Model Graveyard, llm-model-deprecation, llm-eol, deprecations-rss**: Community lists of retirement dates. Their contents were not checked.

### What the track still misses

- None of the five tools was run here. Their cells come from their own documentation, read on 2026-11-29.
- The lab replays a fixed suite, not a product’s logged calls, so capture from production is researched only.
- Prompt porting is not measured. The lab switched the model and left every prompt and tool description as it was.
- Single-turn calls only. Multi-turn agents, long documents, images and streaming are not in the suite.
- Silent re-routing, where a vendor serves a successor behind an unchanged model id, is not tested.

### Sources for the ranking

- [Anthropic model deprecations](https://platform.claude.com/docs/en/about-claude/model-deprecations)
- [OpenAI deprecations](https://developers.openai.com/api/docs/deprecations)
- [Gemini API deprecations](https://ai.google.dev/gemini-api/docs/deprecations)
- [OpenAI to acquire Promptfoo](https://openai.com/index/openai-to-acquire-promptfoo/)
- [Promptfoo command line and assertions](https://www.promptfoo.dev/docs/usage/command-line/)
- [EvalShift](https://www.evalshift.dev/)
- [Braintrust datasets](https://www.braintrust.dev/docs/guides/datasets)
- [LangSmith evaluation concepts](https://docs.langchain.com/langsmith/evaluation-concepts)
- [DeepEval regression testing in CI](https://deepeval.com/guides/guides-regression-testing-in-cicd)
- [Inspect AI scorers](https://inspect.aisi.org.uk/scorers.html)
- [LiteLLM model deprecation alerts](https://docs.litellm.ai/docs/proxy/alerts/model-deprecations)
- [Google data-driven prompt optimizer](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/learn/prompts/data-driven-optimizer)

## All players

| Player | Who | Category | Note |
| --- | --- | --- | --- |
| [Promptfoo](https://github.com/promptfoo/promptfoo) | OpenAI | Open-source test runner | Typed assertions, repeats and CI exit codes; OpenAI announced the acquisition on 9 Mar 2026. |
| [EvalShift](https://www.evalshift.dev/) | EvalShift | Migration testing | Captures traces as a baseline, replays on the target and prints a migration verdict; from $49 a month. |
| [Braintrust](https://www.braintrust.dev/) | Braintrust Data | Eval platform | Logs to datasets, stored experiments, regression comments on pull requests; Pro $249 a month. |
| [LangSmith](https://docs.langchain.com/langsmith/evaluation-concepts) | LangChain | Eval platform | Backtesting on historical traces; repetitions with a standard deviation. |
| [DeepEval](https://github.com/confident-ai/deepeval) | Confident AI | Open-source test framework | JSON and tool metrics, a CI command and prompt optimizers. |
| [Inspect AI](https://inspect.aisi.org.uk/) | UK AI Security Institute and Meridian Labs | Open-source eval framework | Epochs, reducers and standard errors across more than 20 providers. |
| [Data-driven prompt optimizer](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/learn/prompts/data-driven-optimizer) | Google | Vendor prompt porting | A source model option “should only be used for model upgrade or migration”; the target is a Google model. |
| [Advanced Prompt Optimization](https://aws.amazon.com/about-aws/whats-new/2026/05/amazon-bedrock-advanced-prompt-optimization-migration-tool/) | Amazon Bedrock | Vendor prompt porting | Launched 14 May 2026 for “migrating to a new model”, up to five Bedrock models at once. |
| [LiteLLM](https://docs.litellm.ai/docs/proxy/alerts/model-deprecations) | BerriAI | Gateway | Alerts 30 days and 1 day before a model with traffic retires; “does not switch models for you”. |
| [Claude Sonnet 5.5 migration guide](https://platform.claude.com/docs/en/models/sonnet-5-5/migration-guide) | Anthropic | Vendor guide | Lists the breaks: sampling parameters and prefill return errors, more refusals, about 30 percent more tokens. |

## Benchmark: Migrations committed after the model’s shutdown date

Source: [When the Model Retires, Kim (independent), September 2026](https://arxiv.org/abs/2609.31288). 22,555 commits in 17,703 open-source repositories.

|  | Migrated after shutdown (%), lower is better |
| --- | --- |
| All migrations off retired models | 82 |
| Under Anthropic’s 60 to 114 day notices | 89 |
| Under OpenAI’s one-year Assistants notice | 13 |

## Benchmark: The same model name, three months apart

Source: [How is ChatGPT’s behavior changing over time?, Chen, Zaharia and Zou (independent), July 2023](https://arxiv.org/abs/2307.09009). GPT-4 on identifying prime and composite numbers.

|  | Accuracy (%), higher is better |
| --- | --- |
| GPT-4, March 2023 snapshot | 84 |
| GPT-4, June 2023 snapshot | 51 |

## Benchmark: Months from release to retirement

Source: [Anthropic, OpenAI and Google deprecation pages, read 2026-11-29](https://platform.claude.com/docs/en/about-claude/model-deprecations) (published by a party with a stake in the result). Release taken from the date in the model id (Anthropic, OpenAI) or the page’s release column (Google).

|  | Life (mo), higher is better |
| --- | --- |
| GPT-4o mini (2024-07-18) | 29.9 |
| GPT-4.1 (2025-04-14) | 21 |
| Gemini 2.5 Pro and 2.5 Flash | 17.5 |
| Gemini 2.0 Flash | 15.8 |
| Claude Sonnet 4.5 | 14 |
| Claude Sonnet 4 and Opus 4 | 13 |
| Claude Opus 4.1 | 12 |

## Benchmark: Run-to-run variation at settings meant to be deterministic

Source: [Non-Determinism of “Deterministic” LLM Settings, Atil et al. (independent), 2024–25](https://arxiv.org/abs/2408.04667). Five models, eight tasks, ten runs each.

|  | Largest accuracy variation across runs (%), lower is better |
| --- | --- |
| Across ten identical runs | 15 |

## Experiments

- **Experiment 1, Verdicts: Is the named successor safe?** (built). On the same 100 calls, does the successor a vendor names lose any case the retiring model passed every time? https://stackassay.com/labs/migration/#named-successor
- **Experiment 2, Noise: One run or four?** (built). How many of the losses that one run of each model shows are still there after four trials a side? https://stackassay.com/labs/migration/#one-run
- **Experiment 3, Shape, cost and speed: What else moves?** (built). Where the checks still pass, how do the answer’s shape, the cost of a call and the time to answer change? https://stackassay.com/labs/migration/#shape-cost
- **Experiment 4, Porting: Does a prompt port fix it?** (built). How many lost cases does a rewritten system prompt win back, and does it break cases that held? https://stackassay.com/labs/migration/#prompt-port
- **Experiment 5, Signals: Which cheap signal predicts a loss?** (planned). Of a diff against kept answers, schema checks and a judge model, which flags the real losses with the fewest false alarms?
- **Experiment 6, Independence: Our Stack as an arm** (built). Graded again by the lab’s own grader, written separately, do the Stack’s 4,400 grades and six verdicts hold? https://stackassay.com/labs/migration/#stack-arm
- **Experiment 7, Requests: Does the request still run?** (built). One case every model passed, sent again with one request feature added: is it accepted, and does the answer still pass? https://stackassay.com/labs/migration/#request-breaks
- **Experiment 8, Switching vendor: What does switching vendor cost?** (built). Between current models of different vendors, on the same 100 calls, how many cases does the switch lose and which requests stop running? https://stackassay.com/labs/migration/#switch-vendor
- **Experiment 9, Run plan: How few calls settle a switch?** (built). Replayed on the 4,400 answers on file, how many of a candidate’s 400 calls does a verdict need, and what does one trial of every case already tell? https://stackassay.com/labs/migration/#run-plan

## Capabilities

| Capability | Maturity | Evidence |
| --- | --- | --- |
| Typed checks on structured answers and tool calls | converging | Promptfoo, DeepEval and Google ship them; every case here is graded this way. |
| Replaying recorded calls on another model | emerging | LangSmith, Braintrust, PromptLayer and EvalShift; researched here, not measured. |
| A baseline that survives the old model’s retirement | emerging | EvalShift frames it; platforms keep outputs as a by-product. Measured here on six retiring models (Experiment 1). |
| Telling noise from a real loss, case by case | frontier | No product we read does it. Here one run showed 5 to 9 losses where four trials showed 2 (Experiment 2). |
| Porting prompts to the successor | frontier | Vendor tools port to their own next model. Here a rewrite shown the lost cases won back 10 of 10 and one shown none won back 6, and each broke a case that held (Experiment 4). |

## Timeline

- 2023-07-18: Chen, Zaharia and Zou show GPT-4 changing between its March and June snapshots
- 2024-01-04: OpenAI’s older completion models stop answering, its first large forced retirement
- 2024-11-06: Anthropic retires Claude 1 and Claude Instant, its first retirements
- 2025-08: GPT-5’s launch removes GPT-4o from ChatGPT; after a backlash OpenAI restores it
- 2025-10-28: Claude Sonnet 3.5 is retired on 76 days’ notice
- 2026-01-16: ClickHouse acquires Langfuse
- 2026-03-09: OpenAI announces it will acquire Promptfoo
- 2026-05-14: Amazon Bedrock ships a prompt optimization and migration tool
- 2026-06-03: OpenAI gives notice that its Evals product shuts on 30 November, naming Promptfoo
- 2026-06-15: Claude Sonnet 4 and Opus 4 are retired, 13 months after release
- 2026-08-13: Dynatrace agrees to acquire Arize, maker of Phoenix
- 2026-09-25: A study of 17,703 repositories finds 82% of migrations land after the shutdown date
- 2026-11-29: This lab records six retiring models and their named successors on the same 100 calls
- 2026-11-30: Claude Sonnet 4.5 is retired; Gemini 2.5 Pro and Flash follow on 1 December, GPT-5 on 11 December

## Risks

- One suite of 100 single-turn calls in two shapes (a typed JSON answer, one tool among 30). Multi-turn agents, long documents and free-text quality are not measured.
- Four trials a side. A case that fails three of four is reported as unsteady, and more trials could move a few cases between unsteady and lost.
- The six verdicts are for a plain swap, with prompts and tool descriptions as written for the old model. Experiment 4 rewrote only the system prompt, once for each successor and each way, and the rewrite shown the lost cases is scored on the cases it saw.
- All models were called through one gateway (OpenRouter), not each vendor’s own API, with each model’s default reasoning settings. Only eight request cases of Experiment 7 were also sent to two vendors’ own APIs.
- The suite’s labels are ours. Ten triage cases failed on both models of one pair, which points at the label or the check as much as the models.
- The lab’s records were made and graded with the engine of the Stack built from this track. A second grader, written separately, agrees on every answer (Experiment 6), but the runs themselves were not repeated with other tooling.

## Open questions

- Does a rewritten tool description win back the tool cases a rewritten system prompt could not? How much do two rewrites of the same prompt differ?
- Which cheap signal (a diff against kept answers, schema checks, a judge model) flags the real losses with the fewest false alarms?
- How many trials are enough? Would eight a side move any verdict here?
- Do the same pairs behave differently on each vendor’s own API, or on multi-turn agent tasks?
- When a vendor routes a retired id to its successor, can a team detect the change from the answers alone?

## Sources

- [Model deprecations](https://platform.claude.com/docs/en/about-claude/model-deprecations), Anthropic (docs): At least 60 days’ notice; Sonnet 4.5 retires 30 Nov 2026 and Opus 4.5 on 22 Jan 2027.
- [Deprecations](https://developers.openai.com/api/docs/deprecations), OpenAI (docs): At least six months’ notice for generally available models; GPT-5, mini and nano shut on 11 Dec 2026, GPT-4o mini on 14 Jan 2027.
- [Gemini deprecations](https://ai.google.dev/gemini-api/docs/deprecations), Google (docs): Gemini 2.5 Pro and Flash shut on 1 Dec 2026 and their requests route to the successor.
- [When the Model Retires: An Empirical Study of LLM Migration in Open-Source Applications](https://arxiv.org/abs/2609.31288), Kim (research): 82% of migrations off retired models were committed after the shutdown date.
- [How is ChatGPT’s behavior changing over time?](https://arxiv.org/abs/2307.09009), Chen, Zaharia and Zou (research): GPT-4 went from 84% to 51% on one task between two snapshots.
- [(Why) Is My Prompt Getting Worse? Rethinking Regression Testing for Evolving LLM APIs](https://arxiv.org/abs/2311.11123), Ma, Yang and Kästner (research): Regression testing an LLM API needs new notions of correctness, brittleness and non-determinism.
- [Non-Determinism of “Deterministic” LLM Settings](https://arxiv.org/abs/2408.04667), Atil et al. (research): Accuracy varied by up to 15% across ten identical runs.
- [Adding Error Bars to Evals](https://arxiv.org/abs/2411.00640), Miller (research): How to put standard errors on an eval and compare two models.
- [RETAIN: Interactive Tool for Regression Testing Guided LLM Migration](https://arxiv.org/abs/2409.03928), Dixit et al. (research): With a regression-testing tool, users found twice as many errors as by hand (paper).
- [Prompt Migration: Stabilizing GenAI Applications with Evolving LLMs](https://arxiv.org/abs/2507.05573), Tripathi et al. (research): A structured prompt migration recovered the reliability lost to a model change (paper).
- [Claude Sonnet 5.5 migration guide](https://platform.claude.com/docs/en/models/sonnet-5-5/migration-guide), Anthropic (vendor) (docs): Sampling parameters and prefill return errors, more refusals, about 30 percent more tokens.
- [Upgrading to GPT-5.6 Sol](https://developers.openai.com/api/docs/guides/upgrading-to-gpt-5p6-sol.md), OpenAI (vendor) (docs): “Do not perform a blind model-string replacement.”
- [Migrate to the latest Gemini models](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/migrate), Google (vendor) (docs): “This type of regression testing is always required.”
- [OpenAI to acquire Promptfoo](https://openai.com/index/openai-to-acquire-promptfoo/), OpenAI (post): The leading open-source test runner joins a model vendor; it stays MIT licensed.
