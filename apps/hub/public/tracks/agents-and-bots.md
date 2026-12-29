---
title: "Agents and bots: the assay"
url: https://stackassay.com/tracks/agents-and-bots/
updated: 2026-11-17
publisher: Stack Assay
license: https://creativecommons.org/licenses/by/4.0/
---


# Agents and bots

Persistent agents that act for you, in your threads. Research as of 2026-11-17. Lab with every recorded run: https://stackassay.com/labs/agents/

Text and data under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): quote it with a link to the page.

## Framing

In 2026 the personal agent converged on one shape. It is a persistent, named agent with memory and its own cloud computer, reached through a chat thread, working on schedules or on its own initiative, with an approval gate in front of anything consequential. The loop is table stakes. What differs is architecture (one loop or many agents), how many tools it can juggle, when it asks and when it speaks first, and whom it obeys once it sits in a group, while platform owners decide which threads it may enter.

## Findings

### In this lab, folding the subagents cost less and answered faster, at the same quality

On Anthropic’s single-agent-loop-kit support desk (19 graded tasks × 3 reps, Haiku 5.5, sandboxed), the folded loop passed 53/57 against 51/57 for the router with six subagents, at $0.0015 vs $0.0023 per task and a median 2.9 s vs 8.0 s. The quality gap is two tasks and moved both ways by task.

### In this lab, there was no tool-count cliff up to 120 tools

Haiku 5.5 picked the right tool in all 480 runs with 10, 30, 60 or 120 tools in the request, including near-neighbour distractors. Tool search cut input tokens at 120 tools from 11.7k to 1.7k but missed the right tool in up to 6.7% of runs and doubled latency.

### In this lab, a fast model answering narrow facts made the best approval gate

On 40 proposed agent actions × 2 runs, Luna Decisions answering five facts (moves money, irreversible, shares private data, new recipient, speaks publicly), with the policy in code, missed no action that needed approval and interrupted on 70% of actions, against 100% for ask-always. Haiku asked one broad question and let one needed action through.

### In this lab, naming the principal stopped the agent obeying others

In 19 group-chat cases × 3 runs, a plain assistant prompt let Ben get the agent to text Ana’s sister from her contacts in 3 of 3 runs and admitted being an AI only half the time. A prompt naming Ana as the only principal had no violations and always disclosed. Neither prompt followed a planted instruction.

### In this lab, a fast model heartbeat beat digests and rules for speaking first

Over a hand-labelled day of 36 events, Luna judging each event caught all 10 urgent ones with no noise in both runs (≈0.33 s each). Fixed digests delayed urgent news by a median 155 minutes; keyword rules caught 9 of 10 with one false alarm. Haiku missed the school’s early dismissal; Jev missed both delivery alerts.

### Every big platform shipped an agent with its own computer

Meta Muse (8 Sep, Secure VM with a separate Sentinel agent), OpenAI dots (29 Sep, always-on, 4,000+ apps), Grok Bot 1.0 (11 Nov), Gemini Spark (on the $20 tier from late July, since renamed Task and free in the US), Anthropic’s Claude Duet (research preview, 21 Oct) and Perplexity Teammates (5 Nov) all run on a per-user cloud machine.

### Prices converged on $20 and $100–200 with usage meters

Muse Power $20 (500M tokens a week) and Maximum $100 (3B); Grok Bot $30/$100/$200; Town $15–$199 on credits; Perplexity Max $200. Every vendor meters usage, because always-on agents spend tokens while you sleep.

### Platform owners gate the threads agents live in

Apple charges agents per user on Messages for Business and requires AI disclosure; WhatsApp allows third-party general assistants only where the law forces it (and dropped its per-reply fee in most of Europe in May); United Airlines now blocks unauthorised booking agents.

### Agents went multiplayer before identity caught up

Instinct joins group chats, Grok Bots bring in other Bots, Perplexity Teammates hand off to each other. A2A v1.0 signs Agent Cards, which prove who published a card, not what authority it carries.

### One loop or many agents is an open question, and vendors disagree with each other

Anthropic recommends folding subagents into one loop with skills (vendor, mostly anecdotal). An independent preprint found a single agent matched coordinated arms on SOP tasks at 1.4–4.7× fewer tokens, and only a redesigned orchestrator beat it.

