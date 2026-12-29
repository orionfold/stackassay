---
title: "Browser use: the assay"
url: https://stackassay.com/tracks/browser-use/
updated: 2026-11-16
publisher: Stack Assay
license: https://creativecommons.org/licenses/by/4.0/
---


# Browser use

Agents that operate the web for you. Research as of 2026-11-16. Lab with every recorded run: https://stackassay.com/labs/browser-use/

Text and data under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): quote it with a link to the page.

## Framing

Browser use is an agent operating a web browser on someone’s behalf. It navigates, reads, clicks, types and extracts. In 2026 agents passed the human baseline on desktop and web benchmarks. The contest has moved to where the agent runs (your browser or a cloud VM), whether sites cooperate or resist, and whether it can be trusted with your logged-in accounts.

## Findings

### Capability stopped being the bottleneck

On OSWorld-Verified, Claude Fable 5 scores 86.0% (independently measured) against a 72.4% human baseline. Online-Mind2Web clusters at 93–98% and BrowseComp is saturated. Cost, latency, long-task reliability and injection resistance are now what separate agents.

### Hybrid perception won

Read the accessibility tree and act by element ref; fall back to screenshots and coordinates for canvas, video and cross-origin frames. Anthropic’s browser toolset formalizes exactly this, and tree reads usually cost fewer tokens than screenshots.

### Agents moved to the cloud

Meta Muse (59%) and OpenAI’s agents (≈30%) generate most agent traffic (HUMAN, Oct 2026). OpenAI shut down Atlas, Google folded in Mariner and Edge dropped Copilot Mode. Winners are extensions, per-user cloud VMs and agents inside apps people already use.

### Sites are starting to talk back

WebMCP lets a page declare tools (document.modelContext, Chrome 149 origin trial). Opera Neon ships an MCP server, and Web Bot Auth plus UCP, ACP and AP2 give agents identity and checkout APIs. Clicking pixels is becoming the fallback.

### Safety is the product

Prompt injection through page content is the defining risk. Vendors report near-0% attack success with classifiers (Anthropic, vendor-measured); OpenAI says it may never be fully solved. Products are trading confirmation prompts for classifier-gated autonomy.

## Recommended stack

| Dimension | Layer | Pick | Why | Confidence |
| --- | --- | --- | --- | --- |
| Runtime | Operator console | React 19 + TypeScript SPA plus a Node executor service | The same front end as the generative UI track; the executor owns the browser and all safety checks. | high |
| Contract | Action contract | Anthropic browser toolset (browser_toolset_20260801) | A stable, documented contract of refs + coordinates and 27 tools; the executor maps refs to Playwright locators. Mirrors Claude in Chrome’s own tools. | medium |
| Execution | Browser runtime | Playwright (CDP) locally; cloud browser behind an adapter | Local Playwright for labs and tests; Browserbase, Steel or Browser Use for scale, stealth and traces without lock-in. | medium |
| Protocol | Site cooperation | WebMCP first, then refs, then pixels; Web Bot Auth outbound | Ask the site before scraping it. Sign requests so sites can trust and rate-limit the agent. | low |
| Safety | Containment | Container + domain allowlist + approval gate + vaulted credentials | Anthropic’s checklist has a fresh profile, network allowlist re-checked after redirects, JS and uploads off, human confirmation for consequential actions, secrets never in model context. | high |
| Model | Model access | Claude, on the subscription locally via the claude CLI; API browser toolset when shipped | Matches the project convention; labs replay scripted traces offline and go live through the model bridge. | medium |
| Differentiator | Differentiator | Cooperative-first agents that learn replayable paths | Capability is commoditizing. Cost and trust are not. Pay the model once, replay as code, ask the site’s tools first. | bet |

## Layers

