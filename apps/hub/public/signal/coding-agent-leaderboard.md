---
title: "One point on a leaderboard is not a reason to switch"
url: https://stackassay.com/signal/coding-agent-leaderboard/
updated: 2026-12-06
publisher: Stack Assay
license: https://creativecommons.org/licenses/by/4.0/
---

# One point on a leaderboard is not a reason to switch

The Gemini 4 Neon leaderboard lead, read on 2026-12-06.

A new model took first place on a coding agent index this month, 59 against 58, and your feed wants to know why you have not switched.

In our lab the same agent ran the same 40 tasks four times with nothing changed, and 11 to 16 of them passed in one trial and failed in another. One point may not survive a second run on your own tasks.

## What happened

Google released Gemini 4 Neon on 18 November and said it ranks first on the Artificial Analysis Coding Agent Index. The index’s own article puts Neon at 59 and says it scores in line with two Claude configurations at 58, at a lower cost per task. Each row on that index is a model inside a harness at one reasoning setting, scored on three attempts per task, and its method page gives no margin of error.

**Who gains if you believe it.** Google sells the model and the harness it was scored in. The index is independent of the vendors, and it calls the top scores in line with each other. The advice to doubt small gaps comes from Anthropic, which makes the two models in second place. Read each source with what it sells in mind. The studies added for the public record come from universities and independent evaluators.

## Decide

Recorded runs or the public record already say enough to set a default. Act on it, and change it when your own run says otherwise.

### A one-point lead on a coding agent index shows which agent is better.

Stated by [Google](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/). Verdict: Contradicted.

A gap that small is inside what repeating a run moves, and Anthropic’s own engineering post says to doubt gaps under 3 points. In our repeat trials, three agents each ran the same 40 tasks four times with the same simulated user, and 11 to 16 of the 40 tasks passed in one trial and failed in another. Those were customer service tasks. On coding tickets, a single repeat would have flipped two of our verdicts. Recorded in ADR 0031, Experiment 5; ADR 0010, Experiment 1.

