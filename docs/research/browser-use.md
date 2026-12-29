# Research: Browser use (briefing, November 2026)

Compiled 2026-11-16. Structured data: [`packages/tracks/src/browser-use.ts`](../../packages/tracks/src/browser-use.ts).
Session brief for the lab: [`docs/session-briefs/browser-use-lab.md`](../session-briefs/browser-use-lab.md).

Most of the landscape below comes from secondary reporting. Treat **(vendor)** numbers as directional.

## Primary sources studied

| Source | Takeaway |
| --- | --- |
| [Anthropic browser use tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-tool) | See the breakdown below. |
| [Browser Use](https://browser-use.com/) | "Agent = harness + browser." Products: web agents (≈$0.006/task median), stealth browsers ($0.06/browser-hr) and the open-source Browser Harness for Claude Code and Codex. ≈121k GitHub stars. Vendor benchmarks below. |
| [Perplexity Computer](https://www.perplexity.ai/products/computer) | "Chat answers. Agents do tasks. Computer works." A general-purpose digital worker: subagents, background monitoring, browser automation, connectors, workflows that run for hours or months. Pro and Max on desktop, mobile, Slack and M365. |
| [Hark](https://hark.com/) | A consumer assistant. Its Handoff agent "can use the internet just like you would" on a per-user computer with a full browser, checks in before consequential actions, and stores credentials in an encrypted vault. No pricing or architecture published. |

**Anthropic's browser use tool (`browser_toolset_20260801`, stable):**

- Client-executed: your app runs the browser.
- 27 member tools, plus 4 opt-in ones: `javascript_exec`, `file_upload`, `read_console`, `read_network`.
- Two ways to target an element: an accessibility-tree ref from `read_page`/`find`, or viewport coordinates.
- Batches stop at the first failure.
- `browser_state` blocks report tabs and downloads.
- Security checklist:
  - run in a container with a fresh profile;
  - enforce a network allowlist, re-checked after redirects;
  - allow only http/https;
  - keep JS and uploads off;
  - require human confirmation for consequential actions.
- Server-side injection classifiers run on page content.
- Not available in Managed Agents.

## Landscape highlights (with sources in the data file)

- **Consumer agents**
  - OpenAI retired Atlas (sunset 9 Aug 2026). Its agent features moved into ChatGPT Work's cloud browser and the
    Codex for Chrome extension.
  - Google: Chrome auto browse (Jan 2026), Gemini Spark drives logged-in Chrome (Jul 2026), and Mariner was folded
    in (reported May 2026). The Gemini API offers computer use with `require_confirmation` safety policies.
  - Claude in Chrome reached GA on 26 Aug 2026, with classifier-gated auto-approval.
  - Meta Muse launched 8 Sep 2026 with a cloud VM browser per user, and reportedly does not declare itself.
  - Comet has been free since Oct 2025. Opera Neon ships an MCP server (Mar 2026). Edge retired Copilot Mode
    (reported).
- **Who generates agent traffic** (HUMAN, Oct 2026): Muse 59%, ChatGPT Agent 15.9%, Codex Browser 8.8%,
  Codex Chrome extension 5.2%, Comet 3.6%, Claude extension 3.5%, Google 0.8%.
- **Developer infrastructure**
  - Cloud browsers: Browserbase + Stagehand (act/extract/observe, caching, WebMCP hooks, 1Password for Agents),
    Steel, Kernel, Hyperbrowser, Anchor (Action Index replay).
  - MCP and CLI tools: Playwright MCP (accessibility snapshots), Chrome DevTools MCP, Vercel agent-browser (short
    refs).
- **Site cooperation**
  - WebMCP: W3C WebML Community Group draft of 13 Nov 2026, `document.modelContext`. Chrome 149 and Edge origin
    trials.
  - Agent identity: Web Bot Auth (IETF draft) and Cloudflare signed agents. Cloudflare's Trusted Agent Delegation
    paper (5 Nov 2026) covers remotely hosted agents only.
  - Commerce: Visa TAP, Mastercard Agent Pay, OpenAI/Stripe ACP, Google AP2 and UCP.
- **Benchmarks**
  - OSWorld-Verified: human baseline 72.36%. Claude Fable 5 scores 86.0% and Opus 5 83.4% (independently
    measured); provider-reported scores run 83–85%.
  - WebArena: about 74% vs a 78% human baseline.
  - Online-Mind2Web: 93–98% (Browser Use's 97% is self-graded).
  - BrowseComp: about 92%, saturated.
  - Verified benchmark variants score 10–20 points lower than the originals.
- **Safety**
  - Anthropic's attack success rate fell from 23.6% (2025 pilot, unmitigated) to 0% for Opus 5 with probes plus
    classifier **(vendor)**.
  - OpenAI built an RL-trained attacker and says prompt injection may never be fully solved.
  - Chrome adds a User Alignment Critic model.
  - Independent work: Trail of Bits and Zenity found Comet exfiltration paths.
- **Legal:** Amazon v. Perplexity. The district court's injunction (Mar 2026) was vacated by the Ninth Circuit
  (4 Aug 2026), which treated the in-browser agent as the user's tool. Trademark claims remain.

## Vendor benchmarks from browser-use.com

| Benchmark | Results |
| --- | --- |
| Stealth (100 sites) | Browser Use 90.5%, Anchor 82%, Kernel 80.5%, Browserbase 78.5% |
| Shopping agents (500 tasks) | Browser Use Cloud 95.8% |
| Tasks per 10M tokens | Browser Harness 4.7, agent-browser 3.0, Playwright MCP 2.3, Chrome DevTools MCP 1.5 |

## Uncertain or conflicting

- Mariner shutdown date.
- The OSWorld leader: trackers disagree.
- Whether the Online-Mind2Web leader counts self-judged runs.
- When the WebMCP origin trial ends.
- Edge Copilot Mode changes.
- The scope of Cloudflare's default AI-bot block.
- Commerce protocol governance moves.
- Muse's traffic share: HUMAN says 59%, DataDome 33%.
