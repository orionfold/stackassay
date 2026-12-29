---
slug: model-migration-to-stack
number: 5
title: Your model has a retirement date. In our lab a named successor scored half a point higher and broke eight calls every time.
subtitle: Six widely used models stop answering between 30 November and 14 January, and each vendor names a replacement. A long read on what a model switch breaks, who sells the test, what the research found, what seven experiments showed, and the Stack we built from them, the first with a station, one screen where you run the switch, read the verdict and question every number.
date: 2026-12-02
updated: 2026-12-28
version: 1
kind: Track to Stack
tracks: model-migration
stacks: model-migration
hero: model-migration iso 2
---

## Abstract

Model vendors now retire models on dates, and each names a successor and tells teams to test before switching. We sent the same {{num migration.cases}} calls to six retiring models and their named successors, {{num migration.trials}} times each. One successor passed {{num migration.flash.after}} of its trials against the old model's {{num migration.flash.before}}, and under that score {{num migration.flash.lost}} calls that had always worked failed every time. One run of each model blamed a successor for {{num migration.onerun.nano.min}} to {{num migration.onerun.nano.max}} losses where {{num migration.nano.lost}} were real. Three of six successors got a no-go. The Model migration Stack is that check, kept in your repository. It records the model you run before it is retired, replays each candidate and says go or no-go with every lost case named. It is the first Stack with a station, one screen in your browser where you run each step, prove each fix on a replay and trace any number to its record.

## Key findings

