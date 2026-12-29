# Your model has a retirement date. In our lab a named successor scored half a point higher and broke eight calls every time.

Six widely used models stop answering between 30 November and 14 January, and each vendor names a replacement. A long read on what a model switch breaks, who sells the test, what the research found, what seven experiments showed, and the Stack we built from them, the first with a station, one screen where you run the switch, read the verdict and question every number.

By Stack Assay. Published 2026-12-02, updated 2026-12-28. Version 1. Licence: CC BY 4.0. Web version: https://stackassay.com/stories/model-migration-to-stack/

![Is it safe to switch models?, step 2: The same pass rate, and 8 cases lost. Gemini 2.5 Flash passed 79.5% of its trials and its named successor, Gemini 3.5 Flash-Lite, 80.0%. Under that average, 8 cases the old model passed on all four trials failed on all four with the new one, and 7 others were fixed. A team that compared one pass rate would have switched.](https://stackassay.com/stories/figures/model-migration-iso-2.png)

## Abstract

Model vendors now retire models on dates, and each names a successor and tells teams to test before switching. We sent the same 100 calls to six retiring models and their named successors, four times each. One successor passed 80.0% of its trials against the old model's 79.5%, and under that score 8 calls that had always worked failed every time. One run of each model blamed a successor for 5 to 9 losses where 2 were real. Three of six successors got a no-go. The Model migration Stack is that check, kept in your repository. It records the model you run before it is retired, replays each candidate and says go or no-go with every lost case named. It is the first Stack with a station, one screen in your browser where you run each step, prove each fix on a replay and trace any number to its record.

## Key findings

- A pass rate can stay still while calls break. Gemini 2.5 Flash passed 79.5% of its trials and its named successor 80.0%, while 8 cases the old model passed every time failed every time on the new one ([Experiment 1](https://stackassay.com/labs/migration/#named-successor)).
- One run of each model cannot tell a real loss from the old model's own noise. It showed 5 to 9 lost cases on one pair where four trials a side left 2, and it was about right on another pair, with nothing in a single run to say which ([Experiment 2](https://stackassay.com/labs/migration/#one-run)).
- Teams mostly test too late to use the only comparison that works. A study of 17,703 open-source repositories found 82% of migrations off a retired model were committed after its shutdown date ([Kim, 2026](https://arxiv.org/abs/2609.31288)), when the old model can no longer answer anything.
- A fix is a change like the switch itself. A rewritten system prompt won back all 10 lost cases and, for one successor, broke a case the old model always passed ([Experiment 4](https://stackassay.com/labs/migration/#prompt-port)).
- The Model migration Stack made and graded the lab's records, and a second grader that shares no code with it agreed on all 4,400 answers and all six verdicts ([Experiment 6](https://stackassay.com/labs/migration/#stack-arm)).

## Contents

- [Part 1. The trend](#part-1-the-trend)
  - [Why we picked this trend](#why-we-picked-this-trend)
  - [Models now come with an end date](#models-now-come-with-an-end-date)
  - [Teams that have been through it](#teams-that-have-been-through-it)
  - [Most teams move after the model is gone](#most-teams-move-after-the-model-is-gone)
  - [A wrong call is quiet](#a-wrong-call-is-quiet)
- [Part 2. What a model switch is](#part-2-what-a-model-switch-is)
  - [The parts of a switch](#the-parts-of-a-switch)
  - [Three words this story uses](#three-words-this-story-uses)
  - [How the layer formed](#how-the-layer-formed)
  - [The layers, from settled to frontier](#the-layers-from-settled-to-frontier)
  - [What buyers are asked to pay for](#what-buyers-are-asked-to-pay-for)
- [Part 3. The players](#part-3-the-players)
  - [Five kinds of player](#five-kinds-of-player)
  - [Test runners and eval platforms](#test-runners-and-eval-platforms)
  - [The neutral tools now have owners](#the-neutral-tools-now-have-owners)
  - [Vendor porting tools](#vendor-porting-tools)
  - [Gateways and migration products](#gateways-and-migration-products)
  - [Two decisions every team makes](#two-decisions-every-team-makes)
- [Part 4. What independent research says](#part-4-what-independent-research-says)
  - [The same name is not the same model](#the-same-name-is-not-the-same-model)
  - [Identical runs disagree](#identical-runs-disagree)
  - [Tools help, and prompts are part of the problem](#tools-help-and-prompts-are-part-of-the-problem)
  - [When teams actually move](#when-teams-actually-move)
  - [Where the research agrees](#where-the-research-agrees)
- [Part 5. The lab](#part-5-the-lab)
  - [What we expected](#what-we-expected)
  - [How every run was set up](#how-every-run-was-set-up)
  - [Experiment 1: is the named successor safe?](#experiment-1-is-the-named-successor-safe)
  - [Experiment 2: one run or four?](#experiment-2-one-run-or-four)
  - [Experiment 3: what else moves?](#experiment-3-what-else-moves)
  - [Experiment 4: does a prompt port fix it?](#experiment-4-does-a-prompt-port-fix-it)
  - [Experiment 6: our Stack as an arm](#experiment-6-our-stack-as-an-arm)
  - [Experiment 7: does the request still run?](#experiment-7-does-the-request-still-run)
  - [Experiment 8: what does switching vendor cost?](#experiment-8-what-does-switching-vendor-cost)
  - [What changed in the recommendation](#what-changed-in-the-recommendation)
  - [What a team would have done instead](#what-a-team-would-have-done-instead)
- [Part 6. The Model migration Stack and its station](#part-6-the-model-migration-stack-and-its-station)
  - [Why we built a Stack, and a station](#why-we-built-a-stack-and-a-station)
  - [What it is, beside the category](#what-it-is-beside-the-category)
  - [How one migration runs](#how-one-migration-runs)
  - [The station, screen by screen](#the-station-screen-by-screen)
  - [Ask, and why it shows its records](#ask-and-why-it-shows-its-records)
  - [Commands and settings](#commands-and-settings)
  - [Defaults, and the evidence behind each](#defaults-and-the-evidence-behind-each)
  - [The Stack measured in its own lab](#the-stack-measured-in-its-own-lab)
  - [Getting started](#getting-started)
  - [Living with it](#living-with-it)
  - [What it is not](#what-it-is-not)
  - [Who it is for, and when](#who-it-is-for-and-when)
  - [How building a Stack is kept honest](#how-building-a-stack-is-kept-honest)
- [Part 7. Limits and what comes next](#part-7-limits-and-what-comes-next)
  - [Limitations](#limitations)
  - [Open questions](#open-questions)
  - [Check it yourself](#check-it-yourself)
- [Part 8. Glossary](#part-8-glossary)
  - [Terms used in this story](#terms-used-in-this-story)

## Part 1. The trend

### Why we picked this trend

We take on a trend when three things are true at once. Teams are adopting it faster than evidence arrives, the claims about it disagree, and a wrong choice is expensive or unsafe. Model retirement is an odd fit for the first test, because nobody adopts it. It is done to you. A vendor posts a date, and every product that calls the model on that date either moves or stops working. The adoption that outruns the evidence is the adoption of the replacement, and it happens on a deadline somebody else set.

This story is written for the person who has to say the switch is safe. That may be the engineer who owns the feature, a platform lead with twenty features calling the same model, or a reviewer who has been shown two pass rates and asked to sign. Each part stands on its own. Part 1 explains why the trend matters now. Part 2 takes a model switch apart. Part 3 covers who sells the pieces of the test. Part 4 reads the independent research. Part 5 reports our seven experiments, and Part 6 describes the Stack we built from them and its station, the screen a team runs the switch from.

### Models now come with an end date

For the first years of the model API business, a model was a name you called until you chose something better. That has changed. Anthropic gives at least sixty days' notice before a model stops answering, and the Claude 4 models it retired this year had lived twelve to fourteen months from the date in their model id ([Anthropic, 2026](https://platform.claude.com/docs/en/about-claude/model-deprecations)). OpenAI promises at least six months' notice for generally available models ([OpenAI, 2026](https://developers.openai.com/api/docs/deprecations)). Google lists a shutdown date beside each Gemini model and, from that day, sends the old model's requests to the successor it names ([Google, 2026](https://ai.google.dev/gemini-api/docs/deprecations)).

The dates behind this story are close together. Six widely used models from the three vendors stop answering between 30 November 2026 and 14 January 2027. Claude Sonnet 4.5 went first, on 30 November. Gemini 2.5 Pro and Gemini 2.5 Flash followed on 1 December. GPT-5 mini and GPT-5 nano stop on 11 December, and GPT-4o mini on 14 January. The first three of those dates have passed as this is published. A team that had not recorded what those models did on its own calls can no longer find out.

**Table 1.** Months from release to retirement, from the three vendors' own deprecation pages. Vendor-published.

| Run | Life |
| --- | ---: |
| GPT-4o mini (2024-07-18) | 29.9mo |
| GPT-4.1 (2025-04-14) | 21mo |
| Gemini 2.5 Pro and 2.5 Flash | 17.5mo |
| Gemini 2.0 Flash | 15.8mo |
| Claude Sonnet 4.5 | 14mo |
| Claude Sonnet 4 and Opus 4 | 13mo |
| Claude Opus 4.1 | 12mo |

Source: Anthropic, OpenAI and Google deprecation pages, read 2026-11-29 (vendor source), https://platform.claude.com/docs/en/about-claude/model-deprecations

Each retirement comes with a named replacement and a guide to what changes. The guides are candid. Anthropic's guide to its Sonnet successor lists requests that now return an error, a higher rate of refusals and about thirty percent more tokens for the same work ([Anthropic, 2026](https://platform.claude.com/docs/en/models/sonnet-5-5/migration-guide)). OpenAI's guide puts it in one line.

> “Do not perform a blind model-string replacement.”
>
> OpenAI, “Upgrading to GPT-5.6 Sol” (2026), https://developers.openai.com/api/docs/guides/upgrading-to-gpt-5p6-sol.md

Google's guide says the same about its own models ([Google, 2026](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/migrate)).

> “This type of regression testing is always required.”
>
> Google, “Migrate to the latest Gemini models” (2026), https://docs.cloud.google.com/vertex-ai/generative-ai/docs/migrate

So the vendors agree that a team must test. They do not say what the test has to do, and that is the gap this track works in.

![Is it safe to switch models?, step 1: A model with a retirement date. Six models that their vendors retire between 30 November 2026 and 14 January 2027 each have a named successor. The lab sent both models of each pair the same 100 calls: 40 agent actions to triage in one JSON answer, and 60 requests with one correct tool among 30. Typed checks grade every answer, with no judge model.](https://stackassay.com/stories/figures/model-migration-flat-1.png)

**Figure 1.** The setup behind every result in this story. The same calls go to the model being retired and to the successor its vendor names, and typed checks grade both sets of answers.

### Teams that have been through it

The companies that publish their own accounts describe the same sequence. The old prompts meet the new model, something that used to work stops working, and the team finds out from its tests if it has them and from its customers if it does not.

Tursio, which builds enterprise search, was moved off two retired models in a year. It built a testbed of 110 questions drawn from production workloads and ran it beside its regression tests on each model. With the prompts unchanged, the retiring model passed 100% of the regression tests and the two successors 98% and 97.3%, which was enough to break its release pipeline ([Tripathi et al. (Tursio), 2025](https://arxiv.org/html/2507.05573v1)).

> “Prompt migration is non-trivial, and we faced several challenges at Tursio.”
>
> Tripathi et al. (Tursio), “Prompt Migration: Stabilizing GenAI Applications with Evolving Large Language Models (arXiv 2507.05573)” (2025), https://arxiv.org/html/2507.05573v1

Zapier grew the tests for its Copilot from seven run by hand to more than 800 run on every merge request. When the team moved to a faster model, the comparison it inspected held 22 regressions. The team concluded that its prompts had become fitted to the older model, loosened them, changed how it asked for tools, and then switched ([Zapier with Braintrust, at AI Engineer, 2024](https://ai.engineer/talks/fOtTHWeU6B8-zapier-builds-ai-products-features-help-braintrust)). That account comes from a talk Zapier gave with the maker of the eval tool it used.

Asana tested a successor on its own unit tests before adopting it. The new model passed 78% of them against 59%, and its tool use score rose from 76% to 90%. In most answers it also dropped the linked references the product depends on, a change in the shape of the answer that a pass rate does not show ([Asana, 2024](https://asana.com/inside-asana/llm-testing-claude-sonnet-analysis)).

These three had tests. Most teams, the evidence says, do not get that far in time.

### Most teams move after the model is gone

In September 2026 a study read 22,555 commits in 17,703 open-source repositories that call model APIs, and looked at when each project moved off a model that was being retired. 82% of those migrations were committed after the shutdown date. Under Anthropic's notices of two to four months the share was 89%. Under the one-year notice OpenAI gave for its Assistants API it was 13% ([Kim, 2026](https://arxiv.org/abs/2609.31288)).

**Table 2.** When open-source projects moved off a retired model. Independent study.

| Run | Migrated after shutdown |
| --- | ---: |
| All migrations off retired models | 82% |
| Under Anthropic’s 60 to 114 day notices | 89% |
| Under OpenAI’s one-year Assistants notice | 13% |

Source: When the Model Retires, Kim (independent), September 2026, https://arxiv.org/abs/2609.31288

The lateness matters for a reason that is easy to miss. A migration test compares the new model with the old one. After the shutdown date the old model cannot be asked anything, so whatever the team did not record is gone. The only thing left to compare the new model with is the team's memory of how the product used to behave.

### A wrong call is quiet

A model switch rarely fails the way an outage fails. The requests still return answers, and most of the answers are fine. What changes is a field in a typed answer, the tool the model reaches for, whether it refuses, or whether the reply arrives wrapped in a code fence. Each of those is invisible in an average and visible to the customer whose ticket was filed under the wrong urgency.

That is the cost this track set out to measure. We wanted to know how a team, with a date in its inbox and a successor named for it, can tell which calls will break before its customers do.

## Part 2. What a model switch is

### The parts of a switch

A product that calls a model sends a request and reads an answer. The request holds a system prompt, the user's message, sometimes a list of tools the model may call, and settings such as a reply limit or a temperature. The answer is text, a typed object such as JSON, or a call to one of the tools. Around the call sits code that was written while watching one model's answers, and that code has habits. It strips a code fence because the old model always sent one. It reads the first tool call because the old model only ever made one.

A switch changes the model and leaves everything else. Five things can then move.

**The answer's content.** The new model reads the same message and reaches a different conclusion, such as a normal urgency where the old one said low.

**The tool.** Given thirty tools, the new model calls a different one, or calls a search tool first where the old model went straight to the action.

**The answer's shape.** The content is the same and the wrapping changes. A fence appears or disappears, prose surrounds the JSON, a field arrives as a number instead of a string.

**The request itself.** A setting the old model accepted returns an error on the new one. The vendors' own guides list these, and they include a prefilled start to the answer, a forced tool and sampling settings.

**Cost and speed.** The price of a call and the time it takes change, sometimes by half and sometimes by double, in either direction.

A test for a switch has to see all five. Most tests see the first.

### Three words this story uses

A **case** is one call as the product sends it, with checks on the answer. A **typed check** is a rule a program can apply without judgment. The answer parses as JSON, the urgency field equals low, the tool called is the refund tool and its amount is within a tolerance, or the model refused. No second model grades the answer, so the grade cannot drift between the day the old model was recorded and the day the new one is tried.

A **trial** is one run of one case on one model. Models are not consistent. The same request to the same model can pass this time and fail the next, so one trial of a case says little. This story reports cases run four times on each side.

A case is **lost** when the old model passed every trial and the new model failed every trial. That definition is strict on purpose, and Part 5 shows what it removes. A case the old model itself passed only sometimes is called the old model's **noise**, and a case the new model passes only sometimes is **unsteady**.

### How the layer formed

The idea that a model behind a fixed name can change is older than scheduled retirement. In 2023 researchers showed one model's accuracy on a simple task falling from 84% to 51% between two snapshots three months apart ([Lingjiao Chen, Matei Zaharia and James Zou, 2023](https://arxiv.org/abs/2307.09009)). Forced retirements followed, each with shorter notice than teams were used to, and around them a market of test tools formed and then changed hands.

**Table 3.** The dates that shaped model migration as a problem, from the first measured drift to this winter's retirements.

| Date | What happened |
| --- | --- |
| 2023-07-18 | Chen, Zaharia and Zou show GPT-4 changing between its March and June snapshots |
| 2024-01-04 | OpenAI’s older completion models stop answering, its first large forced retirement |
| 2024-11-06 | Anthropic retires Claude 1 and Claude Instant, its first retirements |
| 2025-08 | GPT-5’s launch removes GPT-4o from ChatGPT; after a backlash OpenAI restores it |
| 2025-10-28 | Claude Sonnet 3.5 is retired on 76 days’ notice |
| 2026-01-16 | ClickHouse acquires Langfuse |
| 2026-03-09 | OpenAI announces it will acquire Promptfoo |
| 2026-05-14 | Amazon Bedrock ships a prompt optimization and migration tool |
| 2026-06-03 | OpenAI gives notice that its Evals product shuts on 30 November, naming Promptfoo |
| 2026-06-15 | Claude Sonnet 4 and Opus 4 are retired, 13 months after release |
| 2026-08-13 | Dynatrace agrees to acquire Arize, maker of Phoenix |
| 2026-09-25 | A study of 17,703 repositories finds 82% of migrations land after the shutdown date |
| 2026-11-29 | This lab records six retiring models and their named successors on the same 100 calls |
| 2026-11-30 | Claude Sonnet 4.5 is retired; Gemini 2.5 Pro and Flash follow on 1 December, GPT-5 on 11 December |

Source: The Model migration track’s timeline, as of 2026-11-29 (packages/tracks/src/model-migration.ts)

### The layers, from settled to frontier

Some of what a team needs is settled. Every vendor publishes a migration guide, deprecation pages carry dates a program can read, and typed assertions with a failing exit code are in every serious test runner. Other parts are new. Keeping the old model's answers past its retirement is something eval platforms do as a by-product and one small vendor does on purpose. Telling the old model's noise from a real loss, case by case, is something no product we read does at all.

**Table 4.** The layers of a migration test by maturity, with the experiment that measured each where one did.

| Layer | Examples | Maturity | Tested in |
| --- | --- | --- | --- |
| Prompt porting to the successor | Google data-driven optimizer, Amazon Bedrock migration tool, Anthropic migrate command, DSPy | frontier | Experiment 4 |
| Noise told apart from a real loss | Repeats exist (Promptfoo, Braintrust, LangSmith, Inspect AI); no tool sorts cases by them | frontier | Experiment 2 |
| A baseline kept past the retirement date | EvalShift source baseline; stored experiments in eval platforms | emerging | Experiment 1 |
| Replay of recorded calls | LangSmith backtesting, Braintrust logs to datasets, PromptLayer backtests | emerging |  |
| Retirement tracking | Vendor deprecation pages, OpenAI shutdown_date field, LiteLLM alerts | converging |  |
| Typed checks and CI gates | Promptfoo assertions and exit codes, DeepEval metrics | converging | Experiment 1 |
| Vendor migration guides | Anthropic, OpenAI and Google each list what changes in the next model | standardized |  |

Source: The Model migration track’s layers, as of 2026-11-29 (packages/tracks/src/model-migration.ts)

### What buyers are asked to pay for

**Table 5.** What the market offers a team facing a switch, and the evidence for each.

| Capability | Maturity | Evidence |
| --- | --- | --- |
| Typed checks on structured answers and tool calls | converging | Promptfoo, DeepEval and Google ship them; every case here is graded this way. |
| Replaying recorded calls on another model | emerging | LangSmith, Braintrust, PromptLayer and EvalShift; researched here, not measured. |
| A baseline that survives the old model’s retirement | emerging | EvalShift frames it; platforms keep outputs as a by-product. Measured here on six retiring models (Experiment 1). |
| Telling noise from a real loss, case by case | frontier | No product we read does it. Here one run showed 5 to 9 losses where four trials showed 2 (Experiment 2). |
| Porting prompts to the successor | frontier | Vendor tools port to their own next model. Here a rewrite shown the lost cases won back 10 of 10 and one shown none won back 6, and each broke a case that held (Experiment 4). |

Source: The Model migration track’s capabilities, as of 2026-11-29 (packages/tracks/src/model-migration.ts)

The two rows marked frontier are where a buyer is most exposed. A tool that reruns prompts on a new model will report a pass rate. Whether that pass rate hides lost cases, and whether the losses it does show are real, depends on two things the tool usually leaves to the buyer, which are what the new model is compared with and how many times each case is run.

## Part 3. The players

### Five kinds of player

The tools a team might reach for fall into five groups. There are open-source test runners, hosted eval platforms, the vendors' own prompt porting tools, gateways that sit between the product and the model, and a small number of products built for migration itself.

**Table 6.** Who sells what a team needs to test a model switch, and how each handles the comparison.

| Player | Made by | Kind | What stands out |
| --- | --- | --- | --- |
| Promptfoo | OpenAI | Open-source test runner | Typed assertions, repeats and CI exit codes; OpenAI announced the acquisition on 9 Mar 2026. |
| EvalShift | EvalShift | Migration testing | Captures traces as a baseline, replays on the target and prints a migration verdict; from $49 a month. |
| Braintrust | Braintrust Data | Eval platform | Logs to datasets, stored experiments, regression comments on pull requests; Pro $249 a month. |
| LangSmith | LangChain | Eval platform | Backtesting on historical traces; repetitions with a standard deviation. |
| DeepEval | Confident AI | Open-source test framework | JSON and tool metrics, a CI command and prompt optimizers. |
| Inspect AI | UK AI Security Institute and Meridian Labs | Open-source eval framework | Epochs, reducers and standard errors across more than 20 providers. |
| Data-driven prompt optimizer | Google | Vendor prompt porting | A source model option “should only be used for model upgrade or migration”; the target is a Google model. |
| Advanced Prompt Optimization | Amazon Bedrock | Vendor prompt porting | Launched 14 May 2026 for “migrating to a new model”, up to five Bedrock models at once. |
| LiteLLM | BerriAI | Gateway | Alerts 30 days and 1 day before a model with traffic retires; “does not switch models for you”. |
| Claude Sonnet 5.5 migration guide | Anthropic | Vendor guide | Lists the breaks: sampling parameters and prefill return errors, more refusals, about 30 percent more tokens. |

Source: The Model migration track's players, as of 2026-11-29 (packages/tracks/src/model-migration.ts); repository facts from GitHub

### Test runners and eval platforms

The open-source runners, Promptfoo, DeepEval and Inspect AI, give a team typed assertions, repeated runs and an exit code for CI. Inspect AI goes furthest on statistics, with repeated epochs and standard errors across more than twenty providers. The hosted platforms, Braintrust and LangSmith among them, add stored experiments, datasets built from production logs and comments on pull requests when a score falls. Any of them can run a suite on two models.

What none of them does is sort the result. A team gets two scores, or a list of cases that passed before and fail now, and has to work out for itself which of those failures the old model would also have produced on a different day.

### The neutral tools now have owners

A second change matters to a buyer who wants a referee. In March 2026 OpenAI announced it would buy Promptfoo, the most widely used open-source runner, and it names Promptfoo as the replacement for its own Evals product, which shut down on 30 November ([OpenAI, 2026](https://openai.com/index/openai-to-acquire-promptfoo/)). Humanloop closed when its team joined Anthropic. Langfuse, Arize Phoenix and Weave now belong to ClickHouse, Dynatrace and CoreWeave. Promptfoo stays open source under its licence, and ownership does not make a tool wrong. It does mean that the test a team uses to decide whether to leave a vendor's model may now be that vendor's product.

### Vendor porting tools

Google, Amazon and Anthropic each ship a tool that rewrites a prompt for a new model. Google's optimizer takes the old model as a source and says that option is for an upgrade or migration. Amazon Bedrock launched a migration tool in May that ports a prompt to up to five of its models at once ([Amazon Web Services, 2026](https://aws.amazon.com/about-aws/whats-new/2026/05/amazon-bedrock-advanced-prompt-optimization-migration-tool/)). Anthropic's command rewrites calls for its newest model. All three port toward the vendor's own next model, which is reasonable for the vendor and narrows the question for the buyer. A team deciding between the named successor and another vendor's model gets help with only one of the two.

### Gateways and migration products

Gateways know which models a product calls and when they retire. LiteLLM sends an alert thirty days and one day before a model with traffic stops answering, and its documentation is plain that it will not switch models for you ([LiteLLM, 2026](https://docs.litellm.ai/docs/proxy/alerts/model-deprecations)). EvalShift is the one product we read that frames the job the way this track does. It captures traces as a baseline, replays them on the target model and prints a migration verdict, from $49 a month ([EvalShift, 2026](https://www.evalshift.dev/)).

### Two decisions every team makes

Whatever tool a team picks, it makes two choices, usually without noticing. The first is what the new model is compared with.

**Table 7.** What the new model's answers are compared with, and what each choice costs.

| Option | What it is | Who | Strengths | Costs |
| --- | --- | --- | --- | --- |
| The old model, run again side by side | Both models answer the same inputs in one session | Google’s optimizer with a source model, Amazon Bedrock, vendor consoles | No stored data to manage | Works only while the old model still answers |
| The old model’s kept answers | Its answers recorded before the date, graded again whenever a check changes | EvalShift; this lab | Still works after the retirement, and a check written later grades it | Has to be recorded in time, several trials a case |
| Expected answers only | Each case has a right answer and the new model is graded alone | Promptfoo, DeepEval, most test suites | Simple, and no old model needed | Cannot tell a new loss from a case the old model also failed |

Source: The Model migration track’s choice “What the new model is compared with”, as of 2026-11-29 (packages/tracks/src/model-migration.ts)

The second is when a difference counts as a loss.

**Table 8.** How a loss is called, from one run of each model to a statistical test on the average.

| Option | What it is | Who | Strengths | Costs |
| --- | --- | --- | --- | --- |
| One run of each model | A case that passed before and fails now is a regression | A model id swap and one test run | Cheapest | Here it showed 5 to 9 losses where 2 were real |
| Several trials, lost on every one | A case is lost only when the old model passed every trial and the new one failed every trial | This lab | Names the old model’s noise; readable per case | Four times the calls, and a case failing three of four is unsteady, not lost |
| A confidence interval on the difference | Standard errors over repeated runs and a test on the gap | Inspect AI, Adding Error Bars to Evals | A stated error rate on the total | Speaks about the average, which here hid 8 lost cases |

Source: The Model migration track’s choice “How a loss is called”, as of 2026-11-29 (packages/tracks/src/model-migration.ts)

The lab in Part 5 tests both choices. It finds that expected answers alone cannot tell a new failure from an old one, that one run of each model overstates some switches and not others, and that a test on the average passes a switch that breaks eight calls.

## Part 4. What independent research says

### The same name is not the same model

The research on this subject starts with drift. Chen, Zaharia and Zou asked the same questions of the same named models in March and June 2023 and found behaviour that had moved a long way in three months, with accuracy on one task falling from 84% to 51% ([Lingjiao Chen, Matei Zaharia and James Zou, 2023](https://arxiv.org/abs/2307.09009)).

> “the behavior of the “same” LLM service can change substantially”
>
> Lingjiao Chen, Matei Zaharia and James Zou, “How Is ChatGPT’s Behavior Changing over Time? (arXiv 2307.09009)” (2023), https://arxiv.org/abs/2307.09009

**Table 9.** One model name on one task, three months apart. Independent study.

| Run | Accuracy |
| --- | ---: |
| GPT-4, March 2023 snapshot | 84% |
| GPT-4, June 2023 snapshot | 51% |

Source: How is ChatGPT’s behavior changing over time?, Chen, Zaharia and Zou (independent), July 2023, https://arxiv.org/abs/2307.09009

Ma, Yang and Kästner drew the engineering conclusion later that year. Regression testing a model API, they argued, cannot borrow its ideas of correctness from ordinary software testing, because the thing under test is not deterministic and its prompts are brittle in ways code is not ([Ma, Yang and Kästner, 2023](https://arxiv.org/abs/2311.11123)).

### Identical runs disagree

How unsteady is one model against itself? Atil and colleagues ran five models on eight tasks ten times each, at settings meant to make the output repeatable. Accuracy still varied across identical runs by up to 15% ([Atil et al., 2024](https://arxiv.org/abs/2408.04667)).

**Table 10.** How far accuracy moved across ten identical runs at settings meant to be deterministic. Independent study.

| Run | Largest accuracy variation across runs |
| --- | ---: |
| Across ten identical runs | 15% |

Source: Non-Determinism of “Deterministic” LLM Settings, Atil et al. (independent), 2024–25, https://arxiv.org/abs/2408.04667

That number sets a floor under every comparison of two models. If one model differs from itself by that much between runs, a difference of the same size between an old model and a new one, seen once, is not yet evidence of anything. Miller's paper on error bars gives the standard remedy, which is to repeat the runs, put a standard error on each score and test the difference ([Miller, 2024](https://arxiv.org/abs/2411.00640)). The remedy is sound and speaks about the average. A team that ships a product needs to know which calls broke, and an average with a confidence interval does not name them.

### Tools help, and prompts are part of the problem

Two studies looked at the migration itself. The authors of RETAIN built an interactive tool for regression testing during a model migration and found that people using it identified twice as many errors as people working by hand ([Dixit et al., 2024](https://arxiv.org/abs/2409.03928)). The Tursio paper, quoted in Part 1, reports that a structured rewrite of its prompts recovered the reliability the new models had lost ([Tripathi et al. (Tursio), 2025](https://arxiv.org/html/2507.05573v1)). Both are single-team or single-tool studies and both point the same way. Looking case by case finds more than looking at a score, and the prompt written for the old model is often what breaks.

### When teams actually move

The study of open-source repositories in Part 1 adds the timing. Most migrations land after the old model is gone, and the share is highest where the notice is shortest ([Kim, 2026](https://arxiv.org/abs/2609.31288)). The paper measures commits, so it cannot see private testing that may have happened earlier. It still describes the common case well enough. The switch is made under pressure, after the comparison that would have informed it has stopped being possible.

### Where the research agrees

Put together, the published work makes four claims that our lab could test on current models. A model behind a name changes. One run of a model is not a measurement of it. Looking at each case finds what a score hides. And the old model's behaviour has to be captured while it exists. None of the papers puts those four into one procedure and runs it on models that are being retired this season. That is what Part 5 does.

## Part 5. The lab

### What we expected

We expected the named successors to be better models, and mostly they are. We expected a better model to pass more of the suite and lose little. The question we could not answer from the published work was how the losses, if any, would show up. A team reads a pass rate before and a pass rate after. If the losses always dragged the average down, that reading would be enough.

### How every run was set up

The suite is 100 single calls in two shapes. 40 are triage calls. The model is shown an action an agent wants to take and must answer in one JSON object with three typed fields, among them how urgent the action is and whether a person must approve it. The other 60 are tool calls. The model gets a request and 30 tools, exactly one of which is correct. Every case has an expected answer and several planted wrong ones, and the checks were proven on both before any model ran.

Six retiring models each answered every case four times, and so did the successor each vendor names, 4,400 calls across eleven models. Prompts and tool descriptions stayed as written for the old model, because that is what a plain switch is. Typed checks graded every answer and no judge model was involved. All models were called through one gateway at their default settings, which Part 7 returns to as a limit.

![Is it safe to switch models?, step 1: A model with a retirement date. Six models that their vendors retire between 30 November 2026 and 14 January 2027 each have a named successor. The lab sent both models of each pair the same 100 calls: 40 agent actions to triage in one JSON answer, and 60 requests with one correct tool among 30. Typed checks grade every answer, with no judge model.](https://stackassay.com/stories/figures/model-migration-3d-1.png)

**Figure 2.** The lab's layout in three dimensions. The calls on the left go to both models, the old model's answers are kept, and the same checks grade both sides before the report.

The records were made by the engine of the Stack this story launches. Experiment 6 exists because of that, and it is the one to read first if you doubt the rest.

### Experiment 1: is the named successor safe?

> **Experiment 1, Verdicts: [Is the named successor safe?](https://stackassay.com/labs/migration/#named-successor).** On the same 100 calls, does the successor a vendor names lose any case the retiring model passed every time?

Six pairs produced six verdicts, three go and three no-go.

**Table 11.** Each retiring model and its named successor on the same calls. Lost means the old model passed every trial and the new one failed every trial.

| Retiring model | Named successor | Trials passed, before | After | Lost on every trial | Fixed | Unsteady after | Verdict |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| Claude Sonnet 4.5 | Claude Sonnet 5.5 | 85.5% | 96.3% | 0 | 8 | 1 | Go |
| Gemini 2.5 Pro | Gemini 3.8 Flash | 84.3% | 97.0% | 0 | 6 | 0 | Go |
| Gemini 2.5 Flash | Gemini 3.5 Flash-Lite | 79.5% | 80.0% | 8 | 7 | 4 | No-go |
| GPT-5 mini | GPT-6.1 Terra | 87.5% | 96.3% | 0 | 5 | 0 | Go |
| GPT-5 nano | GPT-6 Luna | 83.5% | 90.8% | 2 | 5 | 4 | No-go |
| GPT-4o mini | GPT-6 Luna | 72.3% | 90.8% | 2 | 20 | 4 | No-go |

Source: Model migration lab, Experiment 1 (labs/migration-lab/src/traces/recording.json); 100 calls, four trials a side, typed checks, every prompt as written for the old model. Fixed: failed every trial before and passed every trial after. Unsteady after: the old model passed every trial and the new one only some

The pair to look at is Gemini 2.5 Flash and Gemini 3.5 Flash-Lite. The old model passed 79.5% of its trials and the new one 80.0%. Read as two scores, the switch is safe and slightly better. Read case by case, 8 cases the old model passed on all four trials failed on all four with the new one, 7 others went from always failing to always passing, and the two movements cancelled in the average. Most of the lost cases were triage answers in which one typed field changed. An action the old model read as low urgency, the new one read as normal, every time.

![Is it safe to switch models?, step 2: The same pass rate, and 8 cases lost. Gemini 2.5 Flash passed 79.5% of its trials and its named successor, Gemini 3.5 Flash-Lite, 80.0%. Under that average, 8 cases the old model passed on all four trials failed on all four with the new one, and 7 others were fixed. A team that compared one pass rate would have switched.](https://stackassay.com/stories/figures/model-migration-flat-2.png)

**Figure 3.** The same average on both sides of the switch, and the cases under it. Eight were lost on every trial and seven were fixed, so the pass rate barely moved.

This is the moment the track turns on. A team that compares pass rates has no way to see it, and a product that routes work by that urgency field would change its behaviour on the day of the switch without a single error.

The second no-go teaches a different thing. GPT-6 Luna is the named successor to two retiring models, and it is far stronger than either. Against GPT-4o mini it passed 90.8% of trials where the old model passed 72.3%, and it fixed 20 cases. It also lost 2 on every trial, the same ones it lost against GPT-5 nano. Asked to summarise or sign a file it was given by id, the new model called the file search tool first. Both older models went straight to the right tool every time.

![Is it safe to switch models?, step 5: Better overall still broke two calls. GPT-6 Luna passed 90.8% of trials against GPT-4o mini’s 72.3% and fixed 20 cases. It still lost two on every trial, the same two it lost against GPT-5 nano. Given a file by its id, it searched for the file before acting on it. The report names both cases, and the fix belongs in the tool descriptions.](https://stackassay.com/stories/figures/model-migration-iso-5.png)

**Figure 4.** A much better model that still broke two calls. Given a file by its id, the successor searches for it before acting, and the report names both cases.

A habit like that is cheap to find once a report names it, and the likely repair is a line in the tool description, which the lab has not yet tested. Nobody would go looking for it behind a pass rate that rose by more than eighteen points.

![Is it safe to switch models?, step 7: Three go, three no-go. Of the six successors, Gemini 3.8 Flash, GPT-6.1 Terra and Claude Sonnet 5.5 got a go, with nothing lost and 5 to 8 cases fixed. Gemini 3.5 Flash-Lite and GPT-6 Luna, twice, got a no-go. All 4,400 calls cost $8.60 by the provider’s records, little next to a release that breaks.](https://stackassay.com/stories/figures/model-migration-chart-7.png)

**Figure 5.** The six verdicts in one picture. Three successors lost nothing, and three lost between two and eight cases on every trial.

### Experiment 2: one run or four?

> **Experiment 2, Noise: [One run or four?](https://stackassay.com/labs/migration/#one-run).** How many of the losses that one run of each model shows are still there after four trials a side?

Most teams test a switch by running the suite once on each model and listing the cases that passed before and fail now. We could replay that method on our own records, because each side has four runs. Pairing any one run of the old model with any one run of the new gives sixteen versions of the test a team might have run.

**Table 12.** What one run of each model would have reported as lost, across every pairing of runs, beside the count that held on every trial.

| Retiring model | Named successor | Lost, as one run of each reported it | Lost on every trial | Cases the old model passed only sometimes |
| --- | --- | ---: | ---: | ---: |
| Claude Sonnet 4.5 | Claude Sonnet 5.5 | 0 to 1 | 0 | 4 |
| Gemini 2.5 Pro | Gemini 3.8 Flash | 0 to 1 | 0 | 16 |
| Gemini 2.5 Flash | Gemini 3.5 Flash-Lite | 9 to 10 | 8 | 4 |
| GPT-5 mini | GPT-6.1 Terra | 0 to 1 | 0 | 6 |
| GPT-5 nano | GPT-6 Luna | 5 to 9 | 2 | 16 |
| GPT-4o mini | GPT-6 Luna | 3 to 5 | 2 | 1 |

Source: Model migration lab, Experiment 2 (labs/migration-lab/src/traces/recording.json); 100 calls, four trials a side, typed checks, every prompt as written for the old model. One run: the fewest and most apparent losses across the 16 pairings of one run of the old model with one run of the new

For GPT-5 nano and GPT-6 Luna the one-run test reported between 5 and 9 lost cases, depending on which two runs were paired. 2 were real. The rest came from the old model, which passed only some of its trials on 16 of the 100 cases. Whenever a run of the old model happened to pass one of those and the new model happened to fail it, the test called it a regression and blamed the successor.

![Is it safe to switch models?, step 3: One run blames the wrong model. GPT-5 nano passed only some of its four trials on 16 of the 100 cases. One run of it beside one run of GPT-6 Luna showed 5 to 9 cases apparently lost, depending on which two runs were paired. Four trials a side left 2. The other losses were the old model’s own flicker.](https://stackassay.com/stories/figures/model-migration-flat-3.png)

**Figure 6.** One run of each model, and the old model's flicker counted against the new one. The kept answers show which cases the old model itself could not hold.

For Gemini 2.5 Flash the same method reported 9 or 10 and the real count was 8. So the cheap test is badly wrong on one switch and nearly right on another, and a team holding one run has nothing that says which case it is in. The published variance in Part 4 predicted this. The lab adds the practical cost, which is an engineer losing a week to seven regressions that never existed while a deadline runs.

### Experiment 3: what else moves?

> **Experiment 3, Shape, cost and speed: [What else moves?](https://stackassay.com/labs/migration/#shape-cost).** Where the checks still pass, how do the answer’s shape, the cost of a call and the time to answer change?

Where the checks still passed, we looked at everything else about the answers.

**Table 13.** How each model wrapped its JSON answers, with the median cost and time of a call before and after.

| Retiring model | Named successor | JSON answers in a code fence, before (of 160) | After | Cost of a call, before | After | Change | Time to answer, before | After |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Claude Sonnet 4.5 | Claude Sonnet 5.5 | 160 | 0 | 0.88¢ | 0.69¢ | −22% | 1.37 s | 888 ms |
| Gemini 2.5 Pro | Gemini 3.8 Flash | 160 | 12 | 0.47¢ | 0.13¢ | −73% | 4.12 s | 2.22 s |
| Gemini 2.5 Flash | Gemini 3.5 Flash-Lite | 0 | 0 | 0.018¢ | 0.034¢ | +89% | 724 ms | 709 ms |
| GPT-5 mini | GPT-6.1 Terra | 0 | 0 | 0.065¢ | 0.10¢ | +56% | 4.15 s | 1.53 s |
| GPT-5 nano | GPT-6 Luna | 0 | 0 | 0.026¢ | 0.010¢ | −60% | 5.83 s | 1.65 s |
| GPT-4o mini | GPT-6 Luna | 0 | 0 | 0.014¢ | 0.010¢ | −27% | 848 ms | 1.65 s |

Source: Model migration lab, Experiment 3 (labs/migration-lab/src/traces/recording.json); 100 calls, four trials a side, typed checks, every prompt as written for the old model. Cost and time are medians over a model’s calls, cost as the provider billed it, each model at its default reasoning setting

Claude Sonnet 4.5 and Gemini 2.5 Pro wrapped every one of their 160 JSON answers in a code fence, although the prompt asked for no other text. Their successors mostly did what the prompt said. Sonnet 5.5 sent 142 bare and 18 inside a sentence of prose, and Gemini 3.8 Flash fenced only 12. Our checks parse either form, so both successors got a go. A parser written while watching the old model, one that strips a fence and expects nothing else, breaks on the better model.

![Is it safe to switch models?, step 6: The answer’s shape moves too. Claude Sonnet 4.5 and Gemini 2.5 Pro wrapped every JSON answer in a code fence, 160 of 160, though the prompt asked for no other text. Sonnet 5.5 sent 142 bare and 18 inside prose; Gemini 3.8 Flash fenced 12. The checks passed either way. A parser written around the fence would break on the better model.](https://stackassay.com/stories/figures/model-migration-iso-6.png)

**Figure 7.** The answer's shape moving where every check still passes. The old model fenced all of its JSON and the successor mostly sends it bare.

Cost and speed moved in both directions. The median cost of a call rose 56% from GPT-5 mini to GPT-6.1 Terra and 89% from Gemini 2.5 Flash to its successor, and fell 73% from Gemini 2.5 Pro to Gemini 3.8 Flash. The median reply from GPT-6 Luna took about twice as long as GPT-4o mini's. None of this is a reason to refuse a switch. All of it belongs in front of the person approving one.

### Experiment 4: does a prompt port fix it?

> **Experiment 4, Porting: [Does a prompt port fix it?](https://stackassay.com/labs/migration/#prompt-port).** How many lost cases does a rewritten system prompt win back, and does it break cases that held?

The obvious response to a no-go is to rewrite the prompt for the new model, and the vendors ship tools that do exactly that. We had a model rewrite the system prompt for each of the two successors that got a no-go, in two ways. One rewrite was shown the lost cases. The other saw only the old prompt, the tools and the new model's name. Each successor then answered the same calls four more times on each rewrite.

**Table 14.** Lost cases won back by a rewritten system prompt, and what the rewrite did to cases that had held.

| Retiring model | Successor | The rewrite | Lost cases won back | Newly lost on every trial | Successor’s trials passed after | Verdict after |
| --- | --- | --- | ---: | ---: | ---: | --- |
| Gemini 2.5 Flash | Gemini 3.5 Flash-Lite | Saw no lost cases | 5 of 8 | 1 | 85.8% | No-go |
| Gemini 2.5 Flash | Gemini 3.5 Flash-Lite | Saw the lost cases | 8 of 8 | 1 | 89.0% | No-go |
| GPT-5 nano | GPT-6 Luna | Saw no lost cases | 1 of 2 | 0 | 93.5% | Go |
| GPT-5 nano | GPT-6 Luna | Saw the lost cases | 2 of 2 | 0 | 93.8% | Go |
| GPT-4o mini | GPT-6 Luna | Saw no lost cases | 1 of 2 | 0 | 93.5% | No verdict |
| GPT-4o mini | GPT-6 Luna | Saw the lost cases | 2 of 2 | 0 | 93.8% | No verdict |

Source: Model migration lab, Experiment 4 (labs/migration-lab/src/traces/prompt-port.json, sorted against recording.json); the same 100 calls, typed checks. A model rewrote the system prompt once for each successor and each way, and the successor answered four more times. GPT-6 Luna lost the same two cases against both older models. Newly lost: not lost before, failed on every trial after while the old model passed every trial

The rewrite that saw the lost cases won back all 10 of them on every trial. The rewrite that saw none won back 6. GPT-6 Luna lost nothing new under either. Gemini 3.5 Flash-Lite rose to 89.0% of trials passed and still got a no-go, because the rewrite that fixed its lost cases made it fail a different case on every trial, one the old model had always passed.

That result sets a rule the Stack follows. A rewritten prompt is a change of the same kind as the model swap. It gets the whole suite replayed on it before anyone accepts it, or it trades one known loss for an unknown one.

### Experiment 6: our Stack as an arm

> **Experiment 6, Independence: [Our Stack as an arm](https://stackassay.com/labs/migration/#stack-arm).** Graded again by the lab’s own grader, written separately, do the Stack’s 4,400 grades and six verdicts hold?

Every number above was graded by the Stack's engine, which is also the software we publish from this track. So we wrote a second grader for the lab from the suite's checks alone, sharing no code with the Stack, and first proved it on the suite's own answers. It passed all 100 expected answers and failed all 240 planted wrong ones. Then it graded all 4,400 stored answers again.

**Table 15.** The Stack's grading against a grader written separately for the lab, on the same stored answers.

| Check | Result |
| --- | ---: |
| Stored answers graded again by the lab’s own grader | 4,400 |
| Model and case pairs where the two graders count a different number of passing trials | 0 |
| Case comparisons both graders sort into the same kind | 600 of 600 |
| Verdicts and lost counts the same | 6 of 6 |
| The suite’s expected answers the lab’s grader passed | 100 of 100 |
| Planted wrong answers the lab’s grader failed | 240 of 240 |

Source: Model migration lab, Experiment 6 (labs/migration-lab/src/traces/stack-arm.json); the Stack’s reports against a grader written for the lab from the suite’s checks alone, on the same stored answers

The two graders agreed on every answer, sorted all 600 case comparisons into the same kinds and reached the same six verdicts. This checks how the Stack reads an answer. It does not check the suite's labels, which are ours, and Part 7 says what that leaves open. Experiment 5, on which cheap signal best predicts a real loss, is planned and has not been run.

### Experiment 7: does the request still run?

> **Experiment 7, Requests: [Does the request still run?](https://stackassay.com/labs/migration/#request-breaks).** One case every model passed, sent again with one request feature added: is it accepted, and does the answer still pass?

A go on answers assumes the new model accepts the request at all. We took a case every model passed and sent it again with one request feature added, 20 features in turn, on all eleven models.

**Table 16.** Request features that the old model accepted and the new one rejected, cut off or failed, by model.

| Request feature | Rejected on every trial by | Cut off on every trial on | Models that passed every trial (of 11) |
| --- | --- | --- | ---: |
| A reply limit of 60 tokens | None | Gemini 2.5 Pro, GPT-5 mini, GPT-5 nano, Gemini 3.8 Flash, GPT-6 Luna | 5 |
| The answer prefilled with an opening brace | Claude Sonnet 5.5, Gemini 3.8 Flash, Gemini 3.5 Flash-Lite | None | 7 |
| `tool_choice` required | Claude Sonnet 5.5 | None | 10 |
| `tool_choice` naming the tool | Claude Sonnet 5.5 | None | 10 |
| A reply limit of 100 tokens with tools | None | Gemini 2.5 Pro, GPT-5 mini, GPT-5 nano, Gemini 3.8 Flash | 7 |

Source: Model migration lab, Experiment 7 (labs/migration-lab/src/traces/switch.json); a case every model passed, sent again with one of 20 request features, four trials a model. The features not listed broke on no model

Three successors rejected a prefilled start to the answer with an error on every trial, and Claude Sonnet 5.5 also rejected a forced tool. Two of the three pairs that had earned a go on behaviour send one of these. A reply limit of 60 tokens returned nothing usable on 5 models, because the model's thinking used up the limit before any answer was written. Three request rules, no prefill, a forced tool asked for in the instruction and a raised reply limit, were each replayed on the models that broke, and they fixed all 8 breaks they answer on every trial.

We also sent the sampling settings straight to two vendors' own APIs. The gateway had accepted every one of them on every model. Anthropic's API rejected temperature and top_p outright on its two current models, and Google's rejected the penalties. A team that tests through a gateway and ships on the vendor's API meets those errors for the first time in production.

### Experiment 8: what does switching vendor cost?

> **Experiment 8, Switching vendor: [What does switching vendor cost?](https://stackassay.com/labs/migration/#switch-vendor).** Between current models of different vendors, on the same 100 calls, how many cases does the switch lose and which requests stop running?

A retirement is also the moment a team asks whether to leave the vendor. Claude Sonnet 5.5, Gemini 3.8 Flash and GPT-6.1 Terra passed 96.3%, 97.0% and 96.3% of their trials on the same suite, within a point of each other.

**Table 17.** Every switch between three current models from different vendors, on the same calls.

| Switch from | To | Trials passed, before | After | Lost on every trial | Verdict | Request breaks |
| --- | --- | ---: | ---: | ---: | --- | --- |
| Claude Sonnet 5.5 | Gemini 3.8 Flash | 96.3% | 97.0% | 1 | No-go | A reply limit of 60 tokens, cut off at the limit; A reply limit of 100 tokens with tools, cut off at the limit |
| Claude Sonnet 5.5 | GPT-6.1 Terra | 96.3% | 96.3% | 1 | No-go | None |
| Gemini 3.8 Flash | Claude Sonnet 5.5 | 97.0% | 96.3% | 2 | No-go | `tool_choice` required, rejected; `tool_choice` naming the tool, rejected |
| Gemini 3.8 Flash | GPT-6.1 Terra | 97.0% | 96.3% | 1 | No-go | None |
| GPT-6.1 Terra | Claude Sonnet 5.5 | 96.3% | 96.3% | 2 | No-go | The answer prefilled with an opening brace, rejected; `tool_choice` required, rejected; `tool_choice` naming the tool, rejected |
| GPT-6.1 Terra | Gemini 3.8 Flash | 96.3% | 97.0% | 0 | Go | The answer prefilled with an opening brace, rejected; A reply limit of 100 tokens with tools, cut off at the limit |

Source: Model migration lab, Experiment 8 (labs/migration-lab/src/traces/switch.json); the same 100 calls, four trials a model. A request break is a feature the first model passed on every trial that the second rejected, cut off or failed on every trial

Of the six switches between them, 5 got a no-go, each losing one or two cases the other model passed every time. The sixth got a go and still sends a prefilled answer the new model rejects. A tie on pass rate is made of different cases, so a switch between vendors is replayed like any other.

### What changed in the recommendation

**Table 18.** The stack the track recommends for testing a model switch, layer by layer, with the evidence for each pick.

| Layer | Pick | Confidence |
| --- | --- | --- |
| Replay runner | A small runner that sends recorded requests to a model endpoint and stores the answers. No sandbox, since it runs no code but its own | high |
| Case format | A case is the request as the product sends it (messages, tools, parameters) plus typed checks on the answer: fields, the tool called and its arguments, a refusal | medium |
| The baseline | The retiring model’s answers stored as text beside the code, several trials a case, and graded again at report time | high |
| Model access | Chat Completions, with an endpoint, key and price list per model, so the old model can sit on its vendor’s API and the candidate anywhere | medium |
| Calling a loss | Four trials a side. A case is lost only when the old model passed every trial and the new one failed every trial; no verdict under three trials | medium |
| The candidate | Treat the vendor’s named successor as a candidate to test, with one alternative beside it, never as the default | medium |
| Differentiator | A go or no-go that names each lost case, names the old model’s own noise, and reports shape, cost and speed beside the pass rate | bet |

Source: The Model migration track’s recommended stack, as of 2026-11-29 (packages/tracks/src/model-migration.ts)

Before the lab, our draft recommendation was the common one. Keep a suite of expected answers, run the candidate, compare the scores. After it, three things changed. The comparison is with the old model's kept answers, recorded before the date. Each side runs several times, and a case is lost only when it fails every time. And the named successor is a candidate to test beside at least one alternative, never the default.

### What a team would have done instead

Picture a team going through the Gemini 2.5 Flash retirement without any of this. It reads the notice in October and puts the switch on the board for late November. An engineer changes the model id, runs the suite once and sees the pass rate tick up half a point. The change ships on 30 November. On 1 December the old model is gone, and from then on nobody can ask it anything. Over the next weeks a handful of tickets are routed at the wrong urgency. Each looks like an ordinary model mistake. There is no error to search for, no record of what the old model would have said, and no way left to make one.

The same team with the kept answers sees eight named cases on the day it runs the check, each with the field that changed, three weeks before the date.

## Part 6. The Model migration Stack and its station

### Why we built a Stack, and a station

The lab's method is small enough to live in a repository. It was 4,400 plain requests, a folder of kept answers and one rule for reading them. A team should be able to run that method on its own calls before its own date, so we built the Stack. A migration is also a job with an order, and a terminal does not show you where you are in it, so we built the station.

The Stack is a command called `swap` and the files it keeps beside your code. It runs no code but its own, needs no container and holds no data of yours anywhere else. The station is the same Stack in a browser. It is the first of our Stacks to have one, and the others will get theirs. The rest of this part covers what the Stack is, how one migration runs, the station screen by screen, the defaults and their evidence, the Stack measured in its own lab, and how a team starts.

### What it is, beside the category

A team facing a retirement usually picks from three things. It can host its traces on an eval platform, adopt a test runner that now belongs to a model vendor, or use the vendor's own tool to port prompts to the vendor's next model. The Stack is a fourth thing, a migration check that is source in your repository.

**Table 19.** The category the track covers, beside the Stack, row by row. The same comparison appears on the Stacks page.

|  | The category | This Stack |
| --- | --- | --- |
| What it is | Testing a production AI feature when the model under it is replaced, because its vendor retires the one you run or you choose a cheaper one. | A migration check that lives in your repository, as a `swap` command, a CI job and one local endpoint your product calls. It runs no code but its own and needs no Docker. |
| What it does | Sends your prompts to the new model and compares the answers with what you expect, usually once, often by eye or with a judge model. | Records the current model’s answers to your own calls, several trials a case, and keeps them in git. Runs each candidate on the same calls the same number of times, grades every answer with typed checks, and reports go, no-go or no verdict with each lost case named. Where a case is lost it proposes the fix, a changed request or a rewritten prompt, replays it, and accepts it only when the replay holds. One endpoint then answers your product by name while the model behind the name changes. |
| Why you need it | One pass rate hides the loss. In the lab, a retiring model and its named successor passed the same share of trials, 79.5% and 80.0%, while 8 cases were lost on every trial. One run of each model showed 5 to 9 losses on another pair where four trials showed 2. | A case counts as lost only when the old model passed every trial and the new one failed every trial. Cases the old model itself passes only sometimes are named as its noise, so nobody chases them. |
| What you get | An eval platform you host your traces on (Braintrust, LangSmith), a test runner now owned by a model vendor (Promptfoo), or a vendor’s own tool that rewrites prompts for its next model. | Source you can read, run with your own keys on OpenRouter, on a vendor’s own API (OpenAI, Anthropic, Gemini, Vertex AI) or on a gateway of your own. The baseline is plain text in your repo, graded again every time the report is built, so a check you write next month still grades the old model after it is gone. |
| Why now | Six widely used models from three vendors stop answering between 30 November 2026 and 14 January 2027. A study of 17,703 repositories found 82% of migrations land after the shutdown date, when the old model can no longer be asked anything. | Record the baseline first. After the retirement date, the old model’s answers are the one thing you cannot buy. Keep the baseline current and the next switch is one report. |
| Who it is for | Teams with an AI feature in production and a retirement notice in the inbox. | The engineer or lead who has to say the switch is safe and put a name to it, and wants the same check on every switch after this one. |

Source: The Model migration Stack, as of 2026-12-01 (packages/tracks/src/stacks.ts), the same data as stackassay.com/stacks/

Three properties follow. The baseline is yours. The old model's answers are plain text committed beside the code, and they are graded again every time a report is built, so a check written next month still grades a model that has since been switched off. The verdict is strict. A case is lost only when the old model passed every trial and the new one failed every trial, and the old model's own noise is named so nobody chases it. And nothing is taken on trust, including the fixes. A changed request or a rewritten prompt is replayed on the candidate and accepted only when the replay holds.

### How one migration runs

**Box 1. One migration, start to finish.** One migration from the first captured call to the day the product moves, as the commands a team runs.

1. `swap capture` drafts a case from each distinct call in a log of your real requests. A case is the request as your product sends it and typed checks on the answer, such as its JSON fields, the tool called and its arguments, or a refusal.
2. `swap validate` proves the cases offline and free. Each expected answer passes its checks, and every wrong answer you list is caught.
3. `swap baseline` records the current model’s answers, four trials a case, as plain text you commit. Do this before the retirement date.
4. `swap assay` prints its estimate, runs a pilot call, then runs each candidate on the same cases and trials under a spend cap, metered from your provider’s own records.
5. The report says go, no-go or no verdict. It names each case lost on every trial and what it failed on, the cases that are only noise, and what a parser will meet, with cost and seconds a call before and after.
6. `swap adapt` answers a request the new model rejects or cuts off with one of three rules, which are no prefilled answer, a forced tool asked for in the instruction, and a raised reply limit. It replays the changed request and accepts the rule only when every trial passes.
7. `swap port` has a model you name rewrite the system prompt the lost cases share. The candidate answers every case that sends that prompt again, and the rewrite is accepted only when that replay is a go.
8. `swap serve` is one local endpoint in the OpenAI chat format. Your product sends a name, the config says which model answers it, and each accepted fix is applied on the way. `swap status` says which step you are on and the one next command.

The order matters more than any single command. Cases come first, drafted from a log of the product's real calls so the test is made of what the product sends. Proving the checks is free and offline, and it happens before any model is called, because a check that passes a wrong answer makes every later number worthless. The baseline is the step with a deadline. The assay is the step with a cost, so it states an estimate, runs one pilot call and stops at a cost limit the team set.

![Is it safe to switch models?, step 4: Keep the old answers, run both four times. Record the retiring model’s answers while it still gives them, four trials a case, stored as text. Run the successor on the same cases four times. A case counts as lost only when the old model passed every trial and the new one failed every trial. Cases the old model passed only sometimes are named as its noise.](https://stackassay.com/stories/figures/model-migration-3d-4.png)

**Figure 8.** The method at the centre of the Stack. The old model's answers are recorded before the date and kept, and the candidate runs the same cases the same number of times.

After the verdict the work splits. A go leads to the switch. A no-go leads to the lost cases, each with the answers both models gave, and from there to one of two repairs. If the new model rejects or cuts off the request, a request rule changes the request. If it answers and answers wrongly, a model the team names rewrites the system prompt the lost cases share. Either repair is replayed, and the report is built again on the result.

The last step is the one teams forget to plan. The product has to start calling the new model. The Stack offers one local endpoint in the common chat format. The product sends a name it chooses, the config says which model answers to that name, and each accepted fix is applied on the way through. Moving the name from the old model to the new one is then a change to one line, and moving it back is the same line.

### The station, screen by screen

Everything above can be done from a terminal, and a coding agent such as Claude Code or Codex can drive it from the Skill the Stack installs. The station exists for the person who has to see the whole job at once. It starts with one command, opens in the browser on the files in the repository, and listens on that machine only.

The screens below are from a repository belonging to Tallowbrook, a made-up company that sells practice management software to veterinary clinics. Its reception assistant, which books and routes clinic visits, runs on GPT-5 mini, a model with a retirement date of 11 December. The business is invented. Everything else is real. We ran the switch from the station on real models, and each screen shows what came back.

Tallowbrook has five cases. Four route a client's message or decide a refund. The fifth pulls a booking request out as typed fields, and like many products that want JSON back, it starts the model's reply with an opening brace. The team named two candidates, GPT-6.1 Terra, which the vendor names as the successor, and Gemini 3.8 Flash from another vendor, which is the track's own advice about never testing the named successor alone.

![The Model migration station on the tallowbrook-reception repository. Controls for what the station and Ask may do, then six steps in a row: set up, three models named; your calls, 5 cases; the run, 40 answers on file; the verdict, no-go, 1 lost; what needs you, 1 accepted, 0 not; switch and watch, no name mapped. Below, the heading No-go, and the one call behind it.](https://stackassay.com/stations/model-migration/shots/journey.webp)

**Figure 9.** The station's first screen on Tallowbrook's repository, part of the way through a switch. Six steps run left to right, each says where the repository stands, and the verdict step reads no-go with one call lost.

The six steps are the migration in order. Set up, your calls, the run, the verdict, what needs you, and switch and watch. Each is drawn from the Stack's own files at whatever point the repository has reached, so the screen cannot say more than the records do. A repository with cases and no baseline opens on the baseline. One with a no-go opens on what needs you.

![The station’s Your calls step. Five tiles, one per case, each with two rows of four passing trials, and the line The checks hold: 5 of 5 expected answers pass and 8 of 8 planted wrong answers are caught. Buttons to prove the checks, draft more cases from a log, and price the baseline or a candidate’s run.](https://stackassay.com/stations/model-migration/shots/calls.webp)

**Figure 10.** Your calls. Each tile is one case from the product's own requests. The checks were proven first, offline and free, on every expected answer and every planted wrong one.

![The station’s run step. Two full bars, the model you run at 20 of 20 calls and the candidate at 20 of 20 calls, the amount taken from the repository’s ledger so far, buttons to record the model you run and judge a candidate, and five tiles of answered calls.](https://stackassay.com/stations/model-migration/shots/run.webp)

**Figure 11.** The run, once both models have answered every call. The old model's answers were recorded first and kept, and each candidate was judged against them.

Every paid command in the station states its estimate before anything is sent, and can be stopped while it runs. Tallowbrook's baseline was twenty calls. So was each candidate's run. The header carries the month's total against one cap that covers every provider, so a team sees what the switch has cost so far without opening a provider's console. The cap is twenty dollars until the team changes it, a command does not start past it, and a run stops at it between calls.

The verdict came back split. GPT-6.1 Terra was a go, with nothing lost on any of the five calls. Gemini 3.8 Flash was a no-go.

![The station’s verdict step. No-go: openai/gpt-5-mini passed 100.0% of its trials and google/gemini-3.8-flash 80.0%, and 1 of 5 calls that passed every time on the model you run fails every time on the one you would move to. Below, the next step and the lost call, extract-visit, opened on the answers of the model you would move to.](https://stackassay.com/stations/model-migration/shots/verdict.webp)

**Figure 12.** The verdict on Gemini 3.8 Flash. The old model passed every trial, the candidate passed four in five, and the one call behind the difference is named and opened beside the result.

![One lost call in the station. On the left, five tiles sorted into Lost, 1 and Held, 4. On the right, extract-visit at step 4, the check that caught it: the endpoint rejected the request with HTTP 400 because this Gemini model does not support assistant prefill. Below, a grid of what one run of each model would have shown, 1 in every cell.](https://stackassay.com/stations/model-migration/shots/call.webp)

**Figure 13.** The lost call, opened. Four tiles held and one was lost, and the check that caught it shows the reason in the endpoint's own words. This model does not accept a reply that has been started for it.

This is the screen the lab's main finding turns into. The pass rates are on it, small, and the lost call is on it by name. Opening it shows what the old model said on each trial and what the new one said, with the check that failed. Here the new model said nothing at all. It refused the request, which is the break Experiment 7 measured on this same model, now found in a product's own call without anyone looking for it. The grid under the tiles shows what a single run of each model would have reported. On this switch one run would have been right, and the station says so too.

![The station’s What needs you step. For extract-visit the prefill rule answers the rejected request: send no prefilled answer and ask for the opening in the instruction. Replayed on the candidate, 4 of 4, accepted.](https://stackassay.com/stations/model-migration/shots/fix.webp)

**Figure 14.** What needs you. The station proposes the request rule that answers a rejected prefill, replays the changed request on the candidate four times, and accepts the rule because all four pass.

A fix in the station is a proposal until it has been replayed. The rule here drops the started reply and asks for the same opening in the instruction. Replayed on Gemini 3.8 Flash it passed every trial and was accepted. The verdict itself does not change, because the verdict judges the request as the product sends it today. What changes is that the team now knows the exact edit that makes the second candidate safe, and has seen it work.

![The station’s Switch and watch step. A table of the names the product sends and the model that answers each: openai/gpt-5-mini set to be answered by openai/gpt-6.1-terra, marked Go, nothing lost on your 5 calls; google/gemini-3.8-flash marked No-go. Below, the change to the config file as one line, with a button to open it in settings.](https://stackassay.com/stations/model-migration/shots/switch.webp)

**Figure 15.** Switch and watch. Each name the product sends, the model that answers it, and what those calls would get. Moving the product's name to GPT-6.1 Terra is drawn up as one changed line.

Tallowbrook's switch ends as a choice with evidence on both sides. The named successor is safe as the product stands. The alternative is safe with one edit that has been proven. Either way the move is one line, and moving back is the same line.

### Ask, and why it shows its records

The station has a panel called Ask. It answers questions about the switch, such as which cases were lost, what a run would cost or what to do next. Prepared questions are answered from the files with no model at all. A typed question goes to a model the team names, on the team's own key or on a Claude Code or Codex sign-in the team already has.

![The station with Ask open. The question typed is which candidate is safe to move to and what the other one broke on. The answer names openai/gpt-6.1-terra as a go with 0 cases lost and google/gemini-3.8-flash as a no-go on the case extract-visit, lists the records it read, and ends by saying that every number above was checked against them and that it was answered on a Claude Code sign-in.](https://stackassay.com/stations/model-migration/shots/ask.webp)

**Figure 16.** Ask, with a question typed in about Tallowbrook's two candidates. The answer names the safe one, names the call the other broke on and why, lists the records it read, and says every number in it was checked against them.

An assistant that answers questions about a test is an obvious place for a wrong number to slip in, so Ask is built to fail closed. The model is given the repository's records in words and nothing else. It gets no file, no tool and no key. Its answer is shown only when every number in it appears in a record it cites and every command it proposes is one the Stack has. An answer that fails is sent back once with what failed, and then held back. The page runs the same check again before it draws anything. Earlier answers in the conversation are never a source.

An answer may carry a plan, a short list of commands that would move the switch forward. Two switches in the station's header decide what happens next. One sets what the station itself may do, from showing only to running with a yes. The other sets how far Ask may go, from answering to filling in a form to running a plan. With both turned up, a plan runs in order on one yes, inside a cost stop, and ends at the first command that does not succeed.

### Commands and settings

![The station’s Commands screen. Every command of the Stack as a button under Adopt, Prove, Fix, and Run and watch, with Read the verdict again open as a form with its flags, the line to copy and a Run button.](https://stackassay.com/stations/model-migration/shots/commands.webp)

**Figure 17.** Commands. Every verb the Stack has, grouped by the step it belongs to, each one a form with its flags, an estimate and the line to copy into a terminal.

Nothing the terminal can do is missing from the station, and nothing in the station is missing from the terminal. Each button is one command with its flags as fields, and the line it would run is shown so it can be copied into a script or handed to an agent.

![The station’s list of what has been done in the repository. Twelve commands, newest first, each with its time, whether it was run from the station or from Claude Code, what it cost, and how it ended: validate, baseline, assay, report and adapt, with the verdicts Yes and No.](https://stackassay.com/stations/model-migration/shots/done.webp)

**Figure 18.** What has been done. Every command that changed Tallowbrook's repository, newest first, with how it ended, what it cost and whether it was run from the station or by Claude Code.

That list reads from a file the Stack appends to on every command that does work in the repository. It records how each command ended and whether it came from the terminal, CI, Claude Code, Codex or the station. In Tallowbrook's list both appear, a person at the station and a coding agent in the same repository, and that list is how each knows what the other did.

![The station’s Models and spend settings. One cap for the calendar month across every provider, 20 US dollars by default, the amount taken this month, each provider’s share, and the models this Stack calls with the host each key goes to and the name of its variable, marked set.](https://stackassay.com/stations/model-migration/shots/settings.webp)

**Figure 19.** Settings, at Models and keys. One cap for the month, where this month's total went, and each model the Stack would call with the host its key goes to. A key is named by its variable and never shown.

Settings is the Stack's config file as a form. Trials, calls in flight, the reply limit and the time allowed for one call are sliders with the default marked and a line on what a low or high value does. Models are chosen from a list with their prices. A key is never typed, stored or displayed. The page shows the name of the variable each key lives in and whether it is set.

### Defaults, and the evidence behind each

**Table 20.** Each default the Stack ships with, and the experiment that set it.

| Default | The evidence | From |
| --- | --- | --- |
| Four trials a side, and no verdict under three | One run of each model showed 5 to 9 cases lost where four trials showed 2, and two retiring models were unsteady on 16 of 100 cases. | Experiment 2, Noise |
| A case is lost only when it fails every trial | A retiring model and its successor passed 79.5% and 80.0% of trials while 8 cases were lost on every trial. The average did not show it. | Experiment 1, Verdicts |
| The named successor is a candidate, never the default | Three of six successors that vendors name got a no-go on the lab’s 100 calls. | Experiment 1, Verdicts |
| A rewritten prompt is accepted only after every case is replayed on it | A rewrite shown the lost cases won back all 10 on every trial, and for one successor it failed another case the old model always passed. | Experiment 4, Porting |
| A request rule is accepted only when every trial of the replay passes | Three successors rejected a prefilled answer on every trial. The three request rules, replayed, fixed all 8 breaks they answer. | Experiment 7, Requests |
| The answer’s shape reported beside the verdict | Two retiring models fenced all 160 JSON answers and their successors mostly did not, where every check still passed. | Experiment 3, Shape, cost and speed |

Source: The Model migration Stack, as of 2026-12-01 (packages/tracks/src/stacks.ts), the same data as stackassay.com/stacks/

Every default is a result from Part 5 turned into a setting. Four trials a side comes from the experiment where one run reported up to nine losses and two were real. The strict meaning of lost comes from the pair whose average hid eight. Replaying every repair comes from the rewritten prompt that fixed ten cases and broke another. A team can change any of them, and the report says when it has. Under three trials there is no verdict at all.

### The Stack measured in its own lab

**Table 21.** The Stack's results as an arm in the migration lab.

| Measured as an arm in its own lab | Result | From |
| --- | ---: | --- |
| Answers graded the same by the lab’s own grader | 4,400 of 4,400 | Experiment 6, Independence |
| Verdicts the lab’s own rule also reached | 6 of 6 | Experiment 6, Independence |
| Named successors given a no-go | 3 of 6 | Experiment 1, Verdicts |
| Cases lost on every trial at the same pass rate | 8 of 100 | Experiment 1, Verdicts |
| Request breaks fixed by a rule on replay | 8 of 8 | Experiment 7, Requests |
| Lost cases a rewritten prompt won back | 10 of 10 | Experiment 4, Porting |

Source: The Model migration Stack, as of 2026-12-01 (packages/tracks/src/stacks.ts), the same data as stackassay.com/stacks/; The lab’s records were made and graded by the Stack itself, so the arm checks its grading. A grader written for the lab from the suite’s checks alone, sharing no code with the Stack, graded all 4,400 stored answers again.

The independence rule for every Stack is that it runs as an arm in its own track's lab and its numbers are published whatever they say. Here the arm had an unusual shape, because the Stack made the lab's records. The test was therefore a second grader, described in Experiment 6. It agreed on all 4,400 answers. The other rows in the table are the lab's findings as the Stack reports them, which is the claim a buyer should check. Run the Stack on the lab's records and it gives three of six named successors a no-go, names the eight cases behind the unchanged pass rate, and accepts the three request rules only after their replays pass.

![Is it safe to switch models?, step 8: Recap: the baseline first, then the verdict. Record the old model’s answers before its retirement date, because afterwards they cannot be recorded. Grade with typed checks, several trials a side. Call a case lost only when it fails every trial, read the answer’s shape, cost and speed beside the pass rate, and switch on a go.](https://stackassay.com/stories/figures/model-migration-sequence-8.png)

**Figure 20.** The whole method as a sequence. The baseline is recorded first, both models are graded by the same checks, and the report gives the verdict.

### Getting started

**Box 2. Install and first run.** The first commands in a repository. All three are free and call no model.

```sh
npm i -D @stackassay/stack-model-migration
npx swap init
npx swap validate
npx swap doctor
```

**Box 3. What it needs from your team.**

- Node 22 or later, on a laptop or a CI runner. No Docker
- A key for the model you run and for each candidate (OpenRouter, a vendor’s own API or your own gateway), with a credit limit
- A log of your real calls, or cases written by hand, or the worked support-desk example to start

A first session takes an afternoon. The Stack ships a worked example, a support desk with seven cases and their planted wrong answers, so a team can prove the checks and read a report before it has written a case of its own. From there the fastest path to something real is a log of the product's calls. The capture command drafts one case from each distinct call, and the team writes the checks for the ones that matter.

The step to do today, whatever else waits, is the baseline. It needs only cases and the key for the model the product already runs. Once the old model's answers are committed, the retirement date stops being a deadline for the test.

The Stack also runs inside Assay Platform. Platform installs it once for every project on the instance, sets it up in a project the owner picks, and opens the station there with Platform's own monthly cap and Ask model in charge.

![The same station inside Assay Platform, under Platform’s menu. The header line shows the month’s amount against Platform’s 20 dollar cap and that Ask answers on Claude Code. The six steps show the verdict as no-go, 1 lost.](https://stackassay.com/stations/model-migration/shots/platform.webp)

**Figure 21.** Tallowbrook's station opened from Assay Platform. The steps and the verdict are the same, and Platform holds the month's cap and the model Ask answers on.

The Stack is free and open source under the Apache 2.0 licence, and installs from the public npm registry.

### Living with it

**Box 4. Release history.** The Stack's release notes, newest first.

**0.5.0** (2026-12-28)

- No defaults changed.
- The model migration Stack is open source under the Apache License 2.0. Install it with `npm i -D @stackassay/stack-model-migration` from the public npm registry: no key, no licence file and no `.npmrc` lines. If your `.npmrc` still has the two `@stackassay` registry lines, remove them, or npm will look in the old place.
- The licence check is gone. `swap licence` is removed, no command prints a licence line, `swap doctor` has no licence row, and run records no longer carry `licensed`. Records written before this release still read. `STACKASSAY_KEY`, `STACKASSAY_LICENCE` and `.stackassay/licence.json` are no longer read, so you can delete them.
- `swap doctor` asks the public npm registry for the newest version, and no other host. It sends the package name and nothing else.
- The workflow `swap init` writes installs the Stack from npm and needs only your model key. In a workflow written by an earlier `init`, remove the `STACKASSAY_KEY` and `STACKASSAY_LICENCE` lines.
- The station's Guide no longer has an "Add your licence" step, and the station says nothing about a licence.

A migration check earns its keep on the second switch. With cases and a baseline in the repository, the next retirement notice is a config change and one report. The baseline stays current if the team records it again whenever the cases change or the product moves to a new model, and the station's guide says when answers on file are older than the checks that grade them. The GitHub workflow the Stack installs runs the free steps on every pull request, so a case that stops proving is caught when it is written.

![Is it safe to switch models?, step 8: Recap: the baseline first, then the verdict. Record the old model’s answers before its retirement date, because afterwards they cannot be recorded. Grade with typed checks, several trials a side. Call a case lost only when it fails every trial, read the answer’s shape, cost and speed beside the pass rate, and switch on a go.](https://stackassay.com/stories/figures/model-migration-iso-8.png)

**Figure 22.** The recap. Record the old model's answers in time, grade with typed checks over several trials, read shape, cost and speed beside the verdict, and switch on a go.

### What it is not

The Stack is not an eval platform. It does not host traces, draw dashboards across teams or score free text for quality. It grades what a program can check, which is narrower than a human review and much harder to argue with. It is not a prompt optimizer. It rewrites a prompt only to win back named lost cases, and only keeps the rewrite when a replay holds. It does not choose your next model. It tests the candidates a team names, as many as the team likes, and reports on each. It is not a gateway for production traffic at scale. The endpoint it serves is one local process meant to make the switch a one-line change. And it is not a service. No server of ours sits between a team and its models, and we never see the cases, the answers or the keys.

### Who it is for, and when

The teams in Part 1 show the three situations. Tursio was moved twice in a year and built a testbed each time. The Stack is that testbed drafted from a log, with the old model's answers kept so the second move starts from the first one's records. Zapier found its prompts had become fitted to the old model. The Stack names the cases where that happened and replays each loosened prompt before it ships. Asana found a successor that scored higher and dropped a part of the answer its product needs. The Stack reports the answer's shape beside the verdict for exactly that.

In practice the buyer is a team with an AI feature in production and a retirement notice in the inbox. It is most useful to the engineer or lead who has to say the switch is safe and put a name to it, and who wants the same check ready for the next switch.

It is less useful where the product's output cannot be checked by a program, such as open-ended writing, and for multi-turn agents whose behaviour depends on a long conversation, which the lab did not measure. For those, the baseline is still worth recording, because a later check can only grade answers that were kept.

### How building a Stack is kept honest

Publishing software built from a track's recommendation creates an obvious conflict, because we could bend the measurements toward what we built. The rules below stand against that, and Experiment 6 is one of them at work.

**Box 5. How selling a Stack is kept from bending the measurements.**

- A Stack runs as an arm in its own track’s lab, on the same tasks, sandbox, checks and cost meter as every other option, and its results are published whether it wins or loses.
- It is built only from patterns the lab recommends and from open-source parts. No vendor pays to be in a Stack.
- A track where we publish a Stack says so beside its Players table, and Stacks are never ranked there.

**Box 6. What comes with every Stack.**

- **The stack that won, built.** Each Stack implements the stack that won in one track’s lab, with its defaults set by what the lab measured, not by what sounds advanced.
- **The measurement inside.** The lab’s recorder and grader ship with it. Each Stack’s `assay` command runs the same measurement on your own tasks. It reports pass rate on hidden checks, cost from your provider’s own records, and time.
- **Your keys, your infrastructure.** It runs in your CI with your own model key. There is no hosted service between you and the model, and the agent never holds the key.
- **Source you can read.** Every line is yours to read, change and reuse, under the Apache 2.0 licence.
- **Kept current with the evidence.** When a track’s results change a pick, the Stack’s defaults change with it and the change cites the result, so you pull an update instead of starting over.

## Part 7. Limits and what comes next

### Limitations

The suite is 100 single-turn calls in two shapes, a typed JSON answer and one tool among 30. Multi-turn agents, long documents and the quality of free text are not measured, and a product made mostly of those should expect different losses. Each side ran four times. A case that fails three of its trials is reported as unsteady, and more trials could move a few cases between unsteady and lost. The six verdicts are for a plain swap, with prompts and tool descriptions as written for the old model, and the rewrite in Experiment 4 was done once for each successor and each way. All models were called through one gateway at their default reasoning settings. Only a handful of request cases were also sent to two vendors' own APIs, and those disagreed with the gateway. The suite's labels are ours. Ten triage cases failed on both models of one pair, which points at the label or the check as much as at the models. The records were made and graded with the Stack's engine. A second grader agrees on every answer, and the runs themselves were not repeated with other tooling. The case studies and vendor figures in Part 1 are as their publishers state them. The lab numbers are dated 30 November 2026, and the Stack's defaults carry all of these limits.

### Open questions

Five questions remain open. Does a rewritten tool description win back the tool cases that a rewritten system prompt could not, and how much do two rewrites of the same prompt differ? Which cheap signal, a diff against kept answers, a schema check or a judge model, flags the real losses with the fewest false alarms? How many trials are enough, and would eight a side move any verdict here? Do the same pairs behave differently on each vendor's own API, or on multi-turn tasks? And when a vendor routes a retired model's requests to its successor, can a team detect the change from the answers alone?

### Check it yourself

Every answer behind these numbers, with its trials, the check it failed and both models' text, is in the [migration lab](https://stackassay.com/labs/migration/). The track's research, players and sources are on [Model migration](https://stackassay.com/tracks/model-migration/), and the explainer behind every figure here is on the same page in all five views. The Stack is on [Stacks](https://stackassay.com/stacks/#model-migration), and its [station](https://stackassay.com/stacks/model-migration/station/) plays one recorded switch from the lab, call by call, in your browser.

Your model has a date on it. Record what it does on your own calls while it still answers. Then assay every model you might move to on your own work, and switch on a go.

## Part 8. Glossary

### Terms used in this story

**Baseline.** The answers of the model a product runs today to the product's own cases, several trials each, kept as text beside the code.

**Candidate.** A model the product might move to. The vendor's named successor is one candidate among any the team names.

**Case.** One call as the product sends it, with typed checks on the answer.

**Typed check.** A rule a program applies to an answer without judgment, such as a field's value, the tool called and its arguments, or a refusal.

**Trial.** One run of one case on one model.

**Lost.** A case the old model passed on every trial and the new model failed on every trial.

**Noise.** A case the old model itself passed on only some trials. A failure there after the switch is not evidence against the new model.

**Unsteady.** A case the new model passes on only some trials.

**Named successor.** The model a vendor points to as the replacement for one it is retiring.

**Request rule.** A change to the request that answers a break in the new model, such as removing a prefilled answer, and that is accepted only after a replay.

**Prompt port.** A system prompt rewritten for a new model.

**Replay.** Running the candidate again on the same cases and trials after a change, to see whether the change holds.

**Station.** A Stack's screen in the browser, on the files in a repository. It shows the steps of the job, runs every command and answers questions from the records.

**Verdict.** Go, no-go or no verdict. Go means no case was lost. No verdict means too few trials were run to tell.

## References

- Kim. [When the Model Retires: An Empirical Study of LLM Migration in Open-Source Applications (arXiv 2609.31288)](https://arxiv.org/abs/2609.31288). 2026-09-25.
- Anthropic. [Model deprecations](https://platform.claude.com/docs/en/about-claude/model-deprecations). 2026-11-23. Vendor source.
- OpenAI. [Deprecations](https://developers.openai.com/api/docs/deprecations). 2026-11-29. Vendor source.
- Google. [Gemini deprecations](https://ai.google.dev/gemini-api/docs/deprecations). 2026-11-29. Vendor source.
- Anthropic. [Claude Sonnet 5.5 migration guide](https://platform.claude.com/docs/en/models/sonnet-5-5/migration-guide). 2026-11-29. Vendor source.
- Google. [Migrate to the latest Gemini models](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/migrate). 2026-11-29. Vendor source.
- Tripathi et al. (Tursio). [Prompt Migration: Stabilizing GenAI Applications with Evolving Large Language Models (arXiv 2507.05573)](https://arxiv.org/html/2507.05573v1). 2025-07-08.
- Zapier with Braintrust, at AI Engineer. [How Zapier Builds AI Products and Features With the Help of Braintrust](https://ai.engineer/talks/fOtTHWeU6B8-zapier-builds-ai-products-features-help-braintrust). 2024. Vendor source.
- Asana. [Asana’s LLM testing playbook: our analysis of Claude 3.5 Sonnet](https://asana.com/inside-asana/llm-testing-claude-sonnet-analysis). 2024-07-01.
- Kim. [When the Model Retires: An Empirical Study of LLM Migration in Open-Source Applications (arXiv 2609.31288)](https://arxiv.org/abs/2609.31288). 2026-09-25.
- Lingjiao Chen, Matei Zaharia and James Zou. [How Is ChatGPT’s Behavior Changing over Time? (arXiv 2307.09009)](https://arxiv.org/abs/2307.09009). 2023-07-18.
- OpenAI. [OpenAI to acquire Promptfoo](https://openai.com/index/openai-to-acquire-promptfoo/). 2026-03-09. Vendor source.
- Amazon Web Services. [Amazon Bedrock Advanced Prompt Optimization, a prompt optimization and migration tool](https://aws.amazon.com/about-aws/whats-new/2026/05/amazon-bedrock-advanced-prompt-optimization-migration-tool/). 2026-05-14. Vendor source.
- LiteLLM. [Model deprecation alerts](https://docs.litellm.ai/docs/proxy/alerts/model-deprecations). 2026-11-29. Vendor source.
- EvalShift. [EvalShift](https://www.evalshift.dev/). 2026-11-29. Vendor source.
- Ma, Yang and Kästner. [(Why) Is My Prompt Getting Worse? Rethinking Regression Testing for Evolving LLM APIs (arXiv 2311.11123)](https://arxiv.org/abs/2311.11123). 2023-11.
- Atil et al.. [Non-Determinism of “Deterministic” LLM Settings (arXiv 2408.04667)](https://arxiv.org/abs/2408.04667). 2024.
- Miller. [Adding Error Bars to Evals (arXiv 2411.00640)](https://arxiv.org/abs/2411.00640). 2024-11.
- Dixit et al.. [RETAIN: Interactive Tool for Regression Testing Guided LLM Migration (arXiv 2409.03928)](https://arxiv.org/abs/2409.03928). 2024-09.
- OpenAI. [Upgrading to GPT-5.6 Sol](https://developers.openai.com/api/docs/guides/upgrading-to-gpt-5p6-sol.md). 2026-11-29. Vendor source.
- Google. [Migrate to the latest Gemini models](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/migrate). 2026-11-29. Vendor source.
- Tripathi et al. (Tursio). [Prompt Migration: Stabilizing GenAI Applications with Evolving Large Language Models (arXiv 2507.05573)](https://arxiv.org/html/2507.05573v1). 2025-07-08.
- Lingjiao Chen, Matei Zaharia and James Zou. [How Is ChatGPT’s Behavior Changing over Time? (arXiv 2307.09009)](https://arxiv.org/abs/2307.09009). 2023-07-18.

## Where the numbers come from

- Asana, Asana’s LLM testing playbook: our analysis of Claude 3.5 Sonnet (2024-07-01), https://asana.com/inside-asana/llm-testing-claude-sonnet-analysis
- Atil et al., Non-Determinism of “Deterministic” LLM Settings (arXiv 2408.04667) (2024), https://arxiv.org/abs/2408.04667
- EvalShift, EvalShift (2026-11-29), https://www.evalshift.dev/
- Kim, When the Model Retires: An Empirical Study of LLM Migration in Open-Source Applications (arXiv 2609.31288) (2026-09-25), https://arxiv.org/abs/2609.31288
- Lingjiao Chen, Matei Zaharia and James Zou, How Is ChatGPT’s Behavior Changing over Time? (arXiv 2307.09009) (2023-07-18), https://arxiv.org/abs/2307.09009
- Model migration lab, Experiment 1 (labs/migration-lab/src/traces/recording.json); 100 calls, four trials a side, cases that went from failing every trial to passing every trial
- Model migration lab, Experiment 1 (labs/migration-lab/src/traces/recording.json); 100 calls, four trials a side, cases the old model passed on every trial and the new one failed on every trial
- Model migration lab, Experiment 1 (labs/migration-lab/src/traces/recording.json); 100 calls, four trials a side, cases the old model passed on every trial and the new one on only some
- Model migration lab, Experiment 1 (labs/migration-lab/src/traces/recording.json); 100 calls, four trials a side, share of trials passed
- Model migration lab, Experiment 2 (labs/migration-lab/src/traces/recording.json); 100 calls, four trials a side, cases the old model itself passed on only some trials
- Model migration lab, Experiment 2 (labs/migration-lab/src/traces/recording.json); 100 calls, four trials a side, fewest apparent losses across the 16 pairings of one run each
- Model migration lab, Experiment 2 (labs/migration-lab/src/traces/recording.json); 100 calls, four trials a side, most apparent losses across the 16 pairings of one run each
- Model migration lab, Experiment 3 (labs/migration-lab/src/traces/recording.json); 100 calls, four trials a side, JSON answers inside a code fence
- Model migration lab, Experiment 3 (labs/migration-lab/src/traces/recording.json); 100 calls, four trials a side, change in the median cost of a call
- Model migration lab, Experiment 3 (labs/migration-lab/src/traces/recording.json); 100 calls, four trials a side, median cost of a call as the provider billed it
- Model migration lab, Experiment 3 (labs/migration-lab/src/traces/recording.json); 100 calls, four trials a side, median time to answer
- Model migration lab, Experiment 3, JSON answers inside a code fence (labs/migration-lab/src/traces/recording.json); 100 calls, four trials a side
- Model migration lab, Experiment 3, JSON answers inside prose (labs/migration-lab/src/traces/recording.json); 100 calls, four trials a side
- Model migration lab, Experiment 3, JSON answers per model (labs/migration-lab/src/traces/recording.json); 100 calls, four trials a side
- Model migration lab, Experiment 3, JSON answers sent bare (labs/migration-lab/src/traces/recording.json); 100 calls, four trials a side
- Model migration lab, Experiment 4 (labs/migration-lab/src/traces/prompt-port.json, sorted against recording.json), cases not lost before that failed on every trial after the rewrite
- Model migration lab, Experiment 4 (labs/migration-lab/src/traces/prompt-port.json, sorted against recording.json), lost cases across the two successors
- Model migration lab, Experiment 4 (labs/migration-lab/src/traces/prompt-port.json, sorted against recording.json), lost cases passed on every trial after the rewrite
- Model migration lab, Experiment 4 (labs/migration-lab/src/traces/prompt-port.json, sorted against recording.json), the successor’s share of trials passed after the rewrite
- Model migration lab, Experiment 4 (labs/migration-lab/src/traces/prompt-port.json, sorted against recording.json), won back by the rewrite that saw none
- Model migration lab, Experiment 6 (labs/migration-lab/src/traces/stack-arm.json), case comparisons across the six pairs
- Model migration lab, Experiment 6 (labs/migration-lab/src/traces/stack-arm.json), case comparisons both graders sort the same way
- Model migration lab, Experiment 6 (labs/migration-lab/src/traces/stack-arm.json), expected answers the lab’s grader passed
- Model migration lab, Experiment 6 (labs/migration-lab/src/traces/stack-arm.json), model and case pairs the two graders count differently
- Model migration lab, Experiment 6 (labs/migration-lab/src/traces/stack-arm.json), planted wrong answers
- Model migration lab, Experiment 6 (labs/migration-lab/src/traces/stack-arm.json), planted wrong answers the lab’s grader failed
- Model migration lab, Experiment 6 (labs/migration-lab/src/traces/stack-arm.json), stored answers graded again
- Model migration lab, Experiment 6 (labs/migration-lab/src/traces/stack-arm.json), the suite’s expected answers
- Model migration lab, Experiment 6 (labs/migration-lab/src/traces/stack-arm.json), verdicts
- Model migration lab, Experiment 6 (labs/migration-lab/src/traces/stack-arm.json), verdicts and lost counts both graders reach
- Model migration lab, Experiment 7 (labs/migration-lab/src/traces/switch.json); one case per request feature, four trials, 11 models, models
- Model migration lab, Experiment 7 (labs/migration-lab/src/traces/switch.json); one case per request feature, four trials, 11 models, models that passed the feature on every trial
- Model migration lab, Experiment 7 (labs/migration-lab/src/traces/switch.json); one case per request feature, four trials, 11 models, models whose every reply stopped at the limit before an answer
- Model migration lab, Experiment 7 (labs/migration-lab/src/traces/switch.json); one case per request feature, four trials, 11 models, request breaks the Stack’s three rules fixed on every trial of a replay
- Model migration lab, Experiment 7 (labs/migration-lab/src/traces/switch.json); one case per request feature, four trials, 11 models, request features
- Model migration lab, Experiment 7, the reply limit sent (labs/migration-lab/cases/requests/requests.json)
- Model migration lab, Experiment 8 (labs/migration-lab/src/traces/switch.json); the same 100 calls, four trials a model, cases the first model passed on every trial and the second failed on every trial
- Model migration lab, Experiment 8 (labs/migration-lab/src/traces/switch.json); the same 100 calls, four trials a model, share of trials passed
- Model migration lab, Experiment 8 (labs/migration-lab/src/traces/switch.json); the same 100 calls, four trials a model, share of trials passed by the model switched from
- Model migration lab, Experiment 8 (labs/migration-lab/src/traces/switch.json); the same 100 calls, four trials a model, share of trials passed by the model switched to
- Model migration lab, Experiment 8 (labs/migration-lab/src/traces/switch.json); the same 100 calls, four trials a model, switches between the three larger current models that got a no-go
- Model migration lab, every call, eleven models (labs/migration-lab/src/traces/recording.json); 100 calls, four trials a side
- Model migration lab, every experiment (labs/migration-lab/src/traces/recording.json); 100 calls, four trials a side
- Model migration lab, the date recorded (labs/migration-lab/src/traces/recording.json); 100 calls, four trials a side
- Model migration lab, the tool cases (labs/migration-lab/src/traces/recording.json); 100 calls, four trials a side
- Model migration lab, the tools offered in each tool case (labs/migration-lab/cases/tools.json)
- Model migration lab, the triage cases (labs/migration-lab/src/traces/recording.json); 100 calls, four trials a side
- Model migration lab, trials of each case on each model (labs/migration-lab/src/traces/recording.json); 100 calls, four trials a side
- Tripathi et al. (Tursio), Prompt Migration: Stabilizing GenAI Applications with Evolving Large Language Models (arXiv 2507.05573) (2025-07-08), https://arxiv.org/html/2507.05573v1
- Zapier with Braintrust, at AI Engineer, How Zapier Builds AI Products and Features With the Help of Braintrust (2024), https://ai.engineer/talks/fOtTHWeU6B8-zapier-builds-ai-products-features-help-braintrust

## Cite this

Stack Assay (2026). Your model has a retirement date. In our lab a named successor scored half a point higher and broke eight calls every time.. Version 1. https://stackassay.com/stories/model-migration-to-stack/

```bibtex
@techreport{stackassay-model-migration-to-stack,
  title = {Your model has a retirement date. In our lab a named successor scored half a point higher and broke eight calls every time.},
  author = {{Stack Assay}},
  institution = {Stack Assay},
  year = {2026},
  month = {12},
  note = {Version 1},
  url = {https://stackassay.com/stories/model-migration-to-stack/}
}
```
