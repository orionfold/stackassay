---
title: "Build your own situational awareness"
url: https://stackassay.com/signal/situational-awareness-letter/
updated: 2026-12-06
publisher: Stack Assay
license: https://creativecommons.org/licenses/by/4.0/
---

# Build your own situational awareness

The Situational Awareness letter, read on 2026-12-06.

Your feed says 2027 brings teams of hundreds of agents, token bills in the millions and three years of AI progress in one. More than 70,000 posts on X are arguing about whether to believe it.

You have a nearer question, which is what to change this quarter. So we took the claims you can test today and assayed each one against runs our lab has recorded. On tasks one agent can finish, a team of three cost 3.8 times as much for the same result.

## What happened

An AI investment fund, Situational Awareness LP, sent its investors a long third-quarter letter, and summaries of it spread across X from 27 November. The letter is not public, so every claim below is cited to a public post that reports it. The posts agree on the outline. AI research starts to speed itself up in 2027, agents move from one assistant to standing teams, and spending on models rises with them.

**Who gains if you believe it.** The posts list what the fund holds, and the holdings include the AI lab whose revenue the letter forecasts. Read the revenue claims as a holder’s view. The claims about how agents will be used are the ones a builder can check without taking anyone’s word. Among the sources added for the public record, Anthropic, Google and OpenAI sell the models and tools they measure, and the evaluators, the central bank and the working papers sell nothing.

## Decide

Recorded runs or the public record already say enough to set a default. Act on it, and change it when your own run says otherwise.

### Spending more on tokens buys more finished work.