- A pass rate can stay still while calls break. Gemini 2.5 Flash passed {{num migration.flash.before}} of its trials and its named successor {{num migration.flash.after}}, while {{num migration.flash.lost}} cases the old model passed every time failed every time on the new one ([Experiment 1](/labs/migration/#named-successor)).
- One run of each model cannot tell a real loss from the old model's own noise. It showed {{num migration.onerun.nano.min}} to {{num migration.onerun.nano.max}} lost cases on one pair where {{num migration.trials}} trials a side left {{num migration.nano.lost}}, and it was about right on another pair, with nothing in a single run to say which ([Experiment 2](/labs/migration/#one-run)).
- Teams mostly test too late to use the only comparison that works. A study of {{num cite.kim-retires.repos}} open-source repositories found {{num cite.kim-retires.late}} of migrations off a retired model were committed after its shutdown date ({{cite kim-retires}}), when the old model can no longer answer anything.
- A fix is a change like the switch itself. A rewritten system prompt won back all {{num migration.port.lost}} lost cases and, for one successor, broke a case the old model always passed ([Experiment 4](/labs/migration/#prompt-port)).
- The Model migration Stack made and graded the lab's records, and a second grader that shares no code with it agreed on all {{num migration.arm.answers}} answers and all six verdicts ([Experiment 6](/labs/migration/#stack-arm)).

## Part 1. The trend

### Why we picked this trend

We take on a trend when three things are true at once. Teams are adopting it faster than evidence arrives, the claims about it disagree, and a wrong choice is expensive or unsafe. Model retirement is an odd fit for the first test, because nobody adopts it. It is done to you. A vendor posts a date, and every product that calls the model on that date either moves or stops working. The adoption that outruns the evidence is the adoption of the replacement, and it happens on a deadline somebody else set.

This story is written for the person who has to say the switch is safe. That may be the engineer who owns the feature, a platform lead with twenty features calling the same model, or a reviewer who has been shown two pass rates and asked to sign. Each part stands on its own. Part 1 explains why the trend matters now. Part 2 takes a model switch apart. Part 3 covers who sells the pieces of the test. Part 4 reads the independent research. Part 5 reports our seven experiments, and Part 6 describes the Stack we built from them and its station, the screen a team runs the switch from.

### Models now come with an end date

For the first years of the model API business, a model was a name you called until you chose something better. That has changed. Anthropic gives at least sixty days' notice before a model stops answering, and the Claude 4 models it retired this year had lived twelve to fourteen months from the date in their model id ({{cite anthropic-deprecations}}). OpenAI promises at least six months' notice for generally available models ({{cite openai-deprecations}}). Google lists a shutdown date beside each Gemini model and, from that day, sends the old model's requests to the successor it names ({{cite gemini-deprecations}}).

The dates behind this story are close together. Six widely used models from the three vendors stop answering between 30 November 2026 and 14 January 2027. Claude Sonnet 4.5 went first, on 30 November. Gemini 2.5 Pro and Gemini 2.5 Flash followed on 1 December. GPT-5 mini and GPT-5 nano stop on 11 December, and GPT-4o mini on 14 January. The first three of those dates have passed as this is published. A team that had not recorded what those models did on its own calls can no longer find out.

:::table benchmarks.model-migration.3
Months from release to retirement, from the three vendors' own deprecation pages. Vendor-published.
:::

Each retirement comes with a named replacement and a guide to what changes. The guides are candid. Anthropic's guide to its Sonnet successor lists requests that now return an error, a higher rate of refusals and about thirty percent more tokens for the same work ({{cite sonnet55-guide}}). OpenAI's guide puts it in one line.

:::quote openai-upgrade-guide
:::

Google's guide says the same about its own models ({{cite google-migrate-guide}}).

:::quote google-migrate-guide
:::

So the vendors agree that a team must test. They do not say what the test has to do, and that is the gap this track works in.

:::figure scene=model-migration view=flat step=1
The setup behind every result in this story. The same calls go to the model being retired and to the successor its vendor names, and typed checks grade both sets of answers.
:::

### Teams that have been through it

The companies that publish their own accounts describe the same sequence. The old prompts meet the new model, something that used to work stops working, and the team finds out from its tests if it has them and from its customers if it does not.

Tursio, which builds enterprise search, was moved off two retired models in a year. It built a testbed of {{num cite.tursio-migration.questions}} questions drawn from production workloads and ran it beside its regression tests on each model. With the prompts unchanged, the retiring model passed {{num cite.tursio-migration.old}} of the regression tests and the two successors {{num cite.tursio-migration.gpt41}} and {{num cite.tursio-migration.gpt45}}, which was enough to break its release pipeline ({{cite tursio-migration}}).

:::quote tursio-migration
:::

Zapier grew the tests for its Copilot from seven run by hand to more than {{num cite.zapier-switch.tests}} run on every merge request. When the team moved to a faster model, the comparison it inspected held {{num cite.zapier-switch.regressions}} regressions. The team concluded that its prompts had become fitted to the older model, loosened them, changed how it asked for tools, and then switched ({{cite zapier-switch}}). That account comes from a talk Zapier gave with the maker of the eval tool it used.

Asana tested a successor on its own unit tests before adopting it. The new model passed {{num cite.asana-playbook.unit-new}} of them against {{num cite.asana-playbook.unit-old}}, and its tool use score rose from {{num cite.asana-playbook.tool-old}} to {{num cite.asana-playbook.tool-new}}. In most answers it also dropped the linked references the product depends on, a change in the shape of the answer that a pass rate does not show ({{cite asana-playbook}}).

These three had tests. Most teams, the evidence says, do not get that far in time.

### Most teams move after the model is gone

In September 2026 a study read {{num cite.kim-retires.commits}} commits in {{num cite.kim-retires.repos}} open-source repositories that call model APIs, and looked at when each project moved off a model that was being retired. {{num cite.kim-retires.late}} of those migrations were committed after the shutdown date. Under Anthropic's notices of two to four months the share was {{num cite.kim-retires.anthropic-late}}. Under the one-year notice OpenAI gave for its Assistants API it was {{num cite.kim-retires.openai-late}} ({{cite kim-retires}}).

:::table benchmarks.model-migration.1
When open-source projects moved off a retired model. Independent study.
:::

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

A **trial** is one run of one case on one model. Models are not consistent. The same request to the same model can pass this time and fail the next, so one trial of a case says little. This story reports cases run {{num migration.trials}} times on each side.

A case is **lost** when the old model passed every trial and the new model failed every trial. That definition is strict on purpose, and Part 5 shows what it removes. A case the old model itself passed only sometimes is called the old model's **noise**, and a case the new model passes only sometimes is **unsteady**.

### How the layer formed

The idea that a model behind a fixed name can change is older than scheduled retirement. In 2023 researchers showed one model's accuracy on a simple task falling from {{num cite.llm-drift.primes-march}} to {{num cite.llm-drift.primes-june}} between two snapshots three months apart ({{cite llm-drift}}). Forced retirements followed, each with shorter notice than teams were used to, and around them a market of test tools formed and then changed hands.

:::table timeline.model-migration
The dates that shaped model migration as a problem, from the first measured drift to this winter's retirements.
:::

### The layers, from settled to frontier

Some of what a team needs is settled. Every vendor publishes a migration guide, deprecation pages carry dates a program can read, and typed assertions with a failing exit code are in every serious test runner. Other parts are new. Keeping the old model's answers past its retirement is something eval platforms do as a by-product and one small vendor does on purpose. Telling the old model's noise from a real loss, case by case, is something no product we read does at all.

:::table layers.model-migration
The layers of a migration test by maturity, with the experiment that measured each where one did.
:::

### What buyers are asked to pay for

:::table capabilities.model-migration
What the market offers a team facing a switch, and the evidence for each.
:::

The two rows marked frontier are where a buyer is most exposed. A tool that reruns prompts on a new model will report a pass rate. Whether that pass rate hides lost cases, and whether the losses it does show are real, depends on two things the tool usually leaves to the buyer, which are what the new model is compared with and how many times each case is run.

## Part 3. The players

### Five kinds of player

The tools a team might reach for fall into five groups. There are open-source test runners, hosted eval platforms, the vendors' own prompt porting tools, gateways that sit between the product and the model, and a small number of products built for migration itself.

:::table players.model-migration
Who sells what a team needs to test a model switch, and how each handles the comparison.
:::

### Test runners and eval platforms

The open-source runners, Promptfoo, DeepEval and Inspect AI, give a team typed assertions, repeated runs and an exit code for CI. Inspect AI goes furthest on statistics, with repeated epochs and standard errors across more than twenty providers. The hosted platforms, Braintrust and LangSmith among them, add stored experiments, datasets built from production logs and comments on pull requests when a score falls. Any of them can run a suite on two models.

What none of them does is sort the result. A team gets two scores, or a list of cases that passed before and fail now, and has to work out for itself which of those failures the old model would also have produced on a different day.

### The neutral tools now have owners

A second change matters to a buyer who wants a referee. In March 2026 OpenAI announced it would buy Promptfoo, the most widely used open-source runner, and it names Promptfoo as the replacement for its own Evals product, which shut down on 30 November ({{cite promptfoo-deal}}). Humanloop closed when its team joined Anthropic. Langfuse, Arize Phoenix and Weave now belong to ClickHouse, Dynatrace and CoreWeave. Promptfoo stays open source under its licence, and ownership does not make a tool wrong. It does mean that the test a team uses to decide whether to leave a vendor's model may now be that vendor's product.

### Vendor porting tools

Google, Amazon and Anthropic each ship a tool that rewrites a prompt for a new model. Google's optimizer takes the old model as a source and says that option is for an upgrade or migration. Amazon Bedrock launched a migration tool in May that ports a prompt to up to five of its models at once ({{cite bedrock-migration}}). Anthropic's command rewrites calls for its newest model. All three port toward the vendor's own next model, which is reasonable for the vendor and narrows the question for the buyer. A team deciding between the named successor and another vendor's model gets help with only one of the two.

### Gateways and migration products

Gateways know which models a product calls and when they retire. LiteLLM sends an alert thirty days and one day before a model with traffic stops answering, and its documentation is plain that it will not switch models for you ({{cite litellm-deprecations}}). EvalShift is the one product we read that frames the job the way this track does. It captures traces as a baseline, replays them on the target model and prints a migration verdict, from {{num cite.evalshift.price}} a month ({{cite evalshift}}).

### Two decisions every team makes

Whatever tool a team picks, it makes two choices, usually without noticing. The first is what the new model is compared with.

:::table choices.model-migration.1
What the new model's answers are compared with, and what each choice costs.
:::

The second is when a difference counts as a loss.

:::table choices.model-migration.2
How a loss is called, from one run of each model to a statistical test on the average.
:::

The lab in Part 5 tests both choices. It finds that expected answers alone cannot tell a new failure from an old one, that one run of each model overstates some switches and not others, and that a test on the average passes a switch that breaks eight calls.

## Part 4. What independent research says

### The same name is not the same model

The research on this subject starts with drift. Chen, Zaharia and Zou asked the same questions of the same named models in March and June 2023 and found behaviour that had moved a long way in three months, with accuracy on one task falling from {{num cite.llm-drift.primes-march}} to {{num cite.llm-drift.primes-june}} ({{cite llm-drift}}).

:::quote llm-drift
:::

:::table benchmarks.model-migration.2
One model name on one task, three months apart. Independent study.
:::

Ma, Yang and Kästner drew the engineering conclusion later that year. Regression testing a model API, they argued, cannot borrow its ideas of correctness from ordinary software testing, because the thing under test is not deterministic and its prompts are brittle in ways code is not ({{cite ma-regression}}).

### Identical runs disagree

How unsteady is one model against itself? Atil and colleagues ran five models on eight tasks ten times each, at settings meant to make the output repeatable. Accuracy still varied across identical runs by up to {{num cite.atil-determinism.var}} ({{cite atil-determinism}}).

:::table benchmarks.model-migration.4
How far accuracy moved across ten identical runs at settings meant to be deterministic. Independent study.
:::

That number sets a floor under every comparison of two models. If one model differs from itself by that much between runs, a difference of the same size between an old model and a new one, seen once, is not yet evidence of anything. Miller's paper on error bars gives the standard remedy, which is to repeat the runs, put a standard error on each score and test the difference ({{cite miller-error-bars}}). The remedy is sound and speaks about the average. A team that ships a product needs to know which calls broke, and an average with a confidence interval does not name them.

### Tools help, and prompts are part of the problem

Two studies looked at the migration itself. The authors of RETAIN built an interactive tool for regression testing during a model migration and found that people using it identified twice as many errors as people working by hand ({{cite retain}}). The Tursio paper, quoted in Part 1, reports that a structured rewrite of its prompts recovered the reliability the new models had lost ({{cite tursio-migration}}). Both are single-team or single-tool studies and both point the same way. Looking case by case finds more than looking at a score, and the prompt written for the old model is often what breaks.

### When teams actually move

The study of open-source repositories in Part 1 adds the timing. Most migrations land after the old model is gone, and the share is highest where the notice is shortest ({{cite kim-retires}}). The paper measures commits, so it cannot see private testing that may have happened earlier. It still describes the common case well enough. The switch is made under pressure, after the comparison that would have informed it has stopped being possible.

### Where the research agrees

Put together, the published work makes four claims that our lab could test on current models. A model behind a name changes. One run of a model is not a measurement of it. Looking at each case finds what a score hides. And the old model's behaviour has to be captured while it exists. None of the papers puts those four into one procedure and runs it on models that are being retired this season. That is what Part 5 does.

## Part 5. The lab

### What we expected

We expected the named successors to be better models, and mostly they are. We expected a better model to pass more of the suite and lose little. The question we could not answer from the published work was how the losses, if any, would show up. A team reads a pass rate before and a pass rate after. If the losses always dragged the average down, that reading would be enough.

### How every run was set up

The suite is {{num migration.cases}} single calls in two shapes. {{num migration.triage}} are triage calls. The model is shown an action an agent wants to take and must answer in one JSON object with three typed fields, among them how urgent the action is and whether a person must approve it. The other {{num migration.tools}} are tool calls. The model gets a request and {{num migration.toolset}} tools, exactly one of which is correct. Every case has an expected answer and several planted wrong ones, and the checks were proven on both before any model ran.

Six retiring models each answered every case {{num migration.trials}} times, and so did the successor each vendor names, {{num migration.calls}} calls across eleven models. Prompts and tool descriptions stayed as written for the old model, because that is what a plain switch is. Typed checks graded every answer and no judge model was involved. All models were called through one gateway at their default settings, which Part 7 returns to as a limit.

:::figure scene=model-migration view=3d step=1
The lab's layout in three dimensions. The calls on the left go to both models, the old model's answers are kept, and the same checks grade both sides before the report.
:::

The records were made by the engine of the Stack this story launches. Experiment 6 exists because of that, and it is the one to read first if you doubt the rest.

### Experiment 1: is the named successor safe?

:::experiment model-migration named-successor
:::

Six pairs produced six verdicts, three go and three no-go.

:::table migration.verdicts
Each retiring model and its named successor on the same calls. Lost means the old model passed every trial and the new one failed every trial.
:::

The pair to look at is Gemini 2.5 Flash and Gemini 3.5 Flash-Lite. The old model passed {{num migration.flash.before}} of its trials and the new one {{num migration.flash.after}}. Read as two scores, the switch is safe and slightly better. Read case by case, {{num migration.flash.lost}} cases the old model passed on all {{num migration.trials}} trials failed on all {{num migration.trials}} with the new one, {{num migration.flash.fixed}} others went from always failing to always passing, and the two movements cancelled in the average. Most of the lost cases were triage answers in which one typed field changed. An action the old model read as low urgency, the new one read as normal, every time.

:::figure scene=model-migration view=flat step=2
The same average on both sides of the switch, and the cases under it. Eight were lost on every trial and seven were fixed, so the pass rate barely moved.
:::

This is the moment the track turns on. A team that compares pass rates has no way to see it, and a product that routes work by that urgency field would change its behaviour on the day of the switch without a single error.

The second no-go teaches a different thing. GPT-6 Luna is the named successor to two retiring models, and it is far stronger than either. Against GPT-4o mini it passed {{num migration.4o.after}} of trials where the old model passed {{num migration.4o.before}}, and it fixed {{num migration.4o.fixed}} cases. It also lost {{num migration.4o.lost}} on every trial, the same ones it lost against GPT-5 nano. Asked to summarise or sign a file it was given by id, the new model called the file search tool first. Both older models went straight to the right tool every time.

:::figure scene=model-migration view=iso step=5
A much better model that still broke two calls. Given a file by its id, the successor searches for it before acting, and the report names both cases.
:::

A habit like that is cheap to find once a report names it, and the likely repair is a line in the tool description, which the lab has not yet tested. Nobody would go looking for it behind a pass rate that rose by more than eighteen points.

:::figure scene=model-migration view=chart step=7
The six verdicts in one picture. Three successors lost nothing, and three lost between two and eight cases on every trial.
:::

### Experiment 2: one run or four?

:::experiment model-migration one-run
:::

Most teams test a switch by running the suite once on each model and listing the cases that passed before and fail now. We could replay that method on our own records, because each side has {{num migration.trials}} runs. Pairing any one run of the old model with any one run of the new gives sixteen versions of the test a team might have run.

:::table migration.onerun
What one run of each model would have reported as lost, across every pairing of runs, beside the count that held on every trial.
:::

For GPT-5 nano and GPT-6 Luna the one-run test reported between {{num migration.onerun.nano.min}} and {{num migration.onerun.nano.max}} lost cases, depending on which two runs were paired. {{num migration.nano.lost}} were real. The rest came from the old model, which passed only some of its trials on {{num migration.nano.noise}} of the {{num migration.cases}} cases. Whenever a run of the old model happened to pass one of those and the new model happened to fail it, the test called it a regression and blamed the successor.

:::figure scene=model-migration view=flat step=3
One run of each model, and the old model's flicker counted against the new one. The kept answers show which cases the old model itself could not hold.
:::

For Gemini 2.5 Flash the same method reported {{num migration.onerun.flash.min}} or {{num migration.onerun.flash.max}} and the real count was {{num migration.flash.lost}}. So the cheap test is badly wrong on one switch and nearly right on another, and a team holding one run has nothing that says which case it is in. The published variance in Part 4 predicted this. The lab adds the practical cost, which is an engineer losing a week to seven regressions that never existed while a deadline runs.

### Experiment 3: what else moves?

:::experiment model-migration shape-cost
:::

Where the checks still passed, we looked at everything else about the answers.

:::table migration.shape
How each model wrapped its JSON answers, with the median cost and time of a call before and after.
:::

Claude Sonnet 4.5 and Gemini 2.5 Pro wrapped every one of their {{num migration.shape.json}} JSON answers in a code fence, although the prompt asked for no other text. Their successors mostly did what the prompt said. Sonnet 5.5 sent {{num migration.shape.sonnet55.bare}} bare and {{num migration.shape.sonnet55.prose}} inside a sentence of prose, and Gemini 3.8 Flash fenced only {{num migration.shape.flash38.fenced}}. Our checks parse either form, so both successors got a go. A parser written while watching the old model, one that strips a fence and expects nothing else, breaks on the better model.

:::figure scene=model-migration view=iso step=6
The answer's shape moving where every check still passes. The old model fenced all of its JSON and the successor mostly sends it bare.
:::

Cost and speed moved in both directions. The median cost of a call rose {{num migration.cost.mini}} from GPT-5 mini to GPT-6.1 Terra and {{num migration.cost.flash}} from Gemini 2.5 Flash to its successor, and fell {{num migration.cost.pro}} from Gemini 2.5 Pro to Gemini 3.8 Flash. The median reply from GPT-6 Luna took about twice as long as GPT-4o mini's. None of this is a reason to refuse a switch. All of it belongs in front of the person approving one.

### Experiment 4: does a prompt port fix it?

:::experiment model-migration prompt-port
:::

The obvious response to a no-go is to rewrite the prompt for the new model, and the vendors ship tools that do exactly that. We had a model rewrite the system prompt for each of the two successors that got a no-go, in two ways. One rewrite was shown the lost cases. The other saw only the old prompt, the tools and the new model's name. Each successor then answered the same calls {{num migration.trials}} more times on each rewrite.

:::table migration.port
Lost cases won back by a rewritten system prompt, and what the rewrite did to cases that had held.
:::

The rewrite that saw the lost cases won back all {{num migration.port.lost}} of them on every trial. The rewrite that saw none won back {{num migration.port.blind}}. GPT-6 Luna lost nothing new under either. Gemini 3.5 Flash-Lite rose to {{num migration.port.flash.after}} of trials passed and still got a no-go, because the rewrite that fixed its lost cases made it fail a different case on every trial, one the old model had always passed.

That result sets a rule the Stack follows. A rewritten prompt is a change of the same kind as the model swap. It gets the whole suite replayed on it before anyone accepts it, or it trades one known loss for an unknown one.

### Experiment 6: our Stack as an arm

:::experiment model-migration stack-arm
:::

Every number above was graded by the Stack's engine, which is also the software we publish from this track. So we wrote a second grader for the lab from the suite's checks alone, sharing no code with the Stack, and first proved it on the suite's own answers. It passed all {{num migration.arm.expected}} expected answers and failed all {{num migration.arm.wrong}} planted wrong ones. Then it graded all {{num migration.arm.answers}} stored answers again.

:::table migration.arm
The Stack's grading against a grader written separately for the lab, on the same stored answers.
:::

The two graders agreed on every answer, sorted all {{num migration.arm.comparisons}} case comparisons into the same kinds and reached the same six verdicts. This checks how the Stack reads an answer. It does not check the suite's labels, which are ours, and Part 7 says what that leaves open. Experiment 5, on which cheap signal best predicts a real loss, is planned and has not been run.

### Experiment 7: does the request still run?

:::experiment model-migration request-breaks
:::

A go on answers assumes the new model accepts the request at all. We took a case every model passed and sent it again with one request feature added, {{num migration.req.features}} features in turn, on all eleven models.

:::table migration.requests
Request features that the old model accepted and the new one rejected, cut off or failed, by model.
:::

Three successors rejected a prefilled start to the answer with an error on every trial, and Claude Sonnet 5.5 also rejected a forced tool. Two of the three pairs that had earned a go on behaviour send one of these. A reply limit of {{num migration.req.limit}} tokens returned nothing usable on {{num migration.req.cut}} models, because the model's thinking used up the limit before any answer was written. Three request rules, no prefill, a forced tool asked for in the instruction and a raised reply limit, were each replayed on the models that broke, and they fixed all {{num migration.req.fixed}} breaks they answer on every trial.

We also sent the sampling settings straight to two vendors' own APIs. The gateway had accepted every one of them on every model. Anthropic's API rejected temperature and top_p outright on its two current models, and Google's rejected the penalties. A team that tests through a gateway and ships on the vendor's API meets those errors for the first time in production.

### Experiment 8: what does switching vendor cost?

:::experiment model-migration switch-vendor
:::

A retirement is also the moment a team asks whether to leave the vendor. Claude Sonnet 5.5, Gemini 3.8 Flash and GPT-6.1 Terra passed {{num migration.switch.sonnet}}, {{num migration.switch.flash}} and {{num migration.switch.terra}} of their trials on the same suite, within a point of each other.

:::table migration.switch
Every switch between three current models from different vendors, on the same calls.
:::

Of the six switches between them, {{num migration.switch.nogo}} got a no-go, each losing one or two cases the other model passed every time. The sixth got a go and still sends a prefilled answer the new model rejects. A tie on pass rate is made of different cases, so a switch between vendors is replayed like any other.

### What changed in the recommendation

:::table picks.model-migration
The stack the track recommends for testing a model switch, layer by layer, with the evidence for each pick.
:::

Before the lab, our draft recommendation was the common one. Keep a suite of expected answers, run the candidate, compare the scores. After it, three things changed. The comparison is with the old model's kept answers, recorded before the date. Each side runs several times, and a case is lost only when it fails every time. And the named successor is a candidate to test beside at least one alternative, never the default.

### What a team would have done instead

Picture a team going through the Gemini 2.5 Flash retirement without any of this. It reads the notice in October and puts the switch on the board for late November. An engineer changes the model id, runs the suite once and sees the pass rate tick up half a point. The change ships on 30 November. On 1 December the old model is gone, and from then on nobody can ask it anything. Over the next weeks a handful of tickets are routed at the wrong urgency. Each looks like an ordinary model mistake. There is no error to search for, no record of what the old model would have said, and no way left to make one.

The same team with the kept answers sees eight named cases on the day it runs the check, each with the field that changed, three weeks before the date.

## Part 6. The Model migration Stack and its station

### Why we built a Stack, and a station

The lab's method is small enough to live in a repository. It was {{num migration.calls}} plain requests, a folder of kept answers and one rule for reading them. A team should be able to run that method on its own calls before its own date, so we built the Stack. A migration is also a job with an order, and a terminal does not show you where you are in it, so we built the station.

The Stack is a command called `swap` and the files it keeps beside your code. It runs no code but its own, needs no container and holds no data of yours anywhere else. The station is the same Stack in a browser. It is the first of our Stacks to have one, and the others will get theirs. The rest of this part covers what the Stack is, how one migration runs, the station screen by screen, the defaults and their evidence, the Stack measured in its own lab, and how a team starts.

### What it is, beside the category

A team facing a retirement usually picks from three things. It can host its traces on an eval platform, adopt a test runner that now belongs to a model vendor, or use the vendor's own tool to port prompts to the vendor's next model. The Stack is a fourth thing, a migration check that is source in your repository.

:::stack model-migration explainer
The category the track covers, beside the Stack, row by row. The same comparison appears on the Stacks page.
:::

Three properties follow. The baseline is yours. The old model's answers are plain text committed beside the code, and they are graded again every time a report is built, so a check written next month still grades a model that has since been switched off. The verdict is strict. A case is lost only when the old model passed every trial and the new one failed every trial, and the old model's own noise is named so nobody chases it. And nothing is taken on trust, including the fixes. A changed request or a rewritten prompt is replayed on the candidate and accepted only when the replay holds.

### How one migration runs

:::stack model-migration flow
One migration from the first captured call to the day the product moves, as the commands a team runs.
:::

The order matters more than any single command. Cases come first, drafted from a log of the product's real calls so the test is made of what the product sends. Proving the checks is free and offline, and it happens before any model is called, because a check that passes a wrong answer makes every later number worthless. The baseline is the step with a deadline. The assay is the step with a cost, so it states an estimate, runs one pilot call and stops at a cost limit the team set.

:::figure scene=model-migration view=3d step=4
The method at the centre of the Stack. The old model's answers are recorded before the date and kept, and the candidate runs the same cases the same number of times.
:::

After the verdict the work splits. A go leads to the switch. A no-go leads to the lost cases, each with the answers both models gave, and from there to one of two repairs. If the new model rejects or cuts off the request, a request rule changes the request. If it answers and answers wrongly, a model the team names rewrites the system prompt the lost cases share. Either repair is replayed, and the report is built again on the result.

The last step is the one teams forget to plan. The product has to start calling the new model. The Stack offers one local endpoint in the common chat format. The product sends a name it chooses, the config says which model answers to that name, and each accepted fix is applied on the way through. Moving the name from the old model to the new one is then a change to one line, and moving it back is the same line.

### The station, screen by screen

Everything above can be done from a terminal, and a coding agent such as Claude Code or Codex can drive it from the Skill the Stack installs. The station exists for the person who has to see the whole job at once. It starts with one command, opens in the browser on the files in the repository, and listens on that machine only.

The screens below are from a repository belonging to Tallowbrook, a made-up company that sells practice management software to veterinary clinics. Its reception assistant, which books and routes clinic visits, runs on GPT-5 mini, a model with a retirement date of 11 December. The business is invented. Everything else is real. We ran the switch from the station on real models, and each screen shows what came back.

Tallowbrook has five cases. Four route a client's message or decide a refund. The fifth pulls a booking request out as typed fields, and like many products that want JSON back, it starts the model's reply with an opening brace. The team named two candidates, GPT-6.1 Terra, which the vendor names as the successor, and Gemini 3.8 Flash from another vendor, which is the track's own advice about never testing the named successor alone.

:::station journey
The station's first screen on Tallowbrook's repository, part of the way through a switch. Six steps run left to right, each says where the repository stands, and the verdict step reads no-go with one call lost.
:::

The six steps are the migration in order. Set up, your calls, the run, the verdict, what needs you, and switch and watch. Each is drawn from the Stack's own files at whatever point the repository has reached, so the screen cannot say more than the records do. A repository with cases and no baseline opens on the baseline. One with a no-go opens on what needs you.

:::station calls
Your calls. Each tile is one case from the product's own requests. The checks were proven first, offline and free, on every expected answer and every planted wrong one.
:::

:::station run
The run, once both models have answered every call. The old model's answers were recorded first and kept, and each candidate was judged against them.
:::

Every paid command in the station states its estimate before anything is sent, and can be stopped while it runs. Tallowbrook's baseline was twenty calls. So was each candidate's run. The header carries the month's total against one cap that covers every provider, so a team sees what the switch has cost so far without opening a provider's console. The cap is twenty dollars until the team changes it, a command does not start past it, and a run stops at it between calls.

The verdict came back split. GPT-6.1 Terra was a go, with nothing lost on any of the five calls. Gemini 3.8 Flash was a no-go.

:::station verdict
The verdict on Gemini 3.8 Flash. The old model passed every trial, the candidate passed four in five, and the one call behind the difference is named and opened beside the result.
:::

:::station call
The lost call, opened. Four tiles held and one was lost, and the check that caught it shows the reason in the endpoint's own words. This model does not accept a reply that has been started for it.
:::

This is the screen the lab's main finding turns into. The pass rates are on it, small, and the lost call is on it by name. Opening it shows what the old model said on each trial and what the new one said, with the check that failed. Here the new model said nothing at all. It refused the request, which is the break Experiment 7 measured on this same model, now found in a product's own call without anyone looking for it. The grid under the tiles shows what a single run of each model would have reported. On this switch one run would have been right, and the station says so too.

:::station fix
What needs you. The station proposes the request rule that answers a rejected prefill, replays the changed request on the candidate four times, and accepts the rule because all four pass.
:::

A fix in the station is a proposal until it has been replayed. The rule here drops the started reply and asks for the same opening in the instruction. Replayed on Gemini 3.8 Flash it passed every trial and was accepted. The verdict itself does not change, because the verdict judges the request as the product sends it today. What changes is that the team now knows the exact edit that makes the second candidate safe, and has seen it work.

:::station switch
Switch and watch. Each name the product sends, the model that answers it, and what those calls would get. Moving the product's name to GPT-6.1 Terra is drawn up as one changed line.
:::

Tallowbrook's switch ends as a choice with evidence on both sides. The named successor is safe as the product stands. The alternative is safe with one edit that has been proven. Either way the move is one line, and moving back is the same line.

### Ask, and why it shows its records

The station has a panel called Ask. It answers questions about the switch, such as which cases were lost, what a run would cost or what to do next. Prepared questions are answered from the files with no model at all. A typed question goes to a model the team names, on the team's own key or on a Claude Code or Codex sign-in the team already has.

:::station ask
Ask, with a question typed in about Tallowbrook's two candidates. The answer names the safe one, names the call the other broke on and why, lists the records it read, and says every number in it was checked against them.
:::

An assistant that answers questions about a test is an obvious place for a wrong number to slip in, so Ask is built to fail closed. The model is given the repository's records in words and nothing else. It gets no file, no tool and no key. Its answer is shown only when every number in it appears in a record it cites and every command it proposes is one the Stack has. An answer that fails is sent back once with what failed, and then held back. The page runs the same check again before it draws anything. Earlier answers in the conversation are never a source.

An answer may carry a plan, a short list of commands that would move the switch forward. Two switches in the station's header decide what happens next. One sets what the station itself may do, from showing only to running with a yes. The other sets how far Ask may go, from answering to filling in a form to running a plan. With both turned up, a plan runs in order on one yes, inside a cost stop, and ends at the first command that does not succeed.

### Commands and settings

:::station commands
Commands. Every verb the Stack has, grouped by the step it belongs to, each one a form with its flags, an estimate and the line to copy into a terminal.
:::

Nothing the terminal can do is missing from the station, and nothing in the station is missing from the terminal. Each button is one command with its flags as fields, and the line it would run is shown so it can be copied into a script or handed to an agent.

:::station done
What has been done. Every command that changed Tallowbrook's repository, newest first, with how it ended, what it cost and whether it was run from the station or by Claude Code.
:::

That list reads from a file the Stack appends to on every command that does work in the repository. It records how each command ended and whether it came from the terminal, CI, Claude Code, Codex or the station. In Tallowbrook's list both appear, a person at the station and a coding agent in the same repository, and that list is how each knows what the other did.

:::station settings
Settings, at Models and keys. One cap for the month, where this month's total went, and each model the Stack would call with the host its key goes to. A key is named by its variable and never shown.
:::

Settings is the Stack's config file as a form. Trials, calls in flight, the reply limit and the time allowed for one call are sliders with the default marked and a line on what a low or high value does. Models are chosen from a list with their prices. A key is never typed, stored or displayed. The page shows the name of the variable each key lives in and whether it is set.

### Defaults, and the evidence behind each

:::stack model-migration defaults
Each default the Stack ships with, and the experiment that set it.
:::

Every default is a result from Part 5 turned into a setting. Four trials a side comes from the experiment where one run reported up to nine losses and two were real. The strict meaning of lost comes from the pair whose average hid eight. Replaying every repair comes from the rewritten prompt that fixed ten cases and broke another. A team can change any of them, and the report says when it has. Under three trials there is no verdict at all.

### The Stack measured in its own lab

:::stack model-migration measured
The Stack's results as an arm in the migration lab.
:::

The independence rule for every Stack is that it runs as an arm in its own track's lab and its numbers are published whatever they say. Here the arm had an unusual shape, because the Stack made the lab's records. The test was therefore a second grader, described in Experiment 6. It agreed on all {{num migration.arm.answers}} answers. The other rows in the table are the lab's findings as the Stack reports them, which is the claim a buyer should check. Run the Stack on the lab's records and it gives three of six named successors a no-go, names the eight cases behind the unchanged pass rate, and accepts the three request rules only after their replays pass.

:::figure scene=model-migration view=sequence step=8
The whole method as a sequence. The baseline is recorded first, both models are graded by the same checks, and the report gives the verdict.
:::

### Getting started

:::stack model-migration start
The first commands in a repository. All three are free and call no model.
:::

:::stack model-migration needs
:::

A first session takes an afternoon. The Stack ships a worked example, a support desk with seven cases and their planted wrong answers, so a team can prove the checks and read a report before it has written a case of its own. From there the fastest path to something real is a log of the product's calls. The capture command drafts one case from each distinct call, and the team writes the checks for the ones that matter.

The step to do today, whatever else waits, is the baseline. It needs only cases and the key for the model the product already runs. Once the old model's answers are committed, the retirement date stops being a deadline for the test.

The Stack also runs inside Assay Platform. Platform installs it once for every project on the instance, sets it up in a project the owner picks, and opens the station there with Platform's own monthly cap and Ask model in charge.

:::station platform
Tallowbrook's station opened from Assay Platform. The steps and the verdict are the same, and Platform holds the month's cap and the model Ask answers on.
:::

The Stack is free and open source under the Apache 2.0 licence, and installs from the public npm registry.

### Living with it

:::stack model-migration releases
The Stack's release notes, newest first.
:::

A migration check earns its keep on the second switch. With cases and a baseline in the repository, the next retirement notice is a config change and one report. The baseline stays current if the team records it again whenever the cases change or the product moves to a new model, and the station's guide says when answers on file are older than the checks that grade them. The GitHub workflow the Stack installs runs the free steps on every pull request, so a case that stops proving is caught when it is written.

:::figure scene=model-migration view=iso step=8
The recap. Record the old model's answers in time, grade with typed checks over several trials, read shape, cost and speed beside the verdict, and switch on a go.
:::

### What it is not

The Stack is not an eval platform. It does not host traces, draw dashboards across teams or score free text for quality. It grades what a program can check, which is narrower than a human review and much harder to argue with. It is not a prompt optimizer. It rewrites a prompt only to win back named lost cases, and only keeps the rewrite when a replay holds. It does not choose your next model. It tests the candidates a team names, as many as the team likes, and reports on each. It is not a gateway for production traffic at scale. The endpoint it serves is one local process meant to make the switch a one-line change. And it is not a service. No server of ours sits between a team and its models, and we never see the cases, the answers or the keys.

### Who it is for, and when

The teams in Part 1 show the three situations. Tursio was moved twice in a year and built a testbed each time. The Stack is that testbed drafted from a log, with the old model's answers kept so the second move starts from the first one's records. Zapier found its prompts had become fitted to the old model. The Stack names the cases where that happened and replays each loosened prompt before it ships. Asana found a successor that scored higher and dropped a part of the answer its product needs. The Stack reports the answer's shape beside the verdict for exactly that.

In practice the buyer is a team with an AI feature in production and a retirement notice in the inbox. It is most useful to the engineer or lead who has to say the switch is safe and put a name to it, and who wants the same check ready for the next switch.

It is less useful where the product's output cannot be checked by a program, such as open-ended writing, and for multi-turn agents whose behaviour depends on a long conversation, which the lab did not measure. For those, the baseline is still worth recording, because a later check can only grade answers that were kept.

### How building a Stack is kept honest

Publishing software built from a track's recommendation creates an obvious conflict, because we could bend the measurements toward what we built. The rules below stand against that, and Experiment 6 is one of them at work.

:::stack model-migration independence
:::

:::stack model-migration promises
:::

## Part 7. Limits and what comes next

### Limitations

The suite is {{num migration.cases}} single-turn calls in two shapes, a typed JSON answer and one tool among {{num migration.toolset}}. Multi-turn agents, long documents and the quality of free text are not measured, and a product made mostly of those should expect different losses. Each side ran {{num migration.trials}} times. A case that fails three of its trials is reported as unsteady, and more trials could move a few cases between unsteady and lost. The six verdicts are for a plain swap, with prompts and tool descriptions as written for the old model, and the rewrite in Experiment 4 was done once for each successor and each way. All models were called through one gateway at their default reasoning settings. Only a handful of request cases were also sent to two vendors' own APIs, and those disagreed with the gateway. The suite's labels are ours. Ten triage cases failed on both models of one pair, which points at the label or the check as much as at the models. The records were made and graded with the Stack's engine. A second grader agrees on every answer, and the runs themselves were not repeated with other tooling. The case studies and vendor figures in Part 1 are as their publishers state them. The lab numbers are dated {{num migration.recorded}}, and the Stack's defaults carry all of these limits.

### Open questions

Five questions remain open. Does a rewritten tool description win back the tool cases that a rewritten system prompt could not, and how much do two rewrites of the same prompt differ? Which cheap signal, a diff against kept answers, a schema check or a judge model, flags the real losses with the fewest false alarms? How many trials are enough, and would eight a side move any verdict here? Do the same pairs behave differently on each vendor's own API, or on multi-turn tasks? And when a vendor routes a retired model's requests to its successor, can a team detect the change from the answers alone?

### Check it yourself

Every answer behind these numbers, with its trials, the check it failed and both models' text, is in the [migration lab](/labs/migration/). The track's research, players and sources are on [Model migration](/tracks/model-migration/), and the explainer behind every figure here is on the same page in all five views. The Stack is on [Stacks](/stacks/#model-migration), and its [station](/stacks/model-migration/station/) plays one recorded switch from the lab, call by call, in your browser.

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