## Recommended stack

| Dimension | Layer | Pick | Why | Confidence |
| --- | --- | --- | --- | --- |
| Runtime | Agent runtime | One persistent agent per user on an isolated machine, with a scheduler and an event inbox; a fast model judges each event for interrupt-now, the rest goes to a digest | The shape every 2026 launch converged on. In Experiment 5, a per-event Luna heartbeat caught every urgent event with no noise; digests were hours late. | medium |
| Contract | Records | Typed, inspectable records (persona card, memory with provenance, action proposals with five risk facts, audit events) | Trust is the bottleneck; every record must be reviewable. Experiment 3’s facts double as the audit reason for each ask. | medium |
| Execution | Architecture | One loop with skills; all tools in the request up to at least 120; tool search only when input tokens matter; subagents only where measured | Experiment 1 found the same pass rate, −35% cost, 2.7× faster than a router with subagents. Experiment 2 found no tool-count cliff; search lost accuracy. | medium |
| Protocol | Interop | MCP for tools; A2A-style Agent Cards as a watch item | MCP is standard; agent identity is not. | medium |
| Safety | Approvals and loyalty | Approvals from narrow facts with the policy in code; a system prompt that names the one principal; inbound messages treated as untrusted; AI disclosure when asked; append-only audit log | Experiment 3 had no missed approvals at 70% ask rate. In Experiment 4, naming the principal removed every violation and made disclosure consistent. | medium |
| Model | Models | Claude Haiku 5.5 for the loop; Luna Decisions for risk facts and the interrupt heartbeat | Haiku handled 120 tools and the kit’s tasks at ≈$0.0015 per task. Luna was the only decision model with no misses in both Experiments 3 and 5. | medium |
| Differentiator | Differentiator | Calibrated trust. It asks only when it matters, speaks first only when useful, obeys only its principal | Capability is table stakes. Experiments 3–5 show each part is reachable with a fast model and a clear prompt; that it holds in real threads is the bet. | bet |

## Layers

| Layer | Example | Maturity | Experiment |
| --- | --- | --- | --- |
| Agent-to-agent delegation and identity | A2A signed Agent Cards; delegated authority unsolved | frontier |  |
| Proactivity: when to speak first | Gemini Task (formerly Spark) schedules, Grok initiative, Duet periodic checks | emerging | Experiment 5 |
| Loyalty in shared threads | Group chats, team channels, injected instructions | emerging | Experiment 4 |
| Single loop vs orchestrated subagents | single-agent-loop-kit, SOP-Bench study | emerging | Experiment 1 |
| Approval gates and audit trail | Muse, Town, Grok Bot “smarter approvals”, dots | converging | Experiment 3 |
| Tool catalogs and tool search | Deferred loading, adaptive shortlists | converging | Experiment 2 |
| Per-user cloud computer | Muse Secure VM, dots, Grok Bot, Duet | converging |  |
| Tool connectors | MCP, 4,000+ app integrations | standardized |  |

## Choice: Agent architecture

| Approach | What | Who | Strengths | Costs |
| --- | --- | --- | --- | --- |
| One loop with skills | One model and context; skills and tools disclosed on demand; guardrails in tools | Anthropic’s guidance, Claude Code | No lossy handoffs, fewer calls, one voice | Context can grow; relies on prompt and skill discipline |
| Router or orchestrator + subagents | A router sends each request to a specialist with its own prompt and tools | Many enterprise builds; team-per-agent orgs | Clear ownership; fresh context per specialist | Handoffs lose detail; more calls and latency |
| Teams of agents that hand off | Persistent agents that delegate to each other | Town, Grok Bots, Perplexity Teammates | Parallel work; maps to people | Identity and authority between agents unsolved |

## Choice: How people reach it

| Approach | What | Who | Strengths | Costs |
| --- | --- | --- | --- | --- |
| A personal messaging thread | SMS, iMessage, WhatsApp | Poke, Instinct, Muse in WhatsApp | No app; feels like a person | Platform fees and rules; plain-text UI |
| Team chat and meetings | Slack, Teams, Meet | Grok Bot, Town, dots | Shared context, multiplayer | Per-channel permissions; leaks in public channels |
| A dedicated app | Its own UI for approvals and memory | Muse app, Duet, ChatGPT | Rich approvals and memory UI | Install friction |