Stated by [Trung Phan](https://x.com/TrungTPhan/status/2126716820166193563), [Oliver, MMMT Wealth](https://x.com/MMMTwealth/status/2126588582861144273). Verdict: Mixed.

Spend and finished work came apart in our runs. Four harnesses on the same model solved every one of 168 runs, and the cost per solved hard task ran from 0.24¢ to 1.19¢, about five times, mostly from prompt caching. A planner, builder and reviewer pipeline cost 3.8 times one agent and passed the same hidden checks. In none of these runs did more spend buy more, because the cheaper arm had already finished the task. Recorded in ADR 0006, Experiments 1 and 2; ADR 0025, Experiment 1.

The public record, split. On cyber tasks a government evaluator found that larger token budgets did buy more. About 8% of its tasks were solved only when the budget rose from 10 to 50 million tokens, and it warns this may not hold for all software tasks. A study of agent leaderboard runs found most steps up in cost cannot be told apart from the step below, and a $34.16 run could not be separated from the $170.78 leader. For: [UK AI Security Institute](https://www.aisi.gov.uk/blog/evidence-for-inference-scaling-in-ai-cyber-tasks-increased-evaluation-budgets-reveal-higher-success-rates) (first-hand report). Against: [Srinivasan and Menzies](https://arxiv.org/abs/2611.21515) (study).

A token bill is an input. The default to set now is to judge every stack by cost per solved task, and to raise a budget only where a run shows the extra spend finishing work the cheaper setup could not.

Next: [Cost per solved task on your own tasks, with the agent harnesses Stack](https://stackassay.com/stacks/agent-harnesses/)

## Test

You can settle it on your own tasks this week, and the answer changes what you build.

### A team of agents under a manager gets more done than one agent.

Stated by [Trung Phan](https://x.com/TrungTPhan/status/2126716820166193563), [Nicolas Bustamante](https://x.com/nicbstme/status/2126777747385008387). Verdict: Mixed.

Not on work one agent can finish. On six coding tickets, one agent and a planner, builder and reviewer pipeline both passed 18 of 18 hidden checks. The pipeline cost 1.78¢ a ticket against 0.47¢ and took a median 99 seconds against 27. On a support desk, one loop with skills passed 53 of 57 graded tasks against 51 of 57 for a router with six subagents, at 35% lower cost. Work that runs for days, which is where the posts place agent teams, we have not run. Recorded in ADR 0025, Experiment 1; ADR 0010, Experiment 1.

The public record, split. It depends on the shape of the work. Google’s evaluation found central coordination 80.9% better than one agent on analysis that splits into parts, and every multi-agent variant 39% to 70% worse on planning that runs in sequence. Anthropic reports teams using 3 to 10 times the tokens for equivalent tasks, and one case where a $200 harness beat a $9 single agent on quality. For: [Google Research](https://research.google/blog/towards-a-science-of-scaling-agent-systems-when-and-why-agent-systems-work/) (study), [Anthropic](https://www.anthropic.com/engineering/harness-design-long-running-apps) (first-hand report). Against: [Anthropic](https://claude.com/blog/building-multi-agent-systems-when-and-how-to-use-them) (first-hand report).

A team pays only past the point where one agent stops finishing. That point is different for every codebase, and you can find yours in an afternoon.

Next: [One agent against a pipeline on your own tickets, with the software factories Stack](https://stackassay.com/stacks/software-factories/)

### Coding models went from passable to expert level in a year.

Stated by [Aaron Levie](https://x.com/levie/status/2126799282208710821). Verdict: Mixed.

Capable on routine work, yes. Haiku 5.5, the small model in the lineup, solved every task in two coding task sets in all four harnesses, and passed all 18 hidden checks on six tickets. That is also the limit of what we can say. Once every arm passes, a task set can no longer tell a good setup from an expert one, and ours stopped telling them apart. Recorded in ADR 0006, Experiment 1; ADR 0025, Experiment 1.

The public record, split. The curves are steep. METR finds the length of task a model can finish doubling every 3.61 months, and one benchmark’s pass rate went from 23.3% to 80.3% in eight months, in a post that also estimates 30% of its tasks are broken. Expert is a higher bar. Maintainers’ merge decisions ran about 24 points below the automated grader, and tools that raised commits 240% raised actual releases 30%. For: [METR](https://metr.org/blog/2026-11-20-q4-2026-capability-update/) (study), [OpenAI](https://openai.com/index/separating-signal-from-noise-coding-evaluations) (first-hand report). Against: [METR](https://metr.org/notes/2026-03-10-many-swe-bench-passing-prs-would-not-be-merged-into-main/) (study), [Demirer, Musolff and Yang](https://www.nber.org/papers/w35275) (study).

If the cheapest model already finishes your routine tickets, the stronger one is a cost with no return there. Your own tickets are the only task set that answers it.

Next: [Your tickets, two model tiers, cost per pass](https://stackassay.com/stacks/software-factories/)

## Watch

Nobody can settle it today. Name the event that would, and look again when it happens.

### The layer above the model adds no lasting value, because the model becomes the product.

Stated by [Oliver, MMMT Wealth](https://x.com/MMMTwealth/status/2126588582861144273). Verdict: Mixed.

It depends which value. On pass rate the posts have a point, since four harnesses on the same model solved the same tasks. On cost and correctness they do not. The same four differed about five times in cost per solved task, lookup tools for a design system raised answers with nothing invented from 19% to 94%, and an approval policy held in code missed no action that needed approval where one broad prompt let one through. Recorded in ADR 0006, Experiments 1 and 2; ADR 0012, Experiment 1; ADR 0010, Experiment 3.

The public record, against. Measured this year, the layer still moves results on one model, by up to 12 points across agent designs and from 45.3% to 61.6% in one case from letting the model filter its tool outputs. The same sources carry the other half. The model matters more overall, and a harness’s assumptions grow stale as models improve. Against: [Anthropic](https://claude.com/blog/harnessing-claudes-intelligence) (first-hand report), [Bandel and others](https://arxiv.org/abs/2602.22953) (study).

The gap between a bare model and the stack around it moves with every model release, and it can close. Measure it again each time a model you use changes, and drop the layer that stops earning its cost.

Next: [What the lab has measured across tracks](https://stackassay.com/findings/)

### 2027 brings three years of AI progress in one.

Stated by [Trung Phan](https://x.com/TrungTPhan/status/2126716820166193563), [Nicolas Bustamante](https://x.com/nicbstme/status/2126777747385008387). Verdict: Not testable.

A forecast cannot be run. What can be run is whether a new model changes your results on the day it ships. One caution from our labs is that some regressions showed in only one run of two or three, so a single pass on a new model can tell you the wrong thing in either direction. Recorded in ADR 0005, Experiments 3 and 4; ADR 0010, Experiment 1.

You do not need the forecast to be right or wrong. Whatever the pace, the event to wait for is the next model release, and the thing to do then is re-run your own tasks more than once.

## Ignore

True or false, it changes nothing you would build.

### Progress follows a curve that flattens, so the forecast overshoots.

Stated by [Martin Casado](https://x.com/martin_casado/status/2126758746739347759). Verdict: Not testable.

The opposite forecast is still a forecast, and no run of ours can settle it. What a team can measure is the same as above, its own tasks on each new model.

Either side could be right and your next build would be the same.

### The typical company goes from under 0.1% to over 1% of operating costs spent on models.

Stated by [Nicolas Bustamante](https://x.com/nicbstme/status/2126777747385008387). Verdict: Not testable.

A statement about other companies’ budgets cannot be reproduced from outside them. What we can measure is what a finished task costs, which ran from under half a cent to about ten cents on the coding tickets, depending on the setup. Recorded in ADR 0025, Experiments 1 and 2.

The public record, against. We found no source that measures model spend as a share of operating costs. The nearest is a central bank survey of AI spending per employee, where the average is $1,358 for 2025 and more than half of firms expect to spend no more than $200 in 2026. The typical firm is far below the average. Against: [Federal Reserve Bank of Atlanta](https://www.atlantafed.org/research-and-data/publications/policy-hub-macroblog/2026/05/06/how-much-firms-spending-on-ai-and-what-will-happen-to-headcounts) (study).

A share of someone else’s costs is not a target for yours. Spending 1% on work a cheaper setup already finishes is waste at any percentage.

### Fifty thousand people working like a lab researcher, at about $2 million a month each, make a trillion dollars of lab revenue.

Stated by [Oliver, MMMT Wealth](https://x.com/MMMTwealth/status/2126588582861144273), [Trung Phan](https://x.com/TrungTPhan/status/2126716820166193563). Verdict: Not testable.

A revenue forecast for the labs, from a fund the posts say holds one of them. No lab of ours can test it.

It is a question for someone buying the stock. It tells a team nothing about what to build or what to spend.

## The sources this read cites

- [Trung Phan on X](https://x.com/TrungTPhan/status/2126716820166193563), 2026-11-28. Notes on the letter. Three years of AI progress in one year in 2027, teams of hundreds of agents working for weeks on one task, token use rising at each step from chatbot to agent to agent team, and a trillion dollars of revenue if 50,000 people work that way.
- [Nicolas Bustamante on X](https://x.com/nicbstme/status/2126777747385008387), 2026-11-28. Fifteen predictions drawn from the letter, sorted into ones that feel realistic and ones that feel wild. The realistic list has hundreds of agents working for weeks under manager agents as the next product shift, and the typical company going from under 0.1% to over 1% of operating costs spent on models.
- [Oliver, MMMT Wealth on X](https://x.com/MMMTwealth/status/2126588582861144273), 2026-11-28. The bullish and bearish takes. A trillion dollars of combined lab revenue in 2027, reached if 50,000 people used a model the way a lab researcher does at about $2 million a month. The post also lists the fund’s holdings, and puts the application layer among the things the fund expects to lose value.
- [Aaron Levie on X](https://x.com/levie/status/2126799282208710821), 2026-11-28. Many of the conclusions are extreme, but the inputs and near-term trends are worth noting. In one year coding went from passable to the level of expert engineers in a range of categories.
- [Martin Casado on X](https://x.com/martin_casado/status/2126758746739347759), 2026-11-28. The letter is the strong form of believing in exponentials but not in curves that flatten.
- [UK AI Security Institute, aisi.gov.uk](https://www.aisi.gov.uk/blog/evidence-for-inference-scaling-in-ai-cyber-tasks-increased-evaluation-budgets-reveal-higher-success-rates), 2026-03-05. On cyber tasks, recent models can make productive use of token budgets 10 to 50 times larger than evaluations usually allow. About 8% of its tasks were solved only when the budget rose from 10 to 50 million tokens. It adds that this may not hold for all software engineering tasks.
- [Srinivasan and Menzies, arXiv](https://arxiv.org/abs/2611.21515), 2026-11-16. Across seven agent benchmarks, 27 of 35 steps along the frontier of accuracy against cost cannot be told apart statistically. On one, a run costing $34.16 trails the $170.78 leader by 14.6 points and the tasks cannot separate them.
- [Google Research, research.google](https://research.google/blog/towards-a-science-of-scaling-agent-systems-when-and-why-agent-systems-work/), 2026-01-28. A controlled evaluation of agent systems. On financial analysis that splits into parts, central coordination improved on one agent by 80.9%. On planning that runs in sequence, every multi-agent variant did 39% to 70% worse.
- [Anthropic, claude.com](https://claude.com/blog/building-multi-agent-systems-when-and-how-to-use-them), 2026-01-23. In its testing, multi-agent systems typically use 3 to 10 times more tokens than one agent for equivalent tasks.
- [Anthropic, anthropic.com](https://www.anthropic.com/engineering/harness-design-long-running-apps), 2026-03-24. One worked case of building an application. A single agent took 20 minutes and $9. A harness of several agents took 6 hours and $200, and the author found its output clearly better.
- [METR, metr.org](https://metr.org/blog/2026-11-20-q4-2026-capability-update/), 2026-11-20. The length of task models can finish half the time is doubling roughly every 3.61 months. Agents reach a plateau with more tokens on some tasks and not on others.
- [OpenAI, openai.com](https://openai.com/index/separating-signal-from-noise-coding-evaluations), 2026-07-08. On one coding benchmark’s public tasks, the best models went from a 23.3% pass rate to 80.3% in eight months. Its audit estimates that about 30% of that benchmark’s tasks are broken.
- [METR, a research note](https://metr.org/notes/2026-03-10-many-swe-bench-passing-prs-would-not-be-merged-into-main/), 2026-03-10. Four maintainers reviewed 296 pull requests written by AI. Their decisions to merge ran about 24 percentage points below the scores the automated grader gave.
- [Demirer, Musolff and Yang, NBER working paper 35275](https://www.nber.org/papers/w35275), 2026-09. Three generations of AI coding tools raised commits by a cumulative 30%, 180% and 240%. The 240% falls to 80% for the number of projects and to 30% for actual releases.
- [Anthropic, claude.com](https://claude.com/blog/harnessing-claudes-intelligence), 2026-04-02. On one model, letting it filter its own tool outputs raised accuracy on a web research benchmark from 45.3% to 61.6%. The post also says a harness encodes assumptions about what the model cannot do, and those grow stale as models improve.
- [Bandel and others, arXiv](https://arxiv.org/abs/2602.22953), 2026-02-26. Five agent designs on five models across six benchmarks. The choice of design moves results by up to 12 points on a single model, and the choice of model matters more overall.
- [Federal Reserve Bank of Atlanta, atlantafed.org](https://www.atlantafed.org/research-and-data/publications/policy-hub-macroblog/2026/05/06/how-much-firms-spending-on-ai-and-what-will-happen-to-headcounts), 2026-05-06. From a survey of firms. Weighted by employment, firms spent $1,358 per employee on AI in 2025 and expect $2,068 in 2026. More than half of respondents expect to spend no more than $200 per employee.

## Your own read

You do not have to pick a side on 2027. Pick the two claims that touch a decision you are about to make and run them on your own tasks. Don’t trust the forecast. Assay it.

Text and data under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): quote it with a link to the page.
