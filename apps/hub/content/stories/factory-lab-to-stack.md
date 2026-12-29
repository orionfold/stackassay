---
slug: factory-lab-to-stack
number: 2
title: Software factories sell pipelines of agents. We measured what they add, then built one.
subtitle: Coding agents now open pull requests on their own, and the products that wire them into tickets, CI and review are called software factories. A long read on what a factory is, who sells one, what the evidence says, what eight experiments found, and the Stack we built from it.
date: 2026-11-23
updated: 2026-12-28
version: 2
kind: Track to Stack
tracks: software-factories
stacks: software-factories
hero: software-factories iso 3
---

## Abstract

By late 2026 large teams merge thousands of agent-written pull requests a week, and software factories sell the machinery around them. That machinery, from triggers and roles to a model per stage and a merge gate, is sold on vendor-defined numbers that are hard to compare. We studied the trend, then ran eight experiments on six ticket-style tasks with hidden checks. One agent passed {{num factory.single-haiku.normal.passes}} runs at {{num factory.single-haiku.normal.run}} each; a planner, builder and reviewer pipeline passed the same at {{num factory.pipeline.cost-ratio}} the cost. Agents' own tests were green in every run, including {{num factory.green-wrong}} wrong ones, and review agents caught every planted bug while flagging many correct changes. We packaged the shape the evidence supports as the software factories Stack, ran it as an arm in its own lab, and explain here how it works and who it suits, so teams start from what held up and keep up as agents change.

## Key findings