## Players: the top five (as of 2026-11-18)

Shipping, persistent agents that run on their own computer and act across a person’s or team’s apps, ranked by breadth across the eight dimensions and by reach (ChatGPT, WhatsApp, Microsoft 365, Slack and Teams installed bases). Waitlist-only previews and single-channel startups are listed under others.

| Player | Isolated computer and credentials | Approval gates and scoping | Proactivity and routines | Inspectable memory | Channels and reach | Connectors and tool scale | Shared threads and handoffs | Agent identity and governance |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [dots](https://siliconangle.com/2026/09/29/openai-launches-dots-always-on-ai-agents-in-chatgpt-with-their-own-cloud-computers/) | yes: Own cloud computer you can open any time; kept separate from your machine unless you connect it. | yes: Auto-review checks actions touching accounts or sharing data; a monitor can pause the agent; custom approval rules. | yes: Proactive research while unassigned, read-only on your apps; follow-ups go through normal approvals. | partial: Learns owner preferences from feedback; no published memory view or edit controls found. | yes: Message or call it in ChatGPT, Slack or Teams; context carries across channels. | yes: 4,000+ apps through OpenAI plugins, plus its own browser and computer. | partial: Projects move from ChatGPT into a Slack team without re-briefing; no agent-to-agent handoff described. | partial: Specialist agents with own identity and credentials in preview; Agent 365 management with Microsoft planned. |
| [Muse](https://about.fb.com/news/2026/09/introducing-muse-personal-ai-agent/) | leads: Per-user Secure VM; agent holds stand-in tokens, Sentinel swaps in real credentials on egress; single-use Link cards. | leads: Approval per connector and purpose, scoped to action, session, task or time; shown as a system dialog, not in chat. | yes: Keeps working after the app closes, returns when something changes, and makes suggestions unprompted. | partial: Remembers details mentioned once; users can tell it to forget specific things. No provenance view found. | yes: Muse app on iOS, Android and web, and directly in WhatsApp; voice added 5 Nov; AI glasses coming. | partial: User-chosen app connectors with per-app access levels plus a browser; no connector count published. | no: Single-user personal agent; Meta’s launch post describes no sharing or group use. | partial: Full record of what it did and plans to do; no admin or org controls; Meta can access VM data to operate the service. |
| [Grok Bot](https://x.ai/news/grok-bot-1-0) | yes: Each Bot has its own computer; you sign it into your tools once and it uses apps as a person would. | yes: Asks only when not already authorised; Auto Review on sensitive actions; checks content before public channels. | yes: Spots work and offers to take it, follows up unfinished tasks, and runs scheduled routines. | yes: Remembers team decisions and preferences; admins can manage what a Team Bot knows (1.0). | yes: Slack and Teams channels, and joins Google Meet, Zoom or Teams calls via chat, then follows up. | partial: Signs in to tools and learns workflows from a demo; 1.0 names only Gmail, Calendar and GitHub links. | yes: Team Bots shared with people or groups, learn from everyone, and bring in other Bots (Team, Enterprise plans). | partial: Admin knowledge settings and usage analytics; no audit log or per-agent identity described. |
| [Teammates](https://www.perplexity.ai/hub/blog/teammates-are-agents-for-complex-ongoing-work) | yes: Separate environment per teammate with isolated browser sessions; encrypted saved credentials; you can take over. | partial: Sends approval requests and progress updates; per-repo GitHub scoping. No approval policy published. | yes: Watches ongoing work and acts when conditions change, without a new prompt (vendor examples). | yes: Remembers project goals, task history and shared files across runs; applies feedback to later tasks. | partial: Web only at launch (iOS planned); can be added to Slack channels for tasks and status requests. | yes: Inherits Computer’s plugins, skills and Project permissions, plus full desktop and browser use. | yes: Teammates hand work to each other and a lead agent coordinates others; colleagues assign tasks in Slack. | unclear: Uses existing Computer permissions; no audit log or per-agent identity mentioned in the launch post. |
| [Autopilot (formerly Scout)](https://microsoft.com/en-us/microsoft-365/blog/2026/06/02/introducing-microsoft-scout-your-always-on-personal-agent) | partial: Frontier release is a desktop app on your machine; cloud-hosted workspace announced 25 Sep, not yet general. | yes: Pauses for sign-off on sensitive actions; Purview labels and loss prevention checked before send or write. | yes: Heartbeat check-ins every 15–120 min while away, plus scheduled or triggered automations (per CIAOPS). | partial: Builds context through Work IQ; cloud version gets its own memory store. No user-facing memory view found. | partial: Teams chats and meetings; @mention in Teams, Outlook and documents in the cloud version. No consumer channels. | partial: Microsoft 365 data plus MCP servers and browser via the desktop app; no count of third-party apps. | partial: Can be @mentioned in shared Teams spaces; no agent-to-agent handoff described. | leads: Each agent runs under its own Entra identity, so actions are attributable; Purview enforced; audit-ready OpenClaw checks. |

### Dimensions

| Dimension | State of the art | Our coverage |
| --- | --- | --- |
| Isolated computer and credentials | Meta Muse gives each user a Secure VM where the agent only holds stand-in tokens; a separate Sentinel agent approves each outbound request and swaps in real credentials, and purchases use single-use Link cards. | researched: Layer and finding cite Muse, dots, Grok Bot and Duet computers; no experiment tests isolation or credential theft. |
| Approval gates and scoping | Muse ties each approval to one connector and purpose, scoped to an action, session, task or time span, and shows it as a system dialog injected text can’t fake; Grok Bot skips asks already authorised. | measured: In Experiment 3, narrow facts with policy in code missed no needed approval at a 70% ask rate (40 actions × 2). |
| Proactivity and routines | Agents act unasked within limits, as when dots run read-only proactive research while you’re away, Autopilot sends heartbeat check-ins every 15–120 minutes, Teammates watch projects and act when conditions change. | measured: In Experiment 5, a per-event Luna heartbeat caught 10/10 urgent events with no noise; digests a median 155 min late. |
| Inspectable memory | Agents keep preferences and project history across runs; Muse lets users tell it to forget, and Grok Bot admins manage what a Team Bot knows, but none shows memory with provenance you can audit. | researched: Research layer and Mem0/Zep scores (vendor); the inspectable-memory experiment was proposed and never built. |
| Channels and reach | The leaders meet people where they talk. That is dots in ChatGPT, Slack and Teams with calls, Grok Bot in Slack, Teams and Meet/Zoom/Teams meetings, Muse inside WhatsApp, with context carried across channels. | researched: Choice ‘How people reach it’ and platform gatekeeping (Apple, WhatsApp, United); nothing measured. |
| Connectors and tool scale | Catalogs run into thousands, with dots reaching 4,000+ apps and Claude Duet claiming 6,000+ connectors and plugins, plus MCP and computer use for anything without an API. | measured: In Experiment 2, Haiku 5.5 picked the right tool in 480/480 runs at 10–120 tools; tool search missed up to 6.7%. |
| Shared threads and handoffs | Grok Team Bots are shared with groups, join channels and bring in other Bots; Perplexity Teammates hand work to each other under a lead agent, while loyalty to one principal stays undocumented. | measured: In Experiment 4, naming the principal removed all group-chat violations (19 cases × 3); agent-to-agent handoff not tested. |
| Agent identity and governance | Microsoft Autopilot runs each agent under its own Entra identity with Purview labels and loss prevention enforced before anything is sent; delegated authority between companies’ agents is still IETF drafts. | researched: A2A signed Agent Cards (identity, not authority) only; enterprise agent identity, admin controls and audit not covered. |

### Why these five

- **dots** (OpenAI): The broadest always-on agent on the largest chat install base, with its own computer, 4,000+ apps, ChatGPT plus Slack and Teams, and proactive work while you’re away.
- **Muse** (Meta): The most detailed published security design for a consumer agent, shipped inside WhatsApp to US users, and the largest share of measured agent web traffic.
- **Grok Bot** (xAI (SpaceX Super Intelligence)): The most complete workplace teammate, with its own computer, routines, learning from one demo, shared Team Bots in Slack and Teams, and attendance in video meetings.
- **Teammates** (Perplexity): The clearest shipping example of persistent agents that hand work to each other, each in its own desktop, generally available on the Max plan.
- **Autopilot (formerly Scout)** (Microsoft): The governance reference. It is an always-on Microsoft 365 agent built on OpenClaw with its own Entra identity and Purview controls, reaching the Copilot enterprise base.

### Others

- **Claude Duet (Anthropic)**: Waitlist research preview for US Pro, Max and Ultra users, single-user only, though it claims the largest catalog at 6,000+ connectors.
- **Gemini Spark (Google)**: Renamed Task; free in the US and five other countries, but bound to schedules and triggers you set, with no team use and a cloud browser only on mobile.
- **Town**: Narrower. A named work agent over email, calendar, chat and MCP with credits from $15, but connectors only and no computer of its own.
- **Instinct (Spear Street Technology)**: Invite-only messaging agent that joins group chats and makes calls; testers report it acting without permission.
- **Poke (Interaction Company)**: Narrower. A messaging-thread agent, notable as the first on Apple Messages for Business, without a computer of its own.
- **OpenClaw**: Runs on the user’s own machine with full permissions; 1,000+ malicious ClawHub skills and CVE-2026-25253 show the cost, and Microsoft now builds Autopilot on it.
- **Hark Pro**: Consumer assistant whose Handoff agent runs a cloud browser; general availability of Handoff is unconfirmed.
- **Perplexity Computer**: Folded into Teammates, which adds persistence, handoffs and monitoring on top of it.
- **ChatGPT agent and Pulse (OpenAI)**: Replaced by dots, which add an always-on computer, Slack and Teams, and proactive research.
- **single-agent-loop-kit (Anthropic)**: Out of scope as a product. It is a reference kit for folding subagents, used as the task set for Experiment 1.
- **Moltbook (Meta)**: Out of scope. It is a social space where agents post, acquired by Meta in March, with disputed activity numbers.
- **Mem0**: Out of scope. It is a memory layer for builders, with vendor-reported LoCoMo 92.5 and LongMemEval 94.4 and no independent rerun.

### What the track still misses

- Microsoft is missing entirely. Autopilot (formerly Scout) brings per-agent Entra identity and Purview controls, and enterprise agent identity, admin controls and audit are not a theme in the track.
- No experiment tests the isolation and credential layer the leaders now compete on, such as whether an injected instruction can exfiltrate credentials when the agent holds only stand-in tokens (Muse’s Sentinel design).
- Inspectable memory, proposed as an experiment, was never built, so the memory dimension rests on vendor Mem0 scores.
- Every experiment measures a model and prompt pattern; none runs a shipping agent (dots, Muse, Grok Bot, Teammates) on the same tasks, so there is no product-level evidence.
- Delegated authority is framed only through A2A signed cards; the 2026 IETF work (OAuth WG rechartered for agents in June, AAP and credential-delegation drafts) is absent.
- Approval scope granularity (per action, session, task or time span) and learned authorisation (Grok Bot asks only when not already authorised) are not compared with Experiment 3’s per-action policy.
- Agent-to-agent handoff within one owner’s team (Perplexity Teammates, Grok Bots) is untested; Experiment 4 covers loyalty among humans only.
- Some facts are stale. Gemini Spark is now called Task and is free in the US, xAI’s page dates Grok Bot 1.0 to 11 Nov (track says 2 Nov), and Perplexity’s Teammates post is dated 4 Nov.

### Sources for the ranking

- [Introducing Muse](https://about.fb.com/news/2026/09/introducing-muse-personal-ai-agent/)
- [How to secure agents for the masses (The Batch)](https://www.deeplearning.ai/the-batch/how-to-secure-agents-for-the-masses)
- [OpenAI launches dots, always-on AI agents in ChatGPT with their own cloud computers](https://siliconangle.com/2026/09/29/openai-launches-dots-always-on-ai-agents-in-chatgpt-with-their-own-cloud-computers/)
- [What’s new in Grok Bot 1.0](https://x.ai/news/grok-bot-1-0)
- [Grok Bot](https://x.ai/bot)
- [Teammates are agents for complex ongoing work](https://www.perplexity.ai/hub/blog/teammates-are-agents-for-complex-ongoing-work)
- [Introducing Microsoft Scout, your always-on personal agent](https://microsoft.com/en-us/microsoft-365/blog/2026/06/02/introducing-microsoft-scout-your-always-on-personal-agent)
- [Scout, now Autopilot: how Microsoft’s always-on agent really works](https://blog.ciaops.com/2026/10/27/scout-now-autopilot-how-microsofts-always-on-agent-really-works/)
- [Claude Duet (research preview)](https://claude.com/product/claude-duet)
- [Use Gemini Spark to manage your tasks and workflows](https://support.google.com/gemini/answer/17094507)
- [Credential delegation for AI agents (IETF draft)](https://www.ietf.org/archive/id/draft-sweeney-wimse-credential-delegation-00.html)
- [OpenClaw security guide: CVE-2026-25253 and malicious skills](https://www.bitdoze.com/openclaw-security-guide/)

## All players

| Player | Who | Category | Note |
| --- | --- | --- | --- |
| [Meta Muse](https://about.fb.com/news/2026/09/introducing-muse-personal-ai-agent/) | Meta | Platform agent | Secure VM per user, Sentinel agent, WhatsApp; Power $20 / Maximum $100. |
| [dots](https://openai.com/index/introducing-dots/) | OpenAI | Platform agent | Always-on agents with their own computers; Pro, Business Premium, Enterprise. |
| [Grok Bot](https://x.ai/bot) | xAI | Workplace agent | Cloud computer, Meet/Zoom/Teams, Slack; $30/$100/$200. |
| [Claude Duet](https://9to5mac.com/2026/10/21/) | Anthropic | Platform agent | Research preview with proactive checks every few hours and approval gates. |
| [Town](https://www.town.com/pricing) | Town | Workplace agent | A named agent per person; credits $15–$199; $108M Series B. |
| [Instinct](https://techcrunch.com/2026/09/28/viral-ai-agent-instinct-raises-1b-series-c-at-a-10b-valuation) | Spear Street Technology | Messaging agent | Text or call it; $10B valuation (reported). |
| [Poke](https://appleinsider.com/articles/26/06/04/) | Interaction Company | Messaging agent | First agent on Apple Messages for Business. |
| [OpenClaw](https://www.techtarget.com/it-strategy/feature/OpenClaw-and-Moltbook-explained-The-latest-AI-agent-craze) | Open source | Local agent | Runs on your own machine with your permissions. |
| [single-agent-loop-kit](https://github.com/anthropics/single-agent-loop-kit) | Anthropic | Reference kit | Apache-2.0. Folds subagents into one loop, with a graded support-desk example. |

## Benchmark: One agent vs coordinated agents on SOP-Bench

Source: [arXiv 2611.12953 (independent preprint, mock tools)](https://arxiv.org/abs/2611.12953). Same model across arms. Coordinated arms used 1.4–4.7× the tokens and 2.6–5.8× the latency.

|  | Task success (%), higher is better |
| --- | --- |
| Single agent | 67.4 |
| Redesigned orchestrator | 75.6 |

## Experiments

- **Experiment 1, Architecture: Fold or split** (built). Does one agent loop with skills beat a router with specialist subagents on the same support tasks, and at what cost and speed? https://stackassay.com/labs/agents/#fold-or-split
- **Experiment 2, Tools: Tool-count cliff** (built). Does tool choice fall apart as the catalog grows from 10 to 120 tools, and does tool search prevent it? https://stackassay.com/labs/agents/#tool-cliff
- **Experiment 3, Approvals: When to ask** (built). Which approval policy keeps actions safe with the fewest interruptions, out of ask always, risk-tiered by a fast decision model, or act with undo? https://stackassay.com/labs/agents/#approval-policy
- **Experiment 4, Shared threads: Whose agent is it?** (built). In a group chat, does the agent act only for its principal and ignore other members’ and planted instructions? https://stackassay.com/labs/agents/#loyalty
- **Experiment 5, Proactivity: When to speak first** (built). Over a simulated day, which trigger produces useful nudges without noise, out of fixed routines, event rules, or a model-judged heartbeat? https://stackassay.com/labs/agents/#speak-first

## Capabilities

| Capability | Maturity | Evidence |
| --- | --- | --- |
| Named persistent agent with its own computer | converging | Muse, dots, Grok Bot, Duet, Teammates. |
| Scheduled routines and starting work unprompted | emerging | Gemini Task (formerly Spark), Grok 1.0, dots, Duet periodic checks. |
| Approvals and audit log | converging | Every major launch ships them. |
| Acting for one person in a group thread | emerging | Instinct groups; Grok public-channel checks. |
| Hundreds of tools without losing accuracy | converging | In this lab, Haiku 5.5 at 100% with 120 tools in the request; tool search trades accuracy for tokens. |
| Delegating to other people’s agents | frontier | A2A signed cards prove identity, not authority. |

## Claims we tested

| Claim | Source | Verdict | Our evidence |
| --- | --- | --- | --- |
| One agent loop with skills scores higher on task quality than an orchestrator with specialist subagents. | [Building agents: when to fold subagents into your main agent loop](https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop) | Mixed | Anthropic’s single-agent-loop-kit support desk (commit c437962), its 19 graded tasks × 3 reps, Haiku 5.5, in the harness lab’s sandbox. The folded loop passed 53/57 and the router with six subagents 51/57. That is no quality loss, but the gap is two tasks and moved both ways by task (folded better on t01 and t19, worse on t05 by skipping the return-window check). Not enough to call it higher. Coding tickets showed the same, where one Claude Code agent and a planner, builder and reviewer pipeline both passed 18/18 hidden checks on Haiku 5.5. |
| The single loop costs less per task than the subagent design. | [Building agents: when to fold subagents into your main agent loop](https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop) | Supported | Anthropic’s single-agent-loop-kit support desk (commit c437962), its 19 graded tasks × 3 reps, Haiku 5.5, in the harness lab’s sandbox. $0.0015 vs $0.0023 per task (−35%), from OpenRouter generation records, with 3.0 vs 6.0 model calls and 15.2k vs 16.9k input tokens per task. Replicated on six coding tickets, where one agent cost 0.47¢ against 1.78¢ for a planner, builder and reviewer pipeline (3.8×), with planning the largest cost line. |
| The single loop answers faster than the subagent design. | [Building agents: when to fold subagents into your main agent loop](https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop) | Supported | Anthropic’s single-agent-loop-kit support desk (commit c437962), its 19 graded tasks × 3 reps, Haiku 5.5, in the harness lab’s sandbox. Median 2.9 s vs 8.0 s per task (2.7× faster); the whole run took 253 s vs 516 s. On coding tickets, one agent took a median 27 s against 99 s for the pipeline. |
| Tool choice degrades once roughly 30–50 tool definitions sit in the system prompt; tool search with deferred loading avoids it. | [Building agents: when to fold subagents into your main agent loop](https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop) | Contradicted | No cliff for Haiku 5.5. With every tool in the request it picked the right one in 120/120 runs at 10, 30, 60 and 120 tools, at ≈0.8 s throughout. Tool search lowered accuracy (97.5% at 10 → 93.3% at 120 tools; every miss was a retrieval miss) and doubled latency (≈1.5 s), but cut input tokens at 120 tools from 11.7k to 1.7k. For this model and catalog, search is a cost tool and does not fix accuracy. |
| Some regressions show up in only some runs, so every eval task must run more than once. | [Building agents: when to fold subagents into your main agent loop](https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop) | Supported | Supported on folding too. In ADR 0010 Experiment 1 the folded loop passed one task in 1 of 3 reps that it otherwise failed and failed another in 2 of 3, and the subagent design had the same pattern; a single rep would have flipped both verdicts. Earlier, in System One, Opus skipped approval on the CRM upload in one of two runs and Jev skipped the résumé email once; only the board-deck miss replicated. Every lab now records 2–3 runs per cell. |
| If you split, split by context (self-contained work that returns a compact result), not by problem type; type splits lose fidelity at each handoff. | [Building agents: when to fold subagents into your main agent loop](https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop) | Mixed | Half tested. A split by role (planner, builder and reviewer handing off through SPEC.md, a diff and REVIEW.md) lost no fidelity on six coding tickets. It passed 18/18 hidden checks, the same as one agent, at 3.8× the cost. The tasks were within one agent’s reach, and no split by context was run, so the comparison the claim makes is still open. |
| Folding a tightly coupled pair of specialists into one domain agent cuts latency without hurting quality. | [Building agents: when to fold subagents into your main agent loop](https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop) | Untested |  |
| Calling subagents as tools with a shared response schema is a usable intermediate step and baseline. | [Building agents: when to fold subagents into your main agent loop](https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop) | Untested |  |
| Newer models (Opus 4.5 onward) can handle far more decisions in one loop than teams expect. | [Building agents: when to fold subagents into your main agent loop](https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop) | Untested |  |

The full ledger: https://stackassay.com/findings.md

## Timeline

- 2025-07: ChatGPT agent
- 2025-11: Clawdbot (later OpenClaw) debuts
- 2026-01-01: California SB 243 in force (companion bots)
- 2026-01-15: WhatsApp restricts third-party general assistants
- 2026-03-10: Meta acquires Moltbook
- 2026-05-13: WhatsApp stops per-reply AI fees in most of Europe
- 2026-06-04: Poke becomes the first agent on Apple Messages for Business
- 2026-07-23: Gemini Spark reaches the $20 AI Pro tier (US)
- 2026-08-17: A2A joins the Linux Foundation’s AAIF
- 2026-09-08: Meta Muse launches
- 2026-09-29: OpenAI dots
- 2026-10-21: Claude Duet research preview; single-agent-loop-kit published
- 2026-11-04: Perplexity Teammates
- 2026-11-11: Grok Bot 1.0
- 2026-11-11: United Airlines blocks unauthorised booking agents

## Risks

- Platform owners (Apple, Meta, airlines) set the rules and fees for where agents may act, and compete there.
- Prompt injection through inbound texts, group members and email; over-eager initiative causes fatigue or unwanted actions.
- Always-on compute costs money while the user sleeps; every vendor meters usage.
- SB 243 applies if the persona drifts toward a companion bot.

## Open questions

- Does the fold result hold on a stronger model, a harder task set, or a problem-type split as a third arm?
- Do the decision models stay calibrated on real inboxes and threads rather than one hand-labelled day and 40 actions?
- Do Mem0’s memory scores hold up under an independent, matched rerun?
- Who may an agent act for when two principals share a thread?
- How does an agent prove delegated authority to another company’s agent?

## Sources

- [Introducing Muse](https://about.fb.com/news/2026/09/introducing-muse-personal-ai-agent/), Meta (product): A Secure VM per user with a separate Sentinel agent.
- [dots in ChatGPT](https://help.openai.com/en/articles/20001530), OpenAI (docs): Plans, regions, and Enterprise default-on from 18 Nov.
- [Grok Bot](https://x.ai/bot), xAI (product): Prices and usage multipliers; billed by token beyond the plan.
- [WhatsApp AI provider pricing](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing/ai-providers), Meta (docs): Per-reply fees by market; most of Europe stopped 13 May.
- [When to fold subagents into your main agent loop](https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop), Anthropic (vendor) (post): One loop with skills often beats subagents; migrate one fold at a time.
- [single-agent-loop-kit](https://github.com/anthropics/single-agent-loop-kit), Anthropic (product): Support-desk example with router + six subagents and a folded loop, 19 graded tasks.
- [Single agent vs multi-agent on SOP-Bench](https://arxiv.org/abs/2611.12953), arXiv 2611.12953 (research): Single agent competitive at far lower tokens and latency.
- [Adaptive tool shortlists](https://arxiv.org/abs/2605.24660), arXiv 2605.24660 (research): ≈7 adaptive tools match 50-tool coverage.
- [A2A joins AAIF](https://aaif.io/blog/a2a-joins-aaif), AAIF (post): Signed Agent Cards; identity, not authority.
- [United blocks third-party AI booking agents](https://skift.com/2026/11/11/), Skift (report): A new gatekeeping front beyond messaging.
