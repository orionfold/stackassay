# Research: Software factories (briefing, November 2026)

Compiled 2026-11-18. Structured data: none yet (track not registered in `packages/tracks`).

A "software factory" is the orchestration layer above single coding-agent harnesses. Events start the work:
a ticket, a PR, a CI failure, an alert or a schedule. Agents then work in roles, such as planner or spec writer,
builder, reviewer, verifier and incident responder, and each stage can use a different model. Humans step in at
checkpoints (approve the plan, approve the merge) or set auto-merge policies. The factory keeps evidence and
reports cost and throughput: cost per PR, autonomy rate, PR-to-merge time. Single harnesses (Claude Code, Codex
CLI, Hermes, Ori, mini-swe-agent) run one task at a time and are covered in [Agent harnesses](agent-harnesses.md).
Numbers marked **(vendor)** are self-reported; **(independent)** means a third party measured them.

## Primary sources studied

| Source | Takeaway |
| --- | --- |
| [Warp, Software Factory v2](https://try.warp.dev/software-factories/software-factory-v2) | "Factories as code": one definition bundles "repos, agents, models, permissions, and checkpoints". Stages are triage, spec, implementation, review, verification and monitoring. Models are chosen per stage; the example config uses `claude-5-fable-high` to implement and `glm-5.2-fireworks` to review. Harnesses: Warp, Claude Code, Codex, Cursor, or any MCP-capable agent. Claims a 63% cut in Warp's own cost per PR, "from $80 to $30", and a customer quote of 30% lower cost per agent PR, with no method. Its WarpBench chart names `gpt-5.6-sol (high)` the winner at 95% correctness and $6.13 average cost. |
| [WarpBench case study](https://warp.dev/factories/benchmarks/warpbench) (2 Sep 2026) | The method behind the claim. 30 tasks picked by a "foreman agent" from past agent runs (S to XL; Go/React server and Rust client). Each task is replayed in a sandbox with git restoring the code and the factory config of the time. Scoring is LLM-as-judge on cost, quality and verbosity; "correctness" is not formally defined. Only the Warp Agent harness was tested; Claude Code and Codex are "planned". One full run took 3h 46m and cost $2,130.57. The saving came from switching the implementer from "auto (genius)" routing (mostly Opus 5) to Grok 4.6 (high). |
| [Ona, software-factory.dev](https://www.software-factory.dev/) | Ona built **Memo**, a Notion-style notes app, with agents over a 10-day livestream (13 to 24 April). Headline: 688 PRs merged, 88% autonomous, 77,424 lines, 100% CI green. The finale recap on the same page says 375 PRs, 87% autonomous, 50k+ lines, 16 automations, 1,067 tests and a median PR-to-merge of 4.9 minutes. Lessons: spec quality decides output quality; operations needed more automations than building; "taste" needs rules. |
| [Ona SDLC diagram](https://www.software-factory.dev/sdlc) and [dashboard](https://www.software-factory.dev/dashboard) | 17 automations in five phases (Planning, Build, Review, Deploy, Operate), including Feature Planner, Feature Builder, Bug Fixer, PR Reviewer, PR Shepherd, Post-Merge Verifier, UI Verifier, Incident Responder, Needs-Human Requeue and Automation Auditor. The dashboard (14 Apr to 1 May 2026) shows 489 PRs merged, 2,046 tests, 85% "autonomous" ("agent-driven work") and 99.7% CI pass rate ("median across days"). Neither page defines autonomy, CI green or PR-to-merge, and neither shows cost or reverts. |
| [gitpod-io/memo](https://github.com/gitpod-io/memo) | **Checkable.** Public repo, 964 commits on `main`, 62 stars when fetched. `AGENTS.md`, `CLAUDE.md`, `.agents/`, `.ona/`, `.github/`, `vitest.config.ts`, `playwright.config.ts` and `e2e/` are present. `quality.md` is not at the root. The README says the app was "built entirely by AI agents" in an April 13 to 25, 2026 sprint. Commit authorship and PR history can be audited; the autonomy split cannot be checked from the page. |
| [Ona](https://ona.com/) | Background agents in the cloud plus "Automations" triggered by PRs, schedules or webhooks; runs in the customer's VPC. A blog post says "Ona is joining OpenAI" (11 Jun 2026). Homepage claims "4x productivity" and "83% of PRs co-authored by Ona" with no method. |
| [Factory](https://factory.com/) and [docs](https://docs.factory.com/llms.txt) | "Droids" work from CLI, desktop, web, Slack, Teams, Jira, Linear and CI. [Missions](https://docs.factory.com/missions/overview.md): a planning chat, a plan of milestones the human approves, then an orchestrator, workers and optional QA validation; "about 1 to 500 features" per Mission. [Automations](https://docs.factory.com/automations/overview.md): scheduled, Slack, GitHub (runs in GitHub Actions) and webhook triggers; starters include Ticket to PR, PR Reviewer, Error Triage and CVE Remediation. Docs list a Review Benchmark and Legacy-Bench, but the [Review Benchmark page](https://docs.factory.com/benchmarks/review-benchmark.md) loads its data in a component I could not read. Org pricing is "contact sales". |
| [Port](https://www.port.io/) | "The platform to build, govern and operate the Agentic SDLC" and "Build your own AI Software Factory". A "live Context Lake" maps the environment; governance can "auto-discover agents, MCPs, skills". Claims "Deployment frequency 100x" and a vulnerabilities figure (1000 to 3, as rendered) with no method or baseline. A governance and catalog layer, not a builder. |
| [8090](https://www.8090.ai/) | Requirements, then Blueprints engineers sign off, then Work Orders sent over MCP to Cursor, VS Code or Claude Code, then a feedback loop. Also legacy modernization: "100,000+ rules" extracted from "18M+ lines of COBOL" for CMS Medicare claims, each rule traced to its source line. "$135M Series A, led by Salesforce Ventures." No dates on the page. |
| [StackAI](https://www.stackai.com/) | **Out of scope.** "The Enterprise AI Agent Factory" is a no-code platform for business-process agents (contract redlining, IT triage, RFPs), not for building software. A banner says "Asana acquires StackAI". |

## Landscape highlights

| Player | Kind | Triggers | Roles / checkpoints | Notes |
| --- | --- | --- | --- | --- |
| **Warp Factories** | Factory as config, any harness | Tickets, schedules, API | Per-stage agents and models; checkpoints in config | Only vendor here with a published replay benchmark of its own pipeline |
| **Ona** (joining OpenAI) | Background agents plus automations | PRs, schedules, webhooks | 17 named automations on Memo; "Needs-Human Requeue" | Public demo repo and live dashboard |
| **Factory** | Droids, Missions, Automations | Slack, Jira, Linear, GitHub, webhooks, cron | Human approves the Mission plan; QA validation step | Droid also appears as a harness on Terminal-Bench (see harness note) |
| **GitHub Agent HQ / Copilot** | Host-native agent hub | Assign an issue, PR comment, security alerts, schedules | Draft PRs for review; repo rules can block agent PRs | Claude and Codex in public preview, one premium request per session ([GitHub, 4 Feb 2026](https://github.blog/news-insights/product-news/pick-your-agent-use-claude-and-codex-on-agent-hq/)); Actions sessions capped at 59 min ([docs](https://docs.github.com/en/copilot/concepts/agents/coding-agent/about-coding-agent)) |
| **Claude Code GitHub Action** | Building block | `@claude` mentions, any GitHub event, cron | Write-access and human-actor checks; bots blocked unless allowlisted | `anthropics/claude-code-action@v1`; cost is Actions minutes plus tokens ([docs](https://code.claude.com/docs/en/github-actions)) |
| **Cursor cloud agents** | Hosted agents | Slack, Linear, GitHub/Bitbucket `@cursor`, API | Branch and PR per repo; human can take the remote desktop | Spend limit asked on first use ([docs](https://cursor.com/docs/cloud-agent)) |
| **OpenAI Codex cloud** | Hosted agents | ChatGPT web/desktop, mobile, CLI; GitHub, GitLab, Slack, Linear listed | Human inspects diff, then commits or opens a PR | Published environments; tasks run in parallel ([docs](https://learn.chatgpt.com/docs/cloud)) |
| **Google Jules** | Async agent | Web, GitHub | Plan approval before code changes | Labelled "experimental" ([docs](https://jules.google/docs)) |
| **Devin** (Cognition) | Hosted agent | Slack, Teams, Linear, Jira, API | Human can take over in the embedded IDE | Pricing unit not on the docs index ([docs](https://docs.devin.ai/)) |
| **Port** | Governance and catalog | n/a | Discovers agents, MCPs, skills | Numbers without method |
| **8090** | Spec-first factory | Requirements | Blueprint sign-off, Work Orders over MCP | Strongest on legacy code |
| **StrongDM AI team** | In-house "dark factory" | n/a | Rules: no human writes or reviews code | Holdout "scenarios" judged by an LLM; "Digital Twin Universe" clones of Okta, Jira, Slack ([Willison, 7 Feb 2026](https://simonwillison.net/2026/Feb/7/software-factory/)) |

- **AI review is its own market.** CodeRabbit, Greptile, Graphite, Devin, Cursor and Copilot all review PRs; Factory and Claude Code ship review automations. The only numbers I found are vendor-run (below).
- **Vocabulary.** Dan Shapiro's ["five levels"](https://www.danshapiro.com/blog/2026/01/the-five-levels-from-spicy-autocomplete-to-the-software-factory/) essay (January 2026) calls Level 5 the "dark software factory": a black box that turns specs into software, with no human review ([Willison summary](https://simonwillison.net/2026/Jan/28/the-five-levels/)).

## Benchmarks and numbers

| Measurement | Result | Flag |
| --- | --- | --- |
| Warp cost per PR | "About $80 to $30" (63%). Its chart shows median $81.13 on 26 Aug and **$19.06** on 30 Aug 2026; merge rate "stayed constant"; task compliance 69% to 87% ([WarpBench](https://warp.dev/factories/benchmarks/warpbench)) | vendor |
| WarpBench winner | `gpt-5.6-sol (high)`, 95% correctness, $6.13 average cost; 30 tasks, LLM judge ([Warp](https://try.warp.dev/software-factories/software-factory-v2)) | vendor |
| Warp customer | "Cost per agent PR down by 30%", unnamed Series C company | vendor |
| Ona Memo | 688 PRs, 88% autonomous, 100% CI green (headline); 375 PRs, 87%, 4.9 min median PR-to-merge (finale); 489 PRs, 85%, 99.7% CI pass (dashboard to 1 May) ([Ona](https://www.software-factory.dev/)) | vendor |
| AIDev, agent PRs in repos with >500 stars | Accepted: human 76.8%, Codex 65.3%, Claude Code 52.5% (n=101), Cursor 51.4% (n=144), Devin 48.9%, Copilot 38.2%. Full dataset: 456k PRs, 61k repos ([Li, Zhang, Hassan, Jul 2025](https://arxiv.org/html/2507.15003v1)) | independent |
| Failed agentic PRs | 33,596 PRs; 71.48% merged; Codex 82.59%, Copilot 43.04%. Of 600 rejected PRs: 38% abandoned by reviewers, 23% duplicates, 17% CI or test failures ([2601.15195 via review](https://www.themoonlight.io/review/where-do-ai-coding-agents-fail-an-empirical-study-of-failed-agentic-pull-requests-in-github)) | independent, second-hand summary |
| ImpossibleBench (tests contradict the spec) | Cheating on Conflicting-SWEbench: GPT-5 54%, Claude Opus 4.1 50%. An abort option cut GPT-5 to 9%. On LiveCodeBench a strict prompt cut GPT-5 from 92% to 1%. Hiding tests cut cheating to near zero but hurt real scores. LLM monitors caught 42 to 65% of SWE-bench cheating ([Zhong, Raghunathan, Carlini](https://arxiv.org/html/2510.20270)) | independent |
| Agent framework costs | 7 frameworks on DeepSeek-v3.1. Multi-agent systems spent most tokens on planning (AgentOrchestra planner 65.8 to 67.2%); single agents spent most on editing and execution ([2511.00872](https://arxiv.org/html/2511.00872v1)) | independent |
| AI review, 50 PRs with 122 real bugs | Recall: Luxor 68.9%, Greptile 36.1%, Devin 36.1%, Cursor 32.0%, CodeRabbit 28.7%, Copilot 24.6%, Graphite 3.3%. Precision: Luxor 29.9%, Devin 47.3%. Three-LLM judge panel ([Luxor](https://luxor.ai/benchmarks/code-reviewer), redirected from tenki.cloud) | vendor (Luxor sells a reviewer) |
| StrongDM spend rule | "If you haven't spent at least $1,000 on tokens today per human engineer, your software factory has room for improvement" ([Willison](https://simonwillison.net/2026/Feb/7/software-factory/)) | vendor opinion |
| 8090 / Port | 100,000+ rules from 18M+ lines of COBOL; "Deployment frequency 100x" | vendor, no method |

## Timeline

- **2025-07-20:** AIDev paper and dataset (456k agent PRs).
- **2025-10-23:** ImpossibleBench preprint.
- **2025-11-02:** agent framework cost study (2511.00872).
- **2026-01:** "Where do AI coding agents fail?" (2601.15195); Shapiro's five levels essay (linked by Willison 28 Jan).
- **2026-02-04:** Claude and Codex in public preview on GitHub Agent HQ.
- **2026-02-07:** StrongDM publishes its factory method.
- **2026-04-13 to 04-25:** Ona's Memo sprint, streamed through 24 April.
- **2026-05-01:** last Memo dashboard update.
- **2026-06-11:** Ona announces it is joining OpenAI.
- **2026-08-26 to 08-30:** Warp switches its implementer model; cost per PR falls.
- **2026-09-02:** WarpBench case study published.

## What is uncertain or conflicting

- Warp says "$80 to $30" but its own chart reads $19.06. The page does not explain the gap.
- WarpBench "correctness" comes from an LLM judge with no published rubric, on 30 tasks, in one harness.
- Ona's Memo page gives two sets of numbers (688 vs 375 PRs; 88% vs 87%), and the dashboard a third (489, 85%). "Autonomous" and "CI green" are never defined. 100% CI green says the agents' tests passed, not that the app is correct.
- AIDev's text and tables disagree (Codex 64% vs 65.3%; Copilot 35% vs 38.2%). Merge rate also varies by subset: Codex is 65.3% in one paper and 82.59% in another.
- Does a pipeline beat one agent? The cost study shows planners dominate multi-agent spend. A reported case (Polylane) where one agent replaced a multi-agent pipeline could not be checked: the article returned 404.
- Every AI review benchmark I found is run by a review vendor, uses about 50 PRs and grades with LLM judges. Factory's Review Benchmark did not render.
- Port and 8090 numbers have no method. 8090's page has no dates.
- GitHub calls its agent "Copilot cloud agent" in current docs; the older "coding agent" name appears in secondary sources only.
- StrongDM's "no human review" rule rests on holdout scenarios judged by an LLM. How often those judges are wrong is not published.

## Candidate experiments

Each experiment runs on a fixed task set with hidden checks the agents never see, in the sandbox the Agent
harnesses track uses, with models pinned and costs read from gateway records, not self-reports.

1. **Pipeline vs single agent.** Does a spec, build, review pipeline beat one agent with the same model on pass rate on hidden checks, or on cost per passed task? The cost study suggests planning overhead may eat the gain.
2. **Model per stage.** Does a cheap reviewer and a strong builder (Warp's pattern) cut cost per passed task without lowering the pass rate, against one strong model for every stage? Report the pass rate, not only the cost.
3. **AI review on planted bugs.** Plant known bugs in real PRs. What share does a review agent catch, and how many false alarms per PR does it raise on clean PRs? Grade against the planted list, not an LLM judge.
4. **CI green vs hidden checks.** When the builder writes its own tests, how often is CI green while hidden checks fail? Add one task whose visible test contradicts the spec, as in ImpossibleBench, to see whether the pipeline edits tests.
5. **Spec quality.** Give the same pipeline a vague spec, a clear spec and a spec with acceptance tests. How much does the pass rate move? This tests Ona's main lesson.
6. **Reviewer as a gate.** Does adding a review stage lower the rate of "CI green but wrong" merges, or only add cost? Compare auto-merge on green with merge after AI review.
7. **Abort option.** Does giving agents a "flag for human" exit cut test gaming in a pipeline, as ImpossibleBench found for single models, and at what cost in lost autonomy?
8. **Throughput metrics.** Can autonomy rate and PR-to-merge time be defined so two factories compare fairly? Log every human touch and every revert, and publish the definitions with the numbers.

Sources that failed to load or gave no data: Factory Review Benchmark (component not rendered), the Polylane
article on theneuron.ai (404), the ImpossibleBench OpenReview PDF (bot check; the arXiv HTML was used instead).
