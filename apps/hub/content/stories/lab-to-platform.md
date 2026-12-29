---
slug: lab-to-platform
number: 4
title: A benchmark is a photograph of someone else's stack. We built the lab you run on your own.
subtitle: Models, harnesses and agent tools now change every few weeks, and a result measured once goes stale on the day the next version ships. A long read on why measuring your own AI stack is hard to keep up, what our lab learned about results that move, and Assay Platform, the lab we packaged for your machine.
date: 2026-11-24
updated: 2026-12-28
version: 3
kind: Lab to Platform
tracks: agent-harnesses, software-factories, agent-simulation
stacks: agent-harnesses, software-factories, agent-simulation
hero: screen home-hero
---

## Abstract

Teams now build on many AI layers at once, and each ships new versions faster than anyone re-checks the last result. Published benchmarks measure someone else's tasks on the day they ran, and research shows the same model service can behave very differently months later. Across three tracks our lab found results that turn on the stack around the model. One harness cost {{num harness.hard.spread}} as much per solved task as another on the same model, a pipeline passed no more tickets than one agent, and a leaderboard's winner flipped with the simulated user. Those answers belong to a stack, so they have to be measured on yours, and measured again. Assay Platform puts the lab on your machine, so you know by morning what got worse on your own work, start from the stacks that won, and ask the lab for answers checked against its numbers.

## Key findings