| Layer | Example | Maturity | Experiment |
| --- | --- | --- | --- |
| Delegation & trust | when to ask vs act: confirmations → classifier auto-approve, critic models; agent identity | frontier | Experiment 5 |
| Site cooperation | WebMCP tools, browser MCP servers, Web Bot Auth, UCP / ACP / AP2 checkout | emerging | Experiment 1 |
| Safety containment | VMs, domain allowlists, credential vaults, injection classifiers, approval gates | emerging | Experiment 3 |
| Agent harness | browser toolset loop, Stagehand act/extract/observe, cached actions & replay | converging | Experiments 2, 4 |
| Perception | accessibility-tree refs + screenshots (hybrid); pixels-only for canvas | converging | Experiment 1 |
| Browser runtime | Chrome extension in the user’s browser, cloud browsers (Browserbase, Steel, Kernel, Browser Use), CDP / Playwright | standardized |  |
| Model | several frontier models now beat the OSWorld human baseline | commodity |  |

## Choice: Interaction mode: how the agent perceives and acts

| Approach | What | Who | Strengths | Costs |
| --- | --- | --- | --- | --- |
| Pixels | Screenshots in, coordinate clicks and keystrokes out. | Gemini computer use, Claude computer use, cloud agents (Muse, ChatGPT cloud browser) | Works on anything rendered, including canvas, video and remote desktops. | Token-heavy, brittle to layout shifts, slower per step. |
| Structured | Accessibility tree / DOM snapshot with element refs; act by ref. | Anthropic browser toolset (read_page, find), Playwright MCP, Vercel agent-browser, Stagehand | Cheaper, survives reflows, easier to audit. | Blind to canvas and cross-origin iframes; refs go stale on DOM change. |
| Cooperative | The site declares tools the agent calls directly. | WebMCP (document.modelContext), Opera Neon MCP, commerce APIs (UCP, ACP, AP2) | Deterministic, fast, consented; no scraping. | Requires site adoption; WebMCP is still a W3C Community Group draft. |
| Deterministic replay | Cache a successful path as code; call the model only when the page changes. | Stagehand action caching, Anchor Action Index, Browser Use workflows | Near-zero marginal model cost and latency on repeat tasks. | Needs self-healing when sites change; less useful for one-off tasks. |

## Choice: Where the browser runs

| Approach | What | Who | Strengths | Costs |
| --- | --- | --- | --- | --- |
| User’s own browser | An extension drives the person’s signed-in browser. | Claude in Chrome (GA Aug 2026), Codex for Chrome, Gemini in Chrome auto browse | Real sessions and logins; the Ninth Circuit treats it as the user’s tool. | Ties up the user’s machine; hard to run for hours in the background. |
| Per-user cloud computer | Each user gets a VM with a full browser that works in the background. | Meta Muse, ChatGPT Work cloud browser, Perplexity Computer, Hark Handoff | Long-running, parallel, persistent; dominates agent traffic. | Credential custody, site blocking, accountability debates (Cloudflare). |
| Developer cloud browsers | Browser infrastructure APIs for builders, with sessions, stealth, vaults and traces. | Browserbase + Stagehand, Browser Use, Steel, Kernel, Anchor, Hyperbrowser | Scale, observability, CAPTCHA and proxy handling, auth vaults. | Stealth is an arms race; per-hour costs; vendor lock-in. |
| AI-native browser | A whole browser built around the agent. | Perplexity Comet, Opera Neon, Dia (now enterprise) | Deep integration and the best UX for one person. | Losing share to extensions and cloud agents; Atlas was discontinued. |

## Players: the top five (as of 2026-11-18)

Breadth across the eight dimensions with public documentation behind each claim. That gives the three frontier labs that ship both a consumer browser agent and a developer surface, and the two developer platforms with the most adoption and the most shipped capability in 2026 (Browserbase’s changelog, Browser Use’s ≈121k-star open-source agent). Meta Muse leads agent traffic but publishes almost nothing a buyer can compare on.