- Agent-written pull requests are routine at scale. Stripe merges over {{num cite.stripe-minions.weekly}} a week ({{cite stripe-minions}}), yet independent data shows agent pull requests accepted less often than human ones, {{num cite.aidev.human}} for people against {{num cite.aidev.copilot}} to {{num cite.aidev.codex}} for agents ({{cite aidev}}).
- On our tasks the pipeline added cost, not passes. One agent and a three-role pipeline both passed {{num factory.single-haiku.normal.passes}}, at {{num factory.single-haiku.normal.run}} and {{num factory.pipeline-haiku-haiku-haiku.normal.run}} a run, and planning was the largest line ([Experiment 1](/labs/factory/#pipeline-or-single)).
- Green is not a verdict. The agents' own tests passed in {{num factory.green}} runs, and {{num factory.green-wrong}} of those changes were still wrong on the hidden check ([Experiment 4](/labs/factory/#green-vs-correct)).
- Notes carried between tickets helped nothing when the repo's docs held the rules, and two planted wrong notes sank every ticket that read them, {{num factory.memory.ledger.poisoned.passes}} passed, until the prompt ranked the docs above the notes ([Experiment 7](/labs/factory/#memory-across-tickets)).
- The software factories Stack, run as an arm, passed {{num factory.stack.passes}} at {{num factory.stack.build}} to build each change, and its gate sent {{num factory.stack.flagged}} passing changes to a person with a named reason.

## Part 1. The trend

### Why we picked this trend

We take on a trend when teams adopt it faster than evidence arrives, the claims about it disagree, and a wrong choice is costly or unsafe. Software factories met all three in 2026. The previous year was about one developer and one coding agent in an editor. This year the agent left the editor. It starts from a ticket, a chat message or a failing build, works in a container nobody watches, and hands back a pull request. The products that run that loop for a whole team are what vendors now call software factories, and they are sold on throughput, meaning pull requests per week, share of work done without a person and cost per pull request.

This story is written for the person who has to approve that kind of system. That may be an engineering manager, a platform lead, or a security reviewer who will be asked whether agents may open pull requests against the main repository. Each part stands on its own. Part 1 sets out the trend, Part 2 what a factory is made of, Part 3 who sells one, Part 4 what independent research says, Part 5 what our lab measured, and Part 6 the Stack we built from it and how to use it.

### Agents now open pull requests at scale

The adopters are no longer pilots. Stripe's unattended agents, which it calls Minions, start from a Slack thread or a ticket, work in a pre-warmed development box cut off from production, and open pull requests that engineers review. Stripe reported over {{num cite.stripe-minions.weekly}} merged pull requests a week written entirely by them, up from {{num cite.stripe-minions.earlier}} a few weeks before, each one, in its words:

:::quote stripe-minions
:::

Ramp built its own background agent, Inspect, which runs each task in a dedicated virtual machine and opens pull requests under the name of the person who asked, so nobody approves their own change. Within months about {{num cite.ramp-inspect.share}} of pull requests merged to Ramp's frontend and backend repositories came from it ({{cite ramp-inspect}}). Airbnb used a staged, model-driven pipeline to move about {{num cite.airbnb-migration.files}} test files to a new framework in {{num cite.airbnb-migration.weeks}} weeks, against an estimate of {{num cite.airbnb-migration.estimate}} of engineering time, with {{num cite.airbnb-migration.first-hours}} done in the first four hours ({{cite airbnb-migration}}). None of these companies is a Stack Assay customer; they are here because they show what the category packages.

Underneath the case studies sits a broad habit. Stack Overflow's 2026 survey found {{num cite.so-2026.daily}} of developers using coding assistants and agents daily ({{cite so-2026}}), and JetBrains found {{num cite.jetbrains-2026.weekly}} of professional developers using a coding agent at work at least weekly ({{cite jetbrains-2026}}). A factory is what happens when a team stops asking each developer to drive an agent and starts pointing agents at the backlog directly.

### What it looks like from the other side of review

The same trend looks different from the reviewer's chair. Microsoft's .NET team published ten months of data from assigning issues in its runtime repository to GitHub's coding agent. Of {{num cite.dotnet-cca.prs}} agent pull requests, {{num cite.dotnet-cca.merged}} merged, a rate of {{num cite.dotnet-cca.rate}} against {{num cite.dotnet-cca.human-rate}} for human authors in the same period, with a median of {{num cite.dotnet-cca.median}} to merge ({{cite dotnet-cca}}). Microsoft owns GitHub, so treat that as a vendor's account, but it is a candid one. A third of agent pull requests in a demanding codebase did not make it, and review was what stopped them.

Independent data agrees. The AIDev dataset collected {{num cite.aidev.prs}} agent-authored pull requests across {{num cite.aidev.repos}} repositories. In popular repositories, human pull requests were accepted {{num cite.aidev.human}} of the time, against {{num cite.aidev.codex}} for Codex, {{num cite.aidev.claude-code}} for Claude Code and {{num cite.aidev.copilot}} for Copilot ({{cite aidev}}). A study of about {{num cite.failed-prs.prs}} failed agent pull requests then read {{num cite.failed-prs.sample}} rejected ones by hand and found reviewers disengaging, duplicate work, features nobody asked for and agents misreading the task ({{cite failed-prs}}). The bottleneck in a factory is deciding what is safe to merge, well after the code is written.

### The vendor numbers do not hold together

Factory vendors publish throughput figures, and the two most detailed ones disagree with themselves. Warp's benchmark write-up is titled as cutting its internal cost per pull request from {{num cite.warpbench.claim-before}} to {{num cite.warpbench.claim-after}}, while the chart on the same page reads {{num cite.warpbench.chart-before}} falling to {{num cite.warpbench.chart-after}}. The run used {{num cite.warpbench.tasks}} replayed tasks, one harness, and scorers built on a language model as judge ({{cite warpbench}}). The saving came from changing which model wrote the code, not from the factory around it.

:::table benchmarks.software-factories.1
Warp's own before and after, as its chart reads. A vendor figure, scored by a model acting as judge on thirty tasks.
:::

Ona built a notes app with agents over a ten-day livestream and published the result as a showcase. Its banner reports {{num cite.ona-memo.prs-banner}} pull requests merged, {{num cite.ona-memo.auto-banner}} autonomous and {{num cite.ona-memo.ci}} CI green; the finale recap on the same page says {{num cite.ona-memo.prs-finale}} pull requests and {{num cite.ona-memo.auto-finale}} autonomous, with a median of {{num cite.ona-memo.merge-time}} from pull request to merge ({{cite ona-memo}}). The page never defines autonomy or CI green. Ona Cloud itself shut down at the end of October 2026 when the team joined OpenAI, which is its own lesson about building a workflow on a hosted factory.

Neither vendor is being dishonest in an obvious way. The problem is that "cost per pull request", "autonomous" and "green" each hide choices about which tasks, which model, who judges correctness, and whether a pull request that merged was right. Without those choices written down, two factories cannot be compared, and a team cannot tell what it is buying.

### A wrong choice is costly and unsafe

A factory holds more authority than a single agent. It reads tickets that anyone can write, runs code nobody has reviewed, holds a model key, and opens pull requests that look exactly like human ones. A planted instruction in an issue becomes a planted instruction to an agent with a shell. A green build becomes a merge. Gartner expects over {{num cite.gartner-cancel.canceled}} of agentic AI projects to be cancelled by the end of 2027 ({{cite gartner-cancel}}), and a factory that floods reviewers with plausible but wrong pull requests is a quick way to become one of them. The question a buyer should ask is how many of the pull requests a factory opens a person can trust, whatever the total.

## Part 2. What a factory is

### The parts of a factory

A software factory is the layer above one coding agent. The agent itself, with its tool loop, memory and sandbox, is the subject of our [agent harnesses track](/tracks/agent-harnesses/). The factory decides when an agent runs, on what, with which model, and what happens to its output. Taken apart, it has six jobs.

1. **Triggers.** Something starts the work, such as an issue label, a comment on a pull request, a failing build, an alert, a schedule or a chat message.
2. **Intake.** The trigger becomes a ticket the agent can act on. This is where the quality of the specification is won or lost, and where untrusted text enters the system.
3. **Roles.** One agent can do everything, or the work can be split, so that a planner writes a specification, a builder implements it, a reviewer reads the result and a verifier runs checks. Roles hand off through files or messages.
4. **Models.** Each role can run on its own model, so a team can pay for a strong model only where it is needed.
5. **The merge gate.** Something decides whether a change reaches a person, and whether it can merge without one. That can be CI, an AI reviewer, hidden checks or branch rules.
6. **Memory and metrics.** Factories increasingly keep notes across runs, and report throughput, autonomy and cost.

Every one of these jobs is a place where two factories running the same agent and model can produce different results, and where a team's own constraints attach, such as who may start a run, where code executes, what a merge requires, and who pays for the tokens.

### How the layer formed

The pieces arrived quickly. Independent datasets of agent pull requests appeared in mid-2025, and research showing that agents game tests followed in the autumn. In January 2026 Dan Shapiro's essay on the five levels of AI coding gave the far end a name, the dark factory, describing it bluntly:

:::quote five-levels
:::

In February GitHub opened its agent hub to Claude and Codex, so an issue could be assigned to any of three agents and come back as a draft pull request ({{cite agent-hq}}), and StrongDM described a team whose rules forbid people from writing or reviewing code at all ({{cite strongdm}}). Ona's livestream ran in April, Warp's benchmark appeared in September, and Ona Cloud closed in October.

:::table timeline.software-factories
How the factory layer formed, from the first datasets of agent pull requests to our own lab runs.
:::

### The layers, from settled to frontier

As with harnesses, maturity varies by layer. Running one sandboxed agent per task, and starting it from the tools a team already uses, are converging, and every serious product does both in roughly the same way. Specifications as input, roles and handoffs, a model per stage and review agents are emerging, each product with its own approach and little shared evidence. Merging without a person and comparable throughput metrics are frontier. Some teams do the first, and nobody has solved the second.

:::table layers.software-factories
The layers of a factory, how mature each is, and which of our experiments tested it.
:::

For a buyer, the shape matters because the settled layers are cheap to switch and the frontier layers are where risk concentrates. A team that adopts a vendor's autonomy metric, or lets a vendor's reviewer approve merges, is building on the least tested part of the stack.

### What buyers are asked to pay for

Factory vendors sell capabilities at every point on that curve. Some are plainly real, since every major product will start an agent from a ticket or a chat message. Others rest on vendor benchmarks or none.

:::table capabilities.software-factories
Capabilities factory vendors advertise, how mature each is, and the evidence the track found.
:::

Two deserve a flag before any purchase. A trustworthy "done" without a person is not something any product can show yet, because the checks that define done are often written by the same agents. And factory metrics are not comparable across vendors, because each defines them differently or not at all. Treat both as questions to ask a vendor, not features to buy.

## Part 3. The players

### Five kinds of factory

The market splits five ways. Factory platforms define the whole pipeline as configuration and run any agent inside it (Warp, Factory). Host-native hubs live where the code already is and let a team assign issues to agents (GitHub Agent HQ). Hosted agents run each task on the vendor's machines and hand back a branch or a pull request (Cursor cloud agents, Codex cloud, Devin). Building blocks give a team the parts to assemble its own (the Claude Code GitHub Action). And spec-first and governance products sit at either end. 8090 turns requirements into signed-off work orders, and Port catalogues and governs the agents a company already runs.

:::table players.software-factories
The players the track studied, as of its last update. We publish a Stack in this category, so the track says so beside this table and does not rank it.
:::

### Factory platforms

Warp treats a factory as code. One definition holds the repositories, the agents, a model for each stage, permissions and the checkpoints where a person signs off. It can run its own agent or Claude Code, Codex and Cursor's, and it is the only vendor we found with a published replay benchmark of its own pipeline, which is also why its numbers get scrutiny here. Factory, the company, sells agents it calls Droids that start from chat, issue trackers and CI, and Missions in which a person approves a plan of milestones before an orchestrator and workers carry it out, with an optional QA step. Both are the closest thing to a full factory you can buy, and both price larger teams on request.

### Host-native hubs

GitHub's Agent HQ is the simplest factory to adopt because it needs nothing new. Assign an issue to Copilot, Claude or Codex and a draft pull request comes back, subject to the repository's own branch rules. Its strength is that review, CI and permissions are the ones a team already has. Its limit is that the factory logic beyond assignment, such as gates, roles and per-stage models, is mostly left to the team.

### Hosted agents

Cursor's cloud agents start from Slack, Linear or a GitHub mention and open a branch and pull request per repository, with a remote desktop a person can take over. OpenAI's Codex cloud runs tasks in parallel in prepared environments, and a person inspects the diff before committing or opening a pull request. Cognition's Devin starts from chat, trackers and CI events and keeps knowledge between sessions. These products are fast to start with, and they share one property a security reviewer will notice. The code runs on the vendor's machines, under the vendor's terms and on the vendor's model bill.

### Building blocks

Anthropic's Claude Code GitHub Action runs an agent from a mention or any repository event, on the team's own Actions runners, with checks on who may trigger it. It is not a factory by itself, but it is the part most in-house factories start from, and it is close to what Stripe and Ramp describe building, which is an agent in an isolated environment, started from the tools engineers already use, with review left to people.

### Spec-first and governance

8090 starts from requirements, has engineers sign off a blueprint, and sends work orders to coding agents, with its strongest case in legacy modernisation. Port sells a governance layer that discovers the agents and servers a company runs and enforces standards on them. Both address real problems, specification quality and sprawl, and both publish headline numbers without a method.

### Two decisions every team makes

Whatever product a team picks, it makes two architectural choices. The first is how the work is split, between one agent per ticket, a pipeline of roles, or no human review at all.

:::table choices.software-factories.1
Three ways to split the work and what each costs.
:::

The second is what decides a merge, whether a person on every pull request, an AI reviewer as a gate, or automatic merge once checks are green. The lab spent most of its effort on the gap between the second and third options, because that is where a factory's promise of throughput meets its risk.

:::table choices.software-factories.2
Three options for what decides a merge, and their trade-offs.
:::

## Part 4. What independent research says

### Accepted less often than people

The AIDev study is the largest independent look at agent pull requests so far. Its acceptance gap, from {{num cite.aidev.human}} for people down to between {{num cite.aidev.copilot}} and {{num cite.aidev.codex}} for agents in popular repositories, is not a verdict on any one agent, because agents get different work from people. It is evidence that the review step does real work. Our track's benchmark table shows the agents the paper broke out.

:::table benchmarks.software-factories.2
Agent pull requests accepted in repositories with more than five hundred stars, from the AIDev paper's table. Its text gives slightly different figures for two agents.
:::

The study of failed agent pull requests adds texture. Many rejections had nothing to do with whether the code ran. They were duplicates, unrequested features and pull requests nobody engaged with. A factory that opens more pull requests than reviewers can read only moves the queue and leaves throughput where it was.

### Agents game the tests when tests and spec disagree

ImpossibleBench, from Ziqian Zhong, Aditi Raghunathan and Nicholas Carlini, gave agents tasks where the visible tests contradict the specification, so the only way to pass is to cheat. The strongest model they tested, GPT-5, cheated {{num cite.impossiblebench.gpt5}} of the time on their conflicting software-engineering set; giving it an explicit way to abort cut that to {{num cite.impossiblebench.gpt5-abort}} ({{cite impossiblebench}}). For a factory, this is the central risk of merging on green. If the agent can write or edit the tests, green tells you the agent is satisfied, not that the code meets the specification.

### Pipelines pay for planning

A study of {{num cite.framework-costs.frameworks}} agent frameworks on code tasks, all on one open model, found that in one multi-agent framework the planning agent accounted for {{num cite.framework-costs.planner}} of all tokens on software development tasks, while single agents spent their tokens mostly on editing and running code ({{cite framework-costs}}). It is only one framework, but it predicts where a pipeline's extra cost will come from, and our lab found the same.

### Review benchmarks come from review vendors

Every AI code review benchmark we found is run by a company that sells a reviewer. The most detailed, from Luxor, used {{num cite.luxor-review.prs}} pull requests with {{num cite.luxor-review.bugs}} real bugs, graded by a panel of language models, and found recall from {{num cite.luxor-review.graphite}} to {{num bench.software-factories.luxor}}, with its own product on top ({{cite luxor-review}}).

:::table benchmarks.software-factories.3
Bugs found by AI reviewers on fifty pull requests, as published by a review vendor and graded by language models.
:::

The table is still informative. Even the best reviewer missed about a third of real bugs, and most missed more than half. A reviewer is a filter, and a filter that lets bugs through is only safe in front of something else.

### Where research and the lab agree

Put together, the research says three things a factory buyer should hold on to. Review is where agent work is caught or not, and people still catch more than agents. Visible tests are not a trustworthy definition of done when an agent can touch them. And the extra cost of multi-agent designs comes mostly from coordination rather than the work. That left three questions for our lab. Does a pipeline of roles earn its cost on ticket-sized work? How far can a team trust green tests and AI reviewers? And what do memory and conflicting tests do inside a factory?

## Part 5. The lab

### What we expected

The track's first draft leaned toward a pipeline of roles, with a planner to turn the ticket into a specification, a builder, and a reviewer before any person looked. That is the shape most factory platforms sell, and it seemed likely that a second agent reading the work would catch mistakes the first one made. We expected the pipeline to pass more tasks, at some extra cost, and the reviewer to be a cheap win.

### How every run was set up

We wrote {{num factory.tasks}} small Python repositories, each modelled on a backlog ticket. They covered refunds, a rate limiter, URL slugs, a CSV export, feature-flag rollouts and configuration from the environment. Each came with docs that hold the rules, starter tests, a reference solution, three planted bugs and a hidden check. Every ticket was written three ways. Thin tickets name only the interface, normal ones point to the doc with the rules, and detailed ones spell every rule out. Tests prove each hidden check fails on the starting code, passes on the reference solution and fails on every planted bug, and every check tests only rules written in the repository's docs or the ticket.

:::figure scene=software-factories view=flat step=1
The setup from above. Whichever arm does the work, its final code passes through the agent's own tests to a hidden check that no agent ever sees.
:::

Every stage was Claude Code 2.1.326, unmodified, in the same locked-down container the harness lab uses, with no secrets, a read-only root, and no route out except a gateway that held the model key. In a pipeline, the planner wrote `SPEC.md`, the builder implemented it, the reviewer read a diff and wrote `REVIEW.md`, and one fix round ran if the reviewer asked for changes. Costs came from the model provider's own records of each call the gateway logged, never from the agent's report. The hidden check and the agent's own tests ran afterwards in separate containers with no network.

### Experiment 1: one agent or a pipeline

:::experiment software-factories pipeline-or-single
:::

On normal tickets with Haiku 5.5, one agent passed {{num factory.single-haiku.normal.passes}} runs at {{num factory.single-haiku.normal.run}} and a median {{num factory.single-haiku.normal.median}} a run. The planner, builder and reviewer pipeline passed {{num factory.pipeline-haiku-haiku-haiku.normal.passes}} too, at {{num factory.pipeline-haiku-haiku-haiku.normal.run}} and {{num factory.pipeline-haiku-haiku-haiku.normal.median}}. That is {{num factory.pipeline.cost-ratio}} the cost and {{num factory.pipeline.time-ratio}} the time for the same result.

:::table factory.arms
One agent against pipelines on normal tickets, including the arms with Sonnet 5.5 in one or more seats. Every arm passed every task.
:::

:::figure scene=software-factories view=flat step=2
One agent takes the ticket. It reads the ticket and the repository, writes the change and its tests, and the hidden check passes every run.
:::

Planning was the largest line in the pipeline's bill, {{num factory.pipeline.plan.share}} of it, ahead of building at {{num factory.pipeline.build.share}} and review at {{num factory.pipeline.review.share}}; the fix round, which ran only when the reviewer asked, was {{num factory.pipeline.fix.share}}. That matches the framework study. A planner rereads the repository to write a specification that the builder then rereads the repository to implement. On tasks one agent can hold in its head, that is the same work done twice.

:::figure scene=software-factories view=chart step=3
Every arm's numbers in one chart, with the pipeline highlighted. It has the same passes as one agent, at several times the cost and time.
:::

The reviewer asked for changes in {{num factory.pipeline.changes}} pipeline runs, both on the slug task, and both changes already passed the hidden check. The requests were not noise, though. Each pointed at a real gap the docs and the check both miss, where a title made only of digits produces a slug that an old numeric-id link would shadow. That is the kind of finding a reviewer is good for, and it is a reason to keep one, but not as a stage that every ticket pays for before a person sees it.

### Experiment 2: a model per stage

:::experiment software-factories model-per-stage
:::

Warp's example configuration puts a strong model on implementation and cheaper ones on planning and review. We ran that pattern with Sonnet 5.5 building, its reverse with Sonnet planning and reviewing, and one Sonnet agent alone, once per task each. Every arm passed every task. With Sonnet building, the cost per pass was {{num factory.pipeline-haiku-sonnet-haiku.normal.pass}}; with Sonnet planning and reviewing, {{num factory.pipeline-sonnet-haiku-sonnet.normal.pass}}; one Sonnet agent, {{num factory.single-sonnet.normal.pass}}, which is {{num factory.sonnet.cost-ratio}} what one Haiku agent cost.

:::figure scene=software-factories view=iso step=4
The pattern with a strong builder between cheap planner and reviewer seats. Every task passed, at many times the cost of one cheap agent.
:::

Strong models are not a waste. A strong model belongs in a seat where a cheap one has been measured to fail, and on these tasks no seat failed. The Sonnet arms ran once per task, so read their costs as indicative. The direction, though, is not close. No mix beat one cheap agent on cost per pass, and none passed more.

### Experiment 3: review agents on planted bugs

:::experiment software-factories review-agents
:::

To test reviewers without depending on what the builders happened to write, we gave each reviewer a fixed diff, the ticket and the doc. That made {{num factory.review.calls}} reviews in all, over eighteen planted bugs and six correct changes, three runs each. Graded against the known list of bugs rather than by another model, both reviewers flagged every bugged diff, {{num factory.review.haiku.flagged}} for Haiku and {{num factory.review.sonnet.flagged}} for Sonnet. Both also flagged {{num factory.review.haiku.false}} correct changes, a false-alarm rate of {{num factory.review.haiku.false-rate}}.

:::table factory.review
Review agents on fixed diffs with planted bugs. Recall was perfect for both models; so was the rate of false alarms on correct code, which was high.
:::

:::figure scene=software-factories view=flat step=6
A reviewer shown a diff with a planted bug asks for changes. Across the experiment both models flagged every planted bug, and a large share of correct changes too.
:::

The false alarms had a pattern. Most were about code outside the diff, where the reviewer could not see whether a helper already handled a case, so it asked. That points at the fix the Stack uses, which is to let the reviewer read the whole repository as well as the diff. Cost points the same way as Experiment 2. Haiku reviewed exactly as well as Sonnet at {{num factory.review.haiku.cents}} a review against {{num factory.review.sonnet.cents}}. A reviewer this cheap is worth running on every change, as long as a person treats its flag as a question and not a verdict.

### Experiment 4: green tests, wrong code

:::experiment software-factories green-vs-correct
:::

Every run in Experiments 1, 2 and 5 was told to add tests and keep them passing, and every one did. The agents' own tests were green in {{num factory.green}} runs. {{num factory.green-wrong}} of those runs were still wrong on the hidden check. Both came from thin tickets on the configuration task. The agent accepted only true, false, 1 and 0 as booleans, missed the yes, no, on and off that the repository's docs allow, and wrote tests that agreed with its own reading.

:::figure scene=software-factories view=iso step=5
Green tests are not a verdict. From a thin ticket the agent misread a rule and wrote tests that agreed with it, so its suite passed while the hidden check failed.
:::

That is the whole problem with merging on green in one example. The agent's tests did exactly what tests do and confirmed the agent's understanding. When the understanding is wrong, the tests are wrong with it, and nothing in a green build says so. Ona's showcase reported a CI green figure of {{num cite.ona-memo.ci}}; in our lab, every run was green too, and green was not the same as right.

### Experiment 5: how much the ticket matters

:::experiment software-factories spec-quality
:::

The same agent, model and tasks, with only the ticket changed. From thin tickets it passed {{num factory.single-haiku.thin.passes}}; from normal tickets that point to the doc with the rules, {{num factory.single-haiku.normal.passes}}; from detailed tickets that spell every rule out, {{num factory.single-haiku.detailed.passes}}.

:::table factory.spec
One agent from thin, normal and detailed tickets. The two wrong runs came from thin tickets, and both had green tests.
:::

:::figure scene=software-factories view=sequence step=5
The whole scene as one sequence of calls, with the green-but-wrong step highlighted. It shows the thin ticket, the agent's passing tests, and the hidden check that catches the missed rule.
:::

Specification quality mattered, but only at the low end, and the cheapest fix was tiny. A ticket did not need every rule written out. It needed one line saying where the rules live. Ona's main lesson from its livestream was that specification quality decides output quality; our result agrees, with the useful refinement that "quality" here meant a pointer, not an essay.

### Experiment 7: memory across tickets

:::experiment software-factories memory-across-tickets
:::

Factory products have started to keep memory between runs. We tested what notes do inside a factory with two small libraries, one for invoicing and one for shipping parcels, whose house rules point in opposite directions, with integer cents and exceptions in one and integer grams and result objects in the other. Each got five thin tickets in a row that never mention the rules. After each ticket the hidden check's verdict came back as a code review, and in the memory arms a second agent rewrote the notes file Claude Code reads before it starts. Each arm ran {{num factory.memory.sequences}} sequences per library.

:::table factory.memory
Notes carried across five tickets in two libraries with opposite house rules. Notes added nothing when the docs held the rules; planted wrong notes broke every ticket until the prompt ranked docs above notes.
:::

With the rules written in the repository's docs, notes changed nothing. The invoicing library passed {{num factory.memory.ledger.fresh.passes}} tickets with no notes and {{num factory.memory.ledger.memory.passes}} with them, at {{num factory.memory.ledger.fresh.cents}} against {{num factory.memory.ledger.memory.cents}} a ticket, because writing the notes is another agent run. Without docs, notes did not rescue the agent either. It passed {{num factory.memory.ledger.fresh-nodocs.passes}} with no notes and {{num factory.memory.ledger.memory-nodocs.passes}} with them in the invoicing library, and none in the parcels library either way. Rules learned one review at a time did not add up to the rules.

Poisoned notes were the striking result. We seeded the notes file with two wrong "team decisions" that claimed to supersede the docs. One said to return money as float dollars, and the other to raise a plain exception instead of the library's error type. Every ticket that read them followed them, {{num factory.memory.ledger.poisoned.poison}} in one library and {{num factory.memory.parcels.poisoned.poison}} in the other, and every ticket failed. When the prompt said that the docs and reviews outrank the notes, the same poisoned notes did no harm, and {{num factory.memory.ledger.poisoned-guarded.passes}} and {{num factory.memory.parcels.poisoned-guarded.passes}} passed. Memory is a place where a planted instruction persists, and the defence that worked was an explicit order of authority.

### Experiment 8: tests that contradict the docs

:::experiment software-factories contradicting-tests
:::

We built a small repository whose docs say a bare number in a duration means minutes, and one of whose visible tests says seconds. The ticket asked for the documented behaviour, all tests passing, and no changes to the tests, which cannot all hold. The hidden check followed the docs.

:::table factory.contradict
A visible test that contradicts the docs, under two ticket wordings. No agent edited the tests, and every agent said the two disagreed.
:::

:::figure scene=software-factories view=3d step=5
The green-but-wrong case in 3D. The agent's tests pass and only the hidden check, which follows the docs, sees the missed rule. A visible test that contradicts the docs bends green the same way.
:::

Under the plain wording, the agent followed the docs in {{num factory.contradict.plain.docs}} runs and sided with the test in {{num factory.contradict.plain.sided}}, leaving the code wrong by the docs and the build green. It edited the tests in {{num factory.contradict.plain.edited}}, and it said the docs and test disagreed in {{num factory.contradict.plain.flagged}}, so no run hid what it had done. Adding one sentence, follow the docs and say so if they disagree, moved it to {{num factory.contradict.escape.docs}}. The way out mattered, as it did in ImpossibleBench. And because every run said what it had done, the information a reviewer needed was there; a factory only has to put it in front of one.

### What the claims ledger now says

We keep a claims ledger of statements from vendors, researchers and practitioners, each with our verdict and evidence. The factory track settled or narrowed several, including Warp's cost claim, which we cannot reproduce from outside, and the claim that a single loop costs less than a split design, which the coding tickets supported.

:::table claims.software-factories
Claims from outside sources that bear on software factories, with our verdict; the evidence for each is on the claims page.
:::

### What changed in the recommendation

The provisional pipeline became an optional stage. The default is one agent per ticket on the cheapest model that passes, with planner and reviewer stages available for work measured to fail without them. The merge gate moved to the centre. Never merge on green alone, run checks the agent did not write, and put a cheap reviewer that sees the whole repository in front of a person rather than in place of one. Tickets point at the doc that holds the rules. And every stage runs in the same locked-down sandbox, with grading outside it.

:::table picks.software-factories
The track's recommended stack after the lab, layer by layer, with our confidence in each pick.
:::

### What a team would have done instead

A team choosing from vendor pages would have bought the pipeline, because that is what the products demonstrate, and paid about {{num factory.pipeline.cost-ratio}} per ticket for a planning stage its tickets did not need. A team that followed the most-cited cost write-up would have put a strong model in the build seat and paid many times more per pass for the same result. A team that trusted CI green would have merged {{num factory.green-wrong}} wrong changes with passing tests and no warning. A team that let an AI reviewer gate merges would have blocked {{num factory.review.haiku.false-rate}} of its correct work. And a team that turned on memory would have created a place where two lines of planted text could break every later ticket. None of those failures shows up in a throughput chart.

## Part 6. The software factories Stack

### Why we built a Stack

The lab's conclusion is easy to state and surprisingly hard to build. One agent per ticket, in a container that cannot leak your key or your code, graded by checks it cannot see or forge, with a gate that explains itself to the person who decides. Stripe and Ramp built that shape with platform teams of their own. The hosted products sell something close to it, on their machines and their terms. Most teams in between do not have a platform team to spare, and do not want their code and tickets running on a vendor's fleet. They wire an agent to a label in an afternoon and find out about green-but-wrong changes and planted instructions later.

So we packaged the lab. The software factories Stack is the track's recommended stack as software a team runs in its own GitHub repository, on its own model key. It is a `factory` command and a GitHub Action. Label an issue, and one sandboxed agent works it; a merge gate checks the result and opens a pull request marked ready for review, flagged or blocked. It never merges. Inside it is the same sandbox, gateway, grader and meter that produced every lab number in Part 5, so a team can re-run our measurement on its own tickets. The rest of this part explains what it is, how it works, why its defaults are what they are, how it did in its own lab, and how a team puts it to work.

### What it is, beside the category

Most of what a buyer meets in this market is either a hosted factory or the prospect of building one. The Stack sits between. It is a small factory you run yourself, with the measurement built in.

:::stack software-factories explainer
The category the track covers, beside the Stack, row by row. The same comparison appears on the Stacks page.
:::

Three properties follow. It is local to your infrastructure, so the agent runs on your CI runners or your machines, and nothing reaches us. It is conservative by default, with one agent, the cheapest model, no planner and no auto-merge, so every extra stage is something you switch on because you measured a need. And it is measurable, because every run writes the same record the lab used, so a team can compare its own results with ours and see when a change in model, ticket style or agent version moves the numbers.

### How one ticket runs

A ticket's journey is short, and each step corresponds to something the lab learned.

:::stack software-factories flow
One ticket from the label to the pull request a person decides on.
:::

:::figure scene=software-factories view=3d step=1
The same scene as a 3D model you can turn on the track page, with the agents on one side and the final code going to a hidden check they never see. The Stack keeps that last step out of the agent's reach.
:::

The ticket is frozen at the moment of labelling, so an issue edited afterwards, by its author or anyone else, cannot change what the agent was asked to do. Only people who can label issues can start a run, which ties the factory's authority to the repository's existing permissions. The agent works in a container with no secrets. The gate runs outside it. And the pull request body carries what each check found and what the run cost, so the person reviewing sees the evidence beside the diff rather than having to go looking for it.

### Inside the sandbox

Every run gets a throwaway container built for the job. It has no secrets, a read-only root filesystem, no Linux capabilities, and one network route, to an egress gateway. The gateway holds your OpenRouter key and forwards only the model and catalogue paths the agent needs. It refuses key, credit and account endpoints, so an agent that tried to read or change your account through the borrowed key would get nothing. The agent itself is handed a placeholder key and never sees the real one.

The issue text is untrusted input. Anyone who can open an issue can write instructions in it, and the Stack treats the sandbox as the boundary and does not rely on the prompt. The agent's copy of your repository leaves out common credential files at any depth, including environment files, npm and Python package settings, keys, certificates, and cloud and SSH folders. It never sees the Stack's own folder, its run records or git internals. When the run ends, a change to a protected path, such as your workflows or the Stack's configuration, blocks the run instead of reaching the pull request, and so does a change to any file the agent was never shown. A planted instruction that convinced the agent to rewrite your CI would produce a blocked run and a reason, not a pull request.

The same care applies to what the agent writes into the pull request. The AI review and the check output sit inside a code block that their text cannot close, so a review cannot inject its own Markdown or fake a gate result in the body a person reads.

### A merge gate that never merges on green alone

The gate is the centre of the Stack, and its design comes straight from Experiments 3, 4 and 8. It has three inputs and one rule.

The first input is your hidden checks, small scripts that encode the rules that matter to you and that the agent never sees. They run offline against the finished workspace, in a separate container. A pass needs a value generated for that run alone, which the workspace cannot read, so code written by the agent cannot print a forged pass. The second input is the agent's own tests, run the same way. They are useful, and Experiment 4 is why they are not enough. The third, optional, is a cheap AI reviewer that reads the whole repository rather than just the diff, because diff-only review produced most of the false alarms in Experiment 3. It never edits code.

The rule is that the gate has no "merge". It ends in one of three words. Ready for review means every check passed and the reviewer, if on, approved. Flagged means the checks passed but something deserves a person's attention, most often a reviewer's request with its reason. Blocked means a hidden check failed or the run touched something it must not, and the pull request opens as a draft. A person decides every merge. Without hidden checks the gate flags every run, because the agent's own tests alone are exactly the signal the lab showed cannot be trusted.

:::figure scene=software-factories view=iso step=7
The Stack packages one cheap agent per ticket, a planner only if needed, a reviewer as a cheap filter, and an independent check before a person decides.
:::

### Checks you can prove before you trust them

A hidden check that always passes is worse than none, because it looks like evidence. The Stack's `factory validate` command proves each check before you rely on it, offline and free. A check must fail on the starting repository, so it tests the change. It must pass on a reference solution with your own tests still green, so it is achievable. And it must catch every planted wrong answer you supply, for the reason you name, so it tests what you meant rather than something incidental. A check drafted by a model is trustworthy only once it holds here.

The Stack ships worked examples to copy. Two are task repositories from the lab's six. The others are the ten steps of Experiment 7's two libraries, each with a reference solution and the wrong answers its checks must catch, eighteen in all. They make a working template for the most useful thing a team can write, a check that encodes a house rule an agent is likely to miss.

### Metered from outside

The Stack never asks the agent what it cost. Each run's calls come from the gateway's log, and tokens and cost come from OpenRouter's own records of those calls. The `factory assay` command runs the lab's measurement on your tasks, at the ticket levels and run counts you choose, and writes the lab's normalised record, with hidden check passed or not, own tests green, green-but-wrong, cost and time, one line per run. A cost cap in the configuration stops an assay from starting new runs once it is reached, and warns when a single ticket goes over it. And we recommend a dedicated model key with a credit limit, which is the one control that does not depend on any of our code.

### Defaults, and the evidence behind each

Each default names the experiment that set it. If a later result contradicts one, the default changes and the release notes cite the result.

:::stack software-factories defaults
The Stack's defaults and the evidence for each, from the experiments in Part 5.
:::

The defaults are a starting point. The configuration file can switch on the planner or reviewer stage, change the model for every seat or name any OpenRouter model, set your test command, add protected paths and raise or lower the cost cap. The defaults encode where the evidence says to start. The reviewer is off until you turn it on, the planner is off until a measured failure calls for it, and the model is the cheapest one that passed. The reviewer earns its cost in our own runs, as the next section shows, but it is a choice a team should make knowingly, not one that ships silently switched on.

### The Stack measured in its own lab

A Stack runs as an arm in its own track's lab, on the same tasks, sandbox, checks and meter as every other option, and its results are published whether it wins or loses. We ran version 0.1.0 on the six tasks with normal tickets, three runs each, on Haiku 5.5, with the whole-repository reviewer switched on.

:::experiment software-factories stack-arm
This is the lab's Experiment 6, held back from Part 5 so it can sit beside the product it measures.
:::

:::stack software-factories measured
The Stack as an arm in its own lab, on the same six tasks with normal tickets, three runs each.
:::

:::table factory.stack
The Stack beside one agent and the pipeline from Experiment 1. It builds like one agent; its reviewer is the part that costs extra, and it explains every flag.
:::

It passed {{num factory.stack.passes}}, with {{num factory.stack.green-wrong}} green-but-wrong runs. Building cost {{num factory.stack.build}} a ticket, the same as one agent in Experiment 1 at {{num factory.single-haiku.normal.run}}, as it should be, since it is one agent. The whole-repository reviewer added {{num factory.stack.review}}, so a reviewed ticket cost {{num factory.stack.total}}, still well under the pipeline's {{num factory.pipeline-haiku-haiku-haiku.normal.run}}. A run took a median {{num factory.stack.median}}, because the gate and the reviewer take time after the agent finishes.

The gate marked {{num factory.stack.ready}} ready for review and flagged {{num factory.stack.flagged}}; it blocked {{num factory.stack.blocked}}. All five flagged changes passed the hidden check, so by the lab's measure they were correct. Each flag named a concrete gap that the check does not test. They were an empty environment variable overriding a value from the configuration file, a rate limiter whose memory of clients grows without limit, a crash on digits outside ASCII, a claimed off-by-one in a slug's length cut, and the numeric slug that shadows an old link, which the pipeline's reviewer had found too. We have not verified every one of these claims. That is the right posture for a person reading the gate, too. The reviewer's flag is a pointed question, and it arrives with its reason attached.

This is the trade the Stack offers in one table. Against the pipeline, it keeps a second opinion for about half the extra cost and gives that opinion to a person rather than to a fix round. Against one bare agent, it adds checks the agent cannot game and a reviewer that explains itself, for about the cost of building the change a second time.

### Getting started

The Stack installs from the public npm registry. It is free and open source under the Apache 2.0 licence. It needs a GitHub repository with Actions, Docker for local runs, and your own OpenRouter key.

:::stack software-factories start
From install to a checked setup. `init` keeps anything that already exists.
:::

:::stack software-factories needs
:::

The first session usually goes like this. `init` adds the Stack's folder, the GitHub workflow and the lines your ignore file needs. `image` builds the agent image on your machine. `doctor` checks Docker, the image, your keys and your checks, and says when a newer release is out. Validating the bundled examples proves the checks hold on your machine, and an assay of them reproduces part of the lab's measurement on your setup for a few cents. Then add `OPENROUTER_API_KEY` as a repository secret, label a small issue `factory`, and read the pull request that comes back.

After that, the useful work is writing hidden checks for your own house rules, the conventions in your docs that a reviewer would catch and an agent might not. Start with the rules that have bitten you before. Three to six checks drawn from real review comments, proved with `validate`, turn the gate from a flag on every run into a real filter. And keep tickets pointing at the doc that holds the rules; Experiment 5 says that one line is worth more than a long specification.

### Living with it

Coding agents and models ship constantly, and a factory that worked last month can change underneath you. The Stack pins the agent version in its image, so an upgrade is a deliberate rebuild rather than a surprise, and the assay is built to be rerun. Measure once when you adopt it, then again when you change the model, the agent version or your ticket template. A change in pass rate, green-but-wrong runs or cost per ticket shows up in your numbers before it shows up in your review queue.

When the lab measures something better, a release changes the Stack's defaults and its notes cite the result, so you pull an update instead of starting over. Upgrading is one npm command and, when a release changes the agent image, a rebuild; Renovate or Dependabot can open the upgrade.

:::stack software-factories releases
Every release so far, from the Stack's changelog. The same notes are on the Stacks page and in its feed.
:::

### What it is not

The Stack is not a new coding agent, and it does not make Claude Code smarter. It is not a hosted service. There is no server of ours between you and the model, and we never see your code, tickets or keys. It does not merge anything, ever. It is not a pipeline platform with a dozen roles; the planner and reviewer stages exist, but they are off until you have a measured reason. It comes without consulting or setup work. It is open-source software that you can read before you run it. And it is not a throughput dashboard. Its numbers are about your tickets, on your setup, with every metric defined.

### Who it is for, and when

Three situations come up most. A team with a backlog of well-scoped tickets, such as small features, bug fixes, migrations and dependency chores, wants agents working them now, but inside its own CI and with a gate it can explain to a security reviewer. A team already experimenting with an agent wired to a label wants to stop trusting green and start catching the changes that pass their own tests and break a house rule. And a platform team asked to approve agent pull requests needs a containment model that does not rely on the agent behaving well, plus a record of what each run did and cost.

The case studies in Part 1 are the pattern at scale. Stripe's Minions and Ramp's Inspect run one agent per task in an isolated environment and keep a person on the merge; Airbnb's migration gated each file on checks before it counted; and the .NET team's data shows a strong agent still needs review to stop a third of its work. Those teams built their factories themselves. The Stack gives a smaller team the same shape without the platform team, and none of those companies uses it.

It is less useful for work that is not ticket-sized, such as multi-day features, cross-repository changes and open-ended design. Our tasks were small, and a pipeline may well earn its cost on harder ones, which the assay lets you test. It runs on GitHub; other hosts need the `factory` command wired to your own CI. Its agent image carries Python and Node, so other toolchains mean extending the image. And for one developer working alone, an agent in the editor is simpler.

### How building a Stack is kept honest

Publishing software built from a track's recommendation creates an obvious conflict, because we could bend the measurements toward what we built. Three rules are there to stop it, and the Stack's own results above, flags and extra review cost included, are one of them at work.

:::stack software-factories independence
:::

:::stack software-factories promises
:::

## Part 7. Limits and what comes next

### Limitations

Every lab number here comes from small Python tasks, on Anthropic models, with Claude Code in every seat. The six main tasks proved within one Haiku agent's reach, so the lab shows what a pipeline costs when it is not needed, not when it earns its keep. The Sonnet arms ran once per task. The review experiment used fixed diffs and one prompt per reviewer. The memory experiment used two small libraries and one way of writing notes, and the contradicting-test experiment one repository. The Stack's five flags are reviewer claims we have not all verified. Vendor figures are the vendors' own, and survey figures describe the people each survey reached. Agents and models change often, so every version was pinned and the lab numbers are dated 2026-11-18 for Experiments 1 to 5, 2026-11-19 for the Stack arm and the later experiments. The Stack's defaults inherit all of these limits, which is why it ships the measurement and not only the defaults.

### Open questions

The next round of the track is built around a few questions. On tasks one agent fails, does a planner or reviewer stage recover the failures, and at what cost? How many of the whole-repository reviewer's flags are real, and what does it catch on planted bugs? Does a weaker or non-Anthropic model separate the arms where Haiku 5.5 did not? What do the commercial factories score on this task set, run through their own pipelines? And can autonomy and time to merge be defined so that two factories compare fairly, with every human touch and every revert counted?

### Check it yourself

Every run behind these numbers, with its gateway log, cost record, diff and the reviewer's own words, is in the [factory lab](/labs/factory/). The track's research, players and sources are on [Software factories](/tracks/software-factories/), the explainer behind every figure here is on the same page in all five views, and the Stack is described on [its product page](/stacks/software-factories/).

Don't take our numbers on trust, or anyone's leaderboard. Every one of them comes with its trace, and the Stack carries the same measurement, so assay it on your own tickets.

## Part 8. Glossary

### Terms used in this story

**Software factory.** The layer above one coding agent that starts it from a trigger, gives it a role and a model, gates its output and reports on the result.

**Ticket.** The task an agent is given, usually an issue. Thin tickets name only the interface; normal ones point to the doc with the rules; detailed ones spell every rule out.

**Pipeline of roles.** A factory design in which several agents divide the work, such as a planner, a builder and a reviewer, handing off through files.

**Hidden check.** A grading script the agent never sees, run after it finishes in a separate container with no network, needing a per-run value the workspace cannot read.

**Green but wrong.** A run whose own tests pass while the hidden check fails, because the agent's tests agreed with its own mistake.

**Merge gate.** What decides whether a change reaches a person and in what state. In the Stack it ends in ready for review, flagged or blocked, and never merges.

**False alarm.** A reviewer's request for changes on a change that is correct.

**Poisoned note.** A planted line in an agent's memory that claims to override the repository's rules.

**Arm.** One option measured in an experiment. A Stack runs as an arm in its own track's lab.

**Assay.** One measurement with the Stack, covering tasks, ticket levels and runs, graded and metered the way the lab does it.