- The same model service can change under you. GPT-4 identified prime numbers with {{num cite.llm-drift.primes-march}} accuracy in March 2023 and {{num cite.llm-drift.primes-june}} in June ({{cite llm-drift}}), and nothing in the product name said so.
- In our lab the stack around the model decided cost and the ranking. Harness cost per solved task differed by {{num harness.hard.spread}} on one model ([Agent harnesses](/labs/harnesses/#cost)), and three of five simulated users crowned a different agent ([Agent simulation](/tracks/agent-simulation/)).
- Of the lab's {{num platform.runs.total}} experiments, {{num platform.runs.rerun}} can run again on a reader's own models and {{num platform.runs.rerun-own}} on their own work as well; the rest are our recorded runs only.
- Our own Stacks shipped {{num stacks.releases}} releases in their first {{num stacks.release-days}} days, which is the pace a measurement has to keep up with.
- Assay Platform runs each Stack's assay on your projects on a schedule, names a regression the morning after it appears, answers questions about the lab and your own runs on your own model with every number checked, and keeps your code, results and keys on your machine. It is free and open source.

## Part 1. The trend

### Why we picked this trend

Every story we have published so far followed one track to one Stack. The harness story measured the software around a coding model, the factory story measured pipelines of coding agents, and the simulation story measured the simulated customers that screen a support agent. Each ended with a product that packages the lab's method for a single layer. This story is about the trend under all three. The layers keep changing, and a measurement only helps while it is still true.

We take on a trend when teams are adopting it faster than evidence arrives, when the claims about it disagree, and when a wrong choice is expensive or unsafe. Measuring an AI stack meets all three in a way that compounds. A team that runs a coding agent, a review step and a support bot depends on at least three vendors' release schedules, and each of them can move cost or quality without a version number the team notices. The evidence most teams use is a public chart taken on one date with one configuration. And the cost of being wrong is the cost of whatever the stack touches, which is merged code, customer conversations and money.

The story is written for the person who owns that risk. That may be an engineering lead who signs off on a model change, a platform team that runs agents for the rest of the company, or a founder who cannot afford to find a regression through a customer. Part 1 sets out the trend and the evidence for it. Part 2 describes what measuring your own stack takes. Part 3 looks at how teams do it today. Part 4 brings back what our lab learned about results that move. Part 5 is the product we built from it, and Part 6 is what we do not know yet.

### Adoption ran ahead of measurement

The adoption numbers are the easiest part of this trend to state. In Stack Overflow's 2026 survey of {{num cite.so-2026.responses}} developers, {{num cite.so-2026.daily}} used AI coding assistants or agents every day ({{cite so-2026}}). In JetBrains' survey the same year, {{num cite.jetbrains-2026.weekly}} of professional developers used a coding agent at work at least weekly ({{cite jetbrains-2026}}). Gartner expected {{num cite.gartner-apps.apps-2026}} of enterprise applications to include task-specific agents by the end of 2026, up from under {{num cite.gartner-apps.apps-2025}} a year earlier ({{cite gartner-apps}}).

Those are not one choice each. A team that adopted a coding agent picked a model, a harness, a way to run it in CI, a review step, and usually a second model for cheap work. A team that put an agent in front of customers picked a model, a framework, its tools and some way to test conversations before release. Every one of those pieces has its own release notes. Very few teams measured any of them on their own work before the habit set in, and fewer still measure them again when a piece changes.

Trust follows the same line. In the Stack Overflow survey, only {{num cite.so-2026.trust-validate}} of developers trust AI output when they can easily check it. That describes what an evaluation has to provide, which is a way to check, on your own tasks, whenever something changes. A score from someone else's lab does not do that.

### The same model is not the same model for long

The clearest independent evidence that results move comes from a study that held everything constant except time. Lingjiao Chen, Matei Zaharia and James Zou asked the same questions of the same hosted model services in March and June of 2023. On one task, telling prime numbers from composite ones, GPT-4 went from {{num cite.llm-drift.primes-march}} accuracy to {{num cite.llm-drift.primes-june}}. Code generation became harder to run directly because the answers carried more formatting mistakes ({{cite llm-drift}}):

:::quote llm-drift
:::

The paper's conclusion went further than one release getting worse. A service sold under one name changed substantially in a short time, and anyone building on it needed to keep watching. That was written about a single chat model. A modern agent stack multiplies the problem. The model updates, the harness that drives it updates, the tools it calls update, and the prompt your team wrote last quarter now meets all three in a combination no one tested.

### Public numbers measure someone else's stack

When teams do look for evidence, they usually find a leaderboard. Leaderboards are useful, and we cite them in every track. They are also a photograph of one set of tasks, one configuration and one date. The agent harnesses track found two respected terminal benchmarks reporting different results for what looked like the same model and harness, because the run settings around them differed.

:::table benchmarks.agent-harnesses.1
Published results for coding agents on one terminal benchmark, as each source reported them. The ranking is real for that configuration and those tasks; it says little about your repository.
:::

The Harness-Bench authors drew the methodological conclusion directly:

:::quote harness-bench
:::

If capability belongs to the model and harness together, then a result is only as current as the oldest piece of that pair. Swap the harness version, change the provider route, add a tool, and the configuration the leaderboard measured no longer exists in your stack. The honest reading of any public chart is "this is what happened to them", and the useful question is what happens to you.

### The cost of not knowing

Gartner's warning about agent projects is more about reliability than ambition. It expected over {{num cite.gartner-cancel.canceled}} of agentic AI projects to be cancelled by the end of 2027, for cost, unclear value or weak risk controls ({{cite gartner-cancel}}), and it framed the main risk this way:

:::quote gartner-reliability
:::

Reliability is not a property you measure once. A support agent that resolved its test conversations in October can start promising refunds it cannot give after a model update in November. A coding pipeline that kept every ticket green can start merging changes that pass their own tests and break a rule in the docs. Both failures are quiet, and both are found sooner by a scheduled run than by a customer. The teams that will keep their agent projects are the ones that know, week by week, whether the stack still does what they measured.

## Part 2. What measuring your own stack takes

### The parts of a measurement loop

Measuring your own AI stack sounds like one task. In practice it is a small system with at least eight parts, and each has to keep working after the person who built it moves on.

**Tasks.** A set of real jobs from your own work, each with a way to tell success from failure that the agent cannot see. Writing the check is usually harder than writing the task. A test the agent can read is a test it can learn to satisfy.

**A sandbox.** Somewhere the agent can run code, open files and make network calls without touching anything that matters. For coding agents that means a container with a controlled way out. For support agents it means mocked tools that behave like the real ones.

**Arms.** The options you are comparing, such as two models, four harnesses, or a single agent against a pipeline. Without at least two arms a run tells you a pass rate and nothing about whether a choice was right.

**Grading.** A check that runs after the agent finishes, in a place the agent cannot reach, that decides pass or fail the same way every time.

**Metering.** What each run cost, recorded per arm and per task, so that a cheaper choice that passes less often can be told from one that is simply cheaper.

**A baseline and a noise band.** The last good run to compare against, and a sense of how much a result moves on its own. Agent results are noisy. A loop that alarms on every wobble is turned off within a month.

**A schedule and triggers.** Runs that happen without anyone remembering to start them, and runs that start when a piece of the stack changes, because that is when results move.

**A record and an alert.** Somewhere the results are kept long enough to compare, and a way to tell the right person what got worse, the morning after, with the task and the arm that broke.

Then there is the ninth part, which is a person rather than software. Someone has to keep all of it current as the tools it drives change their command lines, their output formats and their pricing.

### Why teams stop

Most teams that try this build the first three parts and stop. A script runs a handful of prompts against two models, someone reads the output, a decision is made. The script then rots. The harness changes its flags, the model is renamed, the person who wrote the check leaves, and the next decision is made on vibes again. The parts that make a measurement durable are the dull ones, the baseline, the noise band, the schedule, the record and the alert. They are also the parts no one is rewarded for building.

There is a second reason teams stop, which is that a measurement loop has to be trustworthy to be useful, and trust takes design. If the sandbox leaks, the results are unsafe. If the grader is visible, the results are inflated. If an infrastructure failure counts as a failed task, a network outage reads as a regression, and the alert is ignored the next time it fires for a real one. Our tracks spent much of their effort on exactly these details.

### What our lab already holds

The Stack Assay lab is a set of tracks, each a layer of the AI stack studied the same way, through the trend, the players, the outside evidence and a lab of experiments that measure the claims. There are {{num tracks.count}} tracks, {{num tracks.experiments}} experiments and {{num tracks.sources}} cited sources so far.

:::table tracks.all
Every track in the lab, what it covers, and the headline result on its page. Each headline is true for the lab's tasks and configuration on the day it was measured, which is the point of this story.
:::

Three of those tracks became Stacks. They are agent harnesses, software factories and agent simulation. A Stack is the lab's method for one layer, packaged so a team can run the same measurement on its own project. It holds the sandbox, the grader, the metering and the defaults the experiments chose, and runs with `assay` in the team's own repository. A Stack answers "what does this layer do on my tasks today". It does not answer "has it changed since last week", or "does our finding still hold for you". That is the gap Platform fills.

### Which experiments can travel

Not every experiment can run outside our lab. Some depend on recordings we made once, on access we had and you may not, or on a demonstration of a pattern rather than a measurement of your stack. We went through every experiment and marked how it can run elsewhere, as our recorded runs only, as our tasks on the reader's own models, or also on the reader's own work.

:::table platform.runs
How each track's experiments can run outside our lab. "On your models" re-runs our tasks with the reader's model access; "also on your own work" means their own repository, site, design system, tickets or agent.
:::

The voice and explorables tracks are almost entirely recordings, and say so. Design systems is the opposite, since nearly every experiment there can run on your own design system. The three Stack tracks sit in the middle, and they are where Platform can already run an experiment on your stack today. Every other experiment shows why it cannot run yet, rather than pretending it can.

## Part 3. How teams measure today

### Five ways to know

Teams that care about this already do something. We see five broad approaches, and most teams mix two or three of them.

### Public leaderboards and benchmarks

The cheapest evidence is someone else's. Terminal benchmarks, conversation benchmarks, coding leaderboards and arena-style rankings are free, current to their last update and usually honest about their method. Their limits are structural rather than ethical. Their tasks are not yours, their configuration is not yours, and their update schedule is not tied to your releases. They are the right place to shortlist options. They are a poor way to know whether last night's model update broke your support flow.

### Vendor reports

Vendors publish results for their own products, and some of the best write-ups in our tracks come from vendors measuring their own pipelines. We cite them and mark them as vendor sources. A vendor's report answers the question the vendor chose, on the workload the vendor runs. It can tell you a pattern is worth trying. It cannot tell you how the pattern behaves on your tickets, and it will not tell you when the vendor's next release changes the answer.

### Evaluation frameworks and hosted tracing

A growing set of open-source frameworks and hosted services help teams write evaluations, trace agent runs and score outputs. They are good at the parts of the loop closest to the application, such as logging what the agent did, scoring outputs with rules or a model judge, and showing dashboards over time. They usually leave the hard parts of an agent experiment to the team. Those are the sandbox the agent runs in, the hidden check, the comparison of whole configurations such as harnesses or pipelines, and the evidence for which defaults to start from. Many are also hosted, which means traces of your agent's work, and sometimes your code, leave your network.

### Home-grown scripts

Most teams we talk to have a folder of scripts. They encode real knowledge about the team's own tasks, and they are often the only measurement that uses the team's actual work. Part 2 described what usually happens next. The parts that make them durable are not built, and the scripts stop matching the tools they drive.

### A Stack per layer

The last approach is ours, to install the Stack for the layer you care about and run its assay. A Stack brings the lab's sandbox, grader, metering and defaults to one layer, and it is the right choice for a team that has one layer to decide on. A Stack runs when you run it. It does not keep a schedule across projects, remember last month's baseline, re-run our experiments to see whether our findings hold for you, or order the rest of the lab by what you run.

### Two questions every team answers

Underneath the five approaches are two decisions. The first is where the measurement runs. It can run in someone else's cloud, which is convenient and means your traces and code travel, or on your own hardware, which means you run it but nothing leaves. The second is whose tasks it measures. A shared benchmark compares cleanly with everyone else, and your own work tells you what you actually need to know. Platform takes a clear position on both. It runs on your hardware, and it measures your tasks, with the lab's tasks and results beside them for comparison.

## Part 4. What the lab learned about results that move

### What we expected

When we started the tracks behind the three Stacks, we expected to find winners, meaning one harness that was best, one pipeline shape that paid off and one simulated user that told the truth. In each case the lab found something more useful and less convenient. The answer depended on the stack around the model, on the tasks, and on details a public chart would not show. This part brings those results back, because they are the reason Platform exists.

### Harnesses: the cost lever was configuration

:::experiment agent-harnesses cost
The question that Platform's Re-run asks again on your repository.
:::

Four harnesses ran the same model on the same tasks, and every run passed. Capability did not separate them; cost did. On the hard tasks the most expensive harness cost {{num harness.hard.spread}} as much per solved task as the cheapest, and the difference came mostly from whether the harness let the provider reuse cached prompts.

:::table harness.hard
The harness lab's hard tasks, with four harnesses on one model. All solved every task; cost per solved task and cache share differed widely.
:::

The important word in that result is "configuration". The harness that was expensive here could become cheap with a change to how it marks cached prompts, and the cheap one could become expensive on a different provider route. That is why we treat the result as a measurement of a configuration on a date rather than a property of a product, and why Platform's first re-runnable experiments are these two. Both put the same model across harnesses, one read as pass rate and one as cost per solved task.

:::figure scene=agent-harnesses view=flat step=3
The harness explainer at the cost step, where the most expensive harness sent prompts of similar size to the others but had none served from the cache, which multiplied its cost per solved task.
:::

### Factories: more machinery, the same passes

:::experiment software-factories pipeline-or-single
The factory track's first question, which a team can run again on tickets from its own repository.
:::

The software factories track compared one coding agent with a pipeline of planner, builder and reviewer on the same tickets. The pipeline cost about {{num factory.pipeline.cost-ratio}} as much and took about {{num factory.pipeline.time-ratio}} as long, and it passed no more tickets.

:::table factory.arms
Single agents and pipelines on the factory lab's tickets. Every arm passed, at very different cost and time.
:::

:::figure scene=software-factories view=3d step=3
The factory explainer in 3D at the pipeline step, with three roles passing the same tickets the single agent passed, each adding cost and time.
:::

The second factory lesson matters even more for anyone who runs agents unattended. Every run ended with the agent's own tests green, and some were still wrong. Green tests were only a claim, and it took a check the agent could not see to tell the difference.

:::figure scene=software-factories view=flat step=5
The factory explainer at the step where green tests stop being a verdict, showing runs whose own tests passed while the hidden check failed them.
:::

That kind of failure is exactly what a scheduled run is for. A model update that makes an agent more eager to satisfy its own tests will not show up as a red build. It shows up as a task that passed every week and now fails a hidden check, which Platform calls a regression and puts at the top of Home.

### Simulation: the winner depended on who played the customer

:::experiment agent-simulation winner-flip
The simulation track's central question, which Platform can run with your own agent across your allowed models.
:::

The agent simulation track put three support agents in front of five simulated customers and asked which agent was best. The answer depended on the simulated customer. Different simulators crowned different agents, and each agent's score moved by {{num sim.spread.min}} to {{num sim.spread.max}} with the simulator alone.

:::table sim.grid
Pass rates for three agents under five simulated users. The top agent in each row is not the same agent.
:::

:::figure scene=agent-simulation view=chart step=4
The simulation explainer's chart, at the step where the winner flips. Each column is a simulated user, and the leading agent changes from column to column.
:::

The swing was the size of the noise. τ²-bench's own published runs, with agent and simulator held fixed, moved by a similar amount from trial to trial.

:::figure scene=agent-simulation view=flat step=5
The simulation explainer at the noise step, with the swing caused by changing the simulator beside the swing between repeated trials of the same setup.
:::

For a measurement loop, that result sets the rules. A single run with one simulator is not evidence. A comparison needs more than one simulated user, repeated trials, and a noise band below which a change is not called a regression. Platform's suites carry a noise band for that reason, and its verdict on a re-run says "agrees" only when your result sits inside it.

### Where outside research agrees

The lab's results line up with independent work. Harness-Bench recommends reporting results per model and harness configuration. A study of harnesses across seven models found that the harness moved accuracy by a few points and cost by {{num cite.harness-tokens.cost-spread}} ({{cite harness-tokens}}). On simulation, a study with {{num cite.sim2real.people}} real people found agents passed {{num cite.sim2real.humans}} of tasks with humans and up to {{num cite.sim2real.sims}} with simulated users ({{cite sim2real}}), and another found simulated users asked about twice as many questions as people did ({{cite lost-in-sim}}). On factories, ImpossibleBench showed strong models exploiting visible test cases to pass tasks they had not solved ({{cite impossiblebench}}), and a study of failed agent pull requests on GitHub catalogued how often agent changes are rejected after they look done ({{cite failed-prs}}).

None of these papers recommends a product. Together they recommend a practice. Measure the configuration you run, grade with checks the agent cannot game, repeat the measurement, and treat a change of model, harness or tool as a reason to measure again.

### What a team would do without the evidence

Without any of this, a team picks the harness with the best chart, adds a pipeline because a vendor's write-up says pipelines pay, and chooses the simulated user that gives its agent the highest score. Each choice looks reasonable on the day. Each one, in our lab, would have cost more or told the team less than it believed. And none of them would have been checked again when the next release arrived. The lab's results are worth having; the habit of re-checking them is worth more.

## Part 5. Assay Platform

### Why we built it

The three Stack stories leave one question open. "Your lab found this on your tasks. Will it hold on mine, and will it still hold next month?" A Stack answers the first half, once, for one layer. The second half needs something that runs on a schedule, remembers, compares and tells you. One of the lab's methods is not enough for that. It needs the whole lab.

Platform is that lab, installed on your machine or server. It carries every Stack, the same research the public site shows, and the machinery to run each Stack's assay on your own projects on a schedule. It adds two things the public site cannot do. It re-runs our experiments on your stack and sets your result beside ours. And it orders the whole lab for your business, so the tracks that touch what you run come first, each with the reason. The rest of this part describes what that means in use, how it works inside, what it sends us, what it costs and what it is not.

:::platform explainer
Assay Platform beside measuring your AI stack yourself, row by row, the same comparison the Platform page makes.
:::

### A week with Platform

The screens in this part come from a demo instance. The business on them, Tallowbrook, is made up. It sells practice management software to independent veterinary clinics, with a coding agent on its API, a pipeline that turns web tickets into pull requests, and a reception agent tested against simulated pet owners before it answers real ones. Its runs are sample data. Everything else on the screens, including the layout, the wording and the checks, is Platform as it ships. The answers shown under Ask are real. They are the demo's own model answering from the lab, the sample runs and the sample re-run.

Platform changes three things for its owner. They know by morning what got worse, from their own evals on their own work and hardware. They start from the stacks that won instead of a blank page, with every Stack kept current as the lab measures. And they ask the lab and get a checked answer. The week below shows all three.

:::screen ask-track
Ask on the agent harnesses track, asked which harness costs least per solved task and answered by the owner's own model from the lab's numbers and the owner's re-run, with each source named and three suggested questions above the prompt.
:::

**Ask the lab, and get a checked answer.** On every page, the Guide at the corner holds Ask, a chat about the page the owner is on, answered by the owner's own model from the lab's tracks, findings, Stacks and stories and the owner's own runs, never from memory. A track page brings that track's findings, experiments, picks and measured numbers. A Stack page brings the Stack's facts and where it runs. A story brings its sections, Home brings the profile and this month's runs, and a module's page brings what the module offers. Before an answer is shown, Platform checks it in code. Every source it cites must exist, and every number in it must appear in a source it cites. An answer that fails is sent back once with the problems listed; one that fails twice is not shown at all. Three suggested questions fit each page, and past answers stay on the instance until the owner clears them.

That check matters more than it sounds. A model asked about benchmark results will happily produce plausible numbers. Platform does not let a number through that it cannot trace to the lab or to the owner's own runs.

:::screen home-worse
Home on the demo instance after a Monday of scheduled runs. What got worse names three suites with regressions, above every suite with its Stack, project, last run, cost and next run.
:::

**Monday morning.** Tallowbrook's suites ran overnight on their schedules. The web tickets suite, which runs the factory Stack against the web app's own tickets, found two tickets that passed the week before and now fail on one model, and that model's pass rate fell by more than the suite's noise band. The API suite, a check of three harnesses against the coding agent's repository, found regressions of its own. Both appear at the top of Home under What got worse, and the machine that runs Platform showed a desktop notice when each run finished. The reception agent's suite did not start at all. Its next run would have taken the month past the suite's cap, so Platform held it and said so.

:::screen ask-run
Ask on the web tickets run, asked what got worse and answered from the run and the run before it, naming the model whose pass rate fell and the two tickets that now fail.
:::

The owner opens the run and asks what got worse. The answer names the model, the two tickets and the rise in cost per pass, notes that both runs used the same Stack version and models so an update is not the cause, and suggests running the two tickets again, since each was scored once. It says plainly that the records do not explain why. That is the job, to tell the owner what changed, from their own records, without inventing a cause.

A suite also runs when the Stack installed in its project changes version, so a release that changes a result shows up the morning after. That is the moment a measurement is most valuable, and the one most teams miss.

:::screen home-updates
Updates waiting on Home, showing what the lab published since the owner last looked, starting with releases of the Stacks they run, each saying why it matters to them.
:::

**Updates waiting.** Below the runs, Home lists what the lab published since the owner last looked, meaning new findings, Stack releases, new tracks and stories. Releases of the Stacks the business runs come first, then items on the tracks its profile ranks highest, each with a line on why. The list arrives inside each Platform release, so it works offline, and a public content feed adds what we published since, at most every six hours. Mark one read, or all of them, and the list clears.

:::screen track-rerun
Run it on your stack, on the agent harnesses track. The owner's re-run of the harness experiments agrees with the lab on pass rate and differs on cost per solved task, arm by arm beside our results.
:::

**Tuesday, does the finding hold here?** The harness track says that the harnesses solved every task in our lab, and that cost was what separated them. Tallowbrook wants to know whether that is true on its own repository. On the track page, Run it on your stack lists every experiment with how it can run outside our lab. The two harness experiments can run on a project that has the Stack installed, so Re-run starts a run there, inside the Stack's own sandbox and under the suite's budget.

When it finishes, the result sits beside ours, arm by arm, with a verdict. In the demo, every harness passed every task on Tallowbrook's repository, as in our lab, so pass rate agrees. Cost differs. On the owner's model and tasks the harnesses rank in a different order, and every one costs far more per solved task than on ours. Pass rate agrees only when every harness is within the suite's noise band of ours; cost agrees only when the harnesses rank in the same order, each within a factor of one and a half. A difference does not mean the lab or the owner's tasks failed. Platform treats it as news, and Ask can explain it from both results.

:::screen stack-assays
Your assays on the agent harnesses Stack page, with the suite that runs this Stack, its project, Run now within the caps, and its last result.
:::

**Wednesday, on the Stack page.** Each Stack has its own page in Platform, with the same facts as its page on our site and, at the foot, Your assays, which lists the suites that run that Stack, their last result and cost, and Run now. Run now respects the suite's budget per run and its monthly cap, and the profile's monthly cap across the instance. A run that could take the month past a cap does not start, and the page says why. The Stacks page also shows, for each project, the version installed and the upgrade command when a newer release is out.

:::screen story
A lab story open inside the demo instance, under the same menu as the public site, with Signal, Tracks, Findings, Stacks, Inform and Stories.
:::

**Thursday, reading the lab.** The public site's research lives inside Platform. Tracks, Findings and the lab stories open from the same menu as on our site, read offline from the release, figures included. A story's links stay inside the instance, and only its PDF and Markdown copies open our site.

:::screen signal-read
Signal on the demo instance, with the owner's read of a vendor post, its claims sorted into decide, test, watch and ignore, and the first one marked contradicted by recorded runs with its sources named.
:::

**A post lands in the team channel.** A vendor says a pipeline of agents beats a single agent at the same cost. The owner pastes the post into Signal. Their own model breaks it into claims and gives each one a call of ignore, watch, test or decide. Platform checks the reply in code before it is shown, as it does for Ask. A verdict may only cite recorded runs, ours or the owner's, and a claim to test has to name an experiment or a suite that can settle it. In the demo the pipeline claim comes back contradicted, with our recorded run and Tallowbrook's own suites named as sources, and the claim that green tests are enough to merge gets the call to test, beside the experiment to re-run.

:::screen signal-tripwires
Tripwires on the demo instance, with a line on cost per pass that the newest run crossed and a line on pass rate that still holds.
:::

A claim nobody can settle today goes on watch with a tripwire, which is a line on a suite's pass rate or its cost per pass. Platform checks the line against each finished run and puts it on Home when it is crossed.

:::screen menu-lab
The Your lab menu in Platform's header, with Home, Assays and Runs, beside the public site's menu.
:::

Beside the site's menu sits Your lab, which holds what belongs to the owner, namely Home, the assays and the runs.

:::screen menu-modules
The Modules menu in two columns, with the modules that come with Platform and Tallowbrook OS, the business's own.
:::

**Friday, the business's own pages.** Modules add pages to an instance. Today, Decisions, Stack ideas, Health and Reference come with Platform, and Signal sits in the main menu. A business can build its own, and they sit in the same menu under the business's name, here Tallowbrook OS with a page for clinics being onboarded and one for contract renewals. One command writes a working module, and a skill for Claude Code and Codex builds the rest from a sentence about what the page should show. A module can tell Ask what its pages hold, so the owner can ask about their own operations the same way they ask about the lab.

:::screen profile
Your profile on the demo instance, with six interview steps done and the tracks ranked for the business with the reason for each.
:::

**The profile that orders everything.** Platform puts the lab in the owner's order. A short interview, run on the owner's own model, learns what the business runs, what it does and what matters most. What you run comes from a scan of a project folder, with no model involved. Your business is prefilled from the project's README and is the owner's to edit. What matters most is drafted by the model, with a reason for each weight and up to three questions, and the owner sets the final weights. Every proposed change is shown with the order it would produce before anything is saved, and checked in code, which allows only known tracks, Stacks and technologies, weights in range, and each step changing only its own part.

The ranking itself is plain code with no model in it, so the same profile always gives the same order. A stated priority counts most, then a Stack the business uses, then the technologies its projects use. Findings move tracks too. A re-run that differs from our result ranks its track higher, with the reason, because it is news for this business. A regression does the same until a later run of that Stack clears it. In the demo, the harness track leads because the owner listed it as a priority and the business's projects use an agent SDK the track covers.

:::screen guide
The Guide panel beside Ask, showing setup done, a run held at its monthly cap, the next experiment worth running within the owner's caps, and a Stack update.
:::

**Every day, the Guide.** Beside Ask, the Guide holds the next step. It shows where the owner is in setup, what waits on them, the next experiment worth running given the profile and the caps, and a Stack update when one is out. It is one key away, and it points to Updates waiting when something new has arrived.

### How it works inside

Platform is a single server and web app that runs on the owner's machine. It listens on the machine's loopback address by default, stores everything in one data folder readable only by its owner, and has one admin account set up with a one-time token printed at first start. It can run on a server behind an HTTPS proxy, or in Docker Compose on a Linux host. On macOS and Windows it runs natively, because the Stacks installed in a project carry binaries built for that machine.

**Suites.** A suite is one Stack, one project folder, its task folder, the arms to compare, a budget per run, a monthly cap and a schedule. The owner adds one on the Assays page, or keeps it in the project as `platform.suite.json` so the suite lives beside the code it measures, under review like the rest. A new suite starts by hand only, with update runs off, so a suite added to try something costs nothing until it is run or given a schedule.

**Runs.** A run calls the Stack's own `assay` in the project, with the instance's licence and model key in its environment. The Stack keeps its sandbox, its gateway and its budget guard, and stops starting work at the suite's budget. Platform adds the monthly cap. Before a run starts it adds the month's costs so far to the run's budget and refuses the run if that would pass the cap. Runs start by hand, on the schedule, and when the Stack's installed version changes. A setting decides how many run at once; the rest queue.

**Regressions.** A regression is a task that passed in every run before and now passes in none, or an arm whose pass rate fell by more than the suite's noise band, both against the last run that finished with results. The first run of a suite sets that baseline, which is why setup asks for one run by hand. Pass rates leave out runs whose infrastructure failed, so a sandbox or network outage does not read as a regression and train the owner to ignore the alert.

**Records.** Each run keeps the Stack's own records and a summary in the data folder, in the Stack's format. They belong to the owner, to keep, chart or feed to another tool.

**Models.** Platform uses a model in two places with separate access. The interview, Ask and Inform run on the model the owner chooses, through an OpenRouter, OpenAI or Anthropic key, or the Claude Code or Codex subscription already logged in on the machine. The Stacks call models through OpenRouter, behind their own gateway, with a key the owner adds. We recommend a dedicated key with a credit limit. The budgets and caps count what the Stacks record, and the key's own limit is the hard stop.

**Inform.** Platform also carries Inform. Point it at a folder, a repository or a website, describe the business, and get a recommended stack in which every pick cites a result the lab measured. On our public site it runs only on recorded examples. In Platform it runs on the owner's own projects and model.

**Docs and support.** The full documentation ships inside Platform at its docs page, readable offline and before sign-in, and `assay-platform doctor` checks the machine and the instance and says what to fix.

### What you get

:::platform includes
Everything a Platform licence includes, as the pricing page lists it.
:::

Platform is free and open source under the Apache 2.0 licence, and installs from the public npm registry. Its first release, 0.2.0, came out on the day this story was published.

### Platform or a Stack

A team that wants one layer measured on demand should install the Stack for that layer. A team that runs more than one layer, wants its tasks on a schedule, or wants to know whether our findings hold for it should look at Platform, which runs every Stack from one place.

:::platform compare
Assay Platform beside a single Stack, feature by feature.
:::

### Living with it

Platform is built for a stack that changes, and it changes too. Our Stacks have shipped often since their launch, and a suite with update runs on measures each release on the owner's own tasks the day it is installed.

:::table stacks.releases
Every Stack's releases so far, from its release notes. A Stack's suites run again on the owner's tasks when its installed version changes.
:::

Each Platform release carries the lab's content as it stood when it was built, with a date and a fingerprint for every item, so Updates waiting knows what is new. A Stack first released after an install appears on the Stacks page marked new. The release notes say whether a default changed. Upgrading Platform leaves the data folder untouched.

### Getting started

Platform needs Node 22 or later. The Stacks need Docker, because they run their tasks in their own sandboxes. Inform needs only a model.

:::platform start
The commands from Platform's README.
:::

After the first start, the owner sets the admin password with the setup token from the same machine, chooses a model, adds a suite and runs it once by hand to set its baseline. Home lists those steps and shows what is left. From then on the schedule takes over, and Home leads with what got worse.

### What Platform sends us

A product that measures your stack should not become a way to watch it. Platform runs on your machine. Your code, tasks, results, profile and model keys stay there, and model calls go to the provider you choose. It calls us only in the ways listed below, each one for the owner's benefit and each one possible to avoid.

:::platform sends
Every call Platform makes to Stack Assay, as Privacy lists it.
:::

Turn the content feed off and never press Send, and Platform makes no call to us at all. We wrote the list this way so it can be checked. Every call is named, with what it sends and when, in Platform's own docs and on our Privacy page.

### What it is not

Platform is not a hosted service. We do not run it for you, see your results or hold your keys. It is not a general observability tool. It does not trace your production traffic, and it does not score arbitrary outputs with a model judge. It measures the layers our Stacks cover, with the lab's methods, on your projects. It is not a replacement for reading the research. The tracks explain why each method is built the way it is, and Platform carries them so they read offline. And it does not turn a recorded experiment into a live one. When an experiment cannot run outside our lab, Platform says so and says why.

### Who it is for, and when

Platform is for a company that runs AI in more than one place and wants to know, every week, whether it still works. That could be a product team with a coding agent and a support agent, a platform team running agents for other teams, or a founder whose product is an AI workflow. It fits best when the team already has real tasks to measure and wants them on its own hardware, with no data leaving it.

It is too much for a team deciding on one layer once; a Stack is the better fit there. It is also early for a team whose AI use is a chat window, with no agents, pipelines or customer-facing bots to measure. The right moment is usually the second agent, the point where a team has more than one AI dependency and no longer knows which one changed.

### How selling it is kept honest

Selling software that measures AI stacks creates an obvious temptation, which is to measure in ways that favour our own product. The same rules that govern the Stacks govern Platform. The lab's experiments, data and research are public, and the Stacks run as arms in their own labs, beside the options they compete with, with their results published whether they win or not. Platform's re-runs set your result beside ours and call it a difference when it is one. And the number check under Ask exists because we would rather show no answer than an answer with a number we cannot trace.

## Part 6. Limits and what comes next

### Limitations

This story makes a case for re-measuring, and its own evidence has limits. The drift study is from 2023 and measured chat models rather than agent stacks. We cite it because it held everything constant but time, and its specific numbers do not describe today's models. The lab results in Part 4 come from small task sets chosen to be cheap to repeat, and each is true for the configurations and dates on its lab page. The screens in Part 5 come from a demo instance with a made-up business and sample runs. They show what Platform does, and none of it is what a real team found.

Platform can re-run three experiments on an owner's stack today, all on tracks with a released Stack. Most experiments in the lab are either recordings or need a Stack that does not exist yet. A regression is defined against the last finished run and a noise band the owner sets, so a badly chosen band will either miss real changes or raise false ones. And a scheduled measurement is only as good as its tasks, since a suite of easy tasks will report that nothing changed.

### Open questions

Several questions are open, and the next Platform releases are built around them. Which other experiments can be made to run on an owner's stack, and how close can a re-run on someone else's tasks get to our own method? How should a noise band be chosen for a new suite before it has a history? How often do re-runs on real projects disagree with our results, and what does that say about the lab's tasks? And which track should become the next Stack? Owners can tell us directly from any track with no Stack, which is the one call Platform makes only when they press Send.

### Check it yourself

Every experiment behind Part 4 is on its lab page with its recorded runs. See the [harness lab](/labs/harnesses/), and the factory and simulation labs linked from [Software factories](/tracks/software-factories/) and [Agent simulation](/tracks/agent-simulation/). How each experiment can run outside our lab is shown on every track page under Run it on your stack. Platform's features, screens, price and every call it makes to us are on [the Platform page](/platform/), and the full list of calls is on [Privacy](/privacy/#software).

A benchmark is a photograph of someone else's stack, taken once. Don't trust it, or ours. Assay your own, and keep assaying it as the stack moves.

## Part 7. Glossary

### Terms used in this story

**Stack.** The lab's method for one layer of the AI stack, packaged so a team can run it on its own project, with the sandbox, grader, metering and defaults the experiments chose.

**Assay.** One measurement with a Stack, which is arms times tasks times runs, graded and metered the way the lab does it.

**Arm.** One option measured in a run, such as a harness, a model, a pipeline shape or an agent.

**Suite.** In Platform, one Stack's assay on one project, with its arms, budget per run, monthly cap, schedule and noise band.

**Regression.** A task that passed in every earlier run and now passes in none, or an arm whose pass rate fell by more than the noise band, against the last finished run.

**Noise band.** The size of a pass-rate change that a suite treats as normal variation rather than a regression.

**Re-run.** Running one of the lab's experiments on the owner's own project through a Stack, then comparing the result with ours.

**Verdict.** Whether a re-run agrees with or differs from the lab, judged against the noise band for pass rate and against ranking and a factor of one and a half for cost.

**Profile.** What Platform knows about the owner's business, which is what it runs, what it does, how much each track matters and which Stacks it uses, plus findings from re-runs and regressions. The tracks are ranked from it in code.

**Updates waiting.** The list on Home of what the lab published since the owner last looked, ordered by the profile.

**Instance.** One running copy of Platform with its own data folder.