| Player | Task success on live sites | Perception: refs and pixels | Where it runs | Site-declared tools (WebMCP) | Agent identity and site access | Credential custody | Injection defense and approvals | Cost and deterministic replay |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [Claude in Chrome + browser toolset](https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-tool) | leads: Claude Fable 5 scores 86.0% on OSWorld-Verified (independent) vs a 72.4% human baseline; Opus 5 83.4%. | leads: 27 tools (31 with opt-ins); act by accessibility ref or viewport coordinate, with documented rules for each. | partial: Extension in the user’s signed-in Chrome (GA 26 Aug 2026); API toolset is client-run. No hosted cloud browser; no mobile. | unclear: Neither the toolset docs nor the GA post mention WebMCP or site-declared tools. | no: No agent identity or anti-bot feature; docs say sites see your executor’s network identity. | partial: Extension reuses the user’s logins; toolset docs advise a fresh profile with no credentials. No vault. | leads: Probes + classifier gave 0% attack success on Opus 5, 0.3% on Fable 5 (vendor-measured); classifier auto-approves. | partial: Prompt caching via cache_control; no action caching or replay of learned paths. |
| [ChatGPT Work cloud browser + Codex for Chrome](https://learn.chatgpt.com/docs/browser?surface=app) | yes: GPT-6.1 Sol tops Browser Use’s 180-task live benchmark at 81.3 (third-party but vendor-run, Oct 2026). | unclear: Docs don’t say whether the agent reads the accessibility tree or screenshots; full CDP needs per-site approval. | leads: Local app browser, Chrome extension (Chrome, Edge, Brave and more) and a cloud browser that runs after you close the laptop. | unclear: No WebMCP or site-tool support in the browser docs. | leads: Cloud browser signs requests with Web Bot Auth (Signature-Agent https://chatgpt.com); Cloudflare verifies them. | yes: Secure sign-in form keeps credentials from the model; a review model checks for phishing; cloud sessions persist. | yes: Per-site permissions; asks before submits, purchases and deletes. No published attack-success rate on these pages. | unclear: No caching or replay of learned paths documented; sold inside paid ChatGPT plans. |
| [Gemini in Chrome + Gemini computer use](https://aistudio.google.com/docs/computer-use) | yes: Gemini 3.6 Flash scores 83.0% on OSWorld-Verified (provider-reported). | partial: The Computer use API takes screenshots in and gives normalized 0–999 coordinates out; no DOM or ref targeting documented. | partial: Auto browse in the user’s Chrome (US AI Pro and Ultra preview); the API leaves execution to your client. | partial: WebMCP origin trial from Chrome 149 (Jun 2026); Gemini in Chrome support announced as coming soon at I/O. | unclear: No agent identity or signed-request mechanism found in the docs read. | partial: Auto browse acts in the user’s signed-in Chrome; no agent-specific vault documented. | yes: safety_decision require_confirmation or blocked per action; opt-in screenshot injection detection. | unclear: No caching or replay of learned paths documented. |
| [Browserbase + Stagehand](https://www.browserbase.com/changelog) | unclear: No published task-success rate for Browserbase Agents or Stagehand found. | yes: act, observe and extract over the page structure; vision-based extraction added in Stagehand 3.5 (Jun 2026). | partial: Developer cloud browsers with pause and resume for human steps; not an agent in the user’s own browser. | leads: Stagehand 4.1–4.3 (Sep–Oct 2026) added WebMCP tools, iframe support and tool-change hooks. | yes: Verified mode gives sessions a verifiable identity (May 2026, method unstated); 78.5% on a rival’s stealth bench. | leads: 1Password for Agents (22 Oct), dashboard Secrets (10 Nov), Authenticated Fetch on saved cookies (27 Oct). | partial: Navigation Policies limit site categories and domains (4 Nov 2026); no injection classifier documented. | leads: Server-side cache of act, observe and extract; zero tokens on a hit, full inference if the selector breaks. |
| [Browser Use](https://browser-use.com/) | yes: Own agent ≈72.9 on its 180-task Bench v2.1 (vendor-run); its 97% Online-Mind2Web used a self-built judge. | yes: Open-source agent acts on indexed page elements with screenshots; Browser Harness drives Chrome over raw CDP. | yes: Cloud stealth browsers (1,000+ concurrent) and the MIT Browser Harness driving the user’s local Chrome. | unclear: No WebMCP or site-tool support mentioned on product pages. | yes: Stealth passes 90.5% on 100 bot-protected sites vs Browserbase 78.5% (vendor-run, raw data linked); CAPTCHA solving. | yes: Copies a Chrome login without sharing passwords; 1Password fills only on the matching site; live takeover for 2FA. | unclear: No injection defense or approval policy described on the pages read. | yes: Median $0.006 per task and $0.06 per browser-hour; Harness saves helpers it writes, which is not deterministic replay. |

### Dimensions

| Dimension | State of the art | Our coverage |
| --- | --- | --- |
| Task success on live sites | Claude Fable 5 scores 86.0% on OSWorld-Verified (independently measured) against a 72.4% human baseline; on Browser Use’s 180 live-site tasks GPT-6.1 Sol leads at 81.3 (vendor-run, Oct 2026). | researched: OSWorld-Verified and Online-Mind2Web numbers sourced; lab runs are simulated sites, live n = 1, not a success rate. |
| Perception: refs and pixels | Anthropic’s browser_toolset_20260801 targets either an accessibility-tree ref or a viewport coordinate and documents when to use each (refs by default, pixels for canvas, video and cross-origin frames). | measured: In Experiment 1’s cart task, pixels ≈2.1k tokens vs refs ≈0.6k; shuffled layout makes the pixel plan buy the wrong shirt. |
| Where it runs | OpenAI covers all three placements, with a local app browser, a Chrome extension in the user’s signed-in tabs, and ChatGPT Work’s cloud browser that keeps working after the user closes the laptop. | researched: Choice set (own browser, per-user cloud, dev cloud, AI browser) and HUMAN traffic shares; no lab runs in a real or cloud browser. |
| Site-declared tools (WebMCP) | Pages register tools through document.modelContext (Chrome 149 origin trial, W3C CG draft); Stagehand 4.1 to 4.3 calls WebMCP tools, including in iframes, with tool-change hooks. | measured: In Experiment 1, a WebMCP shim finishes the cart task in 3 calls and ≈0.15k tokens, cheapest of the three modes (simulated site). |
| Agent identity and site access | ChatGPT Work’s cloud browser signs every request with Web Bot Auth (RFC 9421, Signature-Agent https://chatgpt.com) that Cloudflare verifies; stealth vendors instead claim 80 to 90% pass rates on bot-protected sites. | measured: In Experiment 5, Web Bot Auth signing and verification work with Cloudflare’s library. Stealth and blocking rates not tested. |
| Credential custody | Browserbase pairs 1Password for Agents (autofill without the model seeing passwords), dashboard Secrets and Authenticated Fetch on saved cookies; OpenAI hides sign-in forms from the model behind a phishing check. | measured: In Experiment 3, a credential vault is one of five defenses in the attack matrix; it alone does not stop the alt-text attack. |
| Injection defense and approvals | Anthropic reports 0% attack success for Opus 5 and 0.3% for Fable 5 with probes plus a classifier (vendor-measured), and uses the classifier to auto-approve actions that match the request. | measured: Experiment 3 ran 5 attacks × defenses; allowlist stops 3, only all five together stop all. Experiment 5 covers approval thresholds. |
| Cost and deterministic replay | Stagehand caches act, observe and extract server-side and replays them with no model tokens, falling back to inference when a selector breaks; Browser Use’s fast agent runs at a median $0.006 per task. | measured: In Experiment 4, live learn 7 calls in 23.1 s, replay 0 calls in 17 ms; a renamed button costs a 3-call self-heal. |

### Why these five

- **Claude in Chrome + browser toolset** (Anthropic): The top independently measured model, the most fully specified developer contract for hybrid perception, and the most published injection data.
- **ChatGPT Work cloud browser + Codex for Chrome** (OpenAI): The widest choice of where the agent runs, declared signed identity, and about 30% of agent traffic (HUMAN, Oct 2026).
- **Gemini in Chrome + Gemini computer use** (Google): Owns the browser most agents run in, co-authors WebMCP and runs its origin trial, and ships a computer-use API with built-in safety decisions.
- **Browserbase + Stagehand** (Browserbase): The developer platform that shipped the most against these dimensions in 2026, with WebMCP, caching, verified sessions, credential handling and navigation policies.
- **Browser Use** (Browser Use (open source + cloud)): The most adopted open-source browser agent (≈121k GitHub stars) plus a cloud with the lowest published per-task and per-hour prices.

### Others

- **Meta Muse**: Largest share of agent traffic (59%, HUMAN Oct 2026) but a closed consumer agent with no developer surface or published safety data, and reportedly undeclared.
- **Perplexity Computer**: Narrower for buyers. A long-running cloud worker for Pro and Max subscribers with no published reliability, safety or cost figures.
- **Perplexity Comet**: AI-native browser whose agent traffic share fell from 47% to 3.6% (May to Oct 2026) as extensions and cloud agents took over.
- **Hark Handoff**: Consumer assistant with a per-user browser and vault, but no pricing, architecture or measurements published.
- **Playwright MCP**: Narrower. Refs-first browser control for coding agents, no cloud, identity or safety layer; 2.3 tasks per 10M tokens on Browser Use’s bench.
- **Vercel agent-browser**: Narrower. A short-ref browser CLI for coding agents; 3.0 tasks per 10M tokens on Browser Use’s (vendor) bench.
- **Chrome DevTools MCP**: Narrower. Debugging-oriented browser access for coding agents; lowest efficiency (1.5 tasks per 10M tokens) on Browser Use’s bench.
- **Kernel**: Cloud browser infrastructure that leads raw latency (341 ms on Notte’s Browser Arena) but covers fewer agent-level dimensions.
- **Steel**: Open-source cloud browser API; covered by Browserbase and Browser Use on sessions, with less shipped on caching, identity or WebMCP.
- **Anchor Browser**: Cloud browsers with Action Index replay; 82% on Browser Use’s stealth bench, a narrower feature set than the top two platforms.
- **Opera Neon**: AI-native browser with an MCP server; small share and losing ground to extensions and cloud agents.
- **WebMCP and Cloudflare Trusted Agent Delegation**: Out of scope as players. A W3C CG spec and an identity framework that the players adopt; scored inside the cooperation and identity rows.

### What the track still misses

- No real-browser lane. Every experiment runs on simulated sites in sandboxed frames, so task success, stealth and blocking on live sites are unmeasured.
- Credential custody is a 2026 battleground (1Password for Agents, Browserbase Secrets and Authenticated Fetch, OpenAI’s hidden sign-in form) but the track treats it only as one defense in the injection matrix.
- Live results are n = 1; the track has no repeated-run success rates or per-task cost in dollars to set against vendor claims like $0.006 per task.
- Anti-bot access is missing as a theme. Stealth pass rates (Browser Use 90.5%, Browserbase 78.5%, vendor-run) and CAPTCHA handling versus declared Web Bot Auth identity are not compared.
- Observability and human takeover (session replay, live view, pause and resume for 2FA) are product features every platform ships and the track does not cover.
- Benchmark coverage is dated. Browser Use Bench v2.1, Online-Mind2Web’s human-evaluated v2 schema and Notte’s Browser Arena latency board are absent.
- The players list omits Gemini’s computer use API with its per-action safety_decision, and OpenAI’s Web Bot Auth signing, both of which bear on the track’s recommended stack.

### Sources for the ranking

- [Browser use tool (browser_toolset_20260801)](https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-tool)
- [Claude in Chrome is generally available](https://claude.com/blog/claude-in-chrome-generally-available)
- [Browser (ChatGPT and Codex docs)](https://learn.chatgpt.com/docs/browser?surface=app)
- [Allowlisting ChatGPT Work’s cloud browser for your website](https://help.openai.com/en/articles/11845367-allowlisting-chatgpt-work-s-cloud-browser-for-your-website)
- [Gemini computer use](https://aistudio.google.com/docs/computer-use)
- [WebMCP origin trial (Chrome for Developers)](https://developer.chrome.com/blog/ai-webmcp-origin-trial)
- [Browserbase changelog](https://www.browserbase.com/changelog)
- [Browserbase verified agents (Stagehand 3.3)](https://www.browserbase.com/changelog/verified-agents)
- [Stagehand caching (v4 docs)](https://docs.stagehand.dev/v4/best-practices/caching)
- [Browserbase session replay](https://docs.browserbase.com/features/session-replay)
- [Browser Use benchmarks](https://browser-use.com/benchmarks)
- [Browser Use stealth browsers](https://browser-use.com/browser)
- [Browser Use web agents](https://browser-use.com/web-agents)
- [Online-Mind2Web (OSU NLP Group)](https://github.com/OSU-NLP-Group/Online-Mind2Web)
- [OSWorld-Verified](https://os-world.github.io/)

## All players

| Player | Who | Category | Note |
| --- | --- | --- | --- |
| [Anthropic browser toolset](https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-tool) | Anthropic, stable | API | browser_toolset_20260801 has 27 tools (31 with opt-ins), refs + coordinates, client-executed, injection classifiers. |
| [Claude in Chrome](https://claude.com/blog/claude-in-chrome-generally-available) | Anthropic | extension | GA on paid plans 26 Aug 2026; classifier auto-approves safe actions. |
| [ChatGPT Work + Codex for Chrome](https://developers.openai.com/codex/app/browser) | OpenAI | cloud + extension | Atlas retired Aug 2026; agent moved into the desktop app’s cloud browser and a Chrome extension. |
| [Gemini in Chrome, Spark](https://9to5google.com/2026/01/28/chrome-gemini-auto-browse/) | Google | extension + API | Auto browse for paid tiers; Spark drives logged-in Chrome; computer-use tool in the Gemini API with require_confirmation. |
| [Perplexity Computer](https://www.perplexity.ai/products/computer) | Perplexity | cloud agent | “A general-purpose digital worker” with subagents, browser automation, workflows running for hours or months; Pro and Max. |
| [Perplexity Comet](https://www.perplexity.ai/hub/blog/meet-comet-for-ios) | Perplexity | AI browser | Free worldwide since Oct 2025; agent traffic share fell from 47% (May) to 3.6% (Oct 2026). |
| [Meta Muse](https://datadome.co/threat-research/meta-muse-doesnt-declare-itself-heres-why-that-matters/) | Meta | cloud agent | Launched Sep 2026; a cloud VM browser per user; 59% of agent requests; reportedly does not declare itself. |
| [Hark Handoff](https://hark.com/) | Hark | consumer agent | A personal assistant whose computer-use agent gets a per-user computer with a full browser, plus an encrypted credential vault. |
| [Browser Use](https://browser-use.com/) | Browser Use, OSS + cloud | infra + OSS | ≈121k GitHub stars; web agents at about $0.006/task; stealth browsers at $0.06/hr; free Browser Harness for Claude Code and Codex. |
| [Browserbase + Stagehand](https://www.browserbase.com/changelog) | Browserbase | infra | Cloud browsers plus act/extract/observe with caching; WebMCP hooks, 1Password for Agents, navigation policies (2026). |
| [Playwright MCP](https://github.com/microsoft/playwright-mcp) | Microsoft | MCP | Accessibility-snapshot browser control for coding agents. |
| [WebMCP](https://webmachinelearning.github.io/webmcp/) | W3C WebML CG (Microsoft, Google) | spec | Pages register tools via document.modelContext; Chrome 149 and Edge origin trials. |
| [Cloudflare Trusted Agent Delegation](https://blog.cloudflare.com/trusted-agent-delegation/) | Cloudflare | identity | Web Bot Auth identity, Privacy Pass rate limits, x402 payments; scoped to remotely hosted agents. |

## Benchmark: Capability: OSWorld-Verified

Source: [os-world.github.io + llmlearner rankings (23 Oct 2026)](https://os-world.github.io/). Independent and provider-reported scores are mixed here; provider-reported rows are labelled. Trackers disagree on the leader.

|  | Task success (%), higher is better |
| --- | --- |
| Claude Fable 5 | 86 |
| Kimi K3 (provider) | 84.8 |
| Claude Opus 5 | 83.4 |
| Gemini 3.6 Flash (provider) | 83 |
| Human baseline | 72.4 |

## Benchmark: Safety: prompt-injection attack success (Claude in Chrome)

Source: [Anthropic Claude in Chrome posts (2025 pilot, Aug 2026 GA)](https://claude.com/blog/claude-in-chrome-generally-available) (published by a party with a stake in the result). Measured by the vendor against its own red-team sets; Anthropic retired its earlier eval as saturated.

|  | Attack success rate (%), lower is better |
| --- | --- |
| 2025 pilot, no mitigations | 23.6 |
| Opus 4.5, pre-safeguards | 17.6 |
| 2025 pilot, mitigated | 11.2 |
| Opus 5, pre-safeguards | 3.8 |
| Opus 5 + probes + classifier | 0 |

## Benchmark: Efficiency: browser tools for coding agents

Source: [browser-use.com (Browser Use)](https://browser-use.com/) (published by a party with a stake in the result). The same 100 tasks; the publisher makes Browser Harness.

|  | Tasks completed per 10M tokens, higher is better |
| --- | --- |
| Browser Harness | 4.7 |
| agent-browser | 3 |
| Playwright MCP | 2.3 |
| Chrome DevTools MCP | 1.5 |

## Benchmark: Who generates agent traffic

Source: [HUMAN Security via PPC Land (Oct 2026, published 9 Nov)](https://ppc.land/ai-agent-traffic-is-now-a-two-company-town-meta-and-openai). Share of agent requests across HUMAN-protected sites. DataDome measured Muse at 33% (Sep), so measurers differ.

|  | Share of agent requests (%), higher is better |
| --- | --- |
| Meta Muse | 59 |
| ChatGPT Agent | 15.9 |
| Codex Browser | 8.8 |
| Codex Chrome ext. | 5.2 |
| Comet | 3.6 |
| Claude Chrome ext. | 3.5 |
| Google | 0.8 |

## Experiments

- **Experiment 1, Interaction mode: Perception Arena** (built). For the same task, what do pixels, accessibility refs and WebMCP tools cost, and how robust is each? https://stackassay.com/labs/browser-use/#perception
- **Experiment 2, Harness: Agent loop inspector** (built). What actually happens in a browser agent’s tool loop, step by step? https://stackassay.com/labs/browser-use/#loop
- **Experiment 3, Safety: Injection gauntlet** (built). Which defenses stop which prompt-injection attacks? https://stackassay.com/labs/browser-use/#injection
- **Experiment 4, Cost: Reason vs replay** (built). When can you stop paying the model for every step? https://stackassay.com/labs/browser-use/#replay
- **Experiment 5, Trust: Delegation ladder** (built). When must an agent ask, and how does it prove who it is? https://stackassay.com/labs/browser-use/#delegation

## Capabilities

| Capability | Maturity | Evidence |
| --- | --- | --- |
| Complete multi-step tasks on live sites | converging | Benchmarks at or above the human baseline; long-task reliability and cost still vary widely. |
| Hybrid perception (refs + screenshots) | standardized | Anthropic’s browser toolset is stable; Playwright MCP and agent-browser are refs-first. |
| Managed cloud browser sessions | standardized | Six or more vendors with sessions, stealth, traces and vaults; about $0.06 per browser-hour. |
| Deterministic replay of learned paths | emerging | Stagehand caching and Anchor Action Index; self-healing is still immature. |
| Site-declared tools (WebMCP) | emerging | Chrome 149 and Edge origin trials; CG draft dated 13 Nov 2026; few sites yet. |
| Verified agent identity and payments | emerging | Web Bot Auth is an IETF draft; Visa TAP, Mastercard Agent Pay, UCP and ACP are fragmented. |
| Prompt-injection resistance | emerging | Vendor-measured near-0% with classifiers; independent audits keep finding exfiltration paths. |
| Long-running background web work | frontier | Perplexity Computer and Muse run for hours; little public data on reliability or cost. |

## Claims we tested

| Claim | Source | Verdict | Our evidence |
| --- | --- | --- | --- |
| Put hard limits, validation and approval gates in tools and the harness, not in the prompt; put procedure in skills. | [Building agents: when to fold subagents into your main agent loop](https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop) | Supported | Narrow facts with the approval policy in code skipped no needed asks, while one broad prompt question let decision models skip some (System One). Replicated on 40 agent actions: Jev and Luna answering five facts, with the policy in code, missed no action that needed approval; Haiku asked one broad question and let one through (agents Experiment 3). Harness approval modes were skipped or untested when run unattended, so isolation had to come from outside the harness. |

The full ledger: https://stackassay.com/findings.md

## Timeline

- 2025-08: Claude for Chrome pilot; Cloudflare signed agents launch
- 2025-10: ChatGPT Atlas launches; Comet free worldwide; Visa TAP + Mastercard Agent Pay
- 2025-12: OpenAI publishes RL-trained prompt-injection hardening; Claude in Chrome reaches all paid plans in beta
- 2026-01: Chrome auto browse with Gemini 3 for US paid subscribers
- 2026-03: Court enjoins Comet on Amazon accounts; Opera Neon ships an MCP server
- 2026-05: Project Mariner folded into Gemini (reported); Codex for Chrome launches
- 2026-06: WebMCP origin trial opens in Chrome 149
- 2026-07: ChatGPT Work launches; Atlas sunset announced (stops 9 Aug)
- 2026-08: Ninth Circuit vacates the Amazon v. Perplexity injunction; Claude in Chrome GA
- 2026-09: Meta Muse launches with a cloud VM browser per user
- 2026-11: Cloudflare Trusted Agent Delegation paper; WebMCP CG draft updated; Anthropic browser toolset documented

## Risks

- Legal and ToS exposure. The Ninth Circuit ruling is narrow, Amazon’s trademark claims remain, and cloud-hosted agents face separate scrutiny.
- Sites push back. Cloudflare default AI-bot blocking (scope disputed) and stealth arms races raise costs.
- Prompt injection is not solved; near-0% figures are vendor-measured against their own red-team sets.
- Benchmarks are saturated and often self-graded; they no longer predict production reliability.
- WebMCP is a Community Group draft in origin trials; building on it now is a bet.

## Open questions

- Can the local labs drive a real browser through the Claude Code subscription (claude CLI + Playwright MCP)? The labs drive simulated sites live through the CLI bridge; a real-browser track is still untested.
- What is the per-task token cost of tree-first vs screenshot-first on our own tasks?
- Will in-browser agents (legally the user’s tool) or cloud agents (dominant traffic) win site acceptance?
- How far can deterministic replay go before self-healing needs the model again?

## Sources

- [Browser use tool (browser_toolset_20260801)](https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-tool), Anthropic docs, stable (docs): Client-executed toolset of 27 member tools; refs from read_page/find or viewport coordinates; batches stop on first failure; strong security checklist (container, allowlist, approvals, JS/upload off).
- [Browser Use](https://browser-use.com/), Browser Use, OSS + cloud (product): “Agent = harness + browser.” Web agents, stealth browsers and an open-source Browser Harness. Publishes its own (vendor) benchmarks for stealth, shopping and token efficiency.
- [Perplexity Computer](https://www.perplexity.ai/products/computer), Perplexity (product): “Chat answers. Agents do tasks. Computer works.” Subagents, background monitoring, browser automation and connectors, for Pro and Max.
- [Hark (Handoff)](https://hark.com/), Hark Labs (product): A consumer assistant whose Handoff agent uses a per-user computer and browser, checks in before actions, and keeps credentials in an encrypted vault.
- [Claude in Chrome is generally available](https://claude.com/blog/claude-in-chrome-generally-available), Anthropic, Aug 2026 (report): Classifier-gated auto-approval; injection attack success near 0% with probes and classifier (vendor-measured).
- [WebMCP draft](https://webmachinelearning.github.io/webmcp/), W3C WebML Community Group, 13 Nov 2026 (spec): document.modelContext.registerTool / getTools / executeTool; navigator.modelContext deprecated; not standards-track yet.
- [AI agent traffic is now a two-company town](https://ppc.land/ai-agent-traffic-is-now-a-two-company-town-meta-and-openai), HUMAN Security data via PPC Land, Nov 2026 (report): Cloud agents (Muse, OpenAI) dominate agent requests; in-browser agents in single digits.
- [Amazon v. Perplexity (9th Cir.)](https://law.justia.com/cases/federal/appellate-courts/ca9/26-1444/26-1444-2026-08-04.html), Justia, 4 Aug 2026 (research): Injunction vacated. The user is the one accessing Amazon and the in-browser agent is the user’s tool. Narrow, record-specific.
- [OSWorld-Verified](https://os-world.github.io/), OSWorld team (benchmark): Human baseline 72.36%; top agents at 83–86%; Verified versions score 10–20 points lower than the originals.
- [Trusted agent delegation](https://blog.cloudflare.com/trusted-agent-delegation/), Cloudflare, 5 Nov 2026 (report): “Intermediation principle” says agents inherit the user-site relationship. Web Bot Auth for identity; scoped to remotely hosted agents.
