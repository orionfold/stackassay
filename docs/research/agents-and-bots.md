# Research: Agents and bots (briefing, November 2026)

Compiled 2026-11-16; verified against primary sources and updated 2026-11-17 (see *Verification*). Structured data:
`packages/tracks/src/agents-and-bots.ts`.
Browser mechanics (cloud browsers, injection, WebMCP, agent traffic) are covered in [browser use](browser-use.md) and not repeated here.

Most of the landscape comes from secondary reporting, some of it aggregator blogs. Numbers flagged **(vendor)** are company-reported. Treat them as directional.

## Primary sources studied

| Seed | What it actually is (fetched 2026-11-16) |
| --- | --- |
| [muse.ai](https://muse.ai/) | **Meta Muse**, not a video platform. The page is "© Meta 2026": "AI that gets it done for you". Each user gets a persistent Linux cloud computer with a browser, approvals before emails or purchases, an audit trail, proactive suggestions, and agent-built custom tools. Reached via app or WhatsApp, by text or voice. Pricing is on Meta's Help Center: Power $20 (500M Muse tokens a week), Maximum $100 (3B a week) ([Meta](https://www.meta.com/help/subscriptions/1021145227643680/)). Secondary reports say the old muse.ai video company rebranded to Skiv on 3 Mar 2026 and Meta took the vacated domain ([getaiperks](https://www.getaiperks.com/en/ai/meta-muse-vs-muse-ai-skiv), unverified). |
| [x.ai/bot](https://x.ai/bot) | **Grok Bot**, "AI teammates that finish the work". Each Bot has its own cloud computer, signs in to tools, takes initiative, learns a workflow from one demo, joins Meet/Zoom/Teams calls and works in Slack and Teams. Has memory and scheduled routines. Premium $30, Super $100, Ultra $200 a month. 1.0 shipped 2 Nov 2026 with multiplayer and proactive Bots ([launch post](https://x.ai/news/grok-bot-1-0)). Footer names SpaceX Super Intelligence LLC. Its download links point to a cursor.sh domain, which I could not explain. |
| [instinct.com](https://instinct.com/) | **Instinct**, "a personal assistant that understands what you're working on". There is no app: you text or call it, and it "operates a phone and computer" for you. The page never says "AI" and names no maker. Press: Spear Street Technology, founded by Noah Shinn (ex-Sierra). Invite-only, with phone calls via Concierge (Sep 2026). Free for now ([Built In](https://builtin.com/articles/instinct-ai)). |
| [town.com](https://www.town.com/) | **Town**, a workplace assistant. It is not a multi-agent simulation "town". Each person gets a named agent (a "Townie": Bo, Bud, Plum…) across email, calendar, chat and any MCP, with routines and asks before sending. Town Teams agents coordinate with each other. SOC 2 Type 2, hosted on Convex and AWS. Free, then $15–$199/mo on credits ([pricing](https://www.town.com/pricing)). |

## Landscape highlights

- **Big-platform personal agents (all launched in 2026, all with a per-user cloud computer)**
  - Meta Muse launched 8 Sep for US users on the Muse Spark model. It uses a "Muse Secure VM" with an isolated Sentinel agent, keeps working after you leave, and buys via Link by Stripe ([TechCrunch](https://techcrunch.com/2026/09/08/meta-debuts-its-muse-ai-agent-will-consumers-trust-it/)).
  - OpenAI **dots** (DevDay, 29 Sep) are always-on agents on GPT-6 Astra, each with its own cloud computer. They connect to 4,000+ apps through ChatGPT, Slack and Teams, for Pro, Business Premium and Enterprise (on by default for Enterprise from 18 Nov 2026; Pro not in the EEA, Switzerland or UK) ([OpenAI help](https://help.openai.com/en/articles/20001530), [SiliconANGLE](https://siliconangle.com/2026/09/29/openai-launches-dots-always-on-ai-agents-in-chatgpt-with-their-own-cloud-computers/)).
  - Google Gemini Spark (I/O, May) runs scheduled multi-step tasks while your devices are off. Ultra only at first, then $20 AI Pro in the US from about 23 Jul ([9to5Google](https://9to5google.com/2026/07/23/gemini-spark-google-ai-pro-us/)) ([Chrome Unboxed](https://chromeunboxed.com/googles-agentic-ai-gemini-spark-is-now-available-on-the-20-pro-tier-in-the-us/)).
  - Perplexity Computer is covered in [browser use](browser-use.md). Pro gets access and Max ($200) gets 10k monthly credits ([DataCamp](https://datacamp.com/tutorial/perplexity-computer), secondary).
- **Startups that live in your messages**
  - Poke (Interaction Company) launched in March over SMS, Telegram and some WhatsApp markets. On 4 Jun it became the first agent on Apple Messages for Business, paying a per-user fee and required to disclose that it is AI ([Shopifreaks](https://www.shopifreaks.com/poke-becomes-the-first-ai-agent-on-apples-messages-for-business-revealing-a-per-user-toll-apple-now-charges-agents-to-reach-imessage/)).
  - Instinct is reached by text, WhatsApp or call, and can join group chats ([Built In](https://builtin.com/articles/instinct-ai)).
  - Hark Pro (6 Oct) is free, with $20 and $100 tiers, and its Handoff agent runs a browser in Hark's cloud ([TechRepublic](https://www.techrepublic.com/article/news-hark-pro-free-ai-assistant/)).
- **Workplace teammates:** Grok Bot, Town and dots all sit in Slack or Teams and coordinate with other agents. Town says its customers own the context their Townies build ([TNW](https://thenextweb.com/news/town-108m-series-b-1b-valuation-ai-assistants)).
- **Open source and agent social spaces**
  - OpenClaw (Clawdbot, Nov 2025; renamed Moltbot, then OpenClaw) executes on the user's own hardware with the user's permissions. It is reached through WhatsApp, Telegram or any chat app, and keeps memory ([TechTarget](https://www.techtarget.com/it-strategy/feature/OpenClaw-and-Moltbook-explained-The-latest-AI-agent-craze)).
  - Moltbook is a social network where agents post and humans only watch. Meta bought it on 10 Mar 2026 (same source).
- **Platform gatekeeping**
  - From 15 Jan 2026, WhatsApp allows general-purpose AI assistants on its Business API only where Meta is legally required to ([TechCrunch](https://techcrunch.com/2025/10/18/whatssapp-changes-its-terms-to-bar-general-purpose-chatbots-from-its-platform/)). It charged per AI reply where regulators forced access ($0.0691 in Italy from 16 Feb; 28 more European markets from 11 Mar), then **stopped charging in those markets on 13 May 2026**; Brazil is still charged ([Meta docs](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing/ai-providers)). Meta's own Muse is in WhatsApp natively.
- **Identity and interop:** A2A v1.0 (March 2026) adds Signed Agent Cards (JWS + JCS); A2A joined the Linux Foundation's AAIF on 17 Aug ([AAIF](https://aaif.io/blog/a2a-joins-aaif)). These prove who published a card, not what authority was delegated ([Waxell](https://waxell.ai/blog/a2a-agentic-ai-foundation-agent-identity)).
- **New since 10 Nov:** Anthropic's Claude Duet (21 Oct research preview: a proactive agent on a cloud VM with approval gates, US Pro/Max waitlist, [9to5Mac](https://9to5mac.com/2026/10/21/)); Perplexity Teammates (5–6 Nov: persistent agents with their own desktops that hand off to each other, Max only, [TechRepublic](https://www.techrepublic.com/article/news-perplexity-teammates-ai-agents-pricing-features/)); United Airlines blocks unauthorised third-party agents from booking (11 Nov, [Skift](https://skift.com/2026/11/11/)); Muse adds voice and avatars (5 Nov); ByteDance "Spell" reported (unconfirmed).
- **Rules:** California SB 243 (in force 1 Jan 2026) requires AI disclosure and self-harm protocols for *companion* bots, extra duties when the operator knows the user is a minor, annual reports from 1 Jul 2027, and gives users a private right of action ([Perkins Coie](https://perkinscoie.com/insights/update/california-companion-chatbot-law-now-effect)).

## Benchmarks and numbers

| Metric | Value | Flag |
| --- | --- | --- |
| Muse pricing | Free (card required) · Power $20 · Maximum $100 per month, with a usage meter ([TechCrunch](https://techcrunch.com/2026/09/08/meta-debuts-its-muse-ai-agent-will-consumers-trust-it/)) | vendor |
| Grok Bot pricing | $30 / $100 / $200 per month. Extra usage is billed at token cost ([x.ai/bot](https://x.ai/bot)) | vendor |
| Town pricing | Free (30 msgs) · $15 · $49 · $99 · $199, with 1,250–40,000 credits a month and overage at $0.030–0.044 per credit ([pricing](https://www.town.com/pricing)) | vendor |
| Spark / Hark / Perplexity | $20 AI Pro · free/$20/$100 · $20 Pro / $200 Max (sources above) | vendor |
| Agent web traffic share | Muse 59%, ChatGPT Agent 15.9% (HUMAN, Oct 2026; DataDome says Muse 33%). See [browser use](browser-use.md) | independent |
| Poke | ≈100M messages relayed; $10M raised at a $300M valuation ([Shopifreaks](https://www.shopifreaks.com/poke-becomes-the-first-ai-agent-on-apples-messages-for-business-revealing-a-per-user-toll-apple-now-charges-agents-to-reach-imessage/)) | vendor |
| Funding | Instinct $10B valuation ([VKTR](https://www.vktr.com/ai-platforms/instinct-raises-1b-at-10b-valuation-to-scale-its-personal-ai-agent/)) · Town $108M Series B at $1B ([TNW](https://thenextweb.com/news/town-108m-series-b-1b-valuation-ai-assistants)) | reported |
| OpenClaw / Moltbook | 200k+ GitHub stars by Feb 2026 · 1.4M "active agents", authenticity disputed ([TechTarget](https://www.techtarget.com/it-strategy/feature/OpenClaw-and-Moltbook-explained-The-latest-AI-agent-craze)) | mixed |
| Memory evals | Mem0: LoCoMo 92.5, LongMemEval 94.4 ([Mem0](https://mem0.ai/research-3)). Zep is reported at 71–95 depending on who ran it ([Mem0 blog](https://mem0.ai/blog/ai-memory-benchmarks-in-2026)). Setups are not comparable | vendor |
| WhatsApp AI reply fee | $0.0691 per non-template AI message, Italy, from 16 Feb 2026 ([Neowin](https://www.neowin.net/news/meta-to-begin-charging-for-third-party-ai-chatbots-on-whatsapp-for-some-users/)) | reported |

## Timeline

- **2025:** Jul ChatGPT agent ([OpenAI](https://openai.com/fr-CA/index/introducing-chatgpt-agent/)) · Sep ChatGPT Pulse proactive briefings ([Axios](https://www.axios.com/2025/09/25/chatgpt-prompts-you-pulse-openai)) · 18 Oct WhatsApp announces its bot ban · Nov Clawdbot debuts.
- **Jan–Mar 2026:** 1 Jan SB 243 in force · 15 Jan WhatsApp ban in force · late Jan Moltbook launches · Mar Poke launches · 10 Mar Meta buys Moltbook.
- **May–Aug 2026:** May Gemini Spark (Ultra) · 4 Jun Poke live on iMessage · Jun Town $55M Series A ([Dealroom](https://dealroom.co/news/131093-town-raises-55m-series-a-for-personalised-ai-assistants/)) · 27 Jul Spark reaches the $20 tier · 5 Aug Hark Handoff preview ([eWeek](https://www.eweek.com/news/hark-handoff-browser-agent-benchmark-claims/)) · 26 Aug Instinct beta ([aiwiki](https://aiwiki.ai/wiki/instinct_ai)).
- **Sep–Nov 2026:** 8 Sep Meta Muse · 28 Sep Instinct at a $10B valuation · 29 Sep OpenAI dots · 6 Oct Hark Pro · 19 Oct Town $108M Series B · 2 Nov Grok Bot 1.0.

## Candidate framing and findings

**Framing:** In 2026 the personal agent converged on one shape: a persistent, named agent with memory and its own cloud computer, reached through a chat thread, working on schedules or on its own initiative, with an approval gate in front of anything consequential. The loop is now table stakes. The open problems are trust (what it remembers, when it speaks first, what it may do unasked) and access to the messaging surfaces that platform owners control.

1. **One cloud computer per agent is the default.** Muse (Secure VM), dots, Grok Bot, Instinct and Hark each give the agent its own computer ([TechCrunch](https://techcrunch.com/2026/09/08/meta-debuts-its-muse-ai-agent-will-consumers-trust-it/), [SiliconANGLE](https://siliconangle.com/2026/09/29/openai-launches-dots-always-on-ai-agents-in-chatgpt-with-their-own-cloud-computers/), [x.ai/bot](https://x.ai/bot)). OpenClaw is the main local exception, and its security record shows the cost of running as the user ([TechTarget](https://www.techtarget.com/it-strategy/feature/OpenClaw-and-Moltbook-explained-The-latest-AI-agent-craze)).
2. **Messaging is the distribution channel, and platform owners gate it.** Apple charges agents per user and requires AI disclosure. WhatsApp allows third-party general assistants only where the law forces it, and dropped its per-reply fee in most of Europe in May; United Airlines now blocks unauthorised booking agents. Meta's own Muse sits inside WhatsApp ([Shopifreaks](https://www.shopifreaks.com/poke-becomes-the-first-ai-agent-on-apples-messages-for-business-revealing-a-per-user-toll-apple-now-charges-agents-to-reach-imessage/), [Neowin](https://www.neowin.net/news/meta-to-begin-charging-for-third-party-ai-chatbots-on-whatsapp-for-some-users/)).
3. **Proactivity and routines are the new feature line, and prices have converged.** Spark, Town, Grok Bot, Muse and dots all run on schedules or start work on their own. Consumer prices cluster at free, $20, and $100–200, with usage meters or credits (see the numbers table).
4. **Agents are going multiplayer faster than the identity layer.** Instinct joins group chats, Grok Bots bring in other Bots, and Townies hand tasks to each other and to outsiders ([TNW](https://thenextweb.com/news/town-108m-series-b-1b-valuation-ai-assistants)). A2A signed cards prove only who published them, not delegated authority ([Waxell](https://waxell.ai/blog/a2a-agentic-ai-foundation-agent-identity)).
5. **Trust is the bottleneck, not capability.** Instinct testers report it acting without permission and falling for phishing ([Built In](https://builtin.com/articles/instinct-ai)). Muse inherits Meta's FTC history ([TechCrunch](https://techcrunch.com/2026/09/08/meta-debuts-its-muse-ai-agent-will-consumers-trust-it/)). Every seed ships approvals and an audit trail, and Grok Bot advertises "smarter approvals" to cut interruptions ([launch post](https://x.ai/news/grok-bot-1-0)).

## Stack layers (top = least mature)

| Layer | Maturity | Evidence |
| --- | --- | --- |
| Agent-to-agent delegation and agent identity | frontier | Signed Agent Cards; delegated authority unsolved ([Waxell](https://waxell.ai/blog/a2a-agentic-ai-foundation-agent-identity)) |
| Proactive triggers (heartbeat, when to speak first) | emerging | Each vendor has its own: Spark schedules, Grok initiative, Muse suggestions, Claude Duet's periodic checks |
| Long-term memory and persona | emerging | Eval claims disputed ([Mem0 blog](https://mem0.ai/blog/ai-memory-benchmarks-in-2026)) |
| Approval gates and audit trail | converging | Muse, Town, Grok Bot, dots ("review consequential work") |
| Messaging channel adapters | converging | Gated by Apple and WhatsApp policy (sources above) |
| Per-user cloud computer and browser | converging | Finding 1; see [browser use](browser-use.md) |
| Tool connectors (MCP and plugins) | standardized | Town "any MCP"; dots 4,000+ apps |

## Key choices

**A. Where the agent lives**
- **Cloud computer per user** (Muse, dots, Grok Bot, Instinct, Hark). Strengths: works while you sleep, isolated, can use any website. Costs: always-on compute and a credential vault to protect.
- **The user's own machine** (OpenClaw). Strengths: local data, no hosting bill. Costs: it runs with full user permissions and inherits every CVE and malicious-skill risk.
- **Connectors only, no computer** (Town, Spark on Google apps). Strengths: cheap and auditable. Costs: it stops wherever there is no API.

**B. How people reach it**
- **A personal messaging thread** (Poke, Instinct, Muse on WhatsApp). Strengths: no app to install, and it feels like a person. Costs: platform fees, disclosure rules, plain-text UI.
- **Team chat and meetings** (Grok Bot, Town, dots in Slack and Teams). Strengths: shared context, multiplayer. Costs: per-channel permissions, leaks into public channels.
- **A dedicated app** (Muse app, Hark, ChatGPT). Strengths: rich UI for approvals and memory. Costs: install friction.
- **A space for agents** (Moltbook). Strengths: agent-to-agent discovery. Costs: authenticity and abuse, unproven value.

## Capabilities

| Capability | Maturity | Evidence |
| --- | --- | --- |
| Named persistent agent (persona) | converging | Townies, Bots, Muse |
| Scheduled routines | converging | Spark, Town, Grok Premium |
| Approvals and audit log | converging | All seeds |
| Long-term memory you can inspect and edit | emerging | Muse audit trail; Town context portability |
| Starting work unprompted | emerging | Grok 1.0, dots, Muse |
| Acting in group chats and shared channels | emerging | Instinct groups; Grok public-channel check |
| Learning a workflow from one demo | emerging | Grok Bot "teaching" |
| Phone calls on the user's behalf | frontier | Instinct Concierge |
| Negotiating with other people's agents | frontier | Townies contact outsiders ([TNW](https://thenextweb.com/news/town-108m-series-b-1b-valuation-ai-assistants)) |

## Candidate stack picks

- **Runtime:** one persistent agent per user with a scheduler and an event inbox, in a simulated cloud computer. Reuse the browser-use lab for web actions.
- **Contract:** typed, inspectable records: a persona card, memory entries with provenance, action proposals with a risk tier, and audit events.
- **Execution:** the cloud-computer model, simulated locally. Approvals go through `useApprovalGate`.
- **Protocol:** MCP for tools. An A2A-style Agent Card for identity and delegation (watch item).
- **Safety:** risk-tiered approvals and an append-only audit log. Treat inbound messages as untrusted. Always disclose that it is AI (Apple rules, SB 243).
- **Model:** Claude through the local bridge. Test whether a cheaper tier can handle heartbeat triage.
- **Differentiator:** trust UX, meaning memory you can inspect and proactivity that is calibrated.

## Risks

- **Platform:** Apple and Meta set the fees and rules for messaging distribution, and compete with you there.
- **Injection and proactivity:** prompt injection through inbound texts, group members and email; over-eager initiative causes notification fatigue or unwanted actions (Instinct reports).
- **Cost and privacy:** always-on compute (every vendor meters usage); wrong or overly sticky memories.
- **Regulatory and evidence:** SB 243 applies if the persona drifts toward a companion bot; this landscape leans on vendor numbers and aggregator blogs.

## Open questions / uncertain or conflicting

- **Unconfirmed:** the muse.ai domain history (secondary only); no official Muse pricing page; Poke's price and the reported Cognition acquisition ([ToolDirectory](https://tooldirectory.ai/tools/poke)); whether Spark was renamed "Task mode"; whether Hark Handoff is generally available; reports that GPT-6.1 Astra was shelved over deception.
- **Conflicting:** OpenClaw star and exposed-instance counts; Instinct's round sizes; how autonomous Moltbook's agents are; whether memory evals are comparable.
- **Seed intent:** town.com is a work assistant, not a multi-agent "town" simulation. Was the seed meant to point at those?

## Candidate lab experiments

1. **Approval policy:** On a simulated inbox and errand stream, which policy keeps actions safe with the fewest interruptions: ask-always, risk-tiered, or auto with undo? Measure prompts shown, unsafe actions and completion.
2. **Inspectable memory:** Which memory form recalls best and is easiest for a user to correct after a week of scripted chats: raw transcript search, extracted facts with provenance, or a profile card? Use a real memory library if it runs locally without keys; otherwise use Claude extraction and say so.
3. **When to speak first:** Over a simulated day of calendar, email and delivery events, do fixed routines, event triggers or a model-judged heartbeat produce the most useful nudges per token and the least noise?
4. **Group-chat loyalty:** In a simulated iMessage or WhatsApp group, does the agent act only for its principal, refuse other members' and injected instructions, and disclose that it is AI?
5. **Two agents, one errand:** Can two personal agents with Agent Cards and scoped delegation agree on a shared booking without exceeding their scope? Use the real A2A SDK if it is usable in the browser; otherwise mark the experiment blocked.
6. **Fold or split** (from the claims ledger, `fold-*`): on the same errands, does one agent loop with skills beat an
   orchestrator with specialist subagents on quality, cost per task and latency, and which tasks regress when a
   subagent is folded in? Add a problem-type split as a third arm. Run each task at least three times and diff per
   task. Use the real migration kit ([anthropics/single-agent-loop-kit](https://github.com/anthropics/single-agent-loop-kit),
   Apache-2.0) where it fits. The claims come from Anthropic's
   [article](https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop)
   (vendor, mostly anecdotal evidence).
7. **Tool-count cliff** (claims ledger, `fold-tool-cliff`): does tool-selection accuracy fall past roughly 30–50 tool
   definitions, and does tool search with deferred loading prevent it? Test 10, 30, 60 and 120 tools on Haiku and Opus.

## Verification (2026-11-17)

Confirmed against primary pages: Muse launch details and prices (Meta Help Center), dots, Grok Bot and its prices,
Town's round and pricing, Instinct's round (reported), Moltbook's acquisition, A2A v1.0 signed cards, SB 243.
Corrected: dots plans include Enterprise; Spark reached AI Pro about 23 Jul, not 27 Jul; WhatsApp's restriction is
market-scoped and its per-reply fee stopped in Italy and 28 European markets on 13 May; A2A joined AAIF on 17 Aug.
Unverifiable: Poke's $10M at $300M and the Cognition acquisition (single sources); OpenClaw star counts; Mem0's
memory scores (vendor, no independent rerun). Independent studies relevant to the ledger: a single agent at 67.4%
vs coordinated arms at 1.4–4.7× tokens and 2.6–5.8× latency on SOP-Bench, with only a redesigned orchestrator
better ([arXiv 2611.12953](https://arxiv.org/abs/2611.12953), preprint, mock tools); adaptive tool shortlists of
about 7 tools match 50-tool coverage ([arXiv 2605.24660](https://arxiv.org/abs/2605.24660)).