The public record, against. The index’s own write-up calls 59 and 58 in line with each other, and its method page gives no margin of error. Anthropic’s engineering post measured 6 points between the best and worst resourced setups on one benchmark and says to doubt gaps under 3. A study of 60,000 runs found a single-run score moving 2.2 to 6.0 points by which run is picked. The lead is the vendor’s own reading of the index. For: [Google](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/) (its own claim). Against: [Artificial Analysis](https://artificialanalysis.ai/articles/gemini-4-neon-intelligence-gain) (study), [Anthropic](https://www.anthropic.com/engineering/infrastructure-noise) (first-hand report), [Bjarnason, Silva and Monperrus](https://arxiv.org/abs/2602.07150) (study).

The default to set now is that a gap under 3 points moves no budget and no migration. Change it when a repeated run on your own tasks shows the gap holding.

Next: [Repeat trials on your own agent, with the agent simulation Stack](https://stackassay.com/stacks/agent-simulation/)

### A team needs its own functional tests before it moves to a new model.

Stated by [InfoWorld](https://www.infoworld.com/article/4250618/google-launches-gemini-4-neon-touting-lower-costs-for-complex-ai-coding-tasks.html). Verdict: Supported.

Our model switches looked worse than they were until the old model was run more than once. Across six switches between three models, one trial of each showed 0 to 7 of 40 tasks lost. With four trials on each side, no task failed every time after passing every time. Recorded in ADR 0031, Experiment 5.

The public record, for. Benchmark passes overstate what a team would accept. Maintainers’ merge decisions ran about 24 points below the automated grader. On model upgrades, an overall gain of up to 7.3 points still held up to 8.3% of items that reliably got worse. Analysts in the news coverage say the same as a view. For: [METR](https://metr.org/notes/2026-03-10-many-swe-bench-passing-prs-would-not-be-merged-into-main/) (study), [Xu and Wu](https://arxiv.org/abs/2608.17719) (study), [InfoWorld](https://www.infoworld.com/article/4250618/google-launches-gemini-4-neon-touting-lower-costs-for-complex-ai-coding-tasks.html) (opinion).

Run the model you have at least twice before you compare it with anything. Without that baseline, noise reads as a regression and a real regression hides in the noise.

Next: [Noise and cost, the experiment on the agent simulation track](https://stackassay.com/tracks/agent-simulation/)

## Test

You can settle it on your own tasks this week, and the answer changes what you build.

### The score belongs to the model, so the lead travels with it into any harness.

Stated by [Google](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/), [Artificial Analysis](https://artificialanalysis.ai/methodology/coding-agents-benchmarking). Verdict: Mixed.

The harness moved cost in our runs and left the pass rate alone. Four harnesses on the same model solved every one of 168 runs, and cost per solved hard task ran from 0.24¢ to 1.19¢, about five times. Our tasks were ones every harness finished. The launch post’s own figures show a harness moving the score on harder ones. Recorded in ADR 0006, Experiments 1 and 2.

The public record, against. The index’s method page says each row is a harness with a model at one setting. An independent study found the agent design moving results by up to 12 points on one model, while finding the model matters more overall. The launch post’s own figures show the same model at 12.8% in a minimal harness and 39.0% in its maker’s. Against: [Artificial Analysis](https://artificialanalysis.ai/methodology/coding-agents-benchmarking) (study), [Bandel and others](https://arxiv.org/abs/2602.22953) (study), [Google](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/) (its own claim).

The index scored each model in its maker’s harness. If your team works in a different one, the lead you read about has not been measured for you.

Next: [The same model in the harness you use, with the agent harnesses Stack](https://stackassay.com/stacks/agent-harnesses/)

### The new model does the same work for less than half the cost per task.

Stated by [Artificial Analysis](https://artificialanalysis.ai/articles/gemini-4-neon-intelligence-gain). Verdict: Untested.

We have not run these models. What our runs say about the measure is that cost per solved task moved about five times with the harness alone, on one model. A cost per task from someone else’s harness and task mix is a starting guess for yours. Recorded in ADR 0006, Experiments 1 and 2.

The public record, split. The index’s write-up puts the average cost per task at $6.86 for the new model against $12.61 and $15.47 for the two it ties with, each in its maker’s harness. Epoch AI finds the cost of a given level of performance falling about 47% a quarter. A price per token is not a cost per task, though. Runs on the same coding task differed by up to 30 times in tokens. For: [Artificial Analysis](https://artificialanalysis.ai/articles/gemini-4-neon-intelligence-gain) (study), [Epoch AI](https://epoch.ai/publications/the-plunging-price-of-thought) (study). Against: [Bai and others](https://arxiv.org/abs/2604.22750) (study).

If the saving holds on your tickets it pays for the switch, and a week of your own tasks answers it.

Next: [Cost per solved task on your own tickets, with the software factories Stack](https://stackassay.com/stacks/software-factories/)

## Watch

Nobody can settle it today. Name the event that would, and look again when it happens.

### Releases keep speeding up, so whichever model leads now will not lead for long.

Stated by [Artificial Analysis](https://artificialanalysis.ai/articles/gemini-4-neon-intelligence-gain). Verdict: Not testable.

A statement about the pace of future releases cannot be run. What can be run is your own task set on the day a release lands.

The event to wait for is the next release from a vendor you use. Have the baseline recorded before it arrives, so the comparison takes a day.

## Ignore

True or false, it changes nothing you would build.

### The new model also ranks near the top of general intelligence indexes.

Stated by [Google](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/). Verdict: Not testable.

A rank on a general index says nothing our labs can check about a coding agent on your repository.

True or false, it does not change which model finishes your tickets or what that costs.

## The sources this read cites

- [Google, blog.google](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/), 2026-11-18. The launch post. Neon ranks first overall on the Artificial Analysis Coding Agent Index at 58.6. On one coding benchmark it scores 12.8% in a minimal harness and 39.0% inside Google’s own harness.
- [Artificial Analysis, artificialanalysis.ai](https://artificialanalysis.ai/articles/gemini-4-neon-intelligence-gain), 2026-11-18. The index’s own write-up. Neon in Google’s harness scores 59, in line with Claude Fable 5.2 and Claude Opus 5.5 at 58 each. Average cost per task is $6.86 for Neon, $12.61 for Opus 5.5 and $15.47 for Fable 5.2. Its title says Google’s release cadence keeps accelerating.
- [Artificial Analysis, the index’s method page](https://artificialanalysis.ai/methodology/coding-agents-benchmarking), 2026-11-18. How the index is built. Three benchmarks, weighted equally, with three attempts per task. Each public row is an agent variant, a harness with a model at one setting, and the page says so in those words. It publishes no margin of error.
- [Anthropic, anthropic.com](https://www.anthropic.com/engineering/infrastructure-noise), 2026-02-05. An engineering post on noise in agent coding benchmarks. The best and worst resourced setups differed by 6 percentage points on one benchmark, and leaderboard gaps under 3 points deserve doubt until the setups are documented and matched.
- [InfoWorld, infoworld.com](https://www.infoworld.com/article/4250618/google-launches-gemini-4-neon-touting-lower-costs-for-complex-ai-coding-tasks.html), 2026-11-19. News coverage of the launch. Analysts quoted in it say to judge a model by the cost of a task it actually completes, and that functional testing will become a requirement.
- [Bjarnason, Silva and Monperrus, arXiv](https://arxiv.org/abs/2602.07150), 2026-02-06. From 60,000 agent runs on one coding benchmark. A score from a single run moves by 2.2 to 6.0 percentage points depending on which run is picked.
- [METR, a research note](https://metr.org/notes/2026-03-10-many-swe-bench-passing-prs-would-not-be-merged-into-main/), 2026-03-10. Four maintainers reviewed 296 pull requests written by AI. Their decisions to merge ran about 24 percentage points below the scores the automated grader gave.
- [Xu and Wu, arXiv](https://arxiv.org/abs/2608.17719), 2026-08-18. On moves between versions of commercial models, an upgrade with an overall gain of up to 7.3 points still held up to 8.3% of items that reliably got worse.
- [Bandel and others, arXiv](https://arxiv.org/abs/2602.22953), 2026-02-26. Five agent designs on five models across six benchmarks. The choice of design moves results by up to 12 points on a single model, and the choice of model matters more overall.
- [Epoch AI, epoch.ai](https://epoch.ai/publications/the-plunging-price-of-thought), 2026-09-22. Over three years the cost of a given level of AI performance has fallen about 47% per quarter.
- [Bai and others, arXiv](https://arxiv.org/abs/2604.22750), 2026-04-24. On agent coding tasks, runs on the same task can differ by up to 30 times in total tokens, and using more tokens does not bring higher accuracy.

## Your own read

You do not have to pick a winner this week. Run the model you have a second time, then run the new one, on your own tasks. Don’t trust the leaderboard. Assay it.

Text and data under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): quote it with a link to the page.
